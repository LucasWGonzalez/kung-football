// Colores propios con el tono limitado de la NES.
export const SKINS = ['#f8b888', '#e09058', '#a85c30'];
export const HAIRS = ['#402010', '#c86c18', '#101010'];
export const KITS = ['#e40028', '#f8f8f8', '#2050e0', '#181818', '#f8b800', '#40c040'];

// Cancha de tierra, uno de los terrenos de Goal 3 (tonos propios).
export const GRASS = [
  [0xe0, 0x98, 0x38],
  [0xd8, 0x88, 0x30],
  [0xa8, 0x58, 0x18],
  [0xf8, 0xc8, 0x70],
] as const;
export const LINE = [0xf8, 0xe0, 0xa8] as const;
export const OUTSIDE = [0xd0, 0x80, 0x28] as const;
export const CROWD = [
  [0xe0, 0x50, 0x30],
  [0xf8, 0xd0, 0x80],
  [0x30, 0x50, 0xc0],
  [0xf0, 0xf0, 0xf0],
  [0x70, 0x30, 0x80],
] as const;
export const WALL = [0x30, 0x30, 0x50] as const;
export const HUD_BG = '#0c1c58';
export const HUD_LINE = '#f8f8f8';
