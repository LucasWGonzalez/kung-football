// Hoja de movimientos de un equipo para revisar (JSON con colores por píxel).
import { writeFileSync } from 'node:fs';
import { LAMINA } from '../src/render/lamina-data';
import { buildPose, KITS_V09, POSE_DEFS } from '../src/render/poses';
const team = process.argv[2] ?? 'ribera';
const out: Record<string, unknown> = {};
for (const pos of ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']) {
  const s = LAMINA[`${team}:${pos}`];
  const row: Record<string, unknown> = { stand: { w: s.w, h: s.h, px: Array.from(s.px).map((ch) => (ch === '0' ? null : s.pal[ch.charCodeAt(0) - 49])) } };
  for (const pose of Object.keys(POSE_DEFS)) {
    const c = buildPose(s, pose, KITS_V09[team], pos === 'ARQ');
    row[pose] = { w: c.w, h: c.h, px: c.px };
  }
  out[pos] = row;
}
writeFileSync(process.argv[3] ?? '/tmp/poses.json', JSON.stringify(out));
