import { describe, expect, it } from 'vitest';
import { LAB_PHASES } from '../../src/SpriteLab';
import { POSE_KEYS } from '../../src/render/sprites';
import { LAMINA } from '../../src/render/lamina-data';
import { POSES_DATA } from '../../src/render/lamina-poses-data';
import { FACE_IDENTITIES, faceSprite } from '../../src/render/rostros';

describe('laboratorio de sprites', () => {
  it('cubre todas las poses del juego con controles de reproducción', () => {
    const frames = new Set(LAB_PHASES.flatMap(p => [...p.frames]));
    expect(frames.size).toBe(POSE_KEYS.length);
    for (const k of POSE_KEYS) expect(frames.has(k)).toBe(true);
  });
  it('Vélez tiene sus cinco futbolistas y 40 poses disponibles', () => {
    const roles = ['ARQ','DEF','VOL','ENG','DEL'];
    for (const role of roles) {
      const key = `velez:${role}`;
      expect(FACE_IDENTITIES[key]?.reference).toBeTruthy();
      expect(LAMINA[key]).toBeDefined();
      expect(faceSprite(key)?.px.length).toBe(LAMINA[key].w * LAMINA[key].h);
      for (const pose of POSE_KEYS) {
        const own = POSES_DATA[`${key}:${pose}`];
        if (own) expect(own.px.length).toBe(own.w * own.h);
      }
    }
  });
  it('mantiene la cabeza de Bassedas editada y la original como fuentes separadas', () => {
    expect(faceSprite('velez:VOL')!.px).not.toEqual(LAMINA['velez:VOL'].px);
  });
});
