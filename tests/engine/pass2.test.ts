import { expect, test } from 'vitest';
import { newMatch, tick } from '../../src/engine/match';
import { stepPlayers, contactOrder } from '../../src/engine/step';
import { createTeam, movePlayer } from '../../src/engine/team';
import { decide } from '../../src/engine/ai';
import { clockText } from '../../src/render/hud';
import { poseFor } from '../../src/render/pose';
import type { InputFrame, Player } from '../../src/engine/types';

const NONE: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };

test('el reloj muestra minutos y segundos, y FIN al terminar', () => {
  const m = newMatch();
  m.clockTicks = 60 * 75;
  expect(clockText(m)).toBe('1:15');
  m.half = 'end';
  expect(clockText(m)).toBe('FIN');
});

test('al terminar el partido los jugadores dejan de moverse', () => {
  const m = newMatch();
  m.half = 'end';
  const before = m.teams[0][3].x;
  stepPlayers(m, { ...NONE, dx: 1 });
  expect(m.teams[0][3].x).toBe(before);
});

test('un salto eleva al jugador y luego lo baja al suelo', () => {
  let p = createTeam(0, '2-2-1')[3];
  p = { ...p, z: 0, busy: 0 };
  p = movePlayer({ ...p, z: 14, busy: 20 }, 0, 0);
  expect(p.z).toBeGreaterThan(0);
  for (let i = 0; i < 40; i++) p = movePlayer(p, 0, 0);
  expect(p.z).toBe(0);
});

test('un cabezazo desde el aire manda la pelota hacia arriba', async () => {
  const { header } = await import('../../src/engine/actions');
  const m = newMatch();
  const p = { ...m.teams[0][1], z: 12 };
  m.ball = { x: p.x, y: p.y, z: 6, vx: 0, vy: 0, vz: 0 };
  header(m, p);
  expect(m.ball.vz).toBeGreaterThan(0);
});

test('una barrida dura varios ticks y después vuelve a idle', () => {
  let p: Player = { ...createTeam(0, '2-2-1')[3], state: 'slide', busy: 10 };
  for (let i = 0; i < 9; i++) p = movePlayer(p, 0, 0);
  expect(p.state).toBe('slide');
  for (let i = 0; i < 3; i++) p = movePlayer(p, 0, 0);
  expect(p.state).toBe('idle');
});

test('la IA pasa a un compañero más adelantado cuando no puede tirar', () => {
  const m = newMatch();
  const chaser = m.teams[0][3]; // (300, 80)
  m.ball = { x: chaser.x + 4, y: chaser.y, z: 0, vx: 0, vy: 0, vz: 0 };
  const input = decide(m, chaser);
  expect(input.pass || input.shoot).toBe(true);
});

test('un tiro dentro de la zona de ataque del equipo 0 va hacia la derecha', async () => {
  const { shoot } = await import('../../src/engine/actions');
  const m = newMatch();
  const p = { ...m.teams[0][5], x: 500, y: 115 };
  m.ball = { x: p.x, y: p.y, z: 0, vx: 0, vy: 0, vz: 0 };
  shoot(m, p, 0.6);
  expect(m.ball.vx).toBeGreaterThan(0);
});

test('el orden de contacto alterna entre equipos para no favorecer al 0', () => {
  const m = newMatch();
  const first = contactOrder(m);
  m.clockTicks += 1;
  const second = contactOrder(m);
  expect(first).toEqual([0, 1]);
  expect(second).toEqual([1, 0]);
});

test('gol: un tiro que pasa por encima del arco (z alta) no cuenta', () => {
  const m = newMatch();
  m.ball = { x: -5, y: 115, z: 40, vx: 0, vy: 0, vz: 0 };
  tick(m, NONE);
  expect(m.score).toEqual([0, 0]);
});

test('después de un gol los jugadores vuelven a su formación', () => {
  const m = newMatch();
  m.teams[0][3] = { ...m.teams[0][3], x: 10, y: 10 };
  m.ball = { x: -5, y: 115, z: 0, vx: 0, vy: 0, vz: 0 };
  tick(m, NONE);
  expect(m.teams[0][3].x).toBe(createTeam(0, '2-2-1')[3].x);
});

test('la pose depende del estado del jugador, no del reloj', () => {
  const base = createTeam(0, '2-2-1')[3];
  expect(poseFor({ ...base, state: 'idle' }, 0)).toBe('idle');
  expect(poseFor({ ...base, state: 'run' }, 0)).not.toBe('idle');
  expect(poseFor({ ...base, state: 'jump' }, 0)).toBe('kick');
  expect(poseFor({ ...base, state: 'slide' }, 0)).toBe('fall');
});

