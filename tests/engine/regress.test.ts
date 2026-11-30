import { expect, test } from 'vitest';
import { movePlayer } from '../../src/engine/team';
import { createTeam } from '../../src/engine/team';
import { stepPlayers } from '../../src/engine/step';
import { newMatch } from '../../src/engine/match';
import { FIELD } from '../../src/engine/field';

test('un jugador sin entrada frena y queda dentro de la cancha', () => {
  let p = createTeam(0, '2-2-1')[3];
  for (let i = 0; i < 10; i++) p = movePlayer(p, 1, 0);
  for (let i = 0; i < 60; i++) p = movePlayer(p, 0, 0);
  expect(Math.abs(p.vx)).toBeLessThan(0.05);
  expect(p.x).toBeGreaterThanOrEqual(0);
  expect(p.x).toBeLessThanOrEqual(FIELD.width);
});

test('el arquero detiene una pelota baja que llega a él', () => {
  const m = newMatch();
  m.ball = { x: 45, y: 115, z: 0, vx: -3, vy: 0, vz: 0 };
  stepPlayers(m);
  expect(m.ball.vx).toBe(0);
});

test('pasar o tirar lejos de la pelota no la mueve', async () => {
  const { pass, shoot } = await import('../../src/engine/actions');
  const m = newMatch();
  m.ball = { x: 700, y: 20, z: 0, vx: 0, vy: 0, vz: 0 };
  pass(m, m.teams[0][1]);
  shoot(m, m.teams[0][1], 1);
  expect(m.ball.x).toBe(700);
  expect(m.ball.vx).toBe(0);
});
