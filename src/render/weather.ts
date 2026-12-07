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
    const [sx, sy] = toScreen(cam, w.bolt.x, w.bolt.y, 0);
    const grow = 1 - w.bolt.t / 70;
    const r = 6 + grow * 14;
    if (w.bolt.t > 20 || (m.frame >> 2) & 1) {
      ctx.fillStyle = 'rgba(0,0,30,0.35)';
      ctx.beginPath();
      ctx.ellipse(Math.round(sx), Math.round(sy), r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (w.strike && w.flash > 0) {
    // Marca quemada donde cayó.
    const [sx, sy] = toScreen(cam, w.strike.x, w.strike.y, 0);
    ctx.fillStyle = 'rgba(20,10,0,0.6)';
    ctx.fillRect(Math.round(sx - 6), Math.round(sy - 1), 12, 3);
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
    ctx.fillStyle = 'rgba(16,24,56,0.16)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const slant = Math.max(-3, Math.min(3, wind * 150 - 1));
    ctx.fillStyle = 'rgba(176,200,240,0.75)';
    for (let i = 0; i < 80; i++) {
      const x = mod(h01(i) * (VIEW_W + 40) + f * slant * 0.6 - cam.x, VIEW_W + 40) - 20;
      const y = mod(h01(i, 1) * VIEW_H + f * 7, VIEW_H + 10) - 5;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 3);
      ctx.fillRect(Math.round(x + slant * 0.5), Math.round(y + 3), 1, 2);
    }
    // Salpicaduras en el piso.
    for (let i = 0; i < 14; i++) {
      const x = h01(i, f >> 2) * VIEW_W;
      const y = 30 + h01(i + 50, f >> 2) * (VIEW_H - 30);
      ctx.fillRect(Math.round(x - 1), Math.round(y), 1, 1);
      ctx.fillRect(Math.round(x + 1), Math.round(y), 1, 1);
      ctx.fillRect(Math.round(x), Math.round(y + 1), 1, 1);
    }
  }

  if (has('hojas') || has('polvo') || has('viento') || has('remolino')) {
    const dir = Math.abs(wind) < 0.002 ? 1 : Math.sign(wind);
    const strength = Math.min(2.5, Math.abs(wind) / Math.max(0.001, st.wind));
    const gust = w.gust > 0;
    const leaves = has('hojas') || has('remolino');
    const n = leaves ? 22 : has('polvo') ? 28 : 8;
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
      } else {
        // Viento sin hojas: rayitas blancas de aire.
        ctx.globalAlpha = 0.45;
        px(ctx, '#f8f8f8', x, y, 6, 1);
        ctx.globalAlpha = 1;
      }
    }
    // Ráfaga: hojas grandes pasan cerca de la cámara y tapan un poco la vista.
    if (gust && leaves)
      for (let i = 0; i < 4; i++) {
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

  // Rayo: zigzag desde arriba y fogonazo blanco.
  if (w.flash > 0 && w.strike) {
    const [tx, ty] = toScreen(cam, w.strike.x, w.strike.y, 0);
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, w.flash / 16) * 0.55})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    let x = tx + (h01(w.strike.x | 0) - 0.5) * 40;
    let y = 0;
    const segs = 8;
    for (let s = 1; s <= segs; s++) {
      const ny = (ty * s) / segs;
      const nx = s === segs ? tx : tx + (h01(s, w.strike.y | 0) - 0.5) * 24 * (1 - s / segs) + (x - tx) * (1 - s / segs) * 0.3;
      line(ctx, x, y, nx, ny, '#f8f8a0', 3);
      line(ctx, x, y, nx, ny, '#ffffff', 1);
      x = nx;
      y = ny;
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
