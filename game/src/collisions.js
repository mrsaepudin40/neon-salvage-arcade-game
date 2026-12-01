// NEON SALVAGE — collisions.js
// One job: what happens when things touch — catches, mine hits, and the
// near-miss that pays for risk. Every death names its cause on screen.

import { MINE } from './config.js';

export function checkCollisions(state, fx, scoring, audio) {
  const p = state.player;

  // Catch salvage orbs.
  for (let i = state.orbs.length - 1; i >= 0; i--) {
    const o = state.orbs[i];
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < o.r + p.r + 2) {
      state.orbs.splice(i, 1);
      scoring.onCatch(state, o, fx, audio);
    }
  }

  // Mines: a hit costs a life unless the drone is dashing or invulnerable.
  for (let i = state.mines.length - 1; i >= 0; i--) {
    const m = state.mines[i];
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    const touch = m.r + p.r - 2;

    if (d < touch) {
      if (p.invuln > 0 || p.dashing > 0) {
        // Dashing through a mine shreds it: no points, no damage, all style.
        state.mines.splice(i, 1);
        fx.mineShred(m.x, m.y);
        audio.dashShred();
        continue;
      }
      state.mines.splice(i, 1);
      scoring.onMineHit(state, fx, audio);
      return;
    }

    // Near-miss: a mine slides past inside the band without touching —
    // the game pays for the nerve. Once per mine.
    if (!m.nearMissed && d < touch + MINE.nearMissBand && m.y > p.y - 10) {
      m.nearMissed = true;
      scoring.onNearMiss(state, m, fx, audio);
    }
  }
}
