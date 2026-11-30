import type { Player } from './types';
import { FIELD } from './field';

const ACCEL = 0.4;
const MAX_SPEED = 2;
const FRICTION = 0.8;
const FALL_PER_TICK = 1;

// Estados que duran varios ticks (salto, barrida, cabezazo, patada).
const TIMED: Player['state'][] = ['jump', 'slide', 'header', 'kick'];

export function movePlayer(p: Player, dx: number, dy: number): Player {
  const clamp = (v: number) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
  // Sin entrada en un eje, la velocidad se frena en vez de mantenerse.
  const vx = dx !== 0 ? clamp(p.vx + dx * ACCEL) : p.vx * FRICTION;
  const vy = dy !== 0 ? clamp(p.vy + dy * ACCEL) : p.vy * FRICTION;
  const x = Math.max(0, Math.min(FIELD.width, p.x + vx));
  const y = Math.max(0, Math.min(FIELD.height, p.y + vy));
  const z = Math.max(0, p.z - FALL_PER_TICK);
  const busy = Math.max(0, p.busy - 1);
  let facing = p.facing;
  if (dx > 0) facing = 'R';
  else if (dx < 0) facing = 'L';
  let state: Player['state'];
  if (busy > 0 && TIMED.includes(p.state)) state = p.state;
  else state = dx !== 0 || dy !== 0 ? 'run' : 'idle';
  return { ...p, x, y, vx, vy, z, busy, facing, state };
}
