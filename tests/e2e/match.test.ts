import { expect, test } from 'vitest';
import { newMatch, tick } from '../../src/engine/match';
import { stepPlayers } from '../../src/engine/step';
import type { InputFrame } from '../../src/engine/types';

const NONE: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };

function playShortMatch(): { goals: number; finite: boolean } {
  const m = newMatch();
  for (let t = 0; t < 2 * 60 * 60; t++) {
    stepPlayers(m, NONE);
    tick(m, NONE);
  }
  const finite = [...m.teams[0], ...m.teams[1]].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && Number.isFinite(m.ball.x) && Number.isFinite(m.ball.y);
  return { goals: m.score[0] + m.score[1], finite };
}

test('dos partidos IA contra IA terminan sin errores, sin NaN y con al menos un gol', () => {
  const results = [playShortMatch(), playShortMatch()];
  for (const r of results) expect(r.finite).toBe(true);
  expect(results.reduce((n, r) => n + r.goals, 0)).toBeGreaterThanOrEqual(1);
});
