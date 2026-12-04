# Dossier — Astra Surveyor: Chart the Ember Reach

A complete, original 2D space exploration game for the make.fun bounty
"Make the best space exploration game" (best-space-exploration-game-20261204-1200).
It runs in a desktop browser from static files under `game/` — no build step,
no network request, no vendored library. All art is drawn on canvas, all sound
is synthesized with WebAudio, all names are invented for this game.

## The game

You pilot the survey skiff **Kestrel** across the Ember Reach, a star map of
eight worlds. The mission: chart all eight. Fly to a world, hold still near
it, and the scan ring fills — 6 seconds per world — until it is charted, its
resource revealed, and its story written into the discovery log.

- **The worlds**: Lantern Station (home dock and refuel point), Threnody
  (ice), Caldera-9 (lava, ash storms), Mire (ocean), Rustfall (desert relics),
  Halcyon (garden), Vostok Drift (derelict in a debris field), Pale Choir
  (ringed gas giant, radiation belts).
- **Fuel is the route decision**: thrust burns fuel; refuelling at Lantern
  Station costs credits, and credits come from charting. Fly far on a thin
  tank and you may not make it home.
- **Hazards bite the hull**: ash storms, radiation belts and debris fields
  drain hull while you linger inside them — scan fast, or scan from the edge.
  Hard landings cost hull too.
- **Signals**: a faint signal drifts in every ~25 seconds. Reach it before it
  fades for bonus data and credits.
- **Win / lose**: chart all 8 worlds to complete the mission; run out of fuel
  adrift, or lose the hull, and the mission is lost (R restarts).

## Controls

- WASD / arrow keys: thrust (the ship drifts — velocity persists)
- Space: brake
- Mouse click on the map: autopilot flies there; click a world to fly to it
- Enter: launch from the title screen · R: restart · M: mute

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module
- `game/src/config.js` — every tuning number (thrust, fuel, scan, hazards)
- `game/src/rng.js` — seeded random source (mulberry32); `?seed=` fixes a run
- `game/src/worlds.js` — the eight worlds, the mission state, the simulation step
- `game/src/pilot.js` — the autopilot (steer-to-point, hover-to-scan, refuel runs)
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — all drawing: starfield, worlds, ship, HUD, chart list, log
- `game/src/audio.js` — synthesized WebAudio: thruster hum, scan ticks, chimes
- `game/src/shots.js` — screenshot scenes (`?shot=start|survey|charted`): each
  plays the real rules forward with the autopilot, so a screenshot is a real game
- `game/src/main.js` — the fixed-step game loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 3 screenshots, real renders of the game's own code (seed 7):
  `1-start.jpg` (title over the map), `2-survey.jpg` (mid-mission, 3 worlds
  charted, log full of discoveries), `3-charted.jpg` (mission complete, 8/8)

## Verification done locally

- `node main.ts` with `MAKEFUN_OUTPUT_DIR=out` writes `dossier.json` with no refusals.
- Screenshots taken with headless Chromium at 1280×720 from the staged scenes.
- Played through with the autopilot route in `shots.js`: the survey scene charts
  3 worlds, the charted scene charts all 8 (with two refuel stops) and wins.
