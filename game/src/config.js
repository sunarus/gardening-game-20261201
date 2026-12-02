// Zeronom's Garden — all tuning in one place. No imports here.
export const CANVAS_W = 960;
export const CANVAS_H = 720;

export const COLORS = {
  skyTop: '#16264d',
  skyBottom: '#3d5a8f',
  sun: '#f5efdd',
  cloud: 'rgba(201, 214, 234, 0.55)',
  grass: '#e9f2fc',
  grassDark: '#ccdcef',
  fence: '#a9713f',
  fenceDark: '#8a5a2e',
  soil: '#8a5f42',
  soilDark: '#6b4630',
  soilWet: '#5a3a26',
  bedEdge: '#6b4630',
  snow: '#f4f8ff',
  lightBlue: '#bfe6ff',
  buttonRed: '#c0392b',
  buttonRedDark: '#8e2a20',
  hudBg: 'rgba(16, 28, 56, 0.78)',
  panelBg: 'rgba(255, 251, 235, 0.94)',
  panelEdge: '#c9a86a',
  textDark: '#22304a',
  textLight: '#ffffff',
  textMuted: '#5f6b7a',
  gold: '#f5b90d',
  goldDark: '#b8860b',
  buttonGreen: '#c0392b',
  buttonGreenDark: '#8e2a20',
  buttonBlue: '#4a90d9',
  toolSelected: '#ffd94d',
  readyGlow: '#ffe45c',
  withered: '#8a6d3b',
};

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 20
export const GOAL_COINS = 100;

export const START_COINS = 10;
export const START_SEEDS = { zeroberry: 3, moonmelon: 1, sunpetal: 0, glowpumpkin: 0 };

// Garden level thresholds: level = 1 + how many thresholds the harvest count reached.
export const LEVEL_THRESHOLDS = [10, 25, 50, 100];

// Crops. growDays = watered days needed to mature. A watered day in the
// crop's favorite season counts double. seedCost is what one seed costs,
// sellPrice is what one harvested crop sells for at day end.
export const CROPS = {
  zeroberry: {
    id: 'zeroberry',
    name: 'Zeroberry',
    growDays: 2,
    seedCost: 2,
    sellPrice: 5,
    favoriteSeason: 'Spring',
    leafColor: '#3f9e4d',
    fruitColor: '#e63946',
    stemColor: '#2f7a38',
    blurb: 'Fast and cheap',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    growDays: 3,
    seedCost: 4,
    sellPrice: 12,
    favoriteSeason: 'Summer',
    leafColor: '#2e8b6a',
    fruitColor: '#7fd4c1',
    stemColor: '#1f6b4e',
    blurb: 'Thirsty but sweet',
  },
  sunpetal: {
    id: 'sunpetal',
    name: 'Sunpetal',
    growDays: 4,
    seedCost: 6,
    sellPrice: 20,
    favoriteSeason: 'Summer',
    leafColor: '#4d9e3f',
    fruitColor: '#ffb703',
    stemColor: '#3a7a2e',
    blurb: 'Loves Summer sun',
  },
  glowpumpkin: {
    id: 'glowpumpkin',
    name: 'Glowpumpkin',
    growDays: 5,
    seedCost: 8,
    sellPrice: 35,
    favoriteSeason: 'Autumn',
    leafColor: '#3a7d33',
    fruitColor: '#f4841e',
    stemColor: '#2a5c24',
    blurb: 'Slow and huge',
  },
};

export const CROP_ORDER = ['zeroberry', 'moonmelon', 'sunpetal', 'glowpumpkin'];

export const TOOLS = [
  { id: 'seeds', name: 'Seeds', key: '1', hint: 'Plant' },
  { id: 'water', name: 'Water', key: '2', hint: 'Water bed' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Pick ripe' },
  { id: 'shovel', name: 'Shovel', key: '4', hint: 'Clear bed' },
];

// Garden grid geometry (4 columns x 3 rows of beds).
export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const BED_W = 150;
export const BED_H = 100;
export const BED_GAP_X = 14;
export const BED_GAP_Y = 14;
export const GRID_X = (CANVAS_W - (GRID_COLS * BED_W + (GRID_COLS - 1) * BED_GAP_X)) / 2;
export const GRID_Y = 104;

export function bedRect(col, row) {
  return {
    x: GRID_X + col * (BED_W + BED_GAP_X),
    y: GRID_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

// Bottom panel geometry.
export const TOOLBAR_Y = 492;
export const TOOLBAR_H = 56;
export const TOOL_W = 118;
export const TOOL_GAP = 10;
export const TOOL_X = 16;

export function toolRect(i) {
  return { x: TOOL_X + i * (TOOL_W + TOOL_GAP), y: TOOLBAR_Y, w: TOOL_W, h: TOOLBAR_H };
}

export const END_DAY_RECT = { x: 700, y: TOOLBAR_Y, w: 244, h: TOOLBAR_H };

export const SHOP_Y = 560;
export const SHOP_H = 74;
export const SEED_CARD_W = 150;
export const SEED_CARD_GAP = 10;
export const SEED_CARD_X = 16;

export function seedCardRect(i) {
  return { x: SEED_CARD_X + i * (SEED_CARD_W + SEED_CARD_GAP), y: SHOP_Y, w: SEED_CARD_W, h: SHOP_H };
}

export const HARVEST_Y = 648;
export const HARVEST_H = 58;

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
