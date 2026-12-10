// Jugadores dibujados por Lucas en su lámina, llevados a las poses del juego.
// Parado es su dibujo tal cual; las demás poses (render/poses.ts) usan su cabeza con cuerpos en su estilo.
import type { PoseKey } from './sprites';
import { buildPose, KITS_V09 } from './poses';
import { type LaminaSprite } from './lamina-data';
import { faceSprite } from './rostros';
import { reviewedAnimatedPose } from './pose-head';
import { masterSpecialSprite, MASTER_SPECIALS, type MasterSpecial } from './master-sprites';
import { POSES_DATA } from './lamina-poses-data';

export type Img = HTMLCanvasElement;

export function laminaFor(teamId: string | undefined, pos: string): LaminaSprite | null {
  return teamId ? faceSprite(`${teamId}:${pos}`) : null;
}

/** Píxel (índice de paleta) del dibujo de la lámina, 0 = transparente. */
function at(s: LaminaSprite, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return 0;
  return s.px.charCodeAt(y * s.w + x) - 48;
}

/** Poses de los 18 equipos (clave "equipo:puesto:pose"): Boca dibujada por Lucas; el resto, cuerpo de Boca + colores del club + cabeza de cada jugador. */
export const LAMINA_POSES: Record<string, LaminaSprite> = POSES_DATA;

/** Poses cuyo dibujo ya trae la pelota a los pies o en las manos: el juego no dibuja la suya encima. */
export const POSES_WITH_BALL = new Set(['onball', 'dribble', 'hold']);
export const hasOwnPose = (teamId: string | undefined, pos: string, pose: string) => !!teamId && (MASTER_SPECIALS.includes(pose as MasterSpecial) || !!LAMINA_POSES[`${teamId}:${pos}:${pose}`]);

/**
 * Mientras una pose no tenga su dibujo, se muestra el dibujo parado de la lámina transformado:
 * giro en cuartos de vuelta (horario), espejado y salto en píxeles. Así ninguna jugada se ve rota.
 */
const FALLBACK: Partial<Record<PoseKey, { turn?: number; mirror?: boolean; bob?: number }>> = {
  runA: { bob: 1 },
  walkA: { bob: 1 },
  celebrate2: { bob: 3 },
  jumpUp: { bob: 1 },
  tornadoB: { mirror: true },
  flip: { turn: 2 }, // chilena: cabeza abajo
  diveHeader: { turn: 1 }, // palomita: acostado, la cabeza adelante
  dropkick: { turn: 3 },
  dive: { turn: 1 },
  slide: { turn: 3 },
  fall: { turn: 3 },
  down: { turn: 3 },
  electro: { bob: 1 },
};

/**
 * Fallback corporal compartido para las poses que todavía no tienen una lámina dibujada.
 * Conserva la cabeza de cada futbolista y utiliza exactamente el mismo esqueleto
 * corporal para los 90 jugadores; únicamente cambian rostro, piel y uniforme.
 * Las poses definitivas de LAMINA_POSES siempre tienen prioridad.
 */
export const MASTER_BODY_FALLBACK: Partial<Record<PoseKey, string>> = {
  walkA: 'runA', walkB: 'runB', runA: 'runA', runB: 'runB',
  jumpUp: 'jump', jump: 'jump', kick: 'kick', volley: 'kick', header: 'header',
  slide: 'slide', tackle: 'tackle', fall: 'fall', down: 'down', dive: 'dive',
  celebrate: 'celebrate', celebrate2: 'celebrate', hold: 'hold',
  throw: 'hold', throwin: 'hold', gkjump: 'jump', punch: 'hold',
  electro: 'fall', // mismo cuerpo golpeado; efecto de rayos X lo aplica la escena
};

/** Dibuja sprites maestros sin reescalado ni interpolación: 1 píxel = 1 píxel. */
function paintSprite(src: LaminaSprite, flip: boolean, spin: number): Img {
  const turn=((spin%4)+4)%4;
  const side=turn%2===1;
  const W=side?src.h:src.w;
  const H=(side?src.w:src.h)+3;
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d')!;
  for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){
    const v=src.px.charCodeAt(y*src.w+x)-48;
    if(!v)continue;
    let X=x,Y=y;
    if(turn===1)[X,Y]=[src.h-1-y,x];
    if(turn===2)[X,Y]=[src.w-1-x,src.h-1-y];
    if(turn===3)[X,Y]=[y,src.w-1-x];
    if(flip)X=W-1-X;
    ctx.fillStyle=src.pal[v-1];
    ctx.fillRect(X,Y+3,1,1);
  }
  return canvas;
}

/**
 * Equivalencias visuales de último recurso, SIEMPRE del mismo futbolista.
 * Es preferible una pose semejante con la cabeza CORRECTA a usar el cuerpo
 * parado girado o el pelo de un compañero. En el laboratorio se identifican
 * como "pose sustituta" y no se marcan como arte maestro definitivo.
 */
export const SAME_PLAYER_POSE_ALIASES: Partial<Record<PoseKey, PoseKey>> = {
  crouch: 'dribble', flip: 'tornadoB', tornadoA: 'tornadoB',
  slide: 'tackle', throwin: 'header', hold: 'onball',
  throw: 'kick', dive: 'diveHeader', gkjump: 'jump',
  punch: 'header', celebrate2: 'celebrate',
};

/** Dibuja el jugador en una pose, mirando a la derecha (o espejado). `spin` agrega cuartos de vuelta (rodar). */
export function laminaCanvas(s: LaminaSprite, pose: PoseKey, flip: boolean, teamId = '', gk = false, key = '', spin = 0, frame = 0): Img {
  // Las reacciones son dibujos autónomos del cuerpo maestro, NO caídas
  // inventadas girando el sprite parado. La silueta electrocutada incluye
  // desde el atlas los huesos, ojos caricaturescos y relámpagos.
  const special = MASTER_SPECIALS.includes(pose as MasterSpecial);
  const original = key ? LAMINA_POSES[`${key}:${pose}`] : undefined;
  const substitute = !original && key ? SAME_PLAYER_POSE_ALIASES[pose] : undefined;
  const own = special ? undefined : (original ?? (substitute ? LAMINA_POSES[`${key}:${substitute}`] : undefined));
  if (special) {
    const kit = KITS_V09[teamId] ?? KITS_V09.ribera;
    const art = masterSpecialSprite(s, key || teamId + ':unknown', pose as MasterSpecial, kit, gk, frame);
    return paintSprite(art, flip, spin);
  }
  // No usar el personaje parado, girado, si existe una pose corporal común auténtica.
  // La composición se hace con la cabeza revisada de cada jugador.
  const masterPose = !own ? MASTER_BODY_FALLBACK[pose] : undefined;
  if (masterPose) {
    const kit = KITS_V09[teamId] ?? KITS_V09.ribera;
    const common = buildPose(s, masterPose, kit, gk);
    const turn = ((spin % 4) + 4) % 4;
    const mir = flip;
    const side = turn % 2 === 1;
    const W = side ? common.h : common.w;
    const H = (side ? common.w : common.h) + 3;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    for (let y = 0; y < common.h; y++)
      for (let x = 0; x < common.w; x++) {
        const col = common.px[y * common.w + x];
        if (!col) continue;
        let X = x, Y = y;
        if (turn === 1) [X, Y] = [common.h - 1 - y, x];
        else if (turn === 2) [X, Y] = [common.w - 1 - x, common.h - 1 - y];
        else if (turn === 3) [X, Y] = [y, common.w - 1 - x];
        if (mir) X = W - 1 - X;
        ctx.fillStyle = col;
        ctx.fillRect(X, Y + 3, 1, 1);
      }
    return c;
  }
  // Los cuadros ya dibujados mantienen su humor y postura originales; solo
  // sus píxeles de cabello/cara revisados se trasladan a la cabeza detectada.
  const src = own && key ? reviewedAnimatedPose(key, own) : own ?? s;
  const fb = original ? {} : own && substitute ? (
    pose === 'flip' ? { turn: 2 } :
    pose === 'tornadoA' ? { mirror: true } : {}
  ) : (FALLBACK[pose] ?? {});
  const turn = ((fb.turn ?? 0) + spin) % 4;
  const mir = flip !== !!fb.mirror;
  const bob = fb.bob ?? 0;
  const side = turn % 2 === 1;
  const W = side ? src.h : src.w;
  const H = (side ? src.w : src.h) + 3;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const v = at(src, x, y);
      if (!v) continue;
      // Cuartos de vuelta exactos: los píxeles no se deforman.
      let X = x;
      let Y = y;
      if (turn === 1) [X, Y] = [src.h - 1 - y, x];
      else if (turn === 2) [X, Y] = [src.w - 1 - x, src.h - 1 - y];
      else if (turn === 3) [X, Y] = [y, src.w - 1 - x];
      if (mir) X = W - 1 - X;
      ctx.fillStyle = src.pal[v - 1];
      ctx.fillRect(X, Y + 3 - bob, 1, 1);
    }
  return c;
}

function mirror(src: Img): Img {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

/** Cara para el panel: la cabeza entera (pelo, cara y cuello), centrada en la cabeza del dibujo. */
export function laminaFace(s: LaminaSprite, rows = 22, width = 20): Img {
  let y0 = 0;
  while (y0 < s.h && ![...Array(s.w).keys()].some((x) => at(s, x, y0))) y0++;
  // Ancho de la cabeza: columnas ocupadas en las primeras 14 filas desde el pelo.
  let x0 = s.w;
  let x1 = 0;
  for (let y = y0; y < Math.min(s.h, y0 + 14); y++)
    for (let x = 0; x < s.w; x++)
      if (at(s, x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
  const ox = Math.round((x0 + x1 + 1) / 2 - width / 2);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = rows;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < width; x++) {
      const v = at(s, x + ox, y + y0 - 1);
      if (!v) continue;
      ctx.fillStyle = s.pal[v - 1];
      ctx.fillRect(x, y, 1, 1);
    }
  return c;
}
