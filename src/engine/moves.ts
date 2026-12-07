// Jugadas de Goal 3 que se suman al juego base (guía de Dammit9x; ver docs/MOVIMIENTOS_JUGADORES.md).
// Cada una pone al jugador en su estado propio; el dibujo de cada pose lo pone render/lamina.ts.
import type { Match, Player } from './types';
import { FIELD, JUMP_VZ, SHOT_SPEED } from './constants';
import { airMoveRef, attackDir, goalXFor, isDown, knockDown, specialShot, atJumpPeak } from './actions';
import { ownerOf, release } from './ball';
import { clamp, dist, rand } from './util';

/** Estados en el aire: al tocar el piso terminan agachados. */
export const AIR_STATES = new Set(['jump', 'volley', 'header', 'flip', 'tornado', 'dropkick', 'gkjump']);
/** Estados que no pueden tomar la pelota con los pies. */
export const NO_PICKUP = new Set(['celebrate', 'kick', 'sad', 'roll', 'throw', 'punch', 'flip', 'tornado', 'dropkick', 'header', 'volley']);

export const CROUCH_LAND = 6; // cuadros agachado al caer de un salto
export const CROUCH_UP = 10; // cuadros agachado al levantarse

/** ¿La pelota suelta está al alcance de la cabeza o los pies de alguien en el aire? */
export function ballNear(m: Match, p: Player, reach = 18): boolean {
  const b = m.ball;
  return b.owner < 0 && dist(b.x, b.y, p.x, p.y) < reach && b.z > p.z - 4 && b.z < p.z + 36;
}

/** Saca la pelota hacia el arco rival (o hacia `toward` si se pasa: −1/1 en X). */
function strike(m: Match, p: Player, speedMul: number, vz: number, toward?: number): void {
  const b = m.ball;
  const dir = toward ?? attackDir(m, p);
  release(m);
  b.lastTouch = p.team;
  b.lastKicker = p.id;
  b.noPickup = 14;
  b.special = '';
  b.flat = 0;
  const towardGoal = dir === attackDir(m, p);
  const gx = towardGoal ? goalXFor(m, p) + dir * 10 : b.x + dir * 200;
  const gy = towardGoal ? FIELD.cy + (rand(m) - 0.5) * 44 * (1.2 - p.stats.shoot) : b.y + (rand(m) - 0.5) * 60;
  const d = Math.hypot(gx - b.x, gy - b.y) || 1;
  const speed = SHOT_SPEED * speedMul * (0.85 + 0.3 * p.stats.power);
  b.vx = ((gx - b.x) / d) * speed;
  b.vy = ((gy - b.y) / d) * speed;
  b.vz = vz;
  m.events.push({ type: 'shot', team: p.team, special: '' });
}

export interface AirHint {
  back: boolean; // cruz hacia atrás: chilena
  fwd: boolean; // cruz adelante, arriba o abajo: cabezazo
  spin?: boolean; // tornado (por defecto: si el salto arrancó corriendo)
}

/**
 * B en el aire. Con la pelota propia: supertiro en el punto más alto o tiro común.
 * Con la pelota suelta cerca: chilena (atrás), tornado (salto en carrera), cabezazo
 * (con dirección y la pelota a la altura de la cabeza) o volea.
 */
export function airMove(m: Match, p: Player, hint: AirHint = { back: false, fwd: false }): boolean {
  if (p.state !== 'jump' && p.state !== 'onmate') return false;
  const b = m.ball;
  const atPeak = atJumpPeak(p);
  if (p.withBallJump && ownerOf(m)?.id === p.id) {
    p.withBallJump = false;
    if (atPeak) specialShot(m, p);
    else {
      strike(m, p, 1, 0.4);
      p.state = 'header';
      p.timer = 10;
    }
    return true;
  }
  if (!ballNear(m, p)) return false;
  const dir = attackDir(m, p);
  if (hint.back) {
    // Chilena: de espaldas, la pelota sale por encima de la cabeza hacia atrás.
    const toward = -p.fx;
    p.state = 'flip';
    p.timer = 18;
    if (atPeak && toward === dir && b.z > 8) {
      specialShot(m, p);
      p.state = 'flip';
    } else strike(m, p, 1.15, 0.8, toward);
    return true;
  }
  if (hint.spin ?? p.dashJump) {
    // Tornado: patada girando en el aire; voltea a los rivales que toca.
    p.state = 'tornado';
    p.timer = 22;
    strike(m, p, 1.3, 0.5);
    p.fx = dir;
    return true;
  }
  if (hint.fwd && b.z > p.z + 14) {
    p.state = 'header';
    p.timer = 12;
    strike(m, p, 0.9, 0.3);
    return true;
  }
  if (atPeak && b.z > 8) {
    specialShot(m, p);
    p.state = 'volley';
    return true;
  }
  // Volea.
  strike(m, p, 1, 0.6);
  p.state = 'volley';
  p.fx = dir;
  return true;
}

/** Saltar + A con un rival con la pelota: patada voladora. */
export function dropKick(m: Match, p: Player): boolean {
  const owner = ownerOf(m);
  if (p.state !== 'jump' || !owner || owner.team === p.team) return false;
  p.state = 'dropkick';
  p.timer = 22;
  p.fx = owner.x >= p.x ? 1 : -1;
  p.vx = p.fx * 1.8;
  p.vy = clamp((owner.y - p.y) / 14, -1, 1);
  p.vz = Math.max(p.vz, 0.8);
  return true;
}

/** Palomita: tirarse de cabeza a una pelota en el aire. */
export function diveHeader(m: Match, p: Player): boolean {
  const b = m.ball;
  if ((p.state !== 'stand' && p.state !== 'run') || b.owner >= 0) return false;
  const d = dist(b.x, b.y, p.x, p.y);
  if (d > 30 || b.z < 4 || b.z > 28) return false;
  p.state = 'diveHeader';
  p.timer = 22;
  p.fx = b.x >= p.x ? 1 : -1;
  p.vx = ((b.x - p.x) / (d || 1)) * 1.9;
  p.vy = ((b.y - p.y) / (d || 1)) * 1.9;
  p.z = Math.max(p.z, 4);
  p.vz = 0.5;
  return true;
}

/** Gambeta: amague al costado sin perder la pelota; no se la pueden sacar mientras dura. */
export function dribble(m: Match, p: Player, my: number): boolean {
  if (ownerOf(m)?.id !== p.id || (p.state !== 'run' && p.state !== 'stand') || my === 0) return false;
  p.state = 'dribble';
  p.timer = 14;
  p.vy = Math.sign(my) * 1.7;
  p.vx = p.fx * 0.9;
  p.dirY = Math.sign(my) * 0.5;
  return true;
}

/** Arquero: despeje de puño hacia la cancha. */
export function punch(m: Match, gk: Player, out: number): void {
  const b = m.ball;
  release(m);
  gk.state = 'punch';
  gk.timer = 14;
  gk.fx = out as 1 | -1;
  b.vx = out * (2.2 + rand(m) * 0.8);
  b.vy = (rand(m) - 0.5) * 2.4;
  b.vz = 3.2;
  b.flat = 0;
  b.special = '';
  b.form = '';
  b.lastTouch = gk.team;
  b.lastKicker = gk.id;
  b.noPickup = 16;
  m.events.push({ type: 'bounce' });
}

/** Al tocar el piso después de un salto: sobre la pelota, sobre un compañero o agachado. */
export function land(m: Match, p: Player): void {
  const b = m.ball;
  if (p.role !== 'GK' && p.state === 'jump') {
    // Sobre la pelota suelta.
    if (b.owner < 0 && b.z < 4 && dist(b.x, b.y, p.x, p.y) < 7 && b.reservedTimer === 0) {
      p.state = 'onball';
      p.timer = 120;
      p.vx = p.vy = 0;
      p.z = 9;
      p.vz = 0;
      b.owner = p.id;
      b.lastTouch = p.team;
      b.vx = b.vy = 0;
      return;
    }
    // Sobre un compañero parado.
    const mate = m.players.find(
      (q) => q.team === p.team && q.id !== p.id && q.role !== 'GK' && (q.state === 'stand' || q.state === 'run') && q.z === 0 && dist(q.x, q.y, p.x, p.y) < 8,
    );
    if (mate) {
      p.state = 'onmate';
      p.timer = 90;
      p.link = mate.id;
      p.z = 22;
      p.vz = 0;
      p.vx = p.vy = 0;
      mate.state = 'under';
      mate.timer = 90;
      mate.link = p.id;
      mate.vx = mate.vy = 0;
      return;
    }
  }
  p.state = 'crouch';
  p.timer = CROUCH_LAND;
  p.vx = 0;
  p.vy = 0;
  p.withBallJump = false;
  p.dashJump = false;
}

/** A+B sobre la pelota o sobre un compañero: salto más alto. */
export function jumpFromTop(m: Match, p: Player): boolean {
  if (p.state === 'onball') {
    p.state = 'jump';
    p.vz = JUMP_VZ * 1.3;
    p.withBallJump = true; // salta llevándola: supertiro en el punto más alto
    p.dashJump = false;
    m.events.push({ type: 'jump' });
    return true;
  }
  if (p.state === 'onmate') {
    const mate = m.players[p.link];
    if (mate && mate.state === 'under') {
      mate.state = 'crouch';
      mate.timer = CROUCH_UP;
      mate.link = -1;
    }
    p.link = -1;
    p.state = 'jump';
    p.vz = JUMP_VZ * 1.5;
    p.withBallJump = ownerOf(m)?.id === p.id;
    p.dashJump = false;
    m.events.push({ type: 'jump' });
    return true;
  }
  return false;
}

/** Bajarse de la pelota o de un compañero. */
export function stepOff(m: Match, p: Player): void {
  if (p.state === 'onmate') {
    const mate = m.players[p.link];
    if (mate && mate.state === 'under') {
      mate.state = 'stand';
      mate.link = -1;
    }
    p.link = -1;
    p.state = 'jump';
    p.vz = 0.4;
    return;
  }
  if (p.state === 'onball') {
    p.state = 'stand';
    p.z = 0;
  }
}

/** Mantiene juntos al de arriba y al de abajo; si el de abajo cae, el de arriba también. */
export function keepStacked(m: Match, p: Player): void {
  if (p.state !== 'onmate') return;
  const mate = m.players[p.link];
  if (!mate || mate.state !== 'under' || isDown(mate)) {
    p.link = -1;
    p.state = 'jump';
    p.vz = 0;
    return;
  }
  p.x = mate.x;
  p.y = mate.y - 1;
  p.z = 22;
}

/** Choques de las jugadas que atacan: tornado, patada voladora, palomita. */
export function moveContacts(m: Match): void {
  const b = m.ball;
  for (const p of m.players) {
    if (p.state === 'tornado' || p.state === 'dropkick' || p.state === 'diveHeader') {
      for (const o of m.players) {
        if (o.team === p.team || isDown(o) || o.role === 'GK' || o.state === 'dribble') continue;
        if (dist(p.x, p.y, o.x, o.y) > 12 || Math.abs(o.z - p.z) > 20) continue;
        knockDown(m, o, p.x);
        if (p.state === 'dropkick') p.vx *= 0.3;
      }
    }
    // La palomita le pega a la pelota con la cabeza.
    if (p.state === 'diveHeader' && b.owner < 0 && b.lastKicker !== p.id && dist(p.x, p.y, b.x, b.y) < 14 && b.z < p.z + 20) {
      strike(m, p, 1.05, 0.4);
      p.vx *= 0.4;
    }
  }
}

airMoveRef.fn = (m, p) => airMove(m, p, { back: false, fwd: true });
