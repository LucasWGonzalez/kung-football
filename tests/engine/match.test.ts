import { expect, test } from 'vitest';
import { newMatch, step, clockSeconds } from '../../src/engine/match';
import { FIELD, FRAMES_PER_CLOCK_SECOND, HALF_SECONDS } from '../../src/engine/constants';
import { btn, run } from '../helpers';

test('el saque usa la formación medida de Goal 3 y espera al jugador', () => {
  const m = newMatch();
  const left = m.players.filter((p) => p.team === 0).map((p) => [p.x, p.y]);
  expect(left).toEqual([[500, 192], [500, 152], [500, 232], [304, 128], [304, 256], [160, 192]]);
  expect(m.players.filter((p) => p.team === 0)).toHaveLength(6);
  expect(m.players.filter((p) => p.role === 'GK')).toHaveLength(2);
  run(m, 600);
  expect(m.phase).toBe('kickoff');
  step(m, btn({ a: true }));
  expect(m.phase).toBe('play');
});

test('un gol suma al equipo que ataca y vuelve al saque del rival', () => {
  const m = newMatch();
  step(m, btn({ a: true }));
  m.ball = { ...m.ball, owner: -1, x: FIELD.goalR - 2, y: FIELD.cy, z: 5, vx: 4, vy: 0, vz: 0 };
  for (const p of m.players) if (p.role === 'GK') p.y = 60;
  step(m);
  expect(m.score).toEqual([1, 0]);
  expect(m.phase).toBe('goal');
  run(m, 305);
  expect(m.phase).toBe('kickoff');
  expect(m.kickoffTeam).toBe(1);
});

test('una pelota alta por encima del travesaño no es gol', () => {
  const m = newMatch();
  step(m, btn({ a: true }));
  m.ball = { ...m.ball, owner: -1, x: FIELD.goalR - 2, y: FIELD.cy, z: 80, vx: 4, vy: 0, vz: 0, flat: 30 };
  step(m);
  expect(m.score).toEqual([0, 0]);
});

test('la pelota que sale por el costado da un lateral al otro equipo', () => {
  const m = newMatch();
  step(m, btn({ a: true }));
  m.ball = { ...m.ball, owner: -1, x: 500, y: FIELD.bottom + 5, z: 0, vx: 0, vy: 3, vz: 0, lastTouch: 1 };
  step(m);
  expect(m.phase).toBe('restart');
  expect(m.restart?.kind).toBe('throw');
  expect(m.players[m.ball.owner].team).toBe(0);
});

test('el reloj marca 2:00 por tiempo a 69 cuadros por segundo y el partido termina', () => {
  const m = newMatch({ humanTeam: null, seed: 3 });
  expect(clockSeconds(m)).toBe(120);
  let guard = 0;
  while (m.half === 1 && guard++ < 20000) step(m);
  expect(m.half).toBe(2);
  expect(guard).toBeGreaterThanOrEqual(HALF_SECONDS * FRAMES_PER_CLOCK_SECOND);
  while (m.phase !== 'end' && guard++ < 40000) step(m);
  expect(m.phase).toBe('end');
});

test('el arquero que recoge una pelota lenta la saca y el juego sigue', () => {
  const m = newMatch({ humanTeam: null });
  step(m);
  run(m, 70);
  const gk = m.players.find((p) => p.team === 0 && p.role === 'GK')!;
  for (const p of m.players) if (p.id !== gk.id) Object.assign(p, { x: 600, y: 60 });
  m.ball = { ...m.ball, owner: -1, x: gk.x + 3, y: gk.y, z: 0, vx: 0.2, vy: 0, vz: 0, flat: 0, lastTouch: 1, noPickup: 0 };
  run(m, 3);
  expect(m.ball.owner).toBe(gk.id);
  run(m, 120);
  expect(m.ball.owner).not.toBe(gk.id);
});
