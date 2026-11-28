# DEEPDELVE

**Six gems down. One emerald at the very floor.**

[![make.fun Make Minecraft bounty](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/c/make-minecraft-01)
[![make.fun rank](https://make.fun/badge/make-minecraft-01/muradpipit/makefun-make-minecraft/rank.svg)](https://make.fun/c/make-minecraft-01)
[![make.fun reward](https://make.fun/badge/make-minecraft-01/muradpipit/makefun-make-minecraft/reward.svg)](https://make.fun/c/make-minecraft-01)

DEEPDELVE is a 2D voxel sandbox about descending a mine that keeps changing under
you. Dig loam, claystone, stone and gloamstone for six tiers of gem, patch the walls
with what you dig, watch sift and grit fall when a seam loses its support, and hunt
the single **Void Emerald** that forms only on the voidrock floor of the mine.

Entry for the [make.fun Make Minecraft (with a twist!) bounty](https://make.fun/c/make-minecraft-01).

## The twist: the mine grows richer every dawn

Mining deeper is not the only lever. Every in-game day (75 seconds) the deep
**stirs**: fresh gem seams open across the mine, biased toward your current depth,
and the chance that fresh rock *blooms* a gem while you mine rises with the day
counter (+22% per day, up to +440%). Gems you leave in the wall are not lost — but
the clock and your hearts keep running. A patient delver who keeps a shaft open and
returns at dawn will find seams that were not there before.

Eleven hand-dug rules are **not** in play: no crafting trees, no mobs. The pressure
is the descent itself: fall damage, falling sift, and a floor that only reveals its
emerald once you have spent real time getting there.

## Run it

The game is static files, no build step, no dependencies and no network requests.

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static HTTP server at its root.

Hand in / verify the entry:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# then inspect out/dossier.json
```

## Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Walk |
| `W`, `↑` or `Space` | Jump; hold against a wall to climb out of a shaft |
| Hold left mouse | Mine the highlighted tile (within reach) |
| `1`–`5` or right mouse | Place loam / sift / claystone / stone / gloamstone |
| `E` | Open the Delve Log |
| `P` | Pause |
| `M` | Mute (all sound is synthesized in the browser) |
| `R` | Restart the dive |

## What is in here

```
game/index.html          the page: one canvas, no libraries
game/src/config.js       blocks, gems, depth bands, tuning
game/src/world.js        seeded mine, caves, veins, falling sift, the dawn stir
game/src/player.js       movement, collision, wall-climb, fall damage
game/src/game.js         the dive's rules: mining, placing, days, endings
game/src/render.js       camera, parallax, tiles, lamp light, dust
game/src/hud.js          depth rail, day clock, hotbar, gem log, title/end cards
game/src/art.js          every texture and the delver, drawn from code
game/src/effects.js      sparks, dust, floating pickups, shake
game/src/audio.js        WebAudio synth for digs, chimes, dawn and endings
game/src/shots.js        the staged ?shot= scenes used for screenshots
game/src/input.js        keyboard and mouse state
game/src/main.js         boot and frame loop
main.ts                  copies game/ + screenshots/ to /output, writes dossier.json
vendor/makefun-game.ts   make.fun's dossier library, unchanged
screenshots/             real renders from ?shot= scenes
shots.json               which scene each screenshot came from
```

Screenshot scenes are reproducible:

```
http://localhost:8080/?shot=title&seed=7
http://localhost:8080/?shot=mining&seed=11
http://localhost:8080/?shot=shaft&seed=23
http://localhost:8080/?shot=log&seed=31
```

## License

MIT — see [LICENSE](LICENSE). All art, names, dialogue and sound are original to
this project.
