// Kickoff Cup — shared constants: pitch size, teams, rules, difficulties.
// One job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch itself (in world units, drawn with a margin for the stands).
export const PITCH = {
  x: 90,
  y: 110,
  w: 1100,
  h: 560,
  goalW: 34, // goal mouth depth drawn outside the touchline
  goalH: 150, // goal mouth height
  centerR: 80,
  boxW: 150, // penalty box depth
  boxH: 300,
  sixW: 60, // six-yard box depth
  sixH: 180,
  spotDist: 105, // penalty spot distance from the goal line
};

// A match lasts this many real seconds; the clock shows it as 90 minutes.
export const MATCH_SECONDS = 120;
export const CLOCK_MINUTES = 90;

// Original teams — invented names, kits and colours, nothing borrowed.
export const TEAMS = {
  home: {
    id: 'home',
    name: 'Harbor Gulls',
    short: 'GUL',
    shirt: '#f5b301',
    shorts: '#123a6d',
    socks: '#f5b301',
    trim: '#123a6d',
  },
  away: {
    id: 'away',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#c2272f',
    shorts: '#ffffff',
    socks: '#c2272f',
    trim: '#ffffff',
  },
};

// Cup opponents (quarter-final, semi-final, final).
export const CUP_OPPONENTS = [
  { name: 'Northfield Owls', short: 'OWL', shirt: '#2e7d5b', shorts: '#10231a', socks: '#2e7d5b', trim: '#ffffff' },
  { name: 'Dune Rovers', short: 'DUN', shirt: '#7b4fd0', shorts: '#241640', socks: '#7b4fd0', trim: '#ffd94d' },
  { name: 'Ironclad FC', short: 'IRN', shirt: '#3a3f4a', shorts: '#c8ccd4', socks: '#3a3f4a', trim: '#e8501a' },
];

export const DIFFICULTIES = {
  amateur: { label: 'Amateur', aiSpeed: 0.86, aiReact: 0.55, aiShoot: 0.35, aiPass: 0.75 },
  pro: { label: 'Pro', aiSpeed: 1.0, aiReact: 0.8, aiShoot: 0.55, aiPass: 0.85 },
  legend: { label: 'Legend', aiSpeed: 1.12, aiReact: 1.0, aiShoot: 0.75, aiPass: 0.95 },
};

// Player base speed (world units per second) and stamina rules.
export const PLAYER = {
  baseSpeed: 235,
  sprintMult: 1.45,
  accel: 1500,
  radius: 13,
  staminaMax: 100,
  sprintDrain: 26, // per second while sprinting
  regen: 11, // per second while not sprinting
  tiredBelow: 25, // below this, speed and shot power drop
};

export const BALL = {
  radius: 7,
  friction: 0.985, // per frame at 60fps, scaled by dt
  maxShotSpeed: 980,
  maxPassSpeed: 620,
  gravity: 1400, // pulls the ball's height back down
};

// Seeded random so screenshots and replays are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
