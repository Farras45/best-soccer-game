// config.js — pitch size, teams, timings and tuning constants for the Street Cup Final.
export const CONFIG = {
  width: 1280,
  height: 720,
  pitch: { x: 96, y: 96, w: 1088, h: 528 },
  goalDepth: 34,
  goalHalf: 52,
  matchSeconds: 180,
  ballRadius: 9,
  playerRadius: 15,
  walkSpeed: 235,
  sprintSpeed: 330,
  sprintDrain: 34,
  staminaRegen: 16,
  tiredSpeedFactor: 0.62,
  ballFriction: 0.985,
  ballStopSpeed: 6,
  passSpeed: 620,
  shotMinSpeed: 520,
  shotMaxSpeed: 980,
  tackleRange: 34,
  tackleCooldown: 0.9,
  goalCelebrateSeconds: 3.2,
  crowdRows: 5,
};

export const TEAMS = {
  foxes: {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#ff7a1a',
    kitDark: '#c24e00',
    trim: '#ffd166',
    attackX: 1,
    gkKit: '#f4c20d',
  },
  herons: {
    key: 'herons',
    name: 'Tide Herons',
    short: 'HER',
    kit: '#0fb5a8',
    kitDark: '#067a72',
    trim: '#b8fff4',
    attackX: -1,
    gkKit: '#e8e8e8',
  },
};

// Formation spots as fractions of the pitch (x from own goal, y from top).
export const FORMATION = {
  GK: { x: 0.04, y: 0.5 },
  DF_L: { x: 0.28, y: 0.24 },
  DF_R: { x: 0.28, y: 0.76 },
  MF: { x: 0.52, y: 0.5 },
  FW: { x: 0.74, y: 0.5 },
};

export const OBJECTIVES = [
  { id: 'first', label: 'Score first', done: (s) => s.score.foxes > 0 || s.score.herons > 0 },
  { id: 'clean', label: 'Keep a clean sheet', done: (s) => s.phase === 'fulltime' && s.score.herons === 0 },
  { id: 'shots', label: '3 shots on target', done: (s) => s.stats.shotsOnTarget.foxes >= 3 },
  { id: 'passes', label: '5 completed passes', done: (s) => s.stats.passes.foxes >= 5 },
];
