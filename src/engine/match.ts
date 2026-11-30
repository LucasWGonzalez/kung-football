import type { InputFrame, Match } from './types';
import { createTeam } from './team';
import { stepBall } from './ball';
import { FIELD, inGoalMouth } from './field';

export const HALF_TICKS = 2 * 60 * 60; // 2 minutos a 60 Hz

export function newMatch(): Match {
  return {
    teams: [createTeam(0, '2-2-1'), createTeam(1, '2-2-1')],
    ball: { x: FIELD.width / 2, y: FIELD.height / 2, z: 0, vx: 0, vy: 0, vz: 0 },
    score: [0, 0],
    clockTicks: 0,
    half: 1,
    paused: false,
    controlled: [3, 3],
  };
}

function resetBall(m: Match): void {
  m.ball = { x: FIELD.width / 2, y: FIELD.height / 2, z: 0, vx: 0, vy: 0, vz: 0 };
}

// Un solo paso de simulación por llamada. El tiempo real perdido en una pestaña
// en segundo plano nunca se recupera: el que llama al bucle acumula, con tope.
export function tick(m: Match, _input: InputFrame): Match {
  if (m.paused || m.half === 'end') return m;
  m.clockTicks += 1;
  m.ball = stepBall(m.ball);

  if (m.ball.x < 0 && inGoalMouth(m.ball.y)) {
    m.score[1] += 1;
    resetBall(m);
  } else if (m.ball.x > FIELD.width && inGoalMouth(m.ball.y)) {
    m.score[0] += 1;
    resetBall(m);
  }

  if (m.clockTicks >= HALF_TICKS) {
    if (m.half === 1) {
      m.half = 2;
      m.clockTicks = 0;
    } else {
      m.half = 'end';
    }
  }
  return m;
}
