// ai.js — teammate runs, opponent pressing, goalkeeper dives, formation holding.
import { CONFIG, FORMATION } from './config.js';
import { distance } from './physics.js';

function formationSpot(player, state) {
  const { pitch } = CONFIG;
  const f = FORMATION[player.role];
  const dir = player.team === 'foxes' ? 1 : -1;
  const attackShift = state.ball.x > pitch.x + pitch.w / 2 ? 0.06 : -0.06;
  const x = pitch.x + (dir === 1 ? f.x : 1 - f.x) * pitch.w + attackShift * dir * pitch.w * 0.4;
  const y = pitch.y + f.y * pitch.h;
  return { x, y };
}

function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const s = Math.min(speed, d * 6);
  player.vx += (dx / d) * s * dt * 6;
  player.vy += (dy / d) * s * dt * 6;
}

function speedOf(player) {
  const tired = player.stamina < 30 ? CONFIG.tiredSpeedFactor : 1;
  return CONFIG.walkSpeed * tired;
}

// Teammates of the controlled player run into space and call for the ball.
export function updateTeammates(state, dt) {
  const ball = state.ball;
  for (const p of state.players) {
    if (p.team !== 'foxes' || p === state.controlled) continue;
    if (p.role === 'GK') {
      updateGoalkeeper(p, state, dt);
      continue;
    }
    const spot = formationSpot(p, state);
    let tx = spot.x;
    let ty = spot.y;
    if (state.possession && state.possession.team === 'foxes') {
      // Push up and spread: run into space ahead of the ball.
      const ahead = ball.x + 140;
      tx = p.team === 'foxes' ? Math.max(spot.x, Math.min(ahead + (p.role === 'FW' ? 120 : 0), CONFIG.pitch.x + CONFIG.pitch.w - 60)) : spot.x;
      if (p.role === 'FW') {
        ty = ball.y < CONFIG.pitch.y + CONFIG.pitch.h / 2 ? CONFIG.pitch.y + CONFIG.pitch.h * 0.78 : CONFIG.pitch.y + CONFIG.pitch.h * 0.22;
      }
      p.calling = distance(p, ball) > 120 && Math.abs(p.x - ball.x) > 60;
    } else {
      p.calling = false;
    }
    steer(p, tx, ty, speedOf(p) * 0.85, dt);
  }
}

// Opponents press the carrier, hold formation off the ball, and chase loose balls.
export function updateOpponents(state, dt) {
  const ball = state.ball;
  const carrier = state.possession;
  let pressed = false;
  for (const p of state.players) {
    if (p.team !== 'herons') continue;
    if (p.role === 'GK') {
      updateGoalkeeper(p, state, dt);
      continue;
    }
    const spot = formationSpot(p, state);
    if (carrier && carrier.team === 'foxes') {
      // Nearest outfielder presses; the rest hold a compact shape.
      const isPresser = !pressed && state.players.filter((q) => q.team === 'herons' && q.role !== 'GK').sort((a, b) => distance(a, carrier) - distance(b, carrier))[0] === p;
      if (isPresser) {
        pressed = true;
        steer(p, carrier.x, carrier.y, speedOf(p) * 1.05, dt);
        continue;
      }
      steer(p, spot.x + (ball.x - spot.x) * 0.25, spot.y + (ball.y - spot.y) * 0.25, speedOf(p) * 0.8, dt);
    } else if (!carrier) {
      // Loose ball: nearest Heron chases it.
      const chaser = state.players.filter((q) => q.team === 'herons' && q.role !== 'GK').sort((a, b) => distance(a, ball) - distance(b, ball))[0];
      if (chaser === p) steer(p, ball.x, ball.y, speedOf(p), dt);
      else steer(p, spot.x, spot.y, speedOf(p) * 0.8, dt);
    } else {
      // Herons have it: push up in formation.
      steer(p, spot.x + 60, spot.y, speedOf(p) * 0.85, dt);
    }
  }
}

// Goalkeeper: hold the line, track the ball, dive at shots.
export function updateGoalkeeper(gk, state, dt) {
  const { pitch } = CONFIG;
  const ball = state.ball;
  const ownGoalX = gk.team === 'foxes' ? pitch.x + 14 : pitch.x + pitch.w - 14;
  const cy = pitch.y + pitch.h / 2;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const shotComing =
    ballSpeed > 480 &&
    ((gk.team === 'foxes' && ball.vx < 0 && ball.x < pitch.x + 320) ||
      (gk.team === 'herons' && ball.vx > 0 && ball.x > pitch.x + pitch.w - 320));
  if (shotComing) {
    // Dive: burst toward the ball's line to cut the shot off.
    const ty = Math.max(cy - 70, Math.min(cy + 70, ball.y));
    steer(gk, ownGoalX + (gk.team === 'foxes' ? 6 : -6), ty, CONFIG.sprintSpeed * 1.15, dt);
    gk.diving = true;
    return;
  }
  gk.diving = false;
  const trackY = cy + (ball.y - cy) * 0.32;
  const danger = Math.abs(ball.x - ownGoalX) < 380 ? 1 : 0.4;
  steer(gk, ownGoalX, trackY, speedOf(gk) * (0.7 + danger * 0.5), dt);
}

// Pick the teammate best aligned with the aim direction; the pass leads the receiver.
export function choosePassTarget(from, teammates, aim) {
  let best = null;
  let bestScore = -Infinity;
  for (const t of teammates) {
    const dx = t.x - from.x;
    const dy = t.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 560) continue;
    const align = (dx * aim.x + dy * aim.y) / d;
    if (align < 0.1) continue;
    const score = align * 2 - d / 600;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
