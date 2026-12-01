import { toMatch } from './nav3.mjs';
export { BTN } from './emu.mjs';
export const T = { xs: 0x301, xl: 0x314, xh: 0x327, ys: 0x33a, yl: 0x34d, yh: 0x360, zs: 0x373, zl: 0x386, zh: 0x399 };
export function obj(e, i) {
  const r = (b) => e.ram(b + i);
  const s8 = (v) => v > 127 ? v - 256 : v;
  return {
    x: r(T.xl) + 256 * r(T.xh) + r(T.xs) / 256,
    y: r(T.yl) + 256 * r(T.yh) + r(T.ys) / 256,
    z: r(T.zl) + 256 * s8(r(T.zh)) + r(T.zs) / 256,
  };
}
export function start(rom) { return toMatch(rom); }
export function place(e, i, x, y) {
  const m = e.nes.cpu.mem;
  m[T.xl + i] = x & 255; m[T.xh + i] = x >> 8; m[T.xs + i] = 0;
  m[T.yl + i] = y & 255; m[T.yh + i] = y >> 8; m[T.ys + i] = 0;
}
