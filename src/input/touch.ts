// Los controles táctiles se suman al mismo conjunto de teclas que el teclado.
export const touchKeys = new Set<string>();

export function setTouchKey(code: string, down: boolean): void {
  if (down) touchKeys.add(code);
  else touchKeys.delete(code);
}
