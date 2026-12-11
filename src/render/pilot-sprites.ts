// Prueba gráfica Boca/River: ocho poses rasterizadas de la lámina nueva.
// Un ÚNICO cuerpo base para los dos equipos; se colorea en tiempo de render.
// Fuente: hoja_de_movimientos_pixel_art_de_el_bicho.png (boceto de prueba).
// Las demás poses siguen usando el atlas existente hasta su validación.
import type { PoseKey } from './sprites';
import type { LaminaSprite } from './lamina-data';

const CODES = {"stand":"w0311311J0531033B0114340132033904390238023D0137023E0137023501310223012101370234013121011131213122380234013221320122016802310321322162012101316802310D2A013D2B013C280112213275226327017422410117270131652249022401716421711841710224017521310951022401762109510224017621095102240135213109410226042101794101213A01734374417B0421711201142B0523052B0523052B0563056B05430144017902446301456R0","walkA":"_0g0111083D0434013111713B0111311138013119023C0119013501332201311A0135022101312131213A0135032131012C01320B2B01310B2D0B2E01392B0222710829013421417H052171164B052205215B0621065B0621065B062103427D042104427D01110211734133211A03217241714629016622013528011141642403226117011141736501846278014201150134016A02770141741p0","walkB":"_0h0531123D0434011101311C0239013B023A013B01150322023B01140321012111213G032181023C01110221332163213B01310A213D0A213F08213C017141711136213B04217I05217342714C05213104213C0621055C0621055C0135210241711E042113411H02117241332D012131714271352C032132062B014163213101132261017901710161213405617A014101750123011B0217024t0","runA":"_0j093C0436023C013B01390111311B01390235032111013101390234022131112131213A0234032131023B02310131210321642B0131013A2D013A2F092B0221014101372A042171017G052171064101290521011651012906210651012906210631012A042213417112013F03417132213A0122327445213701332173437626016185250133226701416327012466017181022138016148013161017A01710178013_040","runB":"_0n083D04340111013C03311J02311L01360322013B01350221310121312B013503216101113B01320131211321632B02310A2E0A2G082A04227107280721114F072102417342280621311241345128062101165228062104312151022A031202417113013B0144610171032C012144614135290133218261110727017164213302642137014104230171418361380181416225017241713A016A014C01714_0","crouch":"_0_090431023F0333043D0338017B023A011B01311L013602220111011A01311401210221022B01311401213101122C0131110111310221810121012B013111022133213121016C01310A2E01392A03613111382901642271072901652101711302110138052111014472122806210521032806210551332806210451013328013421110271110111032903113202732131022902332201342C0176013G02410164014369013M01113H15011I6","jumpUp":"_0m053102113C02310137013B01113M01311L023601213E0234013223322A0234013221310131211A02340132216201213B0131110121382E0A2904320928062278270721714107370721124174190622075906210859062102765A042217411C03134112417E0421714201312E052101122E016522011E011141632J0171436K0241714M021Y0D110A1","jump":"_0T011G011236023C023M013N013401322112013C01340221012131213C0134032101113D0132042161332F092A013122618178290136211729013621110629013521047111713A013521075B0521075B043103742E0122724102417F052J052101211G01836K044L037_0_0o0"};
type PilotPose = keyof typeof CODES;
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const COLORS = ['', '#161014', '#f5ac68', '#34272b', '#123c9c', '#f5dd1a', '#f8f8f8', '#1a2b69', '#7bbfe3'];
const decoded = new Map<PilotPose, Uint8Array>();

function pixels(pose: PilotPose): Uint8Array {
  let raw = decoded.get(pose);
  if (raw) return raw;
  raw = new Uint8Array(24 * 32);
  let i = 0;
  const s = CODES[pose];
  for (let j = 0; j < s.length; j += 2) {
    const count = ALPHABET.indexOf(s[j]);
    const color = Number(s[j + 1]);
    if (count < 1 || color < 0 || color > 8 || i + count > raw.length) {
      throw Error('Pilot sprite data malformed: ' + pose);
    }
    raw.fill(color, i, i + count);
    i += count;
  }
  if (i !== raw.length) throw Error('Pilot sprite dimensions invalid: ' + pose);
  decoded.set(pose, raw);
  return raw;
}

export function pilotAvailable(pose: PoseKey): boolean {
  return Object.prototype.hasOwnProperty.call(CODES, pose);
}

/** Recolorea la misma geometría: Boca azul/amarillo; River blanco/banda roja.
 * Las cabezas individuales del atlas original se superponen para preservar
 * los rasgos de los cinco jugadores (salvo el DEL, que usa la cabeza piloto).
 */
export function pilotPixelData(pose: PoseKey): Uint8Array | null {
  return pilotAvailable(pose) ? pixels(pose as PilotPose) : null;
}

export function pilotCanvas(pose: PoseKey, river: boolean, flip: boolean, original: LaminaSprite | null, preserveFace: boolean): HTMLCanvasElement | null {
  if (!pilotAvailable(pose)) return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const px = pixels(pose as PilotPose);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 24; x++) {
    const v = px[y * 24 + x];
    if (!v) continue;
    let col = COLORS[v];
    if (river) {
      if (v === 4) col = '#f4f4f4';
      if (v === 5) col = '#f4f4f4';
      if (v === 7) col = '#1c1c24';
      // La banda de River es diagonal, no la franja horizontal de Boca.
      // Respetar la máscara del torso: no pintar sobre piel ni transparencias.
      if ((v === 4 || v === 5) && y >= 15 && y <= 24 && Math.abs(x - (18 - (y - 15))) <= 1.7) col = '#e21c24';
    }
    ctx.fillStyle = col;
    ctx.fillRect(flip ? 23 - x : x, y, 1, 1);
  }
  if (original && preserveFace) {
    // El cuerpo viene siempre del único maestro. Sustituimos solamente la
    // cabeza de cada puesto por su rostro histórico existente.
    ctx.clearRect(0, 0, 24, 15);
    for (let y = 0; y < Math.min(original.h, 15); y++)
      for (let x = 0; x < Math.min(original.w, 24); x++) {
        const v = original.px.charCodeAt(y * original.w + x) - 48;
        if (!v) continue;
        ctx.fillStyle = original.pal[v - 1];
        ctx.fillRect(flip ? 23 - x : x, y, 1, 1);
      }
  }
  return c;
}
