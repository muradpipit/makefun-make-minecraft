// Numbers the whole mine hangs on: view, grid, physics, block table and the
// seven stones a delver is looking for. Nothing draws from here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 32;

export const COLS = 44;
export const ROWS = 154;
export const SKY_ROWS = 4;          // the strip of night above the pit mouth
export const FLOOR_ROWS = 3;        // understone bed the mine sits on

export const PHYS = {
  gravity: 1850,
  walk: 205,
  jump: 585,
  climb: 112,
  reachTiles: 4.8,
  daySeconds: 72,
  metersPerTile: 2,
  maxHealth: 5,
  stack: 99,
};

export const ID = {
  AIR: 0,
  BEDROCK: 1,
  PEAT: 2,
  SILT: 3,
  MARL: 4,
  SLATE: 5,
  GLOAM: 6,
  SHALE: 7,
  CINDRITE: 8,
  GLOWQUARTZ: 9,
  THORNSPAR: 10,
  TIDEGLASS: 11,
  UMBRALITE: 12,
  FROSTSILVER: 13,
  VOIDEMERALD: 14,
};

// `cut` is how long a pick needs, in seconds; `falls` means losse rock that
// drops when the tile beneath it goes; `shades` is the three-tone texture kit.
export const BLOCKS = {
  [ID.AIR]: { label: 'air', solid: false, cut: 0 },
  [ID.BEDROCK]: {
    label: 'Understone', solid: true, cut: Infinity,
    shades: ['#1c1a26', '#262334', '#14121c'], fleck: '#3a3550',
  },
  [ID.PEAT]: {
    label: 'Peat', solid: true, cut: 0.26, holds: 1,
    shades: ['#6e5334', '#7d5f3c', '#5a422a'], fleck: '#8d6c44',
  },
  [ID.SILT]: {
    label: 'Silt', solid: true, cut: 0.19, holds: 1, falls: true,
    shades: ['#d3ad6f', '#e0bd80', '#b9945b'], fleck: '#f0d5a1',
  },
  [ID.MARL]: {
    label: 'Marl', solid: true, cut: 0.34, holds: 1,
    shades: ['#877a72', '#968a80', '#6f645e'], fleck: '#a99c92',
  },
  [ID.SLATE]: {
    label: 'Slate', solid: true, cut: 0.5, holds: 1,
    shades: ['#59626f', '#68717f', '#48505c'], fleck: '#7b8494',
  },
  [ID.GLOAM]: {
    label: 'Gloamstone', solid: true, cut: 0.7, holds: 1,
    shades: ['#423a52', '#4e4560', '#352e43'], fleck: '#615578',
  },
  [ID.SHALE]: {
    label: 'Shale', solid: true, cut: 0.3, falls: true,
    shades: ['#6b6158', '#786d63', '#574e46'], fleck: '#8b8075',
  },
  [ID.CINDRITE]: { label: 'Cindrite', solid: true, cut: 0.52, gem: 'cindrite' },
  [ID.GLOWQUARTZ]: { label: 'Glowquartz', solid: true, cut: 0.58, gem: 'glowquartz' },
  [ID.THORNSPAR]: { label: 'Thornspar', solid: true, cut: 0.64, gem: 'thornspar' },
  [ID.TIDEGLASS]: { label: 'Tideglass', solid: true, cut: 0.72, gem: 'tideglass' },
  [ID.UMBRALITE]: { label: 'Umbralite', solid: true, cut: 0.84, gem: 'umbralite' },
  [ID.FROSTSILVER]: { label: 'Frostsilver', solid: true, cut: 0.95, gem: 'frostsilver' },
  [ID.VOIDEMERALD]: { label: 'Void Emerald', solid: true, cut: 1.25, gem: 'voidemerald' },
};

// Ordered by the depth each one favours, then the floor-only emerald.
export const LADDER = [
  {
    id: ID.CINDRITE, key: 'cindrite', label: 'Cindrite', tab: 'CINDRITE',
    rows: [6, 62], chance: 0.024, worth: 10, pitch: 512, glow: '#ff9250',
    shades: ['#ff7a3c', '#ffb27a', '#a93f16'], note: 'A warm crumb seam, rows 6–62',
  },
  {
    id: ID.GLOWQUARTZ, key: 'glowquartz', label: 'Glowquartz', tab: 'GLOWQUARTZ',
    rows: [22, 100], chance: 0.019, worth: 18, pitch: 610, glow: '#ffe49a',
    shades: ['#ffdc75', '#fff3c0', '#b0902d'], note: 'Pale lantern veins, rows 22–100',
  },
  {
    id: ID.THORNSPAR, key: 'thornspar', label: 'Thornspar', tab: 'THORNSPAR',
    rows: [42, 126], chance: 0.015, worth: 32, pitch: 674, glow: '#ff8fbf',
    shades: ['#ff5f9e', '#ffa8ca', '#a32b5b'], note: 'Rose pockets, rows 42–126',
  },
  {
    id: ID.TIDEGLASS, key: 'tideglass', label: 'Tideglass', tab: 'TIDEGLASS',
    rows: [64, 142], chance: 0.011, worth: 52, pitch: 760, glow: '#9fefff',
    shades: ['#43d8ff', '#9ceeff', '#187b99'], note: 'Cold blue hollows, rows 64–142',
  },
  {
    id: ID.UMBRALITE, key: 'umbralite', label: 'Umbralite', tab: 'UMBRALITE',
    rows: [88, 148], chance: 0.008, worth: 80, pitch: 848, glow: '#c9a4ff',
    shades: ['#b07bff', '#d7bcff', '#5d2fa8'], note: 'Dusk crystals, rows 88–148',
  },
  {
    id: ID.FROSTSILVER, key: 'frostsilver', label: 'Frostsilver', tab: 'FROSTSILVER',
    rows: [112, 150], chance: 0.0055, worth: 130, pitch: 940, glow: '#e6fbff',
    shades: ['#cfefff', '#ffffff', '#5c8fa8'], note: 'Hoarfrost at depth, rows 112–150',
  },
  {
    id: ID.VOIDEMERALD, key: 'voidemerald', label: 'Void Emerald', tab: 'VOID',
    rows: [150, ROWS - 1], chance: 0.5, worth: 999, pitch: 1180, glow: '#b6ffd8',
    shades: ['#35ffa6', '#c6ffe2', '#0c8a52'], note: 'Void Emerald: only the very floor',
    floorOnly: true,
  },
];

export const GEM_BY_ID = new Map(LADDER.map((gem) => [gem.id, gem]));
export const GEM_BY_KEY = new Map(LADDER.map((gem) => [gem.key, gem]));

// Blocks the delver can place, in hotbar order.
export const POCKET = [ID.PEAT, ID.SILT, ID.MARL, ID.SLATE, ID.GLOAM];

export const BANDS = [
  { from: 0, name: 'MOSSROW', tint: '#6f7f5c' },
  { from: 32, name: 'ROOTLINE', tint: '#a17a4c' },
  { from: 78, name: 'STONEWARREN', tint: '#64748a' },
  { from: 148, name: 'GLOAMREACH', tint: '#6c5f96' },
  { from: 240, name: 'UNDERSTONE', tint: '#35ffa6' },
];

export function metersAt(row) {
  return Math.max(0, Math.round((row - SKY_ROWS) * PHYS.metersPerTile));
}

export function bandFor(meters) {
  let found = BANDS[0];
  for (const band of BANDS) if (meters >= band.from) found = band;
  return found;
}

export function isGem(id) {
  return GEM_BY_ID.has(id);
}

export function blockAt(id) {
  return BLOCKS[id] ?? BLOCKS[0];
}
