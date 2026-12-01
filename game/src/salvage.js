// NEON SALVAGE — salvage.js
// One job: the glowing salvage orbs — their drift, their sway, their
// value, and the pop when the drone catches one.

import { ORB, VIEW } from './config.js';

export function spawnOrb(rng, speedMul, y) {
  const gold = rng.chance(ORB.goldChance);
  return {
    kind: 'orb',
    gold,
    x: rng.range(40, VIEW.width - 40),
    y: y !== undefined ? y : -20,
    baseX: 0,
    vy: rng.range(ORB.fallMin, ORB.fallMax) * speedMul,
    phase: rng.range(0, Math.PI * 2),
    swayAmp: rng.range(ORB.swayAmp * 0.5, ORB.swayAmp),
    swayFreq: rng.range(ORB.swayFreq * 0.7, ORB.swayFreq * 1.3),
    r: gold ? ORB.goldRadius : ORB.radius,
    value: gold ? ORB.goldValue : ORB.baseValue,
    born: 0,
  };
}

export function updateOrbs(orbs, dt, time) {
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.born += dt;
    o.y += o.vy * dt;
    // Gentle sine sway around the spawn column, so orbs feel alive.
    o.x = (o.baseX || o.x) + Math.sin(time * o.swayFreq + o.phase) * o.swayAmp * 0.25;
    if (o.baseX === 0) o.baseX = o.x;
    if (o.y > VIEW.height + 30) orbs.splice(i, 1);
  }
}

export function drawOrb(ctx, o, time) {
  const color = o.gold ? '#ffd23f' : '#22e6ff';
  const pulse = 1 + Math.sin(time * 5 + o.phase) * 0.12;

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Bright core + a small glint, so the orb reads at contact-sheet size.
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.fillStyle = '#ffffff';
  ctx.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.5;
  ctx.arc(o.x, o.y, o.r + 4, time * 0.8 + o.phase, time * 0.8 + o.phase + Math.PI * 0.9);
  ctx.stroke();
  ctx.restore();
}
