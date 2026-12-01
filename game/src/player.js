// NEON SALVAGE — player.js
// One job: the salvage drone — movement, the dash, and the trail it
// leaves behind. The drone answers in the same frame the keys are read.

import { PLAYER, VIEW } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 110,
    vx: 0,
    vy: 0,
    r: PLAYER.radius,
    angle: -Math.PI / 2,
    dashing: 0,
    dashCooldown: 0,
    invuln: 0,
    trail: [],
  };
}

export function resetPlayer(p) {
  p.x = VIEW.width / 2;
  p.y = VIEW.height - 110;
  p.vx = 0;
  p.vy = 0;
  p.angle = -Math.PI / 2;
  p.dashing = 0;
  p.dashCooldown = 0;
  p.invuln = 0;
  p.trail.length = 0;
}

export function updatePlayer(p, input, dt, fx) {
  const axis = input.axis();

  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  // Dash: a short burst in the direction being held (or straight up when
  // idle), with a burst of invulnerability so it can thread a mine field.
  if (input.dashPressed() && p.dashCooldown <= 0 && p.dashing <= 0) {
    let dx = axis.x;
    let dy = axis.y;
    if (dx === 0 && dy === 0) {
      dx = 0;
      dy = -1;
    }
    const len = Math.hypot(dx, dy) || 1;
    p.vx = (dx / len) * PLAYER.dashSpeed;
    p.vy = (dy / len) * PLAYER.dashSpeed;
    p.dashing = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
    fx.dashBurst(p.x, p.y);
  }

  if (p.dashing > 0) {
    p.dashing -= dt;
  } else {
    p.vx += axis.x * PLAYER.accel * dt;
    p.vy += axis.y * PLAYER.accel * dt;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    // Drag only when no thrust, so the drone stops crisply.
    if (axis.x === 0 && axis.y === 0) {
      p.vx *= Math.pow(PLAYER.drag, dt * 60);
      p.vy *= Math.pow(PLAYER.drag, dt * 60);
    }
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Soft walls: the drone never leaves the yard.
  const m = p.r + 4;
  if (p.x < m) { p.x = m; p.vx = Math.max(0, p.vx); }
  if (p.x > VIEW.width - m) { p.x = VIEW.width - m; p.vx = Math.min(0, p.vx); }
  if (p.y < 96) { p.y = 96; p.vy = Math.max(0, p.vy); }
  if (p.y > VIEW.height - m) { p.y = VIEW.height - m; p.vy = Math.min(0, p.vy); }

  // Face the direction of travel; idle faces up.
  if (Math.hypot(p.vx, p.vy) > 30) {
    p.angle = Math.atan2(p.vy, p.vx);
  }

  // Trail: a fading ribbon behind the drone, brighter while dashing.
  p.trail.push({ x: p.x, y: p.y, life: p.dashing > 0 ? 0.5 : 0.28 });
  if (p.trail.length > 22) p.trail.shift();
  for (const t of p.trail) t.life -= dt;
  while (p.trail.length && p.trail[0].life <= 0) p.trail.shift();
}

export function drawPlayer(ctx, p, time) {
  // Trail ribbon.
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const a = Math.max(0, t.life / 0.5) * 0.5;
    ctx.beginPath();
    ctx.fillStyle = `rgba(34, 230, 255, ${a.toFixed(3)})`;
    ctx.arc(t.x, t.y, 4 + i * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  // Invulnerability blink: the drone flickers while it cannot be hit.
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(p.angle + Math.PI / 2);

  // Engine glow.
  ctx.beginPath();
  ctx.fillStyle = 'rgba(34, 230, 255, 0.85)';
  const flick = 6 + Math.sin(time * 31) * 2;
  ctx.moveTo(-5, 12);
  ctx.lineTo(0, 12 + flick);
  ctx.lineTo(5, 12);
  ctx.closePath();
  ctx.fill();

  // Drone hull: a chunky arrowhead with a cyan cockpit.
  ctx.beginPath();
  ctx.fillStyle = '#eafcff';
  ctx.strokeStyle = '#22e6ff';
  ctx.lineWidth = 2;
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 10);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 10);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-13, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = '#22e6ff';
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
