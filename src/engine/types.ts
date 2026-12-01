export type Team = 0 | 1;
export type Role = 'GK' | 'DF' | 'MF' | 'FW';

export type PState =
  | 'stand'
  | 'run'
  | 'kick'
  | 'jump'
  | 'slide'
  | 'tackle'
  | 'fall'
  | 'down'
  | 'dive'
  | 'hold'
  | 'celebrate';

/** Rasgos visuales: se cambian sin tocar el motor. */
export interface Look {
  hair: number; // índice de peinado
  skin: number; // índice de tono de piel
  hairColor: number;
}

export interface Stats {
  power: number; // 0–1: fuerza de tiro y aguante
  shoot: number; // 0–1: precisión y supertiro
  defense: number; // 0–1: robo y resistencia
  speed: number; // 0–1
}

export interface Player {
  id: number;
  team: Team;
  role: Role;
  captain: boolean;
  name: string;
  number: number;
  look: Look;
  stats: Stats;
  special: string; // id del supertiro
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fx: -1 | 1; // hacia dónde mira el sprite
  dirX: number; // última dirección de movimiento (normalizada)
  dirY: number;
  state: PState;
  timer: number; // cuadros restantes del estado actual
  running: boolean;
  cooldown: number; // no puede tocar la pelota ni atacar mientras > 0
  homeX: number;
  homeY: number;
  aiTimer: number; // demora de decisión de la IA
  withBallJump: boolean; // salta llevando la pelota (supertiro)
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  owner: number; // id del jugador o -1
  flat: number; // cuadros de vuelo recto restantes (tiros)
  special: string; // supertiro activo ('' si no)
  lastTouch: Team;
  lastKicker: number;
  noPickup: number; // el último pateador no puede recogerla mientras > 0
}

export type Phase = 'kickoff' | 'play' | 'goal' | 'halftime' | 'restart' | 'end';

export interface TeamInfo {
  name: string;
  short: string;
  shirt: number; // índices de paleta
  shorts: number;
  gkShirt: number;
  attackDir: 1 | -1;
  human: boolean;
  aggression: number; // 0–1
}

export type GameEvent =
  | { type: 'pass'; team: Team }
  | { type: 'shot'; team: Team; special: string }
  | { type: 'goal'; team: Team }
  | { type: 'whistle' }
  | { type: 'tackle' }
  | { type: 'knockdown' }
  | { type: 'catch' }
  | { type: 'bounce' }
  | { type: 'jump' };

export interface Restart {
  team: Team;
  x: number;
  y: number;
  kind: 'throw' | 'goalkick' | 'corner';
}

export interface Order {
  kind: 'pass' | 'shoot' | 'slide' | 'tackle';
  frames: number;
}

export interface Match {
  teams: [TeamInfo, TeamInfo];
  players: Player[];
  ball: Ball;
  score: [number, number];
  half: 1 | 2;
  clockFrames: number; // cuadros jugados en este tiempo
  phase: Phase;
  phaseTimer: number;
  kickoffTeam: Team;
  restart: Restart | null;
  lastGoal: Team | null;
  frame: number;
  seed: number;
  events: GameEvent[];
  input: InputState;
  order: Order | null; // orden del capitán humano a un compañero
}

/** Estado de los botones del jugador humano en este cuadro (mantenidos). */
export interface Buttons {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  a: boolean;
  b: boolean;
}

export interface InputState {
  prev: Buttons;
  lastTapDir: string;
  lastTapFrame: number;
  running: boolean;
  aHeld: number;
  bHeld: number;
}

export const NO_BUTTONS: Buttons = { left: false, right: false, up: false, down: false, a: false, b: false };
