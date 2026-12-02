// main.js — the entry point: canvas setup, the game state machine
// (title -> playing -> paused -> game over), the frame loop, and the
// screenshot mode (?shot=start|play|end&seed=N renders one fixed frame).

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { createRng, randomSeed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { drawScene } from './render.js';
import { stageShot, shotParams } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

// Fit the 1280x720 canvas into the window, keeping its aspect ratio.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas, {
  onMove(x, y) {
    if (state === 'playing') {
      world.gardener.targetX = x;
      world.gardener.targetY = y;
    }
  },
  onClick(x, y) {
    if (state === 'title') { startGame(); return; }
    if (state === 'gameover') { startGame(); return; }
    if (state !== 'playing') return;
    if (world.shooAt(x, y)) return;
    if (world.collectFallingSeedAt(x, y)) return;
    const cell = world.cellAtPoint(x, y);
    if (cell) world.clickCell(cell.bed, cell.slot);
  },
  onKey(key) {
    if (state === 'title') { startGame(); return; }
    if (key === 'm') {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
      return;
    }
    if (key === 'p' && (state === 'playing' || state === 'paused')) {
      state = state === 'playing' ? 'paused' : 'playing';
      announce(state === 'paused' ? 'Paused.' : 'Playing.');
      return;
    }
    if (state === 'gameover') {
      if (key === 'r') startGame();
      return;
    }
    if (state !== 'playing') return;
    if (key === '1') world.selectCrop('carrot');
    else if (key === '2') world.selectCrop('pumpkin');
    else if (key === '3') world.selectCrop('sunflower');
    else if (key === ' ') world.waterNearest();
  },
});

const audio = createAudio();
const rng = createRng(randomSeed());
const world = createWorld(rng);

let state = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
let lastTime = performance.now();

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function startGame() {
  world.reset();
  state = 'playing';
  audio.unlock();
  announce('Playing. Plant seeds, water crops, harvest before the pests eat them.');
}

function endGame() {
  state = 'gameover';
  audio.gameOver();
  announce(`Game over. Final score ${world.score}. Harvested ${world.totalHarvest()} crops. Press R to play again.`);
}

// Turn one-frame world events into sounds.
function handleEvents() {
  for (const event of world.events) {
    if (event.type === 'plant') audio.plant();
    else if (event.type === 'water') audio.water();
    else if (event.type === 'harvest') audio.harvest(world.multiplier());
    else if (event.type === 'shoo') audio.shoo();
    else if (event.type === 'seed') audio.seed();
    else if (event.type === 'season') { audio.season(); announce(`Season changed to ${event.season}.`); }
    else if (event.type === 'hurt') audio.hurt();
    else if (event.type === 'gameOver') endGame();
  }
  world.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state === 'playing') {
    const move = input.moveVector();
    if (move.x !== 0 || move.y !== 0) {
      world.gardener.targetX = world.gardener.x + move.x * 60;
      world.gardener.targetY = world.gardener.y + move.y * 60;
    }
    world.update(dt);
    handleEvents();
  }
  drawScene(ctx, world, state, now / 1000);
  requestAnimationFrame(frame);
}

// Screenshot mode: one fixed frame, no loop, no audio.
const shot = shotParams();
const staged = shot.shot ? stageShot(shot.shot, shot.seed) : null;
if (staged) {
  drawScene(ctx, staged.world, staged.state, 1.25);
  document.title = `Moonlight Garden — ${shot.shot}`;
} else {
  requestAnimationFrame(frame);
}
