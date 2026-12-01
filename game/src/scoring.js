// NEON SALVAGE — scoring.js
// One job: the numbers — combo multiplier, near-miss bonus, wave bonus,
// and the mine hit that resets it all. The scoring pays for risk: a
// streak multiplies every catch, and a close call pays on its own.

import { SCORING, PLAYER } from './config.js';

export function createScoring() {
  return {
    score: 0,
    best: 0,
    combo: 1,
    comboTimer: 0,
    caught: 0,
    nearMisses: 0,
  };
}

export function loadBest(s) {
  try {
    s.best = Number(window.localStorage.getItem('neon-salvage-best') || 0) || 0;
  } catch (err) {
    s.best = 0;
  }
}

export function saveBest(s) {
  if (s.score <= s.best) return;
  s.best = s.score;
  try {
    window.localStorage.setItem('neon-salvage-best', String(s.best));
  } catch (err) {
    // Hosted copies may not persist; the score on screen is what counts.
  }
}

export function onCatch(state, orb, fx, audio) {
  const s = state.scoring;
  s.caught += 1;
  state.waves.caughtThisWave += 1;
  // A catch refreshes the combo clock and steps the multiplier up.
  s.comboTimer = SCORING.comboWindow;
  if (s.combo < SCORING.comboMax) s.combo += 1;
  const gained = orb.value * s.combo;
  s.score += gained;
  fx.catchPop(orb.x, orb.y, orb.gold, gained, s.combo);
  audio.catchBlip(s.combo, orb.gold);
}

export function onNearMiss(state, mine, fx, audio) {
  const s = state.scoring;
  s.nearMisses += 1;
  s.score += 25;
  fx.floatText(mine.x, mine.y - 24, 'CLOSE! +25', '#37ffa4', 15);
  fx.nearMissSpark(mine.x, mine.y);
  audio.nearMiss();
}

export function onMineHit(state, fx, audio) {
  const s = state.scoring;
  state.lives -= 1;
  // A hit wipes the streak: the combo is the thing a mine takes from you.
  s.combo = 1;
  s.comboTimer = 0;
  state.player.invuln = PLAYER.hitInvuln;
  state.player.vx = 0;
  state.player.vy = 0;
  fx.mineHitBurst(state.player.x, state.player.y);
  fx.shake(14);
  fx.flash('#ff2d55');
  audio.mineHit();
  if (state.lives > 0) {
    fx.banner('MINE HIT', `WAVE ${state.waves.wave} — ${state.lives} ${state.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`);
  } else {
    state.deathCause = `MINE HIT — WAVE ${state.waves.wave}`;
    saveBest(s);
    state.mode = 'over';
    state.overAt = state.time;
    audio.gameOver();
  }
}

export function addWaveBonus(state, bonus) {
  state.scoring.score += bonus;
}

// The combo clock ticks down; when it runs out the streak cools off.
export function updateScoring(s, dt) {
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0 && s.combo > 1) s.combo = 1;
  }
}
