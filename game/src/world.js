// The mine itself: a seeded 40 × 172 tile slice of rock, its caves, its gem
// veins, falling sift and grit, and the dawn "stir" that grows new veins deeper
// each day. This file has no drawing and no input in it.

import {
  B, BLOCKS, GEMS, WORLD_W, WORLD_H, SURFACE_ROW, BOTTOM_ROW, GRAVITY, MAX_FALL,
} from './config.js';
import { mulberry32, hash2, randInt, clamp } from './rng.js';

const FALLING = new Set([B.SAND, B.GRIT]);

export class World {
  constructor(seed = 1) {
    this.seed = seed >>> 0;
    this.rng = mulberry32(this.seed);
    this.w = WORLD_W;
    this.h = WORLD_H;
    this.tiles = new Uint8Array(this.w * this.h);
    this.falling = [];
    this.onLand = null;
    this.stirCount = 0;
    this.lastStir = [];
    this.generate();
  }

  index(x, y) {
    return y * this.w + x;
  }

  inside(x, y) {
    return x >= 0 && x < this.w && y >= 0 && y < this.h;
  }

  get(x, y) {
    if (!this.inside(x, y)) return x < 0 || x >= this.w || y >= this.h ? B.VOIDROCK : B.AIR;
    return this.tiles[this.index(x, y)];
  }

  set(x, y, id) {
    if (!this.inside(x, y)) return;
    this.tiles[this.index(x, y)] = id;
  }

  isSolid(x, y) {
    if (x < 0 || x >= this.w || y >= this.h) return true;
    if (y < 0) return false;
    const id = this.tiles[this.index(x, y)];
    const block = BLOCKS[id];
    return Boolean(block && block.solid);
  }

  isAir(x, y) {
    return this.get(x, y) === B.AIR;
  }

  // ---------------------------------------------------------------- generation

  surfaceRowAt(x) {
    const wave = Math.sin(x * 0.31) * 0.9 + Math.sin(x * 0.13 + 1.7) * 1.2;
    return SURFACE_ROW + Math.round(wave);
  }

  generate() {
    const rng = this.rng;

    for (let x = 0; x < this.w; x += 1) {
      const surf = this.surfaceRowAt(x);
      for (let y = 0; y < this.h; y += 1) {
        if (y < surf) { this.set(x, y, B.AIR); continue; }
        if (y <= surf + 1) { this.set(x, y, B.LOAM); continue; }
        if (y < 18) {
          const roll = rng();
          this.set(x, y, roll < 0.12 ? B.CLAY : roll < 0.18 ? B.GRIT : B.LOAM);
          continue;
        }
        if (y >= 169) { this.set(x, y, B.VOIDROCK); continue; }
        if (y < 46) {
          const roll = rng();
          this.set(x, y, roll < 0.16 ? B.CLAY : B.STONE);
          continue;
        }
        const gloamDepth = clamp((y - 92) / 56, 0, 1);
        const isGloam = rng() < gloamDepth * 0.85;
        this.set(x, y, isGloam ? B.GLOAM : B.STONE);
      }
    }

    this.carveCaves(rng);
    this.seedOres(rng);
    this.guaranteeVoidEmerald(rng);
    this.clearSpawn();
  }

  carveCaves(rng) {
    // Winding tunnels: mostly one tile tall so they read as cracks in the rock.
    const tunnels = 11;
    for (let i = 0; i < tunnels; i += 1) {
      let x = randInt(rng, 2, this.w - 3);
      let y = randInt(rng, 20, 158);
      const steps = randInt(rng, 26, 64);
      const drift = rng() < 0.5 ? -1 : 1;
      for (let s = 0; s < steps; s += 1) {
        if (this.inside(x, y)) {
          this.set(x, y, B.AIR);
          if (rng() < 0.55) this.set(x, y + 1, B.AIR);
        }
        if (rng() < 0.74) x += drift;
        else x -= drift;
        x = clamp(x, 1, this.w - 2);
        if (rng() < 0.62) y += rng() < 0.5 ? -1 : 1;
        y = clamp(y, 16, 167);
      }
    }

    // A handful of open caverns give the deep somewhere to breathe.
    for (let i = 0; i < 5; i += 1) {
      const cx = randInt(rng, 6, this.w - 7);
      const cy = randInt(rng, 40, 160);
      const rx = randInt(rng, 2, 4);
      const ry = randInt(rng, 2, 3);
      for (let y = cy - ry; y <= cy + ry; y += 1) {
        for (let x = cx - rx; x <= cx + rx; x += 1) {
          const dx = (x - cx) / (rx + 0.6);
          const dy = (y - cy) / (ry + 0.6);
          if (dx * dx + dy * dy < 1) this.set(x, y, B.AIR);
        }
      }
    }

    // Sand and grit pockets near the surface, so collapses come early and teach.
    for (let i = 0; i < 26; i += 1) {
      const x = randInt(rng, 2, this.w - 3);
      const y = randInt(rng, SURFACE_ROW + 2, 30);
      const size = randInt(rng, 2, 5);
      for (let s = 0; s < size; s += 1) {
        const px = clamp(x + randInt(rng, -1, 1), 1, this.w - 2);
        const py = y + randInt(rng, 0, 2);
        if (this.get(px, py) !== B.AIR && this.get(px, py) !== B.VOIDROCK) {
          this.set(px, py, rng() < 0.65 ? B.SAND : B.GRIT);
        }
      }
    }
  }

  oreChance(gem, row) {
    if (row < gem.min || row > gem.max) return 0;
    // Gems are concentrated toward the middle of the band they favour.
    const t = (row - gem.min) / Math.max(1, gem.max - gem.min);
    // Sparse single seams; the clustered veins below carry most of the colour.
    return gem.base * 0.26 * (0.55 + 0.9 * Math.sin(Math.PI * clamp(t, 0, 1)));
  }

  seedOres(rng) {
    for (let x = 0; x < this.w; x += 1) {
      for (let y = SURFACE_ROW; y < this.h; y += 1) {
        const id = this.get(x, y);
        if (id !== B.STONE && id !== B.CLAY && id !== B.GLOAM) continue;
        for (let g = GEMS.length - 1; g >= 0; g -= 1) {
          const gem = GEMS[g];
          if (rng() < this.oreChance(gem, y)) {
            this.set(x, y, gem.block);
            break;
          }
        }
      }
    }
    // Clustered veins carry most of the colour and make a find feel deliberate.
    for (let i = 0; i < 26; i += 1) {
      const row = randInt(rng, 10, 165);
      const gem = this.gemForRow(row);
      if (!gem) continue;
      this.placeCluster(randInt(rng, 2, this.w - 3), row, gem, randInt(rng, 2, 4), rng);
    }
  }

  gemForRow(row) {
    const options = GEMS.filter((gem) => row >= gem.min && row <= gem.max);
    if (!options.length) return null;
    const total = options.reduce((sum, gem) => sum + gem.base, 0);
    let roll = this.rng() * total;
    for (const gem of options) {
      roll -= gem.base;
      if (roll <= 0) return gem;
    }
    return options[options.length - 1];
  }

  placeCluster(x, y, gem, size, rng = this.rng) {
    let placed = 0;
    for (let i = 0; i < size * 3 && placed < size; i += 1) {
      const px = clamp(x + randInt(rng, -2, 2), 1, this.w - 2);
      const py = clamp(y + randInt(rng, -1, 2), SURFACE_ROW + 1, 168);
      const current = this.get(px, py);
      if (current === B.STONE || current === B.CLAY || current === B.GLOAM) {
        this.set(px, py, gem.block);
        placed += 1;
      }
    }
    return placed;
  }

  guaranteeVoidEmerald(rng) {
    const gem = GEMS[GEMS.length - 1];
    for (let tries = 0; tries < 60; tries += 1) {
      const x = randInt(rng, 1, this.w - 2);
      const y = randInt(rng, 166, 168);
      const id = this.get(x, y);
      if (id === B.STONE || id === B.GLOAM) {
        this.set(x, y, gem.block);
        return;
      }
    }
  }

  clearSpawn() {
    const sx = Math.floor(this.w / 2);
    const surf = this.surfaceRowAt(sx);
    // Flatten a small landing so the delver starts on solid ground, with air
    // above it and a starter shaft beside it.
    for (let x = sx - 3; x <= sx + 3; x += 1) {
      this.set(x, surf, B.LOAM);
      this.set(x, surf + 1, B.LOAM);
      this.set(x, surf - 1, B.AIR);
      this.set(x, surf - 2, B.AIR);
    }
    for (let y = surf + 2; y < surf + 6; y += 1) {
      this.set(sx + 2, y, B.AIR);
    }
    this.set(sx + 2, surf + 6, B.EMBERGLASS);
  }

  // ---------------------------------------------------------------- mining & sand

  hardnessOf(x, y) {
    const block = BLOCKS[this.get(x, y)];
    return block ? block.hardness : Infinity;
  }

  // Removes one tile. Returns the id that broke, or 0.
  breakTile(x, y) {
    const id = this.get(x, y);
    if (id === B.AIR || id === B.VOIDROCK) return 0;
    this.set(x, y, B.AIR);
    this.releaseAbove(x, y);
    return id;
  }

  releaseAbove(x, y) {
    for (let yy = y - 1; yy >= 0; yy -= 1) {
      const id = this.get(x, yy);
      if (!FALLING.has(id)) break;
      this.set(x, yy, B.AIR);
      this.falling.push({
        x,
        type: id,
        y: yy,
        vy: 0,
        spin: (hash2(x, yy, 7) - 0.5) * 4,
        drift: (hash2(x, yy, 11) - 0.5) * 0.35,
      });
      break;
    }
  }

  update(dt) {
    for (let i = this.falling.length - 1; i >= 0; i -= 1) {
      const drop = this.falling[i];
      drop.vy = Math.min(drop.vy + GRAVITY * 0.62 * dt, MAX_FALL);
      drop.y += (drop.vy / 32) * dt;
      drop.x += drop.drift * dt;
      const cellRow = Math.floor(drop.y);
      if (this.isSolid(drop.x | 0, cellRow + 1) || cellRow + 1 > BOTTOM_ROW) {
        const landX = clamp(Math.floor(drop.x), 0, this.w - 1);
        const landRow = cellRow;
        if (this.get(landX, landRow) === B.AIR) {
          this.set(landX, landRow, drop.type);
          if (this.onLand) this.onLand({ x: landX, y: landRow, type: drop.type });
        }
        this.falling.splice(i, 1);
        this.releaseAbove(landX, landRow);
      }
    }
  }

  // ---------------------------------------------------------------- the twist

  // Every dawn the mine grows. The deeper the day, the more veins it conjures.
  dailyStir(day, playerRow = 80) {
    const veins = 4 + Math.min(12, day * 2);
    const results = [];
    for (let i = 0; i < veins; i += 1) {
      const roll = this.rng();
      const bias = Math.pow(roll, 0.55);
      let row = Math.round(24 + bias * 142);
      if (i % 3 === 0) row = clamp(Math.round(playerRow + randInt(this.rng, -14, 14)), 24, 167);
      const gem = this.gemForRow(row);
      if (!gem) continue;
      const x = randInt(this.rng, 2, this.w - 3);
      const made = this.placeCluster(x, row, gem, randInt(this.rng, 2, 4), this.rng);
      if (made > 0) results.push({ gem, row, count: made });
    }
    this.stirCount += results.length;
    this.lastStir = results;
    return results;
  }

  // A freshly opened stone face sometimes grows a gem a moment later. The daily
  // surge makes this more likely, so a patient delver mines richer rock.
  maybeBloom(x, y, daySurge = 1) {
    if (this.rng() > 0.055 * daySurge) return null;
    const gem = this.gemForRow(y);
    if (!gem) return null;
    const neighbors = [
      [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1],
      [x - 1, y + 1], [x + 1, y + 1], [x - 1, y - 1], [x + 1, y - 1],
    ];
    for (const [nx, ny] of neighbors) {
      const id = this.get(nx, ny);
      if (id === B.STONE || id === B.CLAY || id === B.GLOAM) {
        this.set(nx, ny, gem.block);
        return gem;
      }
    }
    return null;
  }

  countOres() {
    let count = 0;
    for (const id of this.tiles) if (BLOCKS[id] && BLOCKS[id].hardness && GEMS.some((g) => g.block === id)) count += 1;
    return count;
  }
}
