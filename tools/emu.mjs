// Arnés de medición: carga la ROM (ruta por argumento), avanza cuadros con entradas
// programadas y guarda capturas. Solo mide; no extrae ni guarda recursos del juego.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import * as jsnes from 'jsnes';

const NES = jsnes.NES ?? jsnes.default?.NES;
const Controller = jsnes.Controller ?? jsnes.default?.Controller;
export const BTN = Controller;

export function createEmu(romPath) {
  let frame = new Uint32Array(256 * 240);
  const nes = new NES({
    onFrame: (buf) => { frame = buf.slice ? buf.slice() : Uint32Array.from(buf); },
    onAudioSample: () => {},
  });
  const rom = fs.readFileSync(romPath);
  nes.loadROM(rom.toString('binary'));
  const held = new Set();
  const api = {
    nes,
    get frame() { return frame; },
    press(b) { if (!held.has(b)) { held.add(b); nes.buttonDown(1, b); } },
    release(b) { if (held.has(b)) { held.delete(b); nes.buttonUp(1, b); } },
    releaseAll() { for (const b of [...held]) api.release(b); },
    step(n = 1) { for (let i = 0; i < n; i++) nes.frame(); },
    tap(b, hold = 4, after = 20) { api.press(b); api.step(hold); api.release(b); api.step(after); },
    ram(addr) { return nes.cpu.mem[addr]; },
    ramSlice(a, n) { return Array.from(nes.cpu.mem.slice(a, a + n)); },
    oam() { return Array.from(nes.ppu.spriteMem.slice(0, 256)); },
    png(path, scale = 2) {
      const png = new PNG({ width: 256 * scale, height: 240 * scale });
      for (let y = 0; y < 240 * scale; y++) for (let x = 0; x < 256 * scale; x++) {
        const c = frame[Math.floor(y / scale) * 256 + Math.floor(x / scale)];
        const i = (y * 256 * scale + x) * 4;
        png.data[i] = c & 0xff; png.data[i + 1] = (c >> 8) & 0xff; png.data[i + 2] = (c >> 16) & 0xff; png.data[i + 3] = 255;
      }
      fs.writeFileSync(path, PNG.sync.write(png));
    },
  };
  return api;
}
