import type { Buttons, Match, Player } from './types';
import { DOUBLE_TAP_FRAMES } from './constants';
import { airKick, jump, pass, passTarget, playSpecial, shoot, shoulder, slide } from './actions';
import { PLAY_SPECIALS } from './specials';
import { ownerOf } from './ball';
import { steer } from './player';
import type { Order } from './ai';
import { dist } from './util';

const COMBO_WINDOW = 3; // cuadros para juntar A y B en un salto

export interface HumanResult {
  order: Order | null;
}

function dirKey(b: Buttons): string {
  return `${b.left ? 'L' : ''}${b.right ? 'R' : ''}${b.up ? 'U' : ''}${b.down ? 'D' : ''}`;
}

/**
 * Lee los botones mantenidos, detecta doble toque (correr), A+B (saltar) y aplica
 * las acciones del capitán según la situación, como en Goal 3.
 */
export function humanControl(m: Match, p: Player, btn: Buttons): HumanResult {
  const s = m.input;
  const prev = s.prev;
  const key = dirKey(btn);
  const pressedDir = key !== '' && key !== dirKey(prev) && (btn.left && !prev.left || btn.right && !prev.right || btn.up && !prev.up || btn.down && !prev.down);
  if (pressedDir) {
    if (key === s.lastTapDir && m.frame - s.lastTapFrame <= DOUBLE_TAP_FRAMES) s.running = true;
    s.lastTapDir = key;
    s.lastTapFrame = m.frame;
  }
  if (key === '') s.running = false;

  const aEdge = btn.a && !prev.a;
  const bEdge = btn.b && !prev.b;
  // A y B juntos (o con poca diferencia) = salto.
  // aHeld / bHeld guardan cuántos cuadros faltan para disparar A o B solos.
  let a = false;
  let b = false;
  let ab = false;
  if ((aEdge && (bEdge || s.bHeld > 0)) || (bEdge && s.aHeld > 0)) {
    ab = true;
    s.aHeld = 0;
    s.bHeld = 0;
  } else {
    if (aEdge) s.aHeld = COMBO_WINDOW;
    if (bEdge) s.bHeld = COMBO_WINDOW;
    if (s.aHeld > 0 && --s.aHeld === 0) a = true;
    if (s.bHeld > 0 && --s.bHeld === 0) b = true;
  }
  s.prev = { ...btn };

  const mx = (btn.right ? 1 : 0) - (btn.left ? 1 : 0);
  const my = (btn.down ? 1 : 0) - (btn.up ? 1 : 0);
  steer(p, mx, my, s.running);

  let order: Order | null = null;
  const owner = ownerOf(m);
  if (ab) {
    jump(m, p);
  } else if (p.state === 'jump') {
    if (b) airKick(m, p);
    else if (a && owner?.id === p.id) pass(m, p);
  } else if (owner?.id === p.id) {
    // Con la barra llena y corriendo, el botón del especial lo dispara.
    const sp = PLAY_SPECIALS[p.play];
    const special = sp && m.charge[p.team] >= 100 && s.running && ((sp.button === 'a' && a) || (sp.button === 'b' && b));
    if (special && playSpecial(m, p)) {
      // listo
    } else if (a) pass(m, p);
    else if (b) shoot(m, p, my, mx === 0 && my !== 0);
  } else if (owner && owner.team === p.team) {
    if (a) order = { kind: 'pass', frames: 30 };
    else if (b) order = { kind: 'shoot', frames: 30 };
  } else if (owner) {
    const close = dist(owner.x, owner.y, p.x, p.y) < 40;
    if (a) {
      if (close) slide(m, p);
      else order = { kind: 'slide', frames: 60 };
    } else if (b) {
      if (close) shoulder(m, p);
      else order = { kind: 'tackle', frames: 60 };
    }
  } else {
    // Pelota suelta.
    if (a) slide(m, p);
    else if (b) {
      const ball = m.ball;
      if (dist(ball.x, ball.y, p.x, p.y) < 24 && ball.z > 4 && ball.z < 28) {
        // Palomita: tirarse de cabeza.
        p.state = 'slide';
        p.timer = 20;
        p.vx = p.fx * 1.6;
        p.vz = 1.2;
      }
    }
  }
  if (a && owner && owner.team === p.team && owner.id !== p.id) {
    // Pedido de pase: el compañero se la da al capitán.
    order = { kind: 'pass', frames: 30 };
  }
  void passTarget;
  return { order };
}
