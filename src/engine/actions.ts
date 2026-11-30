import type { Match, Player } from './types';
import { FIELD } from './field';

const PASS_SPEED = 4;
const SHOT_MIN = 3;
const SHOT_RANGE = 9;
const KICK_RANGE = 14;

export type ActionName = 'pass' | 'shoot' | 'slide' | 'jump' | 'header';

function nearBall(m: Match, p: Player): boolean {
  return Math.hypot(m.ball.x - p.x, m.ball.y - p.y) <= KICK_RANGE;
}

// Prioridad fija: si llegan dos acciones en el mismo frame, gana la primera de la lista.
export function pickAction(flags: Record<ActionName, boolean>): ActionName | null {
  const order: ActionName[] = ['pass', 'shoot', 'slide', 'jump', 'header'];
  return order.find((a) => flags[a]) ?? null;
}

function dirOf(p: Player): number {
  return p.facing === 'R' ? 1 : -1;
}

// Tiempo de recuperación después de patear: el jugador no vuelve a patear mientras dura.
const KICK_RECOVERY = 15;

function kickRecovery(p: Player): void {
  p.state = 'kick';
  p.busy = KICK_RECOVERY;
}

export function pass(m: Match, from: Player): void {
  if (!nearBall(m, from) || from.busy > 0) return;
  kickRecovery(from);
  m.ball.vx = dirOf(from) * PASS_SPEED;
  m.ball.vy = 0;
  m.ball.x = from.x + dirOf(from) * 8;
  m.ball.y = from.y;
}

export function shoot(m: Match, from: Player, power: number): void {
  if (!nearBall(m, from) || from.busy > 0) return;
  kickRecovery(from);
  // El equipo 0 ataca hacia la derecha; el equipo 1, hacia la izquierda.
  const dir = from.team === 0 ? 1 : -1;
  m.ball.vx = dir * (SHOT_MIN + power * SHOT_RANGE);
  m.ball.vy = (FIELD.height / 2 - from.y) * 0.02;
  m.ball.vz = power * 2;
  m.ball.x = from.x + dir * 8;
  m.ball.y = from.y;
}

export function slide(m: Match, from: Player): void {
  from.state = 'slide';
  from.busy = 10;
  if (nearBall(m, from)) m.ball.vx = dirOf(from) * 3;
}

export function jump(_m: Match, p: Player): void {
  if (p.z > 0) return;
  p.state = 'jump';
  p.z = 14;
  p.busy = 20;
}

export function header(m: Match, p: Player): void {
  if (p.z <= 0) return;
  p.state = 'header';
  p.busy = 12;
  if (nearBall(m, p) && m.ball.z < 20) m.ball.vz = 3;
}

// Pase dirigido a un compañero: la pelota va hacia su posición.
export function passTo(m: Match, from: Player, target: Player): void {
  if (!nearBall(m, from) || from.busy > 0) return;
  kickRecovery(from);
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  m.ball.vx = (dx / d) * PASS_SPEED;
  m.ball.vy = (dy / d) * PASS_SPEED;
  m.ball.vz = 0;
  m.ball.x = from.x + (dx / d) * 8;
  m.ball.y = from.y + (dy / d) * 8;
}

export function switchPlayer(m: Match, team: 0 | 1): void {
  const list = m.teams[team];
  const current = m.controlled[team];
  let next = (current + 1) % list.length;
  while (list[next].role === 'GK' && next !== current) next = (next + 1) % list.length;
  m.controlled[team] = next;
}
