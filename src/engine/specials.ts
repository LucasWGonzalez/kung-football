// Registro de supertiros, especiales de juego, movimientos de equipo y estadios.
// Los números salen del balance de docs/ESTRELLAS_Y_ESPECIALES.md:
// supertiro Potencia + Engaño + Facilidad = 9; especial Efecto + Alcance + Facilidad = 8.

export interface SuperShot {
  id: string;
  name: string;
  form: string; // en qué se transforma la pelota
  power: number; // 1–5
  deceive: number; // 1–5: le baja la chance de atajar al arquero
  ease: number; // 1–5: tamaño de la ventana en el punto más alto del salto
}

export interface PlaySpecial {
  id: string;
  name: string;
  button: 'a' | 'b';
  form: string;
  effect: number;
  reach: number;
  ease: number;
}

export const SUPER_SHOTS: Record<string, SuperShot> = {
  // Genéricos de los equipos de prueba (KUNG FC y TIGRES).
  canon: { id: 'canon', name: 'CANON', form: '', power: 4, deceive: 2, ease: 3 },
  curva: { id: 'curva', name: 'CURVA', form: '', power: 3, deceive: 3, ease: 3 },
  zigzag: { id: 'zigzag', name: 'ZIGZAG', form: '', power: 3, deceive: 3, ease: 3 },
  bomba: { id: 'bomba', name: 'BOMBA', form: '', power: 4, deceive: 2, ease: 3 },
  pique: { id: 'pique', name: 'PIQUE', form: '', power: 3, deceive: 3, ease: 3 },
  // Modo parodia.
  reloj: { id: 'reloj', name: 'RELOJ DE ARENA', form: 'reloj', power: 3, deceive: 4, ease: 2 },
  banda: { id: 'banda', name: 'BANDA ROJA', form: 'banda', power: 4, deceive: 3, ease: 2 },
};

export const PLAY_SPECIALS: Record<string, PlaySpecial> = {
  cano: { id: 'cano', name: 'CANO', button: 'a', form: 'bolita', effect: 3, reach: 3, ease: 2 },
  globito: { id: 'globito', name: 'GLOBITO', button: 'b', form: 'globo', effect: 2, reach: 3, ease: 3 },
};

/** Media ventana (en velocidad vertical) para patear en el punto más alto. 1 ≈ 4 cuadros, 5 ≈ 12. */
export function peakWindow(ease: number): number {
  return 0.14 + 0.07 * ease;
}

/** Cuánto suma la barra por acción según la facilidad del especial. */
export function chargeGain(ease: number): number {
  return 0.8 + 0.1 * ease;
}

export const TEAM_MOVES: Record<string, string> = {
  pared: 'PARED RAPIDA', // el compañero devuelve al toque el pase del capitán que corre
  mediavuelta: 'MEDIA VUELTA', // el compañero decide y pasa más rápido
};

export interface Stadium {
  id: string;
  name: string;
  owner: string | null; // id del equipo local
  top: number; // laterales de la cancha (más juntos = cancha angosta)
  bottom: number;
  roll: number; // rozamiento al rodar (más alto = pelota más rápida)
  wind: number;
  beatEvery: number; // cada cuántos cuadros "late" (0 = nunca)
}

export const STADIUMS: Record<string, Stadium> = {
  neutral: { id: 'neutral', name: 'CANCHA NEUTRAL', owner: null, top: 48, bottom: 336, roll: 0.982, wind: 0, beatEvery: 0 },
  bombonchera: { id: 'bombonchera', name: 'LA BOMBONCHERA', owner: 'ribera', top: 72, bottom: 312, roll: 0.982, wind: 0, beatEvery: 540 },
  monumentazo: { id: 'monumentazo', name: 'EL MONUMENTAZO', owner: 'nunez', top: 48, bottom: 336, roll: 0.988, wind: 0.01, beatEvery: 0 },
};
