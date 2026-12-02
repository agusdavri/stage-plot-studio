import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function startEmpty(page: Page) {
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await expect(page.getByTestId('dialog-welcome')).toBeHidden();
}

async function addItem(page: Page, query: string, id: string) {
  await page.getByTestId('lib-search').fill(query);
  await page.locator(`[data-item="${id}"]`).first().click();
}

const rows = (page: Page) => page.locator('[data-testid=channel-table] tbody tr[data-ch]');

test('crea progetto, aggiunge elementi e genera canali', async ({ page }) => {
  await startEmpty(page);
  await page.getByTestId('project-title').fill('Prova E2E');
  await page.getByTestId('project-title').press('Enter');
  await addItem(page, 'batteria 5', 'drumkit-5');
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(1);
  await expect(rows(page)).toHaveCount(10);
  await addItem(page, 'voce principale', 'vox-lead');
  await expect(rows(page)).toHaveCount(11);
  await addItem(page, 'spia 12', 'wedge-12');
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(3);
  // canale manuale
  await page.getByTestId('add-channel').click();
  await expect(rows(page)).toHaveCount(12);
  // annulla / ripeti
  await page.getByTestId('undo').click();
  await expect(rows(page)).toHaveCount(11);
  await page.getByTestId('redo').click();
  await expect(rows(page)).toHaveCount(12);
  // rigenerazione dei canali dell'oggetto selezionato
  await page.locator('[data-testid=canvas] .obj').last().click();
  await expect(page.getByTestId('gen-channels')).toBeVisible();
});

test('salva in locale e ricarica', async ({ page }) => {
  await startEmpty(page);
  await page.getByTestId('project-title').fill('Persistenza');
  await page.getByTestId('project-title').press('Enter');
  await addItem(page, 'basso', 'bass-stack');
  await expect(rows(page)).toHaveCount(2);
  await page.waitForTimeout(1500); // salvataggio automatico (debounce)
  await page.reload();
  await expect(page.getByTestId('dialog-welcome')).toHaveCount(0);
  await expect(page.getByTestId('project-title')).toHaveValue('Persistenza');
  await expect(rows(page)).toHaveCount(2);
});

test('esporta PDF, PNG, SVG e .spstudio, poi riapre il file', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('tab-export').click();

  const dl = async (testid: string) => {
    const [d] = await Promise.all([
      page.waitForEvent('download', { timeout: 60_000 }),
      page.getByTestId(testid).click(),
    ]);
    const path = await d.path();
    return { name: d.suggestedFilename(), bytes: readFileSync(path!) };
  };

  const pdf = await dl('export-pdf');
  expect(pdf.name).toMatch(/\.pdf$/);
  expect(pdf.bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(pdf.bytes.length).toBeGreaterThan(30_000);

  const png = await dl('export-png');
  expect(png.name).toMatch(/\.png$/);
  expect([...png.bytes.subarray(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');

  const svg = await dl('export-svg');
  expect(svg.name).toMatch(/\.svg$/);
  expect(svg.bytes.toString()).toContain('<svg');

  const dxf = await dl('export-dxf');
  expect(dxf.bytes.toString()).toContain('ENTITIES');

  const csv = await dl('export-csv-inputs');
  expect(csv.bytes.toString()).toContain('Kick');

  const sps = await dl('export-spstudio');
  expect(sps.name).toMatch(/\.spstudio$/);
  expect(sps.bytes[0]).toBe(0x1f); // gzip

  // riapre il file salvato in un progetto vuoto
  await page.getByTestId('file-menu').click();
  await page
    .getByText(/Nuovo progetto/)
    .first()
    .click();
  await page.getByTestId('welcome-new').click();
  await expect(rows(page)).toHaveCount(0);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    (async () => {
      await page.getByTestId('file-menu').click();
      await page.getByTestId('menu-open').click();
    })(),
  ]);
  await chooser.setFiles({ name: 'progetto.spstudio', mimeType: 'application/gzip', buffer: sps.bytes });
  await expect(page.getByTestId('project-title')).toHaveValue(/Tour estivo/);
  await expect(rows(page)).toHaveCount(25);
});

test('apre la vista 3D ed esporta PNG 3D', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('tab-3d').click();
  const canvas = page.getByTestId('canvas-3d');
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  const box = await canvas.boundingBox();
  expect(box!.width).toBeGreaterThan(400);
  await page.getByTestId('preset-top').click();
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-3d-png').click()]);
  expect(d.suggestedFilename()).toMatch(/\.png$/);
});

test('link di condivisione in sola lettura e copia modificabile', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('tab-export').click();
  await page.getByText('Crea link').click();
  const url = await page.getByTestId('share-url').inputValue();
  expect(url).toContain('#view=');
  await page.goto(url);
  await page.reload();
  await expect(page.getByText('SOLA LETTURA', { exact: true })).toBeVisible();
  await expect(page.getByTestId('add-channel')).toBeDisabled();
  await page.getByTestId('ro-copy').click();
  await expect(page.getByText('SOLA LETTURA', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('add-channel')).toBeEnabled();
});

test('palette comandi, scorciatoie e lingua', async ({ page }) => {
  await startEmpty(page);
  await page.keyboard.press('Control+k');
  await expect(page.getByTestId('palette')).toBeVisible();
  await page.keyboard.type('spia 12');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByTestId('dialog-shortcuts')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('lang-select').selectOption('en');
  await expect(page.getByTestId('tab-channels')).toContainText('Channels');
});

test('template e pagine principali senza errori', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.getByTestId('tpl-festival').click();
  for (const tab of ['channels', 'patch', 'monitor', 'project', 'rider', 'calc', 'checks', 'export', 'plan']) {
    await page.getByTestId(`tab-${tab}`).click();
    await expect(page.locator('.workspace')).toBeVisible();
  }
  await page.getByTestId('tab-calc').click();
  await page.getByTestId('calc-delay').locator('input').fill('34.3');
  await expect(page.getByTestId('calc-delay-result')).toContainText('99,8');
  expect(errors).toEqual([]);
});
