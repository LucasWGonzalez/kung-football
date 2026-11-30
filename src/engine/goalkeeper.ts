import type { Ball, Player } from './types';

const KEEPER_SPEED = 1.5;
const REACH = 14;
const CATCH_HEIGHT = 8;

// El arquero se queda sobre la línea de su arco y sigue la pelota en Y.
export function updateGoalkeeper(gk: Player, ball: Ball, goalX: number): Player {
  const dy = Math.max(-KEEPER_SPEED, Math.min(KEEPER_SPEED, ball.y - gk.y));
  return { ...gk, x: goalX, y: gk.y + dy, vx: 0, vy: dy };
}

export function catchOrDeflect(gk: Player, ball: Ball): 'catch' | 'deflect' | 'none' {
  const close = Math.hypot(ball.x - gk.x, ball.y - gk.y) <= REACH;
  if (!close || ball.vx === 0) return 'none';
  return ball.z < CATCH_HEIGHT ? 'catch' : 'deflect';
}
