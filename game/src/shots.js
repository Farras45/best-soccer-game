// shots.js — deterministic ?shot= scene staging for screenshots.
import { CONFIG } from './config.js';

export function applyShot(state, name) {
  const { pitch } = CONFIG;
  const cy = pitch.y + pitch.h / 2;
  if (name === 'kickoff') {
    state.phase = 'kickoff';
    state.timeLeft = 180;
    state.banner = '';
    return;
  }
  if (name === 'play') {
    state.phase = 'play';
    state.timeLeft = 137;
    state.score.foxes = 1;
    state.stats.shotsOnTarget.foxes = 2;
    state.stats.passes.foxes = 4;
    // Mid-play: Foxes midfielder carries the ball up the right wing, trail behind.
    const carrier = state.players.find((p) => p.team === 'foxes' && p.role === 'MF');
    carrier.x = pitch.x + pitch.w * 0.58;
    carrier.y = cy - 120;
    state.controlled = carrier;
    state.possession = carrier;
    state.ball.x = carrier.x + 22;
    state.ball.y = carrier.y + 8;
    state.ball.vx = 420;
    state.ball.vy = 60;
    state.ball.trail = [
      { x: state.ball.x - 20, y: state.ball.y - 4 },
      { x: state.ball.x - 40, y: state.ball.y - 8 },
      { x: state.ball.x - 60, y: state.ball.y - 12 },
      { x: state.ball.x - 80, y: state.ball.y - 16 },
      { x: state.ball.x - 100, y: state.ball.y - 20 },
    ];
    const fw = state.players.find((p) => p.team === 'foxes' && p.role === 'FW');
    fw.x = pitch.x + pitch.w * 0.78;
    fw.y = cy + 90;
    fw.calling = true;
    const presser = state.players.find((p) => p.team === 'herons' && p.role === 'MF');
    presser.x = carrier.x - 55;
    presser.y = carrier.y + 30;
    state.objective = 'Feed the striker — pass to #9 (Space)';
    return;
  }
  if (name === 'goal') {
    state.phase = 'goal';
    state.timeLeft = 121;
    state.score.foxes = 1;
    state.stats.shotsOnTarget.foxes = 3;
    state.banner = 'GOAL!';
    state.bannerSub = 'Ember Foxes strike — #9 finishes the move!';
    state.crowdExcite = 1;
    state.goalT = 0;
    // Ball in the Herons' net, high and dropping.
    state.ball.x = pitch.x + pitch.w + 18;
    state.ball.y = cy - 12;
    state.ball.z = 26;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.trail = [
      { x: pitch.x + pitch.w - 30, y: cy - 8 },
      { x: pitch.x + pitch.w - 70, y: cy - 4 },
      { x: pitch.x + pitch.w - 110, y: cy },
    ];
    const scorer = state.players.find((p) => p.team === 'foxes' && p.role === 'FW');
    scorer.x = pitch.x + pitch.w - 150;
    scorer.y = cy - 40;
    state.controlled = scorer;
    state.possession = null;
    const gk = state.players.find((p) => p.team === 'herons' && p.role === 'GK');
    gk.x = pitch.x + pitch.w - 30;
    gk.y = cy + 55;
    gk.diving = true;
    state.confetti = [];
    const colors = ['#ffd166', '#ff7a1a', '#0fb5a8', '#fff', '#e63946'];
    for (let i = 0; i < 140; i++) {
      state.confetti.push({
        x: 200 + state.rng.next() * 880,
        y: 100 + state.rng.next() * 180,
        vy: 40 + state.rng.next() * 90,
        rot: state.rng.next() * Math.PI,
        color: colors[i % colors.length],
      });
    }
    state.objective = 'Celebrate — kick off again after the whistle';
    return;
  }
  if (name === 'fulltime') {
    state.phase = 'fulltime';
    state.timeLeft = 0;
    state.half = 2;
    state.score.foxes = 2;
    state.score.herons = 1;
    state.stats.shotsOnTarget.foxes = 5;
    state.stats.shotsOnTarget.herons = 3;
    state.stats.passes.foxes = 14;
    state.stats.passes.herons = 11;
    state.stats.tackles.foxes = 6;
    state.ball.x = pitch.x + pitch.w / 2;
    state.ball.y = cy;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.banner = '';
    state.crowdExcite = 0.4;
    state.objective = 'Full time — press R to play again';
  }
}
