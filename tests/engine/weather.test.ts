import { describe, expect, test } from 'vitest';
import { newMatch, step } from '../../src/engine/match';
import { STADIUMS } from '../../src/engine/specials';
import { puddleAt } from '../../src/engine/weather';
import { TEAMS } from '../../src/engine/teams';

const match = (stadium: string, seed = 3) => newMatch({ home: TEAMS.kung, away: TEAMS.tigres, humanTeam: null, seed, stadium });

/** Partido IA contra IA completo; cuenta cuántas veces aparece cada cosa. */
function play(stadium: string, seed = 3) {
  const m = match(stadium, seed);
  const seen = { electro: 0, flash: 0, twister: 0, lifted: 0, wet: 0, charged: 0 };
  let guard = 0;
  while (m.phase !== 'end' && guard++ < 40000) {
    step(m);
    if (m.players.some((p) => p.state === 'electro')) seen.electro++;
    if (m.env.weather.flash > 0) seen.flash++;
    if (m.env.weather.twister) seen.twister++;
    if (m.env.weather.twister && m.players.some((p) => p.state === 'fall' && p.z > 10)) seen.lifted++;
    if (m.ball.wet > 0) seen.wet++;
    if (m.ball.charged > 0) seen.charged++;
    for (const o of [...m.players, m.ball]) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(`NaN en ${stadium}`);
  }
  return { m, seen };
}

describe('clima de las canchas', () => {
  test('cada cancha tiene su clima y la tormenta, el remolino y la lluvia están donde se aprobaron', () => {
    for (const s of Object.values(STADIUMS)) expect(Array.isArray(s.weather), s.id).toBe(true);
    expect(STADIUMS.gigantito.weather).toContain('tormenta');
    expect(STADIUMS.cilindron.weather).toContain('remolino');
    expect(STADIUMS.libertador.weather).toContain('lluvia');
    expect(STADIUMS.bosquecito.weather).toContain('hojas');
    expect(STADIUMS.pecera.weather).toContain('niebla');
  });

  test('el viento empuja la pelota en el aire', () => {
    const drift = (stadium: string) => {
      const m = match(stadium);
      m.phase = 'play';
      m.frame = 350; // viento soplando fuerte (seno cerca del máximo)
      for (const p of m.players) Object.assign(p, { x: 100, y: 40, state: 'down', timer: 9999 });
      Object.assign(m.ball, { owner: -1, x: 500, y: 190, z: 40, vx: 0, vy: 0, vz: 3, noPickup: 999 });
      for (let i = 0; i < 40; i++) step(m);
      return m.ball.x - 500;
    };
    expect(Math.abs(drift('bosquecito'))).toBeGreaterThan(3);
    expect(Math.abs(drift('neutral'))).toBeLessThan(0.5);
  });

  test('los charcos frenan la pelota y la mojan', () => {
    const m = match('pecera');
    const pd = m.env.weather.puddles[0];
    expect(puddleAt(m.env.weather, pd.x, pd.y)).toBeGreaterThan(0.9);
    m.phase = 'play';
    for (const p of m.players) Object.assign(p, { x: 100, y: 40, state: 'down', timer: 9999 });
    Object.assign(m.ball, { owner: -1, x: pd.x - 6, y: pd.y, z: 0, vx: 2, vy: 0, vz: 0, noPickup: 999 });
    for (let i = 0; i < 6; i++) step(m);
    expect(m.ball.wet).toBeGreaterThan(0);
    expect(Math.abs(m.ball.vx)).toBeLessThan(1.4);
  });

  test('en la tormenta caen rayos que electrocutan jugadores y electrifican la pelota', () => {
    const { seen } = play('gigantito');
    expect(seen.flash).toBeGreaterThan(0);
    expect(seen.electro).toBeGreaterThan(0);
  });

  test('en el remolino aparece el mini tornado y levanta jugadores', () => {
    const { seen } = play('cilindron');
    expect(seen.twister).toBeGreaterThan(0);
    expect(seen.lifted).toBeGreaterThan(0);
  });

  test('el tiro con efecto dobla', () => {
    const shot = (spin: number) => {
      const m = match('neutral');
      m.phase = 'play';
      for (const p of m.players) Object.assign(p, { x: 100, y: 40, state: 'down', timer: 9999 });
      Object.assign(m.ball, { owner: -1, x: 400, y: 190, z: 8, vx: 4, vy: 0, vz: 0, flat: 40, spin, noPickup: 999 });
      for (let i = 0; i < 30; i++) step(m);
      return m.ball.y;
    };
    expect(shot(0.05) - shot(0)).toBeGreaterThan(10);
    expect(shot(-0.05) - shot(0)).toBeLessThan(-10);
  });

  test('las canchas con clima juegan un partido entero sin trabarse', () => {
    for (const s of ['libertador', 'bosquecito', 'colosito', 'butiquita', 'pecera', 'tablon', 'monumentazo']) {
      const { m } = play(s, 5);
      expect(m.phase, s).toBe('end');
    }
  });
});
