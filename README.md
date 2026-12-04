# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/akhmadfitriyanramadhan23-wq/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/akhmadfitriyanramadhan23-wq/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

THE EMBERLINE EXPEDITION — chart five unmapped systems as Captain Tamsin Vale, survey moons and wrecks, sell what you find to the Guild, and bring the SS Nightingale home.

![Cover — surveying Alto in the Choir of Pell](screenshots/1-emberline-cover.jpg)

## The game

You are Captain **Tamsin Vale**, pilot of the survey skiff **SS Nightingale**, charting the **Veyl Expanse** for the Meridian Cartographic Guild. Five named systems, one campaign: survey every site, sell what you find, upgrade the ship, and bring the Nightingale home alive.

**The five sectors**
1. **Kessara** — home system: survey the moon Ivo, Halcyon Gate station, and Kessara Prime.
2. **The Tarnished Belt** — mine Ferrite in the Rustmother, Widow's Tooth, and The Anvil lodes among spinning asteroids.
3. **Choir of Pell** — survey the four moons of ringed gas giant Pell (Cantor, Alto, Tenor, Bass) and harvest Xenocrystal from their geysers under ion storms.
4. **Pale Anchorage** — salvage the wreck of the SS Meridian's Rest on ice world Sable, in fog that shrinks your scan range.
5. **The Hollow Star** — light the three beacons of The Quiet Signal on the rim of the black hole Maelstrom's Eye, through solar flares and void-mite attacks, then fly home to Halcyon Gate.

**Six systems that interact**
- **Flight** — WASD/arrows thrust with inertia, mouse aim, click to fire; collisions cost hull.
- **Scan & survey** — hold E near a site; a survey fills the Captain's Log with named, priced finds.
- **Economy** — Fuel, Hull, Oxygen, and 4 cargo goods (Ferrite 40 cr, Xenocrystal 180 cr, Water Ice 55 cr, Salvage 120 cr). Sell at Guild stations (gross − 5 cr fee = net) and buy 4 upgrades: Scanner Mk II (120 cr), Shield Plating (150 cr), Cargo Racks +6 (90 cr), Fuel Scoop (110 cr). Refuel, repair, and refill oxygen at stations.
- **Hazards** — asteroids, solar flares (hide in a planet's shadow), void mites, black-hole pull, ice fog.
- **Named crew** — pilot Tamsin Vale, engineer Bram Okafor, xenobiologist Dr. Senna Marlowe, navigator Joss Aren — with barks and a live status line each.
- **Minimap, objectives, and grades** — sector map, active objective, campaign victory with an S/A/B grade and a best-run record.

**Presentation** — a dense side HUD (~25% of the screen) with crew roster, Fuel/Hull/Oxygen meters, cargo and credits, sector map, and the Captain's Log; original vector canvas art in one indigo-and-ember palette; synthesized WebAudio (scan bleep, mining clink, alarms) with no audio files; keyboard + mouse; pause (P), restart (R), mute (M).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`.

`main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` via `buildDossier` from `vendor/makefun-game.ts`. Outside the grader, `MAKEFUN_OUTPUT_DIR=out node main.ts` does the same. Staged screenshots are defined in `shots.json` (`?shot=cover&seed=7`, etc.).

---

<sub>Entered on [make.fun](https://make.fun/?ref=yd8r37m9&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
