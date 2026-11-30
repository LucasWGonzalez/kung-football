import type { InputFrame } from '../engine/types';
import { keyboardKeys, mapKeys } from './keyboard';
import { touchKeys } from './touch';

export { installKeyboard } from './keyboard';
export { setTouchKey } from './touch';

export function readInput(): InputFrame {
  return mapKeys(new Set([...keyboardKeys, ...touchKeys]));
}
