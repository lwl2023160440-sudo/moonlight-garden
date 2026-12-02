// config.js — constants for Moonlight Garden: canvas size, crops, seasons,
// growth, scoring and the garden layout. One job: the numbers, nothing else.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const HUD_HEIGHT = 76;
export const BOTTOM_HEIGHT = 132;

// Three beds, five plants each. Bed rectangles are derived from these rows.
export const BED_ROWS = [
  { y: 118, height: 118 },
  { y: 258, height: 118 },
  { y: 398, height: 118 },
];
export const BED_X = 150;
export const BED_WIDTH = 980;
export const PLANTS_PER_BED = 5;

// Crops: each pays on a different schedule — carrot is quick and cheap,
// pumpkin is slow and rich, sunflower sits in the middle and loves summer.
export const CROPS = {
  carrot: {
    key: 'carrot',
    name: '萝卜',
    nameEn: 'Carrot',
    color: '#ff7a3c',
    leaf: '#3f9e4d',
    score: 50,
    waterNeeded: 2,
    seedStart: 6,
  },
  pumpkin: {
    key: 'pumpkin',
    name: '南瓜',
    nameEn: 'Pumpkin',
    color: '#ff9d1f',
    leaf: '#2f7d32',
    score: 120,
    waterNeeded: 4,
    seedStart: 4,
  },
  sunflower: {
    key: 'sunflower',
    name: '向日葵',
    nameEn: 'Sunflower',
    color: '#ffd23e',
    leaf: '#4c8a3f',
    score: 80,
    waterNeeded: 3,
    seedStart: 3,
  },
};
export const CROP_ORDER = ['carrot', 'pumpkin', 'sunflower'];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature and ready to pick.
export const STAGE_NAMES = ['种子', '嫩芽', '生长', '成熟'];
export const STAGE_COUNT = 4;

export const SEASONS = [
  { key: 'spring', name: '春', nameEn: 'SPRING', skyTop: '#1c2f5e', skyBottom: '#4a6b8a', growth: 1.0, tint: 'rgba(120, 200, 130, 0.10)' },
  { key: 'summer', name: '夏', nameEn: 'SUMMER', skyTop: '#14224d', skyBottom: '#3f6d5a', growth: 1.4, tint: 'rgba(255, 210, 80, 0.08)' },
  { key: 'autumn', name: '秋', nameEn: 'AUTUMN', skyTop: '#241a3e', skyBottom: '#7a5230', growth: 0.8, tint: 'rgba(230, 140, 60, 0.10)' },
  { key: 'winter', name: '冬', nameEn: 'WINTER', skyTop: '#0d1526', skyBottom: '#33455e', growth: 0.5, tint: 'rgba(160, 200, 255, 0.12)' },
];
export const SEASON_SECONDS = 30;
export const DAY_LENGTH_HARVESTS = 10;

export const MAX_LIVES = 3;
export const SHOO_SCORE = 25;
export const PEST_BITE_LIVES = 1;
export const FALLING_SEED_EVERY_SECONDS = 7;
export const PEST_EVERY_SECONDS = 11;

export const GARDENER_SPEED = 420;
export const COMBO_WINDOW_SECONDS = 6;
