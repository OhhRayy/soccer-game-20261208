// Kickoff Cup — everything drawn on top of the pitch: players, HUD, menus,
// the goal banner and the full-time screen. One job: make the state readable.

import { PITCH, VIEW_W, VIEW_H, PLAYER, clamp } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPlayer(ctx, p, isControlled, time) {
  const bob = Math.hypot(p.vx, p.vy) > 40 ? Math.sin(time * 14 + p.number * 2) * 1.6 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 10, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Selection ring for the player you control.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 17, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina bar under the controlled player.
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + 20, w, 5);
    ctx.fillStyle = p.stamina < 25 ? '#ff5a4e' : p.stamina < 55 ? '#ffc93c' : '#5ee06e';
    ctx.fillRect(p.x - w / 2, p.y + 20, w * (p.stamina / 100), 5);
  }
  // Kit: shirt circle, shorts, head, number.
  ctx.fillStyle = p.kit.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 7 + bob * 0.3, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.kit.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.3, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.kit.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 9 + bob * 0.4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.kit.trim === '#ffffff' ? '#222222' : '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5 + bob * 0.3);
  // Sprint puff.
  if (p.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - p.facing * 14, p.y + 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScoreboard(ctx, match) {
  const w = 430;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(8,20,14,0.88)';
  roundRect(ctx, x, 8, w, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = match.home.shirt;
  ctx.textAlign = 'right';
  ctx.fillText(match.home.short, x + 118, 32);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.scoreHome}  -  ${match.scoreAway}`, x + w / 2, 32);
  ctx.fillStyle = match.away.shirt;
  ctx.textAlign = 'left';
  ctx.fillText(match.away.short, x + w - 118, 32);
  // Clock.
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${match.clockMinutes}'`, x + w - 14, 32);
  // Mode + round label under the board.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(match.roundLabel, x + w / 2, 72);
}

export function drawMinimap(ctx, match) {
  const mw = 150;
  const mh = 76;
  const x = VIEW_W - mw - 14;
  const y = VIEW_H - mh - 14;
  ctx.fillStyle = 'rgba(8,20,14,0.8)';
  roundRect(ctx, x, y, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + 8, y + 8, mw - 16, mh - 16);
  const sx = (mw - 16) / PITCH.w;
  const sy = (mh - 16) / PITCH.h;
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 8 + (wx - PITCH.x) * sx, y + 8 + (wy - PITCH.y) * sy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const p of match.homeSquad) dot(p.x, p.y, match.home.shirt, 3);
  for (const p of match.awaySquad) dot(p.x, p.y, match.away.shirt, 3);
  dot(match.ball.x, match.ball.y, '#ffffff', 4);
}

export function drawGoalBanner(ctx, text, sub, progress) {
  // Big flashing GOAL! banner with a confetti burst.
  const scale = 1 + 0.12 * Math.sin(progress * Math.PI);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(8,20,14,0.82)';
  roundRect(ctx, -260, -52, 520, 104, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -6);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(sub, 0, 34);
  ctx.restore();
  // Confetti.
  const colors = ['#ffd94d', '#e05a4e', '#4e8fe0', '#7bc96f', '#f2f2f2'];
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + progress * 2;
    const r = 60 + progress * 320 + (i % 7) * 14;
    const cx = VIEW_W / 2 + Math.cos(a) * r;
    const cy = 300 + Math.sin(a) * r * 0.55 + progress * 60;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(cx, cy, 6, 4);
  }
}

export function drawCenterMessage(ctx, title, sub) {
  ctx.fillStyle = 'rgba(8,20,14,0.75)';
  roundRect(ctx, VIEW_W / 2 - 300, 250, 600, 130, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW_W / 2, 295);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '19px sans-serif';
  ctx.fillText(sub, VIEW_W / 2, 340);
}

export function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(8,20,14,0.7)';
  roundRect(ctx, 12, VIEW_H - 96, 420, 84, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lines = [
    'Move: WASD / Arrows    Sprint: Shift (drains stamina)',
    'Pass: Space or Click    Shoot: X or Right-click',
    'Switch player: automatic — nearest to the ball',
    'M: mute    R: restart match    Esc: menu',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 26, VIEW_H - 74 + i * 18));
}

function menuButton(ctx, x, y, w, h, label, sub, hovered) {
  ctx.fillStyle = hovered ? '#ffd94d' : 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#0a2417';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 - 12);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#33473c';
  ctx.fillText(sub, x + w / 2, y + h / 2 + 16);
  return { x, y, w, h };
}

export function drawMenu(ctx, state, mouse) {
  ctx.fillStyle = 'rgba(6,26,16,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KICKOFF CUP', VIEW_W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Five-a-side football. You are the Harbor Gulls.', VIEW_W / 2, 185);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Pass, press, shoot — win the cup in three rounds, or play one quick match.', VIEW_W / 2, 214);

  const hovered = (b) => mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  const b1 = menuButton(ctx, VIEW_W / 2 - 260, 270, 520, 74, 'QUICK MATCH  (press 1)', 'One match, 90 minutes on the clock', false);
  const b2 = menuButton(ctx, VIEW_W / 2 - 260, 360, 520, 74, 'CUP  (press 2)', 'Quarter-final, semi-final, final — lose and you are out', false);
  state.buttons = [
    { ...b1, action: 'quick', hovered: hovered(b1) },
    { ...b2, action: 'cup', hovered: hovered(b2) },
  ];
  // Difficulty row.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('DIFFICULTY', VIEW_W / 2, 480);
  const diffs = ['amateur', 'pro', 'legend'];
  state.diffButtons = diffs.map((d, i) => {
    const bx = VIEW_W / 2 - 210 + i * 150;
    const sel = state.difficulty === d;
    ctx.fillStyle = sel ? '#ffd94d' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, bx, 500, 130, 44, 10);
    ctx.fill();
    ctx.fillStyle = sel ? '#0a2417' : '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(d[0].toUpperCase() + d.slice(1), bx + 65, 523);
    return { x: bx, y: 500, w: 130, h: 44, action: 'diff:' + d, hovered: mouse.x >= bx && mouse.x <= bx + 130 && mouse.y >= 500 && mouse.y <= 544 };
  });
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD move · Space pass · X shoot · Shift sprint · Click to pass toward the mouse', VIEW_W / 2, 590);
  ctx.fillText('Every match can end — full-time brings the result screen.', VIEW_W / 2, 616);
}

function drawTrophy(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  // Cup bowl.
  ctx.beginPath();
  ctx.moveTo(-34, -42);
  ctx.lineTo(34, -42);
  ctx.quadraticCurveTo(30, 2, 0, 6);
  ctx.quadraticCurveTo(-30, 2, -34, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Handles.
  ctx.beginPath();
  ctx.arc(-36, -26, 12, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(36, -26, 12, Math.PI * 1.5, Math.PI * 0.5);
  ctx.stroke();
  // Stem and base.
  ctx.fillRect(-5, 6, 10, 18);
  ctx.fillRect(-22, 24, 44, 8);
  ctx.restore();
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,26,16,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = match.scoreHome > match.scoreAway;
  const drawn = match.scoreHome === match.scoreAway;
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', VIEW_W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(`${match.home.short}  ${match.scoreHome} – ${match.scoreAway}  ${match.away.short}`, VIEW_W / 2, 220);
  ctx.font = '24px sans-serif';
  const result = match.cup
    ? won
      ? match.cupStage === 2
        ? 'CHAMPIONS! You lifted the Kickoff Cup.'
        : 'You advance to the next round of the cup.'
      : 'Knocked out of the cup.'
    : won
      ? 'The Gulls win it. Three points in the bag.'
      : drawn
        ? 'Honours even. A draw under the lights.'
        : 'The Foxes take it. Run it back.';
  ctx.fillText(result, VIEW_W / 2, 280);
  if (match.cup && won && match.cupStage === 2) {
    // Trophy, drawn with canvas paths.
    drawTrophy(ctx, VIEW_W / 2, 380);
  } else {
    ctx.font = '20px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`Shots: ${match.shotsHome} – ${match.shotsAway}    Passes completed: ${match.passesHome}`, VIEW_W / 2, 370);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(match.cup && won && match.cupStage < 2 ? 'Press Enter for the next round' : 'Press Enter to play again · Esc for the menu', VIEW_W / 2, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '16px sans-serif';
  ctx.fillText('Match stats are kept per match: goals, shots and passes.', VIEW_W / 2, 510);
}
