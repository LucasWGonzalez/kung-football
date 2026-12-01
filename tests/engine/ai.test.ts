import { expect, test } from 'vitest';
import { newMatch, step } from '../../src/engine/match';

function sim(seed: number) {
  const m = newMatch({ humanTeam: null, seed });
  let knock = 0, stuck = 0, maxStuck = 0, last = { x: 0, y: 0 }, playFrames = 0;
  let guard = 0;
  while (m.phase !== 'end' && guard++ < 40000) {
    step(m);
    for (const e of m.events) if (e.type === 'knockdown') knock++;
    if (m.phase === 'play') {
      playFrames++;
      const moved = Math.hypot(m.ball.x - last.x, m.ball.y - last.y) > 0.05;
      stuck = moved ? 0 : stuck + 1;
      maxStuck = Math.max(maxStuck, stuck);
    }
    last = { x: m.ball.x, y: m.ball.y };
    for (const p of [...m.players, m.ball]) if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new Error('NaN');
  }
  return { m, knock, maxStuck, minutes: playFrames / 3600 };
}

test('tres partidos IA contra IA terminan, con goles, sin trabas ni NaN y sin exceso de derribos', () => {
  const runs = [1, 2, 3].map(sim);
  for (const r of runs) {
    expect(r.m.phase).toBe('end');
    expect(r.maxStuck).toBeLessThan(300);
    expect(r.knock / r.minutes).toBeLessThan(10);
  }
  expect(runs.reduce((n, r) => n + r.m.score[0] + r.m.score[1], 0)).toBeGreaterThanOrEqual(2);
});
