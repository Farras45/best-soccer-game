// render.js — pitch, players, ball, crowd, banners and confetti. All canvas-drawn art.
import { CONFIG, TEAMS } from './config.js';

export function buildCrowd(rng) {
  const dots = [];
  const colors = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#a8dadc', '#e63946', '#ffffff'];
  // Stands ring the pitch on all four sides.
  for (let x = 30; x < 1250; x += 14) {
    for (const y of [22, 44, 66, 700 - 22, 700 - 44, 700 - 66]) {
      dots.push({ x: x + rng.range(-4, 4), y: y + rng.range(-3, 3), c: colors[Math.floor(rng.next() * colors.length)], base: rng.range(0, Math.PI * 2) });
    }
  }
  for (let y = 110; y < 620; y += 14) {
    for (const x of [22, 44, 66, 1258, 1236, 1214]) {
      dots.push({ x: x + rng.range(-3, 3), y: y + rng.range(-4, 4), c: colors[Math.floor(rng.next() * colors.length)], base: rng.range(0, Math.PI * 2) });
    }
  }
  return dots;
}

export function drawCrowd(ctx, state) {
  const t = state.timeMs / 1000;
  const excite = state.crowdExcite;
  for (const d of state.crowd) {
    const jump = excite > 0.05 ? Math.abs(Math.sin(t * 9 + d.base)) * 9 * excite : Math.sin(t * 2 + d.base) * 1.2;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (excite > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE CROWD IS ON ITS FEET!', 346, 36);
  }
}

export function drawPitch(ctx) {
  const { pitch, goalDepth, goalHalf } = CONFIG;
  // Stands backdrop.
  ctx.fillStyle = '#1d2b3a';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#24384c';
  ctx.fillRect(10, 10, 1260, 76);
  ctx.fillRect(10, 634, 1260, 76);
  ctx.fillRect(10, 86, 76, 548);
  ctx.fillRect(1194, 86, 76, 548);
  // Mowing stripes.
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    ctx.fillRect(pitch.x + (i * pitch.w) / 8, pitch.y, pitch.w / 8, pitch.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pitch.x, pitch.y, pitch.w, pitch.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(pitch.x + pitch.w / 2, pitch.y);
  ctx.lineTo(pitch.x + pitch.w / 2, pitch.y + pitch.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots, corner arcs.
  for (const left of [true, false]) {
    const bx = left ? pitch.x : pitch.x + pitch.w;
    const dir = left ? 1 : -1;
    ctx.strokeRect(left ? pitch.x : pitch.x + pitch.w - 148, pitch.y + 108, 148, pitch.h - 216);
    ctx.strokeRect(left ? pitch.x : pitch.x + pitch.w - 62, pitch.y + 196, 62, pitch.h - 392);
    ctx.beginPath();
    ctx.arc(bx + dir * 108, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(bx + dir * 108, pitch.y + pitch.h / 2, 62, left ? -Math.PI / 3 : Math.PI - Math.PI / 3, left ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    for (const cy of [pitch.y, pitch.y + pitch.h]) {
      ctx.beginPath();
      ctx.arc(bx, cy, 14, left ? -Math.PI / 2 : 0, left ? 0 : Math.PI / 2);
      ctx.stroke();
    }
  }
  // Goals: white frame + net.
  for (const left of [true, false]) {
    const gx = left ? pitch.x - goalDepth : pitch.x + pitch.w;
    const cy = pitch.y + pitch.h / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * goalDepth) / 5, cy - goalHalf);
      ctx.lineTo(gx + (i * goalDepth) / 5, cy + goalHalf);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - goalHalf + (i * goalHalf * 2) / 8);
      ctx.lineTo(gx + goalDepth, cy - goalHalf + (i * goalHalf * 2) / 8);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, state) {
  const team = TEAMS[p.team];
  const isControlled = p === state.controlled;
  // Controlled-player ring + aim arrow.
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CONFIG.playerRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
    const aim = state.aim;
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + aim.x * 34, p.y + aim.y * 34);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: kit circle with trim ring and number.
  ctx.fillStyle = p.role === 'GK' ? team.gkKit : team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, CONFIG.playerRadius - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.role === 'GK' ? '#222' : '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Role tag above GK.
  if (p.role === 'GK') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 12, p.y - 30, 24, 13);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('GK', p.x, p.y - 23);
  }
  // "Calling for the ball" bubble.
  if (p.calling) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(p.x + 16, p.y - 22, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d90429';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('!', p.x + 16, p.y - 22);
  }
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + 20, w, 6);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC66' : '#ff5d5d';
    ctx.fillRect(p.x - w / 2, p.y + 20, (w * p.stamina) / 100, 6);
  }
  // Tackle lunge flash.
  if (p.lungeT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CONFIG.playerRadius + 10 - p.lungeT * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawPlayers(ctx, state) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state);
}

export function drawBall(ctx, state) {
  const ball = state.ball;
  // Motion trail.
  for (let i = ball.trail.length - 1; i >= 0; i--) {
    const t = ball.trail[i];
    const alpha = (1 - i / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 7 - (i / ball.trail.length) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the ball rises.
  const shrink = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 8, 10 * shrink, 4 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with black patches, drawn above its shadow by height z.
  const by = ball.y - ball.z;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ball.x, by, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, by + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBanner(ctx, state) {
  if (state.phase === 'goal' && state.banner) {
    const pulse = 1 + Math.sin(state.timeMs / 130) * 0.05;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-260, -52, 520, 104);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, 0, -4);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(state.bannerSub || '', 0, 36);
    ctx.restore();
  }
  if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(340, 180, 600, 330);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.strokeRect(340, 180, 600, 330);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', 640, 232);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`Ember Foxes ${state.score.foxes} — ${state.score.herons} Tide Herons`, 640, 288);
    ctx.font = '20px system-ui, sans-serif';
    const winner = state.score.foxes > state.score.herons ? 'EMBER FOXES WIN THE STREET CUP!' : state.score.foxes < state.score.herons ? 'TIDE HERONS WIN THE STREET CUP!' : 'A DRAW — THE CUP IS SHARED!';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(winner, 640, 326);
    ctx.fillStyle = '#fff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Shots on target  FOX ${state.stats.shotsOnTarget.foxes} — ${state.stats.shotsOnTarget.herons} HER`, 640, 372);
    ctx.fillText(`Passes  FOX ${state.stats.passes.foxes} — ${state.stats.passes.herons} HER`, 640, 400);
    ctx.fillText(`Tackles won  FOX ${state.stats.tackles.foxes}`, 640, 428);
    ctx.fillStyle = '#b8fff4';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Press R to play again', 640, 474);
  }
  if (state.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(340, 290, 600, 84);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STREET CUP FINAL — KICK OFF!', 640, 322);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('WASD move · Space pass · C / click shoot · Shift sprint · S tackle', 640, 350);
  }
}

export function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
