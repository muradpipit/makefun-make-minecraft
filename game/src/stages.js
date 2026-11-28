// Staged scenes for the four screenshots: ?shot=title|mining|shaft|log.
// They arrange a real, working state — the game itself still draws it.

import { TILE, VIEW_W, VIEW_H, ID, COLS, LADDER, GEM_BY_KEY, metersAt } from './tuning.js';
import { clamp } from './rngx.js';

function carve(mine, x0, y0, w, h, fill = ID.AIR) {
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) mine.set(x, y, fill);
  }
}

// Ore is set in a wall: if the spot is opened air, the nearest solid tile takes it.
function seam(mine, x, y, id) {
  if (mine.get(x, y) !== ID.AIR) {
    mine.set(x, y, id);
    return;
  }
  const near = [[x, y + 1], [x, y - 1], [x + 1, y], [x - 1, y], [x, y + 2], [x, y - 2]];
  for (const [sx, sy] of near) {
    if (mine.get(sx, sy) !== ID.AIR) {
      mine.set(sx, sy, id);
      return;
    }
  }
}

function stand(session, col, row) {
  const d = session.delver;
  d.x = col * TILE + (TILE - d.w) / 2;
  d.y = row * TILE - d.h;
  d.vx = 0;
  d.vy = 0;
  d.onGround = true;
  session.cam.x = clamp(d.cx - VIEW_W / 2, 0, COLS * TILE - VIEW_W);
  session.cam.y = clamp(d.cy - VIEW_H * 0.56, 0, session.mine.rows * TILE - VIEW_H);
  session.stats.deepest = Math.max(session.stats.deepest, metersAt(row));
}

function grant(session, keys, score) {
  for (const key of keys) session.found.add(key);
  session.score = score;
}

export function stageScene(session, name) {
  const mine = session.mine;
  session.mode = 'shot';
  session.aim = { x: -1, y: -1, valid: false };

  if (name === 'title') {
    session.mode = 'title';
    const top = mine.surfaceOf(Math.floor(COLS / 2));
    session.cam.x = clamp(Math.floor(COLS / 2) * TILE - VIEW_W / 2, 0, COLS * TILE - VIEW_W);
    session.cam.y = Math.max(0, (top - 5) * TILE);
    session.delver.x = mine.spawn.x * TILE;
    session.delver.y = mine.spawn.y * TILE - session.delver.h;
    return;
  }

  if (name === 'mining') {
    const x0 = 18;
    const y0 = 70;
    // A compact worked chamber with its face right where the pick reaches.
    carve(mine, x0, y0, 10, 7);
    carve(mine, x0 + 8, y0 + 7, 3, 10);
    const face = [
      [x0 + 10, y0 + 1, 'cindrite'],
      [x0 + 10, y0 + 2, 'glowquartz'],
      [x0 + 10, y0 + 4, 'thornspar'],
      [x0 + 10, y0 + 5, 'thornspar'],
      [x0 - 1, y0 + 2, 'cindrite'],
      [x0 - 1, y0 + 3, 'cindrite'],
      [x0 + 3, y0 - 1, 'glowquartz'],
      [x0 + 6, y0 - 1, 'glowquartz'],
      [x0 + 9, y0 + 9, 'tideglass'],
      [x0 + 11, y0 + 12, 'umbralite'],
    ];
    for (const [x, y, key] of face) seam(mine, x, y, GEM_BY_KEY.get(key).id);
    // A couple of blocks the delver already set down.
    mine.set(x0 + 1, y0 + 6, ID.PEAT);
    mine.set(x0 + 2, y0 + 6, ID.PEAT);
    mine.set(x0 + 5, y0 + 6, ID.MARL);
    stand(session, x0 + 5, y0 + 7);
    session.delver.facing = 1;
    session.day = 4;
    session.clock = 26;
    session.bloom = 1.66;
    grant(session, ['cindrite', 'glowquartz', 'thornspar'], 74);
    session.inventory = { [ID.PEAT]: 9, [ID.SILT]: 14, [ID.MARL]: 22, [ID.SLATE]: 6, [ID.GLOAM]: 0 };
    session.stats.mined = 96;
    session.stats.placed = 21;
    session.stats.deepest = metersAt(y0 + 7);
    session.slot = 1;
    session.cut = { x: x0 + 10, y: y0 + 3, t: 0.32 };
    session.aim = { x: x0 + 10, y: y0 + 3, valid: true, reach: true };
    session.say('Day 4 — the deep stirs, 11 fresh seams open. Rare bloom ×1.7', 'dawn');
    session.say('Glowquartz logged — 2/7 stones', 'gem');
    session.burst((x0 + 10.5) * TILE, (y0 + 3.5) * TILE, '#68717f', 12, 80);
    return;
  }

  if (name === 'shaft') {
    const floorRow = mine.rows - 4;
    const x0 = 13;
    carve(mine, x0, floorRow - 40, 6, 40);
    carve(mine, x0 - 8, floorRow - 9, 5, 9);
    carve(mine, x0 + 6, floorRow - 14, 5, 14);
    const spots = [
      [x0 - 1, floorRow - 32, 'frostsilver'],
      [x0 - 1, floorRow - 31, 'frostsilver'],
      [x0 + 6, floorRow - 24, 'umbralite'],
      [x0 + 6, floorRow - 23, 'umbralite'],
      [x0 - 1, floorRow - 18, 'tideglass'],
      [x0 + 6, floorRow - 15, 'tideglass'],
      [x0 - 1, floorRow - 12, 'umbralite'],
      [x0 - 6, floorRow - 4, 'umbralite'],
      [x0 + 8, floorRow - 3, 'frostsilver'],
    ];
    for (const [x, y, key] of spots) seam(mine, x, y, GEM_BY_KEY.get(key).id);
    for (let i = 2; i <= 5; i += 1) mine.set(x0 + i, floorRow, ID.VOIDEMERALD);
    stand(session, x0 + 1, floorRow);
    session.day = 6;
    session.clock = 14;
    session.bloom = 2.1;
    grant(session, ['cindrite', 'glowquartz', 'thornspar', 'tideglass', 'umbralite'], 474);
    session.inventory = { [ID.PEAT]: 3, [ID.SILT]: 31, [ID.MARL]: 8, [ID.SLATE]: 41, [ID.GLOAM]: 17 };
    session.stats.mined = 288;
    session.stats.placed = 64;
    session.stats.deepest = metersAt(floorRow);
    session.slot = 3;
    session.aim = { x: x0 + 5, y: floorRow - 1, valid: true, reach: true };
    session.say('Day 6 — the deep stirs, 23 fresh seams open. Rare bloom ×2.1', 'dawn');
    session.burst((x0 + 5.5) * TILE, (floorRow - 0.6) * TILE, '#b6ffd8', 18, 120);
    return;
  }

  if (name === 'log') {
    const x0 = 16;
    const y0 = 84;
    carve(mine, x0, y0, 13, 8);
    carve(mine, x0 + 3, y0 + 8, 5, 9);
    const spots = [
      [x0 - 1, y0 + 2, 'tideglass'],
      [x0 - 1, y0 + 3, 'tideglass'],
      [x0 + 13, y0 + 1, 'umbralite'],
      [x0 + 13, y0 + 2, 'umbralite'],
      [x0 + 13, y0 + 5, 'frostsilver'],
      [x0 + 2, y0 - 1, 'thornspar'],
      [x0 + 9, y0 - 1, 'glowquartz'],
      [x0 + 10, y0 + 8, 'cindrite'],
    ];
    for (const [x, y, key] of spots) seam(mine, x, y, GEM_BY_KEY.get(key).id);
    stand(session, x0 + 6, y0 + 8);
    session.day = 5;
    session.clock = 41;
    session.bloom = 1.88;
    grant(session, ['cindrite', 'glowquartz', 'thornspar', 'tideglass', 'umbralite'], 522);
    session.inventory = { [ID.PEAT]: 0, [ID.SILT]: 18, [ID.MARL]: 12, [ID.SLATE]: 27, [ID.GLOAM]: 9 };
    session.stats.mined = 214;
    session.stats.placed = 48;
    session.stats.deepest = metersAt(y0 + 9);
    session.logOpen = true;
    session.say('The Delve Log: five of seven stones, two still waiting below.', 'plain');
    return;
  }

  void LADDER;
}
