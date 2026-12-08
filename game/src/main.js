// Kickoff Cup — boot and the game loop. One job: run the match and draw it.
// URL presets (?shot=start|play|goal|end) set up real game states for screenshots.

import { VIEW_W, VIEW_H } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Match, PHASE } from './match.js';
import { drawPitch, drawGoals } from './pitch.js';
import {
  drawPlayer,
  drawScoreboard,
  drawMinimap,
  drawGoalBanner,
  drawCenterMessage,
  drawControlsHint,
  drawMenu,
  drawFullTime,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sound = new SoundBank();
const input = new Input(canvas);
const match = new Match(sound);

// Screenshot presets come from the URL; the menu is the default.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) match.applyShotPreset(shot);

// First click/keypress unlocks audio (browsers require a gesture).
window.addEventListener('pointerdown', () => sound.ensure(), { once: true });
window.addEventListener('keydown', () => sound.ensure(), { once: true });

let last = performance.now();
let time = 0;

// Exposed for headless playtests: state, score and a way to force full-time.
window.__game = {
  match,
  phase: () => match.phase,
  score: () => [match.scoreHome, match.scoreAway],
  clock: () => match.clockMinutes,
  fastForward: (seconds) => {
    match.time += seconds;
  },
};

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (input.wasPressed('m', 'M')) sound.toggleMute();
  if (input.wasPressed('r', 'R') && match.phase === PHASE.PLAY) match.startQuick();
  if (input.wasPressed('Escape') && match.phase === PHASE.PLAY) match.phase = PHASE.MENU;

  match.update(dt, input);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawPitch(ctx, time, match.excitement);

  if (match.phase === PHASE.MENU) {
    drawMenu(ctx, match.menuState, input.mouse);
    return;
  }

  drawGoals(ctx);
  // Players, sorted so lower ones draw on top.
  const all = [...match.homeSquad, ...match.awaySquad].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, p === match.controlled, time);
  match.ball.draw(ctx);
  drawScoreboard(ctx, match);
  drawMinimap(ctx, match);

  if (match.phase === PHASE.PLAY) {
    drawControlsHint(ctx);
    // Direction arrow: where the goal you attack is.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATTACK →', VIEW_W - 90, 100);
  } else if (match.phase === PHASE.GOAL) {
    const scorer = match.goalScorer === 'home' ? match.home : match.away;
    drawGoalBanner(
      ctx,
      'GOAL!',
      `${scorer.name} score — ${match.scoreHome} – ${match.scoreAway}`,
      Math.min(1, Math.max(0, 1 - match.goalTimer / 2.6)),
    );
  } else if (match.phase === PHASE.FULLTIME) {
    drawFullTime(ctx, match);
  }
}

requestAnimationFrame(frame);
