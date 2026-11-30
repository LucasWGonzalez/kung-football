import type { Match } from '../engine/types';
import type { Camera } from './camera';
import { drawField } from './drawField';
import { drawSprite } from './drawSprite';
import { SPRITES } from './sprites';
import { poseFor } from './pose';
import { clockText } from './hud';
import { teamKit } from './palette';

const BALL_COLOR = '#ffffff';

export function renderFrame(ctx: CanvasRenderingContext2D, m: Match, cam: Camera, viewW: number, viewH: number): void {
  ctx.clearRect(0, 0, viewW, viewH);
  drawField(ctx, cam, viewW, viewH);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const team of m.teams) {
    for (const p of team) {
      drawSprite(ctx, SPRITES[poseFor(p, m.clockTicks)], p.x - 4, p.y - 12, p.facing === 'L', teamKit(p.team));
    }
  }
  ctx.fillStyle = BALL_COLOR;
  ctx.fillRect(m.ball.x - 1, m.ball.y - 1 - m.ball.z, 2, 2);
  ctx.restore();
  drawHud(ctx, m, viewW);
}

export function drawHud(ctx: CanvasRenderingContext2D, m: Match, viewW: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${m.score[0]} - ${m.score[1]}   ${clockText(m)}`, viewW / 2, 9);
}
