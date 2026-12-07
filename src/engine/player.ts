import type { Match, Player } from './types';
import { AIR_STATES, CROUCH_UP, land } from './moves';
import { DIAG, DOWN_FRAMES, FIELD, PLAYER_GRAVITY, RUN_SPEED, WALK_SPEED } from './constants';
import { clamp } from './util';

/** Intención de movimiento para un jugador libre (cruceta o IA). Respuesta en el mismo cuadro. */
export function steer(p: Player, mx: number, my: number, run: boolean): void {
  if (p.state !== 'stand' && p.state !== 'run') return;
  if (mx === 0 && my === 0) {
    p.vx = 0;
    p.vy = 0;
    p.state = 'stand';
    p.running = false;
    return;
  }
  const diag = mx !== 0 && my !== 0 ? DIAG : 1;
  const speed = (run ? RUN_SPEED : WALK_SPEED) * (0.85 + 0.3 * p.stats.speed);
  p.vx = mx * diag * speed;
  p.vy = my * diag * speed;
  p.dirX = mx * diag;
  p.dirY = my * diag;
  if (mx !== 0) p.fx = mx > 0 ? 1 : -1;
  p.state = 'run';
  p.running = run;
}

/** Avanza un cuadro el cuerpo del jugador: posición, altura y fin de los estados con tiempo. */
export function stepBody(p: Player, m?: Match): void {
  if (p.cooldown > 0) p.cooldown--;
  p.x += p.vx;
  p.y += p.vy;
  const perched = p.state === 'onball' || p.state === 'onmate';
  if (!perched && (p.z > 0 || p.vz > 0)) {
    p.z += p.vz;
    p.vz -= PLAYER_GRAVITY;
    if (p.z <= 0) {
      p.z = 0;
      p.vz = 0;
      if (p.state === 'dropkick' || p.state === 'diveHeader') {
        // Patada voladora y palomita terminan en el piso.
        p.state = 'down';
        p.timer = 14;
        p.vx = p.vy = 0;
      } else if (p.state === 'gkjump') {
        p.state = 'stand';
        p.vx = p.vy = 0;
      } else if (AIR_STATES.has(p.state)) {
        if (m) land(m, p);
        else {
          p.state = 'crouch';
          p.timer = 6;
          p.vx = p.vy = 0;
          p.withBallJump = false;
        }
      }
    }
  }
  switch (p.state) {
    case 'kick':
    case 'celebrate':
    case 'sad':
    case 'punch':
    case 'throw':
      if (--p.timer <= 0) p.state = 'stand';
      break;
    case 'crouch':
    case 'under':
      p.vx = 0;
      p.vy = 0;
      if (--p.timer <= 0) {
        p.state = 'stand';
        p.link = -1;
      }
      break;
    case 'dribble':
      if (--p.timer <= 0) {
        p.state = 'run';
        p.vy = 0;
      }
      break;
    case 'roll':
      p.vx *= 0.97;
      p.vy = 0;
      if (--p.timer <= 0) {
        p.state = 'crouch';
        p.timer = CROUCH_UP;
        p.vx = 0;
      }
      break;
    case 'onball':
      p.vx = p.vy = 0;
      if (--p.timer <= 0) {
        p.state = 'stand';
        p.z = 0;
      }
      break;
    case 'onmate':
      p.vx = p.vy = 0;
      if (--p.timer <= 0) {
        p.state = 'jump';
        p.link = -1;
      }
      break;
    case 'dropkick':
      p.vx *= 0.97;
      break;
    case 'slide':
    case 'tackle':
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (--p.timer <= 0) {
        p.state = 'stand';
        p.vx = 0;
        p.vy = 0;
      }
      break;
    case 'fall':
      p.vx *= 0.92;
      if (--p.timer <= 0 && p.z <= 0) {
        if (p.wantRoll !== 0) {
          // Con la cruz apretada al caer: rueda en vez de quedarse en el piso.
          p.state = 'roll';
          p.timer = 24;
          p.vx = p.wantRoll * 1.3;
          p.vy = 0;
        } else {
          p.state = 'down';
          p.timer = DOWN_FRAMES;
          p.vx = 0;
          p.vy = 0;
        }
        p.wantRoll = 0;
      }
      break;
    case 'dive':
      p.vx *= 0.9;
      p.vy *= 0.9;
      if (--p.timer <= 0) {
        p.state = 'down';
        p.timer = 16;
        p.vx = 0;
        p.vy = 0;
      }
      break;
    case 'electro':
    case 'down':
      p.vx = 0;
      p.vy = 0;
      if (--p.timer <= 0) {
        p.state = 'crouch'; // se levanta agachado
        p.timer = CROUCH_UP;
      }
      break;
    case 'dizzy':
      p.vx = 0;
      p.vy = 0;
      if (--p.timer <= 0) p.state = 'stand';
      break;
    case 'hold':
      p.vx = 0;
      p.vy = 0;
      break;
  }
  p.x = clamp(p.x, FIELD.goalL - 48, FIELD.goalR + 48);
  p.y = clamp(p.y, FIELD.top - 14, FIELD.bottom + 14);
}
