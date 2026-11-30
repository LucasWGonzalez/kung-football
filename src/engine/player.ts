import type { Player } from './types';

const ACCEL = 0.4;
const MAX_SPEED = 2;

export function movePlayer(p: Player, dx: number, dy: number): Player {
  const clamp = (v: number) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
  const vx = clamp(p.vx + dx * ACCEL);
  const vy = clamp(p.vy + dy * ACCEL);
  let facing = p.facing;
  if (dx > 0) facing = 'R';
  else if (dx < 0) facing = 'L';
  const state = dx !== 0 || dy !== 0 ? 'run' : 'idle';
  return { ...p, x: p.x + vx, y: p.y + vy, vx, vy, facing, state };
}
