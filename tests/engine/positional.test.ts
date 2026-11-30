import { expect, test } from 'vitest';
import { newMatch } from '../../src/engine/match';
import { decide } from '../../src/engine/ai';

test('un defensor que no persigue la pelota se corre hacia el lado donde está', () => {
  const m = newMatch();
  m.ball = { x: 100, y: 115, z: 0, vx: 0, vy: 0, vz: 0 };
  const defender = m.teams[1][1]; // DEF del equipo 1, en x=630
  expect(decide(m, defender).dx).toBe(-1);
});

test('los jugadores sin pelota no quedan quietos en su posición inicial', () => {
  const m = newMatch();
  m.ball = { x: 300, y: 60, z: 0, vx: 0, vy: 0, vz: 0 };
  const moving = m.teams[0].filter((p) => p.role !== 'GK' && decide(m, p).dx !== 0 || decide(m, p).dy !== 0);
  expect(moving.length).toBeGreaterThanOrEqual(3);
});
