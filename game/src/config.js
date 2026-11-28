// Every tuning number of DEEPDELVE in one place: the world's size, its blocks and gem tiers, the
// delver's body, the day clock and the light. Tiles are the unit of length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is letterboxed to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 30;
/** The world, in tiles: a tall shaft into a very deep, slowly shifting ground. */
export const WORLD = { width: 56, height: 214, surface: 15 };

/** A day lasts this long, and the counter starts deep into a very long dig: the nod to day 96,024. */
export const DAY_SECONDS = 22;
export const START_DAY = 96024;

export const AIR = 0;
export const LOAM = 1;
export const CLAY = 2;
export const SHALE = 3;
export const GRANITE = 4;
export const BASALT = 5;
export const DUSKSTONE = 6;
export const VAULT = 7;
export const SAND = 8;
export const GRAVEL = 9;
export const ROPE = 10;
export const GLOWCAP = 11;
export const EMBER = 12;
export const ORE = 20; // ore blocks are ORE + tier: 21 for tier 1 up to 26 for tier 6

/**
 * Each block kind: its name, the three shades its texture mixes, whether it is solid, whether it
 * falls when unsupported, how long it takes to mine (seconds, Infinity never) and how far it lights.
 */
export const BLOCKS = [
  { name: 'Air', shades: null, solid: false, loose: false, hard: 0, light: 0 },
  { name: 'Loam', shades: ['#6c5334', '#7d6040', '#5a4429'], solid: true, loose: false, hard: 0.2, light: 0 },
  { name: 'Claybed', shades: ['#96705b', '#a87f69', '#7c5a49'], solid: true, loose: false, hard: 0.28, light: 0 },
  { name: 'Shale', shades: ['#53627a', '#617089', '#435067'], solid: true, loose: false, hard: 0.42, light: 0 },
  { name: 'Granite', shades: ['#7b6066', '#8b6e74', '#654d53'], solid: true, loose: false, hard: 0.62, light: 0 },
  { name: 'Basalt', shades: ['#424663', '#515573', '#33364d'], solid: true, loose: false, hard: 0.8, light: 0 },
  { name: 'Duskstone', shades: ['#382f52', '#453a63', '#2a2340'], solid: true, loose: false, hard: 1.05, light: 0 },
  { name: 'Vaultstone', shades: ['#171326', '#211b33', '#0e0b17'], solid: true, loose: false, hard: Infinity, light: 0 },
  { name: 'Sift', shades: ['#cbb072', '#d9c084', '#b99b5f'], solid: true, loose: true, hard: 0.14, light: 0 },
  { name: 'Rubble', shades: ['#7d7a80', '#8b878d', '#6b686e'], solid: true, loose: true, hard: 0.18, light: 0 },
  { name: 'Rope', shades: ['#c2a05a', '#d4b371', '#a8874a'], solid: false, loose: false, hard: 0.1, light: 0 },
  { name: 'Glowcap', shades: ['#59e0c2', '#7df0d3', '#3fbfa4'], solid: true, loose: false, hard: 0.22, light: 5 },
  { name: 'Ember', shades: ['#ff8a3c', '#ffb15c', '#e0601f'], solid: false, loose: false, hard: Infinity, light: 3 },
];

/** The six tiers of gem: deeper is rarer and worth more. Tier 6 is unique in the world. */
export const GEMS = [
  { tier: 1, name: 'Cinder Amber', color: '#ffb648', glow: '#ffd27a', value: 10, minDepth: 4, maxDepth: 40, count: 26 },
  { tier: 2, name: 'Cobalt Sliver', color: '#5ea8ff', glow: '#9ccbff', value: 25, minDepth: 14, maxDepth: 72, count: 17 },
  { tier: 3, name: 'Thorn Crystal', color: '#6ee07a', glow: '#a6ffb0', value: 60, minDepth: 32, maxDepth: 108, count: 11 },
  { tier: 4, name: 'Sunstone', color: '#ff7a5c', glow: '#ffb08e', value: 140, minDepth: 58, maxDepth: 148, count: 7 },
  { tier: 5, name: 'Hollow Pearl', color: '#e6b6ff', glow: '#f4d8ff', value: 320, minDepth: 92, maxDepth: 186, count: 4 },
  { tier: 6, name: 'Void Emerald', color: '#3affc0', glow: '#c8fff0', value: 2000, minDepth: 190, maxDepth: 205, count: 1 },
];

export const ORE_BY_TIER = (tier) => ORE + tier;
export const tierOf = (id) => (id > ORE && id <= ORE + GEMS.length ? id - ORE : 0);

// Ore blocks get a full block definition too (solid, with a hardness that rises by tier), so the
// miner, the collision grid and the renderer all treat them like any other block.
for (const gem of GEMS) {
  BLOCKS[ORE + gem.tier] = {
    name: `${gem.name} seam`,
    shades: [gem.color, gem.glow, '#1b1726'],
    solid: true,
    loose: false,
    hard: 0.5 + gem.tier * 0.11,
    light: 0,
  };
}

/** The blocks the delver can place, in hotbar order: keys 1 to 8. Ores are never placeable. */
export const HOTBAR = [LOAM, CLAY, SHALE, GRANITE, SAND, GRAVEL, ROPE, GLOWCAP];

export const PLAYER = { width: 0.72, height: 1.55, speed: 5.2, jump: 10.4, gravity: 30, reach: 4.2, climb: 4.4 };
export const MAX_HEARTS = 3;
export const INVULN = 1.1;
export const HAZE_DEPTH = 186; // below this the void haze bites, so the last gems are a gamble
export const HAZE_EVERY = 4.2;
/** The lamp's reach, in tiles, and the darkest the deep ever gets. */
export const LAMP = { radius: 8.2, darkest: 0.74 };

/** How deep a block is, in metres: one tile is one metre. */
export const depthOf = (y, surface) => Math.max(0, Math.round(y - surface));

export const LOG_KEY = 'deepdelve-log-v1';
export const BEST_KEY = 'deepdelve-best-v1';
