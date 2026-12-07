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
import { KICKOFF_SPOTS, KUNG_FC, RIVALES, type TeamDef } from './teams';
import { attachToOwner, newBall, ownerOf, stepBall } from './ball';
import { newWeather, updateWeather } from './weather';
import { stepBody } from './player';
import { addCharge, isDown, isFree, knockDown, ownGoalX, pass, passTarget, stealBall } from './actions';
import { keepStacked, moveContacts, NO_PICKUP, punch } from './moves';
import { TERRAINS, terrainAt } from './terrain';
import { STADIUMS } from './specials';
import { keeperThink } from './keeper';
import { nearest, think } from './ai';
import { humanControl } from './human';
import { dist, rand } from './util';

export interface MatchOptions {
  home?: TeamDef;
  away?: TeamDef;
  humanTeam?: Team | null; // null = IA contra IA
  seed?: number;
  stadium?: string; // id de STADIUMS (por defecto, neutral)
}

function makePlayers(defs: [TeamDef, TeamDef]): Player[] {
  const players: Player[] = [];
  defs.forEach((def, team) => {
    def.roster.forEach((r) => {
      players.push({
        id: players.length,
        team: team as Team,
        role: r.role,
        pos: r.pos,
        captain: !!r.captain,
        name: r.name,
        number: r.number,
        look: { ...r.look },
        stats: { ...r.stats },
        special: r.special,
        play: r.play ?? '',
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
        quickReturn: 0,
        link: -1,
        dashJump: false,
        wantRoll: 0,
      });
    });
  });
  return players;
}

export function newMatch(opts: MatchOptions = {}): Match {
  const defs: [TeamDef, TeamDef] = [opts.home ?? KUNG_FC, opts.away ?? RIVALES];
  const human = opts.humanTeam === undefined ? 0 : opts.humanTeam;
  const teams = defs.map((d, i) => ({ ...d.info, id: d.id, attackDir: i === 0 ? 1 : -1, human: human === i })) as [TeamInfo, TeamInfo];
  // La cancha: los laterales cambian según el estadio (la Bombonchera es más angosta).
  const st = STADIUMS[opts.stadium ?? 'neutral'] ?? STADIUMS.neutral;
  FIELD.top = st.top;
  FIELD.bottom = st.bottom;
  const homeIdx = st.owner ? defs.findIndex((d) => d.id === st.owner) : -1;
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
    charge: [0, 0],
    env: { stadium: st.id, home: homeIdx >= 0 ? (homeIdx as Team) : null, roll: st.roll ?? TERRAINS[st.terrain].roll, wind: 0, beat: 0, weather: newWeather(st.id, opts.seed ?? 12345) },
    input: { prev: { ...NO_BUTTONS }, lastTapDir: '', lastTapFrame: -99, lastVert: 0, lastVertFrame: -99, running: false, aHeld: 0, bHeld: 0 },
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
    for (const p of teamPlayers(m, t)) {
      let [x, y] = KICKOFF_SPOTS[p.pos];
      if (!left) x = FIELD.width - x; // el equipo de la derecha, en espejo
      // El equipo que no saca espera fuera del círculo central.
      if (t !== team && Math.hypot(x - FIELD.cx, y - FIELD.cy) < 60) x = FIELD.cx + (left ? -72 : 72);
      Object.assign(p, { x, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'stand', timer: 0, running: false, cooldown: 0, withBallJump: false, quickReturn: 0, link: -1, dashJump: false, wantRoll: 0 });
      p.fx = left ? 1 : -1;
      p.dirX = p.fx;
      p.dirY = 0;
    }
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
    for (const p of m.players) stepBody(p, m);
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
      // Pase al compañero más cercano, como el saque de Goal 3.
      const side = teamPlayers(m, m.kickoffTeam)
        .filter((q) => q.id !== kicker.id && q.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, kicker.x, kicker.y) - dist(b.x, b.y, kicker.x, kicker.y))[0];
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
        stepBody(p, m);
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
  updateEnv(m);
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
  applyStadium(m);
  for (const p of m.players) stepBody(p, m);
  for (const p of m.players) keepStacked(m, p);
  if (m.ball.owner >= 0) attachToOwner(m);
  const res = stepBall(m);
  for (const e of m.events) {
    if (e.type === 'pass') addCharge(m, e.team, 10);
    else if (e.type === 'shot' && !e.special) addCharge(m, e.team, 8);
  }
  const holder = ownerOf(m);
  if (holder) addCharge(m, holder.team, 0.03);
  if (res.bounced) m.events.push({ type: 'bounce' });
  moveContacts(m);
  contacts(m);

  if (res.goal !== null) {
    m.score[res.goal]++;
    m.lastGoal = res.goal;
    m.phase = 'goal';
    m.phaseTimer = 0;
    m.ball.owner = -1;
    m.events.push({ type: 'goal', team: res.goal });
    for (const p of m.players) {
      if (p.role === 'GK' || !isFree(p)) continue;
      // Los que hicieron el gol festejan; los otros, con bronca.
      p.state = p.team === res.goal ? 'celebrate' : 'sad';
      p.timer = GOAL_PAUSE;
      p.vx = p.vy = 0;
    }
    return;
  }
  if (res.out) startRestart(m, res.out);
  else if (m.clockFrames >= HALF_SECONDS * FRAMES_PER_CLOCK_SECOND && m.ball.flat === 0) endHalf(m);
}

/** Viento que cambia de a ratos y la cancha que "late". */
function updateEnv(m: Match): void {
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  if (!st.weather.length) m.env.wind = 0;
  updateWeather(m);
  if (st.beatEvery && m.frame % st.beatEvery === 0) m.env.beat = 50;
  if (m.env.beat > 0) {
    m.env.beat--;
    const b = m.ball;
    if (b.owner < 0 && b.z === 0 && m.env.beat % 8 === 0) b.vy += (rand(m) - 0.5) * 0.5;
  }
}

/** El visitante sufre completo el efecto de la cancha; el local casi no lo nota. */
function applyStadium(m: Match): void {
  const home = m.env.home;
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  for (const p of m.players) {
    // Terreno: arena y barro frenan a todos; en barro y pasto mojado la barrida resbala más.
    const t = TERRAINS[terrainAt(st.terrain, st.zones ?? null, p.x, p.y)];
    if (p.z === 0 && (p.state === 'run' || p.state === 'dribble')) {
      p.vx *= t.speed;
      p.vy *= t.speed;
    }
    if (p.state === 'slide' && t.slide !== 1) {
      p.vx *= 1 + (t.slide - 1) * 0.02;
      p.vy *= 1 + (t.slide - 1) * 0.02;
    }
    if (p.state !== 'run' || p.team === home) continue;
    if (m.env.beat > 0) {
      p.vx *= 0.85;
      p.vy *= 0.85;
    }
    if (m.env.wind * p.vx < 0) p.vx *= 0.9;
  }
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
  Object.assign(taker, { x, y, z: 0, vx: 0, vy: 0, vz: 0, state: kind === 'throw' ? 'throwin' : 'stand', timer: 0, withBallJump: false, link: -1 });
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
      if (o.team === p.team || isDown(o) || o.role === 'GK' || o.state === 'dribble') continue;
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
    if (isDown(p) || NO_PICKUP.has(p.state)) continue;
    if (b.noPickup > 0 && p.id === b.lastKicker) continue;
    if (b.reservedTimer > 0 && p.id !== b.reserved) continue;
    const reach = p.role === 'GK' ? (p.state === 'dive' ? 16 : p.state === 'gkjump' ? 14 : 12) : PICKUP_RANGE;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d > reach) continue;
    const top = p.z + (p.role === 'GK' ? (p.state === 'dive' ? 34 : 30) : 24);
    if (b.z > top || b.z + 4 < p.z) continue;

    if (b.form === 'globo' && p.role === 'GK') {
      // El globito cae detrás del arquero: lo ataja 4 de cada 10 veces.
      if (rand(m) < 0.4) {
        catchBall(m, p);
        return;
      }
      b.noPickup = 20;
      b.lastKicker = p.id;
      continue;
    }
    if (b.special) {
      // Supertiro: derriba a quien toca; el arquero puede atajarlo.
      if (p.role === 'GK') {
        const r = rand(m);
        if (r < 0.25 + p.stats.defense * 0.25) {
          catchBall(m, p);
          return;
        }
        if (r < 0.55 + p.stats.defense * 0.2) {
          // Despeje de puño.
          punch(m, p, ownGoalX(m, p) === FIELD.goalL ? 1 : -1);
          return;
        }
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
  if (best && best.role === 'GK') {
    // El arquero siempre la toma con las manos y después la saca.
    if (b.lastTouch !== best.team) addCharge(m, best.team, 15);
    catchBall(m, best);
    return;
  }
  if (best) {
    if (b.lastTouch !== best.team) addCharge(m, best.team, 15);
    // Pared: el compañero devuelve al toque el pase del capitán que va corriendo.
    const kicker = b.lastKicker >= 0 ? m.players[b.lastKicker] : null;
    if (m.teams[best.team].teamMove === 'pared' && kicker && kicker.captain && kicker.team === best.team && kicker.running && !best.captain) {
      best.quickReturn = 20;
    }
    b.owner = best.id;
    b.lastTouch = best.team;
    b.form = '';
    b.reservedTimer = 0;
    b.flat = 0;
    b.special = '';
    if (!['jump', 'onmate', 'onball', 'under'].includes(best.state)) best.state = 'stand';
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
