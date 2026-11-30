import { expect, test } from 'vitest';
import { followBall } from '../../src/render/camera';
import { FIELD } from '../../src/engine/field';

// Vista de 288×162 (escala 16:9 de la cancha), que se reescala al alto de la ventana.
test('con la pelota en el centro, la pelota queda dentro de la vista', () => {
  const b = { x: FIELD.width / 2, y: FIELD.height / 2, z: 0, vx: 0, vy: 0, vz: 0 };
  const cam = followBall({ x: 0, y: 0 }, b, 288, 162);
  const sx = b.x - cam.x;
  const sy = b.y - cam.y;
  expect(sx).toBeGreaterThanOrEqual(0);
  expect(sx).toBeLessThanOrEqual(288);
  expect(sy).toBeGreaterThanOrEqual(0);
  expect(sy).toBeLessThanOrEqual(162);
});
