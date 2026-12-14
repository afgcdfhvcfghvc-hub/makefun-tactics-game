[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/afgcdfhvcfghvc-hub/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/afgcdfhvcfghvc-hub/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# Emberline Tactics — initiative-order tactics: 8 maps, 8 hero classes, 8 enemy types, 16 skills

Every hero and foe acts once per round in **initiative (SPD) order** — the turn-order bar is
the battle. Plan around who strikes next, not just where you stand.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Static files under `game/`, no build step, no network, no libraries. Mouse + keyboard.

## What's in it (all numbers counted from `game/src/data.js`)

- **8 campaign maps** (16×10 grids) with mini-map previews, star ratings and unlocks;
  objectives alternate *rout every foe* and *defeat the Warlord ★*.
- **8 hero classes** — Knight, Archer, Pyromancer, Cleric, Cavalier, Skyrider (flies),
  Rogue, Ballista — each with distinct move, range band and skill.
- **8 enemy types** — Raider, Brute, Hexer, Wraith, Wolf Rider, Stone Golem, Cult Archer,
  Warlord boss — with real AI that scores every destination/target trade.
- **16 skills**: Shieldwall, Volley, Ember Nova, Mend, Charge, Divebomb, Venom Edge,
  Piercing Bolt, plus 8 enemy passives (Reckless, Crush, Wither, Phase, Harrier, Bulwark,
  Longshot, Dread Aura).
- **6 terrains**: plain, road, forest (+2 DEF/+20 avoid), mountain (+3 DEF), water
  (flyers only), fort (+3 DEF, heals 6/round).
- Blue move-range (Dijkstra over terrain costs) and red attack-reach overlays, an
  **attack forecast** (damage / hit% / crit / terrain / counter) before you commit,
  HP bars, poison/guard status, battle log, floating damage, sound, help screen.

## Controls

Click a blue tile to move, click a foe for the forecast, click again to strike.
`S` skill · `W` wait · `Tab` inspect hero · arrows + `Enter` also play · `Esc` cancel ·
`H` help · `C` campaign · `R` restart · `M` mute · `1–8` pick mission.

## Layout

- `game/src/data.js` — content tables (maps/classes/enemies/skills/terrains) and counts
- `game/src/engine.js` — rules: initiative queue, pathfinding, forecast, skills, AI
- `game/src/render.js` — canvas rendering: terrain, unit icons, overlays, panels
- `game/src/main.js` — input, screen flow, AI pacing, screenshot staging (`?shot=…`)
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Verify: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
