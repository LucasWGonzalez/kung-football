/**
 * Kung Football — catálogo de identidad visual para los 90 personajes de la lámina v0.9.
 * Una cabeza por personaje; cuerpo y poses corporales comunes por equipo.
 *
 * Importante: nombres/parecidos heredados de la lámina aprobada NO equivalen
 * a verificación fotográfica. Los ajustes solo se hacen cuando hay evidencia.
 */
import { LAMINA, type LaminaSprite } from './lamina-data';
import { HISTORICAL_FACES } from './perfiles-historicos';

export type FaceReview = 'reference-pending' | 'photo-checked';

export interface FaceIdentity {
  reference: string;
  review: FaceReview;
  note?: string;
  source?: string;
}

/** Ficha histórica editorial para cada jugador (hipótesis hasta cotejo visual individual). */
export function historicalAppearance(key: string): string | null {
  return HISTORICAL_FACES[key]?.appearance ?? null;
}


export const FACE_IDENTITIES: Record<string, FaceIdentity> = {
  "ribera:ARQ": { reference: "Gatti", review: 'reference-pending' },
  "ribera:DEF": { reference: "Bermúdez", review: 'reference-pending' },
  "ribera:VOL": { reference: "Battaglia", review: 'reference-pending' },
  "ribera:ENG": { reference: "Riquelme", review: 'reference-pending' },
  "ribera:DEL": { reference: "Palermo", review: 'reference-pending' },
  "nunez:ARQ": { reference: "Carrizo", review: 'reference-pending' },
  "nunez:DEF": { reference: "Passarella", review: 'reference-pending' },
  "nunez:VOL": { reference: "Alonso", review: 'reference-pending' },
  "nunez:ENG": { reference: "Ortega", review: 'reference-pending' },
  "nunez:DEL": { reference: "Labruna", review: 'reference-pending' },
  "indep:ARQ": { reference: "Santoro", review: 'reference-pending' },
  "indep:DEF": { reference: "Pavoni", review: 'reference-pending' },
  "indep:VOL": { reference: "Bertoni", review: 'reference-pending' },
  "indep:ENG": { reference: "Bochini", review: 'reference-pending' },
  "indep:DEL": { reference: "Erico", review: 'reference-pending' },
  "racing:ARQ": { reference: "Cejas", review: 'reference-pending' },
  "racing:DEF": { reference: "Perfumo", review: 'reference-pending' },
  "racing:VOL": { reference: "Paz", review: 'reference-pending' },
  "racing:ENG": { reference: "Milito", review: 'reference-pending' },
  "racing:DEL": { reference: "López", review: 'reference-pending' },
  "sanlorenzo:ARQ": { reference: "Torrico", review: 'reference-pending' },
  "sanlorenzo:DEF": { reference: "Coloccini", review: 'reference-pending' },
  "sanlorenzo:VOL": { reference: "Ortigoza", review: 'reference-pending' },
  "sanlorenzo:ENG": { reference: "Romagnoli", review: 'reference-pending' },
  "sanlorenzo:DEL": { reference: "Sanfilippo", review: 'reference-pending' },
  "huracan:ARQ": { reference: "Díaz", review: 'reference-pending' },
  "huracan:DEF": { reference: "Carrascosa", review: 'reference-pending' },
  "huracan:VOL": { reference: "Ardiles", review: 'reference-pending' },
  "huracan:ENG": { reference: "Brindisi", review: 'reference-pending' },
  "huracan:DEL": { reference: "Houseman", review: 'reference-pending' },
  "estudiantes:ARQ": { reference: "Andújar", review: 'reference-pending' },
  "estudiantes:DEF": { reference: "Aguirre Suárez", review: 'reference-pending' },
  "estudiantes:VOL": { reference: "Juan Ramón Verón", review: 'reference-pending' },
  "estudiantes:ENG": { reference: "Juan Sebastián Verón", review: 'reference-pending' },
  "estudiantes:DEL": { reference: "Calderón", review: 'reference-pending' },
  "gimnasia:ARQ": { reference: "Sessa", review: 'reference-pending' },
  "gimnasia:DEF": { reference: "San Esteban", review: 'reference-pending' },
  "gimnasia:VOL": { reference: "Troglio", review: 'reference-pending' },
  "gimnasia:ENG": { reference: "Guillermo B. Schelotto", review: 'reference-pending' },
  "gimnasia:DEL": { reference: "Sosa", review: 'reference-pending' },
  "velez:ARQ": { reference: "Chilavert", review: 'reference-pending' },
  "velez:DEF": { reference: "Trotta", review: 'reference-pending' },
  "velez:VOL": { reference: "Bassedas", review: 'photo-checked', note: 'Cabello oscuro abundante, corto, con textura; NO calvo, sin barba.', source: 'https://velez.com.ar/junta-historica/notas/2019/08/29/145923_campeon-de-america-25-anos-de-gloria' },
  "velez:ENG": { reference: "Bianchi", review: 'reference-pending' },
  "velez:DEL": { reference: "Asad", review: 'reference-pending' },
  "newells:ARQ": { reference: "Scoponi", review: 'reference-pending' },
  "newells:DEF": { reference: "Heinze", review: 'reference-pending' },
  "newells:VOL": { reference: "Martino", review: 'reference-pending' },
  "newells:ENG": { reference: "Maxi Rodríguez", review: 'reference-pending' },
  "newells:DEL": { reference: "Scocco", review: 'reference-pending' },
  "central:ARQ": { reference: "Broun", review: 'reference-pending' },
  "central:DEF": { reference: "Bauza", review: 'reference-pending' },
  "central:VOL": { reference: "Palma", review: 'reference-pending' },
  "central:ENG": { reference: "Kempes", review: 'reference-pending' },
  "central:DEL": { reference: "Ruben", review: 'reference-pending' },
  "argentinos:ARQ": { reference: "Vidallé", review: 'reference-pending' },
  "argentinos:DEF": { reference: "Sorín", review: 'reference-pending' },
  "argentinos:VOL": { reference: "Batista", review: 'reference-pending' },
  "argentinos:ENG": { reference: "Maradona", review: 'reference-pending' },
  "argentinos:DEL": { reference: "Borghi", review: 'reference-pending' },
  "talleres:ARQ": { reference: "Herrera", review: 'reference-pending' },
  "talleres:DEF": { reference: "Gandolfi", review: 'reference-pending' },
  "talleres:VOL": { reference: "Valencia", review: 'reference-pending' },
  "talleres:ENG": { reference: "Willington", review: 'reference-pending' },
  "talleres:DEL": { reference: "Bravo", review: 'reference-pending' },
  "belgrano:ARQ": { reference: "Olave", review: 'reference-pending' },
  "belgrano:DEF": { reference: "Aveldaño", review: 'reference-pending' },
  "belgrano:VOL": { reference: "Farré", review: 'reference-pending' },
  "belgrano:ENG": { reference: "Artime", review: 'reference-pending' },
  "belgrano:DEL": { reference: "Suárez", review: 'reference-pending' },
  "lanus:ARQ": { reference: "Marchesín", review: 'reference-pending' },
  "lanus:DEF": { reference: "Goltz", review: 'reference-pending' },
  "lanus:VOL": { reference: "Valeri", review: 'reference-pending' },
  "lanus:ENG": { reference: "Acosta", review: 'reference-pending' },
  "lanus:DEL": { reference: "Sand", review: 'reference-pending' },
  "banfield:ARQ": { reference: "Lucchetti", review: 'reference-pending' },
  "banfield:DEF": { reference: "Sanguinetti", review: 'reference-pending' },
  "banfield:VOL": { reference: "Erviti", review: 'reference-pending' },
  "banfield:ENG": { reference: "Garrafa Sánchez", review: 'reference-pending' },
  "banfield:DEL": { reference: "Cvitanich", review: 'reference-pending' },
  "ferro:ARQ": { reference: "Barisio", review: 'reference-pending' },
  "ferro:DEF": { reference: "Cúper", review: 'reference-pending' },
  "ferro:VOL": { reference: "Saccardi", review: 'reference-pending' },
  "ferro:ENG": { reference: "Márcico", review: 'reference-pending' },
  "ferro:DEL": { reference: "Juárez", review: 'reference-pending' },
  "platense:ARQ": { reference: "Cozzi", review: 'reference-pending' },
  "platense:DEF": { reference: "Wergifker", review: 'reference-pending' },
  "platense:VOL": { reference: "Espina", review: 'reference-pending' },
  "platense:ENG": { reference: "Mainero", review: 'reference-pending' },
  "platense:DEL": { reference: "Spontón", review: 'reference-pending' },
};

/**
 * Correcciones píxel por píxel sobre la CABEZA del sprite de origen.
 * Las filas y >= 15 quedan idénticas (cuerpo maestro).
 */
type Patch = readonly [x: number, y: number, color: string];
const BASSEDAS_HAIR: Patch[] = [
  [11, 3, '#2b2921'],
  [12, 3, '#2b2921'],
  [13, 3, '#2b2921'],
  [14, 3, '#2b2921'],
  [15, 3, '#2b2921'],
  [16, 3, '#2b2921'],
  [10, 4, '#2b2921'],
  [11, 4, '#2b2921'],
  [12, 4, '#2b2921'],
  [13, 4, '#2b2921'],
  [14, 4, '#2b2921'],
  [15, 4, '#2b2921'],
  [16, 4, '#2b2921'],
  [17, 4, '#2b2921'],
  [9, 5, '#2b2921'],
  [10, 5, '#2b2921'],
  [11, 5, '#2b2921'],
  [12, 5, '#2b2921'],
  [13, 5, '#2b2921'],
  [14, 5, '#2b2921'],
  [15, 5, '#2b2921'],
  [8, 6, '#2b2921'],
  [9, 6, '#2b2921'],
  [10, 6, '#2b2921'],
  [11, 6, '#2b2921'],
  [12, 6, '#2b2921'],
  [8, 7, '#2b2921'],
  [9, 7, '#2b2921'],
  [10, 7, '#2b2921'],
];

export const FACE_PATCHES: Record<string, readonly Patch[]> = {
  'velez:VOL': BASSEDAS_HAIR,
};

const cache = new Map<string, LaminaSprite>();

/** Devuelve una copia del sprite si tiene un arreglo registrado, sin modificar LAMINA. */
export function faceSprite(key: string): LaminaSprite | null {
  const original = LAMINA[key];
  if (!original) return null;
  const patch = FACE_PATCHES[key];
  if (!patch?.length) return original;
  const existing = cache.get(key);
  if (existing) return existing;
  const pal = [...original.pal];
  const px = [...original.px];
  for (const [x, y, color] of patch) {
    if (y >= 15 || x < 0 || y < 0 || x >= original.w) throw new Error(`Pixel fuera de la cabeza: ${key} ${x},${y}`);
    let index = pal.indexOf(color);
    if (index === -1) { index = pal.length; pal.push(color); }
    px[y * original.w + x] = String.fromCharCode(49 + index);
  }
  const result: LaminaSprite = { w: original.w, h: original.h, pal, px: px.join('') };
  cache.set(key, result);
  return result;
}

/** Permite auditar la totalidad de las identidades y detectar claves faltantes. */
export function faceInventory(): { total: number; missing: string[]; photoChecked: number } {
  const keys = Object.keys(FACE_IDENTITIES);
  return {
    total: keys.length,
    missing: keys.filter(key => !LAMINA[key]),
    photoChecked: keys.filter(key => FACE_IDENTITIES[key].review === 'photo-checked').length,
  };
}
