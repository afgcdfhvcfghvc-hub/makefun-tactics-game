// EMBERLINE TACTICS — rules engine: initiative queue, Dijkstra movement, combat forecast,
// skills, terrain effects and enemy AI. Pure logic, no DOM, so it can be playtested headlessly.
import { TERRAIN, CLASSES, ENEMIES, HEROES, MAPS } from './data.js';

export const W = 16, H = 10;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
let uid = 1;

export function makeUnit(side, typeKey, name, x, y, level = 1) {
  const base = side === 'hero' ? CLASSES[typeKey] : ENEMIES[typeKey];
  const grow = level - 1;
  return {
    id: uid++, side, type: typeKey, name, x, y, level,
    clsName: base.name, icon: base.icon, color: base.color, fly: !!base.fly, boss: !!base.boss,
    maxHp: base.hp + grow * 3, hp: base.hp + grow * 3,
    atk: base.atk + grow, def: base.def + Math.floor(grow / 2), spd: base.spd,
    move: base.move, min: base.min, max: base.max, skill: base.skill,
    cd: 0, poison: 0, guard: 0, slow: 0, movedTiles: 0, acted: false, alive: true,
  };
}

export function newBattle(mapIndex, seed = 1) {
  const map = MAPS[mapIndex];
  const units = [];
  HEROES.forEach((h, i) => units.push(makeUnit('hero', h.cls, h.name, map.heroes[i][0], map.heroes[i][1], 1 + Math.floor(mapIndex * 0.75))));
  map.foes.forEach(([t, x, y]) => units.push(makeUnit('foe', t, ENEMIES[t].name, x, y, 1 + Math.floor(mapIndex / 4))));
  const state = {
    mapIndex, map, units, round: 1, queue: [], turnIdx: 0, over: null,
    rngState: seed * 2654435761 >>> 0, log: [], kills: 0, losses: 0, damageDealt: 0,
  };
  startRound(state);
  return state;
}

export function rng(state) { // deterministic LCG so forecasts and replays agree
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

export const terrainAt = (state, x, y) => TERRAIN[state.map.rows[y][x]];
export const unitAt = (state, x, y) => state.units.find(u => u.alive && u.x === x && u.y === y);
export const effSpd = u => u.spd - (u.slow > 0 ? 3 : 0);

export function startRound(state) {
  for (const u of state.units) {
    if (!u.alive) continue;
    u.acted = false; u.movedTiles = 0;
    if (u.cd > 0) u.cd--;
    if (u.guard > 0) u.guard--;
    if (u.slow > 0) u.slow--;
    if (u.poison > 0) { u.poison--; hurt(state, u, 5, 'poison'); }
    const t = terrainAt(state, u.x, u.y);
    if (t.heal && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + t.heal);
  }
  state.queue = state.units.filter(u => u.alive)
    .sort((a, b) => effSpd(b) - effSpd(a) || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1))
    .map(u => u.id);
  state.turnIdx = 0;
  checkEnd(state);
}

export function currentUnit(state) {
  while (state.turnIdx < state.queue.length) {
    const u = state.units.find(x => x.id === state.queue[state.turnIdx]);
    if (u && u.alive && !u.acted) return u;
    state.turnIdx++;
  }
  return null;
}

export function advanceTurn(state) {
  const u = currentUnit(state);
  if (u) u.acted = true;
  state.turnIdx++;
  if (!currentUnit(state) && !state.over) { state.round++; startRound(state); }
  checkEnd(state);
  return currentUnit(state);
}

// Dijkstra over terrain costs; foes block, allies can be passed but not stopped on.
export function moveRange(state, u) {
  const cost = new Map([[key(u.x, u.y), 0]]);
  const prev = new Map();
  const open = [[0, u.x, u.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = open.shift();
    if (c > (cost.get(key(x, y)) ?? 1e9)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const step = u.fly ? 1 : terrainAt(state, nx, ny).cost;
      if (step >= 99) continue;
      const nc = c + step;
      if (nc <= u.move && nc < (cost.get(key(nx, ny)) ?? 1e9)) {
        cost.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y)); open.push([nc, nx, ny]);
      }
    }
  }
  const tiles = new Map();
  for (const [k, c] of cost) {
    const [x, y] = k.split(',').map(Number);
    if (!unitAt(state, x, y) || (x === u.x && y === u.y)) tiles.set(k, { x, y, cost: c });
  }
  return { tiles, prev };
}

export function pathTo(range, u, x, y) {
  const path = []; let k = key(x, y);
  while (k && k !== key(u.x, u.y)) { const [px, py] = k.split(',').map(Number); path.unshift({ x: px, y: py }); k = range.prev.get(k); }
  return path;
}

// Tiles a unit could attack after moving (red overlay), and foes attackable from a given tile.
export function attackTilesFrom(state, u, x, y) {
  const out = [];
  const maxR = u.max + (u.type === 'cultarcher' && state.map.rows[y][x] === 'M' ? 2 : 0);
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d >= u.min && d <= maxR) out.push({ x: tx, y: ty });
  }
  return out;
}
export function threatTiles(state, u, range) {
  const set = new Map();
  for (const t of range.tiles.values())
    for (const a of attackTilesFrom(state, u, t.x, t.y)) set.set(key(a.x, a.y), a);
  return set;
}
export const targetsFrom = (state, u, x, y) =>
  attackTilesFrom(state, u, x, y).map(t => unitAt(state, t.x, t.y)).filter(t => t && t.side !== u.side);

export function forecast(state, att, def, opts = {}) {
  const terr = terrainAt(state, def.x, def.y);
  let atk = att.atk + (opts.bonus || 0);
  if (att.skill.kind === 'reckless' && att.hp < att.maxHp / 2) atk += 3;
  if (def.skill.kind === 'dread' || att.side === 'hero' && state.units.some(u => u.alive && u.boss && dist(u, att) === 1)) atk -= 2;
  let defStat = def.def + (opts.ignoreTerrain ? 0 : terr.def) + (def.guard > 0 ? 6 : 0);
  if (att.skill.kind === 'crush') defStat -= 3;
  let dmg = Math.max(1, atk - defStat);
  if (def.skill.kind === 'bulwark' && dist(att, def) >= 2) dmg = Math.max(1, Math.floor(dmg / 2));
  let hit = 92 - terr.avoid - (def.skill.kind === 'phase' && (terr.name === 'Forest' || terr.name === 'Mountain') ? 30 : 0)
    + (att.level - def.level) * 2;
  hit = Math.max(35, Math.min(100, hit));
  const crit = att.type === 'rogue' ? 25 : 10;
  const counter = !opts.noCounter && def.alive && dist(att, def) >= def.min && dist(att, def) <= def.max
    ? Math.max(1, def.atk - (att.def + terrainAt(state, att.x, att.y).def)) : 0;
  return { dmg, hit, crit, counter, kills: dmg >= def.hp, terrName: terr.name, terrDef: terr.def };
}

function hurt(state, u, dmg, why) {
  if (!u.alive) return 0;
  u.hp -= dmg;
  if (u.side === 'foe') state.damageDealt += dmg;
  if (u.hp <= 0) {
    u.hp = 0; u.alive = false;
    if (u.side === 'foe') state.kills++; else state.losses++;
    state.log.unshift(`${u.name} falls${why ? ' (' + why + ')' : ''}!`);
  }
  return dmg;
}

export function doAttack(state, att, def, opts = {}) {
  const f = forecast(state, att, def, opts);
  const events = [];
  const strikes = att.skill.kind === 'harrier' && att.movedTiles >= 4 ? 2 : 1;
  for (let i = 0; i < strikes && def.alive; i++) {
    const scale = strikes === 2 ? 0.6 : (opts.scale || 1);
    if (rng(state) * 100 < f.hit) {
      const crit = rng(state) * 100 < f.crit;
      const dmg = Math.max(1, Math.round(f.dmg * scale * (crit ? 1.6 : 1)));
      hurt(state, def, dmg);
      events.push({ type: 'hit', att, def, dmg, crit });
      if (att.skill.kind === 'wither') def.slow = 2;
      if (opts.poison) def.poison = 3;
    } else events.push({ type: 'miss', att, def, dmg: 0 });
  }
  if (def.alive && f.counter > 0 && att.alive && !opts.noCounter) {
    if (rng(state) * 100 < 85) { hurt(state, att, f.counter); events.push({ type: 'counter', att: def, def: att, dmg: f.counter }); }
    else events.push({ type: 'miss', att: def, def: att, dmg: 0 });
  }
  state.log.unshift(`${att.name} ${events[0]?.type === 'miss' ? 'misses' : 'hits'} ${def.name}${events[0]?.dmg ? ' for ' + events[0].dmg : ''}.`);
  checkEnd(state);
  return events;
}

// Hero skills (button). Returns events; target may be null for self/area skills.
export function doSkill(state, u, target) {
  const k = u.skill.kind; const events = [];
  u.cd = u.skill.cd || 3;
  if (k === 'guard') { u.guard = 2; state.log.unshift(`${u.name} raises Shieldwall (+6 DEF).`); events.push({ type: 'buff', def: u, dmg: 0 }); }
  else if (k === 'mend' && target) { const amt = Math.min(14, target.maxHp - target.hp); target.hp += amt; state.log.unshift(`${u.name} mends ${target.name} (+${amt} HP).`); events.push({ type: 'heal', def: target, dmg: -amt }); }
  else if (k === 'volley' && target) {
    events.push(...doAttack(state, u, target, { scale: 1 }));
    for (const o of state.units.filter(x => x.alive && x.side !== u.side && x !== target && dist(x, target) === 1))
      events.push(...doAttack(state, u, o, { scale: 0.6, noCounter: true }));
  } else if (k === 'nova' && target) {
    for (const o of state.units.filter(x => x.alive && x.side !== u.side && dist(x, target) <= 1))
      events.push(...doAttack(state, u, o, { scale: 0.7, noCounter: true }));
  } else if (k === 'charge' && target) events.push(...doAttack(state, u, target, { bonus: Math.min(6, u.movedTiles) }));
  else if (k === 'dive' && target) {
    events.push(...doAttack(state, u, target, { ignoreTerrain: true }));
    // retreat up to 2 tiles away from the target
    for (let i = 0; i < 2; i++) {
      const opts = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => ({ x: u.x+dx, y: u.y+dy }))
        .filter(p => p.x>=0 && p.y>=0 && p.x<W && p.y<H && !unitAt(state,p.x,p.y) && (u.fly || terrainAt(state,p.x,p.y).cost < 99))
        .sort((a,b) => dist(b,target) - dist(a,target));
      if (opts[0] && dist(opts[0], target) > dist(u, target)) { u.x = opts[0].x; u.y = opts[0].y; }
    }
  } else if (k === 'venom' && target) events.push(...doAttack(state, u, target, { poison: true }));
  else if (k === 'pierce' && target) {
    events.push(...doAttack(state, u, target, {}));
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    const beyond = unitAt(state, target.x + dx, target.y + dy);
    if (beyond && beyond.side !== u.side) events.push(...doAttack(state, u, beyond, { noCounter: true }));
  }
  checkEnd(state);
  return events;
}

export function checkEnd(state) {
  if (state.over) return state.over;
  const foes = state.units.filter(u => u.alive && u.side === 'foe');
  const heroes = state.units.filter(u => u.alive && u.side === 'hero');
  if (!heroes.length) state.over = 'defeat';
  else if (state.map.objective === 'boss' ? !foes.some(u => u.boss) : !foes.length) state.over = 'victory';
  return state.over;
}

// ---- AI: score every (destination, target) pair; healers mend, others hunt the best trade.
export function aiPlan(state, u) {
  const range = moveRange(state, u);
  const foesOf = state.units.filter(x => x.alive && x.side !== u.side);
  let best = null;
  for (const t of range.tiles.values()) {
    const terrBonus = terrainAt(state, t.x, t.y).def * 1.5;
    for (const target of targetsFrom(state, u, t.x, t.y)) {
      const ghost = { ...u, x: t.x, y: t.y, movedTiles: t.cost };
      const f = forecast(state, ghost, target);
      let score = f.dmg * f.hit / 100 + (f.kills ? 40 : 0) - f.counter * 0.7 + terrBonus - t.cost * 0.2;
      if (target.hp <= f.dmg) score += 25;
      if (u.side === 'hero' && target.boss) score += 18;
      score += (1 - target.hp / target.maxHp) * 6;
      if (!best || score > best.score) best = { score, dest: t, target };
    }
    if (!best || best.target == null) {
      const nearest = Math.min(...foesOf.map(f => Math.abs(f.x - t.x) + Math.abs(f.y - t.y)));
      const score = -nearest * 2 + terrBonus;
      if (!best || score > best.score) best = { score, dest: t, target: null };
    }
  }
  return best;
}

export function aiTakeTurn(state, u) {
  const events = [];
  if (u.type === 'cleric') {
    const hurtAlly = state.units.filter(x => x.alive && x.side === u.side && x.hp < x.maxHp - 6)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurtAlly && u.cd === 0) {
      const range = moveRange(state, u);
      const spot = [...range.tiles.values()].filter(t => Math.abs(t.x - hurtAlly.x) + Math.abs(t.y - hurtAlly.y) <= 3)
        .sort((a, b) => a.cost - b.cost)[0];
      if (spot) { u.movedTiles = spot.cost; u.x = spot.x; u.y = spot.y; events.push(...doSkill(state, u, hurtAlly)); return events; }
    }
  }
  const plan = aiPlan(state, u);
  if (plan) {
    u.movedTiles = plan.dest.cost; u.x = plan.dest.x; u.y = plan.dest.y;
    if (plan.target && plan.target.alive) {
      if (u.side === 'hero' && u.cd === 0 && ['charge','venom','dive','pierce','volley','nova'].includes(u.skill.kind))
        events.push(...doSkill(state, u, plan.target));
      else events.push(...doAttack(state, u, plan.target));
    }
  }
  return events;
}

// Headless full-battle simulation (both sides AI) — used by the autoplay playtest.
export function simulateBattle(mapIndex, seed = 7, maxRounds = 60) {
  const state = newBattle(mapIndex, seed);
  let guard = 0;
  while (!state.over && state.round <= maxRounds && guard++ < 5000) {
    const u = currentUnit(state);
    if (!u) break;
    aiTakeTurn(state, u);
    advanceTurn(state);
  }
  return { over: state.over || 'timeout', rounds: state.round, kills: state.kills, losses: state.losses,
           heroesLeft: state.units.filter(u => u.alive && u.side === 'hero').length };
}
