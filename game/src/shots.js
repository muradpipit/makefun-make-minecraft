// The screenshot scenes behind ?shot=title|mining|build|log. Each starts a fresh world from the seed
// and then builds a real play state out of the game's own world and rules: a worked face with the
// pick mid-swing, a hand-dug shaft with rope and landings, seams left in the walls, the day's bloom
// toast and the collection log. Nothing is painted that the game could not have reached by playing.
import {
  AIR, BLOCKS, CLAY, GEMS, GLOWCAP, GRANITE, LOAM, ORE, PLAYER, ROPE, SAND, SHALE, TILE, WORLD,
} from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

/** Put the delver's feet on cell floorY, centred on column cx, and snap the camera to it. */
function stand(game, cx, floorY) {
  const b = game.player.body;
  b.x = cx + 0.5 - PLAYER.width / 2;
  b.y = floorY - PLAYER.height - 0.02;
  b.vx = 0;
  b.vy = 0;
  b.onGround = true;
  game.follow(1);
}

function carve(game, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) game.world.set(x, y, AIR);
}

function fill(game, x0, y0, w, h, id) {
  for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) game.world.set(x, y, id);
}

/** A gem seam in a wall that is really solid rock, so nothing appears to float. */
function seam(game, x, y, tier) {
  const here = game.world.get(x, y);
  if (here !== AIR && BLOCKS[here].solid) game.world.set(x, y, ORE + tier);
}

function aimAt(game, cx, cy) {
  return { x: (cx + 0.5) * TILE - game.camera.x, y: (cy + 0.5) * TILE - game.camera.y, moved: true };
}

/** Give the run a plausible history: tiers found, a hoard, a deepest depth, a day count. */
function presets(game, { day, deepest, found, hearts }) {
  const run = game.run;
  run.day = day;
  run.dayTimer = 11.4;
  run.deepest = deepest;
  run.hearts = hearts;
  run.found = found.slice();
  run.score = found.reduce((sum, n, i) => sum + n * GEMS[i].value, 0);
  run.time = 182;
  run.dug = 218;
  run.placed = 47;
  run.carried = { [LOAM]: 21, [CLAY]: 14, [SHALE]: 26, [GRANITE]: 9, [SAND]: 12, 9: 5, [ROPE]: 6, [GLOWCAP]: 3 };
}

/** The mining chamber: a worked face at depth, seams in both walls, rope up through the roof. */
function miningScene(game) {
  const target = game.world.state.ores.find((o) => o.tier === 4) ?? game.world.state.ores.find((o) => o.tier === 3) ?? game.world.state.ores[0];
  const bx = Math.max(14, Math.min(WORLD.width - 16, target.x));
  const by = Math.max(WORLD.surface + 40, target.y);
  const x0 = bx - 9;
  const y0 = by - 3;
  carve(game, x0, y0, 18, 6);
  fill(game, x0, y0 + 6, 18, 1, GRANITE);

  // The face: a stub of rock left standing in the room, the sunstone seam in it half cut.
  fill(game, bx + 2, y0 + 3, 2, 3, GRANITE);
  game.world.set(bx + 2, y0 + 4, ORE + 4);
  game.world.set(bx + 3, y0 + 4, ORE + 1);
  game.world.set(bx + 3, y0 + 5, ORE + 2);
  // Seams in the room's own walls, left in place as a delver does.
  seam(game, bx - 10, y0 + 2, 3);
  seam(game, bx - 10, y0 + 3, 1);
  seam(game, bx + 9, y0 + 1, 2);
  seam(game, bx + 9, y0 + 4, 2);
  seam(game, bx + 8, y0 + 0, 1);
  // A rope out through the roof, and glowcaps on the floor for light.
  for (let y = y0 - 24; y < y0 + 6; y += 1) game.world.set(bx - 5, y, ROPE);
  game.world.set(bx - 8, y0 + 5, GLOWCAP);
  game.world.set(bx + 6, y0 + 5, GLOWCAP);
  // A built shelf with sift resting on it, holding up what would otherwise fall.
  game.world.set(bx + 7, y0 + 4, CLAY);
  game.world.set(bx + 8, y0 + 4, CLAY);
  game.world.set(bx + 7, y0 + 3, SAND);
  game.world.set(bx + 8, y0 + 3, SAND);
  // Open a dark pocket behind the right wall so the room reads as part of a bigger deep.
  carve(game, bx + 9, y0 - 1, 6, 10);

  stand(game, bx, y0 + 6);
  presets(game, { day: 96027, deepest: by + 12, found: [7, 5, 3, 1, 0, 0], hearts: 2 });
  game.run.mining = { x: bx + 2, y: y0 + 4, progress: 0.42, total: BLOCKS[ORE + 4].hard };
  game.run.message = `Day 96,027 · the deep stirs: a Hollow Pearl vein wakes at ${by + 12} m`;
  game.run.messageLife = 6;
  game.run.time = 271;
  game.effects.sparkle(bx + 2.5, y0 + 4.5, GEMS[3].glow, 10);
  game.effects.text(bx + 0.5, y0 + 3.6, 'Sunstone +140', GEMS[3].glow);
  return aimAt(game, bx + 2, y0 + 4);
}

/** The build chamber: a hand-dug shaft with rope, staggered landings, lamp caps and a roof. */
function buildScene(game) {
  const bx = Math.floor(WORLD.width / 2) + 4;
  const by = WORLD.surface + 62;
  carve(game, bx - 6, by - 30, 13, 34);
  fill(game, bx - 6, by + 4, 13, 1, GRANITE);
  for (let y = by - 30; y < by + 4; y += 1) game.world.set(bx, y, ROPE);
  for (let i = 0; i < 7; i += 1) {
    const y = by - 27 + i * 4;
    const side = i % 2 === 0 ? -1 : 1;
    for (let dx = 1; dx <= 4; dx += 1) {
      game.world.set(bx + side * dx, y, i % 3 === 0 ? CLAY : GRANITE);
      game.world.set(bx + side * dx, y + 1, LOAM);
    }
    game.world.set(bx + side * 4, y - 1, GLOWCAP);
  }
  // A few seams in the solid walls flanking the shaft, and one behind the landing.
  seam(game, bx - 7, by - 12, 2);
  seam(game, bx - 7, by - 11, 1);
  seam(game, bx + 7, by - 5, 3);
  seam(game, bx - 7, by + 1, 2);
  // Sift resting on a clay shelf, held up by the clay under it.
  game.world.set(bx + 5, by - 2, CLAY);
  game.world.set(bx + 6, by - 2, CLAY);
  game.world.set(bx + 5, by - 3, SAND);
  game.world.set(bx + 6, by - 3, SAND);

  stand(game, bx + 2, by - 15);
  game.player.body.facing = -1;
  presets(game, { day: 96028, deepest: by + 2, found: [11, 8, 5, 2, 1, 0], hearts: 3 });
  game.run.slot = 5;
  game.run.message = 'A roof of clay, a rope to the surface: the way back is a build.';
  game.run.messageLife = 6;
  game.run.time = 340;
  return aimAt(game, bx + 4, by - 16);
}

/** The log shot: the mining chamber with a deep run's collection opened over it. */
function logScene(game) {
  const mouse = miningScene(game);
  game.run.found = [14, 9, 6, 3, 1, 0];
  game.run.score = 14 * 10 + 9 * 25 + 6 * 60 + 3 * 140 + 1 * 320;
  game.run.day = 96031;
  game.run.deepest = 173;
  game.run.logOpen = true;
  game.run.messageLife = 0;
  return mouse;
}

export function stageShot(name, game) {
  game.reset();
  game.run.mode = MODE_TITLE;
  if (name === 'mining' || name === 'play') {
    game.run.mode = MODE_PLAY;
    return { mouse: miningScene(game), best: 0 };
  }
  if (name === 'build') {
    game.run.mode = MODE_PLAY;
    return { mouse: buildScene(game), best: 0 };
  }
  if (name === 'log') {
    game.run.mode = MODE_PLAY;
    return { mouse: logScene(game), best: 0 };
  }
  return { mouse: { x: TILE * 2, y: TILE * 2 }, best: 0 };
}
