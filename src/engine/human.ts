import type { Buttons, Match, Player } from './types';
import { DOUBLE_TAP_FRAMES } from './constants';
import { jump, pass, passTarget, playSpecial, shoot, shoulder, slide } from './actions';
import { airMove, diveHeader, dribble, dropKick, jumpFromTop, stepOff } from './moves';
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
  // Efecto: después de patear, arriba o abajo hace doblar el tiro mientras vuela recto.
  const ball = m.ball;
  if (ball.owner < 0 && ball.flat > 0 && !ball.special && ball.lastKicker === p.id && my !== 0)
    ball.spin = Math.max(-0.06, Math.min(0.06, ball.spin + my * 0.006));
  // Al caer, con la cruz apretada, rueda.
  if (p.state === 'fall' && (mx !== 0 || my !== 0)) p.wantRoll = mx !== 0 ? mx : p.vx >= 0 ? 1 : -1;

  let order: Order | null = null;
  const owner = ownerOf(m);
  // Gambeta: corriendo con la pelota, arriba y abajo seguidos (o al revés).
  const vertEdge = (btn.up && !prev.up) || (btn.down && !prev.down);
  let jink = false;
  if (vertEdge) {
    const v = btn.up && !prev.up ? -1 : 1;
    if (owner?.id === p.id && s.running && s.lastVert === -v && m.frame - s.lastVertFrame <= 16) jink = dribble(m, p, v);
    s.lastVert = v;
    s.lastVertFrame = m.frame;
  }
  if (jink) return { order: null };

  if (p.state === 'onball' || p.state === 'onmate') {
    // Arriba de la pelota o de un compañero.
    if (ab) jumpFromTop(m, p);
    else if (a && owner?.id === p.id) {
      pass(m, p);
      stepOff(m, p);
    } else if (b && owner?.id === p.id) {
      shoot(m, p);
      stepOff(m, p);
    } else if (b && p.state === 'onmate') airMove(m, p, { back: mx === -p.fx, fwd: true });
    else if (p.state === 'onball' && (mx !== 0 || my !== 0)) stepOff(m, p);
    return { order: null };
  }
  if (ab) {
    jump(m, p);
  } else if (p.state === 'jump') {
    if (b) airMove(m, p, { back: mx !== 0 && mx === -p.fx, fwd: (mx !== 0 && mx === p.fx) || my !== 0 });
    else if (a && owner?.id === p.id) pass(m, p);
    else if (a && owner && owner.team !== p.team) dropKick(m, p);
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
    else if (b) diveHeader(m, p); // palomita a la pelota en el aire
  }
  if (a && owner && owner.team === p.team && owner.id !== p.id) {
    // Pedido de pase: el compañero se la da al capitán.
    order = { kind: 'pass', frames: 30 };
  }
  void passTarget;
  return { order };
}
