import { useEffect, useRef, useState } from 'react';
import { SpriteLab } from './SpriteLab';
import { newMatch, step } from './engine/match';
import { TEAMS } from './engine/teams';
import { drawMenu, newMenu, stepMenu, type MenuState } from './render/menu';
import type { Match } from './engine/types';
import { renderFrame } from './render/scene';
import { type Camera, SCREEN_H, VIEW_W, follow } from './render/project';
import { clearTouch, installKeyboard, readButtons, setTouch } from './input/keys';
import { playEvents, unlockAudio } from './audio/sfx';

const FRAME_MS = 1000 / 60;
const params = new URLSearchParams(location.search);
const DEMO = params.has('demo'); // IA contra IA
const SPEED = Math.max(1, Number(params.get('speed')) || 1);
const demoMatch = () =>
  newMatch({ seed: Number(params.get('seed')) || Date.now() & 0xffff, humanTeam: null, home: TEAMS[params.get('home') ?? ''] ?? TEAMS.ribera, away: TEAMS[params.get('away') ?? ''] ?? TEAMS.nunez, stadium: params.get('stadium') ?? (params.has('home') ? 'neutral' : 'bombonchera') });
const MAX_CATCHUP_MS = 100; // una pestaña en segundo plano no adelanta el partido de golpe

function DPad() {
  const ref = useRef<HTMLDivElement>(null);
  const update = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    clearTouch('t:');
    const dead = r.width * 0.14;
    const ang = Math.atan2(dy, dx);
    if (Math.hypot(dx, dy) < dead) return;
    const oct = Math.round(ang / (Math.PI / 4));
    const dirs: Record<number, string[]> = { 0: ['right'], 1: ['right', 'down'], 2: ['down'], 3: ['left', 'down'], 4: ['left'], [-4]: ['left'], [-3]: ['left', 'up'], [-2]: ['up'], [-1]: ['right', 'up'] };
    for (const d of dirs[oct] ?? []) setTouch('t:' + d, true);
  };
  const end = () => clearTouch('t:');
  return (
    <div
      ref={ref}
      className="dpad"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); unlockAudio(); update(e); }}
      onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') update(e); }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="arrow up">▲</span>
      <span className="arrow down">▼</span>
      <span className="arrow left">◀</span>
      <span className="arrow right">▶</span>
    </div>
  );
}

function Btn({ name, label, cls }: { name: string; label: string; cls: string }) {
  const on = (v: boolean) => () => { if (v) unlockAudio(); setTouch(name, v); };
  return (
    <button className={`pad-btn ${cls}`} onPointerDown={on(true)} onPointerUp={on(false)} onPointerLeave={on(false)} onPointerCancel={on(false)}>
      {label}
    </button>
  );
}

function GameApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  useEffect(() => {
    const ctx = canvasRef.current!.getContext('2d')!;
    // Sin ?demo arranca en la pantalla de elección.
    let menu: MenuState | null = DEMO ? null : newMenu();
    let m: Match = demoMatch();
    let cam: Camera = follow({ x: 0, y: 0 }, m.ball, true);
    let acc = 0;
    let last = performance.now();
    let raf = 0;
    let prevA = false;
    const removeKeys = installKeyboard(unlockAudio);
    const onKey = (e: KeyboardEvent) => { if (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'Enter') setPaused((p) => !p); };
    window.addEventListener('keydown', onKey);

    const loop = (now: number) => {
      acc += Math.min(now - last, MAX_CATCHUP_MS) * SPEED;
      last = now;
      while (acc >= FRAME_MS) {
        acc -= FRAME_MS;
        if (pausedRef.current) continue;
        const btn = readButtons();
        if (menu) {
          const opts = stepMenu(menu, btn);
          if (opts) {
            m = newMatch(opts);
            m.input.prev = { ...btn }; // el A del menú no cuenta como saque
            cam = follow(cam, m.ball, true);
            menu = null;
            prevA = true;
          }
          continue;
        }
        if (m.phase === 'end' && DEMO && m.phaseTimer > 300) m = demoMatch();
        // Solo en el modo demo: deja ver el partido desde la consola (para revisar efectos).
        if (DEMO) (window as unknown as { __match?: Match }).__match = m;
        if (m.phase === 'end') {
          if (btn.a && !prevA && m.phaseTimer > 60) {
            menu = newMenu(); // volver a elegir
            prevA = true;
            continue;
          }
          prevA = btn.a;
        }
        step(m, btn);
        playEvents(m.events);
        cam = follow(cam, m.ball);
      }
      if (menu) drawMenu(ctx, menu);
      else renderFrame(ctx, m, cam);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeKeys();
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <main className="shell">
      <div className="side left">
        <DPad />
      </div>
      <div className="screen">
        <canvas ref={canvasRef} width={VIEW_W} height={SCREEN_H} />
        {paused && <div className="pause">PAUSA</div>}
        <p className="help">Flechas: mover (doble toque: correr) · X: pase · Z: tiro · Espacio o X+Z: salto · P: pausa</p>
      </div>
      <div className="side right">
        <button className="pad-btn small" onClick={() => setPaused((p) => !p)}>II</button>
        <div className="ab">
          <Btn name="t:b" label="B" cls="b" />
          <Btn name="t:a" label="A" cls="a" />
        </div>
        <Btn name="t:jump" label="A+B" cls="jump" />
      </div>
    </main>
  );
}

/** ?lab abre un modo de pruebas independiente sin intervenir en una partida. */
export function App() {
  const lab = new URLSearchParams(window.location.search).has('lab');
  return lab ? <SpriteLab /> : <GameApp />;
}
