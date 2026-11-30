import type { Match } from '../engine/types';

// Reloj del tiempo actual en m:ss; "FIN" cuando terminó el partido.
export function clockText(m: Match): string {
  if (m.half === 'end') return 'FIN';
  const total = Math.floor(m.clockTicks / 60);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
