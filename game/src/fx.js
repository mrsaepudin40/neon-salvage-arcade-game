// NEON SALVAGE — fx.js
// One job: juice — particles, floating score text, screen shake, the
// red hit flash, banners, and the starfield backdrop. Nothing here
// changes the rules; it only makes them feel good.

import { VIEW, PALETTE } from './config.js';
import { makeRng } from './rng.js';

export function createFx(seed) {
  const rng = makeRng(seed ^ 0x5eed);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      z: rng.range(0.2, 1),
      size: rng.range(0.6, 2.2),
    });
  }
  // Three soft nebula blobs, fixed so the backdrop is identical every run.
  const nebulae = [
    { x: 180, y: 130, r: 260, color: '123,47,247' },
    { x: 800, y: 90, r: 220, color: '27,61,255' },
    { x: 520, y: 520, r: 300, color: '255,46,136' },
  ];
  return {
    particles: [],
    floats: [],
    shakeMag: 0,
    flashColor: null,
    flashAge: 1,
    banner: null,
    stars,
    nebulae,
    time: 0,
  };
}

export function fxBanner(fx, text, sub, color) {
  fx.banner = { text, sub: sub || '', color: color || '#22e6ff', at: fx.time, dur: 1.6 };
}

function addParticles(fx, x, y, color, n, speed, life) {
  for (let i = 0; i < n; i++) {
    // Angles and speeds come from the particle index, never from luck,
    // so a burst looks the same every time it fires.
    const a = (i / n) * Math.PI * 2 + (i % 3) * 0.35;
    const v = speed * (0.4 + ((i * 37) % 10) / 10);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * (0.6 + ((i * 13) % 10) / 25),
      maxLife: life,
      size: 2 + ((i * 7) % 4),
      color,
    });
  }
}

export function fxCatchPop(fx, x, y, gold, gained, combo) {
  const color = gold ? '#ffd23f' : '#22e6ff';
  addParticles(fx, x, y, color, gold ? 18 : 12, 170, 0.55);
  fx.floats.push({
    x, y: y - 14,
    text: `+${gained}${combo > 1 ? ` x${combo}` : ''}`,
    color, size: gold ? 20 : 16, life: 0.9, maxLife: 0.9,
  });
}

export function fxMineHitBurst(fx, x, y) {
  addParticles(fx, x, y, '#ff2d55', 26, 260, 0.8);
  addParticles(fx, x, y, '#ffffff', 10, 180, 0.5);
}

export function fxMineShred(fx, x, y) {
  addParticles(fx, x, y, '#ff2d55', 14, 200, 0.5);
}

export function fxDashBurst(fx, x, y) {
  addParticles(fx, x, y, '#22e6ff', 10, 120, 0.35);
}

export function fxNearMissSpark(fx, x, y) {
  addParticles(fx, x, y, '#37ffa4', 8, 140, 0.4);
}

export function fxFloatText(fx, x, y, text, color, size) {
  fx.floats.push({ x, y, text, color, size: size || 15, life: 1.0, maxLife: 1.0 });
}

export function fxWaveClearBurst(fx) {
  addParticles(fx, VIEW.width / 2, VIEW.height / 2, '#ffd23f', 30, 300, 0.9);
  addParticles(fx, VIEW.width / 2, VIEW.height / 2, '#22e6ff', 20, 240, 0.9);
}

export function fxShake(fx, mag) {
  fx.shakeMag = Math.max(fx.shakeMag, mag);
}

export function fxFlash(fx, color) {
  fx.flashColor = color;
  fx.flashAge = 0;
}

export function updateFx(fx, dt) {
  fx.time += dt;
  fx.shakeMag = Math.max(0, fx.shakeMag - dt * 34);
  if (fx.flashColor) {
    fx.flashAge += dt * 2.2;
    if (fx.flashAge >= 1) fx.flashColor = null;
  }
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    if (p.life <= 0) fx.particles.splice(i, 1);
  }
  for (let i = fx.floats.length - 1; i >= 0; i--) {
    const f = fx.floats[i];
    f.life -= dt;
    f.y -= 42 * dt;
    if (f.life <= 0) fx.floats.splice(i, 1);
  }
}

export function drawBackground(ctx, fx, dt) {
  // Deep-space gradient.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.bgDeep);
  g.addColorStop(0.6, PALETTE.bgMid);
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Nebula blobs.
  for (const n of fx.nebulae) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, `rgba(${n.color},0.20)`);
    rg.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // Parallax starfield, drifting down slowly.
  for (const s of fx.stars) {
    const y = (s.y + fx.time * 12 * s.z) % VIEW.height;
    ctx.fillStyle = `rgba(220,230,255,${(0.25 + s.z * 0.55).toFixed(2)})`;
    ctx.fillRect(s.x, y, s.size, s.size);
  }

  // Faint yard grid, so motion reads.
  ctx.strokeStyle = 'rgba(20,20,58,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.height);
  }
  for (let y = 80; y <= VIEW.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
  }
  ctx.stroke();
}

export function drawFx(ctx, fx) {
  // Floating score texts.
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of fx.floats) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    ctx.font = `900 ${f.size}px "Arial Black", Arial, sans-serif`;
    ctx.fillStyle = f.color;
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 10;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();

  // Particles.
  ctx.save();
  for (const p of fx.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlash(ctx, fx) {
  if (!fx.flashColor || fx.flashAge >= 1) return;
  const a = (1 - fx.flashAge) * 0.28;
  ctx.fillStyle = fx.flashColor;
  ctx.globalAlpha = a;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.globalAlpha = 1;
}

// CRT scanlines, drawn last over everything, faint enough to read through.
export function drawScanlines(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let y = 0; y < VIEW.height; y += 4) {
    ctx.fillRect(0, y, VIEW.width, 1);
  }
  ctx.restore();
}
