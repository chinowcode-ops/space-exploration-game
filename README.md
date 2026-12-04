# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/chinowcode-ops/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/chinowcode-ops/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Astra Surveyor — Chart the Ember Reach.** A complete 2D space exploration
game that runs in a desktop browser from static files, no network request.
Pilot the survey skiff *Kestrel* across a hand-drawn star map, chart all 8
worlds of the Ember Reach, manage fuel and hull, dodge ash storms, radiation
belts and debris fields, and chase faint signals drifting in from the dark.
Every discovery lands in the ship's log; every route is a decision about
fuel, because refuelling at Lantern Station costs credits you earn by
charting. Original art, sounds, music-free synth bleeps and names — nothing
borrowed from any commercial game.

How to play: WASD / arrow keys thrust, Space brakes, click a world (or any
point on the map) to let the autopilot fly there, hold still near a world to
scan it. Chart all 8 worlds to complete the mission. Run out of fuel
adrift, or lose the hull, and the mission is lost — press R to fly again.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open http://localhost:8080, or open `game/index.html` from any static
server. `main.ts` (Node 22) hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=s495m45w&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
