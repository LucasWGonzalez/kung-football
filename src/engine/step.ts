import type { Match } from './types';
import { decide } from './ai';
import { movePlayer } from './player';
import { pass, shoot } from './actions';

// Aplica la IA a todos los jugadores un paso. Los jugadores controlados por el usuario
// llegan en Task 12; por ahora todos juegan con IA.
export function stepPlayers(m: Match): void {
  for (const team of m.teams) {
    for (let i = 0; i < team.length; i++) {
      const p = team[i];
      const input = decide(m, p);
      team[i] = movePlayer(p, input.dx, input.dy);
      if (input.shoot) shoot(m, team[i], 0.6);
      else if (input.pass) pass(m, team[i]);
    }
  }
}
