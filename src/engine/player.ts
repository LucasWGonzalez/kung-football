import type { Player } from './types';
import { FIELD } from './field';

const ACCEL = 0.4;
const MAX_SPEED = 2;
const FRICTION = 0.8;

export function movePlayer(p: Player, dx: number, dy: number): Player {
  const clamp = (v: number) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
  // Sin entrada en un eje, la velocidad se frena en vez de mantenerse.
  const vx = dx !== 0 ? clamp(p.vx + dx * ACCEL) : p.vx * FRICTION;
  const vy = dy !== 0 ? clamp(p.vy + dy * ACCEL) : p.vy * FRICTION;
  const x = Math.max(0, Math.min(FIELD.width, p.x + vx));
  const y = Math.max(0, Math.min(FIELD.height, p.y + vy));
  let facing = p.facing;
  if (dx > 0) facing = 'R';
  else if (dx < 0) facing = 'L';
  const state = dx !== 0 || dy !== 0 ? 'run' : 'idle';
  return { ...p, x, y, vx, vy, facing, state };
}
