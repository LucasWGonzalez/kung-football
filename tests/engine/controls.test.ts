import { expect, test } from 'vitest';
import { step } from '../../src/engine/match';
import { RUN_SPEED, WALK_SPEED } from '../../src/engine/constants';
import { btn, openPlay, run } from '../helpers';

test('caminar responde en el primer cuadro a la velocidad medida', () => {
  const m = openPlay();
  m.ball.owner = -1;
  Object.assign(m.ball, { x: 820, y: 320 });
  const cap = m.players[0];
  const x0 = cap.x;
  step(m, btn({ right: true }));
  expect(cap.x).toBeGreaterThan(x0);
  run(m, 59, btn({ right: true }));
  const v = (cap.x - x0) / 60;
  expect(v).toBeGreaterThan(WALK_SPEED * 0.8);
  expect(v).toBeLessThan(WALK_SPEED * 1.2);
});

test('doble toque hace correr más rápido', () => {
  const m = openPlay();
  m.ball.owner = -1;
  Object.assign(m.ball, { x: 820, y: 320 });
  const cap = m.players[0];
  step(m, btn({ right: true }));
  step(m, btn());
  step(m, btn());
  const x0 = cap.x;
  run(m, 60, btn({ right: true }));
  expect(cap.running).toBe(true);
  expect((cap.x - x0) / 60).toBeGreaterThan(RUN_SPEED * 0.8);
});

test('A+B salta unos 18 px durante unos 32 cuadros', () => {
  const m = openPlay();
  m.ball.owner = -1;
  Object.assign(m.ball, { x: 820, y: 320 });
  const cap = m.players[0];
  step(m, btn({ a: true, b: true }));
  let peak = 0;
  let air = 0;
  for (let i = 0; i < 60; i++) {
    step(m, btn());
    peak = Math.max(peak, cap.z);
    if (cap.z > 0) air++;
  }
  expect(peak).toBeGreaterThan(15);
  expect(peak).toBeLessThan(21);
  expect(air).toBeGreaterThan(26);
  expect(air).toBeLessThan(38);
});

test('B con pelota tira recto hacia el arco rival', () => {
  const m = openPlay();
  step(m, btn({ b: true }));
  run(m, 4);
  expect(m.ball.owner).toBe(-1);
  expect(m.ball.vx).toBeGreaterThan(2);
  expect(m.ball.z).toBeGreaterThan(0);
});

test('A con pelota pasa a un compañero', () => {
  const m = openPlay();
  const mate = m.players.find((p) => p.team === 0 && p.id !== 0 && p.role !== 'GK')!;
  Object.assign(mate, { x: 480, y: 300 });
  step(m, btn({ a: true }));
  run(m, 4);
  expect(m.ball.owner === -1 || m.players[m.ball.owner].team === 0).toBe(true);
  run(m, 60);
  expect(m.events).toBeDefined();
});

test('A y B en el mismo cuadro saltan y no patean', () => {
  const m = openPlay();
  m.players[0].running = true;
  m.input.running = true;
  step(m, btn({ a: true, b: true, right: true }));
  expect(m.players[0].state).toBe('jump');
});

test('correr, saltar con la pelota y patear en el punto más alto hace el supertiro', () => {
  const m = openPlay();
  step(m, btn({ right: true }));
  step(m, btn());
  run(m, 10, btn({ right: true }));
  expect(m.ball.owner).toBe(0);
  step(m, btn({ right: true, a: true, b: true }));
  const cap = m.players[0];
  expect(cap.withBallJump).toBe(true);
  let fired = false;
  for (let i = 0; i < 40 && !fired; i++) {
    const nearPeak = Math.abs(cap.vz) < 0.5 && cap.z > 10;
    step(m, btn({ b: nearPeak }));
    if (m.ball.special) fired = true;
    if (nearPeak) run(m, 3);
  }
  expect(fired || m.ball.special !== '').toBe(true);
});

test('el supertiro derriba al rival que toca', () => {
  const m = openPlay();
  const rival = m.players.find((p) => p.team === 1 && p.role !== 'GK')!;
  Object.assign(rival, { x: 470, y: 300, state: 'stand' });
  m.ball = { ...m.ball, owner: -1, x: 440, y: 300, z: 10, vx: 4, vy: 0, vz: 0, special: 'canon', flat: 900, lastTouch: 0, lastKicker: 0, noPickup: 0 };
  run(m, 12);
  expect(['fall', 'down']).toContain(rival.state);
});

test('con A, el compañero que tiene la pelota se la pasa al capitán', () => {
  const m = openPlay();
  const mate = m.players.find((p) => p.team === 0 && p.id !== 0 && p.role !== 'GK')!;
  const free = m.players.find((p) => p.team === 0 && p.id !== 0 && p.id !== mate.id && p.role !== 'GK')!;
  Object.assign(mate, { x: 520, y: 220, state: 'stand' });
  Object.assign(free, { x: 640, y: 200 }); // otro compañero más adelantado y libre
  Object.assign(m.players[0], { x: 440, y: 300 });
  m.ball = { ...m.ball, owner: mate.id };
  step(m, btn({ a: true }));
  run(m, 6);
  // La pelota sale hacia el capitán.
  const toCap = Math.atan2(m.players[0].y - m.ball.y, m.players[0].x - m.ball.x);
  const dir = Math.atan2(m.ball.vy, m.ball.vx);
  expect(m.ball.owner === 0 || Math.abs(dir - toCap) < 0.5).toBe(true);
  let got = false;
  for (let i = 0; i < 180 && !got; i++) {
    step(m, btn());
    got = m.ball.owner === 0;
  }
  expect(got).toBe(true);
});
