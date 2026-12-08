// Clima de cada cancha, como en Goal 3: viento con ráfagas, remolino, lluvia que arma
// charcos, rayos que electrocutan, mini tornado, niebla, polvo y calor.
// Todo determinista: los sorteos usan el generador del partido.
import type { Match, Player } from './types';
import { FIELD } from './constants';
import { STADIUMS } from './specials';
import { dist, rand } from './util';

export type WeatherId = 'viento' | 'hojas' | 'remolino' | 'lluvia' | 'tormenta' | 'charcos' | 'niebla' | 'polvo' | 'calor' | 'tren';

export interface Puddle {
  x: number;
  y: number;
  r: number; // radio máximo
}

export interface Weather {
  windY: number; // el viento en X sigue en env.wind
  gust: number; // cuadros restantes de ráfaga
  rain: number; // 0–1
  wet: number; // 0–1: cuánto crecieron los charcos
  puddles: Puddle[];
  bolt: { x: number; y: number; t: number } | null; // aviso (t > 0) y caída del rayo
  boltWait: number;
  flash: number; // cuadros de fogonazo
  strike: { x: number; y: number } | null; // dónde cayó el último rayo (para el dibujo)
  twister: { x: number; y: number; vx: number; vy: number; t: number } | null;
  twisterWait: number;
}

export function newWeather(stadium: string, seed: number): Weather {
  const st = STADIUMS[stadium] ?? STADIUMS.neutral;
  const has = (w: WeatherId) => st.weather.includes(w);
  const puddles: Puddle[] = [];
  if (has('lluvia') || has('tormenta') || has('charcos')) {
    // Charcos fijos de cada cancha (lugares sorteados con la semilla del estadio, no del partido).
    let s = 0;
    for (const ch of stadium) s = (s * 31 + ch.charCodeAt(0)) | 0;
    const rnd = () => {
      s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
      return ((s >>> 0) % 10000) / 10000;
    };
    for (let i = 0; i < 7; i++)
      puddles.push({
        x: FIELD.goalL + 60 + rnd() * (FIELD.goalR - FIELD.goalL - 120),
        y: st.top + 30 + rnd() * (st.bottom - st.top - 60),
        r: 14 + rnd() * 14,
      });
  }
  void seed;
  return {
    windY: 0,
    gust: 0,
    rain: has('lluvia') || has('tormenta') ? 1 : 0,
    wet: has('charcos') ? 1 : has('tormenta') ? 0.6 : 0.15,
    puddles,
    bolt: null,
    boltWait: 360,
    flash: 0,
    strike: null,
    twister: null,
    twisterWait: 900,
  };
}

/** ¿Hay charco en este punto? Devuelve 0 (seco) a 1 (centro del charco). */
export function puddleAt(w: Weather, x: number, y: number): number {
  if (w.wet <= 0) return 0;
  for (const p of w.puddles) {
    const r = p.r * w.wet;
    // Los charcos se ven achatados por la perspectiva: más anchos que altos.
    const dx = (x - p.x) / r;
    const dy = (y - p.y) / (r * 0.55);
    const d = dx * dx + dy * dy;
    if (d < 1) return 1 - d;
  }
  return 0;
}

export function weatherOf(m: Match): WeatherId[] {
  return (STADIUMS[m.env.stadium] ?? STADIUMS.neutral).weather;
}

/** Electrocutado: queda temblando en el piso y suelta la pelota. */
export function electrocute(m: Match, p: Player): void {
  if (m.ball.owner === p.id) {
    m.ball.owner = -1;
    m.ball.vz = 2;
    m.ball.vx = (rand(m) - 0.5) * 2;
    m.ball.noPickup = 10;
  }
  p.state = 'electro';
  p.timer = 72;
  p.vx = p.vy = 0;
  p.vz = 0;
  p.z = 0;
  p.withBallJump = false;
  p.link = -1;
  m.events.push({ type: 'knockdown' });
}

/** Un cuadro de clima. Se llama durante el juego en movimiento. */
export function updateWeather(m: Match): void {
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  const w = m.env.weather;
  const has = (id: WeatherId) => st.weather.includes(id);
  const b = m.ball;

  // Viento: sopla de a ratos hacia un lado y hacia el otro, con ráfagas.
  if (has('viento') || has('hojas') || has('polvo')) {
    if (w.gust > 0) w.gust--;
    else if (rand(m) < 1 / 600) w.gust = 120;
    const base = st.wind * Math.sin(m.frame / 700);
    m.env.wind = base * (w.gust > 0 ? 2.2 : 1);
    w.windY = 0;
  }
  // Remolino: el viento gira y cambia de dirección todo el tiempo.
  if (has('remolino')) {
    const a = m.frame / 220;
    m.env.wind = st.wind * Math.cos(a);
    w.windY = st.wind * 0.6 * Math.sin(a * 1.3);
  }
  // La lluvia agranda los charcos a medida que pasa el partido.
  if (w.rain > 0 && w.wet < 1) w.wet = Math.min(1, w.wet + 1 / 6000);

  // El viento empuja la pelota en el aire y, poco, a la que rueda.
  if (b.owner < 0 && b.flat === 0) {
    const k = b.z > 0 ? 1 : 0.12;
    b.vx += m.env.wind * k;
    b.vy += w.windY * k;
  }

  // Charcos: frenan la pelota y a los que corren; la pelota sale mojada.
  if (w.puddles.length) {
    const inB = b.z === 0 && b.owner < 0 ? puddleAt(w, b.x, b.y) : 0;
    if (inB > 0) {
      b.vx *= 0.93;
      b.vy *= 0.93;
      b.wet = 90;
    }
    for (const p of m.players)
      if (p.z === 0 && (p.state === 'run' || p.state === 'dribble') && puddleAt(w, p.x, p.y) > 0) {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
  }
  if (b.wet > 0) b.wet--;

  // Calor: el visitante que corre se cansa.
  if (has('calor'))
    for (const p of m.players) if (p.state === 'run' && p.running && p.team !== m.env.home) {
      p.vx *= 0.93;
      p.vy *= 0.93;
    }

  // Tormenta: aviso con la sombra de la nube, después cae el rayo.
  if (w.flash > 0) w.flash--;
  if (has('tormenta')) {
    if (w.bolt) {
      if (--w.bolt.t <= 0) {
        const { x, y } = w.bolt;
        w.bolt = null;
        w.flash = 18;
        w.strike = { x, y };
        for (const p of m.players) if (p.z < 10 && dist(p.x, p.y, x, y) < 24 && p.state !== 'electro') electrocute(m, p);
        if (dist(b.x, b.y, x, y) < 26 && b.z < 20) {
          b.charged = 240; // la pelota queda electrificada
          if (b.owner >= 0) electrocute(m, m.players[b.owner]);
          b.vz = Math.max(b.vz, 2.5);
        }
      }
    } else if (--w.boltWait <= 0) {
      // Apunta a un jugador de campo cerca de la pelota (así se ve y alguien se electrocuta);
      // la sombra de la nube avisa y da tiempo a escapar corriendo.
      const near = m.players.filter((p) => p.role !== 'GK' && dist(p.x, p.y, b.x, b.y) < 110);
      const tgt = near.length ? near[Math.floor(rand(m) * near.length)] : null;
      const tx = tgt ? tgt.x : b.x + (rand(m) - 0.5) * 60;
      const ty = tgt ? tgt.y : b.y;
      w.bolt = { x: tx, y: Math.min(st.bottom - 10, Math.max(st.top + 10, ty)), t: 60 };
      w.boltWait = 300 + Math.floor(rand(m) * 300);
    }
  }
  // Pelota electrificada: el que la agarra queda electrocutado (menos el arquero con guantes),
  // y si viene rápido y le pega a alguien, también lo electrocuta.
  if (b.charged > 0) {
    b.charged--;
    if (b.owner < 0 && Math.hypot(b.vx, b.vy) > 1.2)
      for (const p of m.players)
        if (p.id !== b.lastKicker && p.role !== 'GK' && p.state !== 'electro' && dist(p.x, p.y, b.x, b.y) < 8 && Math.abs(b.z - p.z) < 20) {
          electrocute(m, p);
          b.vx *= -0.4;
          b.vy *= -0.4;
          b.charged = Math.max(0, b.charged - 60);
          break;
        }
    if (b.owner >= 0) {
      const o = m.players[b.owner];
      if (o.role !== 'GK') {
        electrocute(m, o);
        b.charged = Math.max(0, b.charged - 80);
      }
    }
  }

  // Mini tornado: cruza la cancha y levanta a jugadores y pelota.
  if (has('remolino')) {
    const tw = w.twister;
    if (tw) {
      tw.x += tw.vx;
      tw.y += tw.vy;
      if (tw.y < st.top + 16 || tw.y > st.bottom - 16) tw.vy = -tw.vy;
      if (--tw.t <= 0 || tw.x < FIELD.goalL || tw.x > FIELD.goalR) w.twister = null;
      else {
        for (const p of m.players)
          if (p.role !== 'GK' && p.z < 4 && dist(p.x, p.y, tw.x, tw.y) < 13 && p.state !== 'fall') {
            if (b.owner === p.id) b.owner = -1;
            p.state = 'fall';
            p.timer = 40;
            p.vz = 4.2;
            p.vx = (p.x >= tw.x ? 1 : -1) * 1.4;
            p.vy = 0;
            p.withBallJump = false;
            m.events.push({ type: 'knockdown' });
          }
        if (b.owner < 0 && b.z < 10 && dist(b.x, b.y, tw.x, tw.y) < 14) {
          b.vz = 5.5;
          b.vx = tw.vx * 2 + (rand(m) - 0.5) * 2.5;
          b.vy = (rand(m) - 0.5) * 1.5;
          b.flat = 0;
          b.special = '';
        }
      }
    } else if (--w.twisterWait <= 0) {
      // Nace a un costado de la jugada (dentro de la pantalla) y va hacia la pelota.
      const fromLeft = rand(m) < 0.5;
      const x = Math.max(FIELD.goalL + 30, Math.min(FIELD.goalR - 30, b.x + (fromLeft ? -110 : 110)));
      w.twister = {
        x,
        y: st.top + 40 + rand(m) * (st.bottom - st.top - 80),
        vx: (b.x > x ? 1 : -1) * 0.7,
        vy: (rand(m) - 0.5) * 0.6,
        t: 600,
      };
      w.twisterWait = 1500 + Math.floor(rand(m) * 900);
    }
  }
}
