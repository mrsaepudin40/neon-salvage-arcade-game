// NEON SALVAGE — render.js
// One job: drawing one frame — backdrop, orbs, mines, drone, particles,
// HUD, banners and the mode panels, in that order. It reads state; it
// never changes it.

import { VIEW } from './config.js';
import { drawOrb } from './salvage.js';
import { drawMine } from './mines.js';
import { drawPlayer } from './player.js';
import { drawHud, drawBanner, drawTitle, drawGameOver, drawPaused } from './hud.js';
import { drawBackground, drawFx, drawFlash, drawScanlines } from './fx.js';

export function render(ctx, state) {
  ctx.save();
  // Screen shake: offset the whole world by a decaying random-ish wobble
  // driven by the clock, never by Math.random().
  if (state.fx.shakeMag > 0.2) {
    const t = state.time * 91;
    const dx = Math.sin(t * 1.3) * state.fx.shakeMag * 0.5;
    const dy = Math.cos(t * 1.7) * state.fx.shakeMag * 0.5;
    ctx.translate(dx, dy);
  }

  drawBackground(ctx, state.fx, 0);

  for (const o of state.orbs) drawOrb(ctx, o, state.time);
  for (const m of state.mines) drawMine(ctx, m, state.time);
  if (state.mode !== 'title') drawPlayer(ctx, state.player, state.time);
  drawFx(ctx, state.fx);

  ctx.restore();

  // HUD and panels draw unshaken, so the score never jitters.
  if (state.mode === 'title') {
    drawTitle(ctx, state);
  } else {
    drawHud(ctx, state);
    drawBanner(ctx, state.fx.banner, state.fx.time);
    if (state.mode === 'over') drawGameOver(ctx, state);
    if (state.mode === 'paused') drawPaused(ctx);
  }

  drawFlash(ctx, state.fx);
  drawScanlines(ctx);
}
