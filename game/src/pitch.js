// Kickoff Cup — drawing the stadium: striped pitch, marked areas, goals, stands.
// One job: paint everything that never moves, plus the crowd that reacts.

import { PITCH, VIEW_W, VIEW_H, mulberry32 } from './config.js';

// The crowd is a fixed set of seats; each fan has a colour and a jump phase.
function buildCrowd(seed) {
  const rng = mulberry32(seed);
  const fans = [];
  const palette = ['#f2c14e', '#e05a4e', '#4e8fe0', '#f2f2f2', '#7bc96f', '#e08fd0', '#e08a3c'];
  // Top and bottom stands, plus left and right ends.
  for (let x = 60; x < VIEW_W - 60; x += 17) {
    for (const y of [18, 36, 54]) fans.push({ x: x + rng() * 6, y, c: palette[Math.floor(rng() * palette.length)], ph: rng() * Math.PI * 2 });
    for (const y of [VIEW_H - 54, VIEW_H - 36, VIEW_H - 18]) fans.push({ x: x + rng() * 6, y, c: palette[Math.floor(rng() * palette.length)], ph: rng() * Math.PI * 2 });
  }
  for (let y = 130; y < VIEW_H - 110; y += 17) {
    for (const x of [18, 40, 62]) fans.push({ x, y: y + rng() * 6, c: palette[Math.floor(rng() * palette.length)], ph: rng() * Math.PI * 2 });
    for (const x of [VIEW_W - 62, VIEW_W - 40, VIEW_W - 18]) fans.push({ x, y: y + rng() * 6, c: palette[Math.floor(rng() * palette.length)], ph: rng() * Math.PI * 2 });
  }
  return fans;
}

const FANS = buildCrowd(20261208);

export function drawPitch(ctx, time, excitement) {
  // Stands background.
  ctx.fillStyle = '#1d3a2a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#274d38';
  ctx.fillRect(0, 0, VIEW_W, 88);
  ctx.fillRect(0, VIEW_H - 88, VIEW_W, 88);
  ctx.fillRect(0, 88, 78, VIEW_H - 176);
  ctx.fillRect(VIEW_W - 78, 88, 78, VIEW_H - 176);

  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e57' : '#37904e';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  // Crowd: fans bounce when excitement is high (right after a goal).
  for (const f of FANS) {
    const jump = excitement > 0 ? Math.abs(Math.sin(time * 9 + f.ph)) * 14 * excitement : 0;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y - jump, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Touchlines and markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, PITCH.centerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const s = side === 0 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(
      side === 0 ? gx : gx - PITCH.boxW,
      cy - PITCH.boxH / 2,
      PITCH.boxW,
      PITCH.boxH,
    );
    ctx.strokeRect(
      side === 0 ? gx : gx - PITCH.sixW,
      cy - PITCH.sixH / 2,
      PITCH.sixW,
      PITCH.sixH,
    );
    // Penalty spot and arc.
    ctx.beginPath();
    ctx.arc(gx + s * PITCH.spotDist, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const a0 = side === 0 ? -0.93 : Math.PI - 0.93;
    const a1 = side === 0 ? 0.93 : Math.PI + 0.93;
    ctx.arc(gx + s * PITCH.spotDist, cy, 92, a0, a1);
    ctx.stroke();
    // Corner arcs.
    for (const cornerY of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(gx, cornerY, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const s = side === 0 ? -1 : 1;
    // Net: white mesh box behind the goal line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx + (s < 0 ? -PITCH.goalW : 0), cy - PITCH.goalH / 2, PITCH.goalW, PITCH.goalH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + s * (PITCH.goalW / 5) * i, cy - PITCH.goalH / 2);
      ctx.lineTo(gx + s * (PITCH.goalW / 5) * i, cy + PITCH.goalH / 2);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, cy - PITCH.goalH / 2);
    ctx.lineTo(gx + s * PITCH.goalW, cy - PITCH.goalH / 2);
    ctx.lineTo(gx + s * PITCH.goalW, cy + PITCH.goalH / 2);
    ctx.lineTo(gx, cy + PITCH.goalH / 2);
    ctx.stroke();
  }
}
