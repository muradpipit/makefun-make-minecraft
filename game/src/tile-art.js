// Pre-rendered art: four texture variants of every block, the halo used for lamp and gem light, and
// the soft hole punched in the dark layer. Drawing a block becomes one drawImage instead of a dozen
// paths, which keeps the shaft fast, and a block's flecks stay put as the camera moves because each
// variant is baked once with a stable seed.
import { GEMS, GLOWCAP, TILE, tierOf } from './config.js';
import { cellNoise } from './random.js';
import { drawBlock } from './blocks-art.js';

const VARIANTS = 4;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createTileArt() {
  const tiles = new Map();

  function bakeTile(id, variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    const seed = variant * 131 + 17;
    drawBlock(ctx, id, 0, 0, TILE, 1.2, seed, id * 7 + seed);
    return c;
  }

  /** The four faces of a block, baked the first time they are needed. */
  function variants(id) {
    let list = tiles.get(id);
    if (!list) {
      list = [];
      for (let v = 0; v < VARIANTS; v += 1) list.push(bakeTile(id, v));
      tiles.set(id, list);
    }
    return list;
  }

  function tile(id, worldX, worldY) {
    const list = variants(id);
    return list[Math.floor(cellNoise(worldX, worldY, 5) * VARIANTS) % VARIANTS];
  }

  /** A round halo of one colour, drawn additively for light. */
  function halo(color) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${color},0.85)`);
    grad.addColorStop(0.35, `rgba(${color},0.34)`);
    grad.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return c;
  }

  const halos = new Map();
  function haloFor(key, color) {
    let c = halos.get(key);
    if (!c) {
      c = halo(color);
      halos.set(key, c);
    }
    return c;
  }

  // The lamp's warm halo and the transparent hole it punches in the dark.
  const lamp = halo('255,205,140');
  const hole = (() => {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0.72)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return c;
  })();

  function glowOf(id) {
    const tier = tierOf(id);
    if (tier) return haloFor(`t${tier}`, rgb(GEMS[tier - 1].glow));
    if (id === GLOWCAP) return haloFor('cap', '89,224,194');
    if (id === 12) return haloFor('ember', '255,138,60');
    return null;
  }

  return {
    tile,
    lamp: () => lamp,
    hole: () => hole,
    glowOf,
    /** Bake a fallback block face for any id, e.g. a gem icon in the HUD. */
    bake: (id) => variants(id)[0],
  };
}

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
