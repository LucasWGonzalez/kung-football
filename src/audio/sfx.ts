export type SfxName = 'pass' | 'shoot' | 'goal' | 'whistle' | 'slide' | 'jump' | 'header';

// Tono (Hz), duración (s) y onda cuadrada, como los chips de la época.
const TONES: Record<SfxName, { freq: number; dur: number }> = {
  pass: { freq: 660, dur: 0.06 },
  shoot: { freq: 320, dur: 0.12 },
  goal: { freq: 880, dur: 0.4 },
  whistle: { freq: 1200, dur: 0.25 },
  slide: { freq: 200, dur: 0.08 },
  jump: { freq: 500, dur: 0.07 },
  header: { freq: 420, dur: 0.07 },
};

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx) ctx = new AudioContext();
  // Los navegadores bloquean el audio hasta el primer toque: se reanuda y no suena aún.
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx.state === 'running' ? ctx : null;
}

export function playSfx(name: SfxName): void {
  const c = getContext();
  if (!c) return;
  const { freq, dur } = TONES[name];
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.value = 0.05;
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + dur);
}
