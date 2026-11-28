// The mine itself: strata, caverns, veins, the falling loose rock and the dawn
// rushes that open new seams. Pure data, no canvas.

import {
  COLS, ROWS, SKY_ROWS, FLOOR_ROWS, ID, BLOCKS, LADDER, GEM_BY_ID,
} from './tuning.js';
import { mulberry, valley, hash, clamp } from './rngx.js';

const FALLS = new Set(Object.keys(BLOCKS).map(Number).filter((id) => BLOCKS[id].falls));
const GEM_IDS = LADDER.map((gem) => gem.id);

export class Mine {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.cols = COLS;
    this.rows = ROWS;
    this.cells = new Uint8Array(COLS * ROWS);
    this.rnd = mulberry(this.seed);
    this.spawn = { x: Math.floor(COLS / 2), y: 0 };
  }

  index(x, y) {
    return y * this.cols + x;
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }

  get(x, y) {
    if (!this.inside(x, y)) return y >= this.rows ? ID.BEDROCK : ID.AIR;
    return this.cells[this.index(x, y)];
  }

  set(x, y, id) {
    if (this.inside(x, y)) this.cells[this.index(x, y)] = id;
  }

  solid(x, y) {
    return !!BLOCKS[this.get(x, y)].solid;
  }

  surfaceOf(x) {
    for (let y = 0; y < this.rows; y += 1) if (this.solid(x, y)) return y;
    return this.rows - 1;
  }

  stratumFor(x, y, d) {
    const drift = valley(x * 0.31, y * 0.19, this.seed ^ 0x51ed);
    const pocket = hash(x, y, this.seed ^ 0x9ac1);
    if (d <= 2) return ID.PEAT;
    if (d <= 9 && pocket < 0.22) return ID.SILT;
    if (y < 26 + drift * 9) return pocket < 0.16 ? ID.PEAT : ID.MARL;
    if (y < 64 + drift * 12) return pocket < 0.2 ? ID.SHALE : ID.MARL;
    if (y < 104 + drift * 14) return pocket < 0.16 ? ID.MARL : ID.SLATE;
    if (y < 136 + drift * 10) return pocket < 0.13 ? ID.SHALE : ID.SLATE;
    return pocket < 0.14 ? ID.SLATE : ID.GLOAM;
  }

  generate() {
    const rnd = this.rnd;
    this.cells.fill(ID.AIR);
    const mouths = [];
    for (let x = 0; x < this.cols; x += 1) {
      const roll = valley(x * 0.24, 7.7, this.seed ^ 0x2f3a);
      const lift = Math.round(roll * 3);
      const top = SKY_ROWS + lift;
      mouths.push(top);
      for (let y = top; y < this.rows; y += 1) {
        const d = y - top;
        this.set(x, y, this.stratumFor(x, y, d));
      }
    }

    // Caverns: wide soft blobs that stop well above the floor.
    for (let y = SKY_ROWS + 8; y < this.rows - FLOOR_ROWS - 10; y += 1) {
      for (let x = 3; x < this.cols - 3; x += 1) {
        const n = valley(x * 0.19, y * 0.15, this.seed ^ 0x77c1);
        const vein = valley(x * 0.09 + 40, y * 0.11, this.seed ^ 0x1a2b);
        if (n > 0.735 || (vein > 0.86 && n > 0.6)) this.set(x, y, ID.AIR);
      }
    }

    // Walls and the understone bed close the world.
    for (let y = 0; y < this.rows; y += 1) {
      if (y >= mouths[0]) this.set(0, y, ID.BEDROCK);
      if (y >= mouths[2]) this.set(1, y, ID.BEDROCK);
      if (y >= mouths[this.cols - 3]) this.set(this.cols - 2, y, ID.BEDROCK);
      if (y >= mouths[this.cols - 1]) this.set(this.cols - 1, y, ID.BEDROCK);
    }
    for (let y = this.rows - FLOOR_ROWS; y < this.rows; y += 1) {
      for (let x = 0; x < this.cols; x += 1) this.set(x, y, ID.BEDROCK);
    }

    this.veinGem(null, 0.9);

    // The one Void Emerald bed, set into the last workable row.
    const bedRow = this.rows - FLOOR_ROWS - 1;
    const bedX = clamp(Math.floor(COLS * 0.36 + rnd() * COLS * 0.28), 4, this.cols - 5);
    this.dig(bedX, bedRow, 2, ID.VOIDEMERALD);

    // A small hand-dug starter shaft at the delver's spawn.
    const sx = Math.floor(this.cols / 2);
    const top = this.surfaceOf(sx);
    for (let y = top; y <= top + 3; y += 1) {
      for (let x = sx - 1; x <= sx + 1; x += 1) this.set(x, y, ID.AIR);
    }
    this.spawn = { x: sx, y: top + 4 };
    for (let x = sx - 2; x <= sx + 2; x += 1) this.set(x, top + 4, ID.PEAT);

    this.settle();
    return this;
  }

  box(x, y, radius, id) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (dx * dx + dy * dy <= radius * radius + 1) this.set(x + dx, y + dy, id);
      }
    }
  }

  dig(cx, cy, radius, id) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inside(x, y)) continue;
        if (this.get(x, y) === ID.BEDROCK) continue;
        if (dx * dx + dy * dy <= radius * radius + 1) this.set(x, y, id);
      }
    }
  }

  // Seed a vein of the gem whose depth band holds `row` (or a random one).
  veinGem(row = null, strength = 1) {
    const rnd = this.rnd;
    let gem = null;
    if (row === null) {
      gem = LADDER[Math.floor(rnd() * 6)];
    } else {
      const fits = LADDER.filter((entry) => !entry.floorOnly
        && row >= entry.rows[0] && row <= entry.rows[1]);
      gem = fits.length ? fits[Math.floor(rnd() * fits.length)] : LADDER[0];
    }
    let placed = 0;
    for (let attempt = 0; attempt < 40 * strength && placed < 7; attempt += 1) {
      const x = 3 + Math.floor(rnd() * (this.cols - 6));
      const y = gem.rows[0] + Math.floor(rnd() * (gem.rows[1] - gem.rows[0] + 1));
      if (y >= this.rows - FLOOR_ROWS) continue;
      for (let dy = -1; dy <= (rnd() < 0.45 ? 1 : 0); dy += 1) {
        for (let dx = -1; dx <= (rnd() < 0.5 ? 1 : 0); dx += 1) {
          const tx = x + dx;
          const ty = y + dy;
          const here = this.get(tx, ty);
          if (this.solid(tx, ty) && !GEM_BY_ID.has(here)) {
            this.set(tx, ty, gem.id);
            placed += 1;
          }
        }
      }
    }
    return gem;
  }

  // Dawn: fresh seams open across the mine, biased toward where you walk.
  enrich(centerRow, bloom) {
    const rnd = mulberry((this.seed ^ Math.floor(centerRow * 977) ^ this.rnd() * 16777216) >>> 0);
    const tries = 14 + Math.round(bloom * 22);
    let opened = 0;
    for (let i = 0; i < tries; i += 1) {
      let row = clamp(Math.round(centerRow + (rnd() - 0.5) * 40), SKY_ROWS + 6, this.rows - FLOOR_ROWS - 2);
      if (rnd() < 0.25) row = SKY_ROWS + 8 + Math.floor(rnd() * (this.rows - FLOOR_ROWS - 14));
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const x = 3 + Math.floor(rnd() * (this.cols - 6));
        if (!this.solid(x, row) || GEM_BY_ID.has(this.get(x, row))) continue;
        const fits = LADDER.filter((gem) => !gem.floorOnly && row >= gem.rows[0] && row <= gem.rows[1]);
        const gem = fits.length ? fits[Math.floor(rnd() * fits.length)] : LADDER[0];
        this.set(x, row, gem.id);
        opened += 1;
        break;
      }
    }
    this.settle();
    return opened;
  }

  // Drop every unsupported loose tile. Returns how many moved.
  settle() {
    let moved = 0;
    let changed = true;
    let guard = 0;
    while (changed && guard < 600) {
      changed = false;
      guard += 1;
      for (let y = this.rows - 2; y >= SKY_ROWS; y -= 1) {
        for (let x = 2; x < this.cols - 2; x += 1) {
          const id = this.get(x, y);
          if (!FALLS.has(id)) continue;
          if (this.get(x, y + 1) === ID.AIR || this.get(x, y + 1) === ID.SHALE) {
            if (this.get(x, y + 1) === ID.AIR) {
              this.set(x, y, ID.AIR);
              this.set(x, y + 1, id);
              moved += 1;
              changed = true;
            }
          }
        }
      }
    }
    return moved;
  }

  gemsLeft() {
    let count = 0;
    for (const id of GEM_IDS) {
      for (let i = 0; i < this.cells.length; i += 1) if (this.cells[i] === id) count += 1;
    }
    return count;
  }

  // A tiny stable signature used by the staged screenshot scenes.
  stamp() {
    let sum = 0;
    for (let i = 0; i < this.cells.length; i += 97) sum = (sum + this.cells[i] * (i + 3)) % 1000003;
    return sum;
  }
}

export { GEM_IDS };
