// Screenshot della vista 3D (prima/dopo): `npm run build && npx vite preview --port 4173`
// poi `node scripts/shots3d.mjs <cartella>` (es. before, after). Scrive in docs/screenshots/3d/<cartella>/.
// Con FPS=1 misura anche i fotogrammi al secondo (rAF per 5 s, camera in orbita) con 120 oggetti in più.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const TAG = process.argv[2] ?? 'after';
const OUT = `docs/screenshots/3d/${TAG}`;
mkdirSync(OUT, { recursive: true });

/** primi piani della scena di esempio (coordinate in metri, palco alto 1,2 m) */
const CLOSEUPS = {
  drums: { pos: [2.2, 3.1, 4.9], target: [0, 1.95, 1.75] },
  backline: { pos: [1.4, 2.7, 4.8], target: [3.4, 1.75, 1.5] },
  singer: { pos: [1.5, 2.55, 7.4], target: [0, 2.1, 4.9] },
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
const problems = [];

async function open(theme) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
    deviceScaleFactor: 2,
  });
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(BASE);
  await page.getByTestId('dialog-welcome').waitFor();
  await page.waitForTimeout(400);
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('dialog-welcome').waitFor({ state: 'detached' });
  await page.getByTestId('tab-3d').click();
  await page.getByTestId('canvas-3d').waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__stageio3d, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.mouse.move(700, 899);
  return page;
}

const hasQuality = async (page) => page.evaluate(() => !!window.__stageio3d.setQuality);
async function cam(page, v) {
  await page.evaluate((v) => window.__stageio3d.setCamera(v.pos, v.target), v);
  await page.waitForTimeout(900);
}
// JPEG: a scala 2 i PNG pesano ~2 MB l'uno, troppo per il repository
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 84 });

for (const theme of ['dark', 'light']) {
  const page = await open(theme);
  const q = await hasQuality(page);
  if (q) {
    await page.evaluate(() => window.__stageio3d.setQuality('presentation'));
    await page.waitForTimeout(1500);
  }
  await page.getByTestId('preset-foh').click();
  await page.waitForTimeout(1500);
  await shot(page, `${theme}-overview`);
  for (const [name, v] of Object.entries(CLOSEUPS)) {
    await cam(page, v);
    await shot(page, `${theme}-${name}`);
  }
  if (theme === 'dark') {
    // gerarchia spenta, stessa inquadratura d'insieme
    await page.getByTestId('preset-foh').click();
    await page.waitForTimeout(800);
    await page.getByTestId('hierarchy-3d').click();
    await page.waitForTimeout(1500);
    await shot(page, `${theme}-hierarchy-off`);
    await page.getByTestId('hierarchy-3d').click();
    await page.waitForTimeout(1000);
    if (q) {
      for (const p of ['draft', 'presentation']) {
        await page.evaluate((p) => window.__stageio3d.setQuality(p), p);
        await page.waitForTimeout(1800);
        await cam(page, CLOSEUPS.drums);
        await shot(page, `${theme}-quality-${p}`);
      }
    }
  }
  await page.close();
}

// pagina del PDF con l'immagine 3D
{
  const page = await open('light');
  await page.getByTestId('tab-export').click();
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 120000 }),
    page.getByTestId('export-pdf').click(),
  ]);
  const pdf = `/tmp/shots3d-${TAG}.pdf`;
  await dl.saveAs(pdf);
  try {
    // la pagina con il titolo "Viste 3D"
    let n = 1;
    for (let i = 1; i <= 12; i++) {
      const txt = execFileSync('pdftotext', ['-f', String(i), '-l', String(i), pdf, '-']).toString();
      if (/Viste 3D|3D views/.test(txt)) {
        n = i;
        break;
      }
    }
    execFileSync('pdftoppm', [
      '-r',
      '110',
      '-jpeg',
      '-f',
      String(n),
      '-l',
      String(n),
      '-singlefile',
      pdf,
      `${OUT}/pdf-page-3d`,
    ]);
  } catch (e) {
    problems.push('pdftoppm: ' + e.message);
  }
  await page.close();
}

if (process.env.FPS) {
  const page = await open('dark');
  const res = await page.evaluate(async () => {
    const h = window.__stageio3d;
    if (h.addStress) h.addStress(120);
    if (h.setQuality) h.setQuality('good');
    await new Promise((r) => setTimeout(r, 2500));
    return h.measureFps ? await h.measureFps(5000) : null;
  });
  writeFileSync(`${OUT}/fps.json`, JSON.stringify(res, null, 2));
  console.log('FPS', res);
  await page.close();
}

await browser.close();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
console.log('ok', OUT);
