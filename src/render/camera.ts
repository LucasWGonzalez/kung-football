import type { Ball } from '../engine/types';
import { FIELD } from '../engine/field';

export interface Camera {
  x: number;
  y: number;
}

// Centra la vista en la pelota y la mantiene dentro de la cancha.
export function followBall(cam: Camera, b: Ball, viewW: number, viewH: number): Camera {
  const maxX = Math.max(0, FIELD.width - viewW);
  const maxY = Math.max(0, FIELD.height - viewH);
  const x = Math.max(0, Math.min(maxX, b.x - viewW / 2));
  const y = Math.max(0, Math.min(maxY, b.y - viewH / 2));
  return { x, y };
}
