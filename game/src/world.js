// The block grid and its generation: rolling surface, banded strata, caves, loose pockets, ember
// vents, glowcaps and veins of six gem tiers buried deeper as they grow rarer. It also reads and
// writes cells, digs and places blocks, drops loose blocks that nothing holds up, and lets the deep
// seed a fresh vein each day ("blooms"), which is the twist's engine: the world keeps offering ore.
import {
  AIR, BASALT, BLOCKS, CLAY, DUSKSTONE, EMBER, GEMS, GLOWCAP, GRANITE, GRAVEL, LOAM, ORE,
  ORE_BY_TIER, ROPE, SAND, SHALE, VAULT, WORLD, depthOf, tierOf,
} from './config.js';
import { cellNoise } from './random.js';

export const FALL_EVERY = 0.11;
/** The renderer caches the world in 16 by 16 tile chunks; the world stamps each one it changes. */
export const CHUNK = 16;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const versions = new Map();
  const state = {
    cells,
    surface: new Int16Array(w),
    mineX: Math.floor(w / 2),
    glowcaps: [],
    emberVents: [],
    ores: [], // { tier, x, y, day } — every vein, for the log and the shots
    voidAt: null,
    fallClock: 0,
    generation: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : VAULT);
  const chunkKey = (cx, cy) => cy * 1024 + cx;
  const set = (x, y, id) => {
    if (!inside(x, y)) return;
    cells[index(x, y)] = id;
    const key = chunkKey(x >> 4, y >> 4);
    versions.set(key, (versions.get(key) ?? 0) + 1);
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const climbable = (x, y) => get(x, y) === ROPE;

  /** The rock for a depth (in tiles below that column's surface), with a little band jitter. */
  function rockAt(x, depth) {
    const jitter = Math.floor(cellNoise(x, depth, 3) * 5) - 2;
    const d = depth + jitter;
    if (d < 1) return LOAM;
    if (d < 8) return CLAY;
    if (d < 30) return cellNoise(x, depth, 8) < 0.45 ? CLAY : SHALE;
    if (d < 52) return SHALE;
    if (d < 88) return cellNoise(x, depth, 9) < 0.35 ? SHALE : GRANITE;
    if (d < 120) return GRANITE;
    if (d < 158) return cellNoise(x, depth, 10) < 0.5 ? BASALT : GRANITE;
    if (d < 190) return BASALT;
    return DUSKSTONE;
  }

  function carveBlob(cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        if (!inside(x, y)) continue;
        if (y < 2) continue;
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy < 1 - cellNoise(x, y, 21) * 0.25) set(x, y, AIR);
      }
    }
  }

  /** Put a vein of `tier` gem into `size` cells near x, y, returning the cells used. */
  function placeVein(tier, x, y, size) {
    const id = ORE + tier;
    const vein = [];
    for (let i = 0; i < size; i += 1) {
      const cx = x + Math.round((random() - 0.5) * 2.4);
      const cy = y + Math.round((random() - 0.5) * 2.4);
      if (!inside(cx, cy)) continue;
      const here = get(cx, cy);
      if (here === AIR || here === EMBER || here === VAULT || here === ROPE || here === GLOWCAP) continue;
      if (tierOf(here)) continue;
      set(cx, cy, id);
      vein.push([cx, cy]);
    }
    if (vein.length === 0) {
      set(x, y, id);
      vein.push([x, y]);
    }
    state.ores.push({ tier, x, y, day: 0, cells: vein });
    return vein;
  }

  function generate() {
    state.generation += 1;
    cells.fill(AIR);
    versions.clear();
    state.ores.length = 0;
    state.glowcaps.length = 0;
    state.emberVents.length = 0;
    state.voidAt = null;

    let ground = WORLD.surface;
    for (let x = 0; x < w; x += 1) {
      ground += Math.round((random() - 0.5) * 2.1);
      ground = Math.max(WORLD.surface - 4, Math.min(WORLD.surface + 4, ground));
      state.surface[x] = ground;
      for (let y = ground; y < h; y += 1) {
        const depth = y - ground;
        const id = y > h - 3 ? VAULT : rockAt(x, depth);
        set(x, y, id);
      }
    }

    // The claim: a dug shaft at the middle of the world, rope down it, a lamp cap at the bottom.
    const mineX = Math.floor(w / 2);
    const rim = state.surface[mineX];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let y = state.surface[mineX + dx]; y <= rim + 4; y += 1) set(mineX + dx, y, AIR);
    }
    for (let y = rim - 1; y <= rim + 4; y += 1) set(mineX, y, ROPE);
    set(mineX + 1, rim + 4, GLOWCAP);
    state.mineX = mineX;

    // Caves: wide hollows that open the strata and let a delver see what is around them.
    for (let cave = 0; cave < 70; cave += 1) {
      const cx = 2 + random() * (w - 4);
      const cy = WORLD.surface + 8 + random() * (h - WORLD.surface - 30);
      const rx = 1.5 + random() * 3.6;
      carveBlob(cx, cy, rx, rx * (0.55 + random() * 0.6));
    }

    // Loose pockets: sift near the top, rubble further down. Both fall when nothing holds them.
    for (let pocket = 0; pocket < 26; pocket += 1) {
      const cx = Math.floor(random() * w);
      const top = 5 + Math.floor(random() * 140);
      const kind = pocket < 12 ? SAND : GRAVEL;
      for (let i = 0; i < 9; i += 1) {
        const x = cx + Math.round((random() - 0.5) * 6);
        const y = state.surface[Math.max(0, Math.min(w - 1, x))] + top + Math.round((random() - 0.5) * 4);
        if (get(x, y) === AIR || tierOf(get(x, y)) || get(x, y) === VAULT) continue;
        set(x, y, kind);
      }
    }

    // Ember vents: burning fissures in the deep strata, each under a small hollow.
    for (let vent = 0; vent < 16; vent += 1) {
      const cx = 3 + Math.floor(random() * (w - 6));
      const cy = state.surface[cx] + 60 + Math.floor(random() * Math.max(4, h - state.surface[cx] - 82));
      for (let dx = -2; dx <= 2; dx += 1) {
        set(cx + dx, cy, EMBER);
        set(cx + dx, cy - 1, AIR);
        if (get(cx + dx, cy + 1) === AIR) set(cx + dx, cy + 1, BASALT);
      }
      state.emberVents.push([cx, cy]);
      state.glowcaps.length; // keep the shape of the state object stable
    }

    // Glowcaps: pale mushrooms on cave floors, the only light down here besides the delver's lamp.
    for (let cap = 0; cap < 60; cap += 1) {
      const x = 1 + Math.floor(random() * (w - 2));
      const y = state.surface[x] + 8 + Math.floor(random() * (h - state.surface[x] - 24));
      if (get(x, y) !== AIR) continue;
      if (!solid(x, y + 1)) continue;
      set(x, y, GLOWCAP);
      state.glowcaps.push([x, y]);
    }

    // Gem veins: each tier a depth band; deeper tiers are rarer and worth far more.
    for (const gem of GEMS) {
      const count = gem.tier === 6 ? 1 : gem.count;
      for (let i = 0; i < count; i += 1) {
        const x = 1 + Math.floor(random() * (w - 2));
        const surface = state.surface[x];
        const min = surface + gem.minDepth;
        const max = Math.min(h - 3, surface + gem.maxDepth);
        const bias = gem.tier === 6 ? 1 : 0.35 + random() * 0.65; // lean toward the deeper end
        const y = Math.min(max, Math.round(min + (max - min) * bias));
        const vein = placeVein(gem.tier, x, y, gem.tier >= 5 ? 1 : 1 + Math.floor(random() * 2.6));
        if (gem.tier === 6) state.voidAt = { x: vein[0][0], y: vein[0][1], found: false };
      }
    }
  }

  /** Dig the cell. Returns the block taken (loam digs out as clay), or AIR when it cannot be dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || id === AIR || id === VAULT || id === EMBER || BLOCKS[id].hard === Infinity) return AIR;
    set(x, y, AIR);
    if (id === LOAM) return CLAY;
    return id;
  }

  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The falling rule: one loose block with air or fire under it drops a tile, bottom rows first.
   * Returns the cells that landed, so the game can hurt a delver standing under one.
   */
  function settle(dt) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return [];
    state.fallClock -= FALL_EVERY;
    const landed = [];
    for (let y = h - 3; y >= 0; y -= 1) {
      for (let x = 0; x < w; x += 1) {
        const id = get(x, y);
        if (!BLOCKS[id].loose) continue;
        const below = get(x, y + 1);
        if (below !== AIR && below !== EMBER && below !== ROPE) continue;
        set(x, y, AIR);
        if (below === EMBER) {
          landed.push({ x, y: y + 1, burned: true });
        } else {
          set(x, y + 1, id);
          landed.push({ x, y: y + 1, burned: false });
        }
      }
    }
    return landed;
  }

  /**
   * The twist's daily engine: the deep seeds one new vein. The farther down the chosen spot, the
   * rarer the tier it can offer, and every new day shifts the odds a little toward the rare end.
   */
  function bloom(dayLuck) {
    const x = 1 + Math.floor(random() * (w - 2));
    const surface = state.surface[x];
    const y = surface + 10 + Math.floor(random() * Math.max(4, h - surface - 18));
    const depth = y - surface;
    const boost = 1 + dayLuck * 0.12;
    const options = GEMS.filter((gem) => gem.tier < 6 && depth >= gem.minDepth && depth <= gem.maxDepth + 12);
    if (options.length === 0) return null;
    let total = 0;
    const weights = options.map((gem) => {
      const base = gem.tier === 5 ? 0.7 : gem.tier === 4 ? 1.6 : gem.tier === 3 ? 3 : gem.tier === 2 ? 6 : 10;
      const deep = 1 + (gem.tier - 1) * 0.35 * boost;
      const weight = base * (gem.tier >= 4 ? boost : 1) * Math.min(3, deep / 2 + 0.5);
      total += weight;
      return weight;
    });
    let roll = random() * total;
    let picked = options[0];
    for (let i = 0; i < options.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) {
        picked = options[i];
        break;
      }
    }
    const vein = placeVein(picked.tier, x, y, picked.tier >= 4 ? 1 : 1 + Math.floor(random() * 2));
    state.ores[state.ores.length - 1].day = state.generation + dayLuck;
    return { tier: picked.tier, x: vein[0][0], y: vein[0][1], depth };
  }

  /** The top solid cell of column x. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** Depth in metres below the surface at x. */
  function depthAt(x, y) {
    return depthOf(y, state.surface[Math.max(0, Math.min(w - 1, x))]);
  }

  generate();

  return {
    state, get, set, solid, climbable, dig, place, settle, bloom, topAt, depthAt, generate,
    width: w, height: h,
    tierAt: (x, y) => tierOf(get(x, y)),
    chunkVersion: (cx, cy) => versions.get(chunkKey(cx, cy)) ?? 0,
  };
}
