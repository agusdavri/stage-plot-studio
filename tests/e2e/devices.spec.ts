import { devices, expect, test, type Page } from '@playwright/test';

/** Uso su telefono, tablet e trackpad: gesti, barra in basso, pannelli a foglio. */

type Sps = {
  ui: { selection: string[]; zoom: number; panX: number; panY: number };
  scene: { objects: { id: string; type: string; x: number; y: number }[] };
};
const state = (page: Page) =>
  page.evaluate(() => {
    const s = (window as unknown as { __sps: Sps }).__sps;
    return {
      sel: s.ui.selection.length,
      zoom: s.ui.zoom,
      panX: s.ui.panX,
      panY: s.ui.panY,
      objects: JSON.stringify(s.scene.objects),
      n: s.scene.objects.length,
    };
  });

async function openExample(page: Page) {
  await page.goto('/');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('dialog-welcome').waitFor({ state: 'detached' });
  await page.waitForFunction(() => (window as unknown as { __sps: Sps }).__sps.ui.zoom > 0);
  await page.waitForTimeout(300);
}

/** posizione sullo schermo di un oggetto della pianta */
const at = (page: Page, re: string) =>
  page.evaluate((re) => {
    const s = (window as unknown as { __sps: Sps }).__sps;
    const o = s.scene.objects.find((x) => new RegExp(re).test(x.type))!;
    const r = document.querySelector('svg.editor')!.getBoundingClientRect();
    return { x: r.left + o.x * s.ui.zoom + s.ui.panX, y: r.top + o.y * s.ui.zoom + s.ui.panY };
  }, re);

test.describe('telefono', () => {
  const { defaultBrowserType: _b, ...iphone } = devices['iPhone 13'];
  void _b;
  test.use(iphone);

  test('un tocco seleziona, trascinare un oggetto non selezionato sposta la vista', async ({ page, context }) => {
    await openExample(page);
    const p = await at(page, '^drumkit');
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.getByTestId('touch-sel')).toBeVisible();
    await page.getByTestId('touch-done').tap();
    const before = await state(page);
    const cdp = await context.newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', p.x, p.y);
    for (let i = 1; i < 6; i++) await send('touchMove', p.x + i * 10, p.y);
    await send('touchEnd');
    const after = await state(page);
    expect(after.panX).toBeGreaterThan(before.panX + 30);
    expect(after.objects).toBe(before.objects);
  });

  test('tenendo premuto si apre il menu, e alzare il dito non attiva nessuna voce', async ({ page, context }) => {
    await openExample(page);
    const p = await at(page, '^drumkit');
    const before = await state(page);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
    await expect(page.getByRole('menu')).toBeVisible();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(200);
    await expect(page.getByRole('menu')).toBeVisible();
    expect((await state(page)).objects).toBe(before.objects);
    // il menu sta tutto nello schermo
    const box = (await page.getByRole('menu').boundingBox())!;
    const vp = page.viewportSize()!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
    await page.getByRole('menuitem').filter({ hasText: 'Duplica' }).tap();
    expect((await state(page)).n).toBeGreaterThan(before.n);
  });

  test('libreria, proprietà e pagine secondarie si raggiungono col pollice', async ({ page }) => {
    await openExample(page);
    const n = (await state(page)).n;
    await page.getByTestId('touch-add').tap();
    await page.locator('.lib-item').first().tap();
    expect((await state(page)).n).toBe(n + 1);
    await page.getByTestId('touch-props').tap();
    await expect(page.getByTestId('props-close')).toBeVisible();
    await page.getByTestId('props-close').tap();
    for (const tab of ['patch', 'monitor', 'rider', 'checks', 'calc']) {
      await page.getByTestId('mtab-more').tap();
      await page.getByTestId(`sheet-${tab}`).tap();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, tab).toBeLessThanOrEqual(0);
    }
  });
});

test('trackpad: due dita spostano la pianta, il pizzico fa zoom', async ({ page }) => {
  await openExample(page);
  const p = await at(page, '^drumkit');
  await page.mouse.move(p.x, p.y);
  const a = await state(page);
  await page.mouse.wheel(14, 9);
  await page.waitForTimeout(100);
  const b = await state(page);
  expect(b.zoom).toBe(a.zoom);
  expect(b.panX).toBeCloseTo(a.panX - 14, 0);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -40);
  await page.keyboard.up('Control');
  await page.waitForTimeout(100);
  expect((await state(page)).zoom).toBeGreaterThan(b.zoom);
});
