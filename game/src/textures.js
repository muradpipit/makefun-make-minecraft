// Every tile is painted from code once at boot and reused. No image files,
// no fonts, no network: the mine's grain is deterministic noise.

import { ID, BLOCKS, LADDER, TILE } from './tuning.js';
import { hash, mulberry } from './rngx.js';

function sheet() {
  const c = document.createElement('canvas');
  c.width = TILE;
  c.height = TILE;
  return c;
}

function grain(ctx, seed, shades, density = 210) {
  const rnd = mulberry(seed);
  ctx.fillStyle = shades[0];
  ctx.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < density; i += 1) {
    const x = Math.floor(rnd() * TILE);
    const y = Math.floor(rnd() * TILE);
    const s = 1 + Math.floor(rnd() * 3);
    ctx.fillStyle = shades[rnd() < 0.5 ? 1 : 2];
    ctx.globalAlpha = 0.35 + rnd() * 0.5;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
}

function rim(ctx, light = 0.12, dark = 0.22) {
  ctx.fillStyle = `rgba(255,250,230,${light})`;
  ctx.fillRect(0, 0, TILE, 2);
  ctx.fillRect(0, 0, 2, TILE);
  ctx.fillStyle = `rgba(0,0,0,${dark})`;
  ctx.fillRect(0, TILE - 3, TILE, 3);
  ctx.fillRect(TILE - 3, 0, 3, TILE);
}

function rockTile(id) {
  const def = BLOCKS[id];
  const c = sheet();
  const ctx = c.getContext('2d');
  grain(ctx, id * 7919 + 13, def.shades, 240);
  const rnd = mulberry(id * 57 + 3);
  for (let i = 0; i < 5; i += 1) {
    const x = 3 + Math.floor(rnd() * 23);
    const y = 4 + Math.floor(rnd() * 23);
    const w = 3 + Math.floor(rnd() * 5);
    const h = 2 + Math.floor(rnd() * 4);
    ctx.fillStyle = def.shades[2];
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = def.shades[1];
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, y, w, 1);
  }
  ctx.globalAlpha = 1;
  if (def.fleck) {
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = def.fleck;
      ctx.globalAlpha = 0.4 + rnd() * 0.4;
      ctx.fillRect(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  rim(ctx);
  return c;
}

// A crystal is a four-point cut: two shaded facets and a bright core.
function crystal(ctx, cx, cy, size, shades) {
  ctx.fillStyle = shades[2];
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.62, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - size * 0.62, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shades[0];
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.62, cy);
  ctx.lineTo(cx, cy + size * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shades[1];
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx - size * 0.62, cy);
  ctx.lineTo(cx, cy + size * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(cx - 1, cy - size * 0.55, 2, 2);
}

function gemTile(gem) {
  const c = sheet();
  const ctx = c.getContext('2d');
  const host = gem.key === 'voidemerald' ? ID.BEDROCK : ID.SLATE;
  grain(ctx, gem.id * 1041 + 7, BLOCKS[host].shades, 220);
  const rnd = mulberry(gem.id * 313 + 11);
  const glow = ctx.createRadialGradient(TILE / 2, TILE / 2, 2, TILE / 2, TILE / 2, TILE * 0.75);
  glow.addColorStop(0, gem.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.globalAlpha = 1;
  const spots = gem.key === 'voidemerald'
    ? [[16, 15, 9], [24, 22, 5], [9, 23, 4]]
    : [[11, 12, 6], [22, 10, 4], [19, 22, 7], [8, 23, 3.5]];
  for (const [x, y, s] of spots) crystal(ctx, x + rnd() * 2, y + rnd() * 2, s, gem.shades);
  rim(ctx, 0.08, 0.3);
  return c;
}

export function paintTiles() {
  const tiles = new Map();
  for (const id of Object.keys(BLOCKS).map(Number)) {
    if (id === ID.AIR) continue;
    const gem = LADDER.find((entry) => entry.id === id);
    tiles.set(id, gem ? gemTile(gem) : rockTile(id));
  }
  return tiles;
}

// Four crack stages, drawn over a tile while the pick works.
export function paintCracks() {
  const stages = [];
  for (let stage = 0; stage < 4; stage += 1) {
    const c = sheet();
    const ctx = c.getContext('2d');
    const rnd = mulberry(88 + stage * 17);
    ctx.strokeStyle = 'rgba(8,6,10,0.72)';
    ctx.lineWidth = 1.4;
    const arms = 2 + stage;
    for (let a = 0; a < arms; a += 1) {
      let x = 8 + rnd() * 16;
      let y = 8 + rnd() * 16;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 0; step < 3 + stage; step += 1) {
        x += (rnd() - 0.5) * 12;
        y += (rnd() - 0.5) * 12;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    stages.push(c);
  }
  return stages;
}

// The dark rock face behind opened air, so a dug shaft reads as space, not void.
export function paintCave() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#171b26';
  ctx.fillRect(0, 0, 128, 128);
  const rnd = mulberry(90210);
  for (let i = 0; i < 260; i += 1) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.35)';
    const s = 1 + Math.floor(rnd() * 4);
    ctx.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), s, s);
  }
  ctx.strokeStyle = 'rgba(150,162,190,0.09)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 12 + i * 26);
    ctx.lineTo(128, 4 + i * 26);
    ctx.stroke();
  }
  return c;
}

// A single soft light disc, scaled at draw time for ore and lantern glow.
export function paintHalo() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.28)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

export { hash };
