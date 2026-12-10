import { describe, expect, it } from 'vitest';
import { LAMINA } from '../../src/render/lamina-data';
import { POSES_DATA } from '../../src/render/lamina-poses-data';
import { POSE_KEYS, poseFor } from '../../src/render/sprites';
import { FACE_IDENTITIES, faceSprite } from '../../src/render/rostros';
import { KITS_V09 } from '../../src/render/poses';
import { masterSpecialSprite, MASTER_SPECIALS } from '../../src/render/master-sprites';
import { SAME_PLAYER_POSE_ALIASES } from '../../src/render/lamina';

const keys = Object.keys(FACE_IDENTITIES);

describe('cuerpos maestros de los 90 futbolistas', () => {
  it('identifica los 18 equipos y 90 futbolistas, con 40 poses jugables', () => {
    expect(keys).toHaveLength(90);
    expect(POSE_KEYS).toHaveLength(40);
    expect(new Set(keys.map(k => k.split(':')[0])).size).toBe(18);
  });

  it('todos los movimientos obtienen un atlas del MISMO jugador o un maestro original', () => {
    let missing: string[] = [];
    for (const key of keys) for (const pose of POSE_KEYS) {
      if (pose === 'stand' || MASTER_SPECIALS.includes(pose as never) || POSES_DATA[`${key}:${pose}`]) continue;
      const alt = SAME_PLAYER_POSE_ALIASES[pose];
      if (!alt || !POSES_DATA[`${key}:${alt}`]) missing.push(`${key}:${pose}`);
    }
    expect(missing).toEqual([]);
  });

  it('crea reacciones COMPLETAS, no una copia de la pose parada ni un efecto externo', () => {
    const masks = new Map<string, string>();
    for (const key of keys) {
      const [team, pos] = key.split(':');
      const head = faceSprite(key)!;
      const kit = KITS_V09[team];
      const variants = MASTER_SPECIALS.map(p => masterSpecialSprite(head, key, p, kit, pos === 'ARQ'));
      for (const s of variants) {
        expect(s.w).toBe(48);
        expect(s.h).toBe(46);
        expect(s.px.length).toBe(s.w * s.h);
        expect(s.px.replace(/0/g,'').length).toBeGreaterThan(220);
        expect(s.pal.some(c => c.startsWith('#'))).toBe(true);
      }
      const [impact, electro] = variants;
      const hitSecond = masterSpecialSprite(head, key, 'fall', kit, pos === 'ARQ', 1);
      expect(hitSecond.px).not.toEqual(impact.px);
      const electroSecond = masterSpecialSprite(head, key, 'electro', kit, pos === 'ARQ', 1);
      const electroThird = masterSpecialSprite(head, key, 'electro', kit, pos === 'ARQ', 2);
      expect(electroSecond.px).not.toEqual(electro.px);
      expect(electroThird.px).not.toEqual(electroSecond.px);
      expect(electroThird.px).not.toEqual(electro.px);
      expect(impact.px).not.toEqual(electro.px);
      expect(electro.pal).toContain('#fff52a');
      expect(electro.pal).toContain('#fdfbf5');
      expect(impact.px).not.toEqual(LAMINA[key].px);
      // El torso y las piernas de los cinco jugadores del mismo equipo
      // comparten exactamente el mismo contorno (independiente de la cara).
      const suffix=impact.px.slice(impact.w * 24).replace(/[^0]/g, '1');
      const slot=team+':'+(pos==='ARQ'?'ARQ':'CAMPO');
      const previous=masks.get(slot);
      if (previous) expect(suffix).toBe(previous);
      else masks.set(slot, suffix);
    }
  });

  it('electrocutado selecciona su propia pose, nunca la caída', () => {
    expect(poseFor('electro', false, 0, false)).toBe('electro');
    expect(poseFor('fall', false, 0, false)).toBe('fall');
  });
});
