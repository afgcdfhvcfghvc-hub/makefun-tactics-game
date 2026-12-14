// EMBERLINE TACTICS — initiative-order turn-based tactics.
// Real content, counted from data.js: 8 maps, 8 hero classes, 8 enemy types, 16 skills, 6 terrains.
// Input, screen flow, AI pacing, sound and screenshot staging live here; rules in engine.js.
import { MAPS, TAGLINE } from './data.js';
import { W, H, key, newBattle, currentUnit, advanceTurn, moveRange, threatTiles, targetsFrom,
         forecast, doAttack, doSkill, aiTakeTurn, unitAt, terrainAt, dist } from './engine.js';
import { TILE, OX, OY, tileXY, rr, text, drawTerrainTile, drawUnit, drawTopBar, drawTurnOrder,
         panel, drawUnitCard, drawForecast, drawCampaign, drawEnd, drawHelp, wrapText } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 720;
const statusEl = document.getElementById('status');

let screen = 'campaign';           // campaign | battle
let state = null;
let inspect = null;                // unit shown in the side card
let moved = false, forecastTarget = null, skillArmed = false;
let hoverTile = null, cursor = { x: 7, y: 8 }, hoverMission = -1;
let floaters = [], showHelp = false, muted = false, aiAt = 0, starsEarned = 0;
let unlocked = 0, stars = {};
try { unlocked = +localStorage.getItem('ember-unlocked') || 0; stars = JSON.parse(localStorage.getItem('ember-stars') || '{}'); } catch (e) { /* private mode */ }

let audio = null;
function beep(freq, dur = .07, type = 'triangle', vol = .05) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* no audio */ }
}

function saveProgress() {
  try { localStorage.setItem('ember-unlocked', unlocked); localStorage.setItem('ember-stars', JSON.stringify(stars)); } catch (e) {}
}
function announce(s) { if (statusEl) statusEl.textContent = s; }

function startBattle(mapIndex, seed = 11) {
  state = newBattle(mapIndex, seed);
  screen = 'battle'; moved = false; forecastTarget = null; skillArmed = false; floaters = [];
  inspect = currentUnit(state);
  state.log.unshift(`${state.map.name}: ${state.map.brief}`);
  announce(`${state.map.name}. ${state.map.brief}`);
  maybeAi();
}
function current() { return state ? currentUnit(state) : null; }
function heroTurn() { const u = current(); return u && u.side === 'hero' && !state.over; }

function addFloaters(events) {
  for (const e of events) {
    if (!e.def) continue;
    const [px, py] = tileXY(e.def.x, e.def.y);
    floaters.push({ x: px + TILE / 2, y: py + 6, t0: performance.now(),
      s: e.type === 'miss' ? 'MISS' : e.type === 'heal' ? `+${-e.dmg} HP` : `${e.dmg}${e.crit ? ' CRIT!' : ''}`,
      color: e.type === 'miss' ? '#cfd8dc' : e.type === 'heal' ? '#7dff8a' : e.crit ? '#ffd94d' : '#ff8a75' });
    beep(e.type === 'miss' ? 180 : e.type === 'heal' ? 660 : 320 + (e.crit ? 240 : 0), .09, e.crit ? 'square' : 'triangle');
  }
}

function finishHeroTurn() {
  forecastTarget = null; skillArmed = false; moved = false;
  advanceTurn(state);
  inspect = current() || inspect;
  if (state.over) onBattleEnd();
  maybeAi();
}
function onBattleEnd() {
  if (state.over === 'victory') {
    const heroesLeft = state.units.filter(u => u.alive && u.side === 'hero').length;
    starsEarned = 1 + (heroesLeft >= 6 ? 1 : 0) + (state.round <= 7 ? 1 : 0);
    stars[state.mapIndex] = Math.max(stars[state.mapIndex] || 0, starsEarned);
    unlocked = Math.max(unlocked, Math.min(MAPS.length - 1, state.mapIndex + 1));
    saveProgress(); beep(523, .16); setTimeout(() => beep(784, .22), 140);
  } else beep(140, .35, 'sawtooth', .04);
  announce(state.over === 'victory' ? 'Victory!' : 'Defeat.');
}
function maybeAi() {
  const u = current();
  if (state && !state.over && u && u.side === 'foe') aiAt = performance.now() + 700;
}
function stepAi(now) {
  const u = current();
  if (!u || u.side !== 'foe' || state.over || now < aiAt) return;
  inspect = u;
  addFloaters(aiTakeTurn(state, u));
  advanceTurn(state);
  if (state.over) { onBattleEnd(); return; }
  inspect = current() || inspect;
  moved = false; forecastTarget = null;
  maybeAi();
}

const BUTTONS = [
  { id: 'skill', label: '✦ Skill (S)', x: 896, y: 472, w: 116, h: 40 },
  { id: 'wait', label: '⏳ Wait (W)', x: 1020, y: 472, w: 116, h: 40 },
  { id: 'help', label: '? Help (H)', x: 1144, y: 472, w: 120, h: 40 },
  { id: 'campaign', label: '🗺 Campaign (C)', x: 896, y: 520, w: 180, h: 36 },
  { id: 'restart', label: '↻ Restart (R)', x: 1084, y: 520, w: 180, h: 36 },
];

function skillNeedsTarget(u) { return ['volley', 'nova', 'charge', 'dive', 'venom', 'pierce', 'mend'].includes(u.skill.kind); }
function skillTargets(u) {
  if (u.skill.kind === 'mend') return state.units.filter(x => x.alive && x.side === 'hero' && dist(x, u) <= 3 && x.hp < x.maxHp);
  return targetsFrom(state, u, u.x, u.y);
}
function useSkill() {
  if (!heroTurn()) return;
  const u = current();
  if (u.cd > 0) { state.log.unshift(`${u.skill.name} ready in ${u.cd} round(s).`); return; }
  if (!skillNeedsTarget(u)) { addFloaters(doSkill(state, u, null)); finishHeroTurn(); return; }
  skillArmed = true; forecastTarget = null;
  state.log.unshift(`${u.name}: choose a target for ${u.skill.name}.`);
}

function clickTile(tx, ty) {
  if (!state || state.over) return;
  const clicked = unitAt(state, tx, ty);
  const u = current();
  if (!heroTurn()) { if (clicked) inspect = clicked; return; }
  if (skillArmed) {
    const targets = skillTargets(u);
    if (clicked && targets.includes(clicked)) { addFloaters(doSkill(state, u, clicked)); skillArmed = false; finishHeroTurn(); }
    else skillArmed = false;
    return;
  }
  if (forecastTarget) {
    if (clicked === forecastTarget) { addFloaters(doAttack(state, u, forecastTarget)); finishHeroTurn(); }
    else forecastTarget = null;
    return;
  }
  if (clicked && clicked.side === 'foe') {
    inspect = clicked;
    if (targetsFrom(state, u, u.x, u.y).includes(clicked)) forecastTarget = clicked;
    else state.log.unshift(`${clicked.name} is out of ${u.name}'s range ${u.min}–${u.max} — move closer (blue tiles).`);
    return;
  }
  if (clicked && clicked.side === 'hero' && clicked !== u) { inspect = clicked; return; }
  if (!moved) {
    const range = moveRange(state, u);
    const dest = range.tiles.get(key(tx, ty));
    if (dest && (tx !== u.x || ty !== u.y)) {
      u.movedTiles = dest.cost; u.x = tx; u.y = ty; moved = true; beep(440, .05);
      const terr = terrainAt(state, tx, ty);
      state.log.unshift(`${u.name} moves to ${terr.name}${terr.def ? ` (+${terr.def} DEF)` : ''}. Now attack (red reach), skill, or wait.`);
      return;
    }
  }
  inspect = u;
}

function drawBattle(now) {
  ctx.fillStyle = '#141a20'; ctx.fillRect(0, 54, 1280, 666);
  const u = current();
  const range = heroTurn() && !moved ? moveRange(state, u) : null;
  const threat = range ? threatTiles(state, u, range) : null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTerrainTile(ctx, state.map.rows[y][x], x, y, now);
  if (threat) for (const t of threat.values()) {
    const [px, py] = tileXY(t.x, t.y);
    ctx.fillStyle = range.tiles.has(key(t.x, t.y)) ? 'rgba(231,76,60,.16)' : 'rgba(231,76,60,.42)';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(255,110,90,.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px + TILE - 13, py + 3); ctx.lineTo(px + TILE - 3, py + 13); ctx.stroke();
  }
  if (range) for (const t of range.tiles.values()) {
    const [px, py] = tileXY(t.x, t.y);
    ctx.fillStyle = 'rgba(66,150,255,.42)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(170,220,255,.8)'; ctx.lineWidth = 1.4; ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    text(ctx, `${t.cost}`, px + TILE - 9, py + 10, 10, 'rgba(230,245,255,.9)', 'center', 800);
  }
  if (heroTurn() && (moved || skillArmed)) {
    const targets = skillArmed ? skillTargets(u) : targetsFrom(state, u, u.x, u.y);
    for (const t of targets) { const [px, py] = tileXY(t.x, t.y);
      ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = 3; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      text(ctx, '🎯', px + TILE - 11, py + 12, 14, '#fff', 'center'); }
  }
  if (hoverTile) { const [px, py] = tileXY(hoverTile.x, hoverTile.y);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3); }
  const [cpx, cpy] = tileXY(cursor.x, cursor.y);
  ctx.strokeStyle = 'rgba(255,217,77,.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
  ctx.strokeRect(cpx + 4.5, cpy + 4.5, TILE - 9, TILE - 9); ctx.setLineDash([]);
  const sorted = [...state.units].filter(x => x.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, unit, now, { current: u && unit.id === u.id, selected: inspect && unit.id === inspect.id });
  drawTurnOrder(ctx, state, u);

  // side panel
  const px = 896, pw = 368;
  if (inspect) drawUnitCard(ctx, inspect, px, 64, pw, u && inspect.id === u.id ? '▶ NOW ACTING' : 'INSPECTING (click any unit)');
  if (forecastTarget && u) drawForecast(ctx, u, forecastTarget, forecast(state, u, forecastTarget), px, 190, pw);
  else {
    panel(ctx, px, 190, pw, 150, heroTurn() ? `YOUR MOVE — ${u.name} the ${u.clsName}` : state.over ? 'BATTLE OVER' : 'ENEMY TURN…');
    const lines = state.over ? ['Press Enter for the campaign map.']
      : !heroTurn() ? [`${u ? u.name : ''} is acting. Watch the turn-order bar.`]
      : skillArmed ? [`Choose a 🎯 target for ${u.skill.name}.`, u.skill.text]
      : !moved ? ['1. Click a BLUE tile to move (numbers = terrain cost).',
                  '   Red tint = where you can strike after moving.',
                  '2. Click a foe in range for the attack forecast.',
                  `Range ${u.min}–${u.max} · Move ${u.move} · Skill: ${u.skill.name}${u.cd ? ` (in ${u.cd})` : ' READY'}`]
      : ['Moved. Click a 🎯 foe to see the forecast,', 'press S for your skill, or W to wait.',
         `Skill: ${u.skill.name}${u.cd ? ` (ready in ${u.cd})` : ' — READY (S)'}`];
    lines.forEach((l, i) => text(ctx, l, px + 14, 226 + i * 24, 13.5, '#e8f0e8', 'left', 600));
    const terr = hoverTile ? terrainAt(state, hoverTile.x, hoverTile.y) : null;
    if (terr) text(ctx, `Tile: ${terr.name} · move cost ${terr.cost >= 99 ? '—' : terr.cost} · +${terr.def} DEF · +${terr.avoid} avoid${terr.heal ? ` · heals ${terr.heal}/round` : ''}`, px + 14, 322, 12.5, '#ffd9a0', 'left', 700);
  }
  panel(ctx, px, 348, pw, 116, 'BATTLE LOG');
  state.log.slice(0, 5).forEach((l, i) => wrapText(ctx, '• ' + l, px + 12, 376 + i * 19, pw - 24, 12, i === 0 ? '#fff' : '#a9c2d4'));
  for (const b of BUTTONS) {
    const disabled = (b.id === 'skill' && (!heroTurn() || u.cd > 0)) || (b.id === 'wait' && !heroTurn());
    ctx.fillStyle = disabled ? 'rgba(50,58,66,.9)' : b.id === 'skill' ? '#8a5a1d' : '#2c4a63';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 13.5, disabled ? '#8a97a3' : '#fff', 'center', 800);
  }
  panel(ctx, px, 564, pw, 132, 'LEGEND');
  const legend = ['🟦 move range   🟥 attack reach   🎯 targetable foe', '🌲 Forest +2 DEF · ⛰ Mountain +3 DEF · 🏰 Fort heals',
    '💧 Water: flyers only · ★ Warlord = boss objective', 'Campaign: 8 maps · 8 classes · 16 skills', 'Keys: S skill · W wait · Tab inspect · Esc cancel'];
  legend.forEach((l, i) => text(ctx, l, px + 12, 592 + i * 21, 12, '#c9d4de', 'left', 600));
  // floaters
  floaters = floaters.filter(f => now - f.t0 < 1100);
  for (const f of floaters) {
    const k = (now - f.t0) / 1100;
    ctx.globalAlpha = 1 - k; text(ctx, f.s, f.x, f.y - k * 34, 19, f.color, 'center', 900); ctx.globalAlpha = 1;
  }
  if (state.over) drawEnd(ctx, state, starsEarned);
}

function frame(now) {
  stepAi(now);
  drawTopBar(ctx, state, screen);
  if (screen === 'campaign') drawCampaign(ctx, unlocked, stars, hoverMission, now);
  else drawBattle(now);
  if (showHelp) drawHelp(ctx);
  requestAnimationFrame(frame);
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('mousemove', e => {
  const p = canvasPos(e);
  if (screen === 'battle') {
    const tx = Math.floor((p.x - OX) / TILE), ty = Math.floor((p.y - OY) / TILE);
    hoverTile = tx >= 0 && ty >= 0 && tx < W && ty < H ? { x: tx, y: ty } : null;
    if (hoverTile) { const u = unitAt(state, tx, ty); if (u && !forecastTarget) inspect = u; }
  } else {
    hoverMission = -1;
    MAPS.forEach((m, i) => { const cx = 52 + (i % 4) * 300, cy = 142 + Math.floor(i / 4) * 196;
      if (p.x >= cx && p.x < cx + 276 && p.y >= cy && p.y < cy + 178) hoverMission = i; });
  }
});
canvas.addEventListener('click', e => {
  const p = canvasPos(e);
  if (showHelp) { showHelp = false; return; }
  if (screen === 'campaign') {
    if (hoverMission >= 0 && hoverMission <= unlocked) { beep(520, .06); startBattle(hoverMission); }
    return;
  }
  if (state.over) {
    if (state.over === 'victory' && state.mapIndex < MAPS.length - 1) startBattle(state.mapIndex + 1);
    else screen = 'campaign';
    return;
  }
  for (const b of BUTTONS) if (p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) {
    if (b.id === 'skill') useSkill();
    else if (b.id === 'wait' && heroTurn()) { state.log.unshift(`${current().name} waits.`); finishHeroTurn(); }
    else if (b.id === 'help') showHelp = true;
    else if (b.id === 'campaign') screen = 'campaign';
    else if (b.id === 'restart') startBattle(state.mapIndex);
    return;
  }
  const tx = Math.floor((p.x - OX) / TILE), ty = Math.floor((p.y - OY) / TILE);
  if (tx >= 0 && ty >= 0 && tx < W && ty < H) { cursor = { x: tx, y: ty }; clickTile(tx, ty); }
});

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h') { showHelp = !showHelp; return; }
  if (showHelp) { if (k === 'escape') showHelp = false; return; }
  if (k === 'm') { muted = !muted; return; }
  if (screen === 'campaign') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= MAPS.length && n - 1 <= unlocked) startBattle(n - 1);
    else if (k === 'enter') startBattle(Math.min(unlocked, MAPS.length - 1));
    return;
  }
  if (state.over) {
    if (k === 'r') startBattle(state.mapIndex);
    else if (k === 'enter' || k === 'c') {
      if (k === 'enter' && state.over === 'victory' && state.mapIndex < MAPS.length - 1) startBattle(state.mapIndex + 1);
      else screen = 'campaign';
    }
    return;
  }
  if (k === 'arrowleft') cursor.x = Math.max(0, cursor.x - 1);
  else if (k === 'arrowright') cursor.x = Math.min(W - 1, cursor.x + 1);
  else if (k === 'arrowup') cursor.y = Math.max(0, cursor.y - 1);
  else if (k === 'arrowdown') cursor.y = Math.min(H - 1, cursor.y + 1);
  else if (k === 'enter' || k === ' ') { e.preventDefault(); clickTile(cursor.x, cursor.y); }
  else if (k === 's') useSkill();
  else if (k === 'w' && heroTurn()) { state.log.unshift(`${current().name} waits.`); finishHeroTurn(); }
  else if (k === 'escape') { forecastTarget = null; skillArmed = false; }
  else if (k === 'c') screen = 'campaign';
  else if (k === 'r') startBattle(state.mapIndex);
  else if (k === 'tab') {
    e.preventDefault();
    const heroes = state.units.filter(u => u.alive && u.side === 'hero');
    const i = heroes.indexOf(inspect);
    inspect = heroes[(i + 1) % heroes.length];
    cursor = { x: inspect.x, y: inspect.y };
  }
});

// ---- Screenshot staging (?shot=cover|forecast|campaign|victory): real game states, seeded.
function stage(shot) {
  if (shot === 'campaign') { unlocked = 7; stars = { 0: 3, 1: 2, 2: 3, 3: 1 }; screen = 'campaign'; return; }
  if (shot === 'cover') {
    startBattle(5, 11);                       // Fort Cinderfall: fort, forest, boss, 9 foes
    state.round = 3;
    const hurt = [['Bram', 24], ['Sylvi', 19], ['Ashka', 22], ['Nox', 17]];
    for (const [n, hp] of hurt) { const u = state.units.find(x => x.name === n); if (u) u.hp = hp; }
    for (const u of state.units) if (u.side === 'foe') u.hp = Math.max(6, u.hp - 7);
    // Put the Rogue (fastest hero) up next, mid-map, with foes in reach.
    const nox = state.units.find(u => u.name === 'Nox');
    nox.x = 7; nox.y = 6; nox.poison = 0;
    state.queue = [nox.id, ...state.queue.filter(id => id !== nox.id)];
    state.turnIdx = 0; inspect = nox; moved = false;
    hoverTile = { x: 7, y: 5 }; cursor = { x: 7, y: 6 };
    state.log = ['Nox to act — blue: move range, red: attack reach.', 'Ashka\'s Ember Nova splashed the fort guard for 9.',
      'Warlord\'s Dread Aura: adjacent heroes −2 ATK.', 'Mira mended Bram (+14 HP).'];
    aiAt = Infinity;
    return;
  }
  if (shot === 'forecast') {
    startBattle(0, 11);
    const ashka = state.units.find(u => u.name === 'Ashka');
    const raider = state.units.find(u => u.side === 'foe' && u.type === 'raider');
    ashka.x = raider.x - 1; ashka.y = raider.y + 1; raider.hp = 13;
    state.queue = [ashka.id, ...state.queue.filter(id => id !== ashka.id)];
    state.turnIdx = 0; inspect = ashka; moved = true; forecastTarget = raider;
    hoverTile = { x: raider.x, y: raider.y }; cursor = { x: raider.x, y: raider.y };
    state.log = ['Ashka lines up Ember Nova range…', 'Forecast: check damage, hit % and counter first.'];
    aiAt = Infinity;
    return;
  }
  if (shot === 'victory') {
    startBattle(2, 11);
    state.round = 6; state.kills = 7; state.losses = 1; state.damageDealt = 214;
    for (const u of state.units) if (u.side === 'foe') { u.alive = false; u.hp = 0; }
    const nox = state.units.find(u => u.name === 'Nox'); nox.alive = false; nox.hp = 0;
    state.over = 'victory'; starsEarned = 3; inspect = state.units.find(u => u.name === 'Bram');
    state.log = ['The Warlord has fallen!'];
    aiAt = Infinity;
  }
}
const params = new URLSearchParams(location.search);
if (params.get('shot')) stage(params.get('shot'));
else if (params.get('map')) startBattle(Math.max(0, Math.min(MAPS.length - 1, +params.get('map') || 0)));
requestAnimationFrame(frame);

// Headless playtest hooks (also handy in devtools).
window.__emberline = { startBattle, get state() { return state; }, get screen() { return screen; } };
