import type { InputFrame } from '../engine/types';

// Mapeo: flechas = dirección; A = pase; B = tiro; S = barrida; Espacio = salto; L = cambio.
export function mapKeys(keys: Set<string>): InputFrame {
  const dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
  const dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
  return {
    dx: dx as -1 | 0 | 1,
    dy: dy as -1 | 0 | 1,
    pass: keys.has('KeyA'),
    shoot: keys.has('KeyB'),
    slide: keys.has('KeyS'),
    jump: keys.has('Space'),
    switchPlayer: keys.has('KeyL'),
  };
}

export const keyboardKeys = new Set<string>();

export function installKeyboard(): () => void {
  const down = (e: KeyboardEvent) => keyboardKeys.add(e.code);
  const up = (e: KeyboardEvent) => keyboardKeys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
