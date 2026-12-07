// main.js — game loop and state machine: kickoff / play / goal / fulltime.
import { CONFIG, TEAMS } from './config.js';
import { makeRng } from './random.js';
import { Input } from './input.js';
import { moveBall, movePlayer, bounceBall, checkGoal, separatePlayers, distance, clampToPitch } from './physics.js';
import { updateTeammates, updateOpponents, choosePassTarget } from './ai.js';
import { buildCrowd, drawCrowd, drawPitch, drawPlayers, drawBall, drawBanner, drawConfetti } from './render.js';
import { drawHud } from './hud.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();
const rng = makeRng(20261207);

function makePlayers() {
  const { pitch } = CONFIG;
  const roles = ['GK', 'DF_L', 'DF_R', 'MF', 'FW'];
  const nums = { GK: 1, DF_L: 2, DF_R: 3, MF: 8, FW: 9 };
  const players = [];
  for (const teamKey of ['foxes', 'herons']) {
    for (const role of roles) {
      const f = { x: role === 'GK' ? 0.05 : role.startsWith('DF') ? 0.3 : role === 'MF' ? 0.52 : 0.76, y: role === 'DF_L' ? 0.24 : role === 'DF_R' ? 0.76 : 0.5 };
      const dir = teamKey === 'foxes' ? 1 : -1;
      const x = pitch.x + (dir === 1 ? f.x : 1 - f.x) * pitch.w;
      const y = pitch.y + f.y * pitch.h;
      players.push({
        team: teamKey,
        role,
        num: nums[role],
        x,
        y,
        vx: 0,
        vy: 0,
        stamina: 100,
        calling: false,
        diving: false,
        lungeT: 0,
        tackleCd: 0,
      });
    }
  }
  return players;
}

function resetPositions(state, kickoffTeam) {
  const fresh = makePlayers();
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const f = fresh[i];
    p.x = f.x;
    p.y = f.y;
    p.vx = 0;
    p.vy = 0;
    p.calling = false;
    p.diving = false;
  }
  const { pitch } = CONFIG;
  state.ball.x = pitch.x + pitch.w / 2;
  state.ball.y = pitch.y + pitch.h / 2;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
  const fw = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  fw.x = state.ball.x - 24;
  fw.y = state.ball.y + 10;
  const mf = state.players.find((p) => p.team === kickoffTeam && p.role === 'MF');
  mf.x = state.ball.x - 60;
  mf.y = state.ball.y - 30;
  state.possession = fw;
  state.controlled = fw;
  state.aim = { x: kickoffTeam === 'foxes' ? 1 : -1, y: 0 };
}

export function createState() {
  const state = {
    rng,
    timeMs: 0,
    timeLeft: CONFIG.matchSeconds,
    half: 1,
    phase: 'kickoff',
    kickoffT: 0,
    goalT: 0,
    score: { foxes: 0, herons: 0 },
    stats: {
      shotsOnTarget: { foxes: 0, herons: 0 },
      passes: { foxes: 0, herons: 0 },
      tackles: { foxes: 0, herons: 0 },
    },
    players: makePlayers(),
    ball: { x: 640, y: 360, z: 0, vx: 0, vy: 0, vz: 0, trail: [] },
    possession: null,
    controlled: null,
    aim: { x: 1, y: 0 },
    power: 0,
    charging: false,
    crowdExcite: 0,
    crowd: buildCrowd(rng),
    confetti: [],
    banner: '',
    bannerSub: '',
    objective: 'Win the kick-off — pass out of defence (Space)',
    teamStamina: { foxes: 100, herons: 100 },
  };
  resetPositions(state, 'foxes');
  state.phase = 'kickoff';
  return state;
}

const state = createState();
window.GAME = state; // exposed for play-testing and debugging

function teamStaminaUpdate(state) {
  for (const key of ['foxes', 'herons']) {
    const team = state.players.filter((p) => p.team === key);
    state.teamStamina[key] = Math.round(team.reduce((s, p) => s + p.stamina, 0) / team.length);
  }
}

function switchControlToNearest(state) {
  const ball = state.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'foxes' || p.role === 'GK') continue;
    const d = distance(p, ball);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) state.controlled = best;
}

function doPass(state) {
  const from = state.possession;
  if (!from || from.team !== 'foxes') return;
  const teammates = state.players.filter((p) => p.team === 'foxes' && p !== from);
  const target = choosePassTarget(from, teammates, state.aim);
  if (!target) return;
  // Lead the receiver: aim where they will be, not where they are.
  const leadX = target.x + target.vx * 0.35 + (target.x - from.x) * 0.08;
  const leadY = target.y + target.vy * 0.35 + (target.y - from.y) * 0.08;
  const dx = leadX - state.ball.x;
  const dy = leadY - state.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(CONFIG.passSpeed, 380 + d * 0.9);
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = 0;
  state.passTarget = target;
  state.possession = null;
  state.controlled = target;
  sounds.kick(0.4);
}

function doShoot(state, power) {
  const from = state.possession;
  if (!from || from.team !== 'foxes') return;
  const { pitch } = CONFIG;
  const goalX = pitch.x + pitch.w + 10;
  const cy = pitch.y + pitch.h / 2;
  // Aim at the cursor when it is past halfway, else at the far post.
  const mx = input.mouse.x;
  const my = input.mouse.y;
  const tx = mx > pitch.x + pitch.w * 0.55 ? Math.max(goalX - 20, Math.min(goalX, mx)) : goalX;
  const ty = mx > pitch.x + pitch.w * 0.55 ? Math.max(cy - 44, Math.min(cy + 44, my)) : cy + (from.y < cy ? -34 : 34);
  const dx = tx - state.ball.x;
  const dy = ty - state.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = CONFIG.shotMinSpeed + (CONFIG.shotMaxSpeed - CONFIG.shotMinSpeed) * power;
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = 180 + power * 320; // shots rise, then dip
  state.possession = null;
  state.shotByFoxes = true;
  state.stats.shotsOnTarget.foxes += 1;
  sounds.kick(0.5 + power * 0.5);
}

function doTackle(state) {
  const c = state.controlled;
  if (!c || c.tackleCd > 0) return;
  c.tackleCd = CONFIG.tackleCooldown;
  c.lungeT = 0.28;
  const dir = state.aim;
  c.vx += dir.x * 520;
  c.vy += dir.y * 520;
  const carrier = state.possession;
  if (carrier && carrier.team === 'herons' && distance(c, carrier) < CONFIG.tackleRange + 26) {
    state.possession = c;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.stats.tackles.foxes += 1;
    sounds.kick(0.6);
  }
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.phase = 'goal';
  state.goalT = 0;
  state.banner = 'GOAL!';
  state.bannerSub = scoringTeam === 'foxes' ? 'Ember Foxes strike!' : 'Tide Herons strike!';
  state.crowdExcite = 1;
  state.possession = null;
  // Freeze the ball in the net so the celebration reads: it stays where it crossed.
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.confetti = [];
  const colors = ['#ffd166', '#ff7a1a', '#0fb5a8', '#ffffff', '#e63946'];
  for (let i = 0; i < 140; i++) {
    state.confetti.push({
      x: 200 + rng.next() * 880,
      y: 100 + rng.next() * 180,
      vy: 40 + rng.next() * 90,
      rot: rng.next() * Math.PI,
      color: colors[i % colors.length],
    });
  }
  sounds.cheer(3);
  sounds.whistle(1);
  state.objective = scoringTeam === 'foxes' ? 'You scored! Kick off again after the whistle' : 'Conceded — win it back from kick-off';
}

function updateControlled(state, dt) {
  const c = state.controlled;
  if (!c) return;
  const mv = input.moveVector();
  const sprinting = (input.down('Shift') || input.down('shift')) && (mv.x !== 0 || mv.y !== 0);
  if (sprinting && c.stamina > 0) {
    c.stamina = Math.max(0, c.stamina - CONFIG.sprintDrain * dt);
  } else {
    c.stamina = Math.min(100, c.stamina + CONFIG.staminaRegen * dt);
  }
  const speed = (sprinting && c.stamina > 0 ? CONFIG.sprintSpeed : CONFIG.walkSpeed) * (c.stamina < 30 ? CONFIG.tiredSpeedFactor : 1);
  c.vx += mv.x * speed * dt * 7;
  c.vy += mv.y * speed * dt * 7;
  if (mv.x !== 0 || mv.y !== 0) state.aim = { x: mv.x, y: mv.y };
  // Aim follows the mouse when the pointer is far from the player.
  const mdx = input.mouse.x - c.x;
  const mdy = input.mouse.y - c.y;
  if (Math.hypot(mdx, mdy) > 130) {
    const d = Math.hypot(mdx, mdy);
    state.aim = { x: mdx / d, y: mdy / d };
  }
  if (c.tackleCd > 0) c.tackleCd -= dt;
  if (c.lungeT > 0) c.lungeT -= dt;
  // Pass.
  if ((input.wasPressed(' ') || input.wasPressed('x')) && state.possession === c) doPass(state);
  // Shoot: hold C or mouse to charge, release to shoot.
  if ((input.down('c') || input.mouse.down) && state.possession === c) {
    state.charging = true;
    state.power = Math.min(1, state.power + dt * 1.4);
  } else if (state.charging && state.possession === c) {
    doShoot(state, Math.max(0.25, state.power));
    state.charging = false;
    state.power = 0;
  } else if (!input.down('c') && !input.mouse.down) {
    state.charging = false;
    state.power = 0;
  }
  // Tackle: S key or right mouse button.
  if ((input.wasPressed('s') || input.mouse.rightClicked) && state.possession !== c) doTackle(state);
  // Switch control with Tab.
  if (input.wasPressed('Tab')) switchControlToNearest(state);
}

function updatePossession(state) {
  const ball = state.ball;
  if (state.possession) {
    const carrier = state.possession;
    ball.x = carrier.x + state.aim.x * 20;
    ball.y = carrier.y + state.aim.y * 20 + 4;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
    return;
  }
  if (ball.z > 2) return; // airborne ball cannot be trapped
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of state.players) {
    if (distance(p, ball) < CONFIG.playerRadius + CONFIG.ballRadius + 2 && speed < 420) {
      state.possession = p;
      if (p.team === 'foxes' && p.role !== 'GK') state.controlled = p;
      if (state.passTarget === p) {
        state.stats.passes.foxes += 1;
        state.passTarget = null;
      }
      break;
    }
  }
}

function updateHeronsWithBall(state, dt) {
  // Simple Heron ball-carrying: dribble toward the Foxes goal, shoot when close.
  const carrier = state.possession;
  if (!carrier || carrier.team !== 'herons') return;
  const { pitch } = CONFIG;
  const goalX = pitch.x;
  const cy = pitch.y + pitch.h / 2;
  const dx = goalX - carrier.x;
  const dy = cy - carrier.y;
  const d = Math.hypot(dx, dy) || 1;
  carrier.vx += (dx / d) * CONFIG.walkSpeed * dt * 5;
  carrier.vy += (dy / d) * CONFIG.walkSpeed * dt * 5;
  if (carrier.x < pitch.x + 220 && Math.abs(carrier.y - cy) < 90) {
    const sd = Math.hypot(goalX - state.ball.x, cy - state.ball.y) || 1;
    state.ball.vx = ((goalX - state.ball.x) / sd) * 780;
    state.ball.vy = ((cy - state.ball.y) / sd) * 780;
    state.ball.vz = 200;
    state.possession = null;
    state.stats.shotsOnTarget.herons += 1;
    sounds.kick(0.7);
  }
}

function update(state, dt) {
  state.timeMs += dt * 1000;
  if (state.crowdExcite > 0) state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.25);
  for (const c of state.confetti) {
    c.y += c.vy * dt;
    c.rot += dt * 2;
  }
  state.confetti = state.confetti.filter((c) => c.y < 720);
  if (state.phase === 'kickoff') {
    state.kickoffT += dt;
    if (state.kickoffT > 1.2) {
      state.phase = 'play';
      state.kickoffT = 0;
      sounds.whistle(1);
    }
    return;
  }
  if (state.phase === 'goal') {
    state.goalT += dt;
    moveBall(state.ball, dt);
    bounceBall(state.ball);
    if (state.goalT > CONFIG.goalCelebrateSeconds) {
      const conceding = state.bannerSub.includes('Herons') ? 'herons' : 'foxes';
      resetPositions(state, conceding === 'foxes' ? 'herons' : 'foxes');
      state.phase = 'kickoff';
      state.banner = '';
      sounds.whistle(1);
    }
    return;
  }
  if (state.phase === 'fulltime') {
    if (input.wasPressed('r')) {
      const fresh = createState();
      Object.assign(state, fresh);
      state.phase = 'kickoff';
    }
    return;
  }
  // phase === 'play'
  state.timeLeft -= dt;
  if (state.timeLeft <= 90 && state.half === 1) state.half = 2;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'fulltime';
    state.banner = '';
    state.crowdExcite = 0.5;
    sounds.whistle(3);
    state.objective = 'Full time — press R to play again';
    return;
  }
  updateControlled(state, dt);
  updateTeammates(state, dt);
  updateOpponents(state, dt);
  updateHeronsWithBall(state, dt);
  for (const p of state.players) {
    movePlayer(p, dt);
    if (p !== state.controlled) {
      p.stamina = Math.min(100, p.stamina + CONFIG.staminaRegen * 0.5 * dt);
    }
  }
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) separatePlayers(state.players[i], state.players[j]);
  }
  if (!state.possession) {
    moveBall(state.ball, dt);
    bounceBall(state.ball);
    const scorer = checkGoal(state.ball);
    if (scorer) {
      onGoal(state, scorer);
      return;
    }
  }
  updatePossession(state);
  teamStaminaUpdate(state);
}

function render(state) {
  ctx.clearRect(0, 0, 1280, 720);
  drawPitch(ctx);
  drawCrowd(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  drawBanner(ctx, state);
  drawHud(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  render(state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Deterministic screenshot scenes: ?shot=kickoff|play|goal|fulltime.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  applyShot(state, shot);
  render(state);
  // Freeze staged scenes: no loop, no clock.
  window.GAME.shot = shot;
} else {
  requestAnimationFrame(frame);
}
