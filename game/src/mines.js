// NEON SALVAGE — mines.js
// One job: the red spiked mines — their drift, their spin, and the
// pattern spawns the wave director asks for. A mine is always the
// brightest red thing on screen, so the nearest threat is obvious.

import { MINE, VIEW } from './config.js';

export function spawnMine(rng, speedMul, x, y) {
  return {
    kind: 'mine',
    x: x !== undefined ? x : rng.range(40, VIEW.width - 40),
    y: y !== undefined ? y : -24,
    baseX: 0,
    vy: rng.range(MINE.fallMin, MINE.fallMax) * speedMul,
    phase: rng.range(0, Math.PI * 2),
    swayAmp: rng.range(MINE.swayAmp * 0.5, MINE.swayAmp),
    swayFreq: rng.range(MINE.swayFreq * 0.7, MINE.swayFreq * 1.3),
    spin: rng.range(-1.6, 1.6),
    angle: rng.range(0, Math.PI * 2),
    r: MINE.radius,
    nearMissed: false,
  };
}

// A horizontal line of mines with one gap the drone can thread.
export function spawnMineWall(rng, speedMul, gapX) {
  const mines = [];
  const step = 64;
  for (let x = 32; x < VIEW.width - 16; x += step) {
    if (Math.abs(x - gapX) < step * 0.8) continue;
    mines.push(spawnMine(rng, speedMul, x, -24 - rng.range(0, 30)));
  }
  return mines;
}

export function updateMines(mines, dt, time) {
  for (let i = mines.length - 1; i >= 0; i--) {
    const m = mines[i];
    m.y += m.vy * dt;
    m.angle += m.spin * dt;
    m.x = (m.baseX || m.x) + Math.sin(time * m.swayFreq + m.phase) * m.swayAmp * 0.25;
    if (m.baseX === 0) m.baseX = m.x;
    if (m.y > VIEW.height + 40) mines.splice(i, 1);
  }
}

export function drawMine(ctx, m, time) {
  const pulse = 1 + Math.sin(time * 6 + m.phase) * 0.08;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#ff2d55';
  ctx.shadowBlur = 16;
  // Spiked star: eight red spikes around a dark core.
  ctx.beginPath();
  for (let i = 0; i < MINE.spikes * 2; i++) {
    const r = i % 2 === 0 ? m.r + 9 : m.r - 2;
    const a = (i / (MINE.spikes * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#ff2d55';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.fillStyle = '#8f0f2e';
  ctx.arc(0, 0, m.r - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#ff6b85';
  ctx.arc(-3, -3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
