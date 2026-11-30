import { expect, test } from 'vitest';
import { followBall } from '../../src/render/camera';
import { FIELD } from '../../src/engine/field';

const VIEW_W = 288;
const VIEW_H = 162;
const ball = (x: number, y: number) => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0 });

test('la cámara nunca deja ver fuera de la cancha', () => {
  const left = followBall({ x: 0, y: 0 }, ball(0, 0), VIEW_W, VIEW_H);
  const right = followBall({ x: 0, y: 0 }, ball(FIELD.width, FIELD.height), VIEW_W, VIEW_H);
  expect(left.x).toBeGreaterThanOrEqual(0);
  expect(right.x + VIEW_W).toBeLessThanOrEqual(FIELD.width);
  expect(right.y + VIEW_H).toBeLessThanOrEqual(FIELD.height);
});

test('la vista es menor que la cancha, así que la cancha nunca se ve completa', () => {
  expect(VIEW_W).toBeLessThan(FIELD.width);
  expect(VIEW_H).toBeLessThan(FIELD.height);
});
