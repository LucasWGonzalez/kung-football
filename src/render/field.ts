import { FIELD } from '../engine/constants';
import { CROWD, GRASS, LINE, OUTSIDE, WALL } from './palette';
import { type Camera, VIEW_H, VIEW_W, scaleAt } from './project';

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 255;
}

const L = 0.9; // medio ancho de línea en píxeles de pantalla
const STAND_END = 26; // tribuna arriba de la cancha
const WALL_END = 36;

/** ¿Hay una línea de cal en este punto del mundo? `s` es la escala horizontal de la fila. */
function onLine(wx: number, wy: number, s: number): boolean {
  const { goalL, goalR, top, bottom, cx, cy, boxDepth, boxTop, boxBottom } = FIELD;
  const inX = wx >= goalL - 0.5 && wx <= goalR + 0.5;
  const inY = wy >= top - 0.5 && wy <= bottom + 0.5;
  if (inX && (Math.abs(wy - top) < 0.6 || Math.abs(wy - bottom) < 0.6)) return true;
  if (inY && (Math.abs(wx - goalL) * s < L || Math.abs(wx - goalR) * s < L || Math.abs(wx - cx) * s < L)) return true;
  // Círculo central (se ve achatado por la cámara oblicua).
  const r = Math.hypot((wx - cx) * s, (wy - cy) * 1.35);
  if (Math.abs(r - 44) < 0.9) return true;
  for (const side of [-1, 1]) {
    const gx = side < 0 ? goalL : goalR;
    const bx = gx - side * boxDepth;
    const inside = side < 0 ? wx >= goalL && wx <= bx : wx <= goalR && wx >= bx;
    if (inside && (Math.abs(wy - boxTop) < 0.6 || Math.abs(wy - boxBottom) < 0.6)) return true;
    if (wy >= boxTop && wy <= boxBottom && Math.abs(wx - bx) * s < L) return true;
    // Área chica.
    const sx = gx - side * 32;
    const insideS = side < 0 ? wx >= goalL && wx <= sx : wx <= goalR && wx >= sx;
    if (insideS && (Math.abs(wy - 150) < 0.6 || Math.abs(wy - 234) < 0.6)) return true;
    if (wy >= 150 && wy <= 234 && Math.abs(wx - sx) * s < L) return true;
    // Medialuna del área.
    const beyond = side < 0 ? wx > bx : wx < bx;
    if (beyond) {
      const ar = Math.hypot((wx - (gx - side * 64)) * s, (wy - cy) * 1.35);
      if (Math.abs(ar - 46) < 0.9) return true;
    }
  }
  return false;
}

/** Dibuja el fondo (cancha, líneas y tribuna) en un búfer RGBA de VIEW_W×VIEW_H. */
export function drawField(buf: Uint8ClampedArray, cam: Camera): void {
  for (let r = 0; r < VIEW_H; r++) {
    const wy = r + cam.y;
    const s = scaleAt(wy);
    for (let c = 0; c < VIEW_W; c++) {
      const wx = (c + cam.x - FIELD.cx) / s + FIELD.cx;
      let col: readonly number[];
      if (wy < STAND_END) {
        // Tribuna con público.
        const h = hash(Math.floor((c + cam.x) / 3), Math.floor(wy / 4));
        col = (Math.floor(wy) % 4 === 0) ? WALL : CROWD[h % CROWD.length];
      } else if (wy < WALL_END) {
        const stripe = Math.floor((c + Math.floor(cam.x)) / 24) % 2;
        col = stripe ? [0xf0, 0xf0, 0xf0] : [0xd0, 0x20, 0x20];
        if (wy > WALL_END - 2) col = WALL;
      } else if (onLine(wx, wy, s)) {
        col = LINE;
      } else {
        const inField = wx >= FIELD.goalL && wx <= FIELD.goalR && wy >= FIELD.top && wy <= FIELD.bottom;
        // Tierra granulada con piedritas claras y oscuras.
        const n = hash(Math.floor(wx), Math.floor(wy));
        const n2 = hash(Math.floor(wx / 7), Math.floor(wy / 5));
        if (!inField) col = n < 70 ? GRASS[2] : OUTSIDE;
        else col = n < 52 ? GRASS[1] : n < 64 ? GRASS[2] : n2 < 6 && n < 140 ? GRASS[3] : GRASS[0];
      }
      const i = (r * VIEW_W + c) * 4;
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
      buf[i + 3] = 255;
    }
  }
}
