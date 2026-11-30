import { expect, test } from 'vitest';
import type { Match } from '../../src/engine/types';
import { createTeam } from '../../src/engine/team';
import { pass, shoot, pickAction } from '../../src/engine/actions';

// Partido mínimo de prueba: newMatch llega en Task 6.
function fixtureMatch(): Match {
  return {
    teams: [createTeam(0, '2-2-1'), createTeam(1, '2-2-1')],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
    score: [0, 0],
    clockTicks: 0,
    half: 1,
    paused: false,
    controlled: [3, 3],
  };
}

test('un pase le da velocidad a la pelota en la dirección del jugador', () => {
  const m = fixtureMatch();
  m.ball = { x: m.teams[0][3].x, y: m.teams[0][3].y, z: 0, vx: 0, vy: 0, vz: 0 };
  pass(m, m.teams[0][3]);
  expect(m.ball.vx).toBeGreaterThan(0);
});

test('un tiro del equipo 1 va hacia la izquierda', () => {
  const m = fixtureMatch();
  m.ball = { x: m.teams[1][5].x, y: m.teams[1][5].y, z: 0, vx: 0, vy: 0, vz: 0 };
  shoot(m, m.teams[1][5], 0.5);
  expect(m.ball.vx).toBeLessThan(0);
});

test('si llegan pase y tiro en el mismo frame, gana el primero', () => {
  expect(pickAction({ pass: true, shoot: true, slide: false, jump: false, header: false })).toBe('pass');
  expect(pickAction({ pass: false, shoot: false, slide: false, jump: false, header: false })).toBeNull();
});
