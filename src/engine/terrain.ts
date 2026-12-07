// Tipos de terreno (docs/CANCHAS_Y_CLASICOS.md). Como en Goal 3, el terreno cambia cómo
// rueda y pica la pelota y cuánto corren los jugadores. El clima va aparte.
import { FIELD } from './constants';

export type TerrainId = 'pasto' | 'pastoAlto' | 'pastoDuro' | 'pastoMojado' | 'tierra' | 'potrero' | 'arena' | 'barro';

export interface Terrain {
  name: string;
  roll: number; // rozamiento de la pelota al rodar (más alto = rueda más)
  bounce: number; // multiplica el pique
  speed: number; // multiplica la carrera de los jugadores
  slide: number; // multiplica lo que resbala una barrida
  bumpy: number; // 0–1: chance de que un pique salga torcido
}

/**
 * Valores relativos a la tierra de Goal 3, que es la medida en la ROM (rozamiento 0,982).
 * Distancia que rueda la pelota ∝ 1 / (1 − roll).
 */
export const TERRAINS: Record<TerrainId, Terrain> = {
  tierra: { name: 'TIERRA', roll: 0.982, bounce: 1, speed: 1, slide: 1, bumpy: 0 },
  pasto: { name: 'PASTO', roll: 0.983, bounce: 1, speed: 1, slide: 1, bumpy: 0 },
  pastoAlto: { name: 'PASTO ALTO', roll: 0.978, bounce: 0.9, speed: 0.95, slide: 0.9, bumpy: 0 },
  pastoDuro: { name: 'PASTO DURO', roll: 0.984, bounce: 1.3, speed: 1, slide: 1, bumpy: 0 },
  pastoMojado: { name: 'PASTO MOJADO', roll: 0.9855, bounce: 0.85, speed: 1, slide: 1.3, bumpy: 0 },
  potrero: { name: 'POTRERO', roll: 0.981, bounce: 1.1, speed: 1, slide: 1, bumpy: 0.35 },
  arena: { name: 'ARENA', roll: 0.97, bounce: 0.5, speed: 0.85, slide: 0.7, bumpy: 0 },
  barro: { name: 'BARRO', roll: 0.967, bounce: 0.4, speed: 0.85, slide: 1.4, bumpy: 0 },
};

/** Canchas con más de un terreno. */
export type Zones = 'peladas' | 'areasArena' | null;

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 255;
}

/** Terreno en un punto de la cancha. */
export function terrainAt(base: TerrainId, zones: Zones, x: number, y: number): TerrainId {
  if (zones === 'areasArena') {
    const inBox =
      y >= FIELD.boxTop && y <= FIELD.boxBottom && ((x >= FIELD.goalL && x <= FIELD.goalL + FIELD.boxDepth) || (x <= FIELD.goalR && x >= FIELD.goalR - FIELD.boxDepth));
    if (inBox) return 'arena';
  }
  if (zones === 'peladas') {
    // Manchas de tierra repartidas (bloques de 48×32 con borde irregular).
    const cx = Math.floor(x / 48);
    const cy = Math.floor(y / 32);
    if (hash(cx, cy) < 38) {
      const dx = (x - (cx + 0.5) * 48) / 24;
      const dy = (y - (cy + 0.5) * 32) / 16;
      if (dx * dx + dy * dy < 0.55 + (hash(Math.floor(x / 6), Math.floor(y / 6)) / 255) * 0.35) return 'tierra';
    }
  }
  return base;
}
