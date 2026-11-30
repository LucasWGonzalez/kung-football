import { expect, test } from 'vitest';
import { createTeam, movePlayer } from '../../src/engine/team';

test('cada equipo tiene 6 jugadores con 1 arquero', () => {
  const t = createTeam(0, '2-2-1');
  expect(t).toHaveLength(6);
  expect(t.filter((p) => p.role === 'GK')).toHaveLength(1);
});

test('movePlayer acelera en la dirección pedida y respeta el tope', () => {
  let p = createTeam(0, '2-2-1')[3];
  for (let i = 0; i < 100; i++) p = movePlayer(p, 1, 0);
  expect(p.vx).toBeGreaterThan(0);
  expect(p.vx).toBeLessThanOrEqual(2);
  expect(p.facing).toBe('R');
});
