// NEON SALVAGE — config.js
// One job: every tunable number, the palette, and the wave table.
// Nothing here reads the clock or rolls dice; the waves are data.

export const VIEW = { width: 960, height: 640 };

export const PALETTE = {
  bgDeep: '#05050f',
  bgMid: '#0b0b26',
  nebulaPurple: '#7b2ff7',
  nebulaPink: '#ff2e88',
  nebulaBlue: '#1b3dff',
  gridLine: '#14143a',
  orbCyan: '#22e6ff',
  orbGold: '#ffd23f',
  mineRed: '#ff2d55',
  mineDark: '#8f0f2e',
  droneBody: '#eafcff',
  droneTrim: '#22e6ff',
  hudWhite: '#f2f6ff',
  hudDim: '#8b93b8',
  danger: '#ff2d55',
  ok: '#37ffa4',
};

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 340,
  drag: 0.86,
  dashSpeed: 780,
  dashTime: 0.18,
  dashCooldown: 2.5,
  dashInvuln: 0.45,
  hitInvuln: 1.6,
};

export const ORB = {
  radius: 11,
  goldRadius: 13,
  baseValue: 10,
  goldValue: 25,
  goldChance: 0.16,
  fallMin: 55,
  fallMax: 95,
  swayAmp: 34,
  swayFreq: 1.6,
};

export const MINE = {
  radius: 17,
  spikes: 8,
  fallMin: 70,
  fallMax: 130,
  swayAmp: 46,
  swayFreq: 1.1,
  nearMissBand: 30,
  nearMissValue: 25,
};

export const SCORING = {
  comboMax: 5,
  comboWindow: 4.0,
  waveClearBase: 100,
  startLives: 3,
};

// Wave table: one row per wave. speed and density rise every wave; new
// patterns unlock as the waves go on, so the escalation reads at a glance.
// quota = orbs to catch to clear the wave.
export const WAVES = [
  { wave: 1, speed: 1.0, orbEvery: 0.85, mineEvery: 2.6, quota: 8, patterns: ['stream'] },
  { wave: 2, speed: 1.12, orbEvery: 0.75, mineEvery: 2.1, quota: 10, patterns: ['stream', 'arc'] },
  { wave: 3, speed: 1.25, orbEvery: 0.66, mineEvery: 1.7, quota: 12, patterns: ['stream', 'arc', 'cluster'] },
  { wave: 4, speed: 1.38, orbEvery: 0.58, mineEvery: 1.45, quota: 14, patterns: ['stream', 'arc', 'cluster', 'cross'] },
  { wave: 5, speed: 1.52, orbEvery: 0.52, mineEvery: 1.25, quota: 16, patterns: ['stream', 'arc', 'cluster', 'cross'] },
  { wave: 6, speed: 1.66, orbEvery: 0.47, mineEvery: 1.1, quota: 18, patterns: ['stream', 'arc', 'cluster', 'cross', 'wall'] },
];

// Waves past the table keep scaling from the last row.
export function waveDef(n) {
  if (n <= WAVES.length) return WAVES[n - 1];
  const last = WAVES[WAVES.length - 1];
  const extra = n - WAVES.length;
  return {
    wave: n,
    speed: last.speed + extra * 0.12,
    orbEvery: Math.max(0.34, last.orbEvery - extra * 0.03),
    mineEvery: Math.max(0.7, last.mineEvery - extra * 0.06),
    quota: last.quota + extra * 2,
    patterns: last.patterns,
  };
}
