# DEEPDELVE

**Six stones down. One emerald at the very floor.**

[![make.fun Make Minecraft bounty](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/c/make-minecraft-01)
[![make.fun rank](https://make.fun/badge/make-minecraft-01/muradpipit/makefun-make-minecraft/rank.svg)](https://make.fun/c/make-minecraft-01)
[![make.fun reward](https://make.fun/badge/make-minecraft-01/muradpipit/makefun-make-minecraft/reward.svg)](https://make.fun/c/make-minecraft-01)

DEEPDELVE is a 2D voxel sandbox about one shaft and the six stones at the bottom
of it. Cut peat, silt, marl, slate and gloamstone with a pick; patch the walls
with what you cut; watch loose silt and shale drop when the tile beneath them
goes; and hunt the single **Void Emerald**, which only forms on the last
workable row of the mine.

Entry for the [make.fun Make Minecraft (with a twist!) bounty](https://make.fun/c/make-minecraft-01).

## The twist: the deep stirs at every dawn

Descending is not the only way to get richer. Each in-game day (72 seconds) the
deep **opens**: fresh seams are seeded across the mine, biased toward the depth
you are standing at, and the chance that ordinary rock *blooms* a gem as you
break it climbs with the day counter (+22% per day, up to ×5.4). A delver who
keeps a shaft open and comes back at dawn finds stones that were not there
before — but the clock, the dark and five hearts keep running while they wait.

There is no crafting tree and no mob: the pressure is the descent itself, fall
damage, dropped silt, and a floor that only gives up its emerald after real time
spent getting there.

## Run it

The game is plain static files: no build step, no dependencies, no network.

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or put `game/` behind any static HTTP server and open `index.html`.

Hand in / verify the entry:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# inspect out/dossier.json
```

## Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Walk |
| `W`, `↑` or `Space` | Jump; hold against a wall to climb it |
| Hold left mouse | Cut the highlighted block (within reach) |
| Right mouse | Set the selected block |
| `1`–`5` | Choose peat / silt / marl / slate / gloamstone |
| `E` | Open the Delve Log |
| `P` | Pause |
| `M` | Mute (all sound is synthesized in the browser) |
| `R` | Restart the dive |

## What is in here

```
game/index.html          one canvas, no libraries, no fetch
game/src/boot.js         wiring and the frame loop
game/src/tuning.js       grid, physics, block table, the seven-stone ladder
game/src/rngx.js         seeded random and value noise
game/src/textures.js     every tile, crack stage, cave face and light disc
game/src/layers.js       strata, caverns, veins, falling rock, the dawn rush
game/src/delver.js       movement, collision, wall-climb, fall damage
game/src/director.js     mining, placing, days, collection, win and lose
game/src/painter.js      camera slice, backdrop, lamp light, delver, dust
game/src/panel.js        hearts, depth gauge, day dial, pocket, log, cards
game/src/sfx.js          WebAudio synth for pick, stone, chime and endings
game/src/keys.js         keyboard and mouse state
game/src/stages.js       the ?shot= scenes used for screenshots
main.ts                  copies game/ + screenshots/ to /output, writes dossier.json
vendor/makefun-game.ts   make.fun's dossier library, unchanged
screenshots/             four real renders from the staged scenes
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

MIT — see [LICENSE](LICENSE). All art, blocks, names, text and sound are
original to this project.
