import { expect, test } from 'vitest';
import { createTeam } from '../../src/engine/team';
import { updateGoalkeeper, catchOrDeflect } from '../../src/engine/goalkeeper';

test('el arquero se queda sobre la línea de su arco y sigue la pelota en Y', () => {
  const gk = createTeam(0, '2-2-1')[0];
  const next = updateGoalkeeper(gk, { x: 300, y: 40, z: 0, vx: 0, vy: 0, vz: 0 }, 40);
  expect(next.x).toBe(40);
  expect(next.y).toBeLessThan(gk.y);
});

test('catchOrDeflect atrapa una pelota baja que llega al arquero', () => {
  const gk = createTeam(0, '2-2-1')[0];
  const r = catchOrDeflect(gk, { x: gk.x + 4, y: gk.y, z: 2, vx: -3, vy: 0, vz: 0 });
  expect(r).toBe('catch');
});
