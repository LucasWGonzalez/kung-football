import type { Ball } from './types';
import { FIELD, GOAL_MAX_HEIGHT, inGoalMouth } from './field';

const FRICTION = 0.98;
const GRAVITY = 0.5;
const GROUND_BOUNCE = 0.5;
const WALL_BOUNCE = 0.8;
const MIN_BOUNCE_VZ = 0.5;

export function stepBall(b: Ball): Ball {
  let { x, y, z, vx, vy, vz } = b;
  vz -= GRAVITY;
  x += vx;
  y += vy;
  z += vz;
  if (z < 0) {
    z = 0;
    vz = -vz * GROUND_BOUNCE;
    if (Math.abs(vz) < MIN_BOUNCE_VZ) vz = 0;
  }
  vx *= FRICTION;
  vy *= FRICTION;
  // Por la boca del arco sólo sale una pelota baja (gol). Una pelota alta rebota en el fondo.
  const throughMouth = inGoalMouth(y) && z < GOAL_MAX_HEIGHT;
  if (x < 0 && !throughMouth) {
    x = -x;
    vx = -vx * WALL_BOUNCE;
  } else if (x > FIELD.width && !throughMouth) {
    x = 2 * FIELD.width - x;
    vx = -vx * WALL_BOUNCE;
  }
  if (y < 0) {
    y = -y;
    vy = -vy * WALL_BOUNCE;
  } else if (y > FIELD.height) {
    y = 2 * FIELD.height - y;
    vy = -vy * WALL_BOUNCE;
  }
  return { x, y, z, vx, vy, vz };
}
