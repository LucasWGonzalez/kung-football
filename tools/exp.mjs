// Ejecuta un guion de entradas desde el saque y registra los 13 objetos por cuadro.
import fs from 'node:fs';
import { start, obj, BTN } from './g3.mjs';
export function run(rom, script, name, shotsAt = []) {
  const e = start(rom);
  const log = [];
  let t = 0;
  const rec = () => { log.push({ t, cam: e.ram(0xec) + 256 * e.ram(0xed), o: Array.from({ length: 13 }, (_, i) => obj(e, i)) }); };
  for (const [btns, frames] of script) {
    for (const b of btns) e.press(BTN['BUTTON_' + b]);
    for (let k = 0; k < frames; k++) { e.step(1); t++; rec(); if (shotsAt.includes(t)) e.png(`shots/${name}_${t}.png`); }
    e.releaseAll();
  }
  fs.writeFileSync(`logs/${name}.json`, JSON.stringify(log));
  return log;
}
