// shots.js — deterministic staged scenes for the screenshots, driven by
// ?shot=start|play|end&seed=N. Each builds a fixed world state with the
// seeded RNG and renders one frame, so the screenshots are the same on
// every run and show the game at its best without a human playing.

import { createRng, range } from './random.js';
import { createWorld, cellPosition } from './world.js';
import { SEASONS } from './config.js';

export function shotParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || '',
    seed: Number(params.get('seed') || '1') || 1,
  };
}

// A busy mid-game scene: score 1250, 2 lives, summer day 12, combo x3,
// every bed holding crops at every stage, the gardener with her can,
// seed and harvest stores full, and a snail sneaking in.
export function stagePlayScene(seed) {
  const rng = createRng(seed);
  const world = createWorld(rng);
  world.score = 1250;
  world.lives = 2;
  world.day = 12;
  world.seasonIndex = 1; // summer
  world.seasonTime = 17;
  world.comboStreak = 6; // combo 6 -> multiplier x3
  world.comboTimer = 5;
  world.harvests = 21;
  world.planted = 14;
  world.watered = 30;
  world.pestsShooed = 4;
  world.harvest = { carrot: 9, pumpkin: 4, sunflower: 6 };
  world.seeds = { carrot: 5, pumpkin: 3, sunflower: 4 };
  world.selectedCrop = 'pumpkin';
  world.elapsed = 137;

  // Bed 1: seed, sprout, growing, mature, mature.
  const bed1 = ['carrot', 'carrot', 'pumpkin', 'sunflower', 'carrot'];
  const stages1 = [0, 1, 2, 3, 3];
  // Bed 2: sprout, growing, mature, seed, growing.
  const bed2 = ['pumpkin', 'sunflower', 'pumpkin', 'carrot', 'sunflower'];
  const stages2 = [1, 2, 3, 0, 2];
  // Bed 3: growing, mature, sprout, mature, seed.
  const bed3 = ['sunflower', 'carrot', 'pumpkin', 'sunflower', 'pumpkin'];
  const stages3 = [2, 3, 1, 3, 0];
  [bed1, bed2, bed3].forEach((types, b) => {
    const stages = [stages1, stages2, stages3][b];
    types.forEach((type, s) => {
      world.beds[b][s].crop = { type, stage: stages[s], growth: stages[s] };
    });
  });

  world.gardener.x = 640;
  world.gardener.y = 545;
  world.gardener.targetX = 640;
  world.gardener.targetY = 545;
  world.gardener.facing = 1;
  world.gardener.watering = 0.3;

  // A snail creeping toward bed 2 and a falling seed overhead.
  const pestPos = cellPosition(1, 1);
  world.pests.push({
    kind: 'snail', bed: 1, slot: 1,
    x: pestPos.x - 220, y: pestPos.y + 18, targetX: pestPos.x,
    speed: 26, wobble: 0.4,
  });
  world.pests.push({
    kind: 'aphid', bed: 0, slot: 3,
    x: cellPosition(0, 3).x + 200, y: cellPosition(0, 3).y + 18,
    targetX: cellPosition(0, 3).x, speed: 46, wobble: 1.2,
  });
  world.fallingSeeds.push({
    crop: 'sunflower', x: 420, y: 130, vy: 34, sway: 0.5,
  });
  return world;
}

// The title screen, staged over a garden already half-grown.
function stageTitleScene(seed) {
  const world = stagePlayScene(seed);
  world.score = 0;
  world.lives = 3;
  world.pests = [];
  world.fallingSeeds = [];
  return world;
}

// Game over: final score 2480, a full harvest, summer as best season.
function stageEndScene(seed) {
  const world = stagePlayScene(seed);
  world.score = 2480;
  world.lives = 0;
  world.day = 18;
  world.seasonIndex = 1;
  world.seasonTime = 4;
  world.comboStreak = 0;
  world.bestSeason = '夏';
  world.harvest = { carrot: 14, pumpkin: 7, sunflower: 9 };
  world.harvests = 30;
  world.gameOver = true;
  world.pests = [];
  world.fallingSeeds = [];
  return world;
}

export function stageShot(shot, seed) {
  if (shot === 'play') return { world: stagePlayScene(seed), state: 'playing' };
  if (shot === 'end') return { world: stageEndScene(seed), state: 'gameover' };
  if (shot === 'start') return { world: stageTitleScene(seed), state: 'title' };
  return null;
}

export { SEASONS };
