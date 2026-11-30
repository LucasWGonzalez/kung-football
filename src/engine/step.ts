import type { InputFrame, Match, Player } from './types';
import { decide } from './ai';
import { movePlayer } from './player';
import { pass, passTo, shoot, slide, jump, header, pickAction, switchPlayer } from './actions';
import { updateGoalkeeper, catchOrDeflect } from './goalkeeper';
import { FIELD } from './field';

export type StepEvent = 'pass' | 'shoot' | 'slide' | 'jump' | 'header';

const NO_INPUT: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };

// Alterna qué equipo actúa primero en cada tick, para no favorecer siempre al 0.
export function contactOrder(m: Match): [0, 1] | [1, 0] {
  return m.clockTicks % 2 === 0 ? [0, 1] : [1, 0];
}

// Compañero más adelantado hacia el arco rival, que no sea el arquero.
function forwardMate(m: Match, from: Player): Player | null {
  let best: Player | null = null;
  for (const p of m.teams[from.team]) {
    if (p.role === 'GK' || p.id === from.id) continue;
    const ahead = from.team === 0 ? p.x > from.x : p.x < from.x;
    if (!ahead) continue;
    if (!best || Math.abs(p.x - (from.team === 0 ? FIELD.width : 0)) < Math.abs(best.x - (from.team === 0 ? FIELD.width : 0))) best = p;
  }
  return best;
}

// Un paso de jugadores. El equipo 0 usa `input` para el jugador controlado;
// el resto usa la IA. `input` lleva flancos: solo true en el frame en que se presionó.
// Devuelve los eventos de sonido de este paso.
export function stepPlayers(m: Match, input: InputFrame = NO_INPUT): StepEvent[] {
  const events: StepEvent[] = [];
  if (m.half === 'end') return events;
  if (input.switchPlayer) switchPlayer(m, 0);
  for (const t of contactOrder(m)) {
    const team = m.teams[t];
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
      const human = t === 0 && i === m.controlled[0];
      const cmd = human ? input : decide(m, p);
      team[i] = movePlayer(p, cmd.dx, cmd.dy);
      if (human) {
        const act = pickAction({ pass: cmd.pass, shoot: cmd.shoot, slide: cmd.slide, jump: cmd.jump, header: false });
        if (act === 'pass') { pass(m, team[i]); events.push('pass'); }
        else if (act === 'shoot') { shoot(m, team[i], 0.6); events.push('shoot'); }
        else if (act === 'slide') { slide(m, team[i]); events.push('slide'); }
        else if (act === 'jump') { jump(m, team[i]); events.push('jump'); }
      } else if (cmd.shoot) {
        shoot(m, team[i], 0.6);
        events.push('shoot');
      } else if (cmd.pass) {
        const mate = forwardMate(m, team[i]);
        if (mate) passTo(m, team[i], mate);
        else pass(m, team[i]);
        events.push('pass');
      }
    }
  }
  return events;
}
