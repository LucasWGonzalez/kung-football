// Vuelca los 90 jugadores (18 equipos × 5) a JSON para armar la lámina de revisión.
import { writeFileSync } from 'node:fs';
import { TEAMS, TEAM_ORDER } from '../src/engine/teams';
import { playerSprite, head } from '../src/render/sprites';
import { KITS, HAIRS, SKINS } from '../src/render/palette';

const out = TEAM_ORDER.slice(0, 18).map((id) => {
  const t = TEAMS[id];
  return {
    name: t.info.name,
    players: t.roster.map((r) => {
      const gk = r.pos === 'ARQ';
      const shirt = KITS[gk ? t.info.gkShirt : t.info.shirt];
      const colors = [null, '#000000', SKINS[r.look.skin], r.look.hair === 5 ? shirt : HAIRS[r.look.hairColor], '#f8f8f8', shirt, KITS[t.info.shorts], KITS[t.info.trim ?? t.info.shirt]];
      const g = playerSprite(r.look, 'stand', gk ? 'plain' : (t.info.pattern ?? 'plain'));
      const h = head(r.look);
      return { name: r.name, pos: r.pos, star: !!r.captain, colors, w: g.w, h: g.h, px: Array.from(g.px), hw: h.w, hh: h.h, hpx: Array.from(h.px) };
    }),
  };
});
writeFileSync(process.argv[2] ?? '/tmp/planteles.json', JSON.stringify(out));
