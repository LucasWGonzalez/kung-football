import { expect, test } from 'vitest';
import { newMatch, step } from '../../src/engine/match';
import { TEAMS } from '../../src/engine/teams';
import { FIELD } from '../../src/engine/constants';
import { PLAY_SPECIALS, STADIUMS, SUPER_SHOTS } from '../../src/engine/specials';
import { playSpecial, specialShot } from '../../src/engine/actions';
import { optionsFor, newMenu, stepMenu } from '../../src/render/menu';
import { btn, run } from '../helpers';

/** Doble toque a la derecha para que la estrella corra. */
function dash(m: ReturnType<typeof newMatch>) {
  step(m, btn({ right: true }));
  step(m, btn());
  step(m, btn({ right: true }));
}

function riberaVsNunez(stadium = 'neutral') {
  const m = newMatch({ home: TEAMS.ribera, away: TEAMS.nunez, stadium, seed: 9 });
  step(m, btn({ a: true }));
  run(m, 3);
  for (const p of m.players) if (p.role !== 'GK') Object.assign(p, { x: p.team === 0 ? 300 : 700, y: 80, state: 'stand' });
  const cap = m.players[0];
  Object.assign(cap, { x: 500, y: 200, state: 'run', running: true, fx: 1, dirX: 1, dirY: 0 });
  m.ball = { ...m.ball, owner: cap.id, x: 507, y: 201, z: 0, vx: 0, vy: 0, vz: 0, flat: 0, special: '', noPickup: 0 };
  return { m, cap };
}

test('los especiales de los equipos parodia respetan el balance (9 y 8 puntos)', () => {
  for (const id of ['reloj', 'banda']) {
    const d = SUPER_SHOTS[id];
    expect(d.power + d.deceive + d.ease).toBe(9);
  }
  for (const id of ['cano', 'globito']) {
    const d = PLAY_SPECIALS[id];
    expect(d.effect + d.reach + d.ease).toBe(8);
  }
});

test('los perfiles de La Ribera y Nuñez suman lo mismo (sin contar la estrella)', () => {
  const total = (id: string) => {
    const p = TEAMS[id].roster[1].stats;
    return p.power + p.shoot + p.defense + p.speed;
  };
  expect(total('ribera')).toBeCloseTo(total('nunez'), 5);
});

test('reloj de arena: la pelota queda quieta en el aire y después sale disparada', () => {
  const { m, cap } = riberaVsNunez();
  specialShot(m, cap);
  expect(m.ball.form).toBe('reloj');
  const x0 = m.ball.x;
  run(m, 15);
  expect(Math.abs(m.ball.x - x0)).toBeLessThan(1);
  run(m, 20);
  expect(m.ball.x - x0).toBeGreaterThan(20);
});

test('banda roja: sale hacia afuera del palo y después corta hacia el centro', () => {
  const { m, cap } = riberaVsNunez();
  const nunezCap = m.players.find((p) => p.team === 1 && p.captain)!;
  Object.assign(nunezCap, { x: 600, y: 230, fx: -1, dirX: -1 });
  m.ball = { ...m.ball, owner: nunezCap.id, x: 594, y: 231 };
  specialShot(m, nunezCap);
  expect(m.ball.form).toBe('banda');
  const vy0 = m.ball.vy;
  run(m, 40);
  expect(Math.sign(m.ball.vy)).not.toBe(Math.sign(vy0));
  void cap;
});

test('caño: con la barra llena y corriendo, el rival queda mareado y la pelota vuelve a la estrella', () => {
  const { m, cap } = riberaVsNunez();
  const rival = m.players.find((p) => p.team === 1 && p.role === 'DF')!;
  Object.assign(rival, { x: 520, y: 200, state: 'stand' });
  m.charge[0] = 100;
  expect(playSpecial(m, cap)).toBe(true);
  expect(m.ball.form).toBe('bolita');
  expect(rival.state).toBe('dizzy');
  expect(m.charge[0]).toBe(0);
  m.input.running = true;
  let back = false;
  for (let i = 0; i < 90 && !back; i++) {
    step(m, btn({ right: true }));
    back = m.ball.owner === cap.id;
  }
  expect(back).toBe(true);
});

test('el especial no sale sin la barra llena', () => {
  const { m, cap } = riberaVsNunez();
  m.charge[0] = 60;
  expect(playSpecial(m, cap)).toBe(false);
});

test('globito: la pelota sube alto, flota y cae cerca del arco', () => {
  const m = newMatch({ home: TEAMS.nunez, away: TEAMS.ribera, seed: 3 });
  step(m, btn({ a: true }));
  for (const p of m.players) if (p.role !== 'GK') Object.assign(p, { x: p.team === 0 ? 300 : 500, y: 80 });
  const cap = m.players[0];
  Object.assign(cap, { x: 700, y: 192, state: 'run', running: true, fx: 1, dirX: 1, dirY: 0 });
  m.ball = { ...m.ball, owner: cap.id, x: 707, y: 192, z: 0 };
  m.charge[0] = 100;
  expect(playSpecial(m, cap)).toBe(true);
  expect(m.ball.form).toBe('globo');
  let peak = 0;
  let overGoal = false;
  for (let i = 0; i < 120; i++) {
    step(m);
    peak = Math.max(peak, m.ball.z);
    if (Math.abs(m.ball.x - FIELD.goalR) < 30 && m.ball.z > 10) overGoal = true;
  }
  expect(peak).toBeGreaterThan(60);
  expect(overGoal).toBe(true);
});

test('pared: el compañero devuelve al toque el pase de la estrella que corre', () => {
  const { m, cap } = riberaVsNunez();
  const mate = m.players.find((p) => p.team === 0 && p.role === 'FW')!;
  Object.assign(mate, { x: 560, y: 200, state: 'stand' });
  dash(m);
  step(m, btn({ right: true, a: true }));
  let gotMate = false;
  let back = false;
  for (let i = 0; i < 90 && !back; i++) {
    step(m, btn({ right: true }));
    if (m.ball.owner === mate.id) gotMate = true;
    if (gotMate && m.ball.owner === -1 && m.ball.lastKicker === mate.id) back = true;
  }
  expect(gotMate).toBe(true);
  expect(back).toBe(true);
});

test('la Bombonchera es más angosta y late; el Monumentazo hace rodar más la pelota', () => {
  const a = newMatch({ home: TEAMS.ribera, away: TEAMS.nunez, stadium: 'bombonchera' });
  expect(FIELD.bottom - FIELD.top).toBeLessThan(288);
  expect(a.env.home).toBe(0);
  step(a, btn({ a: true }));
  let beat = false;
  for (let i = 0; i < STADIUMS.bombonchera.beatEvery + 5 && !beat; i++) {
    step(a);
    beat = a.env.beat > 0;
  }
  expect(beat).toBe(true);
  const b = newMatch({ home: TEAMS.nunez, away: TEAMS.ribera, stadium: 'monumentazo' });
  expect(b.env.roll).toBeGreaterThan(newMatch().env.roll);
  expect(FIELD.bottom - FIELD.top).toBe(288);
});

test('en el menú, el dueño de la cancha juega de local', () => {
  const s = newMenu();
  s.mine = 1; // NUÑEZ
  s.rival = 0; // LA RIBERA
  s.stadium = 0; // LA BOMBONCHERA
  const o = optionsFor(s);
  expect(o.home!.id).toBe('ribera');
  expect(o.humanTeam).toBe(1);
});

test('el menú cambia de opción con la cruceta y arranca con A', () => {
  const s = newMenu();
  for (let i = 0; i < 25; i++) expect(stepMenu(s, btn())).toBeNull();
  stepMenu(s, btn({ up: true }));
  stepMenu(s, btn());
  expect(s.row).toBe(2);
  stepMenu(s, btn({ right: true }));
  stepMenu(s, btn());
  expect(s.stadium).toBe(1);
  const o = stepMenu(s, btn({ a: true }));
  expect(o?.stadium).toBe('monumentazo');
});
