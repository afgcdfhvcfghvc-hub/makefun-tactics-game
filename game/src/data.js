// EMBERLINE TACTICS — content tables: 8 maps, 8 hero classes, 8 enemy types, 16 skills, 6 terrains.
// Every number in the title/HUD is counted from these tables (see COUNTS at the bottom).
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, avoid: 0, color: '#7fae56', dark: '#6b9a48' },
  'R': { name: 'Road', cost: 1, def: 0, avoid: 0, color: '#c9b078', dark: '#b39a5e' },
  'F': { name: 'Forest', cost: 2, def: 2, avoid: 20, color: '#4d7d43', dark: '#3c6534' },
  'M': { name: 'Mountain', cost: 3, def: 3, avoid: 15, color: '#8d8577', dark: '#71695c' },
  'W': { name: 'Water', cost: 99, def: 0, avoid: 0, color: '#3f7fae', dark: '#326a94' },
  'T': { name: 'Fort', cost: 1, def: 3, avoid: 20, heal: 6, color: '#a89a86', dark: '#8a7d68' },
};

// skill: implemented in engine.js (kind drives the effect); cd = cooldown in rounds.
export const CLASSES = {
  knight:   { name: 'Knight',   icon: 'shield', color: '#3f6fd8', hp: 34, atk: 11, def: 7, spd: 5,  move: 4, min: 1, max: 1, skill: { name: 'Shieldwall', kind: 'guard', cd: 3, text: '+6 DEF until next round, taunts adjacent foes' } },
  archer:   { name: 'Archer',   icon: 'bow',    color: '#2e9e6b', hp: 24, atk: 10, def: 3, spd: 8,  move: 5, min: 2, max: 3, skill: { name: 'Volley', kind: 'volley', cd: 3, text: 'Hit target and foes beside it for 60%' } },
  mage:     { name: 'Pyromancer', icon: 'flame', color: '#e0642e', hp: 22, atk: 13, def: 2, spd: 6, move: 4, min: 1, max: 2, skill: { name: 'Ember Nova', kind: 'nova', cd: 4, text: 'Splash 70% to all foes within 1 tile' } },
  cleric:   { name: 'Cleric',   icon: 'cross',  color: '#e8c84a', hp: 25, atk: 8,  def: 3, spd: 7,  move: 5, min: 1, max: 2, skill: { name: 'Mend', kind: 'mend', cd: 2, text: 'Heal an ally in range 3 for 14 HP' } },
  cavalier: { name: 'Cavalier', icon: 'lance',  color: '#7a4fd0', hp: 30, atk: 12, def: 5, spd: 9,  move: 7, min: 1, max: 1, skill: { name: 'Charge', kind: 'charge', cd: 3, text: '+1 dmg per tile moved this turn (max +6)' } },
  pegasus:  { name: 'Skyrider', icon: 'wing',   color: '#4fc3d8', hp: 26, atk: 10, def: 4, spd: 10, move: 6, min: 1, max: 1, fly: true, skill: { name: 'Divebomb', kind: 'dive', cd: 3, text: 'Strike ignoring terrain DEF, then retreat 2' } },
  rogue:    { name: 'Rogue',    icon: 'dagger', color: '#444c5c', hp: 25, atk: 10, def: 3, spd: 11, move: 6, min: 1, max: 1, skill: { name: 'Venom Edge', kind: 'venom', cd: 3, text: 'Poison: 5 dmg at the start of 3 turns' } },
  ballista: { name: 'Ballista', icon: 'bolt',   color: '#a8642e', hp: 23, atk: 14, def: 2, spd: 3,  move: 3, min: 3, max: 4, skill: { name: 'Piercing Bolt', kind: 'pierce', cd: 3, text: 'Full damage through the target to the tile beyond' } },
};

export const ENEMIES = {
  raider:  { name: 'Raider',      icon: 'axe',    color: '#c0392b', hp: 26, atk: 10, def: 4, spd: 7,  move: 5, min: 1, max: 1, skill: { name: 'Reckless', kind: 'reckless', text: '+3 dmg when below half HP' } },
  brute:   { name: 'Brute',       icon: 'club',   color: '#8e2f22', hp: 42, atk: 13, def: 6, spd: 3,  move: 4, min: 1, max: 1, skill: { name: 'Crush', kind: 'crush', text: 'Ignores 3 DEF' } },
  hexer:   { name: 'Hexer',       icon: 'hex',    color: '#6c3483', hp: 21, atk: 12, def: 2, spd: 6,  move: 4, min: 1, max: 2, skill: { name: 'Wither', kind: 'wither', text: 'Hits also cut SPD by 3 for a round' } },
  wraith:  { name: 'Wraith',      icon: 'ghost',  color: '#5d6d7e', hp: 23, atk: 11, def: 2, spd: 10, move: 6, min: 1, max: 1, fly: true, skill: { name: 'Phase', kind: 'phase', text: 'Flies; 30% evasion in forest/mountain' } },
  wolfrider:{ name: 'Wolf Rider', icon: 'fang',   color: '#935116', hp: 27, atk: 11, def: 3, spd: 11, move: 7, min: 1, max: 1, skill: { name: 'Harrier', kind: 'harrier', text: 'Strikes twice at 60% if it moved 4+ tiles' } },
  golem:   { name: 'Stone Golem', icon: 'rock',   color: '#616a6b', hp: 46, atk: 12, def: 9, spd: 2, move: 3, min: 1, max: 1, skill: { name: 'Bulwark', kind: 'bulwark', text: 'Takes half damage from range 2+' } },
  cultarcher:{ name: 'Cult Archer', icon: 'bow',  color: '#7d3c4f', hp: 22, atk: 10, def: 3, spd: 8,  move: 5, min: 2, max: 3, skill: { name: 'Longshot', kind: 'longshot', text: '+2 range from a mountain' } },
  warlord: { name: 'Warlord',     icon: 'crown',  color: '#922b21', hp: 48, atk: 14, def: 8, spd: 6,  move: 5, min: 1, max: 1, boss: true, skill: { name: 'Dread Aura', kind: 'dread', text: 'Adjacent heroes lose 2 ATK' } },
};

export const HEROES = [
  { name: 'Bram', cls: 'knight' }, { name: 'Sylvi', cls: 'archer' }, { name: 'Ashka', cls: 'mage' },
  { name: 'Mira', cls: 'cleric' }, { name: 'Tomas', cls: 'cavalier' }, { name: 'Ilya', cls: 'pegasus' },
  { name: 'Nox', cls: 'rogue' }, { name: 'Petra', cls: 'ballista' },
];

// 16x10 maps. Objective: 'rout' = defeat every foe, 'boss' = defeat the Warlord.
export const MAPS = [
  { name: '1. Ember Ford', objective: 'rout', brief: 'Raiders hold the river crossing. Rout them all.',
    rows: ['....FF....FF....','..F....RR....F..','....F..RR..F....','WWWWWW.RR.WWWWWW','WWWWWW.RR.WWWWWW','....F..RR..F....','..F....RR....F..','....FF.RR.FF....','......T.RR......','..F....RR....F..'],
    heroes: [[6,8],[5,9],[9,9],[7,9],[4,8],[10,8],[6,9],[9,8]],
    foes: [['raider',7,3],['raider',8,2],['cultarcher',6,1],['raider',9,3],['hexer',8,0],['wolfrider',11,2],['raider',5,2]] },
  { name: '2. Pinewatch Ambush', objective: 'rout', brief: 'Wolves and wraiths in the pines. Forest is cover — use it.',
    rows: ['FF..F....F..FF..','F.FF..MM..FF.F..','.F...MMMM...F...','..F..M..M..F....','....F....F....F.','F......TT....F..','.FF..F....F..FF.','..F....FF....F..','....F......F....','FF....F..F....FF'],
    heroes: [[7,9],[5,9],[9,9],[8,8],[4,9],[11,9],[6,8],[10,8]],
    foes: [['wolfrider',3,2],['wolfrider',12,2],['wraith',7,3],['raider',6,1],['raider',9,1],['cultarcher',8,2],['hexer',7,0],['raider',4,4]] },
  { name: '3. The Sunken Causeway', objective: 'boss', brief: 'A Warlord guards the causeway fort. Cut off the head.',
    rows: ['WW....RR....WW..','WW..F.RR.F..WW..','.WW...RR...WW...','..WW..RR..WW....','...W..RR..W.....','......RR........','..F...RR...F....','....F.RR.F......','......TT........','..F...RR...F....'],
    heroes: [[7,9],[5,9],[9,9],[8,9],[4,8],[11,8],[6,8],[10,9]],
    foes: [['warlord',7,1],['brute',6,3],['raider',9,3],['cultarcher',5,1],['raider',10,2],['raider',7,5],['hexer',8,0]] },
  { name: '4. Ashen Highlands', objective: 'rout', brief: 'Golems on the ridge. Mountains blunt blades — bring magic.',
    rows: ['..MM....MM..MM..','.MMMM..MMMM.MMM.','..MM..F..F..MM..','....F......F....','..F...TTTT...F..','......T..T......','....F......F....','..F..F....F..F..','......RRRR......','..F...R..R...F..'],
    heroes: [[7,9],[5,8],[10,8],[8,9],[4,9],[11,9],[6,9],[9,9]],
    foes: [['golem',7,3],['golem',10,5],['hexer',8,1],['cultarcher',3,1],['cultarcher',12,1],['brute',6,5],['wraith',11,3],['raider',5,4],['raider',10,5]] },
  { name: '5. Mire of Bells', objective: 'rout', brief: 'Flooded bell-fields. Skyriders and wraiths own the water.',
    rows: ['..WW..FF..WW....','.WWWW....WWWW.F.','..WW..TT..WW....','....F....F..WW..','WW....FF....WW..','WW..F....F..WW..','....F.TT.F......','..WW....WW..F...','.WWWW..WWWW.....','..WW....WW....F.'],
    heroes: [[7,9],[5,9],[10,9],[8,6],[4,6],[11,6],[6,9],[9,6]],
    foes: [['wraith',4,2],['wraith',12,2],['hexer',7,2],['wolfrider',8,4],['raider',6,5],['raider',9,5],['cultarcher',7,0],['brute',8,6]] },
  { name: '6. Fort Cinderfall', objective: 'boss', brief: 'Storm the fort. Forts heal their holders every round.',
    rows: ['....F......F....','..F....TT....F..','......TTTT......','..F..T....T..F..','......T..T......','....F......F....','..F..........F..','......FFFF......','..F...R..R...F..','......R..R......'],
    heroes: [[7,9],[5,9],[10,9],[8,9],[4,8],[11,8],[6,8],[9,8]],
    foes: [['warlord',7,2],['brute',8,3],['golem',6,4],['cultarcher',6,2],['cultarcher',9,2],['hexer',8,1],['raider',4,5],['raider',11,5],['wolfrider',7,6]] },
  { name: '7. The Howling Steppe', objective: 'rout', brief: 'Open ground, fast wolves. Speed decides who strikes first.',
    rows: ['................','..F..........F..','......F..F......','....F......F....','..........F.....','..F....TT....F..','......F..F......','....F......F....','..F..........F..','................'],
    heroes: [[7,8],[5,9],[10,9],[8,9],[4,8],[11,8],[6,9],[9,8]],
    foes: [['wolfrider',2,1],['wolfrider',13,1],['wolfrider',7,0],['raider',6,2],['raider',9,2],['brute',8,3],['hexer',7,1],['cultarcher',5,1],['cultarcher',10,1]] },
  { name: '8. Throne of Embers', objective: 'boss', brief: 'The last Warlord, his golem guard, and the ember throne.',
    rows: ['F...M.TT.M...F..','..F..TTTT..F....','....M....M......','..F..........F..','.....F..F.......','..W..........W..','..WW..FF..WW....','....F....F......','..F...RR...F....','......RR........'],
    heroes: [[7,9],[5,9],[10,9],[8,9],[4,8],[11,8],[6,8],[9,8]],
    foes: [['warlord',7,1],['golem',6,3],['golem',9,3],['wraith',4,2],['wraith',11,2],['hexer',8,0],['cultarcher',5,1],['cultarcher',10,1],['brute',7,4],['wolfrider',8,5]] },
];

export const COUNTS = {
  maps: MAPS.length,
  classes: Object.keys(CLASSES).length,
  enemies: Object.keys(ENEMIES).length,
  skills: Object.values(CLASSES).length + Object.values(ENEMIES).length,
  terrains: Object.keys(TERRAIN).length,
};
export const TAGLINE = `${COUNTS.maps} maps · ${COUNTS.classes} hero classes · ${COUNTS.enemies} enemy types · ${COUNTS.skills} skills · ${COUNTS.terrains} terrains`;
