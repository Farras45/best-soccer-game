// hud.js — scoreboard, clock, stamina, objectives, power meter and objective line.
import { CONFIG, OBJECTIVES } from './config.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,18,28,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function staminaBar(ctx, x, y, w, value, label, color) {
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, (w * Math.max(0, value)) / 100, 8);
}

export function drawHud(ctx, state) {
  const { pitch } = CONFIG;
  ctx.textBaseline = 'alphabetic';
  // Scoreboard, top centre.
  panel(ctx, 470, 8, 340, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('FOX', 520, 30);
  ctx.fillStyle = '#0fb5a8';
  ctx.fillText('HER', 760, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${state.score.foxes} — ${state.score.herons}`, 640, 33);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${fmtClock(state.timeLeft)}  ·  ${state.half === 1 ? '1ST HALF' : '2ND HALF'}`, 640, 56);
  // Controlled player + formation chip.
  const c = state.controlled;
  panel(ctx, 470, 70, 340, 24);
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`You: #${c.num} ${c.role}  ·  5v5  ·  ${c.team === 'foxes' ? 'Ember Foxes' : 'Tide Herons'}`, 640, 87);
  // Team stamina bars, top left under the stands.
  panel(ctx, 12, 8, 210, 58);
  staminaBar(ctx, 24, 28, 186, state.teamStamina.foxes, 'FOX STAMINA', '#ff7a1a');
  staminaBar(ctx, 24, 52, 186, state.teamStamina.herons, 'HER STAMINA', '#0fb5a8');
  // MATCH GOALS checklist, top right.
  panel(ctx, 1058, 8, 210, 96);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MATCH GOALS', 1070, 26);
  ctx.font = '13px system-ui, sans-serif';
  OBJECTIVES.forEach((o, i) => {
    const done = o.done(state);
    ctx.fillStyle = done ? '#7CFC66' : '#fff';
    ctx.fillText(`${done ? '✓' : '○'} ${o.label}`, 1070, 48 + i * 18);
  });
  // Objective line, bottom left.
  panel(ctx, 12, 676, 470, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`OBJECTIVE: ${state.objective}`, 24, 697);
  // Controls reminder, bottom right.
  panel(ctx, 900, 676, 368, 32);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Space pass · C/click shoot · Shift sprint · S tackle', 1256, 697);
  ctx.textAlign = 'left';
  // Shot / power meter, bottom centre — visible while charging, faint otherwise.
  const charging = state.charging;
  panel(ctx, 520, 676, 240, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SHOT POWER', 532, 697);
  const pw = 120;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(628, 686, pw, 10);
  const frac = charging ? state.power : 0;
  ctx.fillStyle = frac < 0.5 ? '#7CFC66' : frac < 0.8 ? '#ffd166' : '#ff5d5d';
  ctx.fillRect(628, 686, pw * frac, 10);
  // Hint when the ball is loose near the player.
  if (state.phase === 'play' && !state.possession) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Loose ball — run into it to take control', 640, pitch.y + pitch.h + 22);
  }
}
