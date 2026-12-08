// Kickoff Cup — the ball: position, height (shots rise), spin trail, bounces.
// One job: move the ball and answer "who touched it last".

import { BALL, PITCH, clamp } from './config.js';

export class Ball {
  constructor() {
    this.trail = [];
    this.lastTouch = null;
    this.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.z = 0; // height above the pitch; shots lift it
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.spin = 0;
    this.trail.length = 0;
  }

  kick(tx, ty, power, lift, team) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = BALL.maxShotSpeed * power;
    this.vx = (dx / d) * speed;
    this.vy = (dy / d) * speed;
    this.vz = lift ? 320 + 260 * power : 60;
    this.lastTouch = team;
  }

  passTo(tx, ty, team) {
    const d = Math.hypot(tx - this.x, ty - this.y) || 1;
    const speed = Math.min(BALL.maxPassSpeed, 240 + d * 0.9);
    this.vx = ((tx - this.x) / d) * speed;
    this.vy = ((ty - this.y) / d) * speed;
    this.vz = 40;
    this.lastTouch = team;
  }

  update(dt, onBounce) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.z > 0) this.vz -= BALL.gravity * dt;
    if (this.z <= 0) {
      if (this.vz < -140 && onBounce) onBounce();
      this.z = 0;
      this.vz = 0;
    }
    // Ground friction; a ball in the air keeps more of its speed.
    const f = this.z > 4 ? Math.pow(0.995, dt * 60) : Math.pow(BALL.friction, dt * 60);
    this.vx *= f;
    this.vy *= f;
    if (Math.abs(this.vx) < 4) this.vx = 0;
    if (Math.abs(this.vy) < 4) this.vy = 0;
    this.spin += Math.hypot(this.vx, this.vy) * dt * 0.02;

    // Keep the ball inside the pitch, except through a goal mouth.
    const inGoalMouth =
      Math.abs(this.y - (PITCH.y + PITCH.h / 2)) < PITCH.goalH / 2 && this.z < 26;
    if (this.x < PITCH.x + BALL.radius && !inGoalMouth) {
      this.x = PITCH.x + BALL.radius;
      this.vx = Math.abs(this.vx) * 0.45;
    }
    if (this.x > PITCH.x + PITCH.w - BALL.radius && !inGoalMouth) {
      this.x = PITCH.x + PITCH.w - BALL.radius;
      this.vx = -Math.abs(this.vx) * 0.45;
    }
    if (this.y < PITCH.y + BALL.radius) {
      this.y = PITCH.y + BALL.radius;
      this.vy = Math.abs(this.vy) * 0.45;
    }
    if (this.y > PITCH.y + PITCH.h - BALL.radius) {
      this.y = PITCH.y + PITCH.h - BALL.radius;
      this.vy = -Math.abs(this.vy) * 0.45;
    }

    this.trail.push({ x: this.x, y: this.y - this.z, z: this.z });
    if (this.trail.length > 14) this.trail.shift();
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // A player can trap the ball only when it is low and slow enough.
  trappable() {
    return this.z < 14 && this.speed() < 420;
  }

  inGoal() {
    const cy = PITCH.y + PITCH.h / 2;
    if (Math.abs(this.y - cy) > PITCH.goalH / 2 || this.z > 26) return null;
    if (this.x < PITCH.x - 6) return 'away'; // ball crossed the home line: away scores
    if (this.x > PITCH.x + PITCH.w + 6) return 'home';
    return null;
  }

  draw(ctx) {
    // Motion trail so the ball still reads at speed.
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const a = (i / this.trail.length) * 0.28;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL.radius * (0.4 + 0.6 * (i / this.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Shadow shrinks and fades as the ball rises.
    const sh = clamp(1 - this.z / 120, 0.25, 1);
    ctx.globalAlpha = 0.3 * sh;
    ctx.fillStyle = '#062b16';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, BALL.radius * sh, BALL.radius * 0.5 * sh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // The ball itself, lifted by its height, with a pentagon patch that spins.
    const bx = this.x;
    const by = this.y - this.z;
    ctx.fillStyle = '#f8f8f2';
    ctx.beginPath();
    ctx.arc(bx, by, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath();
    ctx.arc(bx + Math.cos(this.spin) * 3, by + Math.sin(this.spin) * 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - Math.cos(this.spin) * 3.4, by - Math.sin(this.spin) * 3.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
