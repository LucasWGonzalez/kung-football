import type { Player } from '../engine/types';

export type PoseName = 'runA' | 'runB' | 'idle' | 'kick' | 'fall';

// La pose sale del estado del jugador; la carrera alterna dos poses cada 10 ticks.
export function poseFor(p: Player, ticks: number): PoseName {
  switch (p.state) {
    case 'idle':
      return 'idle';
    case 'jump':
    case 'header':
    case 'kick':
      return 'kick';
    case 'slide':
    case 'fall':
      return 'fall';
    default:
      return ticks % 20 < 10 ? 'runA' : 'runB';
  }
}
