// Kickoff Cup — the match: state machine, clock, goals, kickoffs and the cup.
// One job: turn player input and AI decisions into a match that can end.

import { PITCH, BALL, TEAMS, CUP_OPPONENTS, DIFFICULTIES, MATCH_SECONDS, CLOCK_MINUTES, clamp, dist } from './config.js';
import { Ball } from './ball.js';
import { makeSquad, placeSquad, PlayerBrain, nearest, movePlayer, bestPassTarget } from './players.js';

export const PHASE = {
  MENU: 'menu',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.ball = new Ball();
    this.brain = new PlayerBrain(20261208);
    this.phase = PHASE.MENU;
    this.difficulty = 'pro';
    this.cup = false;
    this.cupStage = 0; // 0 quarter-final, 1 semi-final, 2 final
    this.menuState = { buttons: [], diffButtons: [] };
    this.time = 0; // seconds of match time elapsed
    this.goalTimer = 0;
    this.excitement = 0; // crowd bounce 0..1, decays after a goal
    this.goalScorer = null;
    this.aiCooldown = 0;
    this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
  }

  get diff() {
    return DIFFICULTIES[this.difficulty];
  }

  get roundLabel() {
    if (!this.cup) return 'Quick Match · ' + this.diff.label;
    const stages = ['Cup · Quarter-final', 'Cup · Semi-final', 'Cup · Final'];
    return stages[this.cupStage] + ' · ' + this.diff.label;
  }

  get clockMinutes() {
    return Math.min(CLOCK_MINUTES, Math.floor((this.time / MATCH_SECONDS) * CLOCK_MINUTES) + 1);
  }

  get home() {
    return this.homeTeam;
  }

  get away() {
    return this.awayTeam;
  }

  resetMatch(homeTeam, awayTeam, cup, stage) {
    this.homeTeam = homeTeam;
    this.awayTeam = awayTeam;
    this.cup = cup;
    this.cupStage = stage;
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.shotsHome = 0;
    this.shotsAway = 0;
    this.passesHome = 0;
    this.passesAway = 0;
    this.time = 0;
    this.goalTimer = 0;
    this.excitement = 0;
    this.homeSquad = makeSquad(homeTeam, PITCH.x + PITCH.w);
    this.awaySquad = makeSquad(awayTeam, PITCH.x);
    this.controlled = null;
    this.kickoff('home');
  }

  kickoff(team) {
    const homeAttacksRight = true;
    placeSquad(this.homeSquad, homeAttacksRight, team);
    placeSquad(this.awaySquad, !homeAttacksRight, team);
    this.ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    this.ball.lastTouch = team;
    const taker = (team === 'home' ? this.homeSquad : this.awaySquad).find((p) => p.role === 'attacker');
    taker.hasBall = true;
    this.possession = team;
    this.pickControlled();
  }

  pickControlled() {
    // Control switches to the home player nearest the ball (not the keeper).
    const outfield = this.homeSquad.filter((p) => p.role !== 'keeper');
    this.controlled = nearest(outfield, this.ball.x, this.ball.y);
  }

  startQuick() {
    this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
    this.phase = PHASE.PLAY;
    this.sound.whistle(1);
  }

  startCup() {
    this.resetMatch(TEAMS.home, CUP_OPPONENTS[0], true, 0);
    this.phase = PHASE.PLAY;
    this.sound.whistle(1);
  }

  nextCupRound() {
    if (this.cupStage >= 2) {
      this.phase = PHASE.MENU;
      return;
    }
    this.resetMatch(TEAMS.home, CUP_OPPONENTS[this.cupStage + 1], true, this.cupStage + 1);
    this.phase = PHASE.PLAY;
    this.sound.whistle(1);
  }

  // ---- player actions ----

  doPass(from, tx, ty) {
    if (!from.hasBall) return;
    from.hasBall = false;
    this.ball.passTo(tx, ty, from.team);
    if (from.team === 'home') this.passesHome++;
    else this.passesAway++;
    this.sound.pass();
    this.possession = from.team;
  }

  doShoot(from, tx, ty) {
    if (!from.hasBall) return;
    from.hasBall = false;
    const tired = from.stamina < 25;
    const power = clamp(1.05 - dist(from.x, from.y, tx, ty) / 1400, 0.5, 1) * (tired ? 0.8 : 1);
    this.ball.kick(tx, ty, power, true, from.team);
    if (from.team === 'home') this.shotsHome++;
    else this.shotsAway++;
    this.sound.kick(power);
  }

  // ---- per-frame update ----

  update(dt, input) {
    if (this.phase === PHASE.MENU) {
      this.handleMenu(input);
      return;
    }
    if (this.phase === PHASE.FULLTIME) {
      if (input.wasPressed('Enter', ' ')) {
        if (this.cup && this.scoreHome > this.scoreAway && this.cupStage < 2) this.nextCupRound();
        else if (this.cup) this.phase = PHASE.MENU;
        else this.startQuick();
      }
      if (input.wasPressed('Escape')) this.phase = PHASE.MENU;
      return;
    }
    if (this.phase === PHASE.GOAL) {
      this.goalTimer -= dt;
      this.excitement = clamp(this.goalTimer / 2.2, 0, 1);
      this.ball.update(dt, null);
      if (this.goalTimer <= 0) {
        this.excitement = 0;
        if (this.time >= MATCH_SECONDS) this.endMatch();
        else {
          this.kickoff(this.goalScorer === 'home' ? 'away' : 'home');
          this.phase = PHASE.PLAY;
        }
      }
      return;
    }

    // PHASE.PLAY
    this.time += dt;
    this.excitement = Math.max(0, this.excitement - dt * 0.25);
    if (this.time >= MATCH_SECONDS) {
      this.endMatch();
      return;
    }

    this.updateHuman(dt, input);
    this.updateAI(dt);
    this.updateBallCarrier(dt);
    this.ball.update(dt, () => this.sound.bounce());
    this.checkGoal();
    this.checkTrap();
  }

  endMatch() {
    this.phase = PHASE.FULLTIME;
    this.sound.whistle(3);
  }

  handleMenu(input) {
    if (input.wasPressed('1')) this.startQuick();
    if (input.wasPressed('2')) this.startCup();
    if (input.mouse.clicked) {
      for (const b of this.menuState.buttons) {
        if (b.hovered) {
          this.sound.click();
          if (b.action === 'quick') this.startQuick();
          if (b.action === 'cup') this.startCup();
        }
      }
      for (const b of this.menuState.diffButtons) {
        if (b.hovered) {
          this.difficulty = b.action.slice(5);
          this.sound.click();
        }
      }
    }
  }

  updateHuman(dt, input) {
    const p = this.controlled;
    if (!p) return;
    const mv = input.moveVector();
    const sprint = input.down('Shift');
    if (mv.x !== 0 || mv.y !== 0) {
      const tx = p.x + mv.x * 60;
      const ty = p.y + mv.y * 60;
      movePlayer(p, tx, ty, sprint, dt);
    } else {
      p.vx *= 0.82;
      p.vy *= 0.82;
      p.stamina = Math.min(100, p.stamina + 11 * dt);
    }

    if (p.hasBall) {
      // Pass: keyboard aims at the best mate in the movement direction,
      // the mouse aims at the mate nearest the click.
      if (input.wasPressed(' ')) {
        let dirX = mv.x;
        let dirY = mv.y;
        if (dirX === 0 && dirY === 0) {
          dirX = p.facing;
          dirY = 0;
        }
        const target = bestPassTarget(this.homeSquad, p, dirX, dirY);
        if (target) this.doPass(p, target.x, target.y);
      }
      if (input.mouse.clicked) {
        const target = bestPassTarget(this.homeSquad, p, input.mouse.x - p.x, input.mouse.y - p.y);
        if (target) this.doPass(p, target.x, target.y);
      }
      // Shoot toward the away goal; right-click shoots at the click point.
      if (input.wasPressed('x', 'X')) {
        const goalY = PITCH.y + PITCH.h / 2 + (p.y < PITCH.y + PITCH.h / 2 ? 30 : -30);
        this.doShoot(p, PITCH.x + PITCH.w + 10, goalY);
      }
      if (input.mouse.rightClicked) {
        this.doShoot(p, input.mouse.x, input.mouse.y);
      }
    } else if (input.wasPressed(' ') || input.mouse.clicked) {
      // Press: the controlled player sprints at the ball to win it back.
      movePlayer(p, this.ball.x, this.ball.y, true, dt);
    }
  }

  updateAI(dt) {
    const diff = this.diff;
    this.aiCooldown -= dt;
    const all = [...this.homeSquad, ...this.awaySquad];
    for (const p of all) {
      if (p === this.controlled) continue;
      if (p.team === 'home' && p.hasBall) continue; // a home mate with the ball waits for the human's pass
      const mates = p.team === 'home' ? this.homeSquad : this.awaySquad;
      const foes = p.team === 'home' ? this.awaySquad : this.homeSquad;
      const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
      const oppGoalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
      const target = this.brain.targetFor(p, {
        ball: this.ball,
        mates,
        foes,
        myGoalX,
        oppGoalX,
        diff,
        controlled: this.controlled,
      });
      if (!target) continue;
      const speedScale = p.team === 'away' ? diff.aiSpeed : 1;
      const tx = target.x;
      const ty = target.y;
      // Scale the AI's step by its difficulty speed.
      const ox = p.x;
      const oy = p.y;
      movePlayer(p, tx, ty, target.sprint, dt);
      if (speedScale !== 1) {
        p.x = ox + (p.x - ox) * (0.7 + 0.3 * speedScale);
        p.y = oy + (p.y - oy) * (0.7 + 0.3 * speedScale);
      }
      // The AI ball carrier decides what to do, throttled so it is not instant.
      if (p.hasBall && this.aiCooldown <= 0) {
        const action = this.brain.decideWithBall(p, {
          ball: this.ball,
          mates,
          foes,
          oppGoalX,
          diff,
          time: this.time,
        });
        if (action) {
          if (action.type === 'pass') this.doPass(p, action.x, action.y);
          if (action.type === 'shoot') this.doShoot(p, action.x, action.y);
          this.aiCooldown = 0.35 / diff.aiReact;
        }
      }
    }
    // Home mates without the ball still make their runs (handled above via targetFor).
    // If the ball is loose, the nearest home outfielder becomes controlled.
    if (this.ball.trappable() && this.ball.speed() < 200) this.pickControlled();
  }

  updateBallCarrier(dt) {
    // The carrier dribbles: the ball stays glued just ahead of them.
    const carrier = [...this.homeSquad, ...this.awaySquad].find((p) => p.hasBall);
    if (carrier) {
      const ahead = 16;
      this.ball.x += (carrier.x + carrier.facing * ahead - this.ball.x) * Math.min(1, dt * 18);
      this.ball.y += (carrier.y - this.ball.y) * Math.min(1, dt * 18);
      // A carried ball never leaves the pitch with its carrier.
      this.ball.x = clamp(this.ball.x, PITCH.x + BALL.radius, PITCH.x + PITCH.w - BALL.radius);
      this.ball.vx = carrier.vx * 0.9;
      this.ball.vy = carrier.vy * 0.9;
    }
  }

  checkTrap() {
    if (this.ball.speed() > 520 || !this.ball.trappable()) return;
    const all = [...this.homeSquad, ...this.awaySquad];
    const carrier = all.find((p) => p.hasBall);
    if (carrier) return;
    const near = nearest(all, this.ball.x, this.ball.y);
    if (near && dist(near.x, near.y, this.ball.x, this.ball.y) < 20) {
      near.hasBall = true;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.possession = near.team;
      if (near.team === 'home') this.pickControlled();
    }
  }

  checkGoal() {
    // A ball glued to a dribbling carrier crossing the line is not a goal —
    // only a loose ball crossing it counts.
    const carried = [...this.homeSquad, ...this.awaySquad].some((p) => p.hasBall);
    if (carried) return;
    const scorer = this.ball.inGoal();
    if (!scorer) return;
    if (scorer === 'home') this.scoreHome++;
    else this.scoreAway++;
    this.goalScorer = scorer;
    this.goalTimer = 2.6;
    this.excitement = 1;
    this.phase = PHASE.GOAL;
    this.sound.goalHorn();
    this.sound.whistle(1);
    const carrier = [...this.homeSquad, ...this.awaySquad].find((p) => p.hasBall);
    if (carrier) carrier.hasBall = false;
  }

  // ---- screenshot presets: real game states, set up from the URL (?shot=) ----

  applyShotPreset(shot) {
    if (shot === 'start') {
      this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
      this.phase = PHASE.PLAY;
    } else if (shot === 'play') {
      this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
      this.phase = PHASE.PLAY;
      this.time = 67;
      this.scoreHome = 1;
      this.scoreAway = 0;
      // A live attack: the Gulls' winger has the ball near the box, Foxes pressing.
      const winger = this.homeSquad[3];
      winger.x = PITCH.x + PITCH.w - 260;
      winger.y = PITCH.y + 150;
      winger.hasBall = true;
      this.ball.x = winger.x + 16;
      this.ball.y = winger.y;
      this.ball.vx = 300;
      this.ball.vy = 60;
      this.controlled = winger;
      const fox = this.awaySquad[1];
      fox.x = winger.x - 55;
      fox.y = winger.y + 30;
      const fox2 = this.awaySquad[3];
      fox2.x = winger.x + 40;
      fox2.y = winger.y - 70;
      this.homeSquad[4].x = PITCH.x + PITCH.w - 200;
      this.homeSquad[4].y = PITCH.y + PITCH.h - 160;
    } else if (shot === 'goal') {
      this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
      this.phase = PHASE.GOAL;
      this.scoreHome = 2;
      this.scoreAway = 1;
      this.time = 78;
      this.goalScorer = 'home';
      this.goalTimer = 30; // held long so the celebration reads in a screenshot
      this.excitement = 1;
      this.ball.x = PITCH.x + PITCH.w + 12;
      this.ball.y = PITCH.y + PITCH.h / 2 - 10;
      const scorer = this.homeSquad[4];
      scorer.x = PITCH.x + PITCH.w - 170;
      scorer.y = PITCH.y + PITCH.h / 2 - 40;
    } else if (shot === 'end') {
      this.resetMatch(TEAMS.home, TEAMS.away, false, 0);
      this.phase = PHASE.FULLTIME;
      this.scoreHome = 3;
      this.scoreAway = 2;
      this.time = MATCH_SECONDS;
      this.shotsHome = 11;
      this.shotsAway = 8;
      this.passesHome = 46;
    }
  }
}
