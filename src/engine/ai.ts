import type { Match, Order, Player } from './types';
export type { Order } from './types';
import { FIELD } from './constants';
import { atJumpPeak, attackDir, goalXFor, isDown, jump, pass, passTarget, playSpecial, shoot, shoulder, slide } from './actions';
import { landingPoint, ownerOf } from './ball';
import { steer } from './player';
import { HOME_SPOTS } from './teams';
import { airMove, ballNear, diveHeader, dribble, dropKick, jumpFromTop, stepOff } from './moves';
import { chance, clamp, dist, rand, sign } from './util';


/** Jugador de campo de un equipo más cercano a un punto (sin contar caídos ni arqueros). */
export function nearest(m: Match, team: 0 | 1, x: number, y: number, skipCaptain = false): Player | null {
  let best: Player | null = null;
  let bd = Infinity;
  for (const p of m.players) {
    if (p.team !== team || p.role === 'GK' || isDown(p)) continue;
    if (skipCaptain && p.captain) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

function home(m: Match, p: Player): { x: number; y: number } {
  const [bx, by] = HOME_SPOTS[p.pos];
  const dir = attackDir(m, p);
  const baseX = dir > 0 ? bx : FIELD.width - bx;
  const b = m.ball;
  const owner = ownerOf(m);
  const attacking = owner ? owner.team === p.team : b.lastTouch === p.team;
  const push = attacking ? 70 * dir : -30 * dir;
  return {
    x: clamp(baseX + (b.x - FIELD.cx) * 0.55 + push, FIELD.goalL + 30, FIELD.goalR - 30),
    y: clamp(by + (b.y - FIELD.cy) * 0.45, FIELD.top + 8, FIELD.bottom - 8),
  };
}

function goTo(p: Player, x: number, y: number, run: boolean, dead = 3): void {
  const dx = x - p.x;
  const dy = y - p.y;
  steer(p, Math.abs(dx) > dead ? sign(dx) : 0, Math.abs(dy) > dead ? sign(dy) : 0, run);
}

/** Decide y aplica la intención de un jugador de campo manejado por la IA. */
export function think(m: Match, p: Player, order: Order | null): Order | null {
  const b = m.ball;
  const owner = ownerOf(m);
  const dir = attackDir(m, p);
  const aggr = m.teams[p.team].aggression;

  // Cayendo: a veces rueda.
  if (p.state === 'fall' && p.wantRoll === 0 && p.timer === 20 && chance(m, 0.35)) p.wantRoll = chance(m, 0.5) ? 1 : -1;
  // Arriba de la pelota o de un compañero: salta para el supertiro o la saca.
  if (p.state === 'onball' || p.state === 'onmate') {
    if (--p.aiTimer <= 0) {
      p.aiTimer = 10;
      const gd = Math.abs(goalXFor(m, p) - p.x);
      if (gd < 260 || chance(m, 0.5)) jumpFromTop(m, p);
      else {
        if (owner?.id === p.id) pass(m, p, passTarget(m, p));
        stepOff(m, p);
      }
    }
    return order;
  }
  // En el aire: patear si la pelota está cerca (supertiro en el punto más alto).
  if (p.state === 'jump') {
    if (owner && owner.team !== p.team && dist(owner.x, owner.y, p.x, p.y) < 26) {
      dropKick(m, p);
      return order;
    }
    const near = ballNear(m, p, 16);
    if ((p.withBallJump && atJumpPeak(p)) || (!p.withBallJump && near && Math.abs(p.vz) < 0.8)) {
      // De espaldas al arco: chilena; si no, cabezazo o volea.
      airMove(m, p, { back: p.fx !== dir && !p.withBallJump, fwd: true, spin: p.dashJump && chance(m, 0.25) });
    }
    return order;
  }
  if (p.state !== 'stand' && p.state !== 'run') return order;

  // Con pelota
  if (owner?.id === p.id) {
    if (order && (order.kind === 'pass' || order.kind === 'shoot')) {
      // Pedido del capitán (A): el pase va directo a él, como en Goal 3.
      if (order.kind === 'pass') {
        const cap = m.players.find((q) => q.team === p.team && q.captain)!;
        if (cap.id !== p.id && !isDown(cap)) pass(m, p, cap);
        else pass(m, p, passTarget(m, p));
      }
      else shoot(m, p);
      return null;
    }
    const captain = m.players.find((q) => q.team === p.team && q.captain)!;
    if (p.quickReturn > 0) {
      p.quickReturn = 0;
      if (!isDown(captain) && captain.id !== p.id) {
        pass(m, p, captain);
        return order;
      }
    }
    const gx = goalXFor(m, p);
    const gd = Math.abs(gx - p.x);
    let threat = 999;
    for (const o of m.players) {
      if (o.team === p.team || isDown(o)) continue;
      const ahead = (o.x - p.x) * dir;
      if (ahead > -8) threat = Math.min(threat, dist(o.x, o.y, p.x, p.y));
    }
    // Especial de juego de la estrella manejada por la IA.
    if (p.captain && p.play && m.charge[p.team] >= 100 && p.running) {
      const want = p.play === 'cano' ? threat < 28 : gd < 250 && gd > 90;
      if (want && playSpecial(m, p)) return order;
    }
    // Gambeta para esquivar al que viene encima.
    if (threat < 22 && p.running && chance(m, 0.08)) {
      let oy = p.y;
      for (const o of m.players) if (o.team !== p.team && dist(o.x, o.y, p.x, p.y) === threat) oy = o.y;
      if (dribble(m, p, p.y >= oy ? 1 : -1)) return order;
    }
    if (--p.aiTimer <= 0) {
      const quick = m.teams[p.team].teamMove === 'mediavuelta';
      p.aiTimer = quick ? 4 + Math.floor(rand(m) * 4) : 8 + Math.floor(rand(m) * 8);
      // La estrella busca su supertiro: carrera, salto con la pelota y patada en el punto más alto.
      if (p.captain && gd < 230 && gd > 60 && Math.abs(p.y - FIELD.cy) < 120 && chance(m, 0.45)) {
        p.running = true;
        if (jump(m, p)) return order;
      }
      if (gd < 180 && Math.abs(p.y - FIELD.cy) < 110) {
        if (chance(m, 0.25 + p.stats.shoot * 0.2) && p.running && gd > 70 && chance(m, 0.35)) {
          jump(m, p); // carrera con salto para el supertiro
          return order;
        }
        if (chance(m, 0.3 + p.stats.shoot * 0.3)) {
          shoot(m, p, sign(FIELD.cy - p.y) * 0.5);
          return order;
        }
      }
      if (threat < 30 && chance(m, 0.55)) {
        const captain = p.team === 0 ? m.players.find((q) => q.team === 0 && q.captain) : undefined;
        pass(m, p, passTarget(m, p, captain));
        return order;
      }
    }
    // Conducir hacia el arco esquivando al rival más cercano.
    let ty = FIELD.cy + Math.sin((m.frame + p.id * 40) / 50) * 50;
    if (threat < 40) ty = p.y + (p.y < FIELD.cy ? -30 : 30);
    goTo(p, gx, clamp(ty, FIELD.top + 16, FIELD.bottom - 16), threat > 50, 6);
    return order;
  }

  // Sin pelota: ¿soy el que va a buscarla?
  const target = owner ? { x: owner.x, y: owner.y, frames: 0 } : landingPoint(b);
  const human = m.teams[p.team].human;
  const chaser = nearest(m, p.team, target.x, target.y, false);
  const isChaser = chaser?.id === p.id && !(human && p.captain);
  const forcedTackle = order && (order.kind === 'slide' || order.kind === 'tackle') && chaser?.id === p.id;

  if (owner && owner.team !== p.team) {
    if (isChaser || forcedTackle || (chaser?.captain && human && nearest(m, p.team, target.x, target.y, true)?.id === p.id)) {
      const d = dist(p.x, p.y, owner.x, owner.y);
      // Ponerse entre el rival y el propio arco.
      goTo(p, owner.x - dir * 6, owner.y, d > 24);
      if (d < 18 && p.cooldown === 0) {
        if (forcedTackle) {
          if (order!.kind === 'slide') slide(m, p);
          else shoulder(m, p);
          return null;
        }
        if (--p.aiTimer <= 0) {
          p.aiTimer = 10;
          if (chance(m, 0.12 + aggr * 0.25)) {
            p.dirX = sign(owner.x - p.x) || dir;
            p.dirY = (owner.y - p.y) / Math.max(d, 1);
            if (chance(m, 0.6)) slide(m, p);
            else shoulder(m, p);
          }
        }
      }
      return order;
    }
  } else if (!owner && isChaser) {
    // Pelota suelta: ir al punto de caída; cabecear si viene alta.
    const d = dist(p.x, p.y, b.x, b.y);
    // Palomita a una pelota a media altura cerca del arco rival.
    if (b.z > 6 && b.z < 22 && d < 26 && Math.abs(goalXFor(m, p) - p.x) < 170 && chance(m, 0.05) && diveHeader(m, p)) return order;
    if (b.z > 14 && b.z < 40 && d < 20 && b.vz < 0 && chance(m, 0.25)) {
      jump(m, p);
      return order;
    }
    goTo(p, target.x, target.y, true, 1);
    return order;
  }

  const h = home(m, p);
  goTo(p, h.x, h.y, dist(p.x, p.y, h.x, h.y) > 60, 6);
  return order;
}
