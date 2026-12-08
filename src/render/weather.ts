// Dibujo del clima y de los efectos de la pelota. Solo mira el partido: no cambia nada del juego.
// Las partículas (hojas, gotas, polvo) se calculan del número de cuadro, así no guardan estado.
import type { Match } from '../engine/types';
import { FIELD } from '../engine/constants';
import { STADIUMS } from '../engine/specials';
import { terrainAt, type TerrainId } from '../engine/terrain';
import { puddleAt } from '../engine/weather';
import { type Camera, VIEW_H, VIEW_W, toScreen } from './project';

const h01 = (a: number, b = 0) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) % 10007) / 10007;
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

function px(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

const DIRT: TerrainId[] = ['tierra', 'potrero', 'arena', 'barro'];

// ---------- Efectos de la pelota (piques, patadas) ----------

interface Fx {
  kind: 'bounce' | 'kick' | 'zap';
  x: number;
  y: number;
  z: number;
  frame: number;
  ground: TerrainId | 'agua';
}
const fxList: Fx[] = [];
let lastFrame = -1;
let squashUntil = -1;

/** Anota los piques y patadas del último cuadro para dibujar polvo, salpicaduras y estrellitas. */
export function noteEvents(m: Match): void {
  if (m.frame === lastFrame) return;
  if (m.frame < lastFrame) fxList.length = 0; // partido nuevo
  lastFrame = m.frame;
  const b = m.ball;
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  const ground = puddleAt(m.env.weather, b.x, b.y) > 0 ? 'agua' : terrainAt(st.terrain, st.zones ?? null, b.x, b.y);
  for (const e of m.events) {
    if (e.type === 'bounce') {
      fxList.push({ kind: 'bounce', x: b.x, y: b.y, z: 0, frame: m.frame, ground });
      squashUntil = m.frame + 3;
    } else if (e.type === 'shot' || e.type === 'pass') fxList.push({ kind: 'kick', x: b.x, y: b.y, z: b.z, frame: m.frame, ground });
    else if (e.type === 'knockdown' && m.env.weather.flash > 0) fxList.push({ kind: 'zap', x: b.x, y: b.y, z: 0, frame: m.frame, ground });
  }
  while (fxList.length && m.frame - fxList[0].frame > 30) fxList.shift();
}

export const ballSquashed = (m: Match) => m.frame <= squashUntil && m.ball.z < 3;

/** Polvo, salpicadura o pasto al picar; estrella al patear. */
export function drawBallFx(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  for (const f of fxList) {
    const age = m.frame - f.frame;
    const [sx, sy] = toScreen(cam, f.x, f.y, f.z);
    if (f.kind === 'kick' && age < 6) {
      // Estrella del golpe: cruz que se abre.
      const r = 2 + age;
      const c = age < 3 ? '#f8f8f8' : '#f8d878';
      px(ctx, c, sx - r, sy - 4, 2, 1);
      px(ctx, c, sx + r - 1, sy - 4, 2, 1);
      px(ctx, c, sx, sy - 4 - r, 1, 2);
      px(ctx, c, sx, sy - 3 + r, 1, 2);
      if (age < 3) {
        px(ctx, c, sx - r + 1, sy - 4 - r + 1);
        px(ctx, c, sx + r - 1, sy - 4 - r + 1);
        px(ctx, c, sx - r + 1, sy - 4 + r - 1);
        px(ctx, c, sx + r - 1, sy - 4 + r - 1);
      }
    } else if (f.kind === 'bounce' && age < 14) {
      const n = f.ground === 'agua' || f.ground === 'barro' ? 6 : 4;
      const c =
        f.ground === 'agua' ? '#b0d0e0' : f.ground === 'barro' ? '#604020' : f.ground === 'arena' ? '#f8e8b8' : DIRT.includes(f.ground as TerrainId) ? '#e8c088' : '#70bc48';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI + h01(f.frame, i) * 0.4;
        const sp = 0.5 + h01(i, f.frame) * 0.6;
        const x = sx + Math.cos(a) * age * sp * (i & 1 ? 1 : -1);
        const y = sy - Math.sin(a) * age * sp * 1.2 + age * age * 0.04;
        px(ctx, c, x, y, age < 7 ? 2 : 1, 1);
      }
    }
  }
}

/** Estela cuando la pelota va muy rápido (tiro fuerte) y rastro curvo si tiene efecto. */
export function drawBallTrail(ctx: CanvasRenderingContext2D, m: Match, cam: Camera, draw: (x: number, y: number, alpha: number) => void): void {
  const b = m.ball;
  const sp = Math.hypot(b.vx, b.vy);
  if (b.owner >= 0 || sp < 2.6 || b.special) return;
  for (let k = 3; k >= 1; k--) {
    // Con efecto, la estela se curva: se calcula hacia atrás restando el efecto.
    const back = k * 2.2;
    const [tx, ty] = toScreen(cam, b.x - b.vx * back, b.y - b.vy * back + b.spin * back * back * 0.5, b.z);
    draw(tx, ty, 0.12 * (4 - k));
  }
  // Rayitas de velocidad.
  const [bx, by] = toScreen(cam, b.x, b.y, b.z);
  const nx = -b.vx / sp;
  const ny = -b.vy / sp;
  for (let i = -1; i <= 1; i++) {
    const ox = bx + nx * 10 - ny * i * 3;
    const oy = by - 4 + ny * 6 + nx * i * 3;
    ctx.globalAlpha = 0.6;
    px(ctx, '#f8f8f8', ox, oy, 3, 1);
  }
  ctx.globalAlpha = 1;
}

/** Chispas de la pelota electrificada y gotas de la mojada. */
export function drawBallAura(ctx: CanvasRenderingContext2D, m: Match, x: number, y: number): void {
  const b = m.ball;
  if (b.charged > 0) {
    for (let i = 0; i < 4; i++) {
      const a = h01(m.frame >> 1, i) * Math.PI * 2;
      const r = 5 + h01(i, m.frame >> 1) * 3;
      px(ctx, i & 1 ? '#f8f800' : '#f8f8f8', x + Math.cos(a) * r, y - 4 + Math.sin(a) * r, 1, 2);
    }
  }
  if (b.wet > 0 && Math.hypot(b.vx, b.vy) > 0.3 && (m.frame & 3) === 0) px(ctx, '#88b8e0', x - 1 + h01(m.frame) * 4, y + 1);
}

// ---------- Clima ----------

/** En el piso: la sombra de la nube antes del rayo y la del tornado. Va antes de los jugadores. */
export function drawGroundWeather(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const w = m.env.weather;
  if (w.bolt) {
    // Aviso: la sombra de la nube crece y parpadea; al final saltan chispitas del piso.
    const [sx, sy] = toScreen(cam, w.bolt.x, w.bolt.y, 0);
    const grow = 1 - w.bolt.t / 60;
    const r = 8 + grow * 18;
    if (w.bolt.t > 24 || (m.frame >> 1) & 1) {
      ctx.fillStyle = 'rgba(0,0,24,0.45)';
      ctx.beginPath();
      ctx.ellipse(Math.round(sx), Math.round(sy), r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (w.bolt.t < 24)
      for (let i = 0; i < 6; i++) {
        const a = h01(m.frame, i) * Math.PI * 2;
        const d = h01(i, m.frame) * r * 0.8;
        px(ctx, i & 1 ? '#f8f800' : '#f8f8f8', sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.45 - h01(i + 9, m.frame) * 4, 1, 2);
      }
  }
  if (w.strike && w.flash > 0) lastStrike = { x: w.strike.x, y: w.strike.y, frame: m.frame - (18 - w.flash) };
  if (lastStrike && m.frame - lastStrike.frame < 150 && m.frame >= lastStrike.frame) {
    // Marca quemada que dura unos segundos, con humito y chispas que se apagan.
    const age = m.frame - lastStrike.frame;
    const [sx, sy] = toScreen(cam, lastStrike.x, lastStrike.y, 0);
    ctx.fillStyle = 'rgba(16,8,0,0.65)';
    ctx.beginPath();
    ctx.ellipse(Math.round(sx), Math.round(sy), 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const t = ((age + i * 9) % 36) / 36;
      px(ctx, '#787878', sx - 4 + i * 3 + Math.sin(age / 6 + i) * 2, sy - 2 - t * 14, 2, 1);
    }
    if (age < 60 && (age >> 1) & 1) px(ctx, '#f8f800', sx + (h01(age) - 0.5) * 14, sy - h01(age, 3) * 3, 1, 1);
  }
  const tw = w.twister;
  if (tw) {
    const [sx, sy] = toScreen(cam, tw.x, tw.y, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(Math.round(sx - 9), Math.round(sy - 2), 18, 4);
  }
}

/** El mini tornado: embudo que gira, con tierra y pasto volando. Se ordena con los jugadores. */
export function drawTwister(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const tw = m.env.weather.twister;
  if (!tw) return;
  const [sx, sy] = toScreen(cam, tw.x, tw.y, 0);
  const H = 56;
  for (let k = 0; k < H; k += 2) {
    const t = k / H;
    const half = 2 + t * t * 14;
    const sway = Math.sin(m.frame / 9 + t * 4) * (2 + t * 5);
    const y = sy - k;
    // Franjas que corren de un lado al otro: parece que gira.
    for (let x = -half; x <= half; x++) {
      const band = Math.floor((x + half + m.frame * 0.8 + k * 0.5) / 3) & 1;
      const edge = Math.abs(x) > half - 1.5;
      ctx.fillStyle = edge ? '#606878' : band ? '#c0c4cc' : '#9098a8';
      ctx.fillRect(Math.round(sx + x + sway), Math.round(y), 1, 2);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = m.frame / 6 + i * 0.8;
    const r = 6 + (i % 4) * 4;
    const y = sy - 6 - ((m.frame * 0.7 + i * 7) % 48);
    px(ctx, i & 1 ? '#7c5028' : '#48a038', sx + Math.cos(a) * r, y, 2, 1);
  }
}

let lastStrike: { x: number; y: number; frame: number } | null = null;
let fog: HTMLCanvasElement | null = null;
function fogCanvas(): HTMLCanvasElement {
  if (fog) return fog;
  const c = document.createElement('canvas');
  c.width = VIEW_W * 2;
  c.height = VIEW_H;
  const ctx = c.getContext('2d')!;
  // Manchones de niebla en trama (como la NES): más densos en el fondo de la cancha.
  for (let y = 0; y < VIEW_H; y += 2)
    for (let x = 0; x < c.width; x += 2) {
      const blob = Math.sin(x / 37 + Math.sin(y / 23) * 2) + Math.sin(y / 19 + x / 61) + Math.sin((x + y) / 29);
      const dens = blob / 3 + 0.25 - (y / VIEW_H) * 0.25;
      const step = ((x >> 1) & 1) * 2 + ((y >> 1) & 1);
      if (dens > [0.05, 0.3, 0.45, 0.15][step]) {
        ctx.fillStyle = 'rgba(232,236,240,0.8)';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  fog = c;
  return c;
}

/** Por encima de todo: lluvia, hojas, polvo, niebla, calor, el rayo y el tren. */
export function drawSkyWeather(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  const has = (id: string) => (st.weather as string[]).includes(id);
  const w = m.env.weather;
  const f = m.frame;
  const wind = m.env.wind;

  // Polvo y pasto que levantan las barridas y las caídas.
  for (const p of m.players) {
    if (p.state !== 'slide' && p.state !== 'tackle' && p.state !== 'fall') continue;
    if (p.z > 2 && p.state === 'fall') continue;
    const t = terrainAt(st.terrain, st.zones ?? null, p.x, p.y);
    const dirt = DIRT.includes(t);
    const big = has('polvo') && dirt ? 2 : 1;
    const [sx, sy] = toScreen(cam, p.x, p.y, 0);
    for (let i = 0; i < 5 * big; i++) {
      const a = h01(f >> 2, i + p.id * 9);
      const x = sx - Math.sign(p.vx || 1) * (4 + a * 10 * big) + (h01(i, f >> 2) - 0.5) * 6;
      const y = sy - 1 - h01(i + 3, f >> 2) * 6 * big;
      ctx.globalAlpha = 0.75;
      px(ctx, dirt ? (t === 'barro' ? '#604020' : '#e8c890') : '#58a840', x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  if (has('niebla')) {
    const img = fogCanvas();
    const off = mod(Math.floor(f * 0.15 + cam.x * 0.5), VIEW_W);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(img, -off, 0);
    ctx.globalAlpha = 1;
  }

  if (has('calor')) {
    ctx.fillStyle = 'rgba(248,136,40,0.09)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Ondas de calor que suben.
    for (let i = 0; i < 14; i++) {
      const x = mod(h01(i) * VIEW_W - cam.x * 0.3, VIEW_W);
      const y = VIEW_H - mod(f * 0.5 + h01(i, 2) * VIEW_H, VIEW_H);
      const wv = Math.sin(f / 6 + i) * 1.5;
      ctx.globalAlpha = 0.35;
      px(ctx, '#f8e8a0', x + wv, y, 3, 1);
      px(ctx, '#f8e8a0', x - wv + 1, y - 3, 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  if (w.rain > 0) {
    // Cielo cargado: más oscuro en la tormenta.
    ctx.fillStyle = has('tormenta') ? 'rgba(8,10,40,0.32)' : 'rgba(16,24,56,0.24)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const slant = Math.max(-4, Math.min(4, wind * 200 - 1.2));
    // Capa de atrás: gotas finitas y lentas.
    ctx.fillStyle = 'rgba(150,176,224,0.55)';
    for (let i = 0; i < 70; i++) {
      const x = mod(h01(i, 4) * (VIEW_W + 40) + f * slant * 0.4 - cam.x * 0.6, VIEW_W + 40) - 20;
      const y = mod(h01(i, 5) * VIEW_H + f * 5, VIEW_H + 8) - 4;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 2);
    }
    // Capa de adelante: chorros largos y brillantes, inclinados por el viento.
    for (let i = 0; i < 55; i++) {
      const x = mod(h01(i) * (VIEW_W + 40) + f * slant - cam.x, VIEW_W + 40) - 20;
      const y = mod(h01(i, 1) * VIEW_H + f * 9, VIEW_H + 16) - 8;
      line(ctx, x, y, x + slant * 1.4, y + 7, i % 3 ? '#b8d0f8' : '#e8f0ff', 1);
    }
    // Salpicaduras: un puntito que se abre en anillo.
    for (let i = 0; i < 26; i++) {
      const cyc = 12;
      const stage = (f + i * 5) % cyc;
      const k = Math.floor((f + i * 5) / cyc);
      const x = h01(i, k) * VIEW_W;
      const y = 24 + h01(i + 50, k) * (VIEW_H - 24);
      ctx.fillStyle = '#d0e4f8';
      if (stage < 3) ctx.fillRect(Math.round(x), Math.round(y - 2 + stage), 1, 2);
      else if (stage < 7) {
        ctx.fillRect(Math.round(x - 2), Math.round(y), 1, 1);
        ctx.fillRect(Math.round(x + 2), Math.round(y), 1, 1);
        ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 1, 1);
        ctx.fillRect(Math.round(x + 1), Math.round(y - 1), 1, 1);
      } else if (stage < 10) {
        ctx.globalAlpha = 0.6;
        ctx.fillRect(Math.round(x - 3), Math.round(y), 2, 1);
        ctx.fillRect(Math.round(x + 2), Math.round(y), 2, 1);
        ctx.globalAlpha = 1;
      }
    }
    // Cortinas de agua: cada tanto una franja de lluvia más fuerte cruza la pantalla.
    const sheet = mod(f * 1.6, VIEW_W * 3) - VIEW_W;
    if (sheet > -60 && sheet < VIEW_W) {
      ctx.fillStyle = 'rgba(200,220,255,0.10)';
      ctx.beginPath();
      ctx.moveTo(sheet, 0);
      ctx.lineTo(sheet + 50, 0);
      ctx.lineTo(sheet + 50 + slant * 25, VIEW_H);
      ctx.lineTo(sheet + slant * 25, VIEW_H);
      ctx.fill();
    }
  }

  if (has('hojas') || has('polvo') || has('viento') || has('remolino')) {
    const dir0 = Math.abs(wind) < 0.002 ? 1 : Math.sign(wind);
    const str0 = Math.min(2.5, Math.abs(wind) / Math.max(0.001, st.wind));
    // Corrientes de aire: rayas largas que cruzan la pantalla; con la ráfaga, muchas más y más rápidas.
    const streaks = (w.gust > 0 ? 22 : 9) + Math.round(str0 * 4);
    for (let i = 0; i < streaks; i++) {
      const sp = (3 + h01(i, 11) * 3) * (0.6 + str0) * dir0;
      const len = 10 + Math.floor(h01(i, 12) * 18);
      const x = mod(h01(i, 13) * (VIEW_W + 80) + f * sp - cam.x * 0.8, VIEW_W + 80) - 40;
      const y = mod(h01(i, 14) * VIEW_H + Math.sin(f / 20 + i) * 3, VIEW_H);
      // Raya blanca con sombra abajo, para que se vea en pasto y en tierra clara.
      ctx.globalAlpha = 0.45;
      px(ctx, '#402810', x, y + 1, len, 1);
      ctx.globalAlpha = w.gust > 0 ? 0.95 : 0.75;
      px(ctx, '#ffffff', x, y, len, 1);
      // En la ráfaga la punta se enrula, como un remolino de aire.
      if (w.gust > 0 && i % 3 === 0) {
        const ex = dir0 > 0 ? x + len : x;
        px(ctx, '#ffffff', ex, y - 1, 1, 1);
        px(ctx, '#ffffff', ex - dir0, y - 2, 1, 1);
        px(ctx, '#ffffff', ex - dir0 * 2, y - 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    // Pasto cortado o tierra que vuela bajito, pegado al piso.
    const grass = !DIRT.includes(st.terrain);
    for (let i = 0; i < 14; i++) {
      const sp = (1.5 + h01(i, 21) * 2) * (0.5 + str0) * dir0;
      const x = mod(h01(i, 22) * (VIEW_W + 20) + f * sp - cam.x, VIEW_W + 20) - 10;
      const y = 30 + mod(h01(i, 23) * (VIEW_H - 30) + Math.sin(f / 7 + i) * 4, VIEW_H - 30);
      px(ctx, grass ? (i & 1 ? '#78c048' : '#a8d870') : '#e8c890', x, y, 2, 1);
    }
    const dir = dir0;

    const strength = Math.min(2.5, Math.abs(wind) / Math.max(0.001, st.wind));
    const gust = w.gust > 0;
    const leaves = has('hojas') || has('remolino');
    const n = (leaves ? 44 : has('polvo') ? 40 : 0) + (gust && leaves ? 20 : 0);
    for (let i = 0; i < n; i++) {
      const speed = (0.5 + h01(i, 3) * 1.2) * (0.4 + strength) * dir;
      const x = mod(h01(i) * (VIEW_W + 40) + f * speed - cam.x * 0.7, VIEW_W + 40) - 20;
      const y = mod(h01(i, 1) * VIEW_H + f * (leaves ? 0.35 : 0.1) + Math.sin(f / 18 + i) * 6 + (has('remolino') ? Math.sin(f / 30 + i) * 10 : 0), VIEW_H);
      if (leaves) drawLeaf(ctx, x, y, i, ((f >> 3) + i) % 4, false);
      else if (has('polvo')) {
        ctx.globalAlpha = 0.5;
        px(ctx, '#f8ecd0', x, y, 2 + (i % 3), 1);
        px(ctx, '#f8ecd0', x + 1, y - 1, 1 + (i % 2), 1);
        ctx.globalAlpha = 1;
      }
    }
    // Ráfaga: hojas grandes pasan cerca de la cámara y tapan un poco la vista.
    // Hojas grandes cerca de la cámara: siempre alguna, y muchas en la ráfaga.
    if (leaves)
      for (let i = 0; i < (gust ? 8 : 2); i++) {
        const x = mod(h01(i, 7) * VIEW_W + f * 4.5 * dir, VIEW_W + 60) - 30;
        const y = mod(h01(i, 8) * VIEW_H + Math.sin(f / 7 + i) * 12, VIEW_H);
        drawLeaf(ctx, x, y, i, ((f >> 2) + i) % 4, true);
      }
    // Polvo serrano: con la ráfaga, una nube cruza la pantalla.
    if (gust && has('polvo')) {
      ctx.fillStyle = 'rgba(224,192,136,0.28)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  // Relámpagos lejanos: en la tormenta el cielo se ilumina un instante cada tanto.
  if (has('tormenta') && w.flash === 0 && h01(f >> 2, 77) < 0.012) {
    ctx.fillStyle = 'rgba(220,224,255,0.18)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Rayo: fogonazo, un instante oscuro, otro fogonazo; el rayo grueso con ramas baja hasta el piso.
  if (w.flash > 0 && w.strike) {
    const [tx, ty] = toScreen(cam, w.strike.x, w.strike.y, 0);
    const k = 18 - w.flash; // cuadros desde que cayó
    const bright = k < 3 ? 0.85 : k < 6 ? 0 : k < 9 ? 0.6 : (w.flash / 9) * 0.3;
    if (k >= 3 && k < 6) {
      ctx.fillStyle = 'rgba(0,0,20,0.45)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else {
      ctx.fillStyle = `rgba(255,255,255,${bright})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (k < 12) {
      const seed = (w.strike.x | 0) * 7 + (w.strike.y | 0);
      const pts: [number, number][] = [[tx + (h01(seed) - 0.5) * 50, -4]];
      const segs = 9;
      for (let sg = 1; sg <= segs; sg++) {
        const t = sg / segs;
        const jit = (h01(sg, seed) - 0.5) * 22 * (1 - t);
        pts.push([sg === segs ? tx : pts[0][0] + (tx - pts[0][0]) * t + jit, -4 + (ty + 4) * t]);
      }
      // Ramas que salen del rayo.
      for (let b = 0; b < 3; b++) {
        const from = pts[2 + b * 2];
        let bx = from[0];
        let by = from[1];
        const dir = h01(b, seed + 3) < 0.5 ? -1 : 1;
        for (let sg = 0; sg < 3; sg++) {
          const nx = bx + dir * (4 + h01(sg, b + seed) * 6);
          const ny = by + 6 + h01(b, sg + seed) * 6;
          line(ctx, bx, by, nx, ny, '#c8d0ff', 1);
          bx = nx;
          by = ny;
        }
      }
      for (let sg = 1; sg < pts.length; sg++) {
        line(ctx, pts[sg - 1][0], pts[sg - 1][1], pts[sg][0], pts[sg][1], '#8088f8', 5);
        line(ctx, pts[sg - 1][0], pts[sg - 1][1], pts[sg][0], pts[sg][1], '#f8f8a0', 3);
        line(ctx, pts[sg - 1][0], pts[sg - 1][1], pts[sg][0], pts[sg][1], '#ffffff', 1);
      }
      // Estallido en el piso.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = 4 + k * 1.6;
        px(ctx, i & 1 ? '#f8f800' : '#ffffff', tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.5, 2, 1);
      }
    }
  }

  // El Tablón: cada tanto pasa el tren detrás de la tribuna y todo tiembla.
  if (has('tren')) {
    const t = trainT(f);
    if (t >= 0) {
      const len = 260;
      const x0 = -len + t * (VIEW_W + len * 2) - 0;
      const [, ty] = toScreen(cam, FIELD.cx, FIELD.top - 40, 0);
      const y = Math.max(-20, ty - 10);
      if (y > -16) {
        px(ctx, '#283048', x0, y, len, 10);
        for (let k = 0; k < len; k += 52) {
          px(ctx, '#c8b048', x0 + k, y + 2, 48, 5);
          for (let j = 4; j < 46; j += 8) px(ctx, '#f8f0c0', x0 + k + j, y + 3, 5, 3);
        }
        px(ctx, '#c01818', x0 + len - 14, y + 1, 14, 8);
      }
    }
  }
}

/** Avance del tren (0–1) o −1 si no está pasando. */
export function trainT(frame: number): number {
  const c = mod(frame - 600, 2400);
  return c < 300 ? c / 300 : -1;
}

/** Cuánto tiembla la imagen por el clima (tren, gol en el Tablón). */
export function weatherShake(m: Match): number {
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  if (m.env.weather.flash > 8) return m.frame & 1 ? 2 : -2; // trueno: tiembla todo
  if (!(st.weather as string[]).includes('tren')) return 0;
  const shaking = trainT(m.frame) >= 0 || (m.phase === 'goal' && m.phaseTimer < 50);
  return shaking ? (m.frame % 4 < 2 ? 1 : -1) : 0;
}

// Hoja (5×5) en cuatro vueltas: de frente, de costado, dada vuelta, de canto. 'o' contorno, 'x' color, 'v' nervio.
const LEAF: string[][] = [
  ['  oo ', ' oxxo', 'oxvxo', 'oxxo ', 'oo   '],
  ['  o  ', ' oxo ', ' oxo ', ' ovo ', '  o  '],
  [' oo  ', 'oxxo ', 'oxvxo', ' oxxo', '   oo'],
  ['     ', 'ooooo', 'xxvxx', 'ooooo', '     '],
];
const LEAF_COLORS = ['#e86818', '#f8b800', '#c03010', '#a8c030'];

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, turn: number, big: boolean): void {
  const g = LEAF[turn];
  const k = big ? 2 : 1;
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++) {
      const ch = g[r][c];
      if (ch === ' ') continue;
      ctx.fillStyle = ch === 'o' ? '#401808' : ch === 'v' ? '#783010' : LEAF_COLORS[i % 4];
      ctx.fillRect(Math.round(x) + c * k, Math.round(y) + r * k, k, k);
    }
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string, w: number): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  ctx.fillStyle = c;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    ctx.fillRect(Math.round(x - (w >> 1)), Math.round(y), w, 1);
  }
}

/** Manga de viento arriba a la izquierda: hacia dónde sopla y qué tan fuerte. */
export function drawWindSock(ctx: CanvasRenderingContext2D, m: Match): void {
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  const has = (id: string) => (st.weather as string[]).includes(id);
  if (!(has('viento') || has('hojas') || has('polvo') || has('remolino') || has('tormenta'))) return;
  const wind = m.env.wind;
  const k = Math.min(1, Math.abs(wind) / Math.max(0.004, st.wind * 1.6));
  const dir = wind >= 0 ? 1 : -1;
  const x0 = 10;
  const y0 = 22;
  px(ctx, '#000000', x0 - 1, y0 - 3, 2, 14);
  px(ctx, '#c8c8c8', x0, y0 - 3, 1, 14);
  // La manga se estira con el viento y flamea.
  const len = 3 + Math.round(k * 11);
  for (let i = 0; i < len; i++) {
    const wave = Math.round(Math.sin(m.frame / 4 + i * 0.8) * (1 - k * 0.5));
    const droop = Math.round((1 - k) * i * 0.5);
    const c = Math.floor(i / 3) % 2 ? '#f8f8f8' : '#f83800';
    px(ctx, '#000000', x0 + dir * (1 + i) - (dir < 0 ? 0 : 0), y0 - 2 + wave + droop, 1, 5);
    px(ctx, c, x0 + dir * (1 + i), y0 - 1 + wave + droop, 1, 3);
  }
}
