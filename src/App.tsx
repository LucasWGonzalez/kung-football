import { useEffect, useRef } from 'react';
import { newMatch, tick } from './engine/match';
import { stepPlayers } from './engine/step';
import { followBall, type Camera } from './render/camera';
import { renderFrame } from './render/scene';

const VIEW_W = 288;
const VIEW_H = 162;
const FRAME_MS = 1000 / 60;
const MAX_CATCHUP_MS = 100;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const match = newMatch();
    let cam: Camera = { x: 0, y: 0 };
    let acc = 0;
    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      // Tope: una pestaña en segundo plano no suma más de 100 ms de golpe.
      acc += Math.min(now - last, MAX_CATCHUP_MS);
      last = now;
      while (acc >= FRAME_MS) {
        stepPlayers(match);
        tick(match, { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false });
        acc -= FRAME_MS;
      }
      cam = followBall(cam, match.ball, VIEW_W, VIEW_H);
      renderFrame(ctx, match, cam, VIEW_W, VIEW_H);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main style={{ background: '#111', minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <canvas ref={canvasRef} width={VIEW_W} height={VIEW_H} style={{ width: '100%', maxWidth: 864, imageRendering: 'pixelated' }} />
    </main>
  );
}
