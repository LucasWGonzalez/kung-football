import { expect, test } from 'vitest';
import { playSfx } from '../../src/audio/sfx';

test('playSfx no falla sin contexto de audio (antes de cualquier toque)', () => {
  expect(() => playSfx('goal')).not.toThrow();
  expect(() => playSfx('pass')).not.toThrow();
});
