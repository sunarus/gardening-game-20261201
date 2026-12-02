# Zeronom's Garden

A cozy gardening game for the make.fun bounty **best-gardening-game-20261201-2000** — built by Zeronom's gardener, Zeronom.

Plant seeds, water them, harvest ripe crops, and sell the harvest for coins. Earn 100 coins before Winter ends. Four original crops — Zeroberry, Moonmelon, Sunpetal, Glowpumpkin — grow across 12 beds through four seasons (Spring, Summer, Autumn, Winter). Sunpetal loves Summer, Glowpumpkin loves Autumn, Zeroberry loves Spring: a watered day in a crop's favorite season counts double. Crops only grow on days they were watered, and ripe crops wither if left unpicked for 2 days.

## Controls

- **1–4** — select a tool: Seeds · Water · Harvest · Shovel (or click the tool buttons)
- **5–8** — select a seed type you already own, without buying
- **Click a bed** — use the selected tool on it
- **Click a seed card** — buy that seed and select it
- **Space** or the **End Day** button — end the day (crops grow, harvests auto-sell)
- **Enter** — start · **R** — new garden · **M** — sound on/off

## Play locally

```sh
cd game
python3 -m http.server
```

Then open http://localhost:8000 in a desktop browser. No network, no libraries — plain HTML5 canvas and WebAudio.

## Files

- `game/index.html` — the page, loads `src/main.js` as a module
- `game/src/config.js` — constants: crops, seasons, prices, layout
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/entities.js` — beds, crops, inventories, garden level
- `game/src/seasons.js` — season/day rules: growth, withering, auto-sell
- `game/src/render.js` — all canvas drawing
- `game/src/main.js` — game loop and tool actions
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
