// NEON SALVAGE — shots.js
// One job: the four staged screenshot scenes. Each scene builds a real
// game state with the seeded RNG and lets the normal render code draw
// it, so every screenshot is a true render of the game's own code —
// never edited, composited or borrowed. Used via ?shot=<name>&seed=<n>.

import { VIEW } from './config.js';
import { makeRng } from './rng.js';
import { spawnOrb } from './salvage.js';
import { spawnMine } from './mines.js';
import { waveDef } from './config.js';

function placeOrb(state, rng, x, y, gold) {
  const o = spawnOrb(rng, 1, y);
  o.x = x;
  o.baseX = x;
  o.gold = !!gold;
  o.value = gold ? 25 : 10;
  o.r = gold ? 13 : 11;
  state.orbs.push(o);
  return o;
}

function placeMine(state, rng, x, y) {
  const m = spawnMine(rng, 1, x, y);
  m.baseX = x;
  state.mines.push(m);
  return m;
}

// A few frames of fixed-step play so particles and floats settle into
// the frame instead of freezing at their birth.
export function settle(state, steps, update) {
  for (let i = 0; i < steps; i++) update(state, 1 / 60);
}

export const SHOTS = {
  // Cover: wave 3 mid-play — drone catching a gold orb, mines closing
  // in, score 1,240 top-centre, 3 lives, WAVE 3, combo x3 flashing.
  play(state, rng) {
    state.mode = 'playing';
    state.scoring.score = 1240;
    state.scoring.best = 5120;
    state.scoring.combo = 3;
    state.scoring.comboTimer = 3.1;
    state.scoring.caught = 31;
    state.lives = 3;
    state.waves.wave = 3;
    state.waves.def = waveDef(3);
    state.waves.caughtThisWave = 7;
    state.player.x = 470;
    state.player.y = 430;
    state.player.vx = 60;
    state.player.vy = -40;
    state.player.dashCooldown = 0;
    placeOrb(state, rng, 500, 400, true);
    placeOrb(state, rng, 300, 250);
    placeOrb(state, rng, 620, 210);
    placeOrb(state, rng, 700, 330);
    placeOrb(state, rng, 180, 380);
    placeOrb(state, rng, 540, 150);
    placeMine(state, rng, 620, 470);
    placeMine(state, rng, 360, 330);
    placeMine(state, rng, 740, 250);
    placeMine(state, rng, 250, 180);
    state.fx.floats.push({ x: 500, y: 372, text: '+75 x3', color: '#ffd23f', size: 20, life: 0.7, maxLife: 0.9 });
    state.fx.banner = null;
  },

  // Title / attract: logo, INSERT COIN, controls, best score, with the
  // yard alive behind it.
  start(state, rng) {
    state.mode = 'title';
    state.scoring.best = 5120;
    state.player.x = VIEW.width / 2;
    state.player.y = 520;
    placeOrb(state, rng, 200, 300);
    placeOrb(state, rng, 760, 260, true);
    placeOrb(state, rng, 620, 420);
    placeMine(state, rng, 300, 200);
    placeMine(state, rng, 700, 480);
  },

  // Danger moment: wave 5, 1 life left, a mine cluster, the dash trail
  // through the gap, CLOSE! +25 floating, combo x5.
  danger(state, rng) {
    state.mode = 'playing';
    state.scoring.score = 3890;
    state.scoring.best = 5120;
    state.scoring.combo = 5;
    state.scoring.comboTimer = 3.6;
    state.scoring.caught = 74;
    state.scoring.nearMisses = 9;
    state.lives = 1;
    state.waves.wave = 5;
    state.waves.def = waveDef(5);
    state.waves.caughtThisWave = 11;
    state.player.x = 480;
    state.player.y = 470;
    state.player.vx = 120;
    state.player.vy = -60;
    state.player.dashing = 0.1;
    state.player.dashCooldown = 1.8;
    state.player.invuln = 0.3;
    // A dash trail arcing back down-left from the drone.
    for (let i = 0; i < 14; i++) {
      state.player.trail.push({ x: 480 - i * 9, y: 470 + i * 7, life: 0.5 - i * 0.02 });
    }
    // The mine cluster, with a gap the drone just threaded.
    placeMine(state, rng, 560, 380);
    placeMine(state, rng, 420, 360);
    placeMine(state, rng, 640, 300);
    placeMine(state, rng, 340, 300);
    placeMine(state, rng, 500, 250);
    placeMine(state, rng, 700, 430);
    placeOrb(state, rng, 480, 330, true);
    placeOrb(state, rng, 300, 220);
    placeOrb(state, rng, 660, 200);
    state.fx.floats.push({ x: 560, y: 330, text: 'CLOSE! +25', color: '#37ffa4', size: 18, life: 0.8, maxLife: 1.0 });
    state.fx.floats.push({ x: 480, y: 300, text: '+125 x5', color: '#ffd23f', size: 20, life: 0.7, maxLife: 0.9 });
  },

  // Game over: final score big, best score, wave reached, press R.
  end(state, rng) {
    state.mode = 'over';
    state.scoring.score = 4870;
    state.scoring.best = 5120;
    state.scoring.caught = 96;
    state.scoring.nearMisses = 12;
    state.lives = 0;
    state.waves.wave = 6;
    state.waves.def = waveDef(6);
    state.waves.caughtThisWave = 4;
    state.deathCause = 'MINE HIT — WAVE 6';
    state.player.x = 480;
    state.player.y = 470;
    placeOrb(state, rng, 240, 240);
    placeOrb(state, rng, 720, 300);
    placeMine(state, rng, 480, 420);
    placeMine(state, rng, 620, 220);
  },
};

export function applyShot(state, name, seed) {
  const rng = makeRng(seed || 1);
  const shot = SHOTS[name] || SHOTS.play;
  shot(state, rng);
  return name in SHOTS ? name : 'play';
}
