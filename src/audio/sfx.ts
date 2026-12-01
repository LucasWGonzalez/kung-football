import type { GameEvent } from '../engine/types';

// Efectos de onda cuadrada y triangular, como los canales de sonido de la NES.
type Note = [freq: number, dur: number, type?: OscillatorType];
const SFX: Record<string, Note[]> = {
  pass: [[660, 0.05]],
  shot: [[220, 0.05], [330, 0.08]],
  special: [[110, 0.06, 'sawtooth'], [880, 0.06], [1320, 0.12]],
  goal: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.35]],
  whistle: [[1800, 0.12], [0, 0.05], [1800, 0.25]],
  tackle: [[160, 0.08, 'triangle']],
  knockdown: [[300, 0.05], [140, 0.15, 'triangle']],
  catch: [[440, 0.05], [550, 0.06]],
  bounce: [[200, 0.03, 'triangle']],
  jump: [[400, 0.04], [600, 0.04]],
};

let ctx: AudioContext | null = null;
let muted = false;

/** El navegador solo deja sonar después de un toque o tecla del usuario. */
export function unlockAudio(): void {
  try {
    if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function setMuted(v: boolean): void {
  muted = v;
}

function play(notes: Note[]): void {
  if (!ctx || ctx.state !== 'running' || muted) return;
  let t = ctx.currentTime;
  for (const [freq, dur, type] of notes) {
    if (freq > 0) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type ?? 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur);
    }
    t += dur;
  }
}

export function playEvents(events: GameEvent[]): void {
  for (const e of events) {
    if (e.type === 'shot') play(SFX[e.special ? 'special' : 'shot']);
    else if (SFX[e.type]) play(SFX[e.type]);
  }
}
