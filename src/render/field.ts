// Fondo de la cancha al estilo Goal 3: el piso se arma con dibujos chicos que se repiten
// (tramas y piedritas, como las baldosas de la NES), con líneas de cal gruesas y parejas.
// Cada tipo de terreno tiene su dibujo; arriba, tribuna con los colores del local y carteles.
import { FIELD } from '../engine/constants';
import type { Stadium } from '../engine/specials';
import { terrainAt, type TerrainId } from '../engine/terrain';
import { puddleAt, type Weather } from '../engine/weather';
import { type Camera, VIEW_H, VIEW_W, scaleAt } from './project';

type RGB = readonly [number, number, number];

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 255;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Colores de cada terreno (tonos de la paleta NES). */
const PAL: Record<TerrainId, { a: RGB; b: RGB; dark: RGB; light: RGB; extra: RGB }> = {
  tierra: { a: hex('#e09838'), b: hex('#e09838'), dark: hex('#c47828'), light: hex('#f8c070'), extra: hex('#a05818') },
  potrero: { a: hex('#c88040'), b: hex('#c88040'), dark: hex('#a86830'), light: hex('#e0a868'), extra: hex('#683818') },
  arena: { a: hex('#f0d498'), b: hex('#f0d498'), dark: hex('#d8b878'), light: hex('#fcecc0'), extra: hex('#c09858') },
  barro: { a: hex('#805028'), b: hex('#805028'), dark: hex('#603c1c'), light: hex('#9c6a3c'), extra: hex('#58686c') },
  pasto: { a: hex('#48a038'), b: hex('#3c8c30'), dark: hex('#2c7028'), light: hex('#70bc48'), extra: hex('#2c7028') },
  pastoAlto: { a: hex('#307830'), b: hex('#2c6c2c'), dark: hex('#1c541c'), light: hex('#489434'), extra: hex('#5ca83c') },
  pastoDuro: { a: hex('#8ca840'), b: hex('#7c9838'), dark: hex('#647c2c'), light: hex('#b0c460'), extra: hex('#c8b058') },
  pastoMojado: { a: hex('#38a848'), b: hex('#2c9440'), dark: hex('#207434'), light: hex('#a8e8b8'), extra: hex('#207434') },
};

const LINE: RGB = [0xf8, 0xf4, 0xe0];
const SHADOW_LINE: RGB = [0xc8, 0xc0, 0xa8];
const SKIN: RGB[] = [hex('#f8b888'), hex('#e09058'), hex('#b86c38')];
const DARK: RGB = hex('#181828');
const BOARD_EDGE: RGB = hex('#303048');

/** Color del piso en un punto (coordenadas de mundo enteras). */
function ground(t: TerrainId, X: number, Y: number): RGB {
  const p = PAL[t];
  switch (t) {
    case 'pasto':
    case 'pastoDuro':
    case 'pastoMojado':
    case 'pastoAlto': {
      // Franjas de corte (se juntan hacia arriba por la perspectiva) y matitas sueltas.
      const stripe = t === 'pastoAlto' ? 0 : Math.floor((X - FIELD.goalL + 1024) / 32) & 1;
      let c = stripe ? p.b : p.a;
      const n = hash(X >> 1, Y);
      const tuft = t === 'pastoAlto' ? 46 : 14;
      if (n < tuft && (Y & 1) === 0) c = p.dark;
      else if (n > 250 - (t === 'pastoAlto' ? 8 : 2)) c = p.light;
      if (t === 'pastoAlto' && hash(X, Y >> 1) < 10) c = p.extra;
      if (t === 'pastoDuro' && hash(X >> 3, Y >> 2) < 8 && bayer(X, Y) < 8) c = p.extra; // manchas secas
      if (t === 'pastoMojado' && hash(X >> 3, Y >> 2) < 14 && (X + Y) % 9 === 0 && (Y & 1) === 0) c = p.light; // brillo del agua
      return c;
    }
    case 'arena': {
      // Ondas de viento y granitos.
      const wave = Math.floor(Y + Math.sin(X / 9) * 2) % 7 === 0;
      if (wave && bayer(X, Y) < 10) return p.dark;
      const n = hash(X, Y);
      return n < 8 ? p.extra : n > 246 ? p.light : p.a;
    }
    default: {
      // Tierra con trama fina (como Goal 3), manchas más oscuras y piedritas.
      const lvl = (hash(X >> 4, Y >> 3) + hash((X + 8) >> 4, (Y + 4) >> 3)) >> 1;
      let c: RGB = (X + Y) & 1 && bayer(X >> 1, Y) * 16 < lvl * (t === 'barro' ? 1.2 : 0.7) ? p.dark : p.a;
      const n = hash(X >> 1, Y);
      if (n < 5) c = p.light;
      else if (n > 251) c = p.extra;
      if (t === 'potrero') {
        // Pozos.
        const cx = Math.floor(X / 40);
        const cy = Math.floor(Y / 28);
        if (hash(cx + 7, cy) < 44) {
          const dx = (X - (cx * 40 + 20)) / 6;
          const dy = (Y - (cy * 28 + 14)) / 3;
          const d = dx * dx + dy * dy;
          if (d < 1) c = dy < 0 ? p.extra : p.dark;
          else if (d < 1.6 && dy > 0) c = p.light;
        }
      }
      if (t === 'barro') {
        // Charcos.
        const cx = Math.floor(X / 56);
        const cy = Math.floor(Y / 36);
        if (hash(cx + 3, cy + 9) < 70) {
          const dx = (X - (cx * 56 + 28)) / 11;
          const dy = (Y - (cy * 36 + 18)) / 5;
          const d = dx * dx + dy * dy;
          // Agua: borde de barro oscuro abajo, reflejo claro arriba.
          if (d < 1) c = d > 0.72 && dy > 0 ? hex('#4a3018') : dy < -0.35 && Math.abs(dx) < 0.6 && (X & 1) === 0 ? hex('#a8c0c8') : hex('#4c6470');
        }
      }
      return c;
    }
  }
}

/** ¿Hay línea de cal? Devuelve 2 en el borde de abajo de la línea (sombra), 1 en la línea, 0 si no. */
function onLine(wx: number, wy: number, s: number): number {
  const { goalL, goalR, top, bottom, cx, cy, boxDepth, boxTop, boxBottom } = FIELD;
  const W = 1.05; // medio ancho en píxeles de pantalla
  const inX = wx >= goalL - 1 && wx <= goalR + 1;
  const inY = wy >= top - 1 && wy <= bottom + 1;
  const hLine = (y0: number) => wy >= y0 - 1 && wy < y0 + 1;
  if (inX && (hLine(top) || hLine(bottom))) return 1;
  if (inY && (Math.abs(wx - goalL) * s < W || Math.abs(wx - goalR) * s < W || Math.abs(wx - cx) * s < W)) return 1;
  // Círculo central y punto del medio (se ven achatados por la cámara oblicua).
  const r = Math.hypot((wx - cx) * s, (wy - cy) * 1.35);
  if (Math.abs(r - 44) < 1.1 || r < 1.6) return 1;
  for (const side of [-1, 1]) {
    const gx = side < 0 ? goalL : goalR;
    const bx = gx - side * boxDepth;
    const inside = side < 0 ? wx >= goalL && wx <= bx : wx <= goalR && wx >= bx;
    if (inside && (hLine(boxTop) || hLine(boxBottom))) return 1;
    if (wy >= boxTop && wy <= boxBottom && Math.abs(wx - bx) * s < W) return 1;
    // Área chica.
    const sx = gx - side * 32;
    const insideS = side < 0 ? wx >= goalL && wx <= sx : wx <= goalR && wx >= sx;
    if (insideS && (hLine(150) || hLine(234))) return 1;
    if (wy >= 150 && wy <= 234 && Math.abs(wx - sx) * s < W) return 1;
    // Punto del penal y medialuna.
    const px = gx - side * 64;
    if (Math.hypot((wx - px) * s, (wy - cy) * 1.35) < 1.5) return 1;
    const beyond = side < 0 ? wx > bx : wx < bx;
    if (beyond) {
      const ar = Math.hypot((wx - px) * s, (wy - cy) * 1.35);
      if (Math.abs(ar - 46) < 1.1) return 1;
    }
  }
  return 0;
}

/** Tribuna: hinchas de 4×6 en escalones, con los colores del local. */
// Hincha de 8×10: 'o' contorno, 'h' pelo, 's' piel, 'e' ojo, 'c' camiseta, 'k' cuello/franja.
const FAN_DOWN = ['  oooo  ', ' ohhhho ', 'ohhhhhho', 'ohsesseo', ' osssso ', ' oossoo ', 'occkkcco', 'occcccco', 'occcccco', 'oooooooo'];
const FAN_UP = ['so oooo s', 'soohhhhos', 'cohhhhhoc', 'cohsesseoc', 'c osssso c', ' ooosoo ', 'occkkcco', 'occcccco', 'occcccco', 'oooooooo'];
// Con los brazos arriba: las manos (s) y mangas (c) van por fuera de la cabeza.
const FAN_UP8 = ['s oooo s', 'sohhhhos', 'chhhhhhc', 'chsesshc', 'cosssso c', ' oossoo ', 'occkkcco', 'occcccco', 'occcccco', 'oooooooo'].map((r) => r.slice(0, 8));
void FAN_UP;
const HAIR_COLS: RGB[] = [hex('#181818'), hex('#583010'), hex('#a86818'), hex('#f8d878'), hex('#404040')];
const FAN_W = 8;
const FAN_H = 10;

/** Tribuna: filas escalonadas de hinchas con la camiseta del local; saltan y levantan los brazos. */
function crowd(X: number, Y: number, st: Stadium, frame: number, excite: boolean): RGB {
  const row = Math.floor((Y + 1024) / FAN_H);
  const shift = (row & 1) * 4; // filas corridas, como una tribuna
  const col = Math.floor((X + shift + 4096) / FAN_W);
  const h = hash(col, row);
  // Algunos saltan: sube todo el hincha un píxel (en el gol, todos y más seguido).
  const beat = excite ? (frame >> 3) + (h & 3) : (frame >> 5) + (h & 15);
  const up = excite ? (beat & 1) === 0 : beat % 16 === 0;
  const jump = up ? 1 : 0;
  const yy = Y + 1024 - row * FAN_H + jump;
  const xx = X + shift + 4096 - col * FAN_W;
  if (yy >= FAN_H) return DARK; // escalón
  const grid = up ? FAN_UP8 : FAN_DOWN;
  const ch = grid[yy]?.[xx] ?? ' ';
  const [c1, c2] = st.crowd;
  const shirt = h < 120 ? hex(c1) : h < 200 ? hex(c2) : h < 225 ? hex('#f8f8f8') : hex('#404058');
  const trim = shirt === hex(c1) ? hex(c2) : hex(c1);
  switch (ch) {
    case 'o':
      return DARK;
    case 'h':
      return HAIR_COLS[(h >> 2) % HAIR_COLS.length];
    case 's':
      return SKIN[h % 3];
    case 'e':
      return DARK;
    case 'c':
      return shirt;
    case 'k':
      return h % 3 === 0 ? trim : shirt;
    default:
      // Entre hinchas: el fondo oscuro de la tribuna con alguna bandera.
      return (col + row * 3) % 23 === 0 ? (yy < 5 ? hex(c1) : hex(c2)) : BENCH;
  }
}

const BENCH: RGB = hex('#282838');

export const BOARD_W = 128; // ancho de cada cartel (en X de mundo)

/** Rangos de filas de la tribuna y los carteles, según dónde está el lateral de arriba. */
export function standRows(): { standEnd: number; boardEnd: number } {
  return { standEnd: FIELD.top - 22, boardEnd: FIELD.top - 12 };
}

const MUD_EDGE: RGB = hex('#5a4024');
const WATER: RGB = hex('#486478');
const WATER_DEEP: RGB = hex('#384c60');
const WATER_LIGHT: RGB = hex('#b0d0e0');

/** Charco: borde de barro, agua oscura con reflejo y, si llueve, gotas que salpican. */
function water(d: number, X: number, Y: number, frame: number, raining: boolean): RGB {
  if (d < 0.18) return bayer(X, Y) < 9 ? MUD_EDGE : WATER_DEEP;
  if (raining) {
    const h = hash((X >> 1) + (frame >> 3) * 7, Y + (frame >> 3) * 13);
    if (h < 5) return WATER_LIGHT;
  }
  if (d > 0.55 && (X + Y * 3) % 11 === 0 && (Y & 1) === 0) return WATER_LIGHT; // reflejo
  return d > 0.6 ? WATER_DEEP : WATER;
}

/** Dibuja el fondo (cancha, líneas, carteles y tribuna) en un búfer RGBA de VIEW_W×VIEW_H. */
export function drawField(buf: Uint8ClampedArray, cam: Camera, st: Stadium, w?: Weather, frame = 0, excite = false): void {
  const { standEnd, boardEnd } = standRows();
  const [b1, b2] = st.crowd;
  const boardA = hex(b1);
  const boardB = hex('#f8f8f8');
  for (let r = 0; r < VIEW_H; r++) {
    const wy = r + cam.y;
    const s = scaleAt(wy);
    const Y = Math.floor(wy);
    for (let c = 0; c < VIEW_W; c++) {
      const wx = (c + cam.x - FIELD.cx) / s + FIELD.cx;
      const X = Math.floor(wx);
      let col: RGB;
      if (wy < standEnd) {
        col = crowd(Math.floor(c + cam.x), Y, st, frame, excite);
      } else if (wy < boardEnd) {
        // Carteles de publicidad: uno con el color del local, otro blanco.
        const k = Math.floor((wx + 4096) / BOARD_W);
        const edge = Y === Math.floor(standEnd) || Y === Math.floor(boardEnd) - 1;
        col = edge ? BOARD_EDGE : k & 1 ? boardB : boardA;
        if (!edge && Math.floor(wx + 4096) % BOARD_W < 2) col = BOARD_EDGE;
        if (!edge && Y === Math.floor(boardEnd) - 3 && !(k & 1)) col = hex(b2);
      } else {
        const t = terrainAt(st.terrain, st.zones ?? null, X, Y);
        const line = onLine(wx, wy, s);
        if (line) col = LINE;
        else {
          col = ground(t, X, Y);
          const wet = w && w.puddles.length ? puddleAt(w, wx, wy) : 0;
          if (wet > 0) col = water(wet, X, Y, frame, w!.rain > 0);
          // Sombra de la línea de cal (da relieve, como en la NES).
          if (onLine(wx, wy - 1, s) && !onLine(wx, wy + 1, s)) col = [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8];
          // Fuera de las líneas el piso es un poco más oscuro; el borde junto a los carteles, más.
          const inField = wx >= FIELD.goalL && wx <= FIELD.goalR && wy >= FIELD.top && wy <= FIELD.bottom;
          if (!inField) col = [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9];
          if (wy < boardEnd + 2) col = [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7];
        }
      }
      const i = (r * VIEW_W + c) * 4;
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
      buf[i + 3] = 255;
    }
  }
}

export { SHADOW_LINE };
