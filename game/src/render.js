// All canvas drawing for Zeronom's Garden: sky, beds, crops, HUD, panels, overlays.
import {
  CANVAS_W, CANVAS_H, COLORS, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON,
  GRID_COLS, GRID_ROWS, bedRect, toolRect, seedCardRect, END_DAY_RECT,
  TOOLBAR_Y, SHOP_Y, HARVEST_Y, TOOLS, GOAL_COINS,
} from './config.js';
import { seasonOf, dayInSeason, yearOf, seasonFavorite } from './seasons.js';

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
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = COLORS.gold;
  ellipse(ctx, x, y, r, r);
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.goldDark;
  ctx.font = `bold ${Math.round(r * 1.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 1);
}

// ---------------------------------------------------------------- winter illumination & snow

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Deterministic falling snow: flake positions derive from state.time, so no
// game state needs to change.
const SNOWFLAKES = [];
for (let i = 0; i < 70; i++) {
  SNOWFLAKES.push({
    x: (i * 137.5) % CANVAS_W,
    y: (i * 89.3) % CANVAS_H,
    fall: 20 + ((i * 7) % 26),
    drift: ((i % 5) - 2) * 4,
    r: 1.5 + (i % 3) * 0.7,
    phase: i * 0.7,
  });
}

function drawSnow(ctx, state) {
  for (const f of SNOWFLAKES) {
    const y = ((f.y + state.time * f.fall) % (CANVAS_H + 8)) - 4;
    const x = (((f.x + Math.sin(state.time * 0.6 + f.phase) * 12 + state.time * f.drift) % (CANVAS_W + 10)) + CANVAS_W + 10) % (CANVAS_W + 10) - 5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ellipse(ctx, x, y, f.r, f.r);
    ctx.fill();
  }
}

// One sagging string of winter illumination bulbs (blue-white + gold LEDs).
function drawLightString(ctx, state, x0, y0, x1, y1, sag) {
  const midX = (x0 + x1) / 2;
  const cy = y0 + 2 * sag; // control point, so the curve sags by `sag` at the middle
  ctx.strokeStyle = 'rgba(40, 40, 60, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, cy, x1, y1);
  ctx.stroke();
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ix = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * midX + t * t * x1;
    const iy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const col = i % 2 === 0 ? COLORS.gold : COLORS.lightBlue;
    const tw = 0.7 + 0.3 * Math.sin(state.time * 3 + i * 1.3);
    ctx.globalAlpha = 0.3 * tw;
    ctx.fillStyle = col;
    ellipse(ctx, ix, iy + 3, 8, 8);
    ctx.fill();
    ctx.globalAlpha = tw;
    ellipse(ctx, ix, iy + 3, 3.5, 3.5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Small decorated Christmas tree with a star on top and a warm glow.
function drawXmasTree(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y - 40, 6, x, y - 40, 62);
  g.addColorStop(0, 'rgba(255, 217, 77, 0.28)');
  g.addColorStop(1, 'rgba(255, 217, 77, 0)');
  ctx.fillStyle = g;
  ellipse(ctx, x, y - 40, 62, 62);
  ctx.fill();
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(x - 5, y - 12, 10, 12);
  const tiers = [
    { w: 52, y0: y - 14, y1: y - 34, color: '#2f7a38' },
    { w: 40, y0: y - 30, y1: y - 50, color: '#379444' },
    { w: 28, y0: y - 46, y1: y - 64, color: '#43a047' },
  ];
  for (const t of tiers) {
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.moveTo(x - t.w / 2, t.y0);
    ctx.lineTo(x, t.y1);
    ctx.lineTo(x + t.w / 2, t.y0);
    ctx.closePath();
    ctx.fill();
  }
  // Snow dusting on the tier edges.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (const [dx, dy] of [[-18, -18], [10, -18], [-12, -34], [14, -34], [-6, -50], [8, -50]]) {
    ellipse(ctx, x + dx, y + dy, 3, 2);
    ctx.fill();
  }
  // Ornaments.
  for (const [dx, dy, col] of [[-14, -20, '#e63946'], [12, -22, '#ffd94d'], [0, -28, '#4a90d9'], [-8, -38, '#ffd94d'], [10, -40, '#e63946'], [0, -52, '#4a90d9']]) {
    ctx.fillStyle = col;
    ellipse(ctx, x + dx, y + dy, 3.5, 3.5);
    ctx.fill();
  }
  drawStar(ctx, x, y - 70, 9, '#ffd94d');
}

// Japanese Christmas cake: strawberry shortcake on a plate.
function drawXmasCake(ctx, x, y) {
  ctx.fillStyle = '#e8e8e8';
  ellipse(ctx, x, y, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#fff8f0';
  roundRect(ctx, x - 22, y - 22, 44, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const dx of [-16, -6, 4, 14]) {
    ellipse(ctx, x + dx, y - 20, 5, 4);
    ctx.fill();
  }
  for (const dx of [-12, 0, 12]) {
    ctx.fillStyle = '#e63946';
    ellipse(ctx, x + dx, y - 26, 5, 6);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ellipse(ctx, x + dx, y - 32, 4, 2.5);
    ctx.fill();
  }
  drawStar(ctx, x, y - 38, 5, '#ffd94d');
}

// ---------------------------------------------------------------- sky & land

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, 480);
  // Pale winter moon with a soft halo.
  ctx.fillStyle = COLORS.sun;
  ellipse(ctx, 880, 52, 26, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 239, 221, 0.45)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(200, 200, 180, 0.5)';
  ellipse(ctx, 872, 46, 5, 5);
  ctx.fill();
  ellipse(ctx, 888, 58, 4, 4);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = COLORS.cloud;
  for (const c of state.clouds) {
    const cx = ((c.x + state.time * c.speed) % (CANVAS_W + 220)) - 110;
    ellipse(ctx, cx, c.y, 34 * c.scale, 14 * c.scale);
    ctx.fill();
    ellipse(ctx, cx + 24 * c.scale, c.y + 4, 26 * c.scale, 12 * c.scale);
    ctx.fill();
    ellipse(ctx, cx - 26 * c.scale, c.y + 5, 22 * c.scale, 11 * c.scale);
    ctx.fill();
  }
  // Grass.
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 88, CANVAS_W, 392);
  ctx.fillStyle = COLORS.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = (i * 97) % CANVAS_W;
    const gy = 100 + ((i * 53) % 360);
    ctx.fillRect(gx, gy, 3, 7);
  }
  // Wooden fence along the top of the garden.
  ctx.fillStyle = COLORS.fence;
  ctx.fillRect(0, 88, CANVAS_W, 8);
  ctx.fillStyle = COLORS.fenceDark;
  for (let x = 8; x < CANVAS_W; x += 46) ctx.fillRect(x, 76, 8, 28);
  // Snow caps on the fence rail and posts.
  ctx.fillStyle = COLORS.snow;
  ctx.fillRect(0, 86, CANVAS_W, 3);
  for (let x = 8; x < CANVAS_W; x += 46) ctx.fillRect(x - 1, 74, 10, 3);
  // Flowers at the edges.
  const flowers = ['#ff8fab', '#ffffff', '#ffd94d', '#c77dff'];
  for (let i = 0; i < 10; i++) {
    const fx = 14 + i * 104;
    const fy = 452 + (i % 2) * 8;
    ctx.fillStyle = flowers[i % flowers.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ellipse(ctx, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.5, 3.5);
      ctx.fill();
    }
    ctx.fillStyle = '#ffb703';
    ellipse(ctx, fx, fy, 3, 3);
    ctx.fill();
  }
  // Winter illumination: one string below the title bar, one along the
  // bottom edge of the garden.
  drawLightString(ctx, state, 10, 70, 950, 70, 14);
  drawLightString(ctx, state, 10, 464, 950, 464, 12);
  // Decorated Christmas tree (top-right corner) and strawberry shortcake
  // (bottom-right corner), the Japanese Christmas cake.
  drawXmasTree(ctx, 890, 200);
  drawXmasCake(ctx, 895, 448);
}

// ---------------------------------------------------------------- crops

function drawCrop(ctx, crop, cx, baseY, state) {
  const def = crop.def;
  const stage = crop.stage();
  if (stage === -1) {
    // Withered: brown droopy stem.
    ctx.strokeStyle = COLORS.withered;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 12, baseY - 18, cx - 18, baseY - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 10, baseY - 14, cx + 14, baseY - 4);
    ctx.stroke();
    ctx.fillStyle = COLORS.withered;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('withered', cx, baseY + 16);
    return;
  }
  if (stage === 0) {
    // Seed: a clearly visible planted-seed mound with seeds on top.
    ctx.fillStyle = COLORS.soilDark;
    ellipse(ctx, cx, baseY - 2, 22, 9);
    ctx.fill();
    ctx.strokeStyle = '#d9c39a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f2e3c0';
    ellipse(ctx, cx - 9, baseY - 6, 3.5, 3.5);
    ctx.fill();
    ellipse(ctx, cx + 1, baseY - 8, 3.5, 3.5);
    ctx.fill();
    ellipse(ctx, cx + 10, baseY - 5, 3.5, 3.5);
    ctx.fill();
    return;
  }
  const h = stage === 1 ? 16 : stage === 2 ? 30 : 44;
  // Stem.
  ctx.strokeStyle = def.stemColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - h);
  ctx.stroke();
  // Leaves.
  if (stage >= 1) {
    leaf(ctx, cx, baseY - h * 0.45, 18, -0.7, def.leafColor);
    leaf(ctx, cx, baseY - h * 0.6, 18, Math.PI + 0.7, def.leafColor);
  }
  if (stage >= 2) {
    leaf(ctx, cx, baseY - h * 0.75, 16, -0.4, def.leafColor);
    leaf(ctx, cx, baseY - h * 0.8, 16, Math.PI + 0.4, def.leafColor);
    // Light snow dusting on the leaves.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ellipse(ctx, cx - 11, baseY - h * 0.55, 2.5, 2);
    ctx.fill();
    ellipse(ctx, cx + 9, baseY - h * 0.78, 2.5, 2);
    ctx.fill();
  }
  if (stage === 3) {
    // Small buds.
    ctx.fillStyle = def.fruitColor;
    ellipse(ctx, cx - 8, baseY - h - 4, 4, 4);
    ctx.fill();
    ellipse(ctx, cx + 8, baseY - h - 4, 4, 4);
    ctx.fill();
  }
  if (stage === 4) {
    // Ripe fruit, drawn differently per crop.
    if (def.id === 'zeroberry') {
      ctx.fillStyle = def.fruitColor;
      for (const [dx, dy] of [[-10, -h - 2], [8, -h - 6], [0, -h - 12], [-2, -h + 4]]) {
        ellipse(ctx, cx + dx, baseY + dy, 6, 6);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, cx - 12, baseY - h - 4, 2, 2);
      ctx.fill();
    } else if (def.id === 'moonmelon') {
      ctx.fillStyle = def.fruitColor;
      ellipse(ctx, cx, baseY - 12, 20, 14);
      ctx.fill();
      ctx.strokeStyle = '#4aa88f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 12, 12, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (def.id === 'sunpetal') {
      ctx.fillStyle = def.fruitColor;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ellipse(ctx, cx + Math.cos(a) * 12, baseY - h - 6 + Math.sin(a) * 12, 6, 6);
        ctx.fill();
      }
      ctx.fillStyle = '#e85d04';
      ellipse(ctx, cx, baseY - h - 6, 7, 7);
      ctx.fill();
    } else {
      // glowpumpkin
      ctx.fillStyle = def.fruitColor;
      ellipse(ctx, cx, baseY - 14, 24, 18);
      ctx.fill();
      ctx.strokeStyle = '#c25e0e';
      ctx.lineWidth = 2;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * 0.4, baseY - 14, 6, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = def.stemColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 30);
      ctx.quadraticCurveTo(cx + 4, baseY - 38, cx + 10, baseY - 36);
      ctx.stroke();
    }
    // Ready glow + sparkle.
    ctx.strokeStyle = COLORS.readyGlow;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 4);
    ellipse(ctx, cx, baseY - 16, 34, 30);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    const tw = state.time;
    for (const [dx, dy] of [[-26, -34], [24, -40], [30, -8]]) {
      const s = 2 + Math.sin(tw * 5 + dx) * 1;
      ellipse(ctx, cx + dx, baseY + dy, s, s);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- beds & gardener

function drawBeds(ctx, state) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const bed = state.beds[row * GRID_COLS + col];
      const r = bedRect(col, row);
      ctx.fillStyle = COLORS.bedEdge;
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.fill();
      ctx.fillStyle = bed.wateredToday ? COLORS.soilWet : COLORS.soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      // Light snow dusting on the bed.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (const [dx, dy] of [[12, 8], [r.w - 14, 10], [r.w / 2, 6], [24, r.h - 8]]) {
        ellipse(ctx, r.x + dx, r.y + dy, 2.5, 2);
        ctx.fill();
      }
      // Soil rows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
        ctx.stroke();
      }
      if (bed.crop) {
        drawCrop(ctx, bed.crop, r.x + r.w / 2, r.y + r.h - 16, state);
        if (bed.wateredToday && !bed.crop.withered) {
          // Water droplets show the bed was watered today.
          ctx.fillStyle = '#6ec6ff';
          ellipse(ctx, r.x + 18, r.y + 14, 4, 5);
          ctx.fill();
          ellipse(ctx, r.x + r.w - 18, r.y + 20, 4, 5);
          ctx.fill();
        }
        if (bed.crop.mature && !bed.crop.withered) {
          ctx.fillStyle = COLORS.readyGlow;
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('READY!', r.x + r.w / 2, r.y + 16);
        }
      }
    }
  }
}

function drawGardener(ctx, state) {
  const x = 78;
  const y = 428;
  // Legs (purple overalls).
  ctx.fillStyle = '#7b5ea7';
  ctx.fillRect(x - 12, y - 34, 10, 34);
  ctx.fillRect(x + 2, y - 34, 10, 34);
  // Body (white shirt).
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x - 16, y - 66, 32, 36, 8);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ellipse(ctx, x, y - 78, 13, 13);
  ctx.fill();
  // Red Santa hat with white brim and pom-pom.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 89);
  ctx.quadraticCurveTo(x - 2, y - 108, x + 15, y - 102);
  ctx.lineTo(x + 11, y - 89);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x, y - 89, 15, 5);
  ctx.fill();
  ellipse(ctx, x + 15, y - 102, 5, 5);
  ctx.fill();
  // Arm + watering can when the water tool is selected.
  if (state.tool === 'water') {
    ctx.strokeStyle = '#f2c89b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 56);
    ctx.lineTo(x + 30, y - 46);
    ctx.stroke();
    ctx.fillStyle = '#9370db';
    roundRect(ctx, x + 28, y - 58, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 50, y - 54, 10, 4);
    ctx.fillStyle = '#6ec6ff';
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, x + 62 + i * 4, y - 44 + i * 6, 2, 3);
      ctx.fill();
    }
  }
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Zeronom', x, y + 18);
}

// ---------------------------------------------------------------- HUD & panels

function drawHud(ctx, state) {
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, CANVAS_W, 64);
  // Gold trim under the title bar.
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, 61, CANVAS_W, 3);
  // Garden level, top-left.
  ctx.fillStyle = COLORS.textLight;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Garden Lv ${state.level}`, 16, 20);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText(`${state.inventory.totalHarvests} harvests`, 16, 44);
  // Coins, top-center.
  drawCoin(ctx, 330, 30, 15);
  ctx.fillStyle = COLORS.textLight;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.inventory.coins}`, 352, 31);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Goal ${GOAL_COINS} coins${state.inventory.goalReached ? ' — reached!' : ''}`, 352, 54);
  // Day + season, top-right.
  const season = seasonOf(state.day);
  const yr = yearOf(state.day);
  ctx.fillStyle = COLORS.textLight;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${state.day} · ${season}${yr > 1 ? ` · Yr ${yr}` : ''}`, CANVAS_W - 16, 18);
  // Season strip: 4 segments, current highlighted; 5 dots for the day in season.
  const stripX = CANVAS_W - 216;
  const segW = 46;
  for (let i = 0; i < SEASONS.length; i++) {
    const sx = stripX + i * (segW + 4);
    ctx.fillStyle = SEASONS[i] === season ? '#ffd94d' : 'rgba(255,255,255,0.28)';
    roundRect(ctx, sx, 32, segW, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#22304a';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(SEASONS[i].slice(0, 3).toUpperCase(), sx + segW / 2, 40);
  }
  const dIn = dayInSeason(state.day);
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    ctx.fillStyle = d < dIn ? '#ffd94d' : 'rgba(255,255,255,0.3)';
    ellipse(ctx, stripX + 8 + d * 14, 55, 4, 4);
    ctx.fill();
  }
}

function drawToolIcon(ctx, toolId, x, y) {
  if (toolId === 'seeds') {
    ctx.fillStyle = '#d9c39a';
    ellipse(ctx, x, y, 5, 7);
    ctx.fill();
    ctx.strokeStyle = '#3f9e4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.quadraticCurveTo(x + 2, y - 12, x + 6, y - 12);
    ctx.stroke();
  } else if (toolId === 'water') {
    ctx.fillStyle = '#6ec6ff';
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.quadraticCurveTo(x + 7, y + 2, x, y + 7);
    ctx.quadraticCurveTo(x - 7, y + 2, x, y - 9);
    ctx.fill();
  } else if (toolId === 'harvest') {
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 2, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 2);
    ctx.lineTo(x + 9, y + 2);
    ctx.stroke();
    ctx.fillStyle = '#e63946';
    ellipse(ctx, x - 3, y - 2, 3.5, 3.5);
    ctx.fill();
    ctx.fillStyle = '#ffb703';
    ellipse(ctx, x + 4, y - 3, 3.5, 3.5);
    ctx.fill();
  } else {
    // shovel
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 8);
    ctx.lineTo(x + 4, y - 4);
    ctx.stroke();
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x + 11, y - 8);
    ctx.lineTo(x + 9, y + 1);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPanels(ctx, state) {
  ctx.fillStyle = COLORS.panelBg;
  ctx.fillRect(0, 480, CANVAS_W, CANVAS_H - 480);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 480, CANVAS_W, 3);
  // Tool buttons.
  TOOLS.forEach((t, i) => {
    const r = toolRect(i);
    const sel = state.tool === t.id;
    ctx.fillStyle = sel ? COLORS.toolSelected : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = sel ? '#b8860b' : '#c9c2a8';
    ctx.lineWidth = sel ? 3 : 2;
    ctx.stroke();
    drawToolIcon(ctx, t.id, r.x + 22, r.y + 28);
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.name, r.x + 40, r.y + 22);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(`[${t.key}] ${t.hint}`, r.x + 12, r.y + 45);
  });
  // End Day button.
  const e = END_DAY_RECT;
  ctx.fillStyle = COLORS.buttonRed;
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.buttonRedDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('End Day  →', e.x + e.w / 2, e.y + e.h / 2 - 1);
  ctx.font = '12px sans-serif';
  ctx.fillText('or press Space', e.x + e.w / 2, e.y + e.h - 12);
  // Seed shop hint, in the empty space right of the cards.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Seed shop', CANVAS_W - 16, SHOP_Y + 18);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText('Click a card to buy & select it', CANVAS_W - 16, SHOP_Y + 36);
  ctx.fillText('Keys 5–8 select a seed you own', CANVAS_W - 16, SHOP_Y + 54);
  ctx.textAlign = 'left';
  CROP_ORDER.forEach((id, i) => {
    const def = CROPS[id];
    const r = seedCardRect(i);
    const owned = state.inventory.seedCount(id);
    const sel = state.tool === 'seeds' && state.selectedSeed === id;
    const afford = state.inventory.coins >= def.seedCost;
    ctx.fillStyle = sel ? '#fff3c4' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = sel ? '#b8860b' : '#c9c2a8';
    ctx.lineWidth = sel ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = def.fruitColor;
    ellipse(ctx, r.x + 20, r.y + 16, 10, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(def.name, r.x + 36, r.y + 15);
    ctx.fillStyle = '#8a6d3b';
    ctx.font = '11px sans-serif';
    ctx.fillText(`♥ Loves ${def.favoriteSeason}`, r.x + 36, r.y + 30);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(def.blurb, r.x + 36, r.y + 45);
    drawCoin(ctx, r.x + 18, r.y + 60, 8);
    ctx.fillStyle = afford ? COLORS.textDark : '#c0392b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${def.seedCost}  ·  owned ${owned}`, r.x + 32, r.y + 60);
  });
  // Harvest basket strip.
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  let hx = 16;
  ctx.fillText('Harvest basket:', hx, HARVEST_Y + 24);
  hx += 130;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    ctx.fillStyle = def.fruitColor;
    ellipse(ctx, hx + 8, HARVEST_Y + 20, 7, 7);
    ctx.fill();
    ctx.fillStyle = COLORS.textDark;
    ctx.font = '13px sans-serif';
    ctx.fillText(`${def.name} ×${state.inventory.harvest[id] ?? 0}`, hx + 20, HARVEST_Y + 24);
    hx += 120;
  }
  // Short season tip so the whole line fits inside the canvas.
  const season = seasonOf(state.day);
  const fav = seasonFavorite(season);
  const tip = fav ? `${season}: ${fav} ×2` : `${season}: no bonus`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '13px sans-serif';
  ctx.fillText(`Total earned: ${state.inventory.totalEarned} coins  ·  ${tip}`, hx + 10, HARVEST_Y + 24);
}

// ---------------------------------------------------------------- overlays

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(16, 28, 56, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = COLORS.panelBg;
  roundRect(ctx, 130, 90, 700, 540, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 2;
  roundRect(ctx, 138, 98, 684, 524, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 56px sans-serif';
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.strokeText("ZERONOM'S", 480, 160);
  ctx.fillText("ZERONOM'S", 480, 160);
  ctx.strokeText('GARDEN', 480, 222);
  ctx.fillText('GARDEN', 480, 222);
  ctx.fillStyle = COLORS.textDark;
  ctx.font = '20px sans-serif';
  ctx.fillText('Gardener: Zeronom', 480, 272);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText('Grow, water, harvest — earn 100 coins before Winter ends.', 480, 306);
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('How to play', 480, 348);
  ctx.font = '15px sans-serif';
  const lines = [
    '1–4  select a tool: Seeds · Water · Harvest · Shovel',
    'Click a bed to use the tool — click a seed card to buy & select it',
    'Crops only grow on days they were watered. Ripe crops wither after 2 days.',
    'Space (or End Day) ends the day — harvests auto-sell for coins.',
    'Sunpetal loves Summer · Glowpumpkin loves Autumn · Zeroberry loves Spring',
    'R  new garden · M  sound on/off',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 480, 378 + i * 26));
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 22px sans-serif';
  const blink = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('— Press Enter to start —', 480, 566);
  ctx.globalAlpha = 1;
  // Small Japanese Christmas banner.
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('メリークリスマス', 480, 604);
  drawStar(ctx, 480 - 108, 604, 7, '#b8860b');
  drawStar(ctx, 480 + 108, 604, 7, '#b8860b');
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(16, 28, 56, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const s = state.summary;
  ctx.fillStyle = COLORS.panelBg;
  roundRect(ctx, 230, 120, 500, 440, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 2;
  roundRect(ctx, 238, 128, 484, 424, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Day ${state.day - 1} complete`, 480, 168);
  ctx.fillStyle = COLORS.textDark;
  ctx.font = '16px sans-serif';
  let y = 216;
  const line = (t) => {
    ctx.fillText(t, 480, y);
    y += 30;
  };
  if (s.grew.length > 0) line(`Grew: ${s.grew.join(', ')}`);
  if (s.matured.length > 0) line(`Ripe now: ${s.matured.join(', ')} — harvest them!`);
  if (s.withered.length > 0) line(`Withered: ${s.withered.join(', ')} — clear with the shovel`);
  if (s.grew.length === 0 && s.matured.length === 0 && s.withered.length === 0) {
    line('Nothing grew — remember to water your crops!');
  }
  if (s.soldCoins > 0) {
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 18px sans-serif';
    line(`Harvest sold: +${s.soldCoins} coins`);
    ctx.fillStyle = COLORS.textDark;
    ctx.font = '16px sans-serif';
  }
  if (s.levelUp > 0) line(`Garden Level up! You are now Level ${s.levelUp}`);
  if (s.goalReached) {
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 18px sans-serif';
    line('Goal reached — 100 coins earned!');
    ctx.fillStyle = COLORS.textDark;
    ctx.font = '16px sans-serif';
  }
  line(`Coins: ${state.inventory.coins}  ·  Day ${state.day} · ${seasonOf(state.day)}`);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 20px sans-serif';
  const blink = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('Press Space or click to continue', 480, 512);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- cursor & floats

function drawCursor(ctx, state, input) {
  if (state.screen !== 'playing') return;
  if (input.mouseY > 480 || input.mouseY < 64) return;
  const x = input.mouseX;
  const y = input.mouseY;
  ctx.save();
  ctx.globalAlpha = 0.9;
  drawToolIcon(ctx, state.tool, x, y);
  ctx.restore();
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floats) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, state) {
  if (!state.message || state.message.life <= 0) return;
  ctx.globalAlpha = Math.min(1, state.message.life);
  ctx.fillStyle = 'rgba(16, 28, 56, 0.8)';
  const w = ctx.measureText(state.message.text).width + 32;
  roundRect(ctx, CANVAS_W / 2 - w / 2, 74, w, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message.text, CANVAS_W / 2, 90);
  ctx.globalAlpha = 1;
}

export function render(ctx, state, input) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawSky(ctx, state);
  drawBeds(ctx, state);
  drawGardener(ctx, state);
  drawHud(ctx, state);
  drawPanels(ctx, state);
  drawFloats(ctx, state);
  drawMessage(ctx, state);
  drawCursor(ctx, state, input);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'summary') drawSummary(ctx, state);
  drawSnow(ctx, state);
}
