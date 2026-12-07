// Jugadores dibujados por Lucas en su lámina, llevados a las poses del juego.
// Parado es su dibujo tal cual; las demás poses (render/poses.ts) usan su cabeza con cuerpos en su estilo.
import type { PoseKey } from './sprites';
import { LAMINA, type LaminaSprite } from './lamina-data';
import { buildPose, KITS_V09 } from './poses';

export type Img = HTMLCanvasElement;

export function laminaFor(teamId: string | undefined, pos: string): LaminaSprite | null {
  return (teamId && LAMINA[`${teamId}:${pos}`]) || null;
}

/** Píxel (índice de paleta) del dibujo de la lámina, 0 = transparente. */
function at(s: LaminaSprite, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return 0;
  return s.px.charCodeAt(y * s.w + x) - 48;
}

/**
 * Dibuja el jugador en una pose, mirando a la derecha (o espejado). Parado es el dibujo de la
 * lámina tal cual; las demás poses llevan su cabeza sobre un cuerpo dibujado en su estilo.
 */
export function laminaCanvas(s: LaminaSprite, pose: PoseKey, flip: boolean, teamId = '', gk = false): Img {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const kit = KITS_V09[teamId];
  if (pose === 'stand' || !kit) {
    c.width = s.w;
    c.height = s.h;
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const v = at(s, x, y);
        if (!v) continue;
        ctx.fillStyle = s.pal[v - 1];
        ctx.fillRect(flip ? s.w - 1 - x : x, y, 1, 1);
      }
    return c;
  }
  const g = buildPose(s, pose, kit, gk);
  c.width = g.w;
  c.height = g.h;
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const col = g.px[y * g.w + x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(flip ? g.w - 1 - x : x, y, 1, 1);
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
