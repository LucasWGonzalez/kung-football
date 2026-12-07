import type { Match, Player } from './types';
import { FIELD } from './constants';
import { ownGoalX, pass, passTarget } from './actions';
import { ownerOf } from './ball';
import { steer } from './player';
import { clamp, dist, sign } from './util';

/** IA del arquero: se ubica sobre su arco, sale a buscar pelotas sueltas en el área y vuela ante los tiros. */
export function keeperThink(m: Match, gk: Player): void {
  const b = m.ball;
  const goalX = ownGoalX(m, gk);
  const out = goalX === FIELD.goalL ? 1 : -1; // hacia la cancha

  if (gk.state === 'hold') {
    gk.timer--;
    if (gk.timer <= 0) {
      gk.state = 'stand';
      gk.dirX = out;
      gk.dirY = 0;
      gk.fx = out;
      const t = passTarget(m, gk);
      pass(m, gk, t);
      m.ball.vz = 3.6;
      m.ball.vx *= 1.5;
      m.ball.vy *= 1.5;
      gk.state = 'throw'; // saque con la mano
      gk.timer = 12;
    }
    return;
  }
  if (gk.state !== 'stand' && gk.state !== 'run') return;

  // Tiro que viene al arco: volar si no llega caminando.
  const toward = sign(goalX - b.x) === sign(b.vx) && Math.abs(b.vx) > 1.2 && b.owner < 0;
  if (toward) {
    const t = (goalX - b.x) / b.vx;
    if (t > 0 && t < 40) {
      const yAt = b.y + b.vy * t;
      if (yAt > FIELD.goalTop - 12 && yAt < FIELD.goalBottom + 12) {
        const dy = yAt - gk.y;
        if (b.z > 22 && Math.abs(dy) <= 14 && t < 18) {
          // Pelota alta a su altura: salta a atajarla.
          gk.state = 'gkjump';
          gk.vz = 2.4;
          gk.vx = 0;
          gk.vy = clamp(dy / Math.max(t, 6), -1, 1);
          gk.fx = out as 1 | -1;
          return;
        }
        if (Math.abs(dy) > 9 && t < 16) {
          gk.state = 'dive';
          gk.timer = 26;
          gk.vy = clamp(dy / Math.max(t, 6), -2.2, 2.2);
          gk.vx = out * 0.3;
          gk.vz = b.z > 14 ? 1.6 : 0.6;
          gk.fx = out as 1 | -1;
          return;
        }
        steer(gk, 0, sign(dy), true);
        return;
      }
    }
  }

  // Pelota suelta cerca del área y sin rivales encima: salir a buscarla.
  const inBox = Math.abs(b.x - goalX) < FIELD.boxDepth && b.y > FIELD.boxTop && b.y < FIELD.boxBottom;
  const owner = ownerOf(m);
  let target = { x: goalX + out * 14, y: clamp(b.y, FIELD.goalTop + 6, FIELD.goalBottom - 6) };
  if (inBox && !owner && b.z < 30) {
    let nearestOpp = 999;
    for (const o of m.players) if (o.team !== gk.team) nearestOpp = Math.min(nearestOpp, dist(o.x, o.y, b.x, b.y));
    if (dist(gk.x, gk.y, b.x, b.y) < nearestOpp + 10) target = { x: b.x, y: b.y };
  } else if (owner && owner.team !== gk.team && Math.abs(owner.x - goalX) < 140) {
    // Achicar: adelantarse un poco hacia el que viene.
    target = { x: goalX + out * 26, y: clamp(owner.y, FIELD.goalTop, FIELD.goalBottom) };
  }
  const dx = target.x - gk.x;
  const dy = target.y - gk.y;
  steer(gk, Math.abs(dx) > 2 ? sign(dx) : 0, Math.abs(dy) > 2 ? sign(dy) : 0, Math.abs(dx) + Math.abs(dy) > 30);
  if (gk.state === 'stand') gk.fx = out as 1 | -1;
}
