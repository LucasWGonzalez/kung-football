/**
 * Ubica la CABEZA de la lámina de pie dentro de cada cuadro animado existente.
 * Conserva intactos cuerpo, pose, pelota y expresiones del movimiento de origen.
 *
 * El importador original tools/cuerpos_comunes.py utiliza 13 filas como referencia
 * para reconocer la cabeza; aquí se reproduce esa lógica en forma determinista.
 * Si el reconocimiento no alcanza confianza suficiente, NO se sobreescribe nada.
 */
import { LAMINA, type LaminaSprite } from './lamina-data';
import { FACE_PATCHES } from './rostros';

const HEAD_HEIGHT = 13;
const cache = new WeakMap<LaminaSprite, Map<string, LaminaSprite>>();

type Candidate = { x: number; y: number; rotation: number; mirror: boolean; score: number; matched: number };
type Sample = { x: number; y: number; color: string };

function pixel(sprite: LaminaSprite, x: number, y: number): string | null {
  if (x < 0 || y < 0 || x >= sprite.w || y >= sprite.h) return null;
  const index = sprite.px.charCodeAt(y * sprite.w + x) - 48;
  return index > 0 ? sprite.pal[index - 1] ?? null : null;
}
function dimensions(w: number, rot: number): [number, number] {
  return rot % 2 ? [HEAD_HEIGHT, w] : [w, HEAD_HEIGHT];
}
function oriented(x: number, y: number, w: number, rot: number, mirror: boolean): [number, number] {
  if (mirror) x = w - 1 - x;
  switch (rot) {
    case 1: return [HEAD_HEIGHT - 1 - y, x];
    case 2: return [w - 1 - x, HEAD_HEIGHT - 1 - y];
    case 3: return [y, w - 1 - x];
    default: return [x, y];
  }
}
function rgb(color: string): [number, number, number] {
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function similar(a: string | null, b: string | null): boolean {
  if (!a || !b) return a === b;
  if (a === b) return true;
  const aa = rgb(a), bb = rgb(b);
  return Math.abs(aa[0] - bb[0]) + Math.abs(aa[1] - bb[1]) + Math.abs(aa[2] - bb[2]) < 30;
}

/** Confianza del reconocimiento de una cabeza, sin suponer poses ni deformar píxeles. */
export function locateAnimatedHead(base: LaminaSprite, pose: LaminaSprite): Candidate | null {
  const samples: Sample[] = [];
  for (let y = 0; y < Math.min(HEAD_HEIGHT, base.h); y++)
    for (let x = 0; x < base.w; x++) {
      const color = pixel(base, x, y);
      if (color) samples.push({ x, y, color });
    }
  if (samples.length < 25) return null;
  // Muestreo estable en orden de píxeles, manteniendo todos los rasgos de la cabeza.
  const selected = samples.filter((_, i) => i % Math.max(1, Math.floor(samples.length / 100)) === 0);
  let best: Candidate | null = null;
  for (const mirror of [false, true]) for (let rot = 0; rot < 4; rot++) {
    const [w, h] = dimensions(base.w, rot);
    // Se admiten cabezas parcialmente fuera del cuadro pero no una coincidencia mínima accidental.
    for (let oy = -Math.min(h - 1, 8); oy <= pose.h - 6; oy++)
      for (let ox = -Math.min(w - 1, 8); ox <= pose.w - 6; ox++) {
        let hits = 0, valid = 0;
        for (const p of selected) {
          const [tx, ty] = oriented(p.x, p.y, base.w, rot, mirror);
          const x = tx + ox, y = ty + oy;
          if (x < 0 || y < 0 || x >= pose.w || y >= pose.h) continue;
          valid++;
          if (similar(p.color, pixel(pose, x, y))) hits++;
        }
        if (valid < selected.length * 0.55) continue;
        const score = hits / valid * (0.75 + 0.25 * valid / selected.length);
        if (!best || score > best.score) best = { x: ox, y: oy, rotation: rot, mirror, score, matched: hits };
      }
  }
  return best && best.score >= 0.58 && best.matched >= 24 ? best : null;
}

/**
 * Aplica los parches de rostro de la pose parada a la misma cabeza en la pose
 * animada, tras detectar orientación y traslación sin suavizado.
 * Una falta de reconocimiento conserva EXACTAMENTE el cuadro original.
 */
export function reviewedAnimatedPose(key: string, pose: LaminaSprite): LaminaSprite {
  const patch = FACE_PATCHES[key];
  const base = LAMINA[key];
  if (!patch?.length || !base) return pose;
  let perKey = cache.get(pose);
  if (!perKey) { perKey = new Map(); cache.set(pose, perKey); }
  const existing = perKey.get(key);
  if (existing) return existing;
  const head = locateAnimatedHead(base, pose);
  if (!head) { perKey.set(key, pose); return pose; }
  const pal = [...pose.pal], px = [...pose.px];
  let edits = 0;
  for (const [sx, sy, color] of patch) {
    // Las filas 13 y 14 de la posición parada pueden incluir hombros:
    // solo la cabeza comprobada por el importador se transfiere.
    if (sy >= HEAD_HEIGHT || sx < 0 || sx >= base.w) continue;
    const [rx, ry] = oriented(sx, sy, base.w, head.rotation, head.mirror);
    const x = rx + head.x, y = ry + head.y;
    if (x < 0 || y < 0 || x >= pose.w || y >= pose.h) continue;
    const previous = pixel(pose, x, y);
    const baseColor = pixel(base, sx, sy);
    if (previous && baseColor && !similar(previous, baseColor)) continue;
    if (!previous && !baseColor) {
      // Añadir cabello solo junto al cráneo, no píxeles aislados en el fondo.
      const neighbor = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => !!pixel(pose,x+dx,y+dy));
      if (!neighbor) continue;
    }
    let index = pal.indexOf(color);
    if (index < 0) { pal.push(color); index = pal.length - 1; }
    const code = String.fromCharCode(49 + index);
    if (px[y * pose.w + x] !== code) { px[y * pose.w + x] = code; edits++; }
  }
  const result = edits ? { w: pose.w, h: pose.h, pal, px: px.join('') } : pose;
  perKey.set(key, result);
  return result;
}
