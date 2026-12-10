import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** wizard "Nuovo progetto" con il preset predefinito: basta il titolo */
async function createFromWizard(page: Page, title = 'Prova') {
  await expect(page.getByTestId('dialog-new-project')).toBeVisible();
  await page.getByTestId('np-title').fill(title);
  await page.getByTestId('np-create').click();
  await expect(page.getByTestId('dialog-new-project')).toBeHidden();
}

async function startEmpty(page: Page) {
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await createFromWizard(page);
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
  await page.getByTestId('menu-new').click();
  await createFromWizard(page, 'Vuoto');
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
  // lingua e tema sono nel menu "Altro"
  await page.getByTestId('file-menu').click();
  await page.getByTestId('lang-select').selectOption('en');
  await expect(page.getByTestId('tab-channels')).toContainText('Channels');
});

test('primo utilizzo: palco vuoto, batteria e voce, canali, PDF senza istruzioni', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  // 1. benvenuto: la scelta principale è "Nuovo progetto"
  await page.getByTestId('welcome-new').click();
  await createFromWizard(page);
  // 2. la pianta vuota dice cosa fare e propone elementi da aggiungere con un clic
  const empty = page.getByTestId('plan-empty');
  await expect(empty).toBeVisible();
  await expect(empty).toContainText('Libreria');
  await page.getByTestId('suggest-drumkit-5').click();
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(1);
  await expect(empty).toHaveCount(0);
  // 3. la voce dalla libreria (sezione "Più usati" aperta di default)
  await page.locator('[data-item="vox-lead"]').first().click();
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(2);
  // 4. i canali sono già generati: la scheda Canali li mostra
  await page.getByTestId('tab-channels').click();
  await expect(rows(page)).toHaveCount(11);
  // 5. "Esporta" è l'azione primaria sempre visibile; il PDF è in evidenza
  await page.getByTestId('tab-export').click();
  await expect(page.getByTestId('export-summary')).toBeVisible();
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-pdf').click()]);
  expect(d.suggestedFilename()).toMatch(/\.pdf$/);
  // nessun tour né overlay da chiudere
  await expect(page.locator('.tour, [data-tour]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('pulsanti solo icona: nome accessibile e tooltip con scorciatoia', async ({ page }) => {
  await startEmpty(page);
  const unnamed = await page.$$eval(
    'button.icon',
    (els) => els.filter((b) => !b.getAttribute('aria-label') && !b.textContent?.trim()).length,
  );
  expect(unnamed).toBe(0);
  await page.getByTestId('undo').hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip).toBeVisible();
  await expect(tip.locator('kbd')).toContainText('Z');
  // da tastiera il tooltip compare subito al focus
  await page.keyboard.press('Escape');
  await page.getByTestId('open-palette').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(tip).toBeVisible();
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

test('tastiera: ogni elemento raggiunto con Tab ha il focus visibile', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await expect(page.getByTestId('dialog-welcome')).toBeHidden();
  const missing: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
      const id =
        el.dataset.testid || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || el.tagName;
      return { id, ring };
    });
    if (!info) continue;
    seen.add(info.id);
    if (!info.ring) missing.push(info.id);
  }
  expect(seen.size).toBeGreaterThan(20);
  expect(missing).toEqual([]);
});

test('telefono: navigazione tra le pagine dalla barra in basso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('mtab-channels').click();
  await expect(page.getByTestId('page-channels')).toBeVisible();
  await page.getByTestId('mtab-export').click();
  await expect(page.getByTestId('export-pdf')).toBeInViewport();
  await page.getByTestId('mtab-plan').click();
  await expect(page.getByTestId('canvas')).toBeVisible();
});

test('tablet: pizzico a due dita per lo zoom e dito su spazio vuoto per spostare', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await createFromWizard(page);
  const zoom = () => page.evaluate(() => (window as unknown as { __sps: { ui: { zoom: number } } }).__sps.ui.zoom);
  const pan = () => page.evaluate(() => (window as unknown as { __sps: { ui: { panX: number } } }).__sps.ui.panX);
  const touch = (type: string, id: number, x: number, y: number) =>
    page.evaluate(
      ([type, id, x, y]) => {
        const svg = document.querySelector('[data-testid=canvas] svg.editor')!;
        svg.dispatchEvent(
          new PointerEvent(type as string, {
            pointerId: id as number,
            pointerType: 'touch',
            clientX: x as number,
            clientY: y as number,
            bubbles: true,
            isPrimary: id === 1,
          }),
        );
      },
      [type, id, x, y],
    );
  // la pianta si adatta alla finestra dopo la chiusura del benvenuto: aspetta che lo zoom sia stabile
  let z0 = await zoom();
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(100);
    const z = await zoom();
    if (z === z0) break;
    z0 = z;
  }
  await touch('pointerdown', 1, 600, 300);
  await touch('pointerdown', 2, 700, 300);
  await touch('pointermove', 2, 800, 300);
  await touch('pointerup', 2, 800, 300);
  await touch('pointerup', 1, 600, 300);
  expect(await zoom()).toBeCloseTo(z0 * 2, 1);
  const p0 = await pan();
  await touch('pointerdown', 1, 600, 150);
  await touch('pointermove', 1, 680, 150);
  await touch('pointerup', 1, 680, 150);
  expect(await pan()).toBeCloseTo(p0 + 80, 0);
});

test("offline: dopo la prima visita l'app si apre senza rete, 3D compreso", async ({ page, context }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  // il service worker controlla la pagina solo dopo aver salvato tutti i file in cache
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.waitForTimeout(1500); // salvataggio automatico del progetto
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('project-title')).toHaveValue(/Tour estivo/);
  await page.getByTestId('tab-3d').click();
  await expect(page.getByTestId('canvas-3d')).toBeVisible({ timeout: 20_000 });
  await context.setOffline(false);
});

test('vista frontale: trascinare un oggetto cambia posizione e altezza', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await createFromWizard(page);
  await page.getByTestId('suggest-wedge-12').click();
  const obj = () =>
    page.evaluate(() => {
      const s = (window as unknown as { __sps: { scene: { objects: { x: number; z: number }[] } } }).__sps;
      return { x: s.scene.objects[0].x, z: s.scene.objects[0].z };
    });
  const before = await obj();
  await page.getByTestId('view-front').click();
  await page.keyboard.press('Escape');
  // centro dell'oggetto sullo schermo, ricavato dal riquadro di selezione dopo un clic
  const zoom = await page.evaluate(() => (window as unknown as { __sps: { ui: { zoom: number } } }).__sps.ui.zoom);
  const box = await page.locator('[data-testid=canvas] svg.editor').boundingBox();
  const ui = await page.evaluate(
    () => (window as unknown as { __sps: { ui: { panX: number; panY: number } } }).__sps.ui,
  );
  const stageH = await page.evaluate(
    () => (window as unknown as { __sps: { scene: { stage: { height: number } } } }).__sps.scene.stage.height,
  );
  const sx = box!.x + ui.panX + before.x * zoom;
  const sy = box!.y + ui.panY - (stageH + 0.1) * zoom;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 1 * zoom, sy - 0.5 * zoom, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('elev-selection')).toBeVisible();
  const after = await obj();
  expect(after.x).toBeCloseTo(before.x + 1, 1);
  expect(after.z).toBeCloseTo(before.z + 0.5, 1);
  await page.keyboard.press('Control+z');
  expect((await obj()).z).toBeCloseTo(before.z, 2);
});

test('wizard: titolo e misure scelte diventano il palco in pianta', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  const dlg = page.getByTestId('dialog-new-project');
  await expect(dlg).toBeVisible();
  // il titolo è obbligatorio e ha il focus
  await expect(page.getByTestId('np-title')).toBeFocused();
  await page.getByTestId('np-create').click();
  await expect(dlg.getByRole('alert')).toBeVisible();
  await page.getByTestId('np-preset-festival').click();
  await expect(page.getByTestId('np-width')).toHaveValue('14');
  await page.getByTestId('np-title').fill('Festival E2E');
  await page.getByTestId('np-width').fill('12');
  await page.getByTestId('np-depth').fill('8');
  await expect(dlg.locator('figcaption')).toContainText('12 × 8 m');
  // Invio crea il progetto
  await page.getByTestId('np-depth').press('Enter');
  await expect(dlg).toBeHidden();
  const stage = await page.evaluate(() => {
    const s = (
      window as unknown as {
        __sps: {
          project: { meta: { title: string } };
          scene: { stage: { width: number; depth: number; height: number } };
        };
      }
    ).__sps;
    return { title: s.project.meta.title, ...s.scene.stage };
  });
  expect(stage).toMatchObject({ title: 'Festival E2E', width: 12, depth: 8, height: 1.8 });
  await expect(page.getByTestId('save-location')).toContainText('Browser');
  await expect(page.getByTestId('project-title')).toHaveValue('Festival E2E');
});

test('wizard: "File sul computer" senza File System Access API scarica il file', async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as unknown as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await page.getByTestId('np-title').fill('Senza API');
  await page.getByTestId('np-target-file').check();
  await expect(page.getByTestId('dialog-new-project')).toContainText('scaricherà');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('np-create').click()]);
  expect(download.suggestedFilename()).toBe('Senza-API.spstudio');
  await expect(page.getByTestId('save-location')).toContainText('Browser');
});

test('wizard: "File sul computer" collega un file e lo riscrive a ogni modifica', async ({ page }) => {
  // finto selettore di file: registra cosa scrive l'app
  await page.addInitScript(() => {
    const w = window as unknown as { __writes: number; showSaveFilePicker: unknown };
    w.__writes = 0;
    w.showSaveFilePicker = async (o: { suggestedName: string }) => ({
      name: o.suggestedName,
      createWritable: async () => ({ write: async () => void w.__writes++, close: async () => {} }),
      queryPermission: async () => 'granted',
      requestPermission: async () => 'granted',
    });
  });
  await page.goto('./');
  await page.getByTestId('welcome-new').click();
  await page.getByTestId('np-title').fill('Su disco');
  await page.getByTestId('np-target-file').check();
  await page.getByTestId('np-create').click();
  await expect(page.getByTestId('dialog-new-project')).toBeHidden();
  await expect(page.getByTestId('save-location')).toContainText('Su-disco.spstudio');
  const writes = () => page.evaluate(() => (window as unknown as { __writes: number }).__writes);
  const before = await writes();
  expect(before).toBeGreaterThan(0);
  await page.getByTestId('suggest-wedge-12').click();
  await expect.poll(writes).toBeGreaterThan(before);
  await expect(page.getByTestId('save-status')).toContainText('Salvato');
});

test('gerarchia visiva: americana attenuata, selezione al 100%, interruttore spento', async ({ page }) => {
  await startEmpty(page);
  await addItem(page, 'truss-sq-2m', 'truss-sq-2m');
  await addItem(page, 'person-singer', 'person-singer');
  await page.keyboard.press('Escape');
  const bg = page.locator('[data-testid=canvas] .obj[data-tier=bg]');
  await expect(bg).toHaveCount(1);
  await expect(bg).toHaveAttribute('opacity', '0.3');
  const id = await bg.getAttribute('data-id');
  const truss = page.locator(`[data-testid=canvas] .obj[data-id="${id}"]`);
  await truss.click();
  await expect(truss).toHaveAttribute('data-tier', 'fg');
  await expect(truss).not.toHaveAttribute('opacity', /.*/);
  await page.keyboard.press('Escape');
  await expect(truss).toHaveAttribute('opacity', '0.3');
  await page.getByTestId('hierarchy-toggle').click();
  await expect(page.getByTestId('hierarchy-toggle')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-testid=canvas] .obj.dim')).toHaveCount(0);
});

test('modelli di marca: ricerca, aggiunta e riapertura dopo il ricaricamento', async ({ page }) => {
  await startEmpty(page);
  await addItem(page, 'ulxd4q', 'm-shure-ulxd4q');
  await addItem(page, 'stratocaster', 'm-fender-stratocaster');
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(2);
  await expect(page.locator('[data-testid=canvas]')).toContainText('Shure ULXD4Q');
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator('[data-testid=canvas] .obj')).toHaveCount(2);
  await expect(page.locator('[data-testid=canvas]')).toContainText('Fender Stratocaster');
});

for (const vp of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`menu Griglia e Annota si aprono sopra la pianta e rispondono ai clic (${vp.width} px)`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('./');
    await page.getByTestId('welcome-example').click();
    // il menu stava dentro la barra (che scorre in orizzontale) e veniva tagliato: invisibile
    await page.getByTestId('grid-menu').click();
    const show = page.getByTestId('grid-visible');
    await expect(show).toBeVisible();
    // senza scorrere nulla, il punto al centro della casella deve appartenere al pannello
    const onTop = await show.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !!hit && !!el.closest('.menu')?.contains(hit);
    });
    expect(onTop).toBe(true);
    const before = await show.isChecked();
    await show.click(); // fallisce se un altro elemento copre la casella
    await expect(show).toBeChecked({ checked: !before });
    await page.keyboard.press('Escape');
    await expect(show).toBeHidden();
    await page.getByTestId('annotate-menu').click();
    await page.getByTestId('tool-text').click();
    await expect(page.locator('.annotate.on')).toHaveCount(1);
  });
}

test('menu Aggiungi uscita sopra la tabella e dentro la finestra anche se è alto', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('tab-channels').click();
  await page.getByTestId('add-output').click();
  const menu = page.getByTestId('add-output').locator('xpath=..').locator('.menu');
  await expect(menu).toBeVisible();
  // prima le voci finivano sotto le righe della tabella e oltre il bordo della finestra
  const res = await menu.evaluate((m) => {
    const mr = m.getBoundingClientRect();
    const first = m.querySelector('button')!.getBoundingClientRect();
    const hit = document.elementFromPoint(first.x + first.width / 2, first.y + first.height / 2);
    return { inside: mr.top >= 0 && mr.bottom <= innerHeight, onTop: m.contains(hit) };
  });
  expect(res).toEqual({ inside: true, onTop: true });
  const before = await page.locator('[data-testid=page-channels] tr').count();
  await menu.locator('button').first().click();
  await expect(page.locator('[data-testid=page-channels] tr')).not.toHaveCount(before);
});

test('lista canali: caselle di selezione, spostamento di gruppo, colonne nascoste', async ({ page }) => {
  await startEmpty(page);
  await page.getByTestId('tab-channels').click();
  await page.getByTestId('ch-templates').first().click();
  await page.locator('.menu button').first().click();
  const table = page.locator('[data-testid=page-channels] [data-testid=channel-table]');
  const names = () =>
    table.locator('[data-testid^=ch-name-]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  const before = await names();
  expect(before.length).toBeGreaterThan(4);
  // due caselle: selezione additiva senza tasti modificatori
  await page.getByTestId('ch-sel-2').check();
  await page.getByTestId('ch-sel-4').check();
  await expect(page.getByTestId('ch-selbar')).toContainText('2');
  await page.getByTestId('ch-move-up').click();
  const after = await names();
  expect(after.slice(0, 4)).toEqual([before[1], before[0], before[3], before[2]]);
  // shift + clic su un'altra riga: intervallo, senza selezionare il testo delle celle
  await table.locator('tbody tr[data-ch="6"] td.num').click({ modifiers: ['Shift'] });
  expect(await page.evaluate(() => String(window.getSelection()))).toBe('');
  // seleziona tutto / niente dall'intestazione
  await page.getByTestId('ch-select-all').check();
  await expect(page.getByTestId('ch-selbar')).toContainText(String(before.length));
  await page.getByTestId('ch-clear-sel').click();
  await expect(page.getByTestId('ch-selbar')).toHaveCount(0);
  // colonne: nascoste e ricordate dopo il ricaricamento
  const cols = table.locator('thead th');
  const n = await cols.count();
  await page.getByTestId('ch-columns').first().click();
  await page.getByTestId('ch-col-source').uncheck();
  await expect(cols).toHaveCount(n - 1);
  await page.waitForTimeout(1200);
  await page.reload();
  await page.getByTestId('tab-channels').click();
  await expect(cols).toHaveCount(n - 1);
  // elimina i canali selezionati
  await page.getByTestId('ch-sel-1').check();
  await page.getByTestId('ch-sel-2').check();
  await page.getByTestId('ch-delete-sel').click();
  await expect(table.locator('tbody tr[data-ch]')).toHaveCount(before.length - 2);
});

test('musicisti 3D: due tastiere della stessa persona, campo nel pannello e interruttore', async ({ page }) => {
  await startEmpty(page);
  await addItem(page, 'tastiera 76', 'keyboard-76');
  await addItem(page, 'synth 49', 'synth-49');
  const objs = page.locator('[data-testid=canvas] .obj');
  await expect(objs).toHaveCount(2);
  // una tastiera selezionata: campo "Suonato da" con la spiegazione di cosa succede in 3D
  await objs.first().click();
  await expect(page.getByTestId('prop-performer')).toBeVisible();
  await expect(page.getByTestId('prop-performer-hint')).toBeVisible();
  // entrambe selezionate: "Stesso musicista" dà lo stesso nome a tutte e due
  await objs.last().click({ modifiers: ['Shift'] });
  await page.getByTestId('perf-same').click();
  await page.keyboard.press('Escape');
  await objs.first().click();
  const name = await page.getByTestId('prop-performer').inputValue();
  expect(name).not.toBe('');
  await page.keyboard.press('Escape');
  await objs.last().click();
  await expect(page.getByTestId('prop-performer')).toHaveValue(name);
  await expect(page.getByTestId('prop-performer-hint')).toContainText(/Tastiera|Keyboard/);
  // strumento di scorta: il campo si disattiva
  await page.getByTestId('prop-performer-none').check();
  await expect(page.getByTestId('prop-performer')).toBeDisabled();
  // vista 3D: l'interruttore dei musicisti c'è ed è acceso
  await page.getByTestId('tab-3d').click();
  await expect(page.getByTestId('canvas-3d')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('opt3d-musicians')).toBeChecked();
  await page.getByTestId('opt3d-musicians').uncheck();
  await expect(page.getByTestId('opt3d-musicians')).not.toBeChecked();
});

/** nessun testo o forma delle etichette con un tratto colorato più largo di 0,1 m (la "macchia" arancione) */
async function wideLabelStrokes(page: Page) {
  return page.evaluate(
    () =>
      [...document.querySelectorAll('[data-testid=canvas] .plan-labels :is(text, rect, circle, line, path, polyline)')]
        .map((el) => {
          const cs = getComputedStyle(el);
          const transparent = cs.stroke === 'none' || /rgba\(0, 0, 0, 0\)|#0000/.test(cs.stroke);
          return transparent ? 0 : parseFloat(cs.strokeWidth);
        })
        .filter((w) => w > 0.1).length,
  );
}

test('selezione in pianta con etichette numerate: niente macchie, quote leggibili, multipla e ruotata', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await expect(page.locator('[data-testid=canvas] .obj').first()).toBeVisible();
  await page.evaluate(() =>
    (
      window as unknown as {
        __sps: { commit: (l: string, fn: (d: { settings: { labels: { layout: string } } }) => void) => void };
      }
    ).__sps.commit('numeri', (d) => {
      d.settings.labels.layout = 'numbers';
    }),
  );
  const items = page.locator('[data-testid=canvas] .obj');
  const ids = await items.evaluateAll((els) => els.map((e) => e.getAttribute('data-id')!));
  const sps = (fn: string, ...args: unknown[]) =>
    page.evaluate(
      ([f, a]) => {
        const s = (window as unknown as { __sps: Record<string, (...x: unknown[]) => void> }).__sps;
        s[f as string](...(a as unknown[]));
      },
      [fn, args] as const,
    );

  // selezione singola: etichetta evidenziata solo nel colore, quote con alone
  await sps('select', [ids[20]]);
  await expect(page.locator(`.plan-labels [data-label="${ids[20]}"] rect`)).toBeVisible();
  expect(await wideLabelStrokes(page)).toBe(0);
  const dimTexts = page.locator('[data-testid=canvas] text[font-family^="JetBrains"][stroke-width]');
  expect(await dimTexts.count()).toBeGreaterThan(0);
  await expect(page.locator('[data-handle="rotate"]')).toHaveCount(1);

  // passaggio del mouse su un altro oggetto
  await items.nth(10).hover({ force: true });
  expect(await wideLabelStrokes(page)).toBe(0);

  // selezione multipla
  await sps('select', [ids[20], ids[22], ids[25]]);
  await expect(page.locator('[data-handle]')).toHaveCount(0);
  expect(await wideLabelStrokes(page)).toBe(0);

  // oggetto ruotato: maniglie nel riquadro ruotato, etichetta sempre pulita
  await page.evaluate((id) => {
    const s = (
      window as unknown as {
        __sps: {
          commit: (l: string, fn: (d: unknown, sc: { objects: { id: string; rotation: number }[] }) => void) => void;
        };
      }
    ).__sps;
    s.commit('ruota', (_d, sc) => {
      sc.objects.find((o) => o.id === id)!.rotation = 35;
    });
  }, ids[20]);
  await sps('select', [ids[20]]);
  await expect(page.locator('[data-handle="rotate"]').locator('xpath=..')).toHaveAttribute('transform', /rotate\(35\)/);
  expect(await wideLabelStrokes(page)).toBe(0);
});

test('esporta: anteprima con le pagine delle sezioni e scelte ricordate', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('welcome-example').click();
  await page.getByTestId('tab-export').click();
  // il documento è costruito subito: ogni sezione mostra la sua pagina
  await expect(page.getByTestId('exp-page-bom')).toBeVisible({ timeout: 30000 });
  const count = page.getByTestId('export-pagecount');
  await expect(count).toContainText(/\d+/);
  const before = Number((await count.textContent())!.match(/\d+/)![0]);
  await page.getByTestId('exp-sec-cover').uncheck();
  await expect(page.getByTestId('exp-page-cover')).toHaveCount(0);
  await expect(page.getByTestId('exp-page-plan')).toHaveText('p. 1');
  await expect(count).toContainText(`${before - 1} `);
  // ricordata dopo aver ricaricato la pagina (progetto e browser)
  await page.reload();
  await page.getByTestId('tab-export').click();
  await expect(page.getByTestId('exp-sec-cover')).not.toBeChecked();
  await page.getByTestId('export-reset').click();
  await expect(page.getByTestId('exp-sec-cover')).toBeChecked();
});
