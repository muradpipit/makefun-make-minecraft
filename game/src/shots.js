// Staged scenes for the entry's screenshots. Every ?shot= scene builds its
// moment out of the game's own tiles, so a capture is a real render.

import { TILE, B, GEMS, PLACE_SLOTS } from './config.js';

function carve(game, x0, y0, x1, y1, id = B.AIR) {
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) game.world.set(x, y, id);
  }
}

function stand(game, tileX, feetRow) {
  const player = game.player;
  player.x = tileX * TILE - player.w / 2;
  player.y = feetRow * TILE - player.h - 0.5;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.fallStartY = player.y;
  player.vy = 0;
  player.vx = 0;
  player.invuln = 0;
  player.hurtFlash = 0;
  player.health = 5;
  game.camera.follow(player, true);
}

function setGems(game, counts) {
  GEMS.forEach((gem, i) => {
    game.gemCounts[gem.key] = counts[i] ?? 0;
  });
}

function setInventory(game, counts) {
  PLACE_SLOTS.forEach((id, i) => {
    game.inventory[id] = counts[i] ?? 0;
  });
}

function pointMouseAt(game, tx, ty) {
  game.input.mouse.inside = true;
  game.input.mouse.x = (tx + 0.5) * TILE;
  game.input.mouse.y = (ty + 0.5) * TILE - game.camera.y;
}

export function setupShot(game, name) {
  switch (name) {
    case 'title':
      shotTitle(game);
      break;
    case 'mining':
      shotMining(game);
      break;
    case 'shaft':
      shotShaft(game);
      break;
    case 'log':
      shotLog(game);
      break;
    default:
      game.start();
      break;
  }
}

function shotTitle(game) {
  game.toTitle(7);
  const { world } = game;
  // A cutaway on the right: an open shaft with seams on its walls and the
  // delver at the bottom, so the cover shows the mine as well as the name.
  carve(game, 30, 9, 35, 19);
  carve(game, 31, world.surfaceRowAt(33), 34, 8);
  carve(game, 27, 20, 38, 21, B.LOAM);
  carve(game, 27, 22, 38, 23, B.STONE);

  // Thick walls hold 2x2 seams so the cover reads even at contact-sheet size.
  world.set(28, 12, B.EMBERGLASS);
  world.set(29, 12, B.EMBERGLASS);
  world.set(28, 13, B.EMBERGLASS);
  world.set(29, 13, B.EMBERGLASS);
  world.set(28, 17, B.AMARANTH);
  world.set(29, 17, B.AMARANTH);
  world.set(36, 15, B.COBALTITE);
  world.set(37, 15, B.COBALTITE);
  world.set(36, 16, B.COBALTITE);
  world.set(37, 16, B.COBALTITE);
  world.set(36, 11, B.SUNSTONE);
  world.set(37, 11, B.SUNSTONE);
  world.set(32, 8, B.VOIDOPAL);
  world.set(33, 8, B.VOIDOPAL);
  world.set(28, 15, B.COBALTITE);
  world.set(29, 15, B.COBALTITE);
  world.set(36, 18, B.AMARANTH);
  for (let x = 27; x <= 38; x += 1) {
    if (world.get(x, 18) === B.LOAM) world.set(x, 18, B.STONE);
  }

  stand(game, 32, 20);
  game.camera.y = 0;
  game.player.walk = 1.4;
  game.player.facing = 1;
  game.input.mouse.inside = false;
  game.day = 3;
  game.bestDepth = 96;
  setGems(game, [2, 1, 0, 0, 0, 0, 0]);
}

function shotMining(game) {
  game.start(11);
  const { world } = game;
  game.dayTime = 26;

  // A worked chamber: an open floor on the left, an untouched seam wall on the
  // right, and a short step of blocks the delver placed on the way in.
  carve(game, 13, 40, 20, 47);
  carve(game, 15, 39, 18, 39);
  carve(game, 12, 48, 27, 50, B.STONE);
  for (let y = 40; y <= 47; y += 1) {
    for (let x = 21; x <= 26; x += 1) {
      world.set(x, y, y > 44 ? B.GLOAM : B.STONE);
    }
  }

  // A fat cobalt seam in the right wall, three tiles from the swing, with an
  // amaranth pocket behind it and emberglass glinting higher up.
  world.set(21, 46, B.COBALTITE);
  world.set(21, 45, B.COBALTITE);
  world.set(21, 47, B.COBALTITE);
  world.set(21, 44, B.COBALTITE);
  world.set(22, 46, B.COBALTITE);
  world.set(22, 45, B.COBALTITE);
  world.set(22, 47, B.COBALTITE);
  world.set(22, 44, B.AMARANTH);
  world.set(23, 45, B.AMARANTH);
  world.set(23, 46, B.COBALTITE);
  world.set(26, 42, B.EMBERGLASS);
  world.set(12, 45, B.EMBERGLASS);
  world.set(12, 46, B.EMBERGLASS);
  world.set(18, 39, B.COBALTITE);
  world.set(19, 39, B.EMBERGLASS);

  // The player's own build: a step of loam and a patched stone lip.
  world.set(14, 47, B.LOAM);
  world.set(15, 47, B.LOAM);
  world.set(16, 47, B.LOAM);
  world.set(19, 44, B.STONE);
  world.set(13, 43, B.STONE);
  world.set(13, 44, B.STONE);

  // Loose sift dropping from the roof, so the mine feels alive.
  world.set(14, 40, B.AIR);
  world.falling.push({ x: 14, type: B.SAND, y: 41.3, vy: 90, spin: 1, drift: 0.04 });
  world.falling.push({ x: 15, type: B.GRIT, y: 40.6, vy: 60, spin: -1, drift: -0.03 });

  stand(game, 17, 48);
  game.player.facing = 1;
  game.day = 4;
  game.bestDepth = 96;
  setGems(game, [3, 2, 0, 0, 0, 0, 0]);
  setInventory(game, [14, 6, 4, 22, 9]);
  game.selected = 3;
  game.stats.mined = 46;
  game.stats.placed = 17;

  game.mineTarget = { x: 21, y: 46 };
  game.mineProgress = 0.58;
  game.mineSwing = 2.4;
  game.shotFreeze = true;
  pointMouseAt(game, 21, 46);

  const px = 21.5 * TILE;
  const py = 46.5 * TILE;
  game.effects.burst(px, py, GEMS[1].colors, 9, { speed: 90, life: 1.6, glow: true });
  game.effects.floatText(px + 6, py - 12, '+1 Cobaltite', GEMS[1].colors[1]);
  game.toast('Cobaltite +1  ·  22 value', GEMS[1].colors[1]);
  game.toast('A Cobaltite vein blooms in the fresh rock!', GEMS[1].glow);

  let spark = 0;
  game.shotTick = (g, dt) => {
    spark += dt;
    if (spark > 0.4) {
      spark = 0;
      g.effects.burst(px, py, GEMS[1].colors, 2, {
        speed: 45, life: 0.7, gravity: 120, size: 2, glow: true,
      });
    }
    g.mineProgress = 0.58;
    g.mineSwing = 2.4;
    g.mineTarget = { x: 21, y: 46 };
  };
}

function shotShaft(game) {
  game.start(23);
  const { world } = game;
  const cx = 10;

  // The bottom of the mine, kept left of the hotbar so the voidrock floor and
  // the last emerald are not hidden by the interface.
  carve(game, 4, 158, 18, 168);
  carve(game, 8, 146, 11, 157);
  carve(game, 12, 162, 16, 164);
  carve(game, 4, 165, 7, 165, B.STONE);
  carve(game, 4, 166, 5, 166, B.STONE);

  // A pillar and a shelf break up the cavern.
  carve(game, 16, 166, 16, 168, B.GLOAM);
  carve(game, 6, 161, 7, 161, B.GLOAM);

  // Fill the natural caves on the right into a solid deep face, then reopen a
  // single ore pocket so the frame is not half empty.
  for (let y = 150; y <= 168; y += 1) {
    for (let x = 19; x < 40; x += 1) {
      if (world.get(x, y) === B.AIR) {
        world.set(x, y, y > 161 ? B.GLOAM : B.STONE);
      }
    }
  }
  carve(game, 24, 157, 28, 160);
  world.set(23, 158, B.VOIDOPAL);
  world.set(23, 159, B.VOIDOPAL);
  world.set(29, 158, B.STARSTEEL);
  world.set(29, 159, B.STARSTEEL);
  world.set(26, 160, B.SUNSTONE);

  // Bold seams on the face beside the delver.
  world.set(19, 158, B.STARSTEEL);
  world.set(20, 158, B.STARSTEEL);
  world.set(19, 159, B.STARSTEEL);
  world.set(20, 159, B.STARSTEEL);
  world.set(19, 163, B.VOIDOPAL);
  world.set(20, 163, B.VOIDOPAL);
  world.set(19, 164, B.VOIDOPAL);
  world.set(20, 164, B.VOIDOPAL);
  world.set(22, 152, B.SUNSTONE);
  world.set(22, 153, B.SUNSTONE);
  for (let x = 19; x <= 28; x += 1) {
    if (world.get(x, 156) === B.GLOAM) world.set(x, 156, B.STONE);
  }

  // Structure in the cavern: a pillar, stalactites and a rubble pile.
  carve(game, 17, 160, 17, 168, B.GLOAM);
  world.set(17, 164, B.VOIDOPAL);
  world.set(17, 165, B.SUNSTONE);
  world.set(12, 158, B.GLOAM);
  world.set(12, 159, B.GLOAM);
  world.set(7, 158, B.STONE);
  world.set(7, 159, B.STONE);
  world.set(15, 159, B.GLOAM);
  world.set(15, 160, B.GLOAM);
  world.set(11, 168, B.GRIT);
  world.set(12, 168, B.GRIT);
  world.set(13, 168, B.STONE);
  world.set(14, 168, B.GRIT);
  world.set(12, 167, B.SAND);
  world.set(13, 167, B.STONE);
  world.set(3, 166, B.SUNSTONE);
  world.set(3, 167, B.SUNSTONE);
  world.set(5, 169, B.SUNSTONE);

  // Rich walls: the shaft crosses a cluster of deep seams.
  world.set(3, 160, B.VOIDOPAL);
  world.set(3, 161, B.VOIDOPAL);
  world.set(3, 163, B.STARSTEEL);
  world.set(3, 164, B.STARSTEEL);
  world.set(19, 156, B.STARSTEEL);
  world.set(19, 157, B.VOIDOPAL);
  world.set(19, 161, B.SUNSTONE);
  world.set(19, 162, B.SUNSTONE);
  world.set(19, 166, B.AMARANTH);
  world.set(19, 167, B.AMARANTH);
  world.set(7, 157, B.STARSTEEL);
  world.set(12, 156, B.VOIDOPAL);
  world.set(14, 165, B.SUNSTONE);
  world.set(13, 169, B.VOIDEMERALD);

  // A broken sift pocket above the shelf.
  world.set(5, 163, B.SAND);
  world.set(6, 163, B.SAND);
  world.set(7, 163, B.SAND);

  stand(game, cx, 169);
  game.player.facing = 1;
  game.day = 9;
  game.dayTime = 41;
  game.bestDepth = 330;
  setGems(game, [2, 2, 1, 1, 1, 1, 0]);
  setInventory(game, [24, 12, 9, 31, 18]);
  game.selected = 4;
  game.stats.mined = 308;
  game.stats.placed = 71;
  game.input.mouse.inside = false;

  // Sift falling from a broken shelf, caught mid-drop.
  world.falling.push({ x: 6, type: B.SAND, y: 164.4, vy: 90, spin: 1, drift: 0.04 });
  world.falling.push({ x: 15, type: B.GRIT, y: 158.2, vy: 110, spin: -1, drift: -0.04 });

  game.toast('Void Emerald: rows 166–168 only', GEMS[6].colors[1]);
  game.toast('Starsteel +1  ·  170 value', GEMS[5].colors[1]);
  game.toast('The floor is voidrock — nothing digs deeper', '#8b94a8');
  game.shotTick = (g, dt) => {
    if (g.time % 1.2 < dt) {
      g.effects.burst(3.5 * TILE, 161 * TILE, GEMS[4].colors, 3, {
        speed: 50, life: 0.9, gravity: 90, glow: true,
      });
      g.effects.burst(13.5 * TILE, 169 * TILE, GEMS[6].colors, 2, {
        speed: 40, life: 1.1, gravity: 40, glow: true,
      });
    }
  };
}

function shotLog(game) {
  game.start(31);
  const { world } = game;
  const cx = 19;
  carve(game, cx - 6, 101, cx + 8, 108);
  carve(game, cx - 6, 109, cx + 8, 110, B.GLOAM);
  carve(game, cx - 7, 110, cx - 7, 112);
  world.set(cx + 3, 105, B.SUNSTONE);
  world.set(cx + 3, 104, B.SUNSTONE);
  world.set(cx + 7, 106, B.AMARANTH);
  world.set(cx - 2, 100, B.VOIDOPAL);
  world.set(cx + 7, 102, B.COBALTITE);

  stand(game, cx, 109);
  game.day = 6;
  game.dayTime = 12;
  game.bestDepth = 262;
  setGems(game, [4, 3, 2, 1, 1, 0, 0]);
  setInventory(game, [17, 8, 5, 26, 13]);
  game.stats.mined = 214;
  game.stats.placed = 46;
  game.logOpen = true;
  game.input.mouse.inside = false;
}
