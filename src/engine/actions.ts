import type { Match, Player } from './types';
import {
  AIR_FRICTION,
  FALL_FRAMES,
  FIELD,
  JUMP_VZ,
  KICK_FRAMES,
  LIFT_VZ,
  LOB_VZ,
  PASS_SPEED,
  SHOT_FLAT_FRAMES,
  SHOT_HEIGHT,
  SHOT_SPEED,
  SLIDE_FRAMES,
  SLIDE_SPEED,
  SPECIAL_SPEED,
  TACKLE_FRAMES,
  TACKLE_SPEED,
} from './constants';
import { ownerOf, release } from './ball';
import { clamp, dist, rand } from './util';
import { PLAY_SPECIALS, SUPER_SHOTS, chargeGain, peakWindow } from './specials';

export const isFree = (p: Player) => p.state === 'stand' || p.state === 'run';
export const isDown = (p: Player) => p.state === 'fall' || p.state === 'down' || p.state === 'dizzy';
export const attackDir = (m: Match, p: Player) => m.teams[p.team].attackDir;
export const goalXFor = (m: Match, p: Player) => (attackDir(m, p) > 0 ? FIELD.goalR : FIELD.goalL);
export const ownGoalX = (m: Match, p: Player) => (attackDir(m, p) > 0 ? FIELD.goalL : FIELD.goalR);

function startKick(p: Player): void {
  if (p.z <= 0) {
    p.state = 'kick';
    p.timer = KICK_FRAMES;
    p.vx *= 0.3;
    p.vy *= 0.3;
  }
}

function launch(m: Match, p: Player): void {
  const b = m.ball;
  release(m);
  b.lastTouch = p.team;
  b.lastKicker = p.id;
  b.noPickup = 12;
  b.special = '';
  b.flat = 0;
}

/** Compañero más conveniente en la dirección en que mira el pasador. */
export function passTarget(m: Match, p: Player, prefer?: Player): Player | null {
  let best: Player | null = null;
  let bestScore = -Infinity;
  const len = Math.hypot(p.dirX, p.dirY) || 1;
  const fx = p.dirX / len;
  const fy = p.dirY / len;
  for (const q of m.players) {
    if (q.team !== p.team || q.id === p.id || q.role === 'GK' || isDown(q)) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 24 || d > 320) continue;
    const facing = (dx * fx + dy * fy) / d; // −1..1
    let free = 999;
    for (const o of m.players) if (o.team !== p.team) free = Math.min(free, dist(o.x, o.y, q.x, q.y));
    const forward = (dx * attackDir(m, p)) / 200;
    const score = facing * 2 + Math.min(free, 60) / 30 + forward - d / 300 + (prefer && q.id === prefer.id ? 1.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

export function pass(m: Match, p: Player, target?: Player | null): boolean {
  if (ownerOf(m)?.id !== p.id) return false;
  const t = target === undefined ? passTarget(m, p) : target;
  const b = m.ball;
  launch(m, p);
  startKick(p);
  if (t) {
    const lead = 18;
    const tx = t.x + t.vx * lead;
    const ty = t.y + t.vy * lead;
    const d = Math.hypot(tx - b.x, ty - b.y) || 1;
    const speed = PASS_SPEED * (1 + Math.min(d, 260) / 420);
    b.vx = ((tx - b.x) / d) * speed;
    b.vy = ((ty - b.y) / d) * speed;
    b.vz = d > 150 ? 3.2 : 0.8;
    p.dirX = (tx - b.x) / d;
    p.dirY = (ty - b.y) / d;
  } else {
    const len = Math.hypot(p.dirX, p.dirY) || 1;
    b.vx = (p.dirX / len) * PASS_SPEED * 1.2;
    b.vy = (p.dirY / len) * PASS_SPEED * 1.2;
    b.vz = 0.8;
  }
  if (Math.abs(p.dirX) > 0.1) p.fx = p.dirX > 0 ? 1 : -1;
  m.events.push({ type: 'pass', team: p.team });
  return true;
}

/** Tiro con B. `aim` corre el punto de mira hacia arriba (−1) o abajo (+1). */
export function shoot(m: Match, p: Player, aim = 0, lob = false): boolean {
  if (ownerOf(m)?.id !== p.id) return false;
  const b = m.ball;
  const dir = attackDir(m, p);
  launch(m, p);
  startKick(p);
  const facingGoal = p.dirX * dir > -0.3;
  if (facingGoal) {
    const gx = goalXFor(m, p) + dir * 10;
    const spread = (rand(m) - 0.5) * 40 * (1.2 - p.stats.shoot);
    const gy = clamp(FIELD.cy + aim * 22 + spread, FIELD.goalTop - 10, FIELD.goalBottom + 10);
    const d = Math.hypot(gx - b.x, gy - b.y) || 1;
    const speed = lob ? 2.2 : SHOT_SPEED * (0.85 + 0.3 * p.stats.power);
    b.vx = ((gx - b.x) / d) * speed;
    b.vy = ((gy - b.y) / d) * speed;
    p.fx = dir;
  } else {
    // De espaldas al arco: despeje fuerte hacia donde mira.
    const len = Math.hypot(p.dirX, p.dirY) || 1;
    b.vx = (p.dirX / len) * SHOT_SPEED;
    b.vy = (p.dirY / len) * SHOT_SPEED;
  }
  if (lob) {
    b.vz = LOB_VZ;
  } else {
    b.z = Math.max(b.z, SHOT_HEIGHT * (0.6 + rand(m) * 0.8));
    b.vz = 0;
    b.flat = SHOT_FLAT_FRAMES;
  }
  m.events.push({ type: 'shot', team: p.team, special: '' });
  return true;
}

/** Supertiro: la pelota se transforma, sale brillando y derriba a quien toca. */
export function specialShot(m: Match, p: Player): void {
  const b = m.ball;
  const dir = attackDir(m, p);
  const def = SUPER_SHOTS[p.special] ?? SUPER_SHOTS.canon;
  launch(m, p);
  const gx = goalXFor(m, p) + dir * 10;
  // La banda roja apunta afuera del palo y después corta hacia adentro.
  const side = b.y < FIELD.cy ? -1 : 1;
  const gy = def.id === 'banda' ? FIELD.cy + side * 70 : FIELD.cy + (rand(m) - 0.5) * 36;
  const d = Math.hypot(gx - b.x, gy - b.y) || 1;
  const speed = SPECIAL_SPEED * (0.75 + 0.1 * def.power) * (0.85 + 0.3 * p.stats.power);
  b.vx = ((gx - b.x) / d) * speed;
  b.vy = ((gy - b.y) / d) * speed;
  b.z = Math.max(p.z + 10, 10);
  if (p.special === 'bomba') b.z = Math.max(b.z, 30);
  b.vz = 0;
  b.special = def.id;
  b.form = def.form;
  b.flat = 1000; // ball.ts usa 1000 − flat como edad del supertiro
  b.noPickup = 20;
  p.fx = dir;
  m.events.push({ type: 'shot', team: p.team, special: def.id });
}

/** ¿Está en la ventana del punto más alto del salto? Depende de la facilidad del supertiro. */
export function atJumpPeak(p: Player): boolean {
  const def = SUPER_SHOTS[p.special] ?? SUPER_SHOTS.canon;
  return Math.abs(p.vz) < peakWindow(def.ease);
}

/** Suma a la barra del especial de juego del equipo. */
export function addCharge(m: Match, team: 0 | 1, amount: number): void {
  const cap = m.players.find((q) => q.team === team && q.captain);
  const def = cap ? PLAY_SPECIALS[cap.play] : undefined;
  const k = def ? chargeGain(def.ease) : 1;
  m.charge[team] = Math.min(100, m.charge[team] + amount * k);
}

/** Especial de juego de la estrella (barra llena, corriendo con la pelota). */
export function playSpecial(m: Match, p: Player): boolean {
  const def = PLAY_SPECIALS[p.play];
  if (!def || m.charge[p.team] < 100 || ownerOf(m)?.id !== p.id || !p.running || p.z > 0) return false;
  const b = m.ball;
  const dir = attackDir(m, p);
  if (def.id === 'cano') {
    // Caño: la pelota se achica, pasa entre las piernas del rival y este queda girando.
    const range = 16 + def.reach * 4;
    let victim: Player | null = null;
    for (const o of m.players) {
      if (o.team === p.team || isDown(o) || o.role === 'GK') continue;
      const ahead = (o.x - p.x) * (p.fx || dir);
      if (ahead > 0 && ahead < range && Math.abs(o.y - p.y) < 12) victim = o;
    }
    launch(m, p);
    // Pase corto a sí mismo: la pelota queda detrás del rival, a unos 60 px.
    b.vx = (p.fx || dir) * 1.25;
    b.vy = p.dirY * 0.4;
    b.vz = 0;
    b.noPickup = 0;
    b.form = 'bolita';
    b.formTimer = 30;
    b.reserved = p.id;
    b.reservedTimer = 40;
    if (victim) {
      victim.state = 'dizzy';
      victim.timer = 30 + def.effect * 10;
      victim.vx = victim.vy = 0;
    }
  } else if (def.id === 'globito') {
    // Globito: globo altísimo que flota y cae detrás del arquero.
    const gx = goalXFor(m, p) - dir * 4;
    const dx = gx - b.x;
    const maxRange = 120 + def.reach * 30;
    const reachX = Math.sign(dx) * Math.min(Math.abs(dx), maxRange);
    launch(m, p);
    const g = 0.32 * 0.55;
    const T = Math.max(30, Math.abs(reachX) / 2.6);
    b.vz = (g * T) / 2;
    // Compensa el rozamiento del aire para que caiga donde se apuntó.
    b.vx = (reachX * (1 - AIR_FRICTION)) / (1 - Math.pow(AIR_FRICTION, T));
    b.vy = (FIELD.cy - b.y) / T;
    b.form = 'globo';
    b.formTimer = Math.ceil(T) + 20;
  } else return false;
  m.charge[p.team] = 0;
  p.state = 'kick';
  p.timer = 10;
  m.events.push({ type: 'shot', team: p.team, special: def.id });
  return true;
}

export function lift(m: Match, p: Player): boolean {
  if (ownerOf(m)?.id !== p.id) return false;
  const b = m.ball;
  launch(m, p);
  b.noPickup = 6;
  b.vx = p.dirX * 0.4;
  b.vy = p.dirY * 0.3;
  b.vz = LIFT_VZ;
  return true;
}

export function jump(m: Match, p: Player): boolean {
  if (!isFree(p) || p.z > 0) return false;
  const hasBall = ownerOf(m)?.id === p.id;
  if (hasBall && !p.running) return lift(m, p);
  p.state = 'jump';
  p.vz = JUMP_VZ;
  p.withBallJump = hasBall;
  if (!p.running) {
    p.vx *= 0.6;
    p.vy *= 0.6;
  }
  m.events.push({ type: 'jump' });
  return true;
}

/** B en el aire: supertiro en el punto más alto, si no cabezazo o volea. */
export function airKick(m: Match, p: Player): boolean {
  if (p.state !== 'jump') return false;
  const b = m.ball;
  const atPeak = atJumpPeak(p);
  if (p.withBallJump && ownerOf(m)?.id === p.id) {
    p.withBallJump = false;
    if (atPeak) specialShot(m, p);
    else shoot(m, p); // tiro común desde el aire
    return true;
  }
  if (b.owner >= 0) return false;
  const near = dist(b.x, b.y, p.x, p.y) < 16 && Math.abs(b.z - (p.z + 14)) < 16;
  if (!near) return false;
  if (atPeak && b.z > 8) specialShot(m, p);
  else {
    const dir = attackDir(m, p);
    launch(m, p);
    const gy = FIELD.cy + (rand(m) - 0.5) * 50;
    const gx = goalXFor(m, p);
    const d = Math.hypot(gx - b.x, gy - b.y) || 1;
    b.vx = ((gx - b.x) / d) * SHOT_SPEED;
    b.vy = ((gy - b.y) / d) * SHOT_SPEED;
    b.vz = 0.6;
    p.fx = dir;
    m.events.push({ type: 'shot', team: p.team, special: '' });
  }
  return true;
}

export function slide(m: Match, p: Player): boolean {
  if (!isFree(p) || p.cooldown > 0) return false;
  const len = Math.hypot(p.dirX, p.dirY) || 1;
  p.state = 'slide';
  p.timer = SLIDE_FRAMES;
  p.vx = (p.dirX / len) * SLIDE_SPEED;
  p.vy = (p.dirY / len) * SLIDE_SPEED;
  p.cooldown = 50;
  return true;
}

export function shoulder(m: Match, p: Player): boolean {
  if (!isFree(p) || p.cooldown > 0) return false;
  const len = Math.hypot(p.dirX, p.dirY) || 1;
  p.state = 'tackle';
  p.timer = TACKLE_FRAMES;
  p.vx = (p.dirX / len) * TACKLE_SPEED;
  p.vy = (p.dirY / len) * TACKLE_SPEED;
  p.cooldown = 50;
  return true;
}

export function knockDown(m: Match, p: Player, fromX: number): void {
  if (p.role === 'GK' && p.state !== 'dive') return; // al arquero no se lo puede atacar
  if (ownerOf(m)?.id === p.id) {
    release(m);
    m.ball.vx = (p.x - fromX > 0 ? 1 : -1) * 0.8;
    m.ball.vz = 1.5;
    m.ball.noPickup = 8;
    m.ball.lastKicker = p.id;
  }
  p.state = 'fall';
  p.timer = FALL_FRAMES;
  p.withBallJump = false;
  p.vx = p.x >= fromX ? 1.1 : -1.1;
  p.vy = 0;
  if (p.z <= 0) p.vz = 1.6;
  m.events.push({ type: 'knockdown' });
}

/** El jugador que tiene la pelota la pierde por una barrida. */
export function stealBall(m: Match, thief: Player): void {
  const owner = ownerOf(m);
  if (!owner) return;
  release(m);
  const b = m.ball;
  b.vx = Math.sign(thief.vx || thief.dirX || 1) * 1.2;
  b.vy = thief.vy * 0.5;
  b.vz = 0.5;
  b.lastTouch = thief.team;
  b.lastKicker = owner.id;
  b.noPickup = 20;
  if (rand(m) > owner.stats.defense * 0.8) knockDown(m, owner, thief.x);
  m.events.push({ type: 'tackle' });
}
