import type { SpriteFrame } from './sprites';

// Dibuja cada píxel como un cuadrado de 1 unidad; el llamador escala el contexto.
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  frame: SpriteFrame,
  x: number,
  y: number,
  flip: boolean,
  palette: string[],
): void {
  const w = frame[0].length;
  frame.forEach((row, r) => {
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const col = flip ? w - 1 - c : c;
      ctx.fillStyle = palette[Number(ch)];
      ctx.fillRect(x + col, y + r, 1, 1);
    }
  });
}
