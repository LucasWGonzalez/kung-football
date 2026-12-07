// Movimientos de los jugadores de la lámina v0.9 de Lucas.
// La cabeza es la de su dibujo, tal cual; el cuerpo de cada pose se dibuja con su estilo:
// contorno negro grueso, sombra abajo a la derecha, puños grandes y botines grises.
import type { LaminaSprite } from './lamina-data';

/** Colores del equipo como en la lámina. */
export interface Kit {
  shirt: string;
  trim: string;
  pattern: 'plain' | 'band' | 'sash' | 'stripes' | 'halves' | 'vee';
  shorts: string;
}

export const GK_KIT: Kit = { shirt: '#f87502', trim: '#f87502', pattern: 'plain', shorts: '#0a0a0a' };

export const KITS_V09: Record<string, Kit> = {
  ribera: { shirt: '#073a8a', trim: '#f0d604', pattern: 'band', shorts: '#073a8a' },
  nunez: { shirt: '#eeedec', trim: '#e81315', pattern: 'sash', shorts: '#0a0a0a' },
  indep: { shirt: '#fa100e', trim: '#fa100e', pattern: 'plain', shorts: '#0a0a0a' },
  racing: { shirt: '#f2f1f1', trim: '#55afe5', pattern: 'stripes', shorts: '#0a0a0a' },
  sanlorenzo: { shirt: '#122b52', trim: '#cf2325', pattern: 'stripes', shorts: '#0a0a0a' },
  huracan: { shirt: '#f4f4f3', trim: '#c0221f', pattern: 'vee', shorts: '#0a0a0a' },
  estudiantes: { shirt: '#f7f6f6', trim: '#de140e', pattern: 'stripes', shorts: '#0a0a0a' },
  gimnasia: { shirt: '#f8f7f7', trim: '#12223f', pattern: 'band', shorts: '#0a0a0a' },
  velez: { shirt: '#faf9f9', trim: '#0148ce', pattern: 'vee', shorts: '#0a0a0a' },
  newells: { shirt: '#dd110d', trim: '#141414', pattern: 'halves', shorts: '#0a0a0a' },
  central: { shirt: '#f1dc12', trim: '#022f86', pattern: 'stripes', shorts: '#0a0a0a' },
  argentinos: { shirt: '#dd1d19', trim: '#f2f2f2', pattern: 'sash', shorts: '#0a0a0a' },
  talleres: { shirt: '#eaecf2', trim: '#181e4e', pattern: 'stripes', shorts: '#0a0a0a' },
  belgrano: { shirt: '#73d4fc', trim: '#73d4fc', pattern: 'plain', shorts: '#0a0a0a' },
  lanus: { shirt: '#851630', trim: '#851630', pattern: 'plain', shorts: '#0a0a0a' },
  banfield: { shirt: '#f1f5f5', trim: '#058135', pattern: 'stripes', shorts: '#0a0a0a' },
  ferro: { shirt: '#029220', trim: '#029220', pattern: 'plain', shorts: '#0a0a0a' },
  platense: { shirt: '#fdffff', trim: '#533313', pattern: 'band', shorts: '#0a0a0a' },
};

// Códigos de color del cuerpo.
const O = 1; // contorno
const SK = 2; // piel
const SKD = 3; // piel en sombra
const SH = 4; // camiseta
const SHD = 5; // camiseta en sombra
const TR = 6; // detalle de la camiseta
const PA = 7; // pantalón
const SO = 8; // botín
const SOL = 9; // brillo del botín
const GL = 10; // guante
const GLD = 11;

type P = [number, number];

export class Canvas {
  px: (string | null)[];
  code: Uint8Array;
  constructor(public w: number, public h: number) {
    this.px = new Array(w * h).fill(null);
    this.code = new Uint8Array(w * h);
  }
  set(x: number, y: number, c: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.code[y * this.w + x] = c;
    this.px[y * this.w + x] = null;
  }
  get(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.code[y * this.w + x];
  }
  /** Un dibujo ya coloreado (la cabeza de la lámina). */
  putRGB(x: number, y: number, col: string): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.code[y * this.w + x] = 255;
    this.px[y * this.w + x] = col;
  }
}

/** Disco relleno. */
function disc(c: Canvas, cx: number, cy: number, r: number, code: number): void {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3) c.set(x, y, code);
}
/** Trazo grueso de a hacia b. */
function stroke(c: Canvas, a: P, b: P, r: number, code: number): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
  for (let i = 0; i <= n; i++) disc(c, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, r, code);
}
/** Forma con contorno: primero el negro un píxel más grande, después el relleno. */
function limb(c: Canvas, pts: P[], r: number, code: number): void {
  for (let i = 0; i + 1 < pts.length; i++) stroke(c, pts[i], pts[i + 1], r + 1, O);
  for (let i = 0; i + 1 < pts.length; i++) stroke(c, pts[i], pts[i + 1], r, code);
}
function blob(c: Canvas, cx: number, cy: number, r: number, code: number): void {
  disc(c, cx, cy, r + 1, O);
  disc(c, cx, cy, r, code);
}
function box(c: Canvas, x0: number, y0: number, x1: number, y1: number, code: number, lean = 0): void {
  for (let y = y0 - 1; y <= y1 + 1; y++) {
    const s = Math.round(((y - y0) / Math.max(1, y1 - y0)) * lean);
    for (let x = x0 - 1; x <= x1 + 1; x++) c.set(x - s, y, O);
  }
  for (let y = y0; y <= y1; y++) {
    const s = Math.round(((y - y0) / Math.max(1, y1 - y0)) * lean);
    for (let x = x0; x <= x1; x++) c.set(x - s, y, code);
  }
}
/** Botín gris con brillo, apuntando hacia dir. */
function shoe(c: Canvas, x: number, y: number, dir = 1): void {
  for (let i = -2; i <= 4; i++) for (let j = -1; j <= 1; j++) c.set(x + i * dir, y + j, O);
  for (let i = -1; i <= 3; i++) c.set(x + i * dir, y, SO);
  c.set(x + 1 * dir, y, SOL);
}

/** Pierna: muslo y canilla de piel, botín. */
function leg(c: Canvas, hip: P, knee: P, foot: P, dir = 1): void {
  limb(c, [hip, knee, foot], 1.9, SK);
  shoe(c, foot[0], foot[1] + 1, dir);
}
/** Brazo: manga de camiseta, antebrazo y puño grande. */
function arm(c: Canvas, sh: P, hand: P, glove: boolean): void {
  const mid: P = [(sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2];
  limb(c, [sh, mid], 2.2, SH);
  limb(c, [mid, hand], 1.6, SK);
  blob(c, hand[0], hand[1], 2.6, glove ? GL : SK);
}
/** Torso con el dibujo de la camiseta. */
function torso(c: Canvas, x0: number, y0: number, x1: number, y1: number, lean: number, kit: Kit, gk: boolean): void {
  box(c, x0, y0, x1, y1, SH, lean);
  if (gk) return;
  const W = x1 - x0;
  for (let y = y0; y <= y1; y++) {
    const s = Math.round(((y - y0) / Math.max(1, y1 - y0)) * lean);
    for (let x = x0; x <= x1; x++) {
      const u = x - x0;
      const v = y - y0;
      let t = false;
      if (kit.pattern === 'band') t = v >= 3 && v <= 4;
      if (kit.pattern === 'stripes') t = u % 3 === 1;
      if (kit.pattern === 'halves') t = u > W / 2;
      if (kit.pattern === 'sash') t = Math.abs(u - (v * W) / (y1 - y0) - 1) <= 1.2;
      if (kit.pattern === 'vee') t = v <= 3 && (Math.abs(u - W / 2) === 3 - v || Math.abs(u - W / 2) === 4 - v);
      if (t) c.set(x - s, y, TR);
    }
  }
}

/** Sombra abajo a la derecha de cada zona (luz de arriba a la izquierda, como en la lámina). */
function shade(c: Canvas): void {
  const pairs: [number, number][] = [[SK, SKD], [SH, SHD], [GL, GLD]];
  const out = new Uint8Array(c.code);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const v = c.code[y * c.w + x];
      const pair = pairs.find((p) => p[0] === v);
      if (!pair) continue;
      if (c.get(x + 1, y) === O || c.get(x, y + 1) === O) out[y * c.w + x] = pair[1];
    }
  c.code.set(out);
}

/** Piel del jugador: el tono claro más usado en la cara de su dibujo. */
function skinOf(s: LaminaSprite): string {
  const count = new Map<string, number>();
  for (let y = 8; y < HEAD_ROWS; y++)
    for (let x = 0; x < s.w; x++) {
      const v = s.px.charCodeAt(y * s.w + x) - 48;
      if (!v) continue;
      const hex = s.pal[v - 1];
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      if (r > 170 && r > g && g > b && r - b > 60) count.set(hex, (count.get(hex) ?? 0) + 1);
    }
  let best = '#f9cb84';
  let n = 0;
  for (const [k, v] of count) if (v > n) [best, n] = [k, v];
  return best;
}

function darken(hex: string, f: number): string {
  const n = (i: number) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f);
  return '#' + [n(1), n(3), n(5)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Cabeza de la lámina: filas de arriba hasta el mentón. */
export const HEAD_ROWS = 15;
function head(c: Canvas, s: LaminaSprite, ox: number, oy: number, rot = 0): void {
  for (let y = 0; y < HEAD_ROWS; y++)
    for (let x = 0; x < s.w; x++) {
      const v = s.px.charCodeAt(y * s.w + x) - 48;
      if (!v) continue;
      // rot 1: girada 90° (acostado mirando arriba).
      const [X, Y] = rot === 1 ? [ox + y, oy + (s.w - 1 - x)] : rot === -1 ? [ox + (HEAD_ROWS - 1 - y), oy + x] : [ox + x, oy + y];
      c.putRGB(X, Y, s.pal[v - 1]);
    }
}

export interface PoseDef {
  w: number;
  h: number;
  head: [number, number, number?]; // x, y, giro
  torso: [number, number, number, number, number]; // x0, y0, x1, y1, inclinación
  back: { arm: [P, P]; leg: [P, P, P] };
  front: { arm: [P, P]; leg: [P, P, P] };
  armsOverHead?: boolean;
}

// Poses en un cuadro de 32×32 mirando a la derecha (el piso es la fila 31); la cabeza mide 24 de ancho.
export const POSE_DEFS: Record<string, PoseDef> = {
  runA: {
    w: 32, h: 32, head: [5, 0],
    torso: [9, 14, 21, 22, -1],
    back: { arm: [[10, 16], [5, 21]], leg: [[11, 24], [7, 27], [4, 29]] },
    front: { arm: [[19, 17], [25, 20]], leg: [[18, 24], [23, 26], [24, 29]] },
  },
  runB: {
    w: 32, h: 32, head: [5, 1],
    torso: [9, 15, 21, 23, -1],
    back: { arm: [[10, 17], [13, 23]], leg: [[12, 25], [15, 28], [13, 29]] },
    front: { arm: [[19, 17], [24, 21]], leg: [[17, 25], [19, 27], [21, 27]] },
  },
  kick: {
    w: 32, h: 32, head: [2, 1],
    torso: [8, 15, 20, 23, 1],
    back: { arm: [[9, 17], [3, 14]], leg: [[11, 25], [11, 28], [10, 29]] },
    front: { arm: [[18, 18], [21, 23]], leg: [[17, 25], [23, 25], [27, 23]] },
  },
  jump: {
    w: 32, h: 32, head: [4, 0],
    torso: [9, 14, 21, 22, 0],
    back: { arm: [[10, 16], [5, 9]], leg: [[11, 24], [8, 26], [7, 24]] },
    front: { arm: [[19, 16], [25, 9]], leg: [[18, 24], [22, 26], [20, 28]] },
    armsOverHead: true,
  },
  header: {
    w: 32, h: 32, head: [7, 1],
    torso: [9, 15, 21, 23, -2],
    back: { arm: [[10, 17], [4, 19]], leg: [[11, 25], [7, 27], [4, 26]] },
    front: { arm: [[19, 17], [15, 22]], leg: [[18, 25], [15, 28], [12, 28]] },
  },
  celebrate: {
    w: 32, h: 32, head: [4, 2],
    torso: [9, 16, 21, 24, 0],
    back: { arm: [[10, 17], [6, 5]], leg: [[11, 26], [9, 28], [8, 29]] },
    front: { arm: [[19, 17], [24, 5]], leg: [[18, 26], [20, 28], [21, 29]] },
    armsOverHead: true,
  },
  tackle: {
    w: 32, h: 32, head: [7, 3],
    torso: [10, 16, 22, 24, -3],
    back: { arm: [[11, 18], [6, 22]], leg: [[12, 26], [8, 28], [5, 29]] },
    front: { arm: [[20, 18], [21, 23]], leg: [[19, 26], [22, 28], [23, 29]] },
  },
  hold: {
    w: 32, h: 32, head: [3, 1],
    torso: [8, 15, 20, 23, 0],
    back: { arm: [[9, 18], [19, 22]], leg: [[10, 25], [8, 28], [7, 29]] },
    front: { arm: [[18, 18], [24, 22]], leg: [[17, 25], [19, 28], [20, 29]] },
  },
  // Acostados en un cuadro de 40×28.
  slide: {
    w: 40, h: 28, head: [0, 6],
    torso: [10, 17, 19, 23, 3],
    back: { arm: [[11, 19], [6, 25]], leg: [[18, 24], [24, 26], [29, 25]] },
    front: { arm: [[16, 19], [20, 17]], leg: [[19, 23], [27, 23], [35, 22]] },
  },
  fall: {
    w: 40, h: 28, head: [16, 4],
    torso: [9, 16, 22, 23, 0],
    back: { arm: [[19, 17], [28, 14]], leg: [[9, 21], [4, 17], [2, 15]] },
    front: { arm: [[19, 23], [26, 25]], leg: [[9, 22], [3, 23], [1, 24]] },
  },
  down: {
    w: 40, h: 28, head: [16, 8],
    torso: [9, 18, 22, 25, 0],
    back: { arm: [[19, 19], [27, 22]], leg: [[9, 23], [4, 23], [1, 25]] },
    front: { arm: [[19, 25], [26, 26]], leg: [[9, 25], [4, 26], [2, 26]] },
  },
  dive: {
    w: 40, h: 28, head: [16, 4],
    torso: [7, 14, 20, 21, 0],
    back: { arm: [[19, 15], [33, 10]], leg: [[8, 19], [4, 18], [1, 16]] },
    front: { arm: [[19, 20], [35, 14]], leg: [[8, 20], [4, 21], [1, 21]] },
  },
};

/** Arma una pose del jugador; devuelve los colores por píxel (null = transparente). */
export function buildPose(s: LaminaSprite, pose: string, kit: Kit, gk: boolean): Canvas {
  const p = POSE_DEFS[pose];
  const c = new Canvas(p.w, p.h);
  const k = gk ? GK_KIT : kit;
  const glove = gk;
  const [x0, y0, x1, y1, lean] = p.torso;
  const dir = p.w > 32 && pose !== 'slide' ? -1 : 1;
  leg(c, ...p.back.leg, dir);
  arm(c, ...p.back.arm, glove);
  torso(c, x0, y0, x1, y1, lean, k, gk);
  box(c, x0 - (lean > 0 ? lean : 0), y1 + 1, x1 - (lean > 0 ? lean : 0), y1 + 3, PA);
  leg(c, ...p.front.leg, dir);
  if (!p.armsOverHead) {
    head(c, s, p.head[0], p.head[1], p.head[2] ?? 0);
    arm(c, ...p.front.arm, glove);
  } else {
    arm(c, ...p.front.arm, glove);
    head(c, s, p.head[0], p.head[1], p.head[2] ?? 0);
  }
  shade(c);
  const skin = skinOf(s);
  const col: Record<number, string> = {
    [O]: '#050505', [SK]: skin, [SKD]: darken(skin, 0.82), [SH]: k.shirt, [SHD]: darken(k.shirt, 0.72), [TR]: k.trim,
    [PA]: k.shorts, [SO]: '#48484c', [SOL]: '#8c8c90', [GL]: '#f8f7f7', [GLD]: '#bdbdbd',
  };
  for (let i = 0; i < c.code.length; i++) if (c.code[i] && c.code[i] !== 255) c.px[i] = col[c.code[i]];
  return c;
}
