import { expect, test } from 'vitest';
import { newMatch } from '../../src/engine/match';
import { pass } from '../../src/engine/actions';
import { decide } from '../../src/engine/ai';
import { catchOrDeflect } from '../../src/engine/goalkeeper';
import { createTeam } from '../../src/engine/team';

test('después de patear, el jugador no vuelve a patear en seguida', () => {
  const m = newMatch();
  const p = m.teams[0][5];
  m.ball = { x: p.x, y: p.y, z: 0, vx: 0, vy: 0, vz: 0 };
  pass(m, p);
  const kicker = { ...p, busy: 15, state: 'kick' as const };
  m.teams[0][5] = kicker;
  m.ball = { x: kicker.x, y: kicker.y, z: 0, vx: 0, vy: 0, vz: 0 };
  const input = decide(m, kicker);
  expect(input.pass || input.shoot).toBe(false);
});

test('el arquero atrapa una pelota que pasa a 13 px de su centro', () => {
  const gk = createTeam(0, '2-2-1')[0];
  expect(catchOrDeflect(gk, { x: gk.x + 13, y: gk.y, z: 2, vx: -3, vy: 0, vz: 0 })).toBe('catch');
});
