// Foto de cada cancha (mismo dibujo que el juego) para revisarlas: vuelca los píxeles a JSON.
import { writeFileSync } from 'node:fs';
import { FIELD } from '../src/engine/constants';
import { STADIUMS } from '../src/engine/specials';
import { drawField } from '../src/render/field';
import { VIEW_H, VIEW_W, projX } from '../src/render/project';

const out: Record<string, number[]> = {};
for (const st of Object.values(STADIUMS)) {
  Object.assign(FIELD, { top: st.top, bottom: st.bottom });
  const buf = new Uint8ClampedArray(VIEW_W * VIEW_H * 4);
  drawField(buf, { x: Math.round(projX(FIELD.goalL + 70, 120) - 90), y: 0 }, st);
  out[st.id] = Array.from(buf);
}
writeFileSync(process.argv[2] ?? '/tmp/canchas.json', JSON.stringify(out));
