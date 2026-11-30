import type { InputFrame, Match } from './types';
import { decide } from './ai';
import { movePlayer } from './player';
import { pass, shoot, slide, jump, pickAction, switchPlayer } from './actions';
import { updateGoalkeeper, catchOrDeflect } from './goalkeeper';
import { FIELD } from './field';

const NO_INPUT: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };

// Un paso de jugadores. El equipo 0 usa `input` para el jugador controlado;
// el resto de los jugadores usa la IA. `input` debe tener flancos (solo true en el frame
// en que se presionó): lo calcula el bucle en App.
export function stepPlayers(m: Match, input: InputFrame = NO_INPUT): void {
  if (input.switchPlayer) switchPlayer(m, 0);
  for (const team of m.teams) {
    for (let i = 0; i < team.length; i++) {
      const p = team[i];
      if (p.role === 'GK') {
        const goalX = p.team === 0 ? 40 : FIELD.width - 40;
        team[i] = updateGoalkeeper(p, m.ball, goalX);
        if (catchOrDeflect(team[i], m.ball) === 'catch') {
          m.ball.vx = 0;
          m.ball.vy = 0;
        }
        continue;
      }
      const human = team === m.teams[0] && i === m.controlled[0];
      const cmd = human ? input : decide(m, p);
      team[i] = movePlayer(p, cmd.dx, cmd.dy);
      if (human) {
        const act = pickAction({ pass: cmd.pass, shoot: cmd.shoot, slide: cmd.slide, jump: cmd.jump, header: false });
        if (act === 'pass') pass(m, team[i]);
        else if (act === 'shoot') shoot(m, team[i], 0.6);
        else if (act === 'slide') slide(m, team[i]);
        else if (act === 'jump') jump(m, team[i]);
      } else if (cmd.shoot) shoot(m, team[i], 0.6);
      else if (cmd.pass) pass(m, team[i]);
    }
  }
}
