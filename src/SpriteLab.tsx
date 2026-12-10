import { useEffect, useMemo, useRef, useState } from 'react';
import { LAMINA, type LaminaSprite } from './render/lamina-data';
import { POSES_DATA } from './render/lamina-poses-data';
import { laminaCanvas, laminaFor } from './render/lamina';
import { FACE_IDENTITIES } from './render/rostros';
import { POSE_KEYS, type PoseKey } from './render/sprites';
import { MASTER_SPECIALS, type MasterSpecial } from './render/master-sprites';
import './sprite-lab.css';

type Phase = { title: string; frames: readonly PoseKey[] };
export const LAB_PHASES: Phase[] = [
  { title: 'Parado', frames: ['stand'] },
  { title: 'Caminar', frames: ['walkA', 'walkB'] },
  { title: 'Correr', frames: ['runA', 'runB'] },
  { title: 'Agacharse', frames: ['crouch'] },
  { title: 'Saltar', frames: ['jumpUp', 'jump'] },
  { title: 'Con pelota', frames: ['onball', 'dribble'] },
  { title: 'Pase y tiro', frames: ['kick', 'volley'] },
  { title: 'Cabezazo', frames: ['header'] },
  { title: 'Chilena', frames: ['flip'] },
  { title: 'Palomita', frames: ['diveHeader'] },
  { title: 'Tornado', frames: ['tornadoA', 'tornadoB'] },
  { title: 'Sobre compañero', frames: ['onmate', 'under'] },
  { title: 'Defender', frames: ['slide', 'tackle', 'dropkick'] },
  { title: 'Golpeado', frames: ['fall', 'fall'] },
  { title: 'Caído boca arriba', frames: ['down'] },
  { title: 'Rodar', frames: ['roll'] },
  { title: 'Mareado', frames: ['dizzy'] },
  { title: 'Electrocutado', frames: ['electro', 'electro', 'electro'] },
  { title: 'Lateral', frames: ['throwin'] },
  { title: 'Arquero', frames: ['hold', 'throw', 'dive', 'gkjump', 'punch'] },
  { title: 'Festejar', frames: ['celebrate', 'celebrate2'] },
  { title: 'Triste', frames: ['sad'] },
  { title: 'Llanto parado', frames: ['cryA', 'cryA2'] },
  { title: 'Llanto arrodillado', frames: ['cryB', 'cryB2'] },
];
const ALL_FRAMES = new Set(LAB_PHASES.flatMap(p => [...p.frames]));
if (POSE_KEYS.some(p => !ALL_FRAMES.has(p))) throw new Error('El laboratorio no cubre todas las poses del juego');

const VELEZ = ['velez:ARQ', 'velez:DEF', 'velez:VOL', 'velez:ENG', 'velez:DEL'];
const TEAM_NAMES: Record<string, string> = {
  ribera:'Boca', nunez:'River', indep:'Independiente', racing:'Racing',
  sanlorenzo:'San Lorenzo', huracan:'Huracán', estudiantes:'Estudiantes',
  gimnasia:'Gimnasia', velez:'Vélez', newells:"Newell's",
  central:'Rosario Central', argentinos:'Argentinos Juniors', talleres:'Talleres',
  belgrano:'Belgrano', lanus:'Lanús', banfield:'Banfield',
  ferro:'Ferro', platense:'Platense'
};
const POSITIONS = ['ARQ','DEF','VOL','ENG','DEL'];

function rawCanvas(sprite: LaminaSprite): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = sprite.w; c.height = sprite.h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < sprite.h; y++) for (let x = 0; x < sprite.w; x++) {
    const n = sprite.px.charCodeAt(y * sprite.w + x) - 48;
    if (n > 0 && sprite.pal[n - 1]) {
      ctx.fillStyle = sprite.pal[n - 1];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

/** La escena del juego dibuja el atlas tres píxeles abajo: igualar los dos paneles. */
function gamePadding(sprite: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = sprite.width; c.height = sprite.height + 3;
  c.getContext('2d')!.drawImage(sprite, 0, 3);
  return c;
}

function showSprite(target: HTMLCanvasElement, source: HTMLCanvasElement, grid: boolean, flip: boolean): void {
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#c7dce0';
  ctx.fillRect(0, 0, target.width, target.height);
  const scale = 8;
  const ox = Math.floor((target.width - source.width * scale) / 2);
  const oy = Math.floor((target.height - source.height * scale) / 2);
  ctx.save();
  if (flip) { ctx.translate(target.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(source, ox, oy, source.width * scale, source.height * scale);
  if (grid) {
    ctx.strokeStyle = 'rgba(20,44,63,.18)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= source.width; x++) {
      ctx.beginPath(); ctx.moveTo(ox + x * scale + .5, oy); ctx.lineTo(ox + x * scale + .5, oy + source.height * scale); ctx.stroke();
    }
    for (let y = 0; y <= source.height; y++) {
      ctx.beginPath(); ctx.moveTo(ox, oy + y * scale + .5); ctx.lineTo(ox + source.width * scale, oy + y * scale + .5); ctx.stroke();
    }
  }
  ctx.restore();
}

function imageDifference(a: HTMLCanvasElement, b: HTMLCanvasElement): number {
  const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
  const x = document.createElement('canvas'), y = document.createElement('canvas');
  x.width = y.width = w; x.height = y.height = h;
  const ax = x.getContext('2d')!, by = y.getContext('2d')!;
  ax.drawImage(a, 0, 0); by.drawImage(b, 0, 0);
  const p = ax.getImageData(0,0,w,h).data, q = by.getImageData(0,0,w,h).data;
  let changed = 0;
  for (let i = 0; i < p.length; i += 4)
    if (p[i] !== q[i] || p[i+1] !== q[i+1] || p[i+2] !== q[i+2] || p[i+3] !== q[i+3]) changed++;
  return changed;
}

export function SpriteLab() {
  const [key, setKey] = useState('velez:ARQ');
  const [phase, setPhase] = useState(1);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fps, setFps] = useState(6);
  const [grid, setGrid] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [changeCount, setChangeCount] = useState(0);
  const oldRef = useRef<HTMLCanvasElement>(null);
  const newRef = useRef<HTMLCanvasElement>(null);
  const roster = useMemo(() => Object.keys(FACE_IDENTITIES), []);
  const team = key.split(':')[0], pos = key.split(':')[1];
  const group = LAB_PHASES[phase];
  const pose = group.frames[index % group.frames.length];
  const hasImported = !!POSES_DATA[`${key}:${pose}`];
  const hasMaster = MASTER_SPECIALS.includes(pose as MasterSpecial);
  const before = LAMINA[key];
  const corrected = laminaFor(team, pos) ?? before;

  useEffect(() => { setIndex(0); }, [key, phase]);
  useEffect(() => {
    if (!playing || group.frames.length < 2) return;
    const interval = window.setInterval(() => setIndex(i => (i + 1) % group.frames.length), 1000 / fps);
    return () => window.clearInterval(interval);
  }, [playing, group, fps]);

  useEffect(() => {
    if (!before || !corrected || !oldRef.current || !newRef.current) return;
    // Anterior: sprite importado real; actual: ruta exacta de render del partido.
    const original = gamePadding(pose === 'stand' ? rawCanvas(before) : rawCanvas(POSES_DATA[`${key}:${pose}`] ?? before));
    const updated = pose === 'stand' ? gamePadding(rawCanvas(corrected)) : laminaCanvas(corrected, pose, false, team, pos === 'ARQ', key, 0, index);
    showSprite(oldRef.current, original, grid, mirror);
    showSprite(newRef.current, updated, grid, mirror);
    setChangeCount(imageDifference(original, updated));
  }, [key, pose, index, grid, mirror, before, corrected, team, pos]);

  const save = () => {
    const out = document.createElement('canvas');
    out.width = 840; out.height = 505;
    const c = out.getContext('2d')!;
    c.fillStyle = '#131f2d'; c.fillRect(0,0,out.width,out.height);
    c.fillStyle = '#ffffff'; c.font = 'bold 18px monospace';
    c.fillText(`KUNG FOOTBALL · ${FACE_IDENTITIES[key].reference} · ${pose}`, 22, 28);
    if (oldRef.current) c.drawImage(oldRef.current, 20, 54);
    if (newRef.current) c.drawImage(newRef.current, 430, 54);
    c.fillStyle = '#d1e5e9'; c.font = '14px monospace';
    c.fillText('ORIGINAL', 22, 480); c.fillText('ACTUAL / JUEGO', 432, 480);
    const a = document.createElement('a');
    a.download = `kung-football-${key.replace(':','-')}-${pose}.png`;
    a.href = out.toDataURL('image/png'); a.click();
  };

  return (
    <main className="sprite-lab" data-testid="sprite-lab">
      <header className="lab-head">
        <div><strong>KUNG FOOTBALL · LABORATORIO DE SPRITES</strong><small>Comparación en tiempo real, sin modificar la versión jugable</small></div>
        <a href="./" className="lab-link">Volver al partido</a>
      </header>
      <div className="lab-options">
        <label>Equipo
          <select data-testid="team" value={team} onChange={e => setKey(`${e.target.value}:ARQ`)}>
            {Object.entries(TEAM_NAMES).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label>Jugador
          <select data-testid="player" value={key} onChange={e => setKey(e.target.value)}>
            {roster.filter(k => k.startsWith(team+':')).map(k => <option key={k} value={k}>{k.split(':')[1]} — {FACE_IDENTITIES[k].reference}</option>)}
          </select>
        </label>
        <label>Movimiento
          <select data-testid="movement" value={phase} onChange={e => setPhase(Number(e.target.value))}>
            {LAB_PHASES.map((p,i) => <option value={i} key={p.title}>{p.title}</option>)}
          </select>
        </label>
        <label>Cuadro
          <select data-testid="frame" value={index % group.frames.length} onChange={e=>{setPlaying(false);setIndex(Number(e.target.value));}}>
            {group.frames.map((p,i) => <option key={p} value={i}>{i+1}: {p}</option>)}
          </select>
        </label>
      </div>
      <div className="lab-stage">
        <section><h2>ORIGINAL V0.9</h2><canvas data-testid="sprite-original" ref={oldRef} width={384} height={384}/></section>
        <section><h2>ACTUAL · RENDER DEL JUEGO</h2><canvas data-testid="sprite-updated" ref={newRef} width={384} height={384}/></section>
      </div>
      <div className="lab-controls">
        <button data-testid="play" onClick={()=>setPlaying(!playing)}>{playing?'⏸ Pausar':'▶ Reproducir'}</button>
        <button onClick={()=>{setPlaying(false);setIndex(i=>(i+group.frames.length-1)%group.frames.length);}}>◀ Cuadro</button>
        <button onClick={()=>{setPlaying(false);setIndex(i=>(i+1)%group.frames.length);}}>Cuadro ▶</button>
        <label>FPS <input data-testid="fps" type="range" min="1" max="12" value={fps} onChange={e=>setFps(+e.target.value)}/>{fps}</label>
        <label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Rejilla 8×</label>
        <label><input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)}/> Espejo</label>
        <button data-testid="export" onClick={save}>Guardar comparación PNG</button>
      </div>
      <div className="lab-diagnostics" data-testid="diagnostics">
        <strong>{TEAM_NAMES[team]} · {FACE_IDENTITIES[key]?.reference}</strong>
        <span>Pose {pose} · {hasMaster ? 'CUERPO MAESTRO · sprite completo' : hasImported ? 'lámina importada' : 'pose alternativa del mismo jugador'} · píxeles distintos: <b>{changeCount}</b></span>
        <span>{group.frames.length} cuadro(s) · {POSE_KEYS.length} poses del catálogo · {VELEZ.length} jugadores Vélez para primera revisión</span>
      </div>
      <p className="lab-note">La comparación original/actual usa el atlas del juego. Una pose de respaldo puede variar en el cuerpo: revisar el indicador de origen antes de aprobarla. Electrocutado tiene tres cuadros completos con esqueleto y rayos integrados al dibujo; el partido agrega solo destellos secundarios.</p>
    </main>
  );
}
