// Screenshot delle tavole dei simboli generate da tests/unit/glyphSheet.test.ts.
// Uso: GLYPH_SHEET=/tmp/sheet npx vitest run tests/unit/glyphSheet.test.ts && node scripts/glyph-sheet.mjs /tmp/sheet
import { chromium } from 'playwright';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(process.argv[2] ?? '/tmp/sheet');
const scale = Number(process.env.SCALE ?? 1);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1284, height: 800 }, deviceScaleFactor: scale });
for (const f of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
  await page.goto('file://' + dir + '/' + f);
  await page.screenshot({ path: `${dir}/${f.replace('.html', '.png')}`, fullPage: true });
}
await browser.close();
