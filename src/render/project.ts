import { FIELD } from '../engine/constants';
import type { Ball } from '../engine/types';

// Perspectiva medida en Goal 3: la línea central queda vertical y las demás líneas
// convergen hacia arriba (la cancha es un trapecio). Los sprites no cambian de tamaño.
export const VIEW_W = 256;
export const VIEW_H = 176; // vista de juego; abajo va el panel de 64 px
export const SCREEN_H = 240;

const S_TOP = 0.76;
const S_BOTTOM = 1.1;

export function scaleAt(y: number): number {
  return S_TOP + ((S_BOTTOM - S_TOP) * (y - FIELD.top)) / (FIELD.bottom - FIELD.top);
}

/** X proyectada en el plano de pantalla (antes de restar la cámara). */
export function projX(x: number, y: number): number {
  return FIELD.cx + (x - FIELD.cx) * scaleAt(y);
}

export interface Camera {
  x: number; // borde izquierdo en X proyectada
  y: number; // borde superior en Y de mundo
}

export const CAM_MIN_X = Math.floor(projX(FIELD.goalL - 70, FIELD.bottom + 16));
export const CAM_MAX_X = Math.ceil(projX(FIELD.goalR + 70, FIELD.bottom + 16)) - VIEW_W;
export const CAM_MAX_Y = FIELD.bottom + 20 - VIEW_H;
// La cámara sube por encima del lateral de arriba para mostrar más tribuna (como en Goal 3).
export const CAM_MIN_Y = -30;

/** La cámara sigue a la pelota en los dos ejes y nunca muestra la cancha completa. */
export function follow(cam: Camera, b: Ball, snap = false): Camera {
  const tx = projX(b.x, b.y) - VIEW_W / 2;
  const ty = b.y - b.z * 0.3 - VIEW_H * 0.55;
  const k = snap ? 1 : 0.12;
  const x = cam.x + (tx - cam.x) * k;
  const y = cam.y + (ty - cam.y) * k;
  return {
    x: Math.max(CAM_MIN_X, Math.min(CAM_MAX_X, x)),
    y: Math.max(CAM_MIN_Y, Math.min(CAM_MAX_Y, y)),
  };
}

export function toScreen(cam: Camera, x: number, y: number, z: number): [number, number] {
  return [projX(x, y) - cam.x, y - z - cam.y];
}
