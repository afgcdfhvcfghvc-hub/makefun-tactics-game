// EMBERLINE TACTICS — canvas rendering: terrain, unit sprites (drawn vector icons),
// move/attack overlays, initiative turn-order bar, forecast panel, campaign & end screens.
import { TERRAIN, CLASSES, ENEMIES, MAPS, TAGLINE, COUNTS } from './data.js';
import { W, H, key, effSpd, terrainAt } from './engine.js';

export const TILE = 54, OX = 16, OY = 64;
export const tileXY = (x, y) => [OX + x * TILE, OY + y * TILE];

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
export function text(ctx, s, x, y, size = 14, color = '#f3ead8', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function hash(x, y) { let n = (x * 374761393 + y * 668265263) >>> 0; n = (n ^ (n >> 13)) * 1274126177 >>> 0; return ((n ^ (n >> 16)) >>> 0) / 4294967296; }

export function drawTerrainTile(ctx, ch, x, y, t) {
  const [px, py] = tileXY(x, y), terr = TERRAIN[ch], h1 = hash(x, y), h2 = hash(y + 9, x + 3);
  ctx.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
  ctx.fillRect(px, py, TILE, TILE);
  if (ch === '.') { ctx.fillStyle = 'rgba(255,255,220,.25)'; for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + hash(x + i, y) * 42, py + 8 + hash(x, y + i) * 38, 3, 6); }
  if (ch === 'R') { ctx.fillStyle = 'rgba(120,90,40,.35)'; ctx.fillRect(px, py + TILE / 2 - 2, TILE, 4); ctx.fillRect(px + TILE / 2 - 2, py, 4, TILE); }
  if (ch === 'F') for (const [dx, dy, s] of [[14, 30, 13], [34, 22, 16], [24, 40, 11]]) {
    ctx.fillStyle = '#5a3d22'; ctx.fillRect(px + dx - 2, py + dy, 4, 9);
    ctx.fillStyle = '#2c5a2e'; ctx.beginPath(); ctx.moveTo(px + dx, py + dy - s - 8); ctx.lineTo(px + dx - s * .7, py + dy + 2); ctx.lineTo(px + dx + s * .7, py + dy + 2); ctx.fill();
    ctx.fillStyle = '#3a7340'; ctx.beginPath(); ctx.moveTo(px + dx, py + dy - s - 2); ctx.lineTo(px + dx - s * .45, py + dy); ctx.lineTo(px + dx + s * .45, py + dy); ctx.fill();
  }
  if (ch === 'M') {
    ctx.fillStyle = '#6e6659'; ctx.beginPath(); ctx.moveTo(px + 4, py + 46); ctx.lineTo(px + 27, py + 8); ctx.lineTo(px + 50, py + 46); ctx.fill();
    ctx.fillStyle = '#7e7668'; ctx.beginPath(); ctx.moveTo(px + 27, py + 8); ctx.lineTo(px + 50, py + 46); ctx.lineTo(px + 27, py + 46); ctx.fill();
    ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.moveTo(px + 19, py + 21); ctx.lineTo(px + 27, py + 8); ctx.lineTo(px + 35, py + 21); ctx.lineTo(px + 30, py + 17); ctx.lineTo(px + 27, py + 22); ctx.lineTo(px + 23, py + 17); ctx.fill();
  }
  if (ch === 'W') { ctx.strokeStyle = 'rgba(220,245,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 2; i++) {
    const wy = py + 16 + i * 20 + Math.sin(t / 600 + x + y) * 2;
    ctx.beginPath(); ctx.arc(px + 14 + h1 * 10, wy, 7, Math.PI * .15, Math.PI * .85); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + 34 + h2 * 8, wy + 4, 6, Math.PI * .15, Math.PI * .85); ctx.stroke(); } }
  if (ch === 'T') {
    ctx.fillStyle = '#9a8b74'; ctx.fillRect(px + 6, py + 14, 42, 34);
    ctx.fillStyle = '#7d6f5a'; for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 11, py + 6, 7, 10);
    ctx.fillStyle = '#4a3f30'; ctx.fillRect(px + 22, py + 30, 10, 18);
    ctx.fillStyle = '#e8c84a'; ctx.fillRect(px + 25, py + 1, 2, 8); ctx.beginPath(); ctx.moveTo(px + 27, py + 1); ctx.lineTo(px + 36, py + 4); ctx.lineTo(px + 27, py + 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,40,25,.28)'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
}

const ICON_PATHS = {
  shield: c => { c.moveTo(0,-11); c.lineTo(9,-7); c.lineTo(9,2); c.quadraticCurveTo(9,9,0,13); c.quadraticCurveTo(-9,9,-9,2); c.lineTo(-9,-7); c.closePath(); },
  bow: c => { c.arc(-2,0,11,-1.2,1.2); c.moveTo(4,-10); c.lineTo(-2,0); c.lineTo(4,10); },
  flame: c => { c.moveTo(0,-13); c.quadraticCurveTo(9,-3,6,5); c.quadraticCurveTo(3,12,-3,11); c.quadraticCurveTo(-10,9,-7,0); c.quadraticCurveTo(-4,-6,0,-13); },
  cross: c => { c.rect(-3,-11,6,22); c.rect(-10,-4,20,7); },
  lance: c => { c.moveTo(-11,11); c.lineTo(7,-7); c.moveTo(4,-12); c.lineTo(12,-12); c.lineTo(12,-4); c.lineTo(7,-7); },
  wing: c => { c.moveTo(-12,8); c.quadraticCurveTo(-4,-12,12,-11); c.quadraticCurveTo(4,-3,10,0); c.quadraticCurveTo(2,2,6,8); c.quadraticCurveTo(-4,6,-12,8); },
  dagger: c => { c.moveTo(10,-12); c.lineTo(2,4); c.lineTo(-4,10); c.moveTo(-8,4); c.lineTo(2,12); },
  bolt: c => { c.moveTo(-12,10); c.lineTo(8,-8); c.moveTo(2,-12); c.lineTo(12,-12); c.lineTo(12,-2); c.moveTo(-12,2); c.lineTo(-4,10); },
  axe: c => { c.moveTo(-8,12); c.lineTo(6,-8); c.moveTo(0,-12); c.quadraticCurveTo(13,-8,10,3); c.quadraticCurveTo(4,-2,0,-2); },
  club: c => { c.moveTo(-6,12); c.lineTo(3,-4); c.arc(6,-7,6,0,7); },
  hex: c => { for (let i=0;i<6;i++){ const a=i*Math.PI/3; const px=Math.cos(a)*11, py=Math.sin(a)*11; i?c.lineTo(px,py):c.moveTo(px,py);} c.closePath(); c.moveTo(0,-5); c.arc(0,0,5,0,7); },
  ghost: c => { c.arc(0,-2,9,Math.PI,0); c.lineTo(9,11); c.lineTo(4,7); c.lineTo(0,11); c.lineTo(-4,7); c.lineTo(-9,11); c.lineTo(-9,-2); },
  fang: c => { c.moveTo(-8,-11); c.quadraticCurveTo(-6,4,0,13); c.quadraticCurveTo(2,2,8,-11); c.quadraticCurveTo(0,-6,-8,-11); },
  rock: c => { c.moveTo(-11,9); c.lineTo(-7,-6); c.lineTo(2,-12); c.lineTo(11,-4); c.lineTo(9,9); c.closePath(); },
  crown: c => { c.moveTo(-12,9); c.lineTo(-12,-6); c.lineTo(-5,1); c.lineTo(0,-11); c.lineTo(5,1); c.lineTo(12,-6); c.lineTo(12,9); c.closePath(); },
};

export function drawUnit(ctx, u, t, opts = {}) {
  const [px, py] = tileXY(u.x, u.y);
  const cx = px + TILE / 2, bob = Math.sin(t / 350 + u.id * 1.7) * 1.6;
  const cy = py + TILE / 2 - 2 + bob;
  ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.beginPath(); ctx.ellipse(cx, py + TILE - 7, 17, 5, 0, 0, 7); ctx.fill();
  if (opts.current) { ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, py + TILE - 7, 21 + Math.sin(t / 180) * 2, 7, 0, 0, 7); ctx.stroke(); }
  if (opts.selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4); }
  // body disc + class icon
  ctx.fillStyle = u.color; ctx.strokeStyle = u.side === 'hero' ? '#dff2ff' : '#ffd9d0'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = '#fff'; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); (ICON_PATHS[u.icon] || ICON_PATHS.shield)(ctx);
  if (['shield','flame','cross','wing','fang','rock','crown'].includes(u.icon)) ctx.fill(); else ctx.stroke();
  ctx.restore();
  if (u.boss) text(ctx, '★ BOSS', cx, py + 7, 10, '#ffd94d', 'center', 800);
  // HP bar + numbers
  const bw = 44, bx = cx - bw / 2, by = py + TILE - 13;
  ctx.fillStyle = 'rgba(10,14,10,.75)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
  ctx.fillStyle = u.hp / u.maxHp > .5 ? '#57d95e' : u.hp / u.maxHp > .25 ? '#f2c14e' : '#e74c3c';
  ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 6);
  text(ctx, `${u.hp}`, bx + bw + 3, by + 3, 10, '#fff', 'left', 800);
  if (u.poison > 0) text(ctx, '☠', px + 8, py + 9, 12, '#b6ff7a', 'center', 800);
  if (u.guard > 0) text(ctx, '⛨', px + TILE - 8, py + 9, 12, '#aee2ff', 'center', 800);
  if (u.acted && !opts.current) { ctx.fillStyle = 'rgba(20,24,20,.45)'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.fill(); }
}

export function drawTopBar(ctx, state, screen) {
  const g = ctx.createLinearGradient(0, 0, 1280, 0); g.addColorStop(0, '#1d2733'); g.addColorStop(.6, '#27313d'); g.addColorStop(1, '#3a2b22');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 54);
  text(ctx, '⚔ EMBERLINE TACTICS', 16, 20, 21, '#ffd94d', 'left', 900);
  text(ctx, 'Initiative-order tactics — every hero and foe acts in speed order', 16, 41, 11.5, '#c9d4de');
  text(ctx, TAGLINE.toUpperCase(), 1264, 20, 13, '#ffb26b', 'right', 800);
  if (state && screen === 'battle') {
    const foes = state.units.filter(u => u.alive && u.side === 'foe').length;
    const heroes = state.units.filter(u => u.alive && u.side === 'hero').length;
    text(ctx, `${state.map.name}   ·   Round ${state.round}   ·   Heroes ${heroes}/8   ·   Foes ${foes}   ·   Objective: ${state.map.objective === 'boss' ? 'Defeat the Warlord ★' : 'Rout every foe'}`, 1264, 41, 12, '#e8f0e8', 'right', 700);
  } else text(ctx, 'Mouse + keyboard · Enter starts · H help', 1264, 41, 12, '#c9d4de', 'right');
}

export function drawTurnOrder(ctx, state, current) {
  const x = OX, y = OY + H * TILE + 10, w = W * TILE;
  ctx.fillStyle = 'rgba(18,24,30,.92)'; rr(ctx, x, y, w, 86, 10); ctx.fill();
  text(ctx, 'TURN ORDER  (initiative = SPD, fastest acts first)', x + 12, y + 15, 11, '#9fb4c4', 'left', 800);
  const order = state.queue.map(id => state.units.find(u => u.id === id)).filter(Boolean);
  order.forEach((u, i) => {
    const step = Math.min(53, (w - 56) / Math.max(1, order.length - 1)); const cx = x + 30 + i * step, cy = y + 52;
    if (cx > x + w - 24) return;
    ctx.globalAlpha = u.alive ? (u.acted ? .38 : 1) : .15;
    ctx.fillStyle = u.color; ctx.strokeStyle = current && u.id === current.id ? '#ffd94d' : u.side === 'hero' ? '#dff2ff' : '#ffb3a0';
    ctx.lineWidth = current && u.id === current.id ? 3.5 : 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, current && u.id === current.id ? 21 : 17, 0, 7); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(.72, .72); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); (ICON_PATHS[u.icon] || ICON_PATHS.shield)(ctx);
    if (['shield','flame','cross','wing','fang','rock','crown'].includes(u.icon)) ctx.fill(); else ctx.stroke();
    ctx.restore();
    text(ctx, u.name.slice(0, 6), cx, cy + 27, 9, u.side === 'hero' ? '#bfe0ff' : '#ffc4b3', 'center', 700);
    text(ctx, `${effSpd(u)}`, cx + 15, cy - 15, 9.5, '#ffd94d', 'center', 900);
    if (!u.alive) text(ctx, '✕', cx, cy, 18, '#ff5a4d', 'center', 900);
    ctx.globalAlpha = 1;
    if (i < order.length - 1) text(ctx, '›', cx + step / 2, cy, 15, '#5f7384', 'center', 800);
  });
}

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(18,24,30,.94)'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,.35)'; ctx.lineWidth = 1.2; rr(ctx, x, y, w, h, 10); ctx.stroke();
  if (title) text(ctx, title, x + 12, y + 16, 11.5, '#ffd94d', 'left', 900);
}

export function drawUnitCard(ctx, u, x, y, w, label) {
  panel(ctx, x, y, w, 118, label);
  ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x + 34, y + 52, 22, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x + 34, y + 52); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
  ctx.beginPath(); (ICON_PATHS[u.icon] || ICON_PATHS.shield)(ctx);
  if (['shield','flame','cross','wing','fang','rock','crown'].includes(u.icon)) ctx.fill(); else ctx.stroke(); ctx.restore();
  text(ctx, `${u.name}  ·  Lv${u.level} ${u.clsName}${u.boss ? ' ★' : ''}`, x + 66, y + 38, 16, '#fff', 'left', 900);
  text(ctx, `HP ${u.hp}/${u.maxHp}   ATK ${u.atk}   DEF ${u.def}   SPD ${effSpd(u)}`, x + 66, y + 58, 13, '#cfe3cf', 'left', 700);
  text(ctx, `Move ${u.move}   Range ${u.min}–${u.max}${u.fly ? '   ✈ flies' : ''}   ${u.side === 'hero' ? 'HERO' : 'FOE'}`, x + 66, y + 76, 12.5, '#a9c2d4', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 12, y + 90, w - 24, 7);
  ctx.fillStyle = u.hp / u.maxHp > .5 ? '#57d95e' : '#f2c14e'; ctx.fillRect(x + 12, y + 90, (w - 24) * u.hp / u.maxHp, 7);
  text(ctx, `✦ ${u.skill.name}: ${u.skill.text}${u.side === 'hero' ? (u.cd > 0 ? `  (ready in ${u.cd})` : '  (READY — S)') : ''}`, x + 12, y + 108, 11, '#ffd9a0', 'left', 600);
}

export function drawForecast(ctx, att, def, f, x, y, w) {
  panel(ctx, x, y, w, 150, '⚔  ATTACK FORECAST — click foe again to strike');
  const col = (u, cx) => {
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(cx, y + 58, 24, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(cx, y + 58); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); (ICON_PATHS[u.icon] || ICON_PATHS.shield)(ctx);
    if (['shield','flame','cross','wing','fang','rock','crown'].includes(u.icon)) ctx.fill(); else ctx.stroke(); ctx.restore();
    text(ctx, u.name, cx, y + 94, 13.5, '#fff', 'center', 900);
    text(ctx, `${u.clsName} · HP ${u.hp}/${u.maxHp}`, cx, y + 111, 11, '#a9c2d4', 'center', 700);
  };
  col(att, x + 62); col(def, x + w - 62);
  text(ctx, `${f.dmg} DMG`, x + w / 2, y + 48, 24, f.kills ? '#ff6b5a' : '#ffd94d', 'center', 900);
  text(ctx, `${f.hit}% hit · ${f.crit}% crit${f.kills ? ' · LETHAL!' : ''}`, x + w / 2, y + 72, 13, '#e8f0e8', 'center', 800);
  text(ctx, `on ${f.terrName} (+${f.terrDef} DEF)`, x + w / 2, y + 90, 11.5, '#9fb4c4', 'center', 600);
  text(ctx, f.counter > 0 ? `counter: ${f.counter} dmg back` : 'no counterattack', x + w / 2, y + 108, 12, f.counter > 0 ? '#ffb3a0' : '#8fd98f', 'center', 700);
  text(ctx, `➜  ${def.name} HP ${def.hp} → ${Math.max(0, def.hp - f.dmg)}`, x + w / 2, y + 130, 12.5, '#fff', 'center', 800);
}

export function drawCampaign(ctx, unlocked, stars, hover, t) {
  // backdrop: stylised ember map
  const g = ctx.createLinearGradient(0, 54, 0, 720); g.addColorStop(0, '#22303a'); g.addColorStop(1, '#171d24');
  ctx.fillStyle = g; ctx.fillRect(0, 54, 1280, 666);
  for (let i = 0; i < 90; i++) { const ex = hash(i, 3) * 1280, ey = 60 + ((hash(i, 7) * 660 + t / 22) % 660);
    ctx.fillStyle = `rgba(255,${140 + hash(i,1) * 80 | 0},60,${.25 + hash(i,2) * .5})`; ctx.beginPath(); ctx.arc(ex, ey, 1.6 + hash(i,4) * 2.2, 0, 7); ctx.fill(); }
  text(ctx, 'CAMPAIGN — THE EMBERLINE WAR', 640, 92, 30, '#ffd94d', 'center', 900);
  text(ctx, `Out-plan the warband in initiative order across ${COUNTS.maps} maps · ${COUNTS.classes} hero classes · ${COUNTS.enemies} enemy types · ${COUNTS.skills} skills`, 640, 120, 15, '#e8ddc8', 'center', 700);
  MAPS.forEach((m, i) => {
    const cx = 52 + (i % 4) * 300, cy = 142 + Math.floor(i / 4) * 196, w = 276, h = 178;
    const locked = i > unlocked;
    ctx.fillStyle = hover === i && !locked ? 'rgba(64,52,34,.97)' : 'rgba(24,32,40,.96)';
    rr(ctx, cx, cy, w, h, 12); ctx.fill();
    ctx.strokeStyle = locked ? '#3c4754' : '#c99b3f'; ctx.lineWidth = hover === i ? 3 : 1.6; rr(ctx, cx, cy, w, h, 12); ctx.stroke();
    // mini map preview
    const ms = 11, mx = cx + 14, my = cy + 38;
    m.rows.forEach((row, ry) => [...row].forEach((ch, rx) => { ctx.fillStyle = TERRAIN[ch].color; ctx.fillRect(mx + rx * ms, my + ry * ms, ms - 1, ms - 1); }));
    for (const [, fx, fy] of m.foes) { ctx.fillStyle = '#ff5a4d'; ctx.beginPath(); ctx.arc(mx + fx * ms + 5, my + fy * ms + 5, 3.4, 0, 7); ctx.fill(); }
    for (const [hx, hy] of m.heroes) { ctx.fillStyle = '#6fc3ff'; ctx.beginPath(); ctx.arc(mx + hx * ms + 5, my + hy * ms + 5, 3.4, 0, 7); ctx.fill(); }
    text(ctx, locked ? `🔒 ${m.name}` : m.name, cx + 14, cy + 20, 16.5, locked ? '#7d8a96' : '#fff', 'left', 900);
    text(ctx, m.objective === 'boss' ? '★ Boss' : '⚔ Rout', mx + 16 * ms + 14, my + 92, 12, '#ffb26b', 'left', 800);
    text(ctx, `${m.foes.length} foes`, mx + 16 * ms + 14, my + 22, 13, '#ffc4b3', 'left', 800);
    text(ctx, '8 heroes', mx + 16 * ms + 14, my + 44, 13, '#bfe0ff', 'left', 800);
    text(ctx, '★'.repeat(stars[i] || 0) + '☆'.repeat(3 - (stars[i] || 0)), mx + 16 * ms + 14, my + 70, 16, '#ffd94d', 'left', 900);
    wrapText(ctx, m.brief, cx + 14, cy + h - 30, w - 28, 12, '#c9d4de');
  });
  // roster strip
  const ry = 548;
  panel(ctx, 52, ry, 1176, 104, `YOUR SQUAD — ${COUNTS.classes} CLASSES, ${COUNTS.skills} SKILLS (hover a unit in battle for its skill)`);
  Object.values(CLASSES).forEach((c, i) => {
    const cx = 118 + i * 146, cy = ry + 52;
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); (ICON_PATHS[c.icon] || ICON_PATHS.shield)(ctx);
    if (['shield','flame','cross','wing','fang','rock','crown'].includes(c.icon)) ctx.fill(); else ctx.stroke(); ctx.restore();
    text(ctx, c.name, cx, cy + 36, 12.5, '#fff', 'center', 800);
    text(ctx, `MV${c.move} RG${c.min}–${c.max} SPD${c.spd}`, cx, cy + 51, 10.5, '#9fb4c4', 'center', 700);
  });
  text(ctx, 'Click a mission (or press 1–8) · Forest +2 DEF/+20 avoid · Mountain +3 DEF · Fort heals 6/round · Water blocks all but flyers', 640, 682, 13.5, '#a9c2d4', 'center', 700);
  text(ctx, 'Keys: click move/attack · S skill · W wait · Tab next hero · Esc cancel · H help · M mute', 640, 704, 12.5, '#7d8a96', 'center', 600);
}

export function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = s.split(' '); let line = '', ly = y;
  for (const wd of words) {
    if (ctx.measureText(line + wd).width > maxW && line) { text(ctx, line, x, ly, size, color); line = ''; ly += size + 3; }
    line += wd + ' ';
  }
  if (line) text(ctx, line.trim(), x, ly, size, color);
}

export function drawEnd(ctx, state, starsEarned) {
  ctx.fillStyle = 'rgba(8,10,14,.72)'; ctx.fillRect(0, 54, 1280, 666);
  const win = state.over === 'victory';
  const x = 340, y = 150, w = 600, h = 420;
  ctx.fillStyle = 'rgba(22,29,37,.98)'; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = win ? '#ffd94d' : '#e74c3c'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, win ? '🏆 VICTORY!' : '☠ DEFEAT', 640, y + 62, 52, win ? '#ffd94d' : '#ff6b5a', 'center', 900);
  text(ctx, `${state.map.name} — ${win ? (state.map.objective === 'boss' ? 'The Warlord has fallen.' : 'Every foe routed.') : 'The ember line breaks…'}`, 640, y + 108, 17, '#e8ddc8', 'center', 700);
  if (win) text(ctx, '★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned), 640, y + 152, 40, '#ffd94d', 'center', 900);
  const heroesLeft = state.units.filter(u => u.alive && u.side === 'hero').length;
  const rows = [
    ['Rounds fought', state.round], ['Foes defeated', state.kills], ['Heroes standing', `${heroesLeft} / 8`],
    ['Damage dealt', state.damageDealt], ['Heroes lost', state.losses],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 150, y + 205 + i * 34, 16, '#a9c2d4', 'left', 700);
    text(ctx, `${v}`, x + w - 150, y + 205 + i * 34, 18, '#fff', 'right', 900);
  });
  text(ctx, win && state.mapIndex < MAPS.length - 1 ? 'Enter / click: next mission  ·  C: campaign map' : 'Enter / click: campaign map  ·  R: retry this map', 640, y + h - 34, 15, '#ffd9a0', 'center', 800);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,10,14,.78)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 90, 700, 540, 'HOW TO PLAY — EMBERLINE TACTICS');
  const lines = [
    'Every unit acts once per round in initiative (SPD) order — watch the TURN ORDER bar.',
    'On a hero turn: blue tiles = move range (terrain costs apply), red tint = attack reach.',
    'Click a blue tile to move, then click a foe in range: the FORECAST shows damage,',
    'hit %, crit, terrain DEF and counterattack before you commit. Click again to strike.',
    'S = class skill (Volley, Ember Nova, Mend, Charge, Divebomb, Venom, Piercing Bolt,',
    'Shieldwall) · W = wait · Tab = inspect next hero · Esc = cancel · Arrows + Enter also play.',
    '',
    'Terrain: Forest +2 DEF +20 avoid (cost 2) · Mountain +3 DEF (cost 3) · Fort +3 DEF,',
    'heals 6/round · Water impassable except Skyriders/Wraiths · Road/plain cost 1.',
    'Archers & ballistae cannot hit adjacent foes — keep them behind the line.',
    'Enemy skills are real: golems shrug off ranged fire, wolves strike twice, hexers slow you.',
    '',
    `${TAGLINE}. Win maps to unlock the next; earn up to 3 stars (speed + survivors).`,
    'Press H or Esc to close.',
  ];
  lines.forEach((l, i) => text(ctx, l, 330, 150 + i * 32, 15.5, '#e8f0e8', 'left', 600));
}
