// render.js — all drawing: moonlit garden, three beds with crops at four
// growth stages, the gardener with her watering can, pests, the HUD with
// score / lives / season calendar / seed and harvest stores, and the
// title, pause and game-over screens. Canvas primitives only, no images.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, HUD_HEIGHT, BOTTOM_HEIGHT,
  BED_ROWS, BED_X, BED_WIDTH, CROPS, CROP_ORDER,
  SEASONS, MAX_LIVES, STAGE_NAMES,
} from './config.js';
import { cellPosition } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop, drawn differently at each stage so growth is visible at a glance.
export function drawCrop(ctx, crop, x, y, t) {
  const def = CROPS[crop.type];
  const soilY = y + 34;
  if (crop.stage === 0) {
    // Seed: a small mound with a speck in the soil.
    ctx.fillStyle = '#5a3a22';
    ellipse(ctx, x, soilY, 13, 5);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(x, soilY - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.stage === 1) {
    // Sprout: two tender leaves on a short stem.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, soilY);
    ctx.lineTo(x, soilY - 16);
    ctx.stroke();
    leaf(ctx, x, soilY - 14, 16, -0.7, '#7cc46a');
    leaf(ctx, x, soilY - 14, 16, 0.7, '#8fd07a');
    return;
  }
  const sway = Math.sin(t * 2 + x * 0.05) * 2;
  if (crop.stage === 2) {
    // Growing: a half-height green plant, leaves but no fruit yet.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, soilY);
    ctx.quadraticCurveTo(x + sway, soilY - 22, x + sway * 1.5, soilY - 34);
    ctx.stroke();
    leaf(ctx, x + sway, soilY - 22, 22, -0.9, def.leaf);
    leaf(ctx, x + sway, soilY - 26, 22, 0.9, '#5aa85e');
    leaf(ctx, x + sway, soilY - 32, 18, -0.2, '#6fbf6a');
    return;
  }
  // Mature: fruit or flower, glowing gently so it reads as ready to pick.
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3 + x);
  ctx.fillStyle = '#ffe9a8';
  ellipse(ctx, x, soilY - 26, 30, 30);
  ctx.restore();
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, soilY);
  ctx.quadraticCurveTo(x + sway, soilY - 24, x + sway * 1.5, soilY - 40);
  ctx.stroke();
  leaf(ctx, x + sway, soilY - 24, 24, -0.9, def.leaf);
  leaf(ctx, x + sway, soilY - 28, 24, 0.9, '#5aa85e');
  if (crop.type === 'carrot') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(x - 9, soilY - 42);
    ctx.quadraticCurveTo(x + sway, soilY - 20, x + 9, soilY - 42);
    ctx.quadraticCurveTo(x, soilY - 34, x - 9, soilY - 42);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 5, soilY - 38, 10, 2);
    ctx.fillRect(x - 4, soilY - 32, 8, 2);
  } else if (crop.type === 'pumpkin') {
    ctx.fillStyle = def.color;
    ellipse(ctx, x + sway, soilY - 36, 17, 13);
    ctx.fillStyle = '#e07f00';
    ctx.fillRect(x + sway - 1, soilY - 52, 3, 6);
    ctx.strokeStyle = '#d97b00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + sway - 6, soilY - 36, 9, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + sway + 6, soilY - 36, 9, Math.PI - 1.2, Math.PI + 1.2);
    ctx.stroke();
  } else {
    // Sunflower: yellow petals around a brown heart.
    ctx.fillStyle = def.color;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, x + sway + Math.cos(a) * 13, soilY - 44 + Math.sin(a) * 13, 7, 4);
    }
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, x + sway, soilY - 44, 10, 10);
  }
}

function drawPest(ctx, pest, t) {
  const bob = Math.sin(pest.wobble) * 2;
  if (pest.kind === 'snail') {
    ctx.fillStyle = '#c9a86a';
    ellipse(ctx, pest.x, pest.y + bob, 16, 10);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(pest.x - 2, pest.y - 6 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pest.x - 2, pest.y - 6 + bob, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath();
    ctx.arc(pest.x + 12, pest.y - 8 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Aphid: a small dark cluster with legs.
    ctx.fillStyle = '#2e4d1f';
    ellipse(ctx, pest.x, pest.y + bob, 8, 6);
    ctx.strokeStyle = '#2e4d1f';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(pest.x + i * 4, pest.y + 2 + bob);
      ctx.lineTo(pest.x + i * 6, pest.y + 9 + bob);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(pest.x + 4, pest.y - 3 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // A red "!" so the player spots the intruder at once.
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', pest.x, pest.y - 22 + bob);
}

function drawGardener(ctx, g, t) {
  const bob = Math.sin(t * 6) * (Math.abs(g.targetX - g.x) > 4 ? 2 : 0);
  const x = g.x;
  const y = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, x, y + 30, 20, 6);
  // Dress and apron.
  ctx.fillStyle = '#7a5fd0';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 28);
  ctx.lineTo(x - 8, y - 2);
  ctx.lineTo(x + 8, y - 2);
  ctx.lineTo(x + 12, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e6c9';
  ctx.fillRect(x - 8, y + 2, 16, 20);
  // Head, hair and straw hat.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(x, y - 12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.arc(x, y - 14, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, x, y - 18, 17, 4);
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.arc(x, y - 19, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  // The watering can, always in hand, spout pointing forward.
  const dir = g.facing >= 0 ? 1 : -1;
  const canX = x + dir * 16;
  ctx.fillStyle = '#7fb3d5';
  roundRect(ctx, canX - 9, y + 2, 18, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#7fb3d5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(canX + dir * 8, y + 6);
  ctx.lineTo(canX + dir * 20, y + 12);
  ctx.stroke();
  ctx.fillStyle = '#9ecfec';
  ellipse(ctx, canX + dir * 20, y + 13, 4, 3);
  ctx.fillStyle = '#5a8fb0';
  ctx.beginPath();
  ctx.arc(canX - dir * 8, y + 4, 4, 0, Math.PI * 2);
  ctx.fill();
  // Water droplets while watering.
  if (g.watering > 0) {
    ctx.fillStyle = '#9ed8ff';
    for (let i = 0; i < 5; i += 1) {
      const dropY = y + 16 + i * 7 + ((t * 60 + i * 13) % 20);
      ellipse(ctx, canX + dir * (20 + i * 2), dropY, 2.5, 4);
    }
  }
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ff5a7a' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.bezierCurveTo(x - 12, y - 2, x - 6, y - 12, x, y - 4);
  ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 2, x, y + 8);
  ctx.fill();
}

function drawHud(ctx, world, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(10, 14, 34, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
  // Lives, top left.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 26);
  for (let i = 0; i < MAX_LIVES; i += 1) drawHeart(ctx, 44 + i * 30, 40, i < world.lives);
  // Score, top centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(String(world.score), CANVAS_WIDTH / 2, 40);
  ctx.fillStyle = '#cdd7ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SCORE', CANVAS_WIDTH / 2, 60);
  // Combo under the score.
  const mult = world.multiplier();
  if (mult > 1) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`COMBO x${mult}`, CANVAS_WIDTH / 2, 82);
  }
  // Season calendar, top right.
  const season = world.season();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${season.nameEn}  ·  DAY ${world.day}`, CANVAS_WIDTH - 24, 30);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cdd7ff';
  ctx.fillText('SEASON CALENDAR', CANVAS_WIDTH - 24, 50);
  // Season strip: four season chips, current one lit, plus progress bar.
  const chipW = 52;
  const chipX0 = CANVAS_WIDTH - 24 - chipW * 4 - 18;
  SEASONS.forEach((s, i) => {
    const cx = chipX0 + i * (chipW + 6);
    const active = i === world.seasonIndex % 4;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.18)';
    roundRect(ctx, cx, 56, chipW, 16, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#2a2118' : '#dfe6ff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.nameEn, cx + chipW / 2, 68);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, chipX0, 56, chipW * 4 + 18, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, chipX0, 56, (chipW * 4 + 18) * world.seasonProgress(), 4, 2);
  ctx.fill();
}

function drawBottomBar(ctx, world) {
  const y0 = CANVAS_HEIGHT - BOTTOM_HEIGHT;
  ctx.fillStyle = 'rgba(10, 14, 34, 0.6)';
  ctx.fillRect(0, y0, CANVAS_WIDTH, BOTTOM_HEIGHT);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS', 24, y0 + 26);
  // Seed store: three seed packets, selected one highlighted, keys 1/2/3.
  CROP_ORDER.forEach((key, i) => {
    const def = CROPS[key];
    const x = 24 + i * 150;
    const y = y0 + 38;
    const selected = world.selectedCrop === key;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y, 136, 56, 10);
    ctx.fill();
    ctx.fillStyle = selected ? '#2a2118' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${i + 1} ${def.nameEn}`, x + 10, y + 22);
    ctx.font = '13px sans-serif';
    ctx.fillText(`x${world.seeds[key]}  ·  ${def.score} pts`, x + 10, y + 44);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(x + 118, y + 20, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  // Harvest store.
  const hx = 520;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('HARVEST', hx, y0 + 26);
  CROP_ORDER.forEach((key, i) => {
    const def = CROPS[key];
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, hx + i * 130, y0 + 38, 118, 56, 10);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(hx + i * 130 + 18, y0 + 66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${def.nameEn} x${world.harvest[key]}`, hx + i * 130 + 32, y0 + 71);
  });
  // Controls hint, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cdd7ff';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click soil: plant · Click crop: water / harvest', CANVAS_WIDTH - 24, y0 + 30);
  ctx.fillText('Space: water nearest · 1/2/3: seeds · P: pause · M: mute', CANVAS_WIDTH - 24, y0 + 52);
  ctx.fillText('Click a pest to shoo it (+25) · Falling seeds give +2', CANVAS_WIDTH - 24, y0 + 74);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Harvested ${world.totalHarvest()} · Day ${world.day} · ${world.season().nameEn}`, CANVAS_WIDTH - 24, y0 + 104);
}

function drawGarden(ctx, world, t) {
  const season = world.season();
  // Night sky with moon and stars.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(1, season.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = season.skyTop;
  ctx.beginPath();
  ctx.arc(82, 132, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 173) % CANVAS_WIDTH;
    const sy = (i * 97) % 100;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Ground.
  ctx.fillStyle = '#2e4a2a';
  ctx.fillRect(0, 96, CANVAS_WIDTH, CANVAS_HEIGHT - 96 - BOTTOM_HEIGHT);
  // Low moon over the garden's left margin, drawn after the ground so
  // it stays visible (it used to hide behind the season calendar).
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath();
  ctx.arc(72, 138, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a2a';
  ctx.beginPath();
  ctx.arc(82, 132, 22, 0, Math.PI * 2);
  ctx.fill();
  // Fireflies.
  ctx.fillStyle = '#ffe98a';
  for (let i = 0; i < 12; i += 1) {
    const fx = 100 + ((i * 211 + t * 12) % 1080);
    const fy = 120 + ((i * 137) % 380) + Math.sin(t * 2 + i) * 8;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.5 + i * 2));
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Three beds with wooden frames and soil.
  world.beds.forEach((bed, b) => {
    const row = BED_ROWS[b];
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, BED_X - 14, row.y - 8, BED_WIDTH + 28, row.height + 16, 12);
    ctx.fill();
    ctx.fillStyle = '#4a2f1a';
    roundRect(ctx, BED_X - 6, row.y, BED_WIDTH + 12, row.height, 8);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    for (let s = 0; s < 5; s += 1) {
      const pos = cellPosition(b, s);
      ellipse(ctx, pos.x, pos.y + 34, 62, 16);
    }
    // Bed label.
    ctx.fillStyle = '#e8c96a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`BED ${b + 1}`, BED_X - 8, row.y - 14);
    // Crops and empty-plot hints.
    bed.forEach((cell, s) => {
      const pos = cellPosition(b, s);
      if (cell.crop) {
        drawCrop(ctx, cell.crop, pos.x, pos.y - 6, t);
        if (cell.crop.stage === 3) {
          ctx.fillStyle = '#ffe9a8';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('READY!', pos.x, pos.y - 52);
        }
      } else {
        ctx.strokeStyle = 'rgba(255,233,168,0.5)';
      ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 34, 30, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  });
  // Falling seeds.
  for (const seed of world.fallingSeeds) {
    const def = CROPS[seed.crop];
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(seed.x, seed.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(seed.x, seed.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2118';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+2', seed.x, seed.y - 18);
  }
  // Pests, then the gardener on top.
  for (const pest of world.pests) drawPest(ctx, pest, t);
  drawGardener(ctx, world.gardener, t);
  // Season tint wash.
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawTitle(ctx, world, t) {
  drawGarden(ctx, world, t);
  ctx.fillStyle = 'rgba(8, 10, 28, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('月光菜园', CANVAS_WIDTH / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('MOONLIGHT GARDEN', CANVAS_WIDTH / 2, 262);
  ctx.fillStyle = '#cdd7ff';
  ctx.font = '19px sans-serif';
  ctx.fillText('Plant by moonlight. Water, grow and harvest before the pests do.', CANVAS_WIDTH / 2, 308);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Click soil to plant  ·  Click a crop to water it  ·  Click a ripe crop to harvest', CANVAS_WIDTH / 2, 360);
  ctx.fillText('Keys 1/2/3 pick carrot, pumpkin or sunflower  ·  Space waters the nearest crop', CANVAS_WIDTH / 2, 390);
  ctx.fillText('Click snails and aphids to shoo them away (+25)  ·  Seasons change the growth speed', CANVAS_WIDTH / 2, 420);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press any key or click to start', CANVAS_WIDTH / 2, 480 + Math.sin(t * 3) * 4);
  ctx.fillStyle = '#cdd7ff';
  ctx.font = '15px sans-serif';
  ctx.fillText('3 lives  ·  Summer grows fastest, winter slowest  ·  Harvest streaks build a x4 combo', CANVAS_WIDTH / 2, 530);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, CANVAS_WIDTH / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText(`Harvested ${world.totalHarvest()} crops  ·  Best season: ${world.bestSeason}  ·  Pests shooed: ${world.pestsShooed}`, CANVAS_WIDTH / 2, 350);
  ctx.fillText(`Carrot x${world.harvest.carrot}   Pumpkin x${world.harvest.pumpkin}   Sunflower x${world.harvest.sunflower}`, CANVAS_WIDTH / 2, 390);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS_WIDTH / 2, 460);
}

export function drawScene(ctx, world, state, t) {
  if (state === 'title') {
    drawTitle(ctx, world, t);
    return;
  }
  drawGarden(ctx, world, t);
  drawHud(ctx, world, state);
  drawBottomBar(ctx, world);
  if (state === 'paused') {
    ctx.fillStyle = 'rgba(8, 10, 28, 0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, 350);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to continue', CANVAS_WIDTH / 2, 400);
  }
  if (state === 'gameover') drawGameOver(ctx, world);
}
