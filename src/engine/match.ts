import type { Buttons, Match, Player, Team, TeamInfo } from './types';
import { NO_BUTTONS } from './types';
import {
  AI_KICKOFF_DELAY,
  FIELD,
  FRAMES_PER_CLOCK_SECOND,
  GOAL_PAUSE,
  HALF_SECONDS,
  HALFTIME_PAUSE,
  HEAD_REACH,
  PICKUP_RANGE,
  RESTART_PAUSE,
} from './constants';
import { KICKOFF_LEFT, KICKOFF_RIGHT, KUNG_FC, RIVALES, type TeamDef } from './teams';
import { attachToOwner, newBall, ownerOf, stepBall } from './ball';
import { stepBody } from './player';
import { isDown, isFree, knockDown, pass, passTarget, stealBall } from './actions';
import { keeperThink } from './keeper';
import { nearest, think } from './ai';
import { humanControl } from './human';
import { dist, rand } from './util';

export interface MatchOptions {
  home?: TeamDef;
  away?: TeamDef;
  humanTeam?: Team | null; // null = IA contra IA
  seed?: number;
}

function makePlayers(defs: [TeamDef, TeamDef]): Player[] {
  const players: Player[] = [];
  defs.forEach((def, team) => {
    def.roster.forEach((r) => {
      players.push({
        id: players.length,
        team: team as Team,
        role: r.role,
        captain: !!r.captain,
        name: r.name,
        number: r.number,
        look: { ...r.look },
        stats: { ...r.stats },
        special: r.special,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        fx: team === 0 ? 1 : -1,
        dirX: team === 0 ? 1 : -1,
        dirY: 0,
        state: 'stand',
        timer: 0,
        running: false,
        cooldown: 0,
        homeX: 0,
        homeY: 0,
        aiTimer: 0,
        withBallJump: false,
      });
    });
  });
  return players;
}

export function newMatch(opts: MatchOptions = {}): Match {
  const defs: [TeamDef, TeamDef] = [opts.home ?? KUNG_FC, opts.away ?? RIVALES];
  const human = opts.humanTeam === undefined ? 0 : opts.humanTeam;
  const teams = defs.map((d, i) => ({ ...d.info, attackDir: i === 0 ? 1 : -1, human: human === i })) as [TeamInfo, TeamInfo];
  const m: Match = {
    teams,
    players: makePlayers(defs),
    ball: newBall(),
    score: [0, 0],
    half: 1,
    clockFrames: 0,
    phase: 'kickoff',
    phaseTimer: 0,
    kickoffTeam: 0,
    restart: null,
    lastGoal: null,
    frame: 0,
    seed: opts.seed ?? 12345,
    events: [],
    order: null,
    input: { prev: { ...NO_BUTTONS }, lastTapDir: '', lastTapFrame: -99, running: false, aHeld: 0, bHeld: 0 },
  };
  setupKickoff(m, 0);
  return m;
}

export const teamPlayers = (m: Match, t: Team) => m.players.filter((p) => p.team === t);
export const captainOf = (m: Match, t: Team) => m.players.find((p) => p.team === t && p.captain)!;

/** Ubica a todos en la formación de saque medida en Goal 3. */
export function setupKickoff(m: Match, team: Team): void {
  for (const t of [0, 1] as Team[]) {
    const left = m.teams[t].attackDir > 0;
    const spots = left ? KICKOFF_LEFT : KICKOFF_RIGHT;
    teamPlayers(m, t).forEach((p, i) => {
      let [x, y] = spots[i];
      // El equipo que no saca espera fuera del círculo central.
      if (t !== team && i === 0) x = left ? 440 : 600;
      Object.assign(p, { x, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'stand', timer: 0, running: false, cooldown: 0, withBallJump: false });
      p.fx = left ? 1 : -1;
      p.dirX = p.fx;
      p.dirY = 0;
    });
  }
  m.ball = newBall();
  const kicker = captainOf(m, team);
  kicker.x = m.teams[team].attackDir > 0 ? 500 : 524;
  kicker.y = FIELD.cy;
  m.ball.owner = kicker.id;
  m.ball.lastTouch = team;
  attachToOwner(m);
  m.kickoffTeam = team;
  m.phase = 'kickoff';
  m.phaseTimer = 0;
  m.restart = null;
}


/** Un cuadro de partido (1/60 s). `btn` son los botones del jugador humano. */
export function step(m: Match, btn: Buttons = NO_BUTTONS): void {
  m.frame++;
  m.events = [];
  m.phaseTimer++;
  const humanTeam: Team | null = m.teams[0].human ? 0 : m.teams[1].human ? 1 : null;

  if (m.phase === 'end') return;

  if (m.phase === 'halftime') {
    if (m.phaseTimer >= HALFTIME_PAUSE) {
      m.half = 2;
      m.clockFrames = 0;
      setupKickoff(m, 1);
    }
    return;
  }

  if (m.phase === 'goal') {
    // La pelota termina de entrar en la red; los goleadores festejan.
    stepBall(m);
    for (const p of m.players) stepBody(p);
    if (m.phaseTimer >= GOAL_PAUSE) {
      if (m.clockFrames >= HALF_SECONDS * FRAMES_PER_CLOCK_SECOND) endHalf(m);
      else setupKickoff(m, m.lastGoal === 0 ? 1 : 0);
    }
    return;
  }

  if (m.phase === 'kickoff') {
    const kicker = ownerOf(m)!;
    attachToOwner(m);
    const humanKick = humanTeam === m.kickoffTeam;
    let go = false;
    if (humanKick) {
      // Espera A o B del jugador (medido: el saque no arranca solo).
      const aEdge = btn.a && !m.input.prev.a;
      const bEdge = btn.b && !m.input.prev.b;
      m.input.prev = { ...btn };
      go = aEdge || bEdge;
    } else go = m.phaseTimer >= AI_KICKOFF_DELAY;
    if (go) {
      const side = teamPlayers(m, m.kickoffTeam)[1];
      kicker.dirX = (side.x - kicker.x) / (dist(side.x, side.y, kicker.x, kicker.y) || 1);
      kicker.dirY = (side.y - kicker.y) / (dist(side.x, side.y, kicker.x, kicker.y) || 1);
      pass(m, kicker, side);
      m.phase = 'play';
      m.events.push({ type: 'whistle' });
    }
    return;
  }

  if (m.phase === 'restart') {
    const r = m.restart!;
    const taker = ownerOf(m);
    attachToOwner(m);
    if (taker) {
      const humanTaker = humanTeam === taker.team && taker.captain;
      const aEdge = btn.a && !m.input.prev.a;
      const bEdge = btn.b && !m.input.prev.b;
      if (humanTaker) m.input.prev = { ...btn };
      const go = humanTaker ? (aEdge || bEdge || m.phaseTimer > 300) && m.phaseTimer > 10 : m.phaseTimer >= RESTART_PAUSE;
      // Mientras tanto los demás se acomodan.
      for (const p of m.players) {
        if (p.id === taker.id) continue;
        if (p.role === 'GK') keeperThink(m, p);
        else if (!(humanTeam === p.team && p.captain)) think(m, p, null);
        stepBody(p);
      }
      if (go) {
        if (taker.role === 'GK') {
          taker.state = 'hold';
          taker.timer = 1;
          keeperThink(m, taker);
        } else {
          taker.dirX = r.kind === 'throw' ? m.teams[taker.team].attackDir * 0.6 : (FIELD.cx - taker.x) / 400;
          taker.dirY = (FIELD.cy - taker.y) / 200;
          if (bEdge && humanTaker) taker.dirX = m.teams[taker.team].attackDir;
          pass(m, taker, passTarget(m, taker));
          if (r.kind === 'throw') m.ball.vz = 2.4;
          if (r.kind === 'corner') {
            m.ball.vz = 4.6;
            m.ball.vx *= 1.25;
            m.ball.vy *= 1.25;
          }
        }
        m.phase = 'play';
        m.restart = null;
      }
    }
    m.clockFrames++;
    return;
  }

  // Juego en movimiento.
  m.clockFrames++;
  if (m.order) {
    m.order.frames--;
    if (m.order.frames <= 0) m.order = null;
  }
  for (const p of m.players) {
    if (p.role === 'GK') keeperThink(m, p);
    else if (humanTeam === p.team && p.captain) {
      const r = humanControl(m, p, btn);
      if (r.order) m.order = r.order;
    } else {
      const ord = humanTeam === p.team ? m.order : null;
      const left = think(m, p, ord);
      if (ord && left === null) m.order = null;
    }
  }
  for (const p of m.players) stepBody(p);
  if (m.ball.owner >= 0) attachToOwner(m);
  const res = stepBall(m);
  if (res.bounced) m.events.push({ type: 'bounce' });
  contacts(m);

  if (res.goal !== null) {
    m.score[res.goal]++;
    m.lastGoal = res.goal;
    m.phase = 'goal';
    m.phaseTimer = 0;
    m.ball.owner = -1;
    m.events.push({ type: 'goal', team: res.goal });
    for (const p of m.players) {
      if (p.team === res.goal && isFree(p) && p.role !== 'GK') {
        p.state = 'celebrate';
        p.timer = GOAL_PAUSE;
        p.vx = p.vy = 0;
      }
    }
    return;
  }
  if (res.out) startRestart(m, res.out);
  else if (m.clockFrames >= HALF_SECONDS * FRAMES_PER_CLOCK_SECOND && m.ball.flat === 0) endHalf(m);
}

function endHalf(m: Match): void {
  m.events.push({ type: 'whistle' });
  if (m.half === 1) {
    m.phase = 'halftime';
    m.phaseTimer = 0;
  } else {
    m.phase = 'end';
    m.phaseTimer = 0;
  }
}

/** Saque lateral, de arco o córner. */
function startRestart(m: Match, out: 'side' | 'endL' | 'endR'): void {
  const b = m.ball;
  const other: Team = b.lastTouch === 0 ? 1 : 0;
  let team: Team = other;
  let x = Math.max(FIELD.goalL + 8, Math.min(FIELD.goalR - 8, b.x));
  let y = b.y < FIELD.cy ? FIELD.top : FIELD.bottom;
  let kind: 'throw' | 'goalkick' | 'corner' = 'throw';
  if (out !== 'side') {
    const goalX = out === 'endL' ? FIELD.goalL : FIELD.goalR;
    const defender: Team = m.teams[0].attackDir > 0 ? (out === 'endL' ? 0 : 1) : out === 'endL' ? 1 : 0;
    if (b.lastTouch !== defender) {
      kind = 'goalkick';
      team = defender;
      x = goalX + (out === 'endL' ? 20 : -20);
      y = FIELD.cy;
    } else {
      kind = 'corner';
      team = defender === 0 ? 1 : 0;
      x = goalX + (out === 'endL' ? 2 : -2);
      y = b.y < FIELD.cy ? FIELD.top + 2 : FIELD.bottom - 2;
    }
  }
  const taker = kind === 'goalkick' ? m.players.find((p) => p.team === team && p.role === 'GK')! : nearest(m, team, x, y) ?? captainOf(m, team);
  Object.assign(taker, { x, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'stand', timer: 0, withBallJump: false });
  taker.fx = x < FIELD.cx ? 1 : -1;
  m.ball = { ...newBall(), x, y, owner: taker.id, lastTouch: team };
  attachToOwner(m);
  m.restart = { team, x, y, kind };
  m.phase = 'restart';
  m.phaseTimer = 0;
  m.events.push({ type: 'whistle' });
}

/** Contactos de la pelota con los jugadores y choques de barridas y embestidas. */
function contacts(m: Match): void {
  const b = m.ball;
  const owner = ownerOf(m);
  // Barridas y embestidas.
  for (const p of m.players) {
    if (p.state !== 'slide' && p.state !== 'tackle') continue;
    for (const o of m.players) {
      if (o.team === p.team || isDown(o) || o.role === 'GK') continue;
      if (dist(p.x, p.y, o.x, o.y) > 11 || o.z > 10) continue;
      if (p.state === 'slide') {
        if (owner?.id === o.id) stealBall(m, p);
        else if (rand(m) < 0.3) knockDown(m, o, p.x);
      } else {
        knockDown(m, o, p.x);
      }
    }
    // La barrida también toca la pelota suelta.
    if (b.owner < 0 && p.state === 'slide' && b.z < 6 && dist(p.x, p.y, b.x, b.y) < 10) {
      b.vx = p.vx * 1.6;
      b.vy = p.vy * 1.6;
      b.lastTouch = p.team;
      b.lastKicker = p.id;
      b.noPickup = 10;
    }
  }
  if (b.owner >= 0) return;

  // Pelota suelta: recoger, atajar, cabecear o ser derribado por un supertiro.
  let best: Player | null = null;
  let bestD = Infinity;
  for (const p of m.players) {
    if (isDown(p) || p.state === 'celebrate' || p.state === 'kick') continue;
    if (b.noPickup > 0 && p.id === b.lastKicker) continue;
    const reach = p.role === 'GK' ? (p.state === 'dive' ? 16 : 12) : PICKUP_RANGE;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d > reach) continue;
    const top = p.z + (p.role === 'GK' ? (p.state === 'dive' ? 34 : 30) : 24);
    if (b.z > top || b.z + 4 < p.z) continue;

    if (b.special) {
      // Supertiro: derriba a quien toca; el arquero puede atajarlo.
      if (p.role === 'GK' && rand(m) < 0.25 + p.stats.defense * 0.25) {
        catchBall(m, p);
        return;
      }
      if (p.team !== b.lastTouch || p.role === 'GK') {
        knockDown(m, p, b.x - b.vx * 4);
        if (p.role === 'GK') {
          p.state = 'fall';
          p.timer = 28;
          b.vx *= 0.7;
        }
        continue;
      }
      continue;
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (p.role === 'GK' && (b.z > 2 || speed > 1.4)) {
      if (rand(m) < 0.82 + p.stats.defense * 0.12 - Math.max(0, speed - 2.4) * 0.3) catchBall(m, p);
      else {
        // Rechazo.
        b.vx = -b.vx * 0.5;
        b.vy = (rand(m) - 0.5) * 2.5;
        b.vz = 2;
        b.flat = 0;
        b.lastTouch = p.team;
        b.lastKicker = p.id;
        b.noPickup = 15;
        m.events.push({ type: 'bounce' });
      }
      return;
    }
    if (b.z > 14 && p.z === 0) {
      // Pecho: la baja.
      b.vx *= 0.2;
      b.vy *= 0.2;
      b.vz = 0;
      b.flat = 0;
      continue;
    }
    if (b.z > 14 && p.state === 'jump' && d < HEAD_REACH) continue; // se resuelve con B en el aire
    if (speed > 2.3 && b.flat > 0 && p.team !== b.lastTouch) {
      // Tiro bloqueado con el cuerpo.
      b.vx = -b.vx * 0.35;
      b.vy = (rand(m) - 0.5) * 1.5;
      b.vz = 1.5;
      b.flat = 0;
      b.lastTouch = p.team;
      b.lastKicker = p.id;
      b.noPickup = 10;
      return;
    }
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    b.owner = best.id;
    b.lastTouch = best.team;
    b.flat = 0;
    b.special = '';
    best.state = best.state === 'jump' ? 'jump' : 'stand';
    best.withBallJump = best.state === 'jump';
    attachToOwner(m);
  }
}

function catchBall(m: Match, gk: Player): void {
  const b = m.ball;
  b.owner = gk.id;
  b.flat = 0;
  b.special = '';
  b.lastTouch = gk.team;
  gk.state = 'hold';
  gk.timer = 45;
  gk.vx = gk.vy = gk.vz = 0;
  gk.z = 0;
  attachToOwner(m);
  m.events.push({ type: 'catch' });
}

/** Segundos que quedan en el reloj del tiempo actual (para el marcador). */
export function clockSeconds(m: Match): number {
  return Math.max(0, HALF_SECONDS - Math.floor(m.clockFrames / FRAMES_PER_CLOCK_SECOND));
}
