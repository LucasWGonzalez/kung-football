import { expect, test } from 'vitest';
import { SPRITES } from '../../src/render/sprites';

test('todos los sprites son rectangulares y usan como máximo 4 colores', () => {
  for (const frame of Object.values(SPRITES)) {
    const w = frame[0].length;
    expect(frame.every((row) => row.length === w)).toBe(true);
    const colors = new Set(frame.join('').replace(/\./g, ''));
    expect(colors.size).toBeLessThanOrEqual(4);
  }
});
