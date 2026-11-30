import type { Camera } from './camera';
import { FIELD } from '../engine/field';

const GRASS = '#2d7a2d';
const LINE = '#e8e8e8';

// Dibuja la cancha desplazada por la cámara. La perspectiva oblicua llega en una
// revisión posterior; por ahora es una vista plana.
export function drawField(ctx: CanvasRenderingContext2D, cam: Camera, _viewW: number, _viewH: number): void {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = LINE;
  ctx.strokeRect(0.5, 0.5, FIELD.width - 1, FIELD.height - 1);
  const goalTop = (FIELD.height - FIELD.goalWidth) / 2;
  ctx.strokeRect(-1, goalTop, 2, FIELD.goalWidth);
  ctx.strokeRect(FIELD.width - 1, goalTop, 2, FIELD.goalWidth);
  ctx.restore();
}
