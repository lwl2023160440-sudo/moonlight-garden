// world.js — the garden's state and rules: beds, crop stages, seeds and
// harvest stores, pests, the season calendar, score, lives and combo.
// Pure logic, no DOM: Node can import it directly for tests.

import {
  BED_ROWS, BED_X, BED_WIDTH, PLANTS_PER_BED, CROPS, CROP_ORDER,
  SEASONS, SEASON_SECONDS, DAY_LENGTH_HARVESTS, MAX_LIVES,
  SHOO_SCORE, PEST_BITE_LIVES, FALLING_SEED_EVERY_SECONDS,
  PEST_EVERY_SECONDS, GARDENER_SPEED, COMBO_WINDOW_SECONDS,
  CANVAS_WIDTH, CANVAS_HEIGHT,
} from './config.js';

export function cellPosition(bed, slot) {
  const row = BED_ROWS[bed];
  const x = BED_X + ((slot + 0.5) / PLANTS_PER_BED) * BED_WIDTH;
  const y = row.y + row.height / 2;
  return { x, y };
}

export function seasonOf(index) {
  return SEASONS[((index % SEASONS.length) + SEASONS.length) % SEASONS.length];
}

export function comboMultiplier(streak) {
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export function createWorld(rng) {
  const world = {
    rng,
    score: 0,
    lives: MAX_LIVES,
    day: 1,
    seasonIndex: 0,
    seasonTime: 0,
    seasonChanges: 0,
    bestSeason: '春',
    beds: [],
    seeds: {},
    harvest: {},
    selectedCrop: 'carrot',
    comboStreak: 0,
    comboTimer: 0,
    harvests: 0,
    planted: 0,
    watered: 0,
    pestsShooed: 0,
    pests: [],
    fallingSeeds: [],
    pestTimer: PEST_EVERY_SECONDS,
    seedTimer: FALLING_SEED_EVERY_SECONDS,
    elapsed: 0,
    gardener: { x: 640, y: 560, targetX: 640, targetY: 560, facing: 1, watering: 0 },
    events: [],
    gameOver: false,
  };

  for (const key of CROP_ORDER) {
    world.seeds[key] = CROPS[key].seedStart;
    world.harvest[key] = 0;
  }
  for (let b = 0; b < BED_ROWS.length; b += 1) {
    const bed = [];
    for (let s = 0; s < PLANTS_PER_BED; s += 1) bed.push({ crop: null });
    world.beds.push(bed);
  }

  world.reset = function reset() {
    const fresh = createWorld(rng);
    for (const key of Object.keys(fresh)) {
      if (key !== 'rng') world[key] = fresh[key];
    }
    world.events = [];
  };

  function pushEvent(type, data) {
    world.events.push({ type, ...(data || {}) });
  }

  world.season = function season() {
    return seasonOf(world.seasonIndex);
  };

  world.multiplier = function multiplier() {
    return comboMultiplier(world.comboStreak);
  };

  world.totalHarvest = function totalHarvest() {
    return world.harvest.carrot + world.harvest.pumpkin + world.harvest.sunflower;
  };

  world.seasonProgress = function seasonProgress() {
    return Math.min(1, world.seasonTime / SEASON_SECONDS);
  };

  function advanceSeason() {
    world.seasonIndex += 1;
    world.seasonTime = 0;
    world.seasonChanges += 1;
    world.day += 1;
    const name = world.season().name;
    if (world.seasonChanges % 4 === 0) world.bestSeason = name;
    pushEvent('season', { season: name });
  }

  function spawnPest() {
    const fromLeft = rng() < 0.5;
    const bed = Math.floor(rng() * BED_ROWS.length);
    const slot = Math.floor(rng() * PLANTS_PER_BED);
    const pos = cellPosition(bed, slot);
    const kind = rng() < 0.55 ? 'snail' : 'aphid';
    world.pests.push({
      kind,
      bed, slot,
      x: fromLeft ? 30 : CANVAS_WIDTH - 30,
      y: pos.y + 18,
      targetX: pos.x,
      speed: kind === 'snail' ? 26 : 46,
      wobble: rng() * Math.PI * 2,
    });
  }

  function spawnFallingSeed() {
    const crop = CROP_ORDER[Math.floor(rng() * CROP_ORDER.length)];
    world.fallingSeeds.push({
      crop,
      x: 120 + rng() * (CANVAS_WIDTH - 240),
      y: -20,
      vy: 34 + rng() * 22,
      sway: rng() * Math.PI * 2,
    });
  }

  // Plant the selected crop in an empty cell. Returns false when the cell
  // is taken or the seed store is empty.
  world.plantAt = function plantAt(bed, slot) {
    const cell = world.beds[bed][slot];
    if (cell.crop) return false;
    const key = world.selectedCrop;
    if (world.seeds[key] <= 0) return false;
    world.seeds[key] -= 1;
    cell.crop = { type: key, growth: 0, stage: 0 };
    world.planted += 1;
    pushEvent('plant', { crop: key });
    return true;
  };

  // Water a planted crop: growth climbs by the season's rate; crossing a
  // threshold moves it to the next visible stage.
  world.waterAt = function waterAt(bed, slot) {
    const cell = world.beds[bed][slot];
    if (!cell.crop || cell.crop.stage >= 3) return false;
    const crop = CROPS[cell.crop.type];
    cell.crop.growth += world.season().growth;
    world.watered += 1;
    pushEvent('water', { crop: cell.crop.type });
    const need = crop.waterNeeded;
    const stage = Math.min(3, Math.floor((cell.crop.growth / need) * 3));
    if (stage > cell.crop.stage) {
      cell.crop.stage = stage;
      pushEvent('grow', { crop: cell.crop.type, stage });
    }
    return true;
  };

  // Harvest a mature crop: score by crop value times the combo multiplier.
  world.harvestAt = function harvestAt(bed, slot) {
    const cell = world.beds[bed][slot];
    if (!cell.crop || cell.crop.stage < 3) return false;
    const crop = CROPS[cell.crop.type];
    world.comboStreak += 1;
    world.comboTimer = COMBO_WINDOW_SECONDS;
    const gained = crop.score * world.multiplier();
    world.score += gained;
    world.harvest[cell.crop.type] += 1;
    world.harvests += 1;
    if (world.harvests % DAY_LENGTH_HARVESTS === 0) world.day += 1;
    pushEvent('harvest', { crop: cell.crop.type, gained });
    cell.crop = null;
    return true;
  };

  // Click a cell: plant it empty, water it growing, harvest it mature.
  // An empty-handed click on bare soil breaks the harvest combo.
  world.clickCell = function clickCell(bed, slot) {
    const cell = world.beds[bed][slot];
    if (!cell.crop) {
      if (world.plantAt(bed, slot)) return 'plant';
      world.comboStreak = 0;
      return 'empty';
    }
    if (cell.crop.stage >= 3) {
      return world.harvestAt(bed, slot) ? 'harvest' : 'none';
    }
    return world.waterAt(bed, slot) ? 'water' : 'none';
  };

  world.cellAtPoint = function cellAtPoint(x, y) {
    for (let b = 0; b < BED_ROWS.length; b += 1) {
      const row = BED_ROWS[b];
      if (y >= row.y - 6 && y <= row.y + row.height + 6 && x >= BED_X - 10 && x <= BED_X + BED_WIDTH + 10) {
        const slot = Math.max(0, Math.min(PLANTS_PER_BED - 1,
          Math.floor(((x - BED_X) / BED_WIDTH) * PLANTS_PER_BED)));
        return { bed: b, slot };
      }
    }
    return null;
  };

  // Shoo a pest near a point: +25 and it scurries away.
  world.shooAt = function shooAt(x, y) {
    for (let i = 0; i < world.pests.length; i += 1) {
      const pest = world.pests[i];
      const dx = pest.x - x;
      const dy = pest.y - y;
      if (dx * dx + dy * dy < 42 * 42) {
        world.pests.splice(i, 1);
        world.score += SHOO_SCORE;
        world.pestsShooed += 1;
        pushEvent('shoo', { kind: pest.kind });
        return true;
      }
    }
    return false;
  };

  world.collectFallingSeedAt = function collectFallingSeedAt(x, y) {
    for (let i = 0; i < world.fallingSeeds.length; i += 1) {
      const seed = world.fallingSeeds[i];
      const dx = seed.x - x;
      const dy = seed.y - y;
      if (dx * dx + dy * dy < 36 * 36) {
        world.fallingSeeds.splice(i, 1);
        world.seeds[seed.crop] += 2;
        pushEvent('seed', { crop: seed.crop });
        return true;
      }
    }
    return false;
  };

  world.selectCrop = function selectCrop(key) {
    if (CROPS[key]) world.selectedCrop = key;
  };

  // Water the crop nearest the gardener (Space key).
  world.waterNearest = function waterNearest() {
    let best = null;
    let bestDist = Infinity;
    for (let b = 0; b < world.beds.length; b += 1) {
      for (let s = 0; s < PLANTS_PER_BED; s += 1) {
        const cell = world.beds[b][s];
        if (!cell.crop || cell.crop.stage >= 3) continue;
        const pos = cellPosition(b, s);
        const dx = pos.x - world.gardener.x;
        const dy = pos.y - world.gardener.y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) { bestDist = d; best = { bed: b, slot: s }; }
      }
    }
    if (!best) return false;
    world.gardener.watering = 0.35;
    return world.waterAt(best.bed, best.slot);
  };

  world.loseLife = function loseLife(reason) {
    world.lives -= PEST_BITE_LIVES;
    world.comboStreak = 0;
    pushEvent('hurt', { reason });
    if (world.lives <= 0) {
      world.lives = 0;
      world.gameOver = true;
      pushEvent('gameOver', { score: world.score });
    }
  };

  world.update = function update(dt) {
    if (world.gameOver) return;
    world.elapsed += dt;
    world.seasonTime += dt;
    if (world.seasonTime >= SEASON_SECONDS) advanceSeason();

    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.comboStreak = 0;
    }

    // The gardener walks toward the mouse target.
    const g = world.gardener;
    const dx = g.targetX - g.x;
    const dy = g.targetY - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const step = Math.min(dist, GARDENER_SPEED * dt);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
      g.facing = dx < 0 ? -1 : 1;
    }
    g.x = Math.max(60, Math.min(CANVAS_WIDTH - 60, g.x));
    g.y = Math.max(96, Math.min(CANVAS_HEIGHT - 60, g.y));
    if (g.watering > 0) g.watering -= dt;

    // Falling seeds drift down; one that lands is gathered for +1.
    world.seedTimer -= dt;
    if (world.seedTimer <= 0) {
      world.seedTimer = FALLING_SEED_EVERY_SECONDS;
      spawnFallingSeed();
    }
    for (let i = world.fallingSeeds.length - 1; i >= 0; i -= 1) {
      const seed = world.fallingSeeds[i];
      seed.y += seed.vy * dt;
      seed.sway += dt * 2;
      seed.x += Math.sin(seed.sway) * 18 * dt;
      if (seed.y > CANVAS_HEIGHT - 150) {
        world.fallingSeeds.splice(i, 1);
        world.seeds[seed.crop] += 1;
        pushEvent('seed', { crop: seed.crop });
      }
    }

    // Pests crawl in; one that reaches its crop eats it and costs a life.
    world.pestTimer -= dt;
    if (world.pestTimer <= 0) {
      world.pestTimer = PEST_EVERY_SECONDS;
      spawnPest();
    }
    for (let i = world.pests.length - 1; i >= 0; i -= 1) {
      const pest = world.pests[i];
      const dx = pest.targetX - pest.x;
      const dir = dx > 0 ? 1 : -1;
      // Clamp the step so a fast pest cannot overshoot its crop and
      // oscillate past it forever.
      pest.x += dir * Math.min(Math.abs(dx), pest.speed * dt);
      pest.wobble += dt * 6;
      pest.y += Math.sin(pest.wobble) * 6 * dt;
      if (Math.abs(pest.x - pest.targetX) < 12) {
        const cell = world.beds[pest.bed][pest.slot];
        if (cell.crop) {
          cell.crop = null;
          pushEvent('eaten', { kind: pest.kind });
          world.loseLife('pest bite');
        }
        world.pests.splice(i, 1);
      }
    }
  };

  return world;
}
