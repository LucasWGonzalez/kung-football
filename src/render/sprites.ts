// Sprites originales dibujados por código, en la escala de Goal 3 (16×32, cabeza grande).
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

/**
 * Cabeza de 16×13 en tres cuartos, mirando a la derecha. Dibujo propio: cara ancha,
 * cejas gruesas y ojos grandes. Peinados: 0 parado, 1 jopo, 2 corto con raya, 3 rapado,
 * 4 melena, 5 gorra, 6 rulos, 7 pelado, 8 colita. Extras: bigote, barba y vincha.
 */
export function head(look: Look, tilt = 0): Grid {
  const g = grid(16, 13);
  // Cara ancha y redondeada.
  rect(g, 4, 1, 11, 1, C.SKIN);
  rect(g, 3, 2, 12, 2, C.SKIN);
  rect(g, 2, 3, 13, 9, C.SKIN);
  rect(g, 3, 10, 12, 10, C.SKIN);
  rect(g, 4, 11, 11, 11, C.SKIN);
  const H = C.HAIR;
  switch (look.hair % HAIR_STYLES) {
    case 0: // pelo parado
      rect(g, 2, 1, 13, 3, H);
      rect(g, 2, 3, 4, 6, H);
      for (const x of [3, 6, 9, 12]) rect(g, x, 0, x + 1, 0, H);
      break;
    case 1: // jopo al frente
      rect(g, 3, 0, 12, 3, H);
      rect(g, 2, 2, 4, 7, H);
      rect(g, 10, 3, 14, 4, H);
      break;
    case 2: // corto con raya
      rect(g, 3, 1, 12, 3, H);
      rect(g, 2, 3, 3, 6, H);
      set(g, 8, 1, C.SKIN);
      break;
    case 3: // rapado
      rect(g, 4, 1, 11, 2, H);
      break;
    case 4: // melena hasta el cuello
      rect(g, 2, 1, 13, 3, H);
      rect(g, 1, 2, 4, 12, H);
      rect(g, 12, 2, 13, 4, H);
      break;
    case 5: // gorra de arquero
      rect(g, 2, 0, 13, 3, H);
      rect(g, 9, 3, 15, 4, H);
      break;
    case 6: // rulos con volumen
      rect(g, 1, 0, 14, 3, H);
      rect(g, 0, 2, 4, 9, H);
      for (const x of [1, 4, 7, 10, 13]) set(g, x, 0, C.NONE);
      for (const y of [4, 7]) set(g, 0, y, C.NONE);
      rect(g, 11, 3, 13, 4, H);
      break;
    case 7: // pelado: solo los costados
      rect(g, 2, 4, 4, 8, H);
      rect(g, 3, 3, 4, 3, H);
      break;
    default: // colita: corto arriba y largo atrás
      rect(g, 3, 1, 12, 3, H);
      rect(g, 1, 3, 4, 12, H);
      break;
  }
  if (look.band) rect(g, 2, 3, 13, 3, C.WHITE); // vincha
  // Cejas gruesas, ojos (el cercano más grande), nariz y oreja.
  rect(g, 5, 5, 7, 5, C.LINE);
  rect(g, 9, 5, 12, 5, C.LINE);
  set(g, 9, 4, get(g, 9, 4) === C.SKIN ? C.LINE : get(g, 9, 4));
  rect(g, 5, 6, 6, 7, C.WHITE);
  set(g, 6, 6 + tilt, C.LINE);
  set(g, 6, 7, C.LINE);
  rect(g, 9, 6, 11, 7, C.WHITE);
  rect(g, 11, 6 + tilt, 11, 7, C.LINE);
  set(g, 12, 8, C.LINE);
  set(g, 2, 6, C.LINE);
  if (look.face === 'barba') {
    rect(g, 3, 8, 12, 11, H);
    rect(g, 4, 11, 11, 11, H);
    rect(g, 7, 9, 11, 9, H);
  }
  if (look.face === 'bigote' || look.face === 'barba') rect(g, 8, 9, 12, 9, H);
  // Boca.
  rect(g, 8, 10, 11, 10, C.LINE);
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

const POSES: Record<string, PoseDef> = {
  stand: { hip: [7, 22], feet: [[3, 29], [9, 29]], hands: [[1, 19], [13, 19]], lean: 0, headY: 0 },
  runA: { hip: [7, 22], feet: [[2, 27], [11, 29]], hands: [[11, 16], [3, 18]], lean: 1, headY: 1 },
  runB: { hip: [7, 22], feet: [[6, 28], [8, 26]], hands: [[4, 19], [11, 19]], lean: 1, headY: 0 },
  kick: { hip: [7, 22], feet: [[5, 29], [13, 22]], hands: [[2, 16], [12, 17]], lean: -1, headY: 0 },
  jump: { hip: [7, 20], feet: [[4, 24], [10, 25]], hands: [[2, 11], [13, 11]], lean: 0, headY: 0 },
  celebrate: { hip: [7, 22], feet: [[4, 29], [10, 29]], hands: [[2, 9], [13, 9]], lean: 0, headY: 0 },
  tackle: { hip: [7, 22], feet: [[3, 29], [10, 29]], hands: [[8, 17], [14, 16]], lean: 2, headY: 2 },
  hold: { hip: [7, 22], feet: [[5, 29], [9, 29]], hands: [[11, 16], [13, 16]], lean: 0, headY: 0 },
};

function leg(g: Grid, hx: number, hy: number, fx: number, fy: number): void {
  const kx = (hx + fx) / 2 + 0.5;
  const ky = (hy + fy) / 2;
  bar(g, hx, hy, kx, ky, 3, C.SKIN);
  bar(g, kx, ky, fx, fy - 1, 3, C.SHIRT); // medias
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
  leg(g, hx - 3, hy, p.feet[0][0], p.feet[0][1]);
  arm(g, 2 + t, 13, p.hands[0][0], p.hands[0][1]);
  rect(g, 3 + t, 12, 12 + t, 19, C.SHIRT); // torso
  if (pattern === 'band') rect(g, 3 + t, 15, 12 + t, 16, C.TRIM); // franja horizontal
  if (pattern === 'sash') bar(g, 4 + t, 13, 10 + t, 18, 2, C.TRIM); // banda diagonal
  if (pattern === 'stripes') for (let x = 4 + t; x <= 12 + t; x += 3) rect(g, x, 12, x, 19, C.TRIM); // bastones
  if (pattern === 'halves') rect(g, 8 + t, 12, 12 + t, 19, C.TRIM); // mitad y mitad
  if (pattern === 'vee') {
    // V en el pecho.
    bar(g, 3 + t, 12, 7 + t, 16, 1, C.TRIM);
    bar(g, 12 + t, 12, 8 + t, 16, 1, C.TRIM);
  }
  rect(g, 6 + t, 12, 9 + t, 12, C.SKIN); // cuello
  rect(g, 3, 19, 12, hy + 1, C.SHORTS); // pantalón
  leg(g, hx + 1, hy, p.feet[1][0], p.feet[1][1]);
  arm(g, 11 + t, 13, p.hands[1][0], p.hands[1][1]);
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

export type PoseKey = 'stand' | 'runA' | 'runB' | 'kick' | 'jump' | 'celebrate' | 'tackle' | 'hold' | 'slide' | 'fall' | 'down' | 'dive';

/** Pose a dibujar según el estado del jugador. La carrera alterna exactamente dos poses. */
export function poseFor(state: PState, moving: boolean, frame: number, running: boolean): PoseKey {
  switch (state) {
    case 'run': {
      const period = running ? 8 : 10;
      return moving && Math.floor(frame / period) % 2 === 0 ? 'runA' : 'runB';
    }
    case 'stand':
      return 'stand';
    case 'kick':
      return 'kick';
    case 'jump':
      return 'jump';
    case 'celebrate':
      return Math.floor(frame / 12) % 2 ? 'celebrate' : 'jump';
    case 'tackle':
      return 'tackle';
    case 'hold':
      return 'hold';
    case 'slide':
      return 'slide';
    case 'fall':
      return 'fall';
    case 'down':
      return 'down';
    case 'dive':
      return 'dive';
    case 'dizzy':
      return 'stand'; // el render lo hace girar
  }
}

/** Sprite completo de un jugador para una pose (mirando a la derecha). */
export function playerSprite(look: Look, pose: PoseKey, pattern: Pattern = 'plain'): Grid {
  if (pose === 'slide' || pose === 'fall' || pose === 'down' || pose === 'dive') return lying(pose, look);
  const g = grid(16, 32);
  blit(g, body(pose, pattern), 0, 0);
  const lean = POSES[pose]?.lean ?? 0;
  blit(g, head(look), lean > 0 ? 1 : 0, (POSES[pose]?.headY ?? 0));
  return g;
}

/** Pelota de 8×8 con dos fases de giro. */
export function ballSprite(phase: number): Grid {
  const g = grid(8, 8);
  rect(g, 1, 0, 6, 7, C.WHITE);
  rect(g, 0, 1, 7, 6, C.WHITE);
  const spots = phase % 2 ? [[2, 2], [5, 4], [2, 5]] : [[4, 1], [1, 4], [5, 5]];
  for (const [x, y] of spots) rect(g, x, y, x + 1, y + 1, C.LINE);
  return g;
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
