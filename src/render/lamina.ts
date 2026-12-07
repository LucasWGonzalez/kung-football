// Jugadores dibujados por Lucas en su lámina, llevados a las poses del juego.
// La lámina trae una sola pose (parado con la guardia); las demás se arman moviendo piernas y cuerpo.
import type { PoseKey } from './sprites';
import { LAMINA, type LaminaSprite } from './lamina-data';

export type Img = HTMLCanvasElement;

export function laminaFor(teamId: string | undefined, pos: string): LaminaSprite | null {
  return (teamId && LAMINA[`${teamId}:${pos}`]) || null;
}

const legsOf = (h: number) => Math.round(h * 0.22); // filas de abajo que se mueven al correr

/** Píxel (índice de paleta) del dibujo de la lámina, 0 = transparente. */
function at(s: LaminaSprite, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return 0;
  return s.px.charCodeAt(y * s.w + x) - 48;
}

/** Desplazamiento (dx, dy) de cada fila según la pose. */
function shiftFor(pose: PoseKey, y: number, h: number, x: number, w: number): [number, number] {
  const legs = y >= h - legsOf(h);
  const front = x >= w / 2;
  switch (pose) {
    case 'runA':
      return legs ? [front ? 2 : -2, 0] : [1, -1];
    case 'runB':
      return legs ? [front ? -1 : 1, 0] : [0, 0];
    case 'kick':
      return legs && front ? [3, -2] : [-1, 0];
    case 'jump':
      return legs ? [front ? 1 : -1, -2] : [0, 0];
    case 'tackle':
      return legs ? [0, 0] : [2, 1];
    default:
      return [0, 0];
  }
}

/** Dibuja el jugador de la lámina en una pose, mirando a la derecha (o espejado). */
export function laminaCanvas(s: LaminaSprite, pose: PoseKey, flip: boolean): Img {
  const lying = pose === 'slide' || pose === 'fall' || pose === 'down' || pose === 'dive';
  const pad = 4;
  const W = s.w + pad * 2;
  const H = s.h + pad;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  if (lying) {
    // Acostado: el dibujo rotado (de espaldas al piso; la volada del arquero, hacia adelante).
    c.width = s.h + pad;
    c.height = s.w;
    ctx.translate(pose === 'dive' ? s.h : 0, pose === 'dive' ? 0 : s.w);
    ctx.rotate(pose === 'dive' ? Math.PI / 2 : -Math.PI / 2);
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const v = at(s, x, y);
        if (!v) continue;
        ctx.fillStyle = s.pal[v - 1];
        ctx.fillRect(x, y, 1, 1);
      }
    if (flip) return mirror(c);
    return c;
  }
  c.width = W;
  c.height = H;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const v = at(s, x, y);
      if (!v) continue;
      const [dx, dy] = shiftFor(pose, y, s.h, x, s.w);
      ctx.fillStyle = s.pal[v - 1];
      const X = pad + x + dx;
      ctx.fillRect(flip ? W - 1 - X : X, pad + y + dy, 1, 1);
    }
  return c;
}

function mirror(src: Img): Img {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

/** Cara para el panel: la parte de arriba del dibujo. */
export function laminaFace(s: LaminaSprite, rows = 15, width = 16): Img {
  const top = s.px.indexOf(s.px.match(/[^0]/)?.[0] ?? '1');
  const y0 = Math.max(0, Math.floor(top / s.w) - 1); // desde donde empieza el pelo
  const c = document.createElement('canvas');
  c.width = width;
  c.height = rows;
  const ctx = c.getContext('2d')!;
  const ox = Math.round((s.w - width) / 2);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < width; x++) {
      const v = at(s, x + ox, y + y0);
      if (!v) continue;
      ctx.fillStyle = s.pal[v - 1];
      ctx.fillRect(x, y, 1, 1);
    }
  return c;
}
