// DEEPDELVE — tuned constants, block table and the seven gems of the delve.
// Everything the rest of the game needs to know about the mine lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 32;

export const WORLD_W = 40;
export const WORLD_H = 172;
export const SURFACE_ROW = 4;
export const BOTTOM_ROW = WORLD_H - 1;

// One in-game day. The deep stirs at every dawn and grows new veins.
export const DAY_SECONDS = 75;
export const METERS_PER_TILE = 2;

export const REACH = 4.6;          // tiles the delver can swing at
export const GRAVITY = 1650;
export const WALK_SPEED = 185;
export const CLIMB_SPEED = 105;
export const JUMP_SPEED = 545;
export const MAX_FALL = 900;

export const MAX_HEALTH = 5;
export const MAX_STACK = 99;

export const B = {
  AIR: 0,
  VOIDROCK: 1,
  LOAM: 2,
  SAND: 3,
  CLAY: 4,
  STONE: 5,
  GLOAM: 6,
  GRIT: 7,
  EMBERGLASS: 8,
  COBALTITE: 9,
  AMARANTH: 10,
  SUNSTONE: 11,
  VOIDOPAL: 12,
  STARSTEEL: 13,
  VOIDEMERALD: 14,
};

// Palette entries carry three shades so tile art can be built from them.
export const BLOCKS = {
  [B.AIR]: { id: B.AIR, name: 'Air', solid: false, hardness: 0 },
  [B.VOIDROCK]: {
    id: B.VOIDROCK, name: 'Voidrock', solid: true, hardness: Infinity,
    tone: ['#191725', '#211f30', '#2c2940'], rim: '#3b3654',
  },
  [B.LOAM]: {
    id: B.LOAM, name: 'Loam', solid: true, hardness: 0.24, placeable: true,
    tone: ['#6b4a2e', '#7d5735', '#5a3d26'], rim: '#8f6941',
  },
  [B.SAND]: {
    id: B.SAND, name: 'Sift', solid: true, hardness: 0.16, placeable: true, falls: true,
    tone: ['#c9ab74', '#d9bd86', '#b3955f'], rim: '#e8d3a2',
  },
  [B.CLAY]: {
    id: B.CLAY, name: 'Claystone', solid: true, hardness: 0.32, placeable: true,
    tone: ['#7c6a68', '#8d7a76', '#695957'], rim: '#a3908b',
  },
  [B.STONE]: {
    id: B.STONE, name: 'Stone', solid: true, hardness: 0.46, placeable: true,
    tone: ['#5c6270', '#6c7281', '#4b515e'], rim: '#7e8595',
  },
  [B.GLOAM]: {
    id: B.GLOAM, name: 'Gloamstone', solid: true, hardness: 0.68, placeable: true,
    tone: ['#3b3a52', '#474663', '#302f44'], rim: '#5a5878',
  },
  [B.GRIT]: {
    id: B.GRIT, name: 'Grit', solid: true, hardness: 0.28, falls: true,
    tone: ['#6c6258', '#7b7065', '#5b524a'], rim: '#8d8175',
  },
};

// The delve's collection: six gems sorted by the depth they favour, then the
// one-in-a-world Void Emerald that only forms at the very floor of the mine.
export const GEMS = [
  {
    block: B.EMBERGLASS, key: 'emberglass', name: 'Emberglass', short: 'EMBER',
    colors: ['#ff8a3d', '#ffbe6b', '#a24a18'], glow: '#ffd08a',
    min: 6, max: 68, base: 0.026, hardness: 0.5, value: 12, pitch: 523,
    hint: 'Shallow seams, rows 6–68',
  },
  {
    block: B.COBALTITE, key: 'cobaltite', name: 'Cobaltite', short: 'COBALT',
    colors: ['#4b9bff', '#8fc6ff', '#24509c'], glow: '#a9d6ff',
    min: 20, max: 104, base: 0.021, hardness: 0.56, value: 22, pitch: 622,
    hint: 'Blue caverns, rows 20–104',
  },
  {
    block: B.AMARANTH, key: 'amaranth', name: 'Amaranth', short: 'AMARANTH',
    colors: ['#ff5fa8', '#ff9fca', '#a1295f'], glow: '#ffc2de',
    min: 38, max: 132, base: 0.017, hardness: 0.62, value: 38, pitch: 698,
    hint: 'Rose pockets, rows 38–132',
  },
  {
    block: B.SUNSTONE, key: 'sunstone', name: 'Sunstone', short: 'SUNSTONE',
    colors: ['#ffd447', '#fff0a8', '#b28b0d'], glow: '#fff5bf',
    min: 60, max: 158, base: 0.012, hardness: 0.72, value: 64, pitch: 784,
    hint: 'Warm veins, rows 60–158',
  },
  {
    block: B.VOIDOPAL, key: 'voidopal', name: 'Void Opal', short: 'OPAL',
    colors: ['#a77bff', '#d2b9ff', '#5a2eae'], glow: '#e3d2ff',
    min: 88, max: 165, base: 0.009, hardness: 0.82, value: 105, pitch: 880,
    hint: 'Dusk hollows, rows 88–165',
  },
  {
    block: B.STARSTEEL, key: 'starsteel', name: 'Starsteel', short: 'STARSTEEL',
    colors: ['#8ff0ff', '#d8fbff', '#318a99'], glow: '#e6feff',
    min: 116, max: 167, base: 0.006, hardness: 0.92, value: 170, pitch: 988,
    hint: 'Cold deeps, rows 116–167',
  },
  {
    block: B.VOIDEMERALD, key: 'voidemerald', name: 'Void Emerald', short: 'VOID',
    colors: ['#39ff9e', '#c8ffe4', '#0f7a47'], glow: '#b9ffda',
    min: 166, max: 168, base: 0.055, hardness: 1.15, value: 999, pitch: 1245,
    hint: 'Only at the mine floor, rows 166–168',
  },
];

export const GEM_BY_BLOCK = new Map(GEMS.map((gem) => [gem.block, gem]));

export const PLACE_SLOTS = [B.LOAM, B.SAND, B.CLAY, B.STONE, B.GLOAM];

export const BLOCK_NAMES = new Map(
  Object.values(BLOCKS).map((block) => [block.id, block.name]),
);

export function depthMeters(row) {
  return Math.max(0, Math.round((row - SURFACE_ROW) * METERS_PER_TILE));
}

export function gemForBlock(id) {
  return GEM_BY_BLOCK.get(id) ?? null;
}

export function isOre(id) {
  return GEM_BY_BLOCK.has(id);
}

// Byte-safe deep colour used by the backdrop and by HUD meters.
export const DEPTH_BANDS = [
  { at: 0, name: 'SURFACE', color: '#7d8a6a' },
  { at: 40, name: 'ROOTLINE', color: '#a5794a' },
  { at: 90, name: 'STONEREACH', color: '#6a788c' },
  { at: 150, name: 'GLOAMFIELD', color: '#7a6fa8' },
  { at: 250, name: 'THE FLOOR', color: '#39ff9e' },
];

export function bandAt(meters) {
  let band = DEPTH_BANDS[0];
  for (const entry of DEPTH_BANDS) if (meters >= entry.at) band = entry;
  return band;
}
