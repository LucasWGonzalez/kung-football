import type { Player } from './types';
import { FIELD } from './field';

export { movePlayer } from './player';

// Formación 2-2-1 para el equipo de la izquierda; el equipo 1 se espeja.
const SLOTS: { role: Player['role']; x: number; y: number }[] = [
  { role: 'GK', x: 40, y: FIELD.height / 2 },
  { role: 'DEF', x: 150, y: 80 },
  { role: 'DEF', x: 150, y: 150 },
  { role: 'MID', x: 300, y: 80 },
  { role: 'MID', x: 300, y: 150 },
  { role: 'FWD', x: 420, y: FIELD.height / 2 },
];

export function createTeam(team: 0 | 1, formation: '2-2-1'): Player[] {
  if (formation !== '2-2-1') throw new Error(`formación no soportada: ${formation}`);
  return SLOTS.map((slot, i) => {
    const x = team === 0 ? slot.x : FIELD.width - slot.x;
    return {
      id: `${team}-${i}`,
      team,
      role: slot.role,
      x,
      y: slot.y,
      vx: 0,
      vy: 0,
      facing: team === 0 ? 'R' : 'L',
      state: 'idle',
      z: 0,
      busy: 0,
    };
  });
}
