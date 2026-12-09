import { describe, expect, it } from 'vitest';
import { LAMINA, type LaminaSprite } from '../../src/render/lamina-data';
import { locateAnimatedHead, reviewedAnimatedPose } from '../../src/render/pose-head';

/** Una pose artificial trasladada, con el cuerpo idéntico a la figura original. */
function shifted(base: LaminaSprite, dx: number, dy: number): LaminaSprite {
  const w = base.w + Math.abs(dx) + 4, h = base.h + Math.abs(dy) + 4;
  const px = Array(w * h).fill('0');
  for (let y = 0; y < base.h; y++)
    for (let x = 0; x < base.w; x++)
      px[(y + dy + 1) * w + x + dx + 1] = base.px[y * base.w + x];
  return { w, h, pal: [...base.pal], px: px.join('') };
}

describe('transferencia de cabeza a las poses animadas', () => {
  const base = LAMINA['velez:VOL'];

  it('encuentra una cabeza trasladada sin alterar su tamaño ni orientación', () => {
    const pose = shifted(base, 2, 1);
    const match = locateAnimatedHead(base, pose);
    expect(match).not.toBeNull();
    expect(match?.score).toBeGreaterThan(0.95);
    expect(match?.rotation).toBe(0);
    expect(match?.mirror).toBe(false);
  });

  it('traslada parches de cabello y conserva el cuerpo a nivel de píxel', () => {
    const pose = shifted(base, 2, 1);
    const fixed = reviewedAnimatedPose('velez:VOL', pose);
    const match = locateAnimatedHead(base, pose)!;
    expect(fixed).not.toBe(pose);
    expect(fixed.w).toBe(pose.w);
    expect(fixed.h).toBe(pose.h);
    expect(fixed.px).not.toEqual(pose.px);
    for (let y = match.y + 13; y < pose.h; y++)
      expect(fixed.px.slice(y * pose.w, (y + 1) * pose.w))
        .toEqual(pose.px.slice(y * pose.w, (y + 1) * pose.w));
  });

  it('mantiene exactamente la pose si la cabeza no es reconocible', () => {
    const empty: LaminaSprite = { w: 32, h: 32, pal: [], px: '0'.repeat(1024) };
    expect(locateAnimatedHead(base, empty)).toBeNull();
    expect(reviewedAnimatedPose('velez:VOL', empty)).toBe(empty);
  });

  it('no modifica jugadores sin parches', () => {
    const pose = shifted(LAMINA['ribera:ENG'], 1, 1);
    expect(reviewedAnimatedPose('ribera:ENG', pose)).toBe(pose);
  });

  it('reutiliza la pose procesada y nunca acumula píxeles nuevos por render', () => {
    const pose = shifted(base, 1, 2);
    const once = reviewedAnimatedPose('velez:VOL', pose);
    expect(reviewedAnimatedPose('velez:VOL', pose)).toBe(once);
  });
});
