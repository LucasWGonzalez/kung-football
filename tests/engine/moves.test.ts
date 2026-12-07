import { describe, expect, test } from 'vitest';
import { newMatch, step } from '../../src/engine/match';
import { knockDown } from '../../src/engine/actions';
import { airMove, diveHeader, dropKick } from '../../src/engine/moves';
import { keeperThink } from '../../src/engine/keeper';
import { TEAMS } from '../../src/engine/teams';
import type { Match, Player } from '../../src/engine/types';
import { btn, openPlay, run } from '../helpers';

/** Capitán en el aire con la pelota suelta a la altura de la cabeza. */
function airborne(m: Match, fx: 1 | -1 = 1, dash = false): Player {
  const cap = m.players[0];
  m.ball.owner = -1;
  Object.assign(cap, { state: 'jump', z: 10, vz: 0.6, vx: 0, vy: 0, fx, dirX: fx, dashJump: dash, withBallJump: false });
  Object.assign(m.ball, { x: cap.x + 3 * fx, y: cap.y, z: cap.z + 20, vx: 0, vy: 0, vz: 0, noPickup: 0, lastKicker: -1 });
  return cap;
}

describe('jugadas de Goal 3', () => {
  test('al caer de un salto queda agachado un momento y después parado', () => {
    const m = openPlay();
    m.ball.owner = -1;
    Object.assign(m.ball, { x: 820, y: 320 });
    const cap = m.players[0];
    step(m, btn({ a: true, b: true }));
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      step(m, btn());
      seen.add(cap.state);
    }
    expect(seen.has('crouch')).toBe(true);
    expect(cap.state).toBe('stand');
  });

  test('cabezazo: en el aire, B con dirección y la pelota a la altura de la cabeza', () => {
    const m = openPlay();
    const cap = airborne(m);
    expect(airMove(m, cap, { back: false, fwd: true })).toBe(true);
    expect(cap.state).toBe('header');
    expect(m.ball.owner).toBe(-1);
    expect(m.ball.vx).toBeGreaterThan(1.5);
  });

  test('cabezazo con los botones: derecha + B en el aire', () => {
    const m = openPlay();
    const cap = airborne(m);
    step(m, btn({ right: true, b: true }));
    run(m, 3, btn({ right: true }));
    expect(['header', 'volley']).toContain(cap.state);
    expect(m.ball.vx).toBeGreaterThan(1.5);
  });

  test('chilena: de espaldas al arco, atrás + B la manda hacia el arco por encima de la cabeza', () => {
    const m = openPlay();
    const cap = airborne(m, -1); // mira hacia su propio arco
    airMove(m, cap, { back: true, fwd: false });
    expect(cap.state).toBe('flip');
    expect(m.ball.vx).toBeGreaterThan(1.5); // sale hacia el arco rival, a la derecha
  });

  test('tornado: B en un salto en carrera, tiro más fuerte que la volea, y voltea al rival que toca', () => {
    const volley = openPlay();
    airMove(volley, airborne(volley), { back: false, fwd: false });
    const m = openPlay();
    const cap = airborne(m, 1, true);
    const rival = m.players.find((p) => p.team === 1 && p.role !== 'GK')!;
    Object.assign(rival, { x: cap.x + 4, y: cap.y, z: 0, state: 'stand' });
    airMove(m, cap, { back: false, fwd: false });
    expect(cap.state).toBe('tornado');
    expect(Math.hypot(m.ball.vx, m.ball.vy)).toBeGreaterThan(Math.hypot(volley.ball.vx, volley.ball.vy));
    step(m, btn());
    expect(['fall', 'down', 'roll']).toContain(rival.state);
  });

  test('patada voladora: saltar + A contra el que tiene la pelota lo voltea y la pelota queda suelta', () => {
    const m = openPlay();
    const cap = m.players[0];
    const rival = m.players.find((p) => p.team === 1 && p.role !== 'GK')!;
    // El rival se queda quieto con la pelota (sin gambeta) para medir solo la patada.
    Object.assign(rival, { x: cap.x + 16, y: cap.y, state: 'hold', vx: 0, vy: 0 });
    m.ball.owner = rival.id;
    Object.assign(cap, { state: 'jump', z: 6, vz: 1 });
    expect(dropKick(m, cap)).toBe(true);
    expect(cap.state).toBe('dropkick');
    let hit = false;
    for (let i = 0; i < 20 && !hit; i++) {
      step(m, btn());
      hit = rival.state === 'fall';
    }
    expect(hit).toBe(true);
    expect(m.ball.owner).not.toBe(rival.id);
  });

  test('palomita: se tira de cabeza a la pelota en el aire, la manda al arco y termina en el piso', () => {
    const m = openPlay();
    const cap = m.players[0];
    m.ball.owner = -1;
    Object.assign(m.ball, { x: cap.x + 14, y: cap.y, z: 10, vx: 0, vy: 0, vz: 0, noPickup: 0, lastKicker: -1 });
    expect(diveHeader(m, cap)).toBe(true);
    let shot = false;
    const states = new Set<string>();
    for (let i = 0; i < 30; i++) {
      step(m, btn());
      states.add(cap.state);
      if (m.ball.vx > 1.5) shot = true;
    }
    expect(shot).toBe(true);
    expect(states.has('down')).toBe(true);
  });

  test('gambeta: corriendo con la pelota, arriba y abajo seguidos; una barrida no se la saca', () => {
    const m = openPlay();
    const cap = m.players[0];
    step(m, btn({ right: true }));
    step(m, btn());
    run(m, 6, btn({ right: true }));
    expect(cap.running).toBe(true);
    step(m, btn({ right: true, up: true }));
    step(m, btn({ right: true }));
    step(m, btn({ right: true, down: true }));
    expect(cap.state).toBe('dribble');
    const rival = m.players.find((p) => p.team === 1 && p.role !== 'GK')!;
    Object.assign(rival, { x: cap.x + 6, y: cap.y, state: 'slide', timer: 10, vx: -1, vy: 0 });
    step(m, btn({ right: true }));
    expect(m.ball.owner).toBe(cap.id);
  });

  test('saltar y caer sobre la pelota: queda parado encima; A+B salta llevándola', () => {
    const m = openPlay();
    const cap = m.players[0];
    m.ball.owner = -1;
    Object.assign(cap, { state: 'jump', z: 0.3, vz: -0.5 });
    Object.assign(m.ball, { x: cap.x + 2, y: cap.y, z: 0, vx: 0, vy: 0, noPickup: 0 });
    step(m, btn());
    expect(cap.state).toBe('onball');
    expect(m.ball.owner).toBe(cap.id);
    step(m, btn({ a: true, b: true }));
    expect(cap.state).toBe('jump');
    expect(cap.withBallJump).toBe(true);
  });

  test('saltar sobre un compañero: queda arriba, el otro abajo; desde ahí salta más alto', () => {
    const m = openPlay();
    const cap = m.players[0];
    m.ball.owner = -1;
    Object.assign(m.ball, { x: 820, y: 320 });
    const mate = m.players.find((p) => p.team === 0 && p.id !== 0 && p.role !== 'GK')!;
    Object.assign(mate, { x: cap.x, y: cap.y, z: 0, state: 'stand', vx: 0, vy: 0 });
    Object.assign(cap, { state: 'jump', z: 0.3, vz: -0.5 });
    step(m, btn());
    expect(cap.state).toBe('onmate');
    expect(mate.state).toBe('under');
    step(m, btn({ a: true, b: true }));
    let peak = 0;
    for (let i = 0; i < 60; i++) {
      step(m, btn());
      peak = Math.max(peak, cap.z);
    }
    expect(peak).toBeGreaterThan(40); // más alto que un salto común (~18) desde 22 de altura
  });

  test('rodar: al caer con la cruz apretada rueda en vez de quedarse en el piso', () => {
    const m = openPlay();
    const cap = m.players[0];
    knockDown(m, cap, cap.x - 10);
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      step(m, btn({ right: true }));
      seen.add(cap.state);
    }
    expect(seen.has('roll')).toBe(true);
    expect(seen.has('down')).toBe(false);
  });

  test('arquero: salta a atajar una pelota alta que viene a su altura', () => {
    const m = openPlay();
    const gk = m.players.find((p) => p.team === 1 && p.role === 'GK')!;
    Object.assign(gk, { x: 864, y: 192, state: 'stand' });
    m.ball.owner = -1;
    Object.assign(m.ball, { x: 845, y: 192, z: 30, vx: 2.6, vy: 0, vz: 0, flat: 50 });
    keeperThink(m, gk);
    expect(gk.state).toBe('gkjump');
  });

  test('arquero: ante supertiros a veces despeja de puño', () => {
    let punched = false;
    for (let seed = 1; seed < 40 && !punched; seed++) {
      const m = openPlay(seed);
      const gk = m.players.find((p) => p.team === 1 && p.role === 'GK')!;
      Object.assign(gk, { x: 864, y: 192, state: 'stand' });
      m.ball.owner = -1;
      Object.assign(m.ball, { x: 850, y: 192, z: 12, vx: 3, vy: 0, vz: 0, flat: 990, special: 'canon', lastTouch: 0, lastKicker: 0, noPickup: 0 });
      for (let i = 0; i < 12 && !punched; i++) {
        step(m, btn());
        punched = gk.state === 'punch';
      }
    }
    expect(punched).toBe(true);
  });

  test('arquero: saca con la mano después de tenerla', () => {
    const m = openPlay();
    const gk = m.players.find((p) => p.team === 1 && p.role === 'GK')!;
    m.ball.owner = gk.id;
    Object.assign(gk, { state: 'hold', timer: 1 });
    keeperThink(m, gk);
    expect(gk.state).toBe('throw');
  });

  test('gol: los que lo hicieron festejan y los otros quedan con bronca', () => {
    const m = openPlay();
    m.ball.owner = -1;
    for (const p of m.players) if (p.role !== 'GK') Object.assign(p, { x: 500, y: 100 + p.id * 5, state: 'stand' });
    const gk = m.players.find((p) => p.team === 1 && p.role === 'GK')!;
    Object.assign(gk, { x: 860, y: 60 });
    Object.assign(m.ball, { x: 875, y: 192, z: 5, vx: 3, vy: 0, vz: 0, flat: 10, lastTouch: 0 });
    for (let i = 0; i < 10 && m.phase === 'play'; i++) step(m, btn());
    expect(m.phase).toBe('goal');
    const field = m.players.filter((p) => p.role !== 'GK');
    expect(field.filter((p) => p.team === 0).every((p) => p.state === 'celebrate')).toBe(true);
    expect(field.filter((p) => p.team === 1).every((p) => p.state === 'sad')).toBe(true);
  });

  test('lateral: el que saca queda con la pelota arriba de la cabeza', () => {
    const m = openPlay();
    m.ball.owner = -1;
    Object.assign(m.ball, { x: 500, y: 345, z: 0, vx: 0, vy: 2, lastTouch: 1 });
    for (let i = 0; i < 10 && m.phase === 'play'; i++) step(m, btn());
    expect(m.phase).toBe('restart');
    expect(m.restart?.kind).toBe('throw');
    expect(m.players[m.ball.owner].state).toBe('throwin');
  });

  test('la IA usa las jugadas nuevas en partidos completos', () => {
    const used = new Set<string>();
    const pairs: [string, string][] = [['ribera', 'nunez'], ['indep', 'racing'], ['central', 'newells']];
    for (const [i, [h, a]] of pairs.entries()) {
      const m = newMatch({ home: TEAMS[h], away: TEAMS[a], humanTeam: null, seed: 11 + i });
      for (let f = 0; f < 60 * 60 * 5 && m.phase !== 'end'; f++) {
        step(m);
        for (const p of m.players) used.add(p.state);
      }
    }
    const fresh = ['crouch', 'header', 'volley', 'flip', 'tornado', 'diveHeader', 'dribble', 'dropkick', 'roll', 'gkjump', 'punch', 'throw', 'sad', 'throwin'];
    const got = fresh.filter((s) => used.has(s));
    expect(got.length, got.join(',')).toBeGreaterThanOrEqual(8);
  });
});
