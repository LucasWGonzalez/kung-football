/**
 * Pruebas reales en Chromium sobre el laboratorio de Kung Football.
 * Comandos: npm run dev -- --host 127.0.0.1 --port 4173
 *           npm install --no-save playwright@1.58.2
 *           npx playwright install chromium
 *           node tools/visual-sprite-lab.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve('artifacts/sprite-lab');
await mkdir(output, { recursive: true });
let server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'pipe', env: process.env, detached: true
});
let logs = '';
server.stdout.on('data', b => logs += b.toString());
server.stderr.on('data', b => logs += b.toString());
const url = 'http://127.0.0.1:4173/?lab';
async function awaitServer() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error('Vite ended: ' + logs);
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch { /* servidor iniciando */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error('Vite did not respond: ' + logs);
}

let browser;
try {
  await awaitServer();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 940 }, deviceScaleFactor: 1, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByTestId('sprite-lab').waitFor();
  await page.getByTestId('play').click(); // pausar
  const moves = [
    ['Parado', 'stand'], ['Caminar', 'walkA'], ['Correr', 'runA'],
    ['Pase y tiro', 'kick'], ['Golpeado', 'fall'], ['Electrocutado', 'electro'],
    ['Llanto parado', 'cryA'], ['Llanto arrodillado', 'cryB']
  ];
  const players = [['Chilavert', 'ARQ'],['Trotta', 'DEF'],['Bassedas', 'VOL'],['Bianchi', 'ENG'],['Asad', 'DEL']];
  const records = [];
  for (const [player, position] of players) {
    await page.getByTestId('player').selectOption({ label: `${position} — ${player}` });
    for (const [action, pose] of moves) {
      await page.getByTestId('movement').selectOption({ label: action });
      await page.getByTestId('frame').selectOption({ label: `1: ${pose}` });
      const diagnostics = await page.getByTestId('diagnostics').innerText();
      if (!diagnostics.includes(player) || !diagnostics.includes('Pose ' + pose))
        throw new Error('Incorrect sprite selection: ' + player + ' / ' + pose + ': ' + diagnostics);
      const imgs = await page.locator('.lab-stage canvas').count();
      if (imgs !== 2) throw new Error('Missing comparison panels');
      const name = `${player.toLowerCase()}-${pose}`;
      await page.getByTestId('sprite-original').screenshot({ path: path.join(output, `${name}-before.png`) });
      await page.getByTestId('sprite-updated').screenshot({ path: path.join(output, `${name}-after.png`) });
      records.push({ player, pose, diagnostics });
    }
  }
  await page.screenshot({ path: path.join(output, 'laboratorio-velez.png'), fullPage: true });
  const waitDownload = page.waitForEvent('download');
  await page.getByTestId('export').click();
  const download = await waitDownload;
  if (!download.suggestedFilename().endsWith('.png')) throw new Error('Incorrect PNG export');
  await download.saveAs(path.join(output, 'comparacion-exportada.png'));
  if (errors.length) throw new Error('JavaScript errors: ' + errors.join('\n'));
  await writeFile(path.join(output, 'resultado.json'), JSON.stringify({ tested: records.length, players, moves: moves.map(x => x[0]), records, errors }, null, 2));
  console.log(`OK: ${records.length} combinaciones Vélez, dos capturas cada una, sin errores JS. Resultados: ${output}`);
} finally {
  if (browser) await browser.close();
  // npm crea un proceso hijo para Vite. Matar solo npm deja vivo el servidor
  // y puede mantener las tuberías abiertas, bloqueando GitHub Actions.
  try { if (server.pid) process.kill(-server.pid, 'SIGTERM'); } catch { /* ya terminó */ }
  server.stdout.destroy(); server.stderr.destroy();
}
