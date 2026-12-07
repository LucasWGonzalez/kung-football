import { describe, expect, test } from 'vitest';
import { newMatch, step } from '../../src/engine/match';
import { STADIUMS } from '../../src/engine/specials';
import { TERRAINS, terrainAt } from '../../src/engine/terrain';
import { TEAMS } from '../../src/engine/teams';
import { FIELD } from '../../src/engine/constants';

/** Distancia que rueda una pelota pateada a ras en una cancha. */
function rollDistance(stadium: string): number {
  const m = newMatch({ home: TEAMS.kung, away: TEAMS.tigres, humanTeam: null, seed: 1, stadium });
  m.phase = 'play';
  for (const p of m.players) Object.assign(p, { x: 100, y: 40, state: 'down', timer: 9999 });
  Object.assign(m.ball, { owner: -1, x: 300, y: 240, z: 0, vx: 2, vy: 0, vz: 0, noPickup: 999 });
  const x0 = m.ball.x;
  for (let i = 0; i < 300; i++) step(m);
  return m.ball.x - x0;
}

describe('tipos de terreno', () => {
  test('las 18 canchas tienen dueño, terreno válido y colores de hinchada', () => {
    const own = Object.values(STADIUMS).filter((s) => s.owner);
    expect(own).toHaveLength(18);
    expect(new Set(own.map((s) => s.owner)).size).toBe(18);
    for (const s of Object.values(STADIUMS)) {
      expect(TERRAINS[s.terrain], s.id).toBeDefined();
      expect(s.crowd).toHaveLength(2);
    }
  });

  test('la pelota rueda menos en arena y barro, más en pasto mojado', () => {
    const tierra = rollDistance('neutral');
    expect(rollDistance('unoymedio')).toBeLessThan(tierra * 0.8); // barro
    expect(rollDistance('fortalezita')).toBeGreaterThan(tierra); // pasto mojado
  });

  test('canchas mixtas: arena en las áreas de Ferro y peladas de tierra en Banfield', () => {
    const tablon = STADIUMS.tablon;
    expect(terrainAt(tablon.terrain, tablon.zones ?? null, FIELD.goalL + 20, FIELD.cy)).toBe('arena');
    expect(terrainAt(tablon.terrain, tablon.zones ?? null, FIELD.cx, FIELD.cy)).toBe('pasto');
    const sur = STADIUMS.surflorido;
    let tierra = 0;
    for (let x = 150; x < 870; x += 6) for (let y = 50; y < 330; y += 6) if (terrainAt(sur.terrain, sur.zones ?? null, x, y) === 'tierra') tierra++;
    const total = Math.ceil(720 / 6) * Math.ceil(280 / 6);
    expect(tierra / total).toBeGreaterThan(0.03);
    expect(tierra / total).toBeLessThan(0.25);
  });
});
