// NEON SALVAGE — waves.js
// One job: the wave director — when a wave starts, what pattern spawns
// next, and when the wave is cleared. Escalation is readable: faster,
// denser, and new patterns unlock wave by wave.

import { waveDef } from './config.js';
import { spawnOrb } from './salvage.js';
import { spawnMine, spawnMineWall } from './mines.js';
import { VIEW } from './config.js';

export function createWaveState() {
  return {
    wave: 1,
    def: waveDef(1),
    orbTimer: 0.4,
    mineTimer: 1.2,
    caughtThisWave: 0,
    patternIndex: 0,
    bannerShown: false,
  };
}

export function startWave(ws, wave, fx) {
  ws.wave = wave;
  ws.def = waveDef(wave);
  ws.orbTimer = 0.5;
  ws.mineTimer = 1.4;
  ws.caughtThisWave = 0;
  ws.patternIndex = 0;
  ws.bannerShown = false;
  fx.banner(`WAVE ${wave}`, wave === 1 ? 'CATCH THE SALVAGE — DODGE THE MINES' : patternHint(wave));
}

function patternHint(wave) {
  if (wave === 2) return 'NEW PATTERN: ARCS';
  if (wave === 3) return 'NEW PATTERN: MINE CLUSTERS';
  if (wave === 4) return 'NEW PATTERN: CROSS-FIRE';
  if (wave === 6) return 'NEW PATTERN: MINE WALLS';
  return 'FASTER — DENSER — STAY SHARP';
}

// One pattern spawn: a readable shape of orbs and mines, not a random
// scatter, so the player can learn the wave the way a cabinet teaches.
function spawnPattern(ws, rng, state) {
  const def = ws.def;
  const pattern = def.patterns[ws.patternIndex % def.patterns.length];
  ws.patternIndex += 1;
  const speed = def.speed;

  if (pattern === 'stream') {
    // A vertical stream of orbs with a mine riding alongside.
    const x = rng.range(80, VIEW.width - 80);
    for (let i = 0; i < 4; i++) {
      const o = spawnOrb(rng, speed, -20 - i * 34);
      o.x = x + rng.range(-14, 14);
      o.baseX = o.x;
      state.orbs.push(o);
    }
    const m = spawnMine(rng, speed, x + rng.range(60, 110) * (rng.chance(0.5) ? 1 : -1));
    state.mines.push(m);
  } else if (pattern === 'arc') {
    // An arc of orbs across the top; the gold one sits at the peak.
    const cx = rng.range(220, VIEW.width - 220);
    for (let i = -3; i <= 3; i++) {
      const o = spawnOrb(rng, speed, -20 - (3 - Math.abs(i)) * 30);
      o.x = cx + i * 62;
      o.baseX = o.x;
      if (i === 0) o.gold = true;
      state.orbs.push(o);
    }
    state.mines.push(spawnMine(rng, speed, cx + rng.range(-260, 260)));
  } else if (pattern === 'cluster') {
    // A tight mine cluster guarding one gold orb in the middle:
    // the risk-reward moment of the wave.
    const cx = rng.range(200, VIEW.width - 200);
    const cy = -30;
    const gold = spawnOrb(rng, speed, cy);
    gold.gold = true;
    gold.x = cx;
    gold.baseX = cx;
    state.orbs.push(gold);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rng.range(-0.3, 0.3);
      state.mines.push(spawnMine(rng, speed, cx + Math.cos(a) * 74, cy + Math.sin(a) * 54));
    }
  } else if (pattern === 'cross') {
    // Mines sweep in from both sides while orbs rain down the middle.
    const dir = rng.chance(0.5) ? 1 : -1;
    for (let i = 0; i < 3; i++) {
      const m = spawnMine(rng, speed, dir > 0 ? -24 - i * 50 : VIEW.width + 24 + i * 50, 140 + i * 70);
      m.vy = 30 * speed;
      m.baseX = m.x;
      m.swayAmp = 0;
      state.mines.push(m);
    }
    for (let i = 0; i < 3; i++) {
      const o = spawnOrb(rng, speed, -20 - i * 40);
      o.x = VIEW.width / 2 + (i - 1) * 70;
      o.baseX = o.x;
      state.orbs.push(o);
    }
  } else if (pattern === 'wall') {
    // A mine wall with a single gap — dash or thread it.
    const gapX = rng.range(140, VIEW.width - 140);
    for (const m of spawnMineWall(rng, speed, gapX)) state.mines.push(m);
    const o = spawnOrb(rng, speed, -20);
    o.gold = true;
    o.x = gapX;
    o.baseX = gapX;
    state.orbs.push(o);
  }
}

export function updateWaves(ws, rng, state, dt, fx, scoring) {
  const def = ws.def;
  ws.orbTimer -= dt;
  ws.mineTimer -= dt;

  if (ws.orbTimer <= 0) {
    spawnPattern(ws, rng, state);
    ws.orbTimer = def.orbEvery * rng.range(0.85, 1.2);
  }
  if (ws.mineTimer <= 0) {
    state.mines.push(spawnMine(rng, def.speed));
    ws.mineTimer = def.mineEvery * rng.range(0.85, 1.2);
  }

  // Wave clear: quota caught, then a breather banner and the next wave.
  if (ws.caughtThisWave >= def.quota) {
    const bonus = 100 * ws.wave;
    scoring.addWaveBonus(state, bonus);
    fx.banner(`WAVE ${ws.wave} CLEAR`, `SALVAGE BONUS +${bonus}`);
    fx.waveClearBurst();
    startWave(ws, ws.wave + 1, fx);
  }
}
