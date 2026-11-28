// All of DEEPDELVE's art is drawn here, in code: a small chunky texture sheet
// for every block, crystal icons for the collection log, and the delver sprite.

import { TILE, B, BLOCKS, GEMS } from './config.js';
import { hash2 } from './rng.js';

const TEX = 16;
const VARIANTS = 3;

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function crystal(ctx, cx, cy, radius, colors) {
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.72, cy - radius * 0.15);
  ctx.lineTo(cx + radius * 0.42, cy + radius * 0.85);
  ctx.lineTo(cx - radius * 0.42, cy + radius * 0.85);
  ctx.lineTo(cx - radius * 0.72, cy - radius * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.72, cy - radius * 0.15);
  ctx.lineTo(cx + radius * 0.16, cy + radius * 0.2);
  ctx.lineTo(cx - radius * 0.08, cy - radius * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors[2];
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.72, cy - radius * 0.15);
  ctx.lineTo(cx - radius * 0.42, cy + radius * 0.85);
  ctx.lineTo(cx - radius * 0.02, cy + radius * 0.2);
  ctx.closePath();
  ctx.fill();
}

function rockBase(ctx, palette, rngSalt) {
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(hash2(i, rngSalt, 3) * TEX);
    const y = Math.floor(hash2(i, rngSalt, 9) * TEX);
    const w = 1 + Math.floor(hash2(i, rngSalt, 17) * 2);
    const dark = hash2(i, rngSalt, 21) < 0.55;
    ctx.fillStyle = dark ? palette[2] : shade(palette[1], 8);
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, y, w, 1);
  }
  ctx.globalAlpha = 1;
  // Chunky rim: lit above and left, shadowed below and right.
  ctx.fillStyle = shade(palette[1], 22);
  ctx.globalAlpha = 0.4;
  ctx.fillRect(0, 0, TEX, 1);
  ctx.fillRect(0, 0, 1, TEX);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = scaleBlack();
  ctx.fillRect(0, TEX - 2, TEX, 2);
  ctx.fillRect(TEX - 2, 0, 2, TEX);
  ctx.globalAlpha = 1;
}

function scaleBlack() {
  return 'rgba(0,0,0,0.55)';
}

function oreTexture(ctx, gem, salt) {
  rockBase(ctx, ['#454b58', '#525a68', '#363b46'], salt);
  // Two or three large crystal shards embedded in the rock.
  const count = 3;
  for (let i = 0; i < count; i += 1) {
    const cx = 4 + hash2(i, salt, 31) * 8;
    const cy = 4 + hash2(i, salt, 41) * 8;
    const r = 3.6 + hash2(i, salt, 53) * 2.1;
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = gem.glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    crystal(ctx, cx, cy, r, gem.colors);
  }
  // Tiny sparks so the seam reads at a glance.
  ctx.fillStyle = gem.glow;
  for (let i = 0; i < 5; i += 1) {
    const x = Math.floor(hash2(i, salt, 61) * TEX);
    const y = Math.floor(hash2(i, salt, 67) * TEX);
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function buildTexture(id, variant) {
  const canvas = makeCanvas(TEX, TEX);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const block = BLOCKS[id];
  const gem = GEMS.find((entry) => entry.block === id);

  if (gem) {
    oreTexture(ctx, gem, variant * 13 + 7);
    return canvas;
  }

  rockBase(ctx, block.tone, variant * 31 + 3);

  if (id === B.SAND || id === B.GRIT) {
    // Loose grains: lighter flecks scattered over the base.
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(hash2(i, variant, 71) * TEX);
      const y = Math.floor(hash2(i, variant, 73) * TEX);
      ctx.fillStyle = hash2(i, variant, 79) < 0.5 ? block.rim : scaleBlack();
      ctx.globalAlpha = 0.4;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  if (id === B.CLAY) {
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    for (let y = 3; y < TEX; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(TEX, y + 1);
      ctx.stroke();
    }
  }

  if (id === B.LOAM) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, TEX, 1);
    for (let i = 0; i < 8; i += 1) {
      const x = Math.floor(hash2(i, variant, 83) * TEX);
      ctx.fillStyle = '#3f5a34';
      ctx.fillRect(x, 0, 1, 2);
    }
  }

  if (id === B.VOIDROCK) {
    ctx.strokeStyle = 'rgba(120,100,200,0.25)';
    ctx.beginPath();
    ctx.moveTo(2, 14);
    ctx.lineTo(9, 6);
    ctx.lineTo(15, 11);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,130,255,0.18)';
    ctx.fillRect(4, 3, 2, 2);
    ctx.fillRect(11, 12, 2, 2);
  }

  return canvas;
}

export class Art {
  constructor() {
    this.textures = new Map();
    for (const id of Object.keys(BLOCKS).map(Number)) {
      if (id === B.AIR) continue;
      const set = [];
      for (let v = 0; v < VARIANTS; v += 1) set.push(buildTexture(id, v));
      this.textures.set(id, set);
    }
    this.gemIcons = new Map();
    for (const gem of GEMS) this.gemIcons.set(gem.key, buildGemIcon(gem, 26));
    this.iconCells = new Map();
    for (const id of Object.keys(BLOCKS).map(Number)) {
      if (id === B.AIR) continue;
      this.iconCells.set(id, scaleCanvas(this.textures.get(id)[0], 22));
    }
  }

  tile(id, x, y) {
    const set = this.textures.get(id);
    if (!set) return null;
    return set[Math.floor(hash2(x, y, 5) * VARIANTS) % VARIANTS];
  }

  drawBlock(ctx, id, px, py, x, y) {
    const texture = this.tile(id, x, y);
    if (!texture) return;
    ctx.drawImage(texture, px, py, TILE, TILE);
  }

  gemIcon(key, size = 26) {
    const icon = this.gemIcons.get(key);
    if (size === 26 || !icon) return icon;
    const out = makeCanvas(size, size);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(icon, 0, 0, size, size);
    return out;
  }

  blockIcon(id) {
    return this.iconCells.get(id) ?? null;
  }
}

function scaleCanvas(source, size) {
  const out = makeCanvas(size, size);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, size, size);
  return out;
}

function buildGemIcon(gem, size) {
  const out = makeCanvas(size, size);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(size / 2, size * 0.78, size * 0.32, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = gem.glow;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  crystal(ctx, size / 2, size / 2, size * 0.4, gem.colors);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(size * 0.4, size * 0.3, 2, 2);
  return out;
}

// The delver: a compact miner with a helmet lamp, duster coat and pick.
export function drawDelver(ctx, px, py, w, h, opts) {
  const { facing = 1, walk = 0, mining = false, hurt = 0, climbing = false } = opts;
  const cx = px + w / 2;
  const step = Math.sin(walk * 9) * (climbing ? 2 : 3);
  const bob = Math.abs(Math.sin(walk * 9)) * 1.2;

  ctx.save();
  ctx.translate(cx, py + bob);
  ctx.scale(facing, 1);

  // Back lamp halo is drawn by the renderer; this is the solid body.
  ctx.fillStyle = '#2f2a33';
  ctx.fillRect(-w / 2 + 2, h - 7, 6, 6);
  ctx.fillRect(w / 2 - 8, h - 7, 6, 6);

  // Legs
  ctx.fillStyle = '#3b3340';
  ctx.fillRect(-6 + step * 0.4, h - 16, 5, 12);
  ctx.fillRect(1 - step * 0.4, h - 16, 5, 12);
  ctx.fillStyle = '#221d28';
  ctx.fillRect(-7 + step * 0.4, h - 5, 7, 4);
  ctx.fillRect(0 - step * 0.4, h - 5, 7, 4);

  // Coat
  ctx.fillStyle = hurt > 0 ? '#8c3a3a' : '#6d5a43';
  ctx.fillRect(-8, 10, 16, h - 24);
  ctx.fillStyle = hurt > 0 ? '#a04a4a' : '#86704f';
  ctx.fillRect(-8, 10, 6, h - 24);
  ctx.fillStyle = '#4a3b2c';
  ctx.fillRect(-8, h - 16, 16, 3);

  // Belt and gem pouch
  ctx.fillStyle = '#d8b25e';
  ctx.fillRect(-8, h - 20, 16, 2);
  ctx.fillStyle = '#39ff9e';
  ctx.fillRect(4, h - 19, 3, 3);

  // Head and helmet
  ctx.fillStyle = '#d9ab7e';
  ctx.fillRect(-5, 1, 10, 9);
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-7, -2, 14, 5);
  ctx.fillStyle = '#ffd66b';
  ctx.fillRect(2, -1, 4, 3);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(4, 0, 2, 1);

  // Pickaxe: swings with the mining progress.
  const swing = mining ? Math.sin(mining * 14) * 0.9 : 0.25;
  ctx.save();
  ctx.translate(7, 17);
  ctx.rotate(-0.9 + swing);
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, 15);
  ctx.stroke();
  ctx.fillStyle = '#b9c3cf';
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(6, -3);
  ctx.lineTo(4, 1);
  ctx.lineTo(-4, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawPickIcon(ctx, x, y, size, swing = 0) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(swing);
  ctx.strokeStyle = '#a18056';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.4);
  ctx.lineTo(0, -size * 0.35);
  ctx.stroke();
  ctx.fillStyle = '#c3ccd8';
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, -size * 0.32);
  ctx.lineTo(size * 0.42, -size * 0.32);
  ctx.lineTo(size * 0.28, -size * 0.18);
  ctx.lineTo(-size * 0.28, -size * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
