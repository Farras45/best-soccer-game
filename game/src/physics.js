// physics.js — ball + player movement, collisions, posts and bounces.
import { CONFIG } from './config.js';

export function clampToPitch(p, margin) {
  const { pitch } = CONFIG;
  p.x = Math.max(pitch.x + margin, Math.min(pitch.x + pitch.w - margin, p.x));
  p.y = Math.max(pitch.y + margin, Math.min(pitch.y + pitch.h - margin, p.y));
}

export function movePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.82;
  p.vy *= 0.82;
  clampToPitch(p, CONFIG.playerRadius);
}

// Ball height z: gravity pulls it back to the ground; the shadow shrinks as z grows.
export function moveBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 900 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const groundFriction = ball.z > 1 ? 0.995 : CONFIG.ballFriction;
  ball.vx *= groundFriction;
  ball.vy *= groundFriction;
  if (Math.hypot(ball.vx, ball.vy) < CONFIG.ballStopSpeed && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Trail for readability at speed.
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 10) ball.trail.pop();
}

export function goalMouthY() {
  const { pitch } = CONFIG;
  return { top: pitch.y + pitch.h / 2 - CONFIG.goalHalf, bottom: pitch.y + pitch.h / 2 + CONFIG.goalHalf };
}

// Returns 'foxes' | 'herons' | null when the ball crosses a goal line inside the mouth.
export function checkGoal(ball) {
  const { pitch } = CONFIG;
  const mouth = goalMouthY();
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  if (ball.x < pitch.x - 6 && inMouth) return 'herons'; // Foxes attack right, so a left goal is Herons' goal... see note
  if (ball.x > pitch.x + pitch.w + 6 && inMouth) return 'foxes';
  return null;
}

// Bounce the ball off the touchlines, goal lines and posts. Goal mouths stay open.
export function bounceBall(ball) {
  const { pitch } = CONFIG;
  const mouth = goalMouthY();
  const r = CONFIG.ballRadius;
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  if (ball.y < pitch.y + r) {
    ball.y = pitch.y + r;
    ball.vy = Math.abs(ball.vy) * 0.85;
  }
  if (ball.y > pitch.y + pitch.h - r) {
    ball.y = pitch.y + pitch.h - r;
    ball.vy = -Math.abs(ball.vy) * 0.85;
  }
  if (!inMouth) {
    if (ball.x < pitch.x + r) {
      ball.x = pitch.x + r;
      ball.vx = Math.abs(ball.vx) * 0.85;
    }
    if (ball.x > pitch.x + pitch.w - r) {
      ball.x = pitch.x + pitch.w - r;
      ball.vx = -Math.abs(ball.vx) * 0.85;
    }
  }
  // Posts: two circles at each mouth corner; the ball pings off them.
  for (const px of [pitch.x, pitch.x + pitch.w]) {
    for (const py of [mouth.top, mouth.bottom]) {
      const dx = ball.x - px;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      const min = r + 5;
      if (d > 0.01 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = px + nx * min;
        ball.y = py + ny * min;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.9;
          ball.vy *= 0.9;
        }
      }
    }
  }
}

// Soft body collision between two players so they never overlap.
export function separatePlayers(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CONFIG.playerRadius * 2 - 2;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
  }
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
