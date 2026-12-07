import type { TerrainId, Zones } from './terrain';
import type { WeatherId } from './weather';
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
  terrain: TerrainId; // tipo de terreno (engine/terrain.ts)
  zones?: Zones; // canchas con más de un terreno
  crowd: [string, string]; // colores de la hinchada (los del local)
  roll?: number; // rozamiento propio, si la cancha es más rápida que su terreno
  wind: number;
  beatEvery: number; // cada cuántos cuadros "late" (0 = nunca)
  weather: WeatherId[]; // clima de la cancha (engine/weather.ts)
}

const N = 48; // laterales normales
const S = 336;

/** Las 18 canchas aprobadas (docs/CANCHAS_Y_CLASICOS.md) y la neutral. */
export const STADIUMS: Record<string, Stadium> = {
  neutral: { id: 'neutral', name: 'CANCHA NEUTRAL', owner: null, top: N, bottom: S, terrain: 'tierra', crowd: ['#e05030', '#3050c0'], wind: 0, beatEvery: 0, weather: [] },
  bombonchera: { id: 'bombonchera', name: 'LA BOMBONCHERA', owner: 'ribera', top: 72, bottom: 312, terrain: 'pasto', crowd: ['#102c8c', '#f8d000'], wind: 0, beatEvery: 540, weather: [] },
  monumentazo: { id: 'monumentazo', name: 'EL MONUMENTAZO', owner: 'nunez', top: N, bottom: S, terrain: 'pastoDuro', crowd: ['#f8f8f8', '#e40028'], roll: 0.988, wind: 0.01, beatEvery: 0, weather: ['viento'] },
  libertador: { id: 'libertador', name: 'EL LIBERTADOR', owner: 'indep', top: N, bottom: S, terrain: 'pasto', crowd: ['#e40028', '#f8f8f8'], wind: 0, beatEvery: 0, weather: ['lluvia'] },
  cilindron: { id: 'cilindron', name: 'EL CILINDRON', owner: 'racing', top: N, bottom: S, terrain: 'pasto', crowd: ['#68b8f8', '#f8f8f8'], wind: 0.016, beatEvery: 0, weather: ['remolino'] },
  gasometrito: { id: 'gasometrito', name: 'EL GASOMETRITO', owner: 'sanlorenzo', top: N, bottom: S, terrain: 'pastoAlto', crowd: ['#102c8c', '#c01830'], wind: 0, beatEvery: 0, weather: [] },
  duko: { id: 'duko', name: 'PALACIO DUKO', owner: 'huracan', top: N, bottom: S, terrain: 'potrero', crowd: ['#f8f8f8', '#e40028'], wind: 0, beatEvery: 0, weather: [] },
  unoymedio: { id: 'unoymedio', name: 'EL UNO Y MEDIO', owner: 'estudiantes', top: N, bottom: S, terrain: 'barro', crowd: ['#e40028', '#f8f8f8'], wind: 0, beatEvery: 0, weather: ['charcos'] },
  bosquecito: { id: 'bosquecito', name: 'EL BOSQUECITO', owner: 'gimnasia', top: N, bottom: S, terrain: 'tierra', crowd: ['#f8f8f8', '#102c8c'], wind: 0.014, beatEvery: 0, weather: ['hojas'] },
  fortinazo: { id: 'fortinazo', name: 'EL FORTINAZO', owner: 'velez', top: N, bottom: S, terrain: 'pastoDuro', crowd: ['#f8f8f8', '#2050e0'], wind: 0, beatEvery: 0, weather: [] },
  colosito: { id: 'colosito', name: 'EL COLOSITO', owner: 'newells', top: N, bottom: S, terrain: 'pastoDuro', crowd: ['#e40028', '#181818'], wind: 0, beatEvery: 0, weather: ['calor'] },
  gigantito: { id: 'gigantito', name: 'EL GIGANTITO', owner: 'central', top: N, bottom: S, terrain: 'pasto', crowd: ['#102c8c', '#f8d000'], wind: 0, beatEvery: 0, weather: ['tormenta'] },
  semillero: { id: 'semillero', name: 'EL SEMILLERO', owner: 'argentinos', top: 64, bottom: 320, terrain: 'potrero', crowd: ['#e40028', '#f8f8f8'], wind: 0, beatEvery: 0, weather: [] },
  butiquita: { id: 'butiquita', name: 'LA BUTIQUITA', owner: 'talleres', top: N, bottom: S, terrain: 'tierra', crowd: ['#102c8c', '#f8f8f8'], wind: 0.012, beatEvery: 0, weather: ['polvo'] },
  gigantebarrio: { id: 'gigantebarrio', name: 'EL GIGANTE DEL BARRIO', owner: 'belgrano', top: N, bottom: S, terrain: 'tierra', crowd: ['#68b8f8', '#181818'], wind: 0.006, beatEvery: 0, weather: ['polvo'] },
  fortalezita: { id: 'fortalezita', name: 'LA FORTALEZITA', owner: 'lanus', top: N, bottom: S, terrain: 'pastoMojado', crowd: ['#801828', '#f8f8f8'], wind: 0, beatEvery: 0, weather: [] },
  surflorido: { id: 'surflorido', name: 'EL SUR FLORIDO', owner: 'banfield', top: N, bottom: S, terrain: 'pasto', zones: 'peladas', crowd: ['#187830', '#f8f8f8'], wind: 0, beatEvery: 0, weather: [] },
  tablon: { id: 'tablon', name: 'EL TABLON', owner: 'ferro', top: N, bottom: S, terrain: 'pasto', zones: 'areasArena', crowd: ['#187830', '#f8f8f8'], wind: 0, beatEvery: 0, weather: ['tren'] },
  pecera: { id: 'pecera', name: 'LA PECERA', owner: 'platense', top: N, bottom: S, terrain: 'pastoMojado', crowd: ['#7c4818', '#f8f8f8'], wind: 0, beatEvery: 0, weather: ['niebla', 'charcos'] },
};
