// Screenshot dei simboli nella pianta di esempio (prima/dopo dei simboli unici).
// `npm run build && npx vite preview --port 4173`, poi `OUT=docs/screenshots/symbols/after node scripts/symbol-shots.mjs`
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const OUT = process.env.OUT ?? 'docs/screenshots/symbols/after';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const theme of ['dark', 'light']) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.getByTestId('dialog-welcome').waitFor();
  await page.waitForTimeout(400);
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('dialog-welcome').waitFor({ state: 'detached' });
  await page.mouse.move(0, 899);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/plan-${theme}.png` });
  // primo piano: tre scatti di zoom dal pulsante della pianta (centrato sulla vista)
  const zin = page.locator('.zoom-val').locator('xpath=following-sibling::button[1]');
  for (let i = 0; i < 4; i++) await zin.click();
  await page.mouse.move(0, 899);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/plan-zoom-${theme}.png` });
  if (errors.length) console.error(theme, errors);
  await page.close();
}
await browser.close();
