import type { Ball, Match, Player, Team } from './types';
import {
  AIR_FRICTION,
  BALL_BOUNCE,
  BALL_GRAVITY,
  DRIBBLE_OFFSET,
  FIELD,
} from './constants';
import { STADIUMS } from './specials';
import { TERRAINS, terrainAt } from './terrain';
import { rand } from './util';

export function newBall(): Ball {
  return { x: FIELD.cx, y: FIELD.cy, z: 0, vx: 0, vy: 0, vz: 0, owner: -1, flat: 0, special: '', lastTouch: 0, lastKicker: -1, noPickup: 0, form: '', formTimer: 0, reserved: -1, reservedTimer: 0, spin: 0, wet: 0, charged: 0 };
}

export function ownerOf(m: Match): Player | null {
  return m.ball.owner >= 0 ? m.players[m.ball.owner] : null;
}

/** La pelota sigue a los pies de quien la conduce. */
export function attachToOwner(m: Match): void {
  const p = ownerOf(m);
  if (!p) return;
  const b = m.ball;
  const lead = p.running ? DRIBBLE_OFFSET + 2 : DRIBBLE_OFFSET;
  const len = Math.hypot(p.dirX, p.dirY) || 1;
  const dx = p.state === 'hold' ? p.fx * 4 : (p.dirX / len) * lead;
  const dy = p.state === 'hold' ? 0 : (p.dirY / len) * lead * 0.6;
  b.x = p.state === 'onball' ? p.x : p.x + dx;
  b.y = p.state === 'onball' ? p.y + 1 : p.y + dy + 1;
  b.z = p.state === 'hold' ? 10 : p.state === 'onball' ? 0 : p.state === 'onmate' ? p.z : p.withBallJump ? p.z + 6 : 0;
  b.vx = p.vx;
  b.vy = p.vy;
  b.vz = 0;
  b.flat = 0;
  b.special = '';
  b.form = '';
  b.formTimer = 0;
  b.spin = 0;
}

export function release(m: Match): void {
  m.ball.owner = -1;
}

export type BallResult = { goal: Team | null; out: 'side' | 'endL' | 'endR' | null; bounced: boolean };

/** Un cuadro de física de la pelota suelta. */
export function stepBall(m: Match): BallResult {
  const b = m.ball;
  const res: BallResult = { goal: null, out: null, bounced: false };
  if (b.noPickup > 0) b.noPickup--;
  if (b.reservedTimer > 0 && --b.reservedTimer === 0) b.reserved = -1;
  if (b.formTimer > 0 && --b.formTimer === 0 && !b.special) b.form = '';
  if (b.owner >= 0) return res;

  // Efectos de supertiros mientras vuela recto.
  if (b.flat > 0) {
    b.flat--;
    const age = 1000 - b.flat;
    if (!b.special && b.spin) b.vy += b.spin; // efecto: el tiro dobla
    if (b.special === 'curva') b.vy += Math.sin(age / 9) * 0.09;
    else if (b.special === 'zigzag') b.vy = Math.sin(age / 4) * 1.6;
    else if (b.special === 'pique') b.z = 6 + Math.abs(Math.sin(age / 7)) * 26;
    else if (b.special === 'banda' && age > 14) {
      // Banda roja: abre hacia afuera del palo y corta en diagonal hacia el otro.
      b.vy += (b.y < FIELD.cy ? 1 : -1) * 0.16;
    }
    if (b.flat === 0) {
      b.special = '';
      b.form = '';
    }
  } else {
    // El globito flota: cae más despacio.
    b.vz -= b.form === 'globo' ? BALL_GRAVITY * 0.55 : BALL_GRAVITY;
  }

  // Reloj de arena: la pelota queda quieta en el aire un instante antes de salir.
  const frozen = b.special === 'reloj' && 1000 - b.flat < 26;
  const px = b.x;
  if (!frozen) {
    b.x += b.vx;
    b.y += b.vy;
    b.z += b.vz;
  }

  // Terreno donde está la pelota: cómo pica y cómo rueda.
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  const here = terrainAt(st.terrain, st.zones ?? null, b.x, b.y);
  const t = TERRAINS[here];
  if (b.z <= 0) {
    b.z = 0;
    if (b.vz < -1) {
      res.bounced = true;
      // Potrero: algunos piques salen torcidos.
      if (t.bumpy > 0 && rand(m) < t.bumpy) {
        b.vx += (rand(m) - 0.5) * 1.2;
        b.vy += (rand(m) - 0.5) * 1.2;
      }
    }
    if (b.form === 'globo') b.form = '';
    b.vz = b.vz < -0.8 ? -b.vz * BALL_BOUNCE * t.bounce : 0;
  }
  const roll = here === st.terrain ? m.env.roll : t.roll;
  const f = b.z === 0 ? roll : AIR_FRICTION;
  b.vx *= f;
  b.vy *= f;
  // Solo se frena del todo en el piso: en el aire el viento la puede ir empujando de a poco.
  if (b.z === 0 && Math.abs(b.vx) < 0.02) b.vx = 0;
  if (b.z === 0 && Math.abs(b.vy) < 0.02) b.vy = 0;

  // Arcos: postes, travesaño y red.
  for (const side of [-1, 1] as const) {
    const lineX = side < 0 ? FIELD.goalL : FIELD.goalR;
    const backX = lineX + side * FIELD.netDepth;
    const inMouthY = b.y > FIELD.goalTop && b.y < FIELD.goalBottom;
    const crossed = side < 0 ? px >= lineX && b.x < lineX : px <= lineX && b.x > lineX;
    if (crossed) {
      if (inMouthY && b.z < FIELD.crossbar) {
        res.goal = side < 0 ? 1 : 0;
      } else if (Math.abs(b.y - FIELD.goalTop) < 4 || Math.abs(b.y - FIELD.goalBottom) < 4 || (inMouthY && Math.abs(b.z - FIELD.crossbar) < 4)) {
        // Palo o travesaño: rebota.
        b.x = lineX - side * 1;
        b.vx = -b.vx * 0.6;
        b.flat = 0;
        b.special = '';
        res.bounced = true;
      }
    }
    // Dentro de la red: se frena contra el fondo y los costados.
    const insideNet = side < 0 ? b.x < lineX && b.x > backX - 8 : b.x > lineX && b.x < backX + 8;
    if (insideNet && inMouthY && b.z < FIELD.crossbar + 2) {
      if ((side < 0 && b.x < backX) || (side > 0 && b.x > backX)) {
        b.x = backX;
        b.vx = -b.vx * 0.15;
        b.flat = 0;
        b.special = '';
      }
      if (b.z > FIELD.crossbar - 2) b.vz = Math.min(b.vz, 0);
    }
  }

  // Fuera de la cancha.
  if (b.y < FIELD.top - 6 || b.y > FIELD.bottom + 6) res.out = 'side';
  else if (b.x < FIELD.goalL - 6 && !(b.y > FIELD.goalTop && b.y < FIELD.goalBottom && b.z < FIELD.crossbar)) res.out = 'endL';
  else if (b.x > FIELD.goalR + 6 && !(b.y > FIELD.goalTop && b.y < FIELD.goalBottom && b.z < FIELD.crossbar)) res.out = 'endR';
  return res;
}

/** Dónde caerá la pelota (aproximado), para que la IA se ubique. */
export function landingPoint(b: Ball): { x: number; y: number; frames: number } {
  if (b.owner >= 0 || (b.z <= 0 && b.vz <= 0)) return { x: b.x, y: b.y, frames: 0 };
  let { x, y, z, vx, vy, vz } = b;
  let flat = b.flat;
  for (let t = 1; t < 240; t++) {
    if (flat > 0) flat--;
    else vz -= BALL_GRAVITY;
    x += vx;
    y += vy;
    z += vz;
    vx *= AIR_FRICTION;
    vy *= AIR_FRICTION;
    if (z <= 0) return { x, y, frames: t };
  }
  return { x, y, frames: 240 };
}
