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

// Planteles de la lámina de Lucas (docs/PLANTELES.md). Rasgos dibujados a partir del
// jugador en que se inspira cada uno; caras y nombres de club son propios.
export const LA_RIBERA = club({
  id: 'ribera', name: 'LA RIBERA', short: 'RIB', kit: { shirt: 10, shorts: 10, gk: 5, pattern: 'band', trim: 4 },
  adtv: [3, 3, 2, 4], teamMove: 'pared', aggression: 0.55, star: { special: 'reloj', play: 'cano' },
  rows: [
    ['RIQUELMO', 'ENG', 10, 2, 2, 1], // J. Riquelme
    ['LOCO GATO', 'ARQ', 1, 4, 0, 0, { band: true }], // H. Gatti
    ['PATRON', 'DEF', 2, 3, 2, 3], // J. Bermúdez
    ['BATTA', 'VOL', 5, 0, 0, 0], // S. Battaglia
    ['PALERMO', 'DEL', 9, 1, 3, 0], // M. Palermo
  ],
});

export const NUNEZ = club({
  id: 'nunez', name: 'NUÑEZ', short: 'NUÑ', kit: { shirt: 1, shorts: 3, gk: 4, pattern: 'sash', trim: 0 },
  adtv: [3, 2, 3, 4], teamMove: 'mediavuelta', aggression: 0.45, star: { special: 'banda', play: 'globito' },
  rows: [
    ['LABRONA', 'DEL', 9, 2, 2, 0, { face: 'bigote' }], // A. Labruna
    ['DON AMADEO', 'ARQ', 1, 2, 2, 0], // A. Carrizo
    ['KAISER', 'DEF', 6, 0, 0, 0], // D. Passarella
    ['BETITO', 'VOL', 8, 4, 1, 0, { face: 'bigote' }], // N. Alonso
    ['BURRITO', 'ENG', 10, 4, 2, 1], // A. Ortega
  ],
});

export const LOS_DIABLOS = club({
  id: 'indep', name: 'LOS DIABLOS', short: 'DIA', kit: { shirt: 0, shorts: 10, gk: 3 },
  adtv: [3, 2, 4, 3], teamMove: 'contragolpe', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['BOCHIN', 'ENG', 10, 7, 0, 0], // R. Bochini
    ['SANTO', 'ARQ', 1, 2, 2, 0], // M. Santoro
    ['TOLO', 'DEF', 2, 0, 2, 1], // R. Funes
    ['PEPE', 'VOL', 7, 6, 0, 0], // J. Burruchaga
    ['YAGUI', 'DEL', 9, 1, 2, 1, { face: 'bigote' }], // J. Yazalde
  ],
});

export const LA_ACADEMIA = club({
  id: 'racing', name: 'LA ACADEMIA', short: 'ACA', kit: { shirt: 6, shorts: 3, gk: 5, pattern: 'stripes', trim: 1 },
  adtv: [3, 3, 4, 2], teamMove: 'carrera', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['MILOTA', 'ENG', 22, 3, 2, 0, { face: 'barba' }], // D. Milito
    ['FILLOLITO', 'ARQ', 1, 6, 0, 0], // U. Fillol
    ['PERFUMO', 'DEF', 2, 2, 2, 0], // R. Perfumo
    ['MOSTAZA', 'VOL', 5, 0, 0, 0], // R. Merlo
    ['LOCO CORBATA', 'DEL', 7, 2, 2, 2], // O. Corbatta
  ],
});

export const EL_CICLON = club({
  id: 'sanlorenzo', name: 'EL CICLON', short: 'CIC', kit: { shirt: 10, shorts: 1, gk: 4, pattern: 'stripes', trim: 7 },
  adtv: [2, 3, 3, 4], teamMove: 'primertoque', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['SANFELIPE', 'ENG', 10, 2, 2, 0], // J. Sanfilippo
    ['ROMULO', 'ARQ', 1, 0, 0, 0], // R. Monges
    ['CACHO', 'DEF', 6, 6, 2, 0, { face: 'bigote' }], // O. Ruggeri
    ['PIPO', 'VOL', 8, 0, 0, 1], // A. Gómez
    ['EL GRINGO', 'DEL', 9, 1, 3, 0], // H. Scotta
  ],
});

export const EL_GLOBO = club({
  id: 'huracan', name: 'EL GLOBO', short: 'GLO', kit: { shirt: 1, shorts: 0, gk: 3, pattern: 'vee', trim: 0 },
  adtv: [3, 2, 3, 4], teamMove: 'pausa', aggression: 0.45, star: { special: 'canon' },
  rows: [
    ['JAUSEMAN', 'ENG', 7, 4, 2, 1], // R. Houseman
    ['DIDA', 'ARQ', 1, 0, 0, 0], // H. Baley
    ['SPOSITO', 'DEF', 2, 2, 0, 0], // M. Spósito
    ['BRINDISI', 'VOL', 10, 6, 0, 0, { face: 'bigote' }], // M. Brindisi
    ['BALDOMERO', 'DEL', 9, 0, 2, 1], // D. Baldomero
  ],
});

export const PINCHAS = club({
  id: 'estudiantes', name: 'PINCHAS', short: 'PIN', kit: { shirt: 0, shorts: 3, gk: 5, pattern: 'stripes', trim: 1 },
  adtv: [2, 5, 2, 3], teamMove: 'presion', aggression: 0.7, star: { special: 'canon' },
  rows: [
    ['LA BRUJA', 'ENG', 11, 7, 2, 1, { face: 'bigote' }], // J. R. Verón
    ['POLETTI', 'ARQ', 1, 2, 2, 0], // A. Poletti
    ['MANERA', 'DEF', 3, 0, 0, 0], // R. Malbernat
    ['PACHAME', 'VOL', 5, 7, 0, 0], // C. Pachamé
    ['VERON', 'DEL', 8, 3, 0, 0], // J. S. Verón
  ],
});

export const EL_LOBO = club({
  id: 'gimnasia', name: 'EL LOBO', short: 'LOB', kit: { shirt: 1, shorts: 1, gk: 4, pattern: 'band', trim: 10 },
  adtv: [3, 3, 3, 3], teamMove: 'cambiofrente', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['CHELOTTO', 'ENG', 7, 2, 2, 0], // G. Barros Schelotto
    ['SESSA', 'ARQ', 1, 8, 0, 0], // O. Sessa
    ['CHIROLA', 'DEF', 2, 0, 2, 1], // J. Durán
    ['PUCHO', 'VOL', 5, 0, 0, 0], // P. Morant
    ['LOBO VARGAS', 'DEL', 9, 6, 2, 1], // C. Vargas
  ],
});

export const EL_FORTIN = club({
  id: 'velez', name: 'EL FORTIN', short: 'FOR', kit: { shirt: 1, shorts: 2, gk: 0, pattern: 'vee', trim: 2 },
  adtv: [4, 3, 2, 3], teamMove: 'triangulo', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['BIANCHI', 'ENG', 9, 2, 0, 0, { face: 'bigote' }], // C. Bianchi
    ['CHILA', 'ARQ', 1, 3, 2, 1], // J. L. Chilavert
    ['TROTTA', 'DEF', 2, 0, 0, 0], // R. Trotta
    ['BASUALDO', 'VOL', 5, 8, 3, 0], // J. C. Basualdo
    ['ASADITO', 'DEL', 11, 0, 2, 1], // O. Asad
  ],
});

export const LA_LEPRA = club({
  id: 'newells', name: 'LA LEPRA', short: 'LEP', kit: { shirt: 0, shorts: 3, gk: 4, pattern: 'halves', trim: 3 },
  adtv: [3, 3, 4, 2], teamMove: 'presionalta', aggression: 0.6, star: { special: 'canon' },
  rows: [
    ['LA FIERA', 'ENG', 11, 0, 0, 0], // M. Rodríguez
    ['SCOPONI', 'ARQ', 1, 2, 0, 0], // N. Scoponi
    ['POCHE', 'DEF', 6, 4, 0, 0], // M. Pochettino
    ['BERNARDI', 'VOL', 5, 0, 1, 0], // L. Bernardi
    ['TATA MARTINO', 'DEL', 10, 2, 2, 0], // G. Martino
  ],
});

export const ARROYITO = club({
  id: 'central', name: 'ARROYITO', short: 'ARR', kit: { shirt: 2, shorts: 2, gk: 5, pattern: 'stripes', trim: 4 },
  adtv: [4, 3, 3, 2], teamMove: 'remate', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['EL MATADOR', 'ENG', 10, 4, 2, 0], // M. Kempes
    ['ABBONDI', 'ARQ', 1, 3, 0, 0], // R. Abbondanzieri
    ['CHIQUI', 'DEF', 2, 0, 2, 1], // J. R. Balbis
    ['RUBEN', 'VOL', 5, 0, 0, 0], // R. Marchetti
    ['PICHI', 'DEL', 9, 4, 2, 2], // O. Palma
  ],
});

export const LA_PATERNAL = club({
  id: 'argentinos', name: 'LA PATERNAL', short: 'PAT', kit: { shirt: 0, shorts: 1, gk: 4, pattern: 'band', trim: 1 },
  adtv: [3, 2, 3, 4], teamMove: 'cano', aggression: 0.45, star: { special: 'canon' },
  rows: [
    ['EL PELUSA', 'ENG', 10, 6, 2, 1], // D. Maradona
    ['CHALO', 'ARQ', 1, 2, 2, 0], // S. Marín
    ['BORDI', 'DEF', 2, 0, 0, 0], // C. Bordón
    ['COCCIA', 'VOL', 5, 2, 0, 0], // C. Coccia
    ['BATISTA', 'DEL', 9, 6, 0, 0, { face: 'bigote' }], // L. Batista
  ],
});

export const ALBIAZULES = club({
  id: 'talleres', name: 'ALBIAZULES', short: 'ALB', kit: { shirt: 10, shorts: 10, gk: 4, pattern: 'stripes', trim: 1 },
  adtv: [3, 3, 4, 2], teamMove: 'contrapresion', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['WILLINGTON', 'ENG', 10, 2, 2, 0], // D. Willington
    ['LA MURALLA', 'ARQ', 1, 3, 2, 0, { face: 'barba' }], // G. Herrera
    ['GORDILLO', 'DEF', 2, 0, 0, 0], // J. Gandolfi
    ['CUQUI', 'VOL', 5, 0, 0, 1], // D. Cuello
    ['VALENCIA', 'DEL', 9, 4, 0, 0], // D. Valencia
  ],
});

export const LOS_PIRATAS = club({
  id: 'belgrano', name: 'LOS PIRATAS', short: 'PIR', kit: { shirt: 6, shorts: 3, gk: 5 },
  adtv: [3, 4, 2, 3], teamMove: 'pelotaparada', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['LUIFA', 'ENG', 9, 7, 0, 0], // L. F. Artime
    ['OLAVETO', 'ARQ', 1, 3, 2, 1], // J. C. Olave
    ['SARRIA', 'DEF', 2, 0, 2, 1], // R. Sarría
    ['TETE', 'VOL', 5, 0, 2, 1], // T. González
    ['REINA', 'DEL', 11, 2, 0, 0], // L. Reina
  ],
});

export const GRANATES = club({
  id: 'lanus', name: 'GRANATES', short: 'GRA', kit: { shirt: 8, shorts: 8, gk: 4 },
  adtv: [3, 3, 4, 2], teamMove: 'repliegue', aggression: 0.5, star: { special: 'canon' },
  rows: [
    ['PEPE ARANA', 'DEL', 9, 3, 2, 1], // J. Sand
    ['BOSSIO', 'ARQ', 1, 0, 0, 0], // C. Bossio
    ['HOYOS', 'DEF', 2, 0, 2, 1], // C. Hoyos
    ['LUNA', 'VOL', 5, 2, 0, 0], // D. Luna
    ['KUDELCA', 'ENG', 10, 2, 3, 0], // F. Kudelka
  ],
});

export const EL_TALADRO = club({
  id: 'banfield', name: 'EL TALADRO', short: 'TAL', kit: { shirt: 11, shorts: 1, gk: 4, pattern: 'stripes', trim: 1 },
  adtv: [4, 3, 3, 2], teamMove: 'centros', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['GARRA', 'ENG', 10, 3, 2, 0], // J. L. "Garrafa" Sánchez
    ['ENRIQUE', 'ARQ', 1, 2, 0, 0], // E. Bologna
    ['VITALE', 'DEF', 2, 0, 0, 0], // H. Vitale
    ['BETO', 'VOL', 5, 0, 2, 1], // B. Búbalo
    ['ERVITTI', 'DEL', 9, 1, 0, 0], // W. Erviti
  ],
});

export const CABALLITO = club({
  id: 'ferro', name: 'CABALLITO', short: 'CAB', kit: { shirt: 11, shorts: 1, gk: 4 },
  adtv: [2, 4, 3, 3], teamMove: 'presionbloque', aggression: 0.6, star: { special: 'canon' },
  rows: [
    ['MARSICO', 'ENG', 10, 8, 0, 0], // A. Márcico
    ['BARISIO', 'ARQ', 1, 0, 0, 0], // C. Barisio
    ['AYALA', 'DEF', 2, 2, 2, 1], // J. Ayala
    ['PATO', 'VOL', 5, 0, 0, 0], // P. Sosa
    ['ARTIME JR', 'DEL', 9, 7, 0, 0], // J. C. Artime
  ],
});

export const CALAMARES = club({
  id: 'platense', name: 'CALAMARES', short: 'CAL', kit: { shirt: 1, shorts: 9, gk: 5, pattern: 'band', trim: 9 },
  adtv: [2, 4, 4, 2], teamMove: 'bloquebajo', aggression: 0.55, star: { special: 'canon' },
  rows: [
    ['MAHER', 'ENG', 10, 0, 0, 0, { face: 'barba' }], // G. Mainero
    ['COZZI', 'ARQ', 1, 2, 0, 0], // J. Cozzi
    ['GOMEZ', 'DEF', 2, 0, 2, 1], // R. Gómez
    ['COQUI', 'VOL', 5, 0, 0, 0], // A. Cinto
    ['TABARES', 'DEL', 9, 2, 2, 1], // T. Tabares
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
