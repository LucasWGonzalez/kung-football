import { expect, test } from 'vitest';
import { newMatch, tick } from '../../src/engine/match';
import { decide } from '../../src/engine/ai';
import { movePlayer } from '../../src/engine/team';
import { pass, shoot } from '../../src/engine/actions';

test('el jugador más cercano a la pelota corre hacia ella', () => {
  const m = newMatch();
  const p = m.teams[0][1]; // (150, 80)
  m.ball = { x: p.x + 30, y: p.y, z: 0, vx: 0, vy: 0, vz: 0 };
  const input = decide(m, p);
  expect(input.dx).toBe(1);
  expect(input.dy).toBe(0);
});

test('dos minutos de IA contra IA no producen NaN', () => {
  const m = newMatch();
  for (let t = 0; t < 2 * 60 * 60; t++) {
    for (const team of m.teams) {
      for (let i = 0; i < team.length; i++) {
        const p = team[i];
        const input = decide(m, p);
        team[i] = movePlayer(p, input.dx, input.dy);
        if (input.shoot) shoot(m, team[i], 0.6);
        else if (input.pass) pass(m, team[i]);
      }
    }
    tick(m, decide(m, m.teams[0][0]));
  }
  const all = [...m.teams[0], ...m.teams[1]];
  for (const p of all) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
  expect(Number.isFinite(m.ball.x) && Number.isFinite(m.ball.y)).toBe(true);
});
