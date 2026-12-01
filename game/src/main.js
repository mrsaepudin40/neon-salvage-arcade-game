// NEON SALVAGE — main.js
// One job: the game itself — state, the fixed-step loop, and the mode
// machine (title -> playing -> paused -> over). It wires the one-job
// modules together and owns nothing they own.

import { VIEW, SCORING } from './config.js';
import { makeRng } from './rng.js';
import { createInput } from './input.js';
import { createPlayer, resetPlayer, updatePlayer } from './player.js';
import { spawnOrb, updateOrbs } from './salvage.js';
import { spawnMine, updateMines } from './mines.js';
import { createWaveState, startWave, updateWaves } from './waves.js';
import { checkCollisions } from './collisions.js';
import { createScoring, loadBest, updateScoring, addWaveBonus } from './scoring.js';
import { createAudio } from './audio.js';
import {
  createFx, updateFx, fxBanner, fxDashBurst, fxWaveClearBurst,
} from './fx.js';
import { render } from './render.js';
import { applyShot, settle } from './shots.js';

const BASE_SEED = 20261202;

function createState(seed) {
  const rng = makeRng(seed);
  const fx = createFx(seed);
  const state = {
    mode: 'title',
    time: 0,
    rng,
    fx,
    player: createPlayer(),
    orbs: [],
    mines: [],
    waves: createWaveState(),
    scoring: createScoring(),
    lives: SCORING.startLives,
    deathCause: '',
    overAt: 0,
    gamesPlayed: 0,
    ambientTimer: 0,
    seed,
  };
  loadBest(state.scoring);
  return state;
}

function newGame(state) {
  // Each new game re-seeds from the game count, so consecutive runs play
  // differently while every run stays reproducible from its seed.
  state.gamesPlayed += 1;
  state.seed = BASE_SEED + state.gamesPlayed * 7919;
  state.rng = makeRng(state.seed);
  state.orbs.length = 0;
  state.mines.length = 0;
  state.fx.particles.length = 0;
  state.fx.floats.length = 0;
  state.fx.banner = null;
  state.fx.shakeMag = 0;
  state.fx.flashColor = null;
  state.scoring.score = 0;
  state.scoring.combo = 1;
  state.scoring.comboTimer = 0;
  state.scoring.caught = 0;
  state.scoring.nearMisses = 0;
  state.lives = SCORING.startLives;
  state.deathCause = '';
  resetPlayer(state.player);
  state.waves = createWaveState();
  state.mode = 'playing';
  startWave(state.waves, 1, {
    banner: (text, sub) => fxBanner(state.fx, text, sub, '#22e6ff'),
  });
}

function stepPlaying(state, input, dt, audio) {
  const p = state.player;
  updatePlayer(p, input, dt, {
    dashBurst: (x, y) => {
      fxDashBurst(state.fx, x, y);
      audio.dash();
    },
  });
  updateOrbs(state.orbs, dt, state.time);
  updateMines(state.mines, dt, state.time);
  updateWaves(state.waves, state.rng, state, dt, {
    banner: (text, sub) => fxBanner(state.fx, text, sub, '#ffd23f'),
    waveClearBurst: () => {
      fxWaveClearBurst(state.fx);
      audio.waveClear();
    },
  }, { addWaveBonus });
  updateScoring(state.scoring, dt);
  checkCollisions(state, state.fx, state.scoring, audio);
}

export function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();

  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seedParam = Number(params.get('seed') || 1) || 1;

  const state = createState(BASE_SEED + seedParam);
  const fxApi = {
    banner: (text, sub, color) => fxBanner(state.fx, text, sub, color),
    dashBurst: (x, y) => fxDashBurst(state.fx, x, y),
    waveClearBurst: () => fxWaveClearBurst(state.fx),
  };

  if (shotName) {
    // Staged screenshot: build the scene, settle a few fixed steps so
    // floats and particles sit naturally, render once, and freeze.
    applyShot(state, shotName, seedParam);
    state.time = 12.4;
    state.fx.time = 12.4;
    settle(state, 24, (s, dt) => {
      updateFx(s.fx, dt);
      s.time += dt;
      s.fx.time += dt;
    });
    render(ctx, state);
    document.title = `NEON SALVAGE — shot ${shotName}`;
    return;
  }

  // Live play: a fixed-step accumulator, so the simulation advances in
  // 1/60 s slices whatever the display refresh is.
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;

    while (acc >= STEP) {
      acc -= STEP;
      state.time += STEP;
      updateFx(state.fx, STEP);

      if (state.mode === 'title') {
        updateOrbs(state.orbs, STEP, state.time);
        updateMines(state.mines, STEP, state.time);
        // Ambient drift behind the logo: a slow rain of orbs and mines
        // so the attract screen is alive.
        state.ambientTimer -= STEP;
        if (state.ambientTimer <= 0) {
          state.ambientTimer = 0.9;
          if (state.rng.chance(0.65)) state.orbs.push(spawnOrb(state.rng, 0.6));
          else state.mines.push(spawnMine(state.rng, 0.6));
          if (state.orbs.length > 7) state.orbs.shift();
          if (state.mines.length > 4) state.mines.shift();
        }
        if (input.wasPressed(' ', 'enter') || input.mouseClicked()) {
          audio.unlock();
          newGame(state);
        }
      } else if (state.mode === 'playing') {
        stepPlaying(state, input, STEP, audio);
        if (input.wasPressed('p', 'escape')) state.mode = 'paused';
      } else if (state.mode === 'paused') {
        if (input.wasPressed('p', 'escape')) state.mode = 'playing';
      } else if (state.mode === 'over') {
        updateOrbs(state.orbs, STEP, state.time);
        updateMines(state.mines, STEP, state.time);
      }

      // Instant restart from anywhere, no menu delay.
      if (input.wasPressed('r') && state.mode !== 'title') {
        audio.unlock();
        newGame(state);
      }

      input.endFrame();
    }

    render(ctx, state);
  }

  startWave(state.waves, 1, fxApi);
  state.mode = 'title';
  state.fx.banner = null;
  requestAnimationFrame(frame);
}

boot();
