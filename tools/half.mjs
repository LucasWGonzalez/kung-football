import { start, obj, BTN } from './g3.mjs';
import fs from 'node:fs';
const e = start(process.argv[2]);
e.tap(BTN.BUTTON_A, 4, 0);
const log = [];
const t0 = Date.now();
for (let t = 0; t < 9000; t++) {
  e.step(1);
  log.push({ t, cam: [e.ram(0xec) + 256 * e.ram(0xed), e.ram(0xee) + 256 * e.ram(0xef)], o: Array.from({ length: 13 }, (_, i) => { const o = obj(e, i); return [+o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2)]; }) });
  if (t % 900 === 0) e.png(`shots/half_${t}.png`);
}
fs.writeFileSync('logs/half.json', JSON.stringify(log));
console.log('ms', Date.now() - t0);
