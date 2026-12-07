import type { Buttons } from '../engine/types';

// Teclado: flechas o WASD = cruceta; X o K = A (pase); Z o J = B (tiro); Espacio = A+B (salto).
const MAP: Record<string, keyof Buttons | 'jump'> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  KeyX: 'a', KeyK: 'a', KeyZ: 'b', KeyJ: 'b', Space: 'jump',
};

const held = new Set<string>();
const touch = new Set<string>();

const pressedAt = new Map<string, number>();
const MIN_PRESS_MS = 50; // un toque muy corto igual dura unos cuadros

export function setTouch(name: string, down: boolean): void {
  if (down) {
    touch.add(name);
    pressedAt.set(name, performance.now());
    return;
  }
  const left = MIN_PRESS_MS - (performance.now() - (pressedAt.get(name) ?? 0));
  if (left > 0) setTimeout(() => touch.delete(name), left);
  else touch.delete(name);
}

export function clearTouch(prefix: string): void {
  for (const k of [...touch]) if (k.startsWith(prefix)) touch.delete(k);
}

/** Traduce teclas y toques a botones de la cruceta y A/B. */
export function buttonsFrom(keys: Iterable<string>): Buttons {
  const b: Buttons = { left: false, right: false, up: false, down: false, a: false, b: false };
  for (const k of keys) {
    const v = MAP[k] ?? (k.startsWith('t:') ? (k.slice(2) as keyof Buttons | 'jump') : undefined);
    if (!v) continue;
    if (v === 'jump') {
      b.a = true;
      b.b = true;
    } else b[v] = true;
  }
  return b;
}

export function readButtons(): Buttons {
  return buttonsFrom([...held, ...touch]);
}

export function installKeyboard(onAny: () => void): () => void {
  const down = (e: KeyboardEvent) => {
    if (MAP[e.code] || e.code === 'Enter') e.preventDefault();
    if (!held.has(e.code)) downAt.set(e.code, performance.now());
    held.add(e.code);
    onAny();
  };
  const downAt = new Map<string, number>();
  const up = (e: KeyboardEvent) => {
    // Un toque muy corto igual dura unos cuadros, para que el juego lo vea.
    const left = MIN_PRESS_MS - (performance.now() - (downAt.get(e.code) ?? 0));
    if (left > 0) setTimeout(() => held.delete(e.code), left);
    else held.delete(e.code);
  };
  const blur = () => held.clear();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}
