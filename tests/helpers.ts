import { newMatch, step } from '../src/engine/match';
import type { Buttons, Match } from '../src/engine/types';
import { NO_BUTTONS } from '../src/engine/types';

export const btn = (b: Partial<Buttons> = {}): Buttons => ({ ...NO_BUTTONS, ...b });

/** Partido ya en juego, con el capitán humano (id 0) en campo abierto y con la pelota. */
export function openPlay(seed = 7): Match {
  const m = newMatch({ seed });
  step(m, btn({ a: true }));
  step(m, btn());
  for (let i = 0; i < 4; i++) step(m, btn());
  const cap = m.players[0];
  Object.assign(cap, { x: 400, y: 300, vx: 0, vy: 0, state: 'stand', fx: 1, dirX: 1, dirY: 0 });
  for (const p of m.players) if (p.id !== 0 && p.role !== 'GK') Object.assign(p, { x: p.team === 0 ? 300 : 700, y: 100 });
  m.ball = { ...m.ball, owner: 0, x: 407, y: 301, z: 0, vx: 0, vy: 0, vz: 0, flat: 0, special: '', noPickup: 0 };
  return m;
}

export function run(m: Match, frames: number, b: Buttons = NO_BUTTONS): void {
  for (let i = 0; i < frames; i++) step(m, b);
}
