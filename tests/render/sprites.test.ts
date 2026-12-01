import { expect, test } from 'vitest';
import { C, body, head, playerSprite, poseFor } from '../../src/render/sprites';
import { CAM_MAX_X, CAM_MIN_X, VIEW_W, projX } from '../../src/render/project';
import { FIELD } from '../../src/engine/constants';

const colors = (px: Uint8Array) => new Set([...px].filter((c) => c !== 0));

test('cabeza y cuerpo usan como máximo 4 colores cada uno, como en la NES', () => {
  for (let h = 0; h < 6; h++) {
    const c = colors(head({ hair: h, skin: 0, hairColor: 0 }).px);
    expect([...c].every((v) => [C.LINE, C.SKIN, C.HAIR, C.WHITE].includes(v as 1))).toBe(true);
  }
  for (const pose of ['stand', 'runA', 'runB', 'kick', 'jump']) {
    const c = colors(body(pose).px);
    expect([...c].every((v) => [C.LINE, C.SKIN, C.SHIRT, C.SHORTS].includes(v as 1))).toBe(true);
  }
});

test('los jugadores miden 16×32, como en Goal 3', () => {
  const g = playerSprite({ hair: 0, skin: 0, hairColor: 0 }, 'stand');
  expect([g.w, g.h]).toEqual([16, 32]);
});

test('la carrera usa exactamente dos poses', () => {
  const poses = new Set<string>();
  for (let f = 0; f < 120; f++) poses.add(poseFor('run', true, f, false));
  expect([...poses].sort()).toEqual(['runA', 'runB']);
});

test('la cámara nunca muestra la cancha completa', () => {
  const fieldW = projX(FIELD.goalR, FIELD.top) - projX(FIELD.goalL, FIELD.top);
  expect(fieldW).toBeGreaterThan(VIEW_W * 2);
  expect(CAM_MAX_X).toBeGreaterThan(CAM_MIN_X);
});
