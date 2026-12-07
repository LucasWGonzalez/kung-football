// Jugadores dibujados por Lucas en su lámina, llevados a las poses del juego.
// Parado es su dibujo tal cual; las demás poses (render/poses.ts) usan su cabeza con cuerpos en su estilo.
import type { PoseKey } from './sprites';
import { LAMINA, type LaminaSprite } from './lamina-data';

export type Img = HTMLCanvasElement;

export function laminaFor(teamId: string | undefined, pos: string): LaminaSprite | null {
  return (teamId && LAMINA[`${teamId}:${pos}`]) || null;
}

/** Píxel (índice de paleta) del dibujo de la lámina, 0 = transparente. */
function at(s: LaminaSprite, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return 0;
  return s.px.charCodeAt(y * s.w + x) - 48;
}

/** Poses dibujadas por Lucas, si las hay (clave "equipo:puesto:pose"). Vacío por ahora. */
export const LAMINA_POSES: Record<string, LaminaSprite> = {};

/**
 * Dibuja el jugador en una pose, mirando a la derecha (o espejado). Usa la pose dibujada por Lucas
 * si existe; si no, su dibujo de la lámina tal cual: al correr rebota un píxel, caído se ve girado.
 * (Los cuerpos armados por código de render/poses.ts quedaron fuera: Lucas dijo que se veían rotos.)
 */
export function laminaCanvas(s: LaminaSprite, pose: PoseKey, flip: boolean, teamId = '', gk = false, key = ''): Img {
  void gk;
  void teamId;
  const own = key ? LAMINA_POSES[`${key}:${pose}`] : undefined;
  const src = own ?? s;
  const lying = !own && (pose === 'slide' || pose === 'fall' || pose === 'down' || pose === 'dive');
  const bob = !own && pose === 'runA' ? 1 : 0;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  c.width = lying ? src.h : src.w;
  c.height = lying ? src.w : src.h + 1;
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const v = at(src, x, y);
      if (!v) continue;
      ctx.fillStyle = src.pal[v - 1];
      const fx = flip ? src.w - 1 - x : x;
      // Caído: girado 90° exactos (sin deformar los píxeles), con la cabeza hacia atrás.
      if (lying) ctx.fillRect(src.h - 1 - y, flip ? fx : src.w - 1 - fx, 1, 1);
      else ctx.fillRect(fx, y + 1 - bob, 1, 1);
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
