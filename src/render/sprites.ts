// Sprites 8×12. '.' es transparente; los dígitos 0–3 son índices de la paleta del equipo.
export type SpriteFrame = string[];

const RUN_A_LEGS = ['..0330..', '.03..30.', '.03..30.', '0.....0.'];
const RUN_B_LEGS = ['..0330..', '..0330..', '..0..0..', '..0..0..'];
const TOP = [
  '...00...',
  '..0110..',
  '..0110..',
  '...00...',
  '..0220..',
  '.022220.',
  '.022220.',
  '..0220..',
];

export const SPRITES: Record<'runA' | 'runB' | 'idle' | 'kick' | 'fall', SpriteFrame> = {
  runA: [...TOP, ...RUN_A_LEGS],
  runB: [...TOP, ...RUN_B_LEGS],
  idle: [...TOP, '..0330..', '.03..30.', '.03..30.', '.03..30.'],
  kick: [...TOP, '..0330..', '.0330...', '0.0.....', '..0....0'],
  fall: [
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '..0220..',
    '.022220.',
    '0330000.',
    '0330000.',
    '........',
    '........',
  ],
};
