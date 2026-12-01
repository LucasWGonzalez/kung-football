import { expect, test } from 'vitest';
import { stepBall } from '../../src/engine/ball';

test('la pelota rebota en el lateral y no sale', () => {
  const b = stepBall({ x: 2, y: 20, z: 0, vx: -5, vy: 0, vz: 0 });
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.vx).toBeGreaterThan(0);
});

test('la pelota sale por la boca del arco', () => {
  const b = stepBall({ x: 2, y: 115, z: 0, vx: -5, vy: 0, vz: 0 });
  expect(b.x).toBeLessThan(0);
});

test('la pelota no sale por el fondo fuera del arco', () => {
  const b = stepBall({ x: 400, y: 228, z: 0, vx: 0, vy: 5, vz: 0 });
  expect(b.y).toBeLessThanOrEqual(230);
});

test('la gravedad y el piso devuelven la pelota al suelo', () => {
  const b = stepBall({ x: 100, y: 100, z: 10, vx: 0, vy: 0, vz: 0 });
  expect(b.z).toBeLessThan(10);
  expect(b.z).toBeGreaterThanOrEqual(0);
});

test('una pelota alta que pasa sobre el arco no sale del campo', () => {
  let b = { x: 778, y: 115, z: 30, vx: 3, vy: 0, vz: 0 };
  for (let i = 0; i < 600; i++) b = stepBall(b);
  expect(b.x).toBeLessThanOrEqual(780);
  expect(b.x).toBeGreaterThanOrEqual(0);
});
