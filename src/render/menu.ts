import type { Buttons, Team } from '../engine/types';
import { TEAMS, TEAM_ORDER, type TeamDef } from '../engine/teams';
import { STADIUMS } from '../engine/specials';
import type { MatchOptions } from '../engine/match';
import { boldWidth, drawBold, drawText, textWidth } from './font';
import { KITS } from './palette';
import { SCREEN_H, VIEW_W } from './project';

// Pantalla de elección: equipo propio, rival y cancha. Cruceta para elegir, A para jugar.
const TEAM_IDS = TEAM_ORDER;
// Las 18 canchas en el orden de los equipos, y la neutral.
const STADIUM_IDS = Object.keys(STADIUMS).filter((k) => k !== 'neutral').concat('neutral');

export interface MenuState {
  row: number; // 0 equipo, 1 rival, 2 cancha, 3 jugar
  mine: number;
  rival: number;
  stadium: number;
  prev: Buttons;
  frame: number;
}

export function newMenu(): MenuState {
  return { row: 3, mine: 0, rival: 1, stadium: 0, prev: { left: false, right: false, up: false, down: false, a: false, b: false }, frame: 0 };
}

const wrap = (v: number, n: number) => (v + n) % n;

/** Avanza el menú un cuadro. Devuelve las opciones del partido cuando se elige JUGAR. */
export function stepMenu(s: MenuState, btn: Buttons): MatchOptions | null {
  s.frame++;
  const prev = s.prev;
  const edge = (k: keyof Buttons) => btn[k] && !prev[k];
  s.prev = { ...btn };
  if (edge('up')) s.row = wrap(s.row - 1, 4);
  if (edge('down')) s.row = wrap(s.row + 1, 4);
  const d = edge('right') ? 1 : edge('left') ? -1 : 0;
  if (d) {
    if (s.row === 0) s.mine = wrap(s.mine + d, TEAM_IDS.length);
    if (s.row === 1) s.rival = wrap(s.rival + d, TEAM_IDS.length);
    if (s.row === 2) s.stadium = wrap(s.stadium + d, STADIUM_IDS.length);
    if (s.mine === s.rival) {
      if (s.row === 0) s.rival = wrap(s.rival + d, TEAM_IDS.length);
      else s.mine = wrap(s.mine + d, TEAM_IDS.length);
    }
  }
  if (edge('a') && s.frame > 20) return optionsFor(s);
  return null;
}

/** El dueño de la cancha juega de local (lado izquierdo, equipo 0). */
export function optionsFor(s: MenuState): MatchOptions {
  const mine = TEAMS[TEAM_IDS[s.mine]];
  const rival = TEAMS[TEAM_IDS[s.rival]];
  const stadium = STADIUM_IDS[s.stadium];
  const owner = STADIUMS[stadium].owner;
  const rivalIsHome = owner === rival.id;
  const home: TeamDef = rivalIsHome ? rival : mine;
  const away: TeamDef = rivalIsHome ? mine : rival;
  return { home, away, humanTeam: (rivalIsHome ? 1 : 0) as Team, stadium, seed: (Date.now() & 0xffff) || 1 };
}

function center(ctx: CanvasRenderingContext2D, t: string, y: number, color: string, scale = 1): void {
  drawText(ctx, t, Math.round((VIEW_W - textWidth(t) * scale) / 2), y, color, scale, '#000000');
}

export function drawMenu(ctx: CanvasRenderingContext2D, s: MenuState): void {
  ctx.fillStyle = '#0c1c58';
  ctx.fillRect(0, 0, VIEW_W, SCREEN_H);
  ctx.fillStyle = '#e09838';
  ctx.fillRect(0, 196, VIEW_W, 44);
  drawBold(ctx, 'KUNG FOOTBALL', Math.round((VIEW_W - boldWidth('KUNG FOOTBALL', 2)) / 2), 14, '#f8b800', 2, { outline: '#000000', low: '#c84c0c' });
  center(ctx, 'MODO PARODIA', 38, '#58d8f8');
  const rows: [string, string, number | null][] = [
    ['TU EQUIPO', TEAMS[TEAM_IDS[s.mine]].info.name, TEAMS[TEAM_IDS[s.mine]].info.shirt],
    ['RIVAL', TEAMS[TEAM_IDS[s.rival]].info.name, TEAMS[TEAM_IDS[s.rival]].info.shirt],
    ['CANCHA', STADIUMS[STADIUM_IDS[s.stadium]].name, null],
  ];
  rows.forEach(([label, value, kit], i) => {
    const y = 64 + i * 30;
    const sel = s.row === i;
    drawText(ctx, label, 24, y, sel ? '#f8f800' : '#a8a8a8');
    const v = `< ${value} >`;
    drawText(ctx, v, 232 - textWidth(v), y + 10, sel ? '#f8f8f8' : '#c8c8c8');
    if (kit !== null) {
      ctx.fillStyle = KITS[kit];
      ctx.fillRect(24, y + 10, 10, 8);
      ctx.strokeStyle = '#f8f8f8';
      ctx.strokeRect(24.5, y + 10.5, 9, 7);
    }
  });
  const owner = STADIUMS[STADIUM_IDS[s.stadium]].owner;
  const opts = optionsFor(s);
  const homeName = owner ? opts.home!.info.name : '';
  if (homeName) center(ctx, `LOCAL: ${homeName}`, 152, '#58d8f8');
  const blink = s.row === 3 && Math.floor(s.frame / 15) % 2 === 0;
  drawBold(ctx, 'JUGAR', Math.round((VIEW_W - boldWidth('JUGAR', 2)) / 2), 166, s.row === 3 ? (blink ? '#f8f800' : '#f8f8f8') : '#a8a8a8', 2, { outline: '#000000' });
  center(ctx, 'FLECHAS: ELEGIR   A: JUGAR', 214, '#000000');
}
