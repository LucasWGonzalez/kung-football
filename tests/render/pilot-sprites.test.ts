import { expect, test } from 'vitest';
import { pilotAvailable, pilotPixelData } from '../../src/render/pilot-sprites';
import type { PoseKey } from '../../src/render/sprites';

const PILOT: PoseKey[] = ['stand', 'walkA', 'walkB', 'runA', 'runB', 'crouch', 'jumpUp', 'jump'];

test('piloto Boca/River tiene ocho cuadros base importados de la nueva lámina', () => {
  for (const pose of PILOT) {
    expect(pilotAvailable(pose)).toBe(true);
    const pixels = pilotPixelData(pose);
    expect(pixels).not.toBeNull();
    expect(pixels?.length).toBe(24 * 32);
    expect(pixels?.some(v => v !== 0)).toBe(true);
    expect([...pixels!].every(v => v >= 0 && v <= 8)).toBe(true);
  }
  expect(pilotAvailable('cryB')).toBe(false);
});

test('mismo sprite maestro para los dos equipos, sin duplicar su geometría', () => {
  const a = pilotPixelData('runA')!;
  const b = pilotPixelData('runB')!;
  expect(a).not.toEqual(b); // carrera con dos cuadros reales
  expect(pilotPixelData('runA')).toBe(a); // atlas reutilizable en ambos equipos
});
