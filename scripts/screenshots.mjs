// Screenshot del redesign: `npm run build && npx vite preview --port 4173` poi
// `node scripts/screenshots.mjs` (BASE per un altro indirizzo).
// Scrive in docs/screenshots/redesign/.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const OUT = 'docs/screenshots/redesign';
mkdirSync(OUT, { recursive: true });

const PAGES = ['plan', '3d', 'channels', 'patch', 'monitor', 'project', 'rider', 'calc', 'checks', 'export'];

async function open(browser, width, height, theme, start) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.getByTestId('dialog-welcome').waitFor();
  await page.waitForTimeout(400); // fine dell'animazione di apertura
  if (start) {
    await page.getByTestId(start).click();
    if (start === 'welcome-new') await createFromWizard(page);
    await page.getByTestId('dialog-welcome').waitFor({ state: 'detached' });
  }
  await page.mouse.move(0, height - 1);
  return { page, errors };
}

/** wizard "Nuovo progetto" (aperto da "welcome-new"): titolo e Crea */
async function createFromWizard(page, shotName) {
  await page.getByTestId('dialog-new-project').waitFor();
  await page.getByTestId('np-title').fill('Tour estivo 2027');
  await page.waitForTimeout(400);
  if (shotName) await shot(page, shotName);
  await page.getByTestId('np-create').click();
  await page.getByTestId('dialog-new-project').waitFor({ state: 'detached' });
}

async function go(page, tab, mobile) {
  await page.getByTestId(`${mobile ? 'mtab' : 'tab'}-${tab}`).click();
  if (tab === '3d') await page.getByTestId('canvas-3d').waitFor({ timeout: 20000 });
  await page.waitForTimeout(tab === '3d' ? 1500 : 400);
}

const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });

const browser = await chromium.launch();
const problems = [];
for (const theme of ['dark', 'light']) {
  const w = await open(browser, 1440, 900, theme);
  await shot(w.page, `1440-${theme}-welcome`);
  await w.page.getByTestId('welcome-new').click();
  await createFromWizard(w.page, `1440-${theme}-new-project`);
  await w.page.close();

  const e = await open(browser, 1440, 900, theme, 'welcome-new');
  await shot(e.page, `1440-${theme}-plan-empty`);
  await e.page.close();

  const x = await open(browser, 1440, 900, theme, 'welcome-example');
  for (const tab of PAGES) {
    await go(x.page, tab);
    await shot(x.page, `1440-${theme}-${tab}`);
  }
  // viste frontale e laterale e pianta con gerarchia spenta (confronto)
  await go(x.page, 'plan');
  for (const v of ['front', 'side']) {
    await x.page.getByTestId(`view-${v}`).click();
    await x.page.waitForTimeout(400);
    await shot(x.page, `1440-${theme}-plan-${v}`);
  }
  await x.page.getByTestId('view-plan').click();
  await x.page.getByTestId('hierarchy-toggle').click();
  await x.page.waitForTimeout(400);
  await shot(x.page, `1440-${theme}-plan-flat`);
  await x.page.getByTestId('hierarchy-toggle').click();
  problems.push(...x.errors, ...e.errors, ...w.errors);
  await x.page.close();
}
for (const [width, height] of [
  [1024, 768],
  [390, 844],
]) {
  const mobile = width < 640;
  const n = await open(browser, width, height, 'dark');
  await n.page.getByTestId('welcome-new').click();
  await createFromWizard(n.page, `${width}-dark-new-project`);
  await n.page.close();
  const e = await open(browser, width, height, 'dark', 'welcome-new');
  await shot(e.page, `${width}-dark-plan-empty`);
  await e.page.close();
  const x = await open(browser, width, height, 'dark', 'welcome-example');
  await shot(x.page, `${width}-dark-plan-example`);
  for (const tab of ['channels', 'export']) {
    await go(x.page, tab, mobile);
    await shot(x.page, `${width}-dark-${tab}`);
  }
  problems.push(...x.errors, ...e.errors);
  await x.page.close();
}
await browser.close();
if (problems.length) {
  console.error(problems);
  process.exit(1);
}
console.log(`ok: ${OUT}`);
