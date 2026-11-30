// Paleta de 16 colores propios, de tono parecido a los 8 bits de la época.
export const PALETTE: string[] = [
  '#000000', '#ffffff', '#f8b878', '#e45c10',
  '#3cbcfc', '#0058f8', '#00a800', '#005800',
  '#fcfcfc', '#bcbcbc', '#747474', '#b80000',
  '#f83800', '#fce0a8', '#6888fc', '#58d854',
];

// Cada equipo usa 4 colores: 0 contorno, 1 piel, 2 camiseta, 3 short y botines.
export function teamKit(team: 0 | 1): string[] {
  return team === 0
    ? [PALETTE[0], PALETTE[2], PALETTE[5], PALETTE[1]]
    : [PALETTE[0], PALETTE[2], PALETTE[11], PALETTE[8]];
}
