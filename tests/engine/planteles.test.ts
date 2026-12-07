import { describe, expect, it } from 'vitest';
import { TEAMS, TEAM_ORDER } from '../../src/engine/teams';
import { newMatch, step } from '../../src/engine/match';
import { KITS, HAIRS, SKINS } from '../../src/render/palette';

describe('planteles de fútbol 5', () => {
  it('hay 18 equipos de la lámina más los dos de prueba', () => {
    expect(TEAM_ORDER).toHaveLength(20);
    for (const id of TEAM_ORDER) expect(TEAMS[id]).toBeDefined();
  });

  it('cada equipo tiene 5 jugadores, un arquero, una estrella y un puesto de cada uno', () => {
    for (const id of TEAM_ORDER) {
      const r = TEAMS[id].roster;
      expect(r, id).toHaveLength(5);
      expect(r.filter((p) => p.captain), id).toHaveLength(1);
      expect(new Set(r.map((p) => p.pos)).size, id).toBe(5);
      expect(r.find((p) => p.pos === 'ARQ')!.role, id).toBe('GK');
    }
  });

  it('los colores, pelos y pieles existen en la paleta', () => {
    for (const id of TEAM_ORDER) {
      const t = TEAMS[id];
      for (const c of [t.info.shirt, t.info.shorts, t.info.gkShirt, t.info.trim ?? 0]) expect(c, id).toBeLessThan(KITS.length);
      for (const p of t.roster) {
        expect(p.look.hairColor, p.name).toBeLessThan(HAIRS.length);
        expect(p.look.skin, p.name).toBeLessThan(SKINS.length);
      }
    }
  });

  it('los perfiles están balanceados (misma suma)', () => {
    const sums = TEAM_ORDER.slice(0, 18).map((id) => {
      const s = TEAMS[id].roster[2].stats;
      return +(s.power + s.defense + s.speed + s.shoot).toFixed(3);
    });
    expect(new Set(sums).size).toBe(1);
  });

  it('un partido de cada clásico corre sin trabarse', () => {
    const pairs = [['ribera', 'nunez'], ['indep', 'racing'], ['sanlorenzo', 'huracan'], ['estudiantes', 'gimnasia'], ['newells', 'central'], ['talleres', 'belgrano'], ['lanus', 'banfield'], ['velez', 'ferro'], ['platense', 'argentinos']];
    for (const [home, away] of pairs) {
      const m = newMatch({ home: TEAMS[home], away: TEAMS[away], humanTeam: null, seed: 7 });
      for (let i = 0; i < 60 * 60; i++) step(m);
      expect(m.players).toHaveLength(10);
      expect(Number.isFinite(m.ball.x)).toBe(true);
    }
  });
});
