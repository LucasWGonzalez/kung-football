import type { Match, Player } from '../engine/types';
import { FIELD } from '../engine/constants';
import { clockSeconds } from '../engine/match';
import { atJumpPeak } from '../engine/actions';
import { BOARD_W, drawField, standRows } from './field';
import { boldWidth, drawBold, drawText, textWidth } from './font';
import { HAIRS, HUD_BG, HUD_LINE, KITS, SKINS } from './palette';
import { type Camera, SCREEN_H, VIEW_H, VIEW_W, scaleAt, toScreen } from './project';
import { hasOwnPose, laminaCanvas, laminaFace, laminaFor, POSES_WITH_BALL } from './lamina';
import { pilotCanvas } from './pilot-sprites';
import { type Grid, type Pattern, type PoseKey, ballSprite, formSprite, HEAD_Y, head, playerSprite, poseFor, cryFor } from './sprites';
import { PLAY_SPECIALS, STADIUMS, type Stadium } from '../engine/specials';
import { ballSquashed, drawBallAura, drawBallFx, drawBallTrail, drawGroundWeather, drawSkyWeather, drawTwister, drawWindSock, noteEvents, weatherShake } from './weather';

type Img = HTMLCanvasElement;

function toCanvas(g: Grid, colors: (string | null)[], flip: boolean): Img {
  const c = document.createElement('canvas');
  c.width = g.w;
  c.height = g.h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const v = g.px[y * g.w + x];
      if (!v || !colors[v]) continue;
      ctx.fillStyle = colors[v]!;
      ctx.fillRect(flip ? g.w - 1 - x : x, y, 1, 1);
    }
  return c;
}

const cache = new Map<string, Img>();

function playerColors(m: Match, p: Player): (string | null)[] {
  const t = m.teams[p.team];
  const shirt = p.role === 'GK' ? KITS[t.gkShirt] : KITS[t.shirt];
  const shorts = KITS[t.shorts];
  const hair = p.look.hair === 5 ? shirt : HAIRS[p.look.hairColor % HAIRS.length];
  const trim = KITS[t.trim ?? t.shirt];
  return [null, '#000000', SKINS[p.look.skin % SKINS.length], hair, '#f8f8f8', shirt, shorts, trim];
}

function spriteFor(m: Match, p: Player, pose: PoseKey, flip: boolean): Img {
  const spin = pose === 'roll' ? Math.floor(m.frame / 5) % 4 : 0; // rodando: da vueltas
  const key = `${m.teams[p.team].name}:${p.pos}:${p.role}:${pose}:${flip ? 1 : 0}:${spin}`; // por equipo y puesto: no se mezcla entre partidos
  let img = cache.get(key);
  if (!img) {
    const drawn = laminaFor(m.teams[p.team].id, p.pos);
    if (drawn) {
      const teamId = m.teams[p.team].id;
      // Piloto visual: un cuerpo maestro compartido para La Ribera y Núñez.
      // ?legacy=1 permite comparar con los sprites anteriores sin afectar a otros equipos.
      const pilot = (teamId === 'ribera' || teamId === 'nunez') && p.pos !== 'ARQ' && !new URLSearchParams(location.search).has('legacy');
      img = (pilot ? pilotCanvas(pose, teamId === 'nunez', flip, drawn, p.pos !== 'DEL') : null)
        ?? laminaCanvas(drawn, pose, flip, teamId, p.pos === 'ARQ', `${teamId}:${p.pos}`, spin);
    }
    else {
      const pattern: Pattern = p.role === 'GK' ? 'plain' : (m.teams[p.team].pattern ?? 'plain');
      img = toCanvas(playerSprite(p.look, pose, pattern), playerColors(m, p), flip);
    }
    cache.set(key, img);
  }
  return img;
}

type BallLook = 'normal' | 'special' | 'specialBlink' | 'wet' | 'charged';
const BALL_COLORS: Record<BallLook, (string | null)[]> = {
  normal: [null, '#000000', '#a8a8b8', null, '#f8f8f8'],
  special: [null, '#b80000', '#f83800', null, '#f8b800'],
  specialBlink: [null, '#f8f800', '#f8b800', null, '#f83800'],
  wet: [null, '#102848', '#5888c8', null, '#b8dcf8'], // mojada: se pone azul, como en Goal 3
  charged: [null, '#383800', '#f8b800', null, '#f8f880'],
};

function ballImg(phase: number, look: BallLook | boolean, blink = false, squash = false): Img {
  const l: BallLook = typeof look === 'boolean' ? (look ? (blink ? 'specialBlink' : 'special') : 'normal') : look;
  const key = `ball:${phase}:${l}:${squash ? 1 : 0}`;
  let img = cache.get(key);
  if (!img) {
    img = toCanvas(ballSprite(phase, squash), BALL_COLORS[l], false);
    cache.set(key, img);
  }
  return img;
}

function portrait(m: Match, p: Player): Img {
  const key = `face:${m.teams[p.team].name}:${p.pos}`;
  let img = cache.get(key);
  if (!img) {
    const drawn = laminaFor(m.teams[p.team].id, p.pos);
    img = drawn ? laminaFace(drawn) : toCanvas(head(p.look), playerColors(m, p), false);
    cache.set(key, img);
  }
  return img;
}

// Colores de cada transformación: [contorno, claro, principal, secundario].
const FORM_COLORS: Record<string, [string, string, string, string]> = {
  reloj: ['#000000', '#bcf0fc', '#a85818', '#f8b800'],
  banda: ['#000000', '#f8f8f8', '#e40028', '#e40028'],
  bolita: ['#000000', '#f8f8f8', '#f8f8f8', '#f8f8f8'],
  globo: ['#000000', '#f8f8f8', '#e40028', '#a85818'],
};

function formImg(form: string, phase: number): Img {
  const key = `form:${form}:${phase}`;
  let img = cache.get(key);
  if (!img) {
    const [line, light, main, second] = FORM_COLORS[form] ?? FORM_COLORS.bolita;
    img = toCanvas(formSprite(form, phase), [null, line, null, null, light, main, null, second], false);
    cache.set(key, img);
  }
  return img;
}

let fieldImage: ImageData | null = null;

function drawGoal(ctx: CanvasRenderingContext2D, cam: Camera, side: -1 | 1): void {
  const lineX = side < 0 ? FIELD.goalL : FIELD.goalR;
  const backX = lineX + side * FIELD.netDepth;
  const H = FIELD.crossbar;
  const BH = H - 10;
  const P = (x: number, y: number, z: number) => toScreen(cam, x, y, z);
  const poly = (pts: [number, number][], fill: string) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const yT = FIELD.goalTop;
  const yB = FIELD.goalBottom;
  const net = 'rgba(80,48,16,0.55)';
  // Red: fondo, techo y costados.
  poly([P(backX, yT, 0), P(backX, yB, 0), P(backX, yB, BH), P(backX, yT, BH)], net);
  poly([P(lineX, yT, H), P(lineX, yB, H), P(backX, yB, BH), P(backX, yT, BH)], net);
  poly([P(lineX, yT, 0), P(backX, yT, 0), P(backX, yT, BH), P(lineX, yT, H)], net);
  poly([P(lineX, yB, 0), P(backX, yB, 0), P(backX, yB, BH), P(lineX, yB, H)], net);
  // Trama de la red.
  ctx.strokeStyle = 'rgba(248,232,184,0.9)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 16; k++) {
    const y = yT + ((yB - yT) * k) / 16;
    const a = P(backX, y, 0);
    const b = P(backX, y, BH);
    const c = P(lineX, y, H);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.stroke();
  }
  for (let k = 1; k <= 9; k++) {
    const z = (BH * k) / 10;
    const a = P(backX, yT, z);
    const b = P(backX, yB, z);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  // Postes y travesaño con sombra.
  const posts = () => {
    ctx.beginPath();
    const p1 = P(lineX, yT, 0);
    const p2 = P(lineX, yT, H);
    const p3 = P(lineX, yB, H);
    const p4 = P(lineX, yB, 0);
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.stroke();
  };
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#000000';
  posts();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f8f8f8';
  posts();
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(Math.round(x - w / 2), Math.round(y - 1), w, 2);
  ctx.fillRect(Math.round(x - w / 2 + 1), Math.round(y - 2), w - 2, 4);
}

/** Texto de los carteles: el nombre del estadio y el del juego, alternados. */
function drawBoards(ctx: CanvasRenderingContext2D, cam: Camera, st: Stadium): void {
  const { standEnd, boardEnd } = standRows();
  const wy = (standEnd + boardEnd) / 2;
  if (wy - cam.y < -8 || wy - cam.y > VIEW_H) return;
  const s = scaleAt(wy);
  const first = Math.floor(((cam.x - FIELD.cx) / s + FIELD.cx + 4096) / BOARD_W) - 1;
  for (let k = first; k < first + 5; k++) {
    const mid = k * BOARD_W - 4096 + BOARD_W / 2;
    const sx = FIELD.cx + (mid - FIELD.cx) * s - cam.x;
    const text = k & 1 ? 'KUNG FOOTBALL' : st.name;
    const dark = !(k & 1) && st.crowd[0] !== '#f8f8f8';
    const color = k & 1 ? '#c01818' : dark ? '#f8f8f8' : '#202050';
    // Letra gruesa como en Goal 3; si el nombre es muy largo para el cartel, la chica.
    const bw = boldWidth(text);
    if (bw <= BOARD_W * s - 6) drawBold(ctx, text, Math.round(sx - bw / 2), Math.round(wy - cam.y - 4), color);
    else drawText(ctx, text, Math.round(sx - textWidth(text) / 2), Math.round(wy - cam.y - 3), color);
  }
}

export function renderFrame(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  ctx.imageSmoothingEnabled = false;
  if (!fieldImage) fieldImage = ctx.createImageData(VIEW_W, VIEW_H);
  // La Bombonchera "late": la imagen tiembla.
  const shake = m.env.beat > 0 ? (m.frame % 4 < 2 ? 1 : -1) : weatherShake(m);
  noteEvents(m);
  const camI = { x: Math.round(cam.x), y: Math.round(cam.y) + shake };
  const st = STADIUMS[m.env.stadium] ?? STADIUMS.neutral;
  drawField(fieldImage.data, camI, st, m.env.weather, m.frame, m.phase === 'goal' || m.phase === 'kickoff' && m.phaseTimer < 90);
  ctx.putImageData(fieldImage, 0, 0);
  drawBoards(ctx, camI, st);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  drawGoal(ctx, camI, -1);
  drawGoal(ctx, camI, 1);
  drawGroundWeather(ctx, m, camI);

  // Sombras, después jugadores y pelota ordenados por profundidad.
  const items: { y: number; draw: () => void }[] = [];
  const b = m.ball;
  for (const p of m.players) {
    const [sx, sy] = toScreen(camI, p.x, p.y, 0);
    if (sx < -40 || sx > VIEW_W + 40 || sy < -10 || sy > VIEW_H + 50) continue;
    shadow(ctx, sx, sy, 12);
    const moving = Math.abs(p.vx) + Math.abs(p.vy) > 0.05;
    const pose = p.state === 'sad' ? cryFor(p.id, m.frame) : poseFor(p.state, moving, m.frame + p.id * 3, p.running, p.vz);
    const spin = p.state === 'dizzy' && Math.floor(m.frame / 6) % 2 === 1;
    const flip = spin ? p.fx > 0 : p.fx < 0;
    items.push({
      y: p.y,
      draw: () => {
        const img = spriteFor(m, p, pose, flip);
        const sob = 0;
        const top = sy - p.z - img.height + sob;
        // Electrocución: un único cuerpo por cuadro. Dibujar el sprite normal y
        // superponer rayos X generaba siluetas dobles desplazadas (artefacto visual).
        // poseFor('electro') devuelve 'fall': ambas fases comparten exactamente
        // geometría, anclaje y contorno; solo cambian colores y temblor.
        const electro = p.state === 'electro';
        const jit = electro ? (((m.frame >> 1) & 1) ? 1 : -1) : 0;
        const visible = electro && ((m.frame >> 2) % 2 === 0) ? xray(img) : img;
        ctx.drawImage(visible, Math.round(sx - img.width / 2 + jit), Math.round(top));
        if (p.captain && m.teams[p.team].human) drawText(ctx, '1', Math.round(sx - 2), Math.round(top + HEAD_Y - 9), '#f8f8f8', 1, '#000000');
        // Ayuda para el supertiro: saltando con la pelota, en el punto justo para apretar B
        // aparece un destello amarillo sobre el jugador.
        if (p.captain && m.teams[p.team].human && p.state === 'jump' && p.withBallJump && m.ball.owner === p.id && atJumpPeak(p)) {
          const cx = Math.round(sx);
          const cy = Math.round(top + HEAD_Y - 14);
          ctx.fillStyle = (m.frame >> 1) & 1 ? '#f8f800' : '#f8f8f8';
          ctx.fillRect(cx - 1, cy - 5, 2, 10);
          ctx.fillRect(cx - 5, cy - 1, 10, 2);
          ctx.fillRect(cx - 3, cy - 3, 2, 2);
          ctx.fillRect(cx + 1, cy - 3, 2, 2);
          ctx.fillRect(cx - 3, cy + 1, 2, 2);
          ctx.fillRect(cx + 1, cy + 1, 2, 2);
        }
        if (p.state === 'electro') {
          // Electrocutado, como en Goal 3: parpadea entre su dibujo y sus colores "rayos X"
          // (lo oscuro se vuelve blanco y lo claro oscuro), tiembla y lo rodean rayitos.
          for (let k = 0; k < 5; k++) {
            const a = ((m.frame >> 1) * 1.9 + k * 1.26) % (Math.PI * 2);
            const r = img.width / 2 + 2;
            const cx = sx + Math.cos(a) * r;
            const cy = top + img.height / 2 + Math.sin(a) * img.height * 0.45;
            ctx.fillStyle = k & 1 ? '#f8f800' : '#ffffff';
            // Rayito en zigzag de tres tramos.
            ctx.fillRect(Math.round(cx), Math.round(cy), 1, 2);
            ctx.fillRect(Math.round(cx + 1), Math.round(cy + 2), 1, 2);
            ctx.fillRect(Math.round(cx), Math.round(cy + 4), 1, 2);
          }
        }
        // Lágrimas por código solo mientras el llanto no esté dibujado (el dibujo trae las suyas).
        if (p.state === 'sad' && !hasOwnPose(m.teams[p.team].id, p.pos, 'cryA')) drawTears(ctx, m, p, sx, top, img.width, sy - p.z, flip);
        if (p.state === 'dizzy') {
          // Estrellitas de mareo.
          const a = (m.frame / 5) % (Math.PI * 2);
          ctx.fillStyle = '#f8f800';
          for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(sx + Math.cos(a + k * 2.1) * 7), Math.round(top - 2 + Math.sin(a + k * 2.1) * 2), 2, 2);
        }
      },
    });
  }
  const [bx, by] = toScreen(camI, b.x, b.y, 0);
  // Si el dibujo del que la tiene ya trae la pelota (sobre la pelota, gambeta, arquero), no se dibuja otra.
  const holder = b.owner >= 0 ? m.players[b.owner] : null;
  const hideBall = !!holder && POSES_WITH_BALL.has(holder.state) && hasOwnPose(m.teams[holder.team].id, holder.pos, holder.state);
  // La sombra se achica y se aclara cuanto más alta va la pelota.
  if (!hideBall) {
    const k = Math.max(0.35, 1 - b.z / 60);
    ctx.globalAlpha = k;
    shadow(ctx, bx, by, Math.max(3, Math.round(7 * k)));
    ctx.globalAlpha = 1;
  }
  if (m.env.weather.twister) {
    const tw = m.env.weather.twister;
    items.push({ y: tw.y, draw: () => drawTwister(ctx, m, camI) });
  }
  if (!hideBall) items.push({
    y: b.y + 0.5,
    draw: () => {
      const special = b.special !== '';
      // Gira según lo que avanzó: los gajos pasan de una posición a la otra.
      const spin = ((Math.floor(b.x / 3) + Math.floor(b.y / 2)) % 4 + 4) % 4;
      if (special) {
        // Estela del supertiro.
        for (let k = 3; k >= 1; k--) {
          const [tx, ty] = toScreen(camI, b.x - b.vx * k * 3, b.y - b.vy * k * 3, b.z);
          ctx.globalAlpha = 0.18 * (4 - k);
          ctx.drawImage(ballImg(spin, true, true), Math.round(tx - 4), Math.round(ty - 8));
        }
        ctx.globalAlpha = 1;
      }
      if (b.form) {
        const img = formImg(b.form, Math.floor(m.frame / 6) % 2);
        ctx.drawImage(img, Math.round(bx - img.width / 2), Math.round(by - b.z - img.height));
        return;
      }
      const look: BallLook = special
        ? Math.floor(m.frame / 3) % 2 === 0 ? 'specialBlink' : 'special'
        : b.charged > 0 && (m.frame >> 2) & 1 ? 'charged' : b.wet > 0 ? 'wet' : 'normal';
      drawBallTrail(ctx, m, camI, (tx, ty, a) => {
        ctx.globalAlpha = a;
        ctx.drawImage(ballImg(spin, look), Math.round(tx - 4), Math.round(ty - 8));
        ctx.globalAlpha = 1;
      });
      if (ballSquashed(m)) ctx.drawImage(ballImg(spin, look, false, true), Math.round(bx - 5), Math.round(by - b.z - 6));
      else ctx.drawImage(ballImg(spin, look), Math.round(bx - 4), Math.round(by - b.z - 8));
      drawBallAura(ctx, m, bx, by - b.z);
    },
  });
  items.sort((a, c) => a.y - c.y);
  for (const it of items) it.draw();
  drawBallFx(ctx, m, camI);
  drawSkyWeather(ctx, m, camI);
  drawWindSock(ctx, m);
  ctx.restore();

  drawBanner(ctx, m);
  drawHud(ctx, m);
}

// Segundo tono (mitad de abajo de cada letra) para los carteles, como en Goal 3.
const LOW: Record<string, string> = { '#f8b800': '#c84c0c', '#f8f800': '#f8a000', '#f83800': '#a81000', '#f8f8f8': '#a8c8f8' };

function center(ctx: CanvasRenderingContext2D, s: string, y: number, color: string, scale: number): void {
  // Si no entra en la pantalla, va más chico.
  let k = scale;
  while (k > 1 && boldWidth(s, k) > VIEW_W - 8) k--;
  drawBold(ctx, s, Math.round((VIEW_W - boldWidth(s, k)) / 2), y, color, k, { outline: '#000000', low: LOW[color] });
}

function drawBanner(ctx: CanvasRenderingContext2D, m: Match): void {
  const blink = Math.floor(m.frame / 20) % 2 === 0;
  if (m.phase === 'kickoff') {
    center(ctx, 'SAQUE', 140, '#f8b800', 3);
    if (m.env.stadium !== 'neutral' && m.half === 1 && m.score[0] + m.score[1] === 0) center(ctx, STADIUMS[m.env.stadium].name, 24, '#f8f8f8', 1);
  }
  else if (m.phase === 'goal') {
    center(ctx, 'GOL!', 56, blink ? '#f8f800' : '#f83800', 5);
    center(ctx, m.teams[m.lastGoal ?? 0].name, 104, '#f8f8f8', 2);
  } else if (m.phase === 'halftime') center(ctx, 'ENTRETIEMPO', 70, '#f8f8f8', 2);
  else if (m.phase === 'end') {
    center(ctx, 'FINAL', 50, '#f8b800', 4);
    center(ctx, `${m.teams[0].short} ${m.score[0]} - ${m.score[1]} ${m.teams[1].short}`, 90, '#f8f8f8', 2);
    if (blink) center(ctx, 'A PARA JUGAR OTRA VEZ', 124, '#f8f8f8', 1);
  } else if (m.phase === 'restart' && m.restart && m.phaseTimer < 60) {
    const t = { throw: 'LATERAL', goalkick: 'SAQUE DE ARCO', corner: 'CORNER' }[m.restart.kind];
    center(ctx, t, 150, '#f8f8f8', 2);
  }
}

/**
 * Llanto de Goal 3: a los que se comieron el gol les salen dos chorros de lágrimas de los ojos
 * que caen en arco hacia los costados y salpican el piso.
 */
function drawTears(ctx: CanvasRenderingContext2D, m: Match, p: Player, sx: number, top: number, w: number, floor: number, flip: boolean): void {
  const face = flip ? -1 : 1; // hacia dónde mira
  // Ojos: en la parte de arriba del dibujo, hacia el lado de la cara.
  const eyeX = sx + face * Math.round(w * 0.15);
  const eyeY = top + 7;
  for (const dir of [-1, 1]) {
    // Fuente de lágrimas: sale de los ojos, sube un poco y cae en arco hacia el costado hasta el piso.
    for (let i = 0; i < 9; i++) {
      const t = ((m.frame * 1.5 + i * 4 + p.id * 3) % 36) / 36;
      const x = eyeX + dir * (2 + t * 13);
      const y = eyeY - Math.sin(Math.min(1, t * 2.2) * Math.PI) * 4 + t * t * (floor - eyeY);
      if (y > floor) continue;
      ctx.fillStyle = '#103870';
      ctx.fillRect(Math.round(x) - 1, Math.round(y), 1, 2);
      ctx.fillStyle = i & 1 ? '#58d8f8' : '#b8f0f8';
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
    // Salpicadura en el piso.
    const sp = (m.frame >> 2) & 1;
    const px = eyeX + dir * 15;
    ctx.fillStyle = '#58d8f8';
    ctx.fillRect(Math.round(px - 2 - sp), Math.round(floor - sp), 1, 1);
    ctx.fillRect(Math.round(px + 2 + sp), Math.round(floor - sp), 1, 1);
    ctx.fillRect(Math.round(px - 1), Math.round(floor), 3, 1);
  }
}

const xrayCache = new WeakMap<Img, Img>();
/** Versión "rayos X" de un dibujo: lo oscuro (contorno, pelo) blanco brillante, lo claro azul muy oscuro. */
function xray(img: Img): Img {
  let c = xrayCache.get(img);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    const l = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
    const [r, gg, b] = l < 70 ? [248, 248, 248] : l < 150 ? [248, 216, 0] : [16, 16, 64];
    d.data[i] = r;
    d.data[i + 1] = gg;
    d.data[i + 2] = b;
  }
  g.putImageData(d, 0, 0);
  xrayCache.set(img, c);
  return c;
}

function drawHud(ctx: CanvasRenderingContext2D, m: Match): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, VIEW_H, VIEW_W, SCREEN_H - VIEW_H);
  const box = (x: number, w: number) => {
    ctx.fillStyle = HUD_BG;
    ctx.fillRect(x, VIEW_H + 3, w, 58);
    ctx.strokeStyle = HUD_LINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, VIEW_H + 3.5, w - 1, 57);
  };
  box(2, 86);
  box(92, 72);
  box(168, 86);
  for (const t of [0, 1] as const) {
    const x0 = t === 0 ? 6 : 171;
    const info = m.teams[t];
    drawText(ctx, info.name, x0, VIEW_H + 7, '#f8f8f8');
    const cap = m.players.find((p) => p.team === t && p.captain)!;
    // Cara del capitán entera, sobre el color de la camiseta.
    ctx.fillStyle = KITS[info.shirt];
    ctx.fillRect(x0, VIEW_H + 15, 24, 26);
    const face = portrait(m, cap);
    ctx.drawImage(face, x0 + 12 - Math.floor(face.width / 2), VIEW_H + 40 - face.height);
    ctx.strokeStyle = '#f8f8f8';
    ctx.strokeRect(x0 + 0.5, VIEW_H + 15.5, 23, 25);
    // Hasta 9 letras entran al lado de la cara.
    drawText(ctx, cap.name.slice(0, 9), x0 + 27, VIEW_H + 17, '#f8f8f8');
    drawText(ctx, `${cap.pos} ${cap.number}`, x0 + 27, VIEW_H + 26, '#58d8f8');
    drawText(ctx, String(m.score[t]), x0 + 44, VIEW_H + 35, '#f8b800', 2);
    const full = !!cap.play && m.charge[t] >= 100;
    if (cap.play) {
      // Barra del especial de juego, debajo de la cara; parpadea cuando está llena.
      ctx.fillStyle = '#000000';
      ctx.fillRect(x0, VIEW_H + 43, 24, 5);
      ctx.fillStyle = full ? (Math.floor(m.frame / 8) % 2 ? '#f8f800' : '#f83800') : '#58d8f8';
      ctx.fillRect(x0 + 1, VIEW_H + 44, Math.round((22 * m.charge[t]) / 100), 3);
    }
    const owner = m.ball.owner >= 0 ? m.players[m.ball.owner] : null;
    if (full && Math.floor(m.frame / 40) % 2 === 0) drawText(ctx, PLAY_SPECIALS[cap.play].name, x0, VIEW_H + 51, '#f8f800');
    else if (owner && owner.team === t) drawText(ctx, owner.name.slice(0, 13), x0, VIEW_H + 51, '#f8f8f8');
  }
  // Reloj y minimapa.
  const secs = clockSeconds(m);
  const clock = m.phase === 'end' ? 'FIN' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  drawText(ctx, clock, 128 - Math.floor(textWidth(clock) / 2), VIEW_H + 7, '#f8f8f8');
  drawText(ctx, m.half === 1 ? '1T' : '2T', 96, VIEW_H + 7, '#58d8f8');
  const mx = 98;
  const my = VIEW_H + 20;
  const mw = 60;
  const mh = 36;
  ctx.fillStyle = '#e0a838';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#f8f8f8';
  ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
  ctx.beginPath();
  ctx.moveTo(mx + mw / 2 + 0.5, my);
  ctx.lineTo(mx + mw / 2 + 0.5, my + mh);
  ctx.stroke();
  const map = (x: number, y: number): [number, number] => [
    mx + ((x - FIELD.goalL) / (FIELD.goalR - FIELD.goalL)) * mw,
    my + ((y - FIELD.top) / (FIELD.bottom - FIELD.top)) * mh,
  ];
  for (const p of m.players) {
    const [x, y] = map(p.x, p.y);
    ctx.fillStyle = KITS[m.teams[p.team].shirt];
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
  const [bx, by] = map(m.ball.x, m.ball.y);
  ctx.fillStyle = Math.floor(m.frame / 8) % 2 ? '#f8f8f8' : '#000000';
  ctx.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3);
}
