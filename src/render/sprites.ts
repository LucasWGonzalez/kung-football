// Sprites originales dibujados por código (16×32): cabezones de perfil, en el estilo de la lámina de Lucas.
// Cada sprite se arma con dos partes, como en la NES: cabeza (4 colores) y cuerpo (4 colores).
// Índices: 0 transparente, 1 contorno, 2 piel, 3 pelo, 4 blanco, 5 camiseta, 6 pantalón.

import type { Look, PState } from '../engine/types';

export interface Grid {
  w: number;
  h: number;
  px: Uint8Array;
}

export const C = { NONE: 0, LINE: 1, SKIN: 2, HAIR: 3, WHITE: 4, SHIRT: 5, SHORTS: 6, TRIM: 7 } as const;

function grid(w: number, h: number): Grid {
  return { w, h, px: new Uint8Array(w * h) };
}
function set(g: Grid, x: number, y: number, c: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.px[y * g.w + x] = c;
}
function get(g: Grid, x: number, y: number): number {
  return x >= 0 && y >= 0 && x < g.w && y < g.h ? g.px[y * g.w + x] : 0;
}
function rect(g: Grid, x0: number, y0: number, x1: number, y1: number, c: number): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(g, x, y, c);
}
/** Línea gruesa: dibuja un cuadrado de `w`×`w` en cada punto. */
function bar(g: Grid, x0: number, y0: number, x1: number, y1: number, w: number, c: number): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    rect(g, Math.round(x), Math.round(y), Math.round(x) + w - 1, Math.round(y) + w - 1, c);
  }
}
/** Contorno negro alrededor de todo lo dibujado. */
function outline(g: Grid): void {
  const add: number[] = [];
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      if (get(g, x, y) !== 0) continue;
      const n = [get(g, x - 1, y), get(g, x + 1, y), get(g, x, y - 1), get(g, x, y + 1)];
      if (n.some((v) => v > 1)) add.push(y * g.w + x);
    }
  for (const i of add) g.px[i] = C.LINE;
}
function blit(dst: Grid, src: Grid, ox: number, oy: number): void {
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const c = src.px[y * src.w + x];
      if (c) set(dst, ox + x, oy + y, c);
    }
}

export const HAIR_STYLES = 9;

/** Alto de la cabeza; el cuerpo arranca debajo (proporción cabezona de la lámina de Lucas). */
export const HEAD_H = 15;

/**
 * Cabeza cabezona de 16×15 de perfil, mirando a la derecha, en el estilo de la lámina
 * de Lucas: pelo con volumen atrás, ceja gruesa inclinada, un ojo, nariz y mentón marcados.
 * Peinados: 0 parado, 1 jopo, 2 corto con raya, 3 rapado, 4 melena, 5 gorra, 6 rulos,
 * 7 pelado, 8 colita. Extras: bigote, barba y vincha.
 */
export function head(look: Look, tilt = 0): Grid {
  const g = grid(16, 15);
  const S = C.SKIN;
  const H = C.HAIR;
  // Cráneo y cara de perfil: frente recta, nariz y mandíbula hacia adelante.
  rect(g, 4, 1, 11, 1, S);
  rect(g, 3, 2, 12, 2, S);
  rect(g, 2, 3, 13, 9, S);
  rect(g, 14, 6, 14, 8, S); // nariz
  rect(g, 3, 10, 14, 11, S); // mandíbula ancha
  rect(g, 5, 12, 13, 12, S); // mentón
  rect(g, 7, 13, 11, 13, S); // cuello
  const style = look.hair % HAIR_STYLES;
  // Pelo: casquete arriba y un poco atrás (la cara queda grande y despejada, como en la lámina).
  switch (style) {
    case 0: // parado en puntas
      rect(g, 2, 1, 12, 3, H);
      rect(g, 1, 3, 4, 7, H);
      for (const [x, y] of [[2, 0], [5, 0], [8, 0], [11, 0], [13, 1], [0, 4], [0, 6]]) set(g, x, y, H);
      rect(g, 9, 4, 11, 4, H);
      break;
    case 1: // jopo al frente
      rect(g, 2, 0, 12, 3, H);
      rect(g, 12, 1, 14, 3, H);
      rect(g, 1, 3, 4, 7, H);
      break;
    case 2: // corto, peinado al costado
      rect(g, 2, 1, 12, 3, H);
      rect(g, 1, 3, 4, 7, H);
      rect(g, 10, 4, 12, 4, H);
      break;
    case 3: // rapado
      rect(g, 3, 1, 11, 2, H);
      rect(g, 2, 3, 4, 5, H);
      break;
    case 4: // melena con puntas hasta la nuca
      rect(g, 1, 0, 13, 3, H);
      rect(g, 1, 3, 4, 10, H);
      for (const [x, y] of [[0, 4], [0, 7], [0, 10], [2, 11], [14, 1]]) set(g, x, y, H);
      rect(g, 10, 4, 12, 4, H);
      break;
    case 5: // gorra de arquero
      rect(g, 2, 0, 12, 3, H);
      rect(g, 9, 3, 15, 4, H);
      rect(g, 1, 3, 4, 6, H);
      break;
    case 6: // rulos con volumen
      rect(g, 0, 0, 14, 3, H);
      rect(g, 0, 3, 5, 9, H);
      for (const [x, y] of [[1, 0], [4, 0], [7, 0], [10, 0], [13, 0], [0, 5], [0, 8]]) set(g, x, y, C.NONE);
      rect(g, 9, 4, 12, 4, H);
      break;
    case 7: // pelado: pelo solo atrás y a los costados
      rect(g, 1, 4, 4, 8, H);
      rect(g, 2, 3, 3, 3, H);
      break;
    default: // colita: corto arriba y largo atrás
      rect(g, 2, 1, 12, 3, H);
      rect(g, 0, 3, 4, 12, H);
      break;
  }
  if (look.band) rect(g, 1, 3, 13, 4, C.WHITE); // vincha
  // Oreja.
  rect(g, 6, 7, 7, 8, S);
  set(g, 6, 9, C.LINE);
  // Ceja gruesa inclinada hacia la nariz (cara de pocos amigos).
  rect(g, 8, 5, 10, 5, C.LINE);
  rect(g, 10, 6, 13, 6, C.LINE);
  // Un ojo grande mirando adelante.
  rect(g, 10, 7, 12, 8, C.WHITE);
  rect(g, 12, 7 + tilt, 12, 8, C.LINE);
  if (look.face === 'barba') {
    rect(g, 6, 10, 13, 12, H);
    rect(g, 7, 13, 11, 13, H);
  }
  if (look.face === 'bigote' || look.face === 'barba') rect(g, 11, 9, 14, 9, H);
  // Boca.
  rect(g, 12, 10, 13, 10, C.LINE);
  outline(g);
  return g;
}

interface PoseDef {
  hip: [number, number];
  feet: [[number, number], [number, number]]; // pie trasero, pie delantero
  hands: [[number, number], [number, number]];
  lean: number; // corrimiento del torso
  headY: number;
}

// Cuerpo bajo y encorvado con los puños adelante, como en la lámina.
const POSES: Record<string, PoseDef> = {
  stand: { hip: [7, 27], feet: [[3, 30], [9, 30]], hands: [[1, 24], [14, 23]], lean: 0, headY: 0 },
  runA: { hip: [7, 27], feet: [[1, 29], [11, 30]], hands: [[14, 22], [1, 25]], lean: 1, headY: 1 },
  runB: { hip: [7, 27], feet: [[6, 30], [9, 29]], hands: [[2, 24], [14, 24]], lean: 1, headY: 0 },
  kick: { hip: [7, 27], feet: [[5, 30], [13, 27]], hands: [[0, 21], [13, 22]], lean: -1, headY: 0 },
  jump: { hip: [7, 26], feet: [[4, 29], [10, 29]], hands: [[0, 19], [15, 19]], lean: 0, headY: -1 },
  celebrate: { hip: [7, 27], feet: [[4, 30], [10, 30]], hands: [[0, 17], [15, 17]], lean: 0, headY: 0 },
  tackle: { hip: [7, 27], feet: [[2, 30], [10, 30]], hands: [[10, 23], [15, 23]], lean: 2, headY: 2 },
  hold: { hip: [7, 27], feet: [[5, 30], [9, 30]], hands: [[12, 22], [14, 22]], lean: 0, headY: 0 },
};

/** Fila donde empieza la cabeza: la figura ocupa las 23 filas de abajo, con la cabeza en dos tercios. */
export const HEAD_Y = 8;
const BODY_TOP = HEAD_Y + HEAD_H - 2; // el cuerpo arranca bajo el mentón

function leg(g: Grid, hx: number, hy: number, fx: number, fy: number): void {
  bar(g, hx, hy, fx, fy - 1, 3, C.SKIN);
  rect(g, Math.round(fx), Math.round(fy), Math.round(fx) + 3, Math.round(fy) + 1, C.LINE); // botín
}

function arm(g: Grid, sx: number, sy: number, hx: number, hy: number): void {
  bar(g, sx, sy, (sx + hx) / 2, (sy + hy) / 2, 3, C.SHIRT);
  bar(g, (sx + hx) / 2, (sy + hy) / 2, hx, hy, 2, C.SKIN);
  rect(g, Math.round(hx) - 1, Math.round(hy) - 1, Math.round(hx) + 1, Math.round(hy) + 2, C.SKIN); // puño grande
}

/** Cuerpo de 16×32 (la cabeza se dibuja aparte) mirando a la derecha. */
export type Pattern = 'plain' | 'band' | 'sash' | 'stripes' | 'halves' | 'vee';

export function body(poseName: string, pattern: Pattern = 'plain'): Grid {
  const p = POSES[poseName] ?? POSES.stand;
  const g = grid(16, 32);
  const [hx, hy] = p.hip;
  const t = p.lean;
  const top = BODY_TOP;
  leg(g, hx - 3, hy, p.feet[0][0], p.feet[0][1]);
  arm(g, 3 + t, top + 1, p.hands[0][0], p.hands[0][1]);
  rect(g, 2 + t, top, 13 + t, top + 4, C.SHIRT); // torso ancho y corto
  const y0 = top;
  const y1 = top + 4;
  if (pattern === 'band') rect(g, 2 + t, y0 + 2, 13 + t, y0 + 3, C.TRIM); // franja horizontal
  if (pattern === 'sash') bar(g, 3 + t, y0, 11 + t, y1 - 1, 2, C.TRIM); // banda diagonal
  if (pattern === 'stripes') for (let x = 3 + t; x <= 13 + t; x += 3) rect(g, x, y0, x, y1, C.TRIM); // bastones
  if (pattern === 'halves') rect(g, 8 + t, y0, 13 + t, y1, C.TRIM); // mitad y mitad
  if (pattern === 'vee') {
    bar(g, 3 + t, y0, 7 + t, y0 + 3, 1, C.TRIM);
    bar(g, 12 + t, y0, 8 + t, y0 + 3, 1, C.TRIM);
  }
  leg(g, hx + 1, hy, p.feet[1][0], p.feet[1][1]);
  rect(g, 2 + t, y1 + 1, 13 + t, hy, C.SHORTS); // pantalón
  arm(g, 12 + t, top + 1, p.hands[1][0], p.hands[1][1]);
  outline(g);
  return g;
}

/** Poses acostadas (barrida, caída, piso, volada del arquero): 32×16. */
export function lying(kind: 'slide' | 'fall' | 'down' | 'dive', look: Look): Grid {
  const g = grid(32, 16);
  if (kind === 'slide') {
    rect(g, 8, 8, 16, 12, C.SHIRT);
    rect(g, 16, 9, 20, 13, C.SHORTS);
    bar(g, 20, 11, 28, 12, 2, C.SKIN);
    bar(g, 28, 12, 30, 13, 2, C.SHIRT);
    bar(g, 19, 13, 24, 14, 2, C.SKIN);
    bar(g, 8, 12, 4, 14, 2, C.SKIN);
    outline(g);
    blit(g, head(look), -3, 0);
  } else if (kind === 'dive') {
    rect(g, 10, 6, 19, 10, C.SHIRT);
    rect(g, 4, 7, 9, 11, C.SHORTS);
    bar(g, 19, 6, 28, 5, 2, C.SHIRT);
    rect(g, 28, 4, 30, 6, C.WHITE); // guantes
    bar(g, 4, 9, 0, 11, 2, C.SKIN);
    outline(g);
    blit(g, head(look), 16, -1);
  } else {
    // Boca arriba; en 'fall' un poco levantado.
    const lift = kind === 'fall' ? -2 : 0;
    rect(g, 12, 9 + lift, 21, 13, C.SHIRT);
    rect(g, 6, 10, 11, 13, C.SHORTS);
    bar(g, 6, 12, 0, 12 + lift, 2, C.SKIN);
    rect(g, 0, 13 + lift, 1, 14 + lift, C.LINE);
    bar(g, 14, 9 + lift, 18, 5 + lift, 2, C.SKIN);
    outline(g);
    blit(g, head(look, 1), 18, 2 + lift);
  }
  return g;
}

/**
 * Las 36 poses de la plantilla de movimientos (docs/MOVIMIENTOS_JUGADORES.md), en el mismo orden.
 * Cada una es una clave de LAMINA_POSES ("equipo:puesto:pose") cuando Lucas la dibuja.
 */
export const POSE_KEYS = [
  'stand', 'walkA', 'walkB', 'runA', 'runB', 'crouch',
  'jumpUp', 'jump', 'onball', 'onmate', 'under',
  'kick', 'volley', 'header', 'flip', 'diveHeader', 'tornadoA', 'tornadoB', 'dribble',
  'slide', 'tackle', 'dropkick',
  'fall', 'down', 'roll', 'dizzy', 'electro',
  'throwin',
  'hold', 'throw', 'dive', 'gkjump', 'punch',
  'celebrate', 'celebrate2', 'sad',
  'cryA', 'cryA2', 'cryB', 'cryB2', // llanto (Lucas): parado o de rodillas, dos cuadros cada uno
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];

/** Pose a dibujar según el estado del jugador. Caminar y correr alternan dos cuadros. */
export function poseFor(state: PState, moving: boolean, frame: number, running: boolean, vz = 0): PoseKey {
  const alt = (period: number) => Math.floor(frame / period) % 2 === 0;
  switch (state) {
    case 'run':
      if (!moving) return 'stand';
      return running ? (alt(8) ? 'runA' : 'runB') : alt(10) ? 'walkA' : 'walkB';
    case 'jump':
      return vz > 0.4 ? 'jumpUp' : 'jump';
    case 'celebrate':
      return alt(12) ? 'celebrate' : 'celebrate2';
    case 'tornado':
      return alt(4) ? 'tornadoA' : 'tornadoB';
    case 'dizzy':
      return 'dizzy'; // el render además lo hace girar
    case 'electro':
      // Como en Goal 3, el electrocutado usa el mismo dibujo que el golpeado; el render
      // lo hace parpadear con su versión "rayos X" (o con el cuadro 'hitX' cuando esté dibujado).
      return 'fall';
    case 'sad':
      // Llanto (dibujo de Lucas). Cuál de los dos hace cada jugador lo elige el render (cryFor).
      return alt(8) ? 'cryA' : 'cryA2';
    default:
      return (POSE_KEYS as readonly string[]).includes(state) ? (state as PoseKey) : 'stand';
  }
}

/** Para el dibujo por código (equipos de prueba): pose equivalente de las 12 que tiene. */
const CODE_POSE: Partial<Record<PoseKey, string>> = {
  walkA: 'runA', walkB: 'runB', jumpUp: 'jump', volley: 'kick', header: 'jump', flip: 'jump', tornadoA: 'kick', tornadoB: 'kick',
  dribble: 'runA', dropkick: 'slide', diveHeader: 'dive', roll: 'down', crouch: 'stand', celebrate2: 'jump', gkjump: 'jump',
  punch: 'hold', throw: 'kick', throwin: 'hold', cryA: 'sad', cryA2: 'sad', cryB: 'sad', cryB2: 'sad',
};
export const codePose = (k: PoseKey): string => CODE_POSE[k] ?? k;

/** Sprite completo de un jugador para una pose (mirando a la derecha). */
export function playerSprite(look: Look, poseKey: PoseKey | string, pattern: Pattern = 'plain'): Grid {
  const pose = codePose(poseKey as PoseKey);
  if (pose === 'slide' || pose === 'fall' || pose === 'down' || pose === 'dive') return lying(pose, look);
  const g = grid(16, 32);
  blit(g, body(pose, pattern), 0, 0);
  const lean = POSES[pose]?.lean ?? 0;
  blit(g, head(look), lean > 0 ? 1 : 0, HEAD_Y + (POSES[pose]?.headY ?? 0));
  return g;
}

/** Pelota de 8×8 con dos fases de giro. */
// Pelota redonda (8×8): '#' contorno, '.' blanco, 's' sombra, 'p' gajo negro.
const BALL_ROWS = ['  ####  ', ' #....# ', '#......#', '#......#', '#......#', '#.....s#', ' #..ss# ', '  ####  '];
// Gajos en cuatro posiciones: al rodar pasan de una a la otra y la pelota parece girar.
const BALL_SPOTS: [number, number][][] = [
  [[3, 2], [4, 2], [3, 3], [4, 3], [1, 5], [6, 4]],
  [[4, 3], [5, 3], [4, 4], [5, 4], [2, 1], [1, 5]],
  [[3, 4], [4, 4], [3, 5], [4, 5], [6, 2], [1, 2]],
  [[2, 3], [3, 3], [2, 4], [3, 4], [5, 1], [6, 5]],
];

export function ballSprite(phase: number, squash = false): Grid {
  const g = grid(8, 8);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const ch = BALL_ROWS[y][x];
      if (ch === '#') set(g, x, y, C.LINE);
      else if (ch === '.') set(g, x, y, C.WHITE);
      else if (ch === 's') set(g, x, y, C.SKIN);
    }
  for (const [x, y] of BALL_SPOTS[((phase % 4) + 4) % 4]) if (get(g, x, y) !== C.LINE) set(g, x, y, C.LINE);
  if (!squash) return g;
  // Aplastada al picar: 10×6.
  const q = grid(10, 6);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) q.px[y * 10 + x] = g.px[Math.min(7, Math.round((y * 7) / 5)) * 8 + Math.min(7, Math.round((x * 7) / 9))];
  return q;
}

/**
 * La pelota transformada por un especial. Colores: LINE contorno, WHITE claro,
 * SHIRT color principal, TRIM color secundario (los pone la escena).
 */
export function formSprite(form: string, phase: number): Grid {
  let g: Grid;
  switch (form) {
    case 'reloj': {
      // Reloj de arena con la arena cayendo.
      g = grid(10, 12);
      rect(g, 0, 0, 9, 1, C.SHIRT);
      rect(g, 0, 10, 9, 11, C.SHIRT);
      for (let y = 2; y <= 9; y++) {
        const w = Math.abs(y - 5.5) - 0.5;
        rect(g, Math.round(4.5 - w), y, Math.round(4.5 + w), y, C.WHITE);
      }
      rect(g, 3, 8 - (phase % 2), 6, 9, C.TRIM);
      set(g, 4 + (phase % 2), 5, C.TRIM);
      break;
    }
    case 'banda':
      // Banda roja diagonal que flamea.
      g = grid(14, 8);
      bar(g, 0, 6 - (phase % 2), 12, 0 + (phase % 2), 2, C.TRIM);
      rect(g, 5, 2, 8, 5, C.WHITE);
      break;
    case 'bolita':
      g = grid(4, 4);
      rect(g, 0, 0, 3, 3, C.WHITE);
      set(g, 1 + (phase % 2), 1, C.LINE);
      break;
    case 'globo':
      // Globo aerostático con canasta.
      g = grid(10, 14);
      rect(g, 2, 0, 7, 0, C.SHIRT);
      rect(g, 1, 1, 8, 6, C.SHIRT);
      rect(g, 2, 7, 7, 7, C.SHIRT);
      rect(g, 3 + (phase % 2), 1, 4 + (phase % 2), 6, C.WHITE);
      rect(g, 3, 8, 3, 10, C.LINE);
      rect(g, 6, 8, 6, 10, C.LINE);
      rect(g, 3, 11, 6, 13, C.TRIM);
      break;
    default:
      return ballSprite(phase);
  }
  outline(g);
  return g;
}

/**
 * Llanto después del gol en contra: como en Goal 3 son dos dibujos distintos. Algunos jugadores
 * lloran parados a los gritos y otros de rodillas golpeando el piso; cada uno alterna sus dos cuadros.
 */
export function cryFor(playerId: number, frame: number): PoseKey {
  const kneel = playerId % 2 === 1;
  const second = Math.floor((frame + playerId * 3) / 8) % 2 === 1;
  return kneel ? (second ? 'cryB2' : 'cryB') : second ? 'cryA2' : 'cryA';
}
