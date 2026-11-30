import type { InputFrame, Match, Player } from './types';
import { FIELD } from './field';

const KICK_RANGE = 14;

function neutral(): InputFrame {
  return { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };
}

function sign(v: number): -1 | 0 | 1 {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

// Sólo un jugador de campo por equipo persigue la pelota: el más cercano.
function chaserId(m: Match, team: 0 | 1): string {
  const ball = m.ball;
  let best = m.teams[team].find((p) => p.role !== 'GK');
  let bestD = Infinity;
  for (const p of m.teams[team]) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ? best.id : '';
}

export function decide(m: Match, p: Player): InputFrame {
  const input = neutral();
  if (p.role === 'GK' || chaserId(m, p.team) !== p.id) return input;
  input.dx = sign(m.ball.x - p.x);
  input.dy = sign(m.ball.y - p.y);
  const dist = Math.hypot(m.ball.x - p.x, m.ball.y - p.y);
  if (dist <= KICK_RANGE) {
    const attacking = p.team === 0 ? p.x > FIELD.width * 0.6 : p.x < FIELD.width * 0.4;
    input.shoot = attacking;
    input.pass = !attacking;
  }
  return input;
}
