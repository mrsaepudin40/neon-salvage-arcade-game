// NEON SALVAGE — hud.js
// One job: everything the player reads — score big top-centre, lives as
// drone icons top-left, WAVE number top-right, combo under the score,
// dash cooldown, banners, and the game-over panel with the final score.
// Criterion 1 lives here: all four elements on one screen.

import { VIEW, PALETTE, SCORING } from './config.js';

function drawDroneIcon(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 7);
  ctx.lineTo(0, 3);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state) {
  const s = state.scoring;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // --- Score, big, top-centre. ---
  ctx.font = '900 44px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 14;
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW.width / 2, 52);
  ctx.shadowBlur = 0;

  // HI-SCORE small, under the score.
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`HI-SCORE ${String(Math.max(s.best, s.score)).padStart(6, '0')}`, VIEW.width / 2, 72);

  // Combo multiplier under the score — it flashes while the streak is hot.
  if (s.combo > 1) {
    const hot = s.combo >= SCORING.comboMax;
    ctx.font = '900 22px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = hot ? '#ffd23f' : '#22e6ff';
    const pulse = 1 + Math.sin(state.time * 10) * 0.06;
    ctx.save();
    ctx.translate(VIEW.width / 2, 100);
    ctx.scale(pulse, pulse);
    ctx.fillText(`COMBO x${s.combo}`, 0, 0);
    ctx.restore();
    // Combo clock: a thin bar draining under the multiplier.
    const w = 90 * Math.max(0, s.comboTimer / SCORING.comboWindow);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(VIEW.width / 2 - 45, 108, 90, 4);
    ctx.fillStyle = hot ? '#ffd23f' : '#22e6ff';
    ctx.fillRect(VIEW.width / 2 - 45, 108, w, 4);
  }

  // --- Lives as drone icons, top-left. ---
  ctx.textAlign = 'left';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('LIVES', 20, 26);
  for (let i = 0; i < SCORING.startLives; i++) {
    const alive = i < state.lives;
    drawDroneIcon(ctx, 34 + i * 30, 46, 1, alive ? '#22e6ff' : 'rgba(139,147,184,0.3)');
  }

  // --- WAVE number, big, top-right. ---
  ctx.textAlign = 'right';
  ctx.font = '900 30px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudWhite;
  ctx.shadowColor = '#7b2ff7';
  ctx.shadowBlur = 12;
  ctx.fillText(`WAVE ${state.waves.wave}`, VIEW.width - 20, 44);
  ctx.shadowBlur = 0;
  // Wave progress: quota pips under the wave number.
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  const def = state.waves.def;
  ctx.fillText(
    `SALVAGE ${Math.min(state.waves.caughtThisWave, def.quota)}/${def.quota}`,
    VIEW.width - 20,
    66,
  );

  // --- Dash cooldown, thin bar bottom-centre. ---
  const p = state.player;
  const frac = p.dashCooldown > 0 ? 1 - p.dashCooldown / 2.5 : 1;
  ctx.textAlign = 'center';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(p.dashing > 0 ? 'DASH!' : frac >= 1 ? 'DASH READY — SPACE' : 'DASH CHARGING', VIEW.width / 2, VIEW.height - 28);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(VIEW.width / 2 - 70, VIEW.height - 22, 140, 5);
  ctx.fillStyle = frac >= 1 ? '#37ffa4' : '#22e6ff';
  ctx.fillRect(VIEW.width / 2 - 70, VIEW.height - 22, 140 * frac, 5);

  // --- Low-life heartbeat: a red vignette pulse at 1 life. ---
  if (state.lives === 1 && state.mode === 'playing') {
    const a = 0.10 + Math.sin(state.time * 6) * 0.06;
    const g = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.32,
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.72,
    );
    g.addColorStop(0, 'rgba(255,45,85,0)');
    g.addColorStop(1, `rgba(255,45,85,${a.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  ctx.restore();
}

// Centre banner: big line + small line, fading over its lifetime.
export function drawBanner(ctx, banner, time) {
  if (!banner) return;
  const age = time - banner.at;
  if (age > banner.dur) return;
  const inA = Math.min(1, age / 0.12);
  const outA = age > banner.dur - 0.35 ? Math.max(0, (banner.dur - age) / 0.35) : 1;
  const alpha = Math.min(inA, outA);
  const cx = VIEW.width / 2;
  const cy = VIEW.height * 0.38;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '900 46px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#f2f6ff';
  ctx.shadowColor = banner.color || '#22e6ff';
  ctx.shadowBlur = 22;
  ctx.fillText(banner.text, cx, cy);
  ctx.shadowBlur = 0;
  if (banner.sub) {
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillStyle = '#c8d0ea';
    ctx.fillText(banner.sub, cx, cy + 30);
  }
  ctx.restore();
}

export function drawTitle(ctx, state) {
  const cx = VIEW.width / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 64px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#f2f6ff';
  ctx.shadowColor = '#7b2ff7';
  ctx.shadowBlur = 26;
  ctx.fillText('NEON', cx, 190);
  ctx.shadowColor = '#22e6ff';
  ctx.fillText('SALVAGE', cx, 258);
  ctx.shadowBlur = 0;
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillStyle = '#c8d0ea';
  ctx.fillText('CATCH THE GLOWING SALVAGE  •  DODGE THE RED MINES', cx, 296);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.font = '900 24px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('INSERT COIN — PRESS SPACE OR CLICK', cx, 360);
  }
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#8b93b8';
  ctx.fillText('ARROWS / WASD — MOVE      SPACE — DASH      P — PAUSE      R — RESTART', cx, 412);
  ctx.fillText('CHAIN CATCHES FOR COMBO x5  •  GRAZE A MINE FOR CLOSE! +25', cx, 438);
  if (state.scoring.best > 0) {
    ctx.font = '900 18px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`BEST  ${String(state.scoring.best).padStart(6, '0')}`, cx, 486);
  }
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  const s = state.scoring;
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2 - 40;
  ctx.save();
  // Dim panel behind the panel text.
  ctx.fillStyle = 'rgba(5,5,15,0.72)';
  ctx.fillRect(cx - 300, cy - 150, 600, 330);
  ctx.strokeStyle = '#ff2d55';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 300, cy - 150, 600, 330);
  ctx.textAlign = 'center';
  ctx.font = '900 52px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#ff2d55';
  ctx.shadowColor = '#ff2d55';
  ctx.shadowBlur = 20;
  ctx.fillText('GAME OVER', cx, cy - 78);
  ctx.shadowBlur = 0;
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillStyle = '#ff6b85';
  ctx.fillText(state.deathCause || 'THE YARD CLAIMS ANOTHER DRONE', cx, cy - 48);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#8b93b8';
  ctx.fillText('FINAL SCORE', cx, cy - 6);
  ctx.font = '900 56px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#f2f6ff';
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 16;
  ctx.fillText(String(s.score).padStart(6, '0'), cx, cy + 56);
  ctx.shadowBlur = 0;
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(
    `BEST ${String(Math.max(s.best, s.score)).padStart(6, '0')}    •    WAVE REACHED ${state.waves.wave}    •    CAUGHT ${s.caught}`,
    cx,
    cy + 92,
  );
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.font = '900 20px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#f2f6ff';
    ctx.fillText('PRESS R TO PLAY AGAIN', cx, cy + 140);
  }
  ctx.restore();
}

export function drawPaused(ctx) {
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(5,5,15,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 44px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#f2f6ff';
  ctx.fillText('PAUSED', cx, cy);
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillStyle = '#8b93b8';
  ctx.fillText('PRESS P TO RESUME  •  R TO RESTART', cx, cy + 34);
  ctx.restore();
}
