import { describe, expect, it } from 'vitest';
import { LAMINA } from '../../src/render/lamina-data';
import { buildPose, HEAD_ROWS, KITS_V09, POSE_DEFS } from '../../src/render/poses';

describe('movimientos de los jugadores de la lámina', () => {
  it('los 90 jugadores tienen todas las poses y cada una lleva la cabeza entera de su dibujo', () => {
    const keys = Object.keys(LAMINA);
    expect(keys).toHaveLength(90);
    for (const key of keys) {
      const [team, pos] = key.split(':');
      const s = LAMINA[key];
      const headPx = new Set<string>();
      for (let i = 0; i < s.w * HEAD_ROWS; i++) if (s.px[i] !== '0') headPx.add(s.pal[s.px.charCodeAt(i) - 49]);
      for (const pose of Object.keys(POSE_DEFS)) {
        const c = buildPose(s, pose, KITS_V09[team], pos === 'ARQ');
        const drawn = c.px.filter(Boolean).length;
        expect(drawn, `${key} ${pose}`).toBeGreaterThan(200);
        // La cabeza entra entera en el cuadro.
        const [hx, hy] = POSE_DEFS[pose].head;
        expect(hx >= 0 && hy >= 0 && hx + s.w <= c.w && hy + HEAD_ROWS <= c.h, `${key} ${pose}`).toBe(true);
        expect(headPx.size).toBeGreaterThan(2);
      }
    }
  });
});
