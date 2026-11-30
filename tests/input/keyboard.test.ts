import { expect, test } from 'vitest';
import { mapKeys } from '../../src/input/keyboard';

test('una flecha y A dan dirección y pase', () => {
  const f = mapKeys(new Set(['ArrowRight', 'KeyA']));
  expect(f.dx).toBe(1);
  expect(f.pass).toBe(true);
  expect(f.shoot).toBe(false);
});

test('flechas arriba e izquierda con B y espacio dan tiro y salto', () => {
  const f = mapKeys(new Set(['ArrowUp', 'ArrowLeft', 'KeyB', 'Space']));
  expect(f.dx).toBe(-1);
  expect(f.dy).toBe(-1);
  expect(f.shoot).toBe(true);
  expect(f.jump).toBe(true);
});
