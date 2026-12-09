import { describe, expect, it } from 'vitest';
import { MASTER_BODY_FALLBACK } from '../../src/render/lamina';
import { POSE_DEFS } from '../../src/render/poses';

describe('cuerpo maestro compartido', () => {
  it('usa cuerpos definidos para las animaciones comunes faltantes', () => {
    for (const [action, body] of Object.entries(MASTER_BODY_FALLBACK)) {
      expect(POSE_DEFS[body], `No hay cuerpo para ${action}: ${body}`).toBeDefined();
    }
  });

  it('mantiene las poses golpeado y electrocutado sobre la misma geometría', () => {
    expect(MASTER_BODY_FALLBACK.electro).toBe(MASTER_BODY_FALLBACK.fall);
  });

  it('no sustituye movimientos especiales con una pose genérica incorrecta', () => {
    for (const action of ['flip', 'tornadoA', 'tornadoB', 'onmate', 'under', 'roll', 'dizzy', 'sad', 'cryA', 'cryB']) {
      expect(MASTER_BODY_FALLBACK[action as keyof typeof MASTER_BODY_FALLBACK]).toBeUndefined();
    }
  });
});
