import type { Look, Pos, Role, Stats, TeamInfo } from './types';

export interface RosterEntry {
  name: string;
  number: number;
  role: Role;
  pos: Pos;
  captain?: boolean;
  look: Look;
  stats: Stats;
  special: string;
  play?: string; // especial de juego (solo la estrella)
}

export interface TeamDef {
  id: string;
  info: Omit<TeamInfo, 'attackDir' | 'human'>;
  roster: RosterEntry[]; // fútbol 5: la estrella (capitán) primero, después el resto
}

const s = (power: number, shoot: number, defense: number, speed: number): Stats => ({ power, shoot, defense, speed });

// Equipos y jugadores originales (nombres, caras y supertiros inventados).
export const KUNG_FC: TeamDef = {
  id: 'kung',
  info: { name: 'KUNG FC', short: 'KUN', shirt: 0, shorts: 1, gkShirt: 4, aggression: 0.5 },
  roster: [
    { name: 'RAYO', number: 9, role: 'MF', pos: 'ENG', captain: true, look: { hair: 0, skin: 0, hairColor: 0 }, stats: s(0.8, 0.8, 0.6, 0.7), special: 'canon' },
    { name: 'TANO', number: 10, role: 'FW', pos: 'DEL', look: { hair: 1, skin: 1, hairColor: 1 }, stats: s(0.7, 0.8, 0.4, 0.8), special: 'curva' },
    { name: 'PIPO', number: 8, role: 'MF', pos: 'VOL', look: { hair: 2, skin: 0, hairColor: 0 }, stats: s(0.6, 0.6, 0.6, 0.7), special: 'zigzag' },
    { name: 'BETO', number: 2, role: 'DF', pos: 'DEF', look: { hair: 3, skin: 2, hairColor: 0 }, stats: s(0.8, 0.5, 0.8, 0.5), special: 'bomba' },
    { name: 'MURO', number: 1, role: 'GK', pos: 'ARQ', look: { hair: 5, skin: 0, hairColor: 0 }, stats: s(0.9, 0.5, 0.9, 0.5), special: 'canon' },
  ],
};

export const RIVALES: TeamDef = {
  id: 'tigres',
  info: { name: 'TIGRES', short: 'TIG', shirt: 2, shorts: 3, gkShirt: 5, aggression: 0.6 },
  roster: [
    { name: 'ZARPA', number: 7, role: 'MF', pos: 'ENG', captain: true, look: { hair: 1, skin: 2, hairColor: 0 }, stats: s(0.8, 0.7, 0.6, 0.7), special: 'bomba' },
    { name: 'FLACO', number: 11, role: 'FW', pos: 'DEL', look: { hair: 2, skin: 0, hairColor: 1 }, stats: s(0.6, 0.8, 0.3, 0.8), special: 'zigzag' },
    { name: 'CHINO', number: 6, role: 'MF', pos: 'VOL', look: { hair: 0, skin: 1, hairColor: 0 }, stats: s(0.6, 0.6, 0.5, 0.7), special: 'curva' },
    { name: 'TORO', number: 3, role: 'DF', pos: 'DEF', look: { hair: 3, skin: 1, hairColor: 0 }, stats: s(0.9, 0.4, 0.8, 0.5), special: 'canon' },
    { name: 'GATO', number: 1, role: 'GK', pos: 'ARQ', look: { hair: 5, skin: 1, hairColor: 0 }, stats: s(0.8, 0.5, 0.85, 0.6), special: 'bomba' },
  ],
};

/**
 * Fútbol 5. Lugares del saque para el equipo que ataca a la derecha, por puesto
 * (adaptados de la formación medida en Goal 3). La estrella saca desde el centro.
 */
export const KICKOFF_SPOTS: Record<Pos, [number, number]> = {
  ARQ: [160, 192],
  DEF: [304, 192],
  VOL: [420, 140],
  ENG: [500, 152],
  DEL: [500, 232],
};

/** Posición base de cada puesto para la IA (equipo que ataca a la derecha). */
export const HOME_SPOTS: Record<Pos, [number, number]> = {
  ARQ: [160, 192],
  DEF: [330, 192],
  VOL: [450, 140],
  ENG: [520, 240],
  DEL: [620, 192],
};

export const ROLE_OF: Record<Pos, Role> = { ARQ: 'GK', DEF: 'DF', VOL: 'MF', ENG: 'MF', DEL: 'FW' };

/** Perfil Ataque-Defensa-Velocidad-Técnica (1–5, suma 12) llevado a estadísticas 0,4–1. */
function profile(a: number, d: number, v: number, t: number, bonus = 0): Stats {
  const f = (x: number) => Math.min(1, 0.4 + ((x - 1) / 4) * 0.6 + bonus);
  return { power: f(a), shoot: f(t), defense: f(d), speed: f(v) };
}

// Peinados: 0 parado, 1 jopo, 2 corto con raya, 3 rapado, 4 melena, 5 gorra, 6 rulos, 7 pelado, 8 colita.
// Color de pelo: 0 castaño, 1 colorado, 2 negro, 3 rubio, 4 canoso. Piel: 0 clara, 1 trigueña, 2 morena, 3 oscura.
type Extra = { face?: 'bigote' | 'barba'; band?: boolean };
type Row = [name: string, pos: Pos, number: number, hair: number, hairColor: number, skin: number, extra?: Extra];

interface ClubSpec {
  id: string;
  name: string;
  short: string;
  kit: { shirt: number; shorts: number; gk: number; pattern?: TeamInfo['pattern']; trim?: number };
  adtv: [number, number, number, number];
  teamMove: string;
  aggression: number;
  star: { special: string; play?: string };
  rows: Row[]; // la primera fila es la estrella
}

function club(c: ClubSpec): TeamDef {
  const [a, d, v, t] = c.adtv;
  return {
    id: c.id,
    info: { name: c.name, short: c.short, shirt: c.kit.shirt, shorts: c.kit.shorts, gkShirt: c.kit.gk, pattern: c.kit.pattern, trim: c.kit.trim, teamMove: c.teamMove, aggression: c.aggression },
    roster: c.rows.map(([name, pos, number, hair, hairColor, skin, extra], i) => ({
      name,
      number,
      pos,
      role: ROLE_OF[pos],
      captain: i === 0,
      look: { hair, skin, hairColor, ...extra },
      stats: profile(a, d, v, t, i === 0 || pos === 'ARQ' ? 0.1 : 0),
      special: i === 0 ? c.star.special : 'canon',
      play: i === 0 ? c.star.play : undefined,
    })),
  };
}

// Colores de camiseta (índices de KITS en render/palette.ts):
// 0 rojo, 1 blanco, 2 azul, 3 negro, 4 amarillo, 5 verde, 6 celeste, 7 grana, 8 granate, 9 marrón, 10 azul marino, 11 verde oscuro.

// Planteles de la lámina v0.9 de Lucas (nombres, puestos y estrella como en su lámina).
// El aspecto lo dan sus dibujos (render/lamina-data.ts); look solo se usa si falta el dibujo.
export const LA_RIBERA = club({
  id: 'ribera', name: 'BOCA', short: 'RIB', kit: { shirt: 10, shorts: 10, gk: 12, pattern: 'band', trim: 4 },
  adtv: [3, 3, 2, 4], teamMove: 'pared', aggression: 0.55, star: { special: 'reloj', play: 'cano' },
  rows: [
    ['RIQUELME', 'ENG', 10, 2, 2, 0],
    ['GATTI', 'ARQ', 1, 2, 2, 0],
    ['BERMUDEZ', 'DEF', 2, 2, 2, 0],
    ['BATTAGLIA', 'VOL', 5, 2, 2, 0],
    ['PALERMO', 'DEL', 9, 2, 2, 0],
  ],
});

export const NUNEZ = club({
  id: 'nunez', name: 'RIVER PLATE', short: 'NUÑ', kit: { shirt: 1, shorts: 3, gk: 12, pattern: 'sash', trim: 0 },
  adtv: [3, 2, 3, 4], teamMove: 'mediavuelta', aggression: 0.45, star: { special: 'banda', play: 'globito' },
  rows: [
    ['LABRUNA', 'DEL', 9, 2, 2, 0],
    ['CARRIZO', 'ARQ', 1, 2, 2, 0],
    ['PASSARELLA', 'DEF', 2, 2, 2, 0],
    ['ALONSO', 'VOL', 5, 2, 2, 0],
    ['ORTEGA', 'ENG', 10, 2, 2, 0],
  ],
});

export const LOS_DIABLOS = club({
  id: 'indep', name: 'INDEPENDIENTE', short: 'DIA', kit: { shirt: 0, shorts: 10, gk: 12 },
  adtv: [3, 2, 4, 3], teamMove: 'contragolpe', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['BOCHINI', 'ENG', 10, 2, 2, 0],
    ['SANTORO', 'ARQ', 1, 2, 2, 0],
    ['PAVONI', 'DEF', 2, 2, 2, 0],
    ['BERTONI', 'VOL', 5, 2, 2, 0],
    ['ERICO', 'DEL', 9, 2, 2, 0],
  ],
});

export const LA_ACADEMIA = club({
  id: 'racing', name: 'RACING', short: 'ACA', kit: { shirt: 6, shorts: 3, gk: 12, pattern: 'stripes', trim: 1 },
  adtv: [3, 3, 4, 2], teamMove: 'carrera', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['MILITO', 'ENG', 10, 2, 2, 0],
    ['CEJAS', 'ARQ', 1, 2, 2, 0],
    ['PERFUMO', 'DEF', 2, 2, 2, 0],
    ['PAZ', 'VOL', 5, 2, 2, 0],
    ['LOPEZ', 'DEL', 9, 2, 2, 0],
  ],
});

export const EL_CICLON = club({
  id: 'sanlorenzo', name: 'SAN LORENZO', short: 'CIC', kit: { shirt: 10, shorts: 1, gk: 12, pattern: 'stripes', trim: 7 },
  adtv: [2, 3, 3, 4], teamMove: 'primertoque', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['SANFILIPPO', 'DEL', 9, 2, 2, 0],
    ['TORRICO', 'ARQ', 1, 2, 2, 0],
    ['COLOCCINI', 'DEF', 2, 2, 2, 0],
    ['ORTIGOZA', 'VOL', 5, 2, 2, 0],
    ['ROMAGNOLI', 'ENG', 10, 2, 2, 0],
  ],
});

export const EL_GLOBO = club({
  id: 'huracan', name: 'HURACAN', short: 'GLO', kit: { shirt: 1, shorts: 0, gk: 12, pattern: 'vee', trim: 0 },
  adtv: [3, 2, 3, 4], teamMove: 'pausa', aggression: 0.45, star: { special: 'canon' },
  rows: [
    ['HOUSEMAN', 'DEL', 9, 2, 2, 0],
    ['DIAZ', 'ARQ', 1, 2, 2, 0],
    ['CARRASCOSA', 'DEF', 2, 2, 2, 0],
    ['ARDILES', 'VOL', 5, 2, 2, 0],
    ['BRINDISI', 'ENG', 10, 2, 2, 0],
  ],
});

export const PINCHAS = club({
  id: 'estudiantes', name: 'ESTUDIANTES', short: 'PIN', kit: { shirt: 0, shorts: 3, gk: 12, pattern: 'stripes', trim: 1 },
  adtv: [2, 5, 2, 3], teamMove: 'presion', aggression: 0.7, star: { special: 'canon' },
  rows: [
    ['J.R. VERON', 'VOL', 5, 2, 2, 0],
    ['ANDUJAR', 'ARQ', 1, 2, 2, 0],
    ['AGUIRRE SUAREZ', 'DEF', 2, 2, 2, 0],
    ['J.S. VERON', 'ENG', 10, 2, 2, 0],
    ['CALDERON', 'DEL', 9, 2, 2, 0],
  ],
});

export const EL_LOBO = club({
  id: 'gimnasia', name: 'GIMNASIA', short: 'LOB', kit: { shirt: 1, shorts: 1, gk: 12, pattern: 'band', trim: 10 },
  adtv: [3, 3, 3, 3], teamMove: 'cambiofrente', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['SCHELOTTO', 'ENG', 10, 2, 2, 0],
    ['SESSA', 'ARQ', 1, 2, 2, 0],
    ['SAN ESTEBAN', 'DEF', 2, 2, 2, 0],
    ['TROGLIO', 'VOL', 5, 2, 2, 0],
    ['SOSA', 'DEL', 9, 2, 2, 0],
  ],
});

export const EL_FORTIN = club({
  id: 'velez', name: 'VELEZ', short: 'FOR', kit: { shirt: 1, shorts: 2, gk: 12, pattern: 'vee', trim: 2 },
  adtv: [4, 3, 2, 3], teamMove: 'triangulo', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['BIANCHI', 'ENG', 10, 2, 2, 0],
    ['CHILAVERT', 'ARQ', 1, 2, 2, 0],
    ['TROTTA', 'DEF', 2, 2, 2, 0],
    ['BASSEDAS', 'VOL', 5, 2, 2, 0],
    ['ASAD', 'DEL', 9, 2, 2, 0],
  ],
});

export const LA_LEPRA = club({
  id: 'newells', name: 'NEWELLS', short: 'LEP', kit: { shirt: 0, shorts: 3, gk: 12, pattern: 'halves', trim: 3 },
  adtv: [3, 3, 4, 2], teamMove: 'presionalta', aggression: 0.6, star: { special: 'canon' },
  rows: [
    ['MAXI R.', 'ENG', 10, 2, 2, 0],
    ['SCOPONI', 'ARQ', 1, 2, 2, 0],
    ['HEINZE', 'DEF', 2, 2, 2, 0],
    ['MARTINO', 'VOL', 5, 2, 2, 0],
    ['SCOCCO', 'DEL', 9, 2, 2, 0],
  ],
});

export const ARROYITO = club({
  id: 'central', name: 'R. CENTRAL', short: 'ARR', kit: { shirt: 2, shorts: 2, gk: 12, pattern: 'stripes', trim: 4 },
  adtv: [4, 3, 3, 2], teamMove: 'remate', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['KEMPES', 'ENG', 10, 2, 2, 0],
    ['BROUN', 'ARQ', 1, 2, 2, 0],
    ['BAUZA', 'DEF', 2, 2, 2, 0],
    ['PALMA', 'VOL', 5, 2, 2, 0],
    ['RUBEN', 'DEL', 9, 2, 2, 0],
  ],
});

export const LA_PATERNAL = club({
  id: 'argentinos', name: 'ARGENTINOS', short: 'PAT', kit: { shirt: 0, shorts: 1, gk: 12, pattern: 'band', trim: 1 },
  adtv: [3, 2, 3, 4], teamMove: 'cano', aggression: 0.45, star: { special: 'canon' },
  rows: [
    ['MARADONA', 'ENG', 10, 2, 2, 0],
    ['VIDALLE', 'ARQ', 1, 2, 2, 0],
    ['SORIN', 'DEF', 2, 2, 2, 0],
    ['BATISTA', 'VOL', 5, 2, 2, 0],
    ['BORGHI', 'DEL', 9, 2, 2, 0],
  ],
});

export const ALBIAZULES = club({
  id: 'talleres', name: 'TALLERES', short: 'ALB', kit: { shirt: 10, shorts: 10, gk: 12, pattern: 'stripes', trim: 1 },
  adtv: [3, 3, 4, 2], teamMove: 'contrapresion', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['WILLINGTON', 'ENG', 10, 2, 2, 0],
    ['HERRERA', 'ARQ', 1, 2, 2, 0],
    ['GANDOLFI', 'DEF', 2, 2, 2, 0],
    ['VALENCIA', 'VOL', 5, 2, 2, 0],
    ['BRAVO', 'DEL', 9, 2, 2, 0],
  ],
});

export const LOS_PIRATAS = club({
  id: 'belgrano', name: 'BELGRANO', short: 'PIR', kit: { shirt: 6, shorts: 3, gk: 12 },
  adtv: [3, 4, 2, 3], teamMove: 'pelotaparada', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['ARTIME', 'ENG', 10, 2, 2, 0],
    ['OLAVE', 'ARQ', 1, 2, 2, 0],
    ['AVELDANO', 'DEF', 2, 2, 2, 0],
    ['FARRE', 'VOL', 5, 2, 2, 0],
    ['SUAREZ', 'DEL', 9, 2, 2, 0],
  ],
});

export const GRANATES = club({
  id: 'lanus', name: 'LANUS', short: 'GRA', kit: { shirt: 8, shorts: 8, gk: 12 },
  adtv: [3, 3, 4, 2], teamMove: 'repliegue', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['SAND', 'DEL', 9, 2, 2, 0],
    ['MARCHESIN', 'ARQ', 1, 2, 2, 0],
    ['GOLTZ', 'DEF', 2, 2, 2, 0],
    ['VALERI', 'VOL', 5, 2, 2, 0],
    ['ACOSTA', 'ENG', 10, 2, 2, 0],
  ],
});

export const EL_TALADRO = club({
  id: 'banfield', name: 'BANFIELD', short: 'TAL', kit: { shirt: 11, shorts: 1, gk: 12, pattern: 'stripes', trim: 1 },
  adtv: [4, 3, 3, 2], teamMove: 'centros', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['GARRAFA', 'ENG', 10, 2, 2, 0],
    ['LUCCHETTI', 'ARQ', 1, 2, 2, 0],
    ['SANGUINETTI', 'DEF', 2, 2, 2, 0],
    ['ERVITI', 'VOL', 5, 2, 2, 0],
    ['CVITANICH', 'DEL', 9, 2, 2, 0],
  ],
});

export const CABALLITO = club({
  id: 'ferro', name: 'FERRO', short: 'CAB', kit: { shirt: 11, shorts: 1, gk: 12 },
  adtv: [2, 4, 3, 3], teamMove: 'presionbloque', aggression: 0.6, star: { special: 'canon' },
  rows: [
    ['MARCICO', 'ENG', 10, 2, 2, 0],
    ['BARISIO', 'ARQ', 1, 2, 2, 0],
    ['CUPER', 'DEF', 2, 2, 2, 0],
    ['SACCARDI', 'VOL', 5, 2, 2, 0],
    ['JUAREZ', 'DEL', 9, 2, 2, 0],
  ],
});

export const CALAMARES = club({
  id: 'platense', name: 'PLATENSE', short: 'CAL', kit: { shirt: 1, shorts: 9, gk: 12, pattern: 'band', trim: 9 },
  adtv: [2, 4, 4, 2], teamMove: 'bloquebajo', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['MAINERO', 'ENG', 10, 2, 2, 0],
    ['COZZI', 'ARQ', 1, 2, 2, 0],
    ['WERGIFKER', 'DEF', 2, 2, 2, 0],
    ['ESPINA', 'VOL', 5, 2, 2, 0],
    ['SPONTON', 'DEL', 9, 2, 2, 0],
  ],
});

/** Orden del menú: los 18 equipos de la lámina y los dos de prueba. */
export const TEAM_ORDER = [
  'ribera', 'nunez', 'indep', 'racing', 'sanlorenzo', 'huracan', 'estudiantes', 'gimnasia', 'velez',
  'newells', 'central', 'argentinos', 'talleres', 'belgrano', 'lanus', 'banfield', 'ferro', 'platense', 'kung', 'tigres',
];

export const TEAMS: Record<string, TeamDef> = Object.fromEntries(
  [LA_RIBERA, NUNEZ, LOS_DIABLOS, LA_ACADEMIA, EL_CICLON, EL_GLOBO, PINCHAS, EL_LOBO, EL_FORTIN, LA_LEPRA, ARROYITO, LA_PATERNAL, ALBIAZULES, LOS_PIRATAS, GRANATES, EL_TALADRO, CABALLITO, CALAMARES, KUNG_FC, RIVALES].map((t) => [t.id, t]),
);
