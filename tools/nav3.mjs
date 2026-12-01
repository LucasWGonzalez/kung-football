import { createEmu, BTN } from './emu.mjs';
export function toMatch(rom) {
  const e = createEmu(rom);
  e.step(300); e.tap(BTN.BUTTON_START, 4, 120); e.tap(BTN.BUTTON_START, 4, 120);
  for (const [b, w] of [['A',90],['A',120],['A',120],['A',120],['A',120],['START',180],['A',120]]) e.tap(BTN['BUTTON_'+b], 4, w);
  return e;
}
if (process.argv[1].endsWith('nav3.mjs')) {
  const e = toMatch(process.argv[2]);
  for (let i = 0; i < 8; i++) { e.step(60); e.png(`shots/m_${i}.png`); }
  console.log('ok');
}
