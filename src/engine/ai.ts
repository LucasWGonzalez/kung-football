import type { InputFrame, Match, Player } from './types';
import { FIELD } from './field';
import { createTeam } from './team';

const KICK_RANGE = 14;
const HOME_DEADZONE = 6;
// Cuánto se corre la zona de cada jugador siguiendo a la pelota (0 = sin cambio).
const SHIFT_X = 0.4;
const SHIFT_Y = 0.6;

function neutral(): InputFrame {
  return { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };
}

function sign(v: number): -1 | 0 | 1 {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

// Sólo un jugador de campo por equipo persigue la pelota: el más cercano.
function chaserId(m: Match, team: 0 | 1): string {
  const ball = m.ball;
  let best: Player | undefined;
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

// Zona de cada jugador: su posición inicial corrida hacia donde está la pelota.
function homeOf(m: Match, p: Player): { x: number; y: number } {
  const index = Number(p.id.split('-')[1]);
  const base = createTeam(p.team, '2-2-1')[index];
  const x = base.x + (m.ball.x - FIELD.width / 2) * SHIFT_X;
  const y = base.y + (m.ball.y - FIELD.height / 2) * SHIFT_Y;
  return {
    x: Math.max(10, Math.min(FIELD.width - 10, x)),
    y: Math.max(10, Math.min(FIELD.height - 10, y)),
  };
}

export function decide(m: Match, p: Player): InputFrame {
  const input = neutral();
  if (p.role === 'GK') return input;
  if (chaserId(m, p.team) === p.id) {
    input.dx = sign(m.ball.x - p.x);
    input.dy = sign(m.ball.y - p.y);
    const dist = Math.hypot(m.ball.x - p.x, m.ball.y - p.y);
    if (dist <= KICK_RANGE && p.busy === 0) {
      const attacking = p.team === 0 ? p.x > FIELD.width * 0.6 : p.x < FIELD.width * 0.4;
      input.shoot = attacking;
      input.pass = !attacking;
    }
    return input;
  }
  // Sin pelota: vuelve a su zona.
  const home = homeOf(m, p);
  const dxh = home.x - p.x;
  const dyh = home.y - p.y;
  if (Math.abs(dxh) > HOME_DEADZONE) input.dx = sign(dxh);
  if (Math.abs(dyh) > HOME_DEADZONE) input.dy = sign(dyh);
  return input;
}
