import { expect, test } from 'vitest';
import { newMatch, tick, HALF_TICKS } from '../../src/engine/match';
import type { InputFrame } from '../../src/engine/types';

const NONE: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };

test('una pelota que entra por la boca suma gol al equipo contrario', () => {
  const m = newMatch();
  m.ball = { x: -5, y: 115, z: 0, vx: 0, vy: 0, vz: 0 };
  tick(m, NONE);
  expect(m.score).toEqual([0, 1]);
});

test('al terminar el primer tiempo pasa al segundo', () => {
  const m = newMatch();
  m.clockTicks = HALF_TICKS - 1;
  tick(m, NONE);
  expect(m.half).toBe(2);
});

test('una pausa larga de la pestaña no adelanta el reloj de golpe', () => {
  const m = newMatch();
  tick(m, NONE);
  tick(m, NONE, 5000);
  expect(m.clockTicks).toBe(2);
});
