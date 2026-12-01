import type { Match } from './types';

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);

/** Generador pseudoaleatorio determinista guardado en el partido (mulberry32). */
export function rand(m: Match): number {
  m.seed = (m.seed + 0x6d2b79f5) | 0;
  let t = m.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function chance(m: Match, p: number): boolean {
  return rand(m) < p;
}
