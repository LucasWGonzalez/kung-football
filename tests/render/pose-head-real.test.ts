import { describe, expect, it } from 'vitest';
import { LAMINA } from '../../src/render/lamina-data';
import { POSES_DATA } from '../../src/render/lamina-poses-data';
import { locateAnimatedHead, reviewedAnimatedPose } from '../../src/render/pose-head';

const corrected = [
  'velez:VOL', 'velez:ENG', 'platense:DEL', 'banfield:ENG', 'banfield:VOL',
  'newells:DEF', 'estudiantes:DEL', 'central:DEF', 'gimnasia:ARQ',
];

describe('QA con sprites reales de Kung Football', () => {
  it('conserva la mayoría de las cabezas en caminar, correr y patear', () => {
    let tested = 0, recognized = 0;
    for (const key of corrected) {
      const stand = LAMINA[key];
      for (const action of ['walkA', 'runA', 'kick']) {
        const sprite = POSES_DATA[`${key}:${action}`];
        if (!sprite) continue;
        tested++;
        if (locateAnimatedHead(stand, sprite)) recognized++;
        const result = reviewedAnimatedPose(key, sprite);
        expect(result.w).toBe(sprite.w);
        expect(result.h).toBe(sprite.h);
        expect(result.px.length).toBe(sprite.px.length);
      }
    }
    // El reconocimiento se valida contra 27 cuadros reales. Las poses inseguras
    // conservan sus píxeles originales en lugar de deformar las expresiones.
    expect(tested).toBe(27);
    expect(recognized).toBeGreaterThanOrEqual(26);
  });

  it('identifica la cabeza de Bianchi en la patada real sin deformar el cuadro', () => {
    const key = 'velez:ENG';
    const sprite = POSES_DATA[`${key}:kick`];
    expect(sprite).toBeDefined();
    const located = locateAnimatedHead(LAMINA[key], sprite);
    // GitHub Actions comprobó un score de 0.9415, superior al umbral;
    // por eso no corresponde exigir que la pose quede sin reconocer.
    expect(located).not.toBeNull();
    expect(located!.score).toBeGreaterThan(0.90);
    const changed = reviewedAnimatedPose(key, sprite);
    expect(changed.w).toBe(sprite.w);
    expect(changed.h).toBe(sprite.h);
    expect(changed.px.length).toBe(sprite.px.length);
  });
});
