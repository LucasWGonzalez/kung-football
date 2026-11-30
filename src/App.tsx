import { useEffect, useRef } from 'react';
import { newMatch, tick } from './engine/match';
import { stepPlayers } from './engine/step';
import { playSfx } from './audio/sfx';
import { followBall, type Camera } from './render/camera';
import { renderFrame } from './render/scene';
import { installKeyboard, readInput, setTouchKey } from './input';
import type { InputFrame } from './engine/types';

const VIEW_W = 288;
const VIEW_H = 162;
const FRAME_MS = 1000 / 60;
const MAX_CATCHUP_MS = 100;

const TOUCH_BUTTONS: { label: string; code: string }[] = [
  { label: '←', code: 'ArrowLeft' },
  { label: '→', code: 'ArrowRight' },
  { label: '↑', code: 'ArrowUp' },
  { label: '↓', code: 'ArrowDown' },
  { label: 'A', code: 'KeyA' },
  { label: 'B', code: 'KeyB' },
  { label: 'CAMBIO', code: 'KeyL' },
  { label: 'SALTO', code: 'Space' },
];

function TouchPad() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 8 }}>
      {TOUCH_BUTTONS.map((b) => (
        <button
          key={b.code}
          onPointerDown={() => setTouchKey(b.code, true)}
          onPointerUp={() => setTouchKey(b.code, false)}
          onPointerLeave={() => setTouchKey(b.code, false)}
          onPointerCancel={() => setTouchKey(b.code, false)}
          style={{ minWidth: 48, minHeight: 40, touchAction: 'none' }}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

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
    let lastScore = '0-0';
    let lastHalf = match.half;
    let prev: InputFrame = { dx: 0, dy: 0, pass: false, shoot: false, slide: false, jump: false, switchPlayer: false };
    const removeKeys = installKeyboard();

    const loop = (now: number) => {
      // Tope: una pestaña en segundo plano no suma más de 100 ms de golpe.
      acc += Math.min(now - last, MAX_CATCHUP_MS);
      last = now;
      while (acc >= FRAME_MS) {
        const held = readInput();
        // Flancos: pase, tiro, barrida, salto y cambio solo cuentan en el frame en que se presionan.
        const edge: InputFrame = {
          dx: held.dx,
          dy: held.dy,
          pass: held.pass && !prev.pass,
          shoot: held.shoot && !prev.shoot,
          slide: held.slide && !prev.slide,
          jump: held.jump && !prev.jump,
          switchPlayer: held.switchPlayer && !prev.switchPlayer,
        };
        prev = held;
        for (const e of stepPlayers(match, edge)) playSfx(e);
        tick(match, edge);
        const score = `${match.score[0]}-${match.score[1]}`;
        if (score !== lastScore) { playSfx('goal'); lastScore = score; }
        if (match.half !== lastHalf) { playSfx('whistle'); lastHalf = match.half; }
        acc -= FRAME_MS;
      }
      cam = followBall(cam, match.ball, VIEW_W, VIEW_H);
      renderFrame(ctx, match, cam, VIEW_W, VIEW_H);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeKeys();
    };
  }, []);

  return (
    <main style={{ background: '#111', minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <div>
        <canvas ref={canvasRef} width={VIEW_W} height={VIEW_H} style={{ height: 'min(60vh, calc(100vw * 162 / 288))', width: 'auto', imageRendering: 'pixelated' }} />
        <TouchPad />
      </div>
    </main>
  );
}
