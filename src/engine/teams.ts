import type { Look, Role, Stats, TeamInfo } from './types';

export interface RosterEntry {
  name: string;
  number: number;
  role: Role;
  captain?: boolean;
  look: Look;
  stats: Stats;
  special: string;
}

export interface TeamDef {
  info: Omit<TeamInfo, 'attackDir' | 'human'>;
  roster: RosterEntry[]; // orden: capitán, MF, MF, DF, DF, GK
}

const s = (power: number, shoot: number, defense: number, speed: number): Stats => ({ power, shoot, defense, speed });

// Equipos y jugadores originales (nombres, caras y supertiros inventados).
export const KUNG_FC: TeamDef = {
  info: { name: 'KUNG FC', short: 'KUN', shirt: 0, shorts: 1, gkShirt: 4, aggression: 0.5 },
  roster: [
    { name: 'RAYO', number: 9, role: 'MF', captain: true, look: { hair: 0, skin: 0, hairColor: 0 }, stats: s(0.8, 0.8, 0.6, 0.7), special: 'canon' },
    { name: 'TANO', number: 10, role: 'FW', look: { hair: 1, skin: 1, hairColor: 1 }, stats: s(0.7, 0.8, 0.4, 0.8), special: 'curva' },
    { name: 'PIPO', number: 8, role: 'MF', look: { hair: 2, skin: 0, hairColor: 0 }, stats: s(0.6, 0.6, 0.6, 0.7), special: 'zigzag' },
    { name: 'BETO', number: 2, role: 'DF', look: { hair: 3, skin: 2, hairColor: 0 }, stats: s(0.8, 0.5, 0.8, 0.5), special: 'bomba' },
    { name: 'NENO', number: 4, role: 'DF', look: { hair: 4, skin: 1, hairColor: 2 }, stats: s(0.7, 0.4, 0.8, 0.6), special: 'pique' },
    { name: 'MURO', number: 1, role: 'GK', look: { hair: 5, skin: 0, hairColor: 0 }, stats: s(0.9, 0.5, 0.9, 0.5), special: 'canon' },
  ],
};

export const RIVALES: TeamDef = {
  info: { name: 'TIGRES', short: 'TIG', shirt: 2, shorts: 3, gkShirt: 5, aggression: 0.6 },
  roster: [
    { name: 'GARRA', number: 7, role: 'MF', captain: true, look: { hair: 1, skin: 2, hairColor: 0 }, stats: s(0.8, 0.7, 0.6, 0.7), special: 'bomba' },
    { name: 'FLACO', number: 11, role: 'FW', look: { hair: 2, skin: 0, hairColor: 1 }, stats: s(0.6, 0.8, 0.3, 0.8), special: 'zigzag' },
    { name: 'CHINO', number: 6, role: 'MF', look: { hair: 0, skin: 1, hairColor: 0 }, stats: s(0.6, 0.6, 0.5, 0.7), special: 'curva' },
    { name: 'TORO', number: 3, role: 'DF', look: { hair: 3, skin: 1, hairColor: 0 }, stats: s(0.9, 0.4, 0.8, 0.5), special: 'canon' },
    { name: 'LALO', number: 5, role: 'DF', look: { hair: 4, skin: 2, hairColor: 2 }, stats: s(0.7, 0.4, 0.7, 0.6), special: 'pique' },
    { name: 'GATO', number: 1, role: 'GK', look: { hair: 5, skin: 1, hairColor: 0 }, stats: s(0.8, 0.5, 0.85, 0.6), special: 'bomba' },
  ],
};

/** Posiciones de saque medidas en Goal 3 para el equipo que ataca a la derecha. */
export const KICKOFF_LEFT: [number, number][] = [
  [500, 192], // capitán con la pelota
  [500, 152],
  [500, 232],
  [304, 128],
  [304, 256],
  [160, 192], // arquero
];
/** Equipo de la derecha (medido). */
export const KICKOFF_RIGHT: [number, number][] = [
  [624, 192],
  [560, 128],
  [560, 256],
  [768, 128],
  [768, 256],
  [864, 192],
];

/** Posición base de cada puesto para la IA, para el equipo que ataca a la derecha. */
export const HOME_LEFT: [number, number][] = [
  [470, 192],
  [560, 120],
  [560, 264],
  [320, 136],
  [320, 248],
  [160, 192],
];
