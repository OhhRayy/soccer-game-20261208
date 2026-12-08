// Kickoff Cup — the players: movement, stamina, roles and the AI brain.
// One job: decide where each of the 10 outfield players + 2 keepers goes,
// and what the one with the ball does with it.

import { PITCH, PLAYER, clamp, dist, mulberry32 } from './config.js';

// 5-a-side formations: keeper + 2 defenders + 2 attackers, per team.
const FORMATION = [
  { role: 'keeper', x: 0.03, y: 0.5 },
  { role: 'defender', x: 0.22, y: 0.24 },
  { role: 'defender', x: 0.22, y: 0.76 },
  { role: 'attacker', x: 0.45, y: 0.3 },
  { role: 'attacker', x: 0.45, y: 0.7 },
];

export function makeSquad(team, opponentGoalX) {
  return FORMATION.map((slot, i) => ({
    id: `${team.id}-${i}`,
    team: team.id,
    role: slot.role,
    homeX: slot.x,
    homeY: slot.y,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    hasBall: false,
    facing: opponentGoalX > 0 ? 1 : -1,
    number: i + 1,
    kit: team,
  }));
}

export function placeSquad(squad, attackingRight, kickoffTeam) {
  const px = PITCH.x;
  const py = PITCH.y;
  for (const p of squad) {
    const fx = attackingRight ? p.homeX : 1 - p.homeX;
    p.x = px + PITCH.w * fx;
    p.y = py + PITCH.h * p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.stamina = Math.max(p.stamina, 55);
  }
  // The kickoff taker stands on the ball at the centre spot.
  const taker = squad.find((p) => p.role === 'attacker');
  taker.x = px + PITCH.w / 2 + (kickoffTeam === squad[0].team ? -26 : 26);
  taker.y = py + PITCH.h / 2;
}

export class PlayerBrain {
  constructor(seed) {
    this.rng = mulberry32(seed);
  }

  // Where this player wants to be right now. Returns {x, y, sprint}.
  targetFor(p, ctx) {
    const { ball, mates, foes, myGoalX, oppGoalX, diff, controlled } = ctx;
    const attacking = ball.lastTouch === p.team;
    const dir = oppGoalX > myGoalX ? 1 : -1;

    if (p.role === 'keeper') {
      const gx = myGoalX + (dir > 0 ? 26 : -26);
      const gy = PITCH.y + PITCH.h / 2 + clamp(ball.y - (PITCH.y + PITCH.h / 2), -70, 70) * 0.55;
      // Dive out when the ball is close and loose in the box.
      const ballNear = dist(ball.x, ball.y, myGoalX, PITCH.y + PITCH.h / 2) < 190;
      if (ballNear && ball.speed() < 500) return { x: ball.x, y: ball.y, sprint: true };
      return { x: gx, y: gy, sprint: false };
    }

    if (controlled === p) return null; // the human drives this one

    if (p.hasBall) {
      // Dribble toward goal, veering away from the nearest foe.
      const foe = nearest(foes, p.x, p.y);
      let tx = oppGoalX - dir * 60;
      let ty = PITCH.y + PITCH.h / 2;
      if (foe && dist(foe.x, foe.y, p.x, p.y) < 70) {
        ty = p.y + (p.y < PITCH.y + PITCH.h / 2 ? 60 : -60);
      }
      return { x: tx, y: ty, sprint: dist(ball.x, ball.y, oppGoalX, ty) > 240 };
    }

    if (attacking) {
      // Support run: push up, spread out, stay onside of the ball.
      const spread = p.role === 'attacker' ? 0.28 : 0.12;
      const tx = clamp(ball.x + dir * 150, PITCH.x + 40, PITCH.x + PITCH.w - 40);
      const lane = p.homeY < 0.5 ? 0.22 : 0.78;
      const ty = PITCH.y + PITCH.h * (lane + (this.rng() - 0.5) * 0.06);
      return { x: tx, y: ty, sprint: false, spread };
    }

    // Defending: nearest outfielder presses the carrier, the rest go goalside.
    const carrier = mates.find((m) => m.hasBall) || foes.find((f) => f.hasBall);
    const presser = nearest(mates.filter((m) => m.role !== 'keeper' && m !== controlled), ball.x, ball.y);
    if (presser === p) {
      return { x: ball.x, y: ball.y, sprint: true };
    }
    const gx = myGoalX + dir * (PITCH.w * 0.22);
    const gy = PITCH.y + PITCH.h * clamp((ball.y - PITCH.y) / PITCH.h, 0.15, 0.85);
    return { x: (gx + ball.x) / 2, y: gy, sprint: false };
  }

  // The AI with the ball: pass, shoot or keep dribbling. Returns an action or null.
  decideWithBall(p, ctx) {
    const { ball, mates, oppGoalX, diff, time } = ctx;
    const dir = oppGoalX > PITCH.x + PITCH.w / 2 ? 1 : -1;
    const goalY = PITCH.y + PITCH.h / 2;
    const dGoal = dist(ball.x, ball.y, oppGoalX, goalY);
    const react = diff.aiReact;

    // Shoot when in range and the lane looks open.
    if (dGoal < 300 && this.rng() < diff.aiShoot * react * 0.12) {
      const aimY = goalY + (this.rng() - 0.5) * 110;
      return { type: 'shoot', x: oppGoalX + dir * 10, y: aimY, power: clamp(1.15 - dGoal / 900, 0.55, 1) };
    }
    // Pass when pressed or a mate is clearly better placed.
    const foe = nearest(ctx.foes, p.x, p.y);
    const pressed = foe && dist(foe.x, foe.y, p.x, p.y) < 55;
    const openMate = mates
      .filter((m) => m !== p && m.role !== 'keeper')
      .map((m) => ({ m, score: (m.x - p.x) * dir * 0.4 - dist(m.x, m.y, oppGoalX, goalY) * 0.3 + this.rng() * 40 }))
      .sort((a, b) => b.score - a.score)[0];
    if ((pressed || this.rng() < 0.02) && openMate && this.rng() < diff.aiPass) {
      return { type: 'pass', x: openMate.m.x, y: openMate.m.y, mate: openMate.m };
    }
    if (time > 0 && this.rng() < 0.004 * react) {
      // Occasionally recycle the ball backwards instead of forcing it.
      const back = mates.filter((m) => m !== p && (m.x - p.x) * dir < 0)[0];
      if (back) return { type: 'pass', x: back.x, y: back.y, mate: back };
    }
    return null;
  }
}

export function nearest(list, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of list) {
    const d = dist(p.x, p.y, x, y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

// Move a player toward (tx, ty) with acceleration and stamina cost.
export function movePlayer(p, tx, ty, sprint, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const tired = p.stamina < PLAYER.tiredBelow;
  let speed = PLAYER.baseSpeed * (tired ? 0.78 : 1);
  p.sprinting = false;
  if (sprint && p.stamina > 1) {
    speed *= PLAYER.sprintMult;
    p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    p.sprinting = true;
  } else {
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.regen * dt);
  }
  const wantX = (dx / d) * speed;
  const wantY = (dy / d) * speed;
  p.vx += clamp(wantX - p.vx, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.vy += clamp(wantY - p.vy, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.x = clamp(p.x + p.vx * dt, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  if (Math.abs(p.vx) > 12) p.facing = p.vx > 0 ? 1 : -1;
}

// The best pass target in a direction: the mate most aligned with it.
export function bestPassTarget(mates, from, dirX, dirY) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === from || m.role === 'keeper') continue;
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const align = (dx * dirX + dy * dirY) / d;
    const score = align * 2 - d / 400;
    if (align > 0.15 && score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
