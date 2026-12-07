import type { Weather } from './weather';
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
  | 'celebrate'
  | 'dizzy' // mareado por un especial rival
  | 'electro' // electrocutado por un rayo o por la pelota electrificada
  // Jugadas de Goal 3 (ver docs/MOVIMIENTOS_JUGADORES.md)
  | 'crouch' // agachado: al caer de un salto o al levantarse
  | 'volley' // volea
  | 'header' // cabezazo en el aire
  | 'flip' // chilena
  | 'diveHeader' // palomita
  | 'tornado' // patada girando en el aire
  | 'dribble' // gambeta: amague al costado con la pelota
  | 'dropkick' // patada voladora
  | 'onball' // parado sobre la pelota
  | 'onmate' // parado sobre un compañero
  | 'under' // con un compañero encima
  | 'roll' // rodando después de caer
  | 'gkjump' // arquero saltando a atajar
  | 'punch' // arquero despejando de puño
  | 'throw' // arquero sacando con la mano
  | 'throwin' // lateral
  | 'sad'; // bronca después de un gol en contra

/** Rasgos visuales: se cambian sin tocar el motor. */
export interface Look {
  hair: number; // índice de peinado
  skin: number; // índice de tono de piel
  hairColor: number;
  face?: 'bigote' | 'barba'; // vello facial
  band?: boolean; // vincha
}

/** Puesto en fútbol 5. */
export type Pos = 'ARQ' | 'DEF' | 'VOL' | 'ENG' | 'DEL';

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
  pos: Pos;
  captain: boolean;
  name: string;
  number: number;
  look: Look;
  stats: Stats;
  special: string; // id del supertiro
  play: string; // id del especial de juego ('' si no tiene)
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
  quickReturn: number; // pared: devuelve el pase al capitán mientras > 0
  link: number; // compañero de abajo (onmate) o de arriba (under); −1 si no hay
  dashJump: boolean; // el salto arrancó corriendo (tornado)
  wantRoll: number; // −1/0/1: dirección para rodar al caer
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
  form: string; // en qué se transformó la pelota ('' = pelota normal)
  formTimer: number;
  reserved: number; // solo este jugador puede tomarla mientras reservedTimer > 0
  reservedTimer: number;
  spin: number; // efecto: cuánto dobla la pelota por cuadro mientras vuela recto
  wet: number; // cuadros que sigue mojada (pasó por un charco)
  charged: number; // cuadros que sigue electrificada (le cayó un rayo)
}

export type Phase = 'kickoff' | 'play' | 'goal' | 'halftime' | 'restart' | 'end';

export interface TeamInfo {
  id?: string; // id del plantel (para buscar sus dibujos)
  name: string;
  short: string;
  shirt: number; // índices de paleta
  shorts: number;
  gkShirt: number;
  pattern?: 'plain' | 'band' | 'sash' | 'stripes' | 'halves' | 'vee'; // dibujo de la camiseta
  trim?: number; // color de la franja o banda
  teamMove?: string; // movimiento de equipo (ver specials.ts)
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
  charge: [number, number]; // barra del especial de juego de cada equipo (0–100)
  env: Env;
}

/** Condiciones de la cancha del partido. */
export interface Env {
  stadium: string;
  home: Team | null; // dueño de casa (null = neutral)
  roll: number; // rozamiento de la pelota al rodar (base de la cancha; el terreno de cada punto lo ajusta)
  wind: number; // empuje del viento en X (px/cuadro² sobre la pelota en el aire)
  beat: number; // cuadros restantes de "la cancha late" (temblor)
  weather: Weather; // clima (engine/weather.ts)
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
  lastVert: number; // última vertical apretada (−1 arriba, 1 abajo) para la gambeta
  lastVertFrame: number;
  running: boolean;
  aHeld: number;
  bHeld: number;
}

export const NO_BUTTONS: Buttons = { left: false, right: false, up: false, down: false, a: false, b: false };
