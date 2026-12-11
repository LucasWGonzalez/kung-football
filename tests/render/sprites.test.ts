import { expect, test } from 'vitest';
import { C, body, head, playerSprite, poseFor } from '../../src/render/sprites';
import { CAM_MAX_X, CAM_MIN_X, VIEW_W, projX } from '../../src/render/project';
import { FIELD } from '../../src/engine/constants';

const colors = (px: Uint8Array) => new Set([...px].filter((c) => c !== 0));

test('cabeza con 4 colores y cuerpo con 4 (5 con franja o banda del club)', () => {
  for (let h = 0; h < 6; h++) {
    const c = colors(head({ hair: h, skin: 0, hairColor: 0 }).px);
    expect([...c].every((v) => [C.LINE, C.SKIN, C.HAIR, C.WHITE].includes(v as 1))).toBe(true);
  }
  for (const pose of ['stand', 'runA', 'runB', 'kick', 'jump']) {
    const c = colors(body(pose).px);
    expect([...c].every((v) => [C.LINE, C.SKIN, C.SHIRT, C.SHORTS].includes(v as 1))).toBe(true);
    for (const pat of ['band', 'sash'] as const) {
      const cp = colors(body(pose, pat).px);
      expect(cp.has(C.TRIM)).toBe(true);
      expect(cp.size).toBeLessThanOrEqual(5);
    }
  }
});

test('los jugadores miden 16×32, como en Goal 3', () => {
  const g = playerSprite({ hair: 0, skin: 0, hairColor: 0 }, 'stand');
  expect([g.w, g.h]).toEqual([16, 32]);
});

test('caminar y correr usan exactamente dos poses cada uno', () => {
  const walk = new Set<string>();
  const run = new Set<string>();
  for (let f = 0; f < 120; f++) {
    walk.add(poseFor('run', true, f, false));
    run.add(poseFor('run', true, f, true));
  }
  expect([...walk].sort()).toEqual(['walkA', 'walkB']);
  expect([...run].sort()).toEqual(['runA', 'runB']);
});

test('la cámara nunca muestra la cancha completa', () => {
  const fieldW = projX(FIELD.goalR, FIELD.top) - projX(FIELD.goalL, FIELD.top);
  expect(fieldW).toBeGreaterThan(VIEW_W * 2);
  expect(CAM_MAX_X).toBeGreaterThan(CAM_MIN_X);
});

test('electrocutado utiliza exactamente la misma pose de golpeado en todos los cuadros', () => {
  for (let frame = 0; frame < 120; frame++) {
    expect(poseFor('electro', false, frame, false)).toBe('fall');
  }
});

test('dos ciclos de llanto diferentes conservan cada uno sus dos cuadros', async () => {
  const { cryFor } = await import('../../src/render/sprites');
  const a = new Set<string>();
  const b = new Set<string>();
  for (let frame = 0; frame < 64; frame++) {
    a.add(cryFor(0, frame));
    b.add(cryFor(1, frame));
  }
  expect([...a].sort()).toEqual(['cryA', 'cryA2']);
  expect([...b].sort()).toEqual(['cryB', 'cryB2']);
});
