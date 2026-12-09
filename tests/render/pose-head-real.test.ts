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
    // Se midieron 26/27 en la rama al crear esta prueba. Las poses inseguras
    // mantienen sus píxeles originales para no dañar cabeza ni expresión.
    expect(tested).toBe(27);
    expect(recognized).toBeGreaterThanOrEqual(26);
  });

  it('jamás altera un cuadro si no reconoce la cabeza', () => {
    // La pose de patada de Bianchi difiere mucho del dibujo de pie en v0.9.
    const key = 'velez:ENG';
    const sprite = POSES_DATA[`${key}:kick`];
    expect(sprite).toBeDefined();
    expect(locateAnimatedHead(LAMINA[key], sprite)).toBeNull();
    expect(reviewedAnimatedPose(key, sprite)).toBe(sprite);
  });
});
