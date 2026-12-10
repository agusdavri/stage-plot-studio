/**
 * Tavola di tutti i simboli del catalogo, per controllarli a occhio.
 * Si attiva solo con GLYPH_SHEET=<cartella>: `GLYPH_SHEET=/tmp/sheet npx vitest run tests/unit/glyphSheet.test.ts`
 * poi `node scripts/glyph-sheet.mjs /tmp/sheet` per le immagini PNG.
 */
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadModels } from '../../src/library/loadModels';
import { CATEGORIES, LIBRARY } from '../../src/library/items';
import { glyphPrims } from '../../src/library/glyphs';
import { esc, itemColor, PALETTES, primsToSvg, type Theme } from '../../src/render/svg';

const OUT = process.env.GLYPH_SHEET;

it.skipIf(!OUT)('tavola dei simboli', async () => {
  await loadModels();
  mkdirSync(OUT!, { recursive: true });
  const only = process.env.GLYPH_CATS?.split(',');
  for (const theme of ['dark', 'light'] as Theme[]) {
    const pal = PALETTES[theme];
    for (const cat of CATEGORIES) {
      if (only && !only.includes(cat)) continue;
      const items = LIBRARY.filter((i) => i.cat === cat);
      const cells = items.map((i) => {
        const color = itemColor(i, pal);
        const m = Math.max(i.w, i.d);
        const sw = Math.max(0.008, Math.min(0.022, Math.min(i.w, i.d) * 0.035)) * (m / 1.2);
        const pad = m * 0.08;
        const svg = `<svg viewBox="${-i.w / 2 - pad} ${-i.d / 2 - pad} ${i.w + 2 * pad} ${i.d + 2 * pad}" width="${(150 * (i.w + 2 * pad)) / (m + 2 * pad)}" height="${(150 * (i.d + 2 * pad)) / (m + 2 * pad)}"><g stroke="${color}" stroke-width="${sw * 0.6}" stroke-linejoin="round" stroke-linecap="round">${primsToSvg(glyphPrims(i.glyph, i.w, i.d), color, pal.bg, sw * 0.6)}</g></svg>`;
        return `<div class="c"><div class="g">${svg}</div><div class="n">${esc(i.it)}</div><div class="id">${esc(i.id)} · ${esc(i.glyph)} · ${i.w}×${i.d}</div></div>`;
      });
      writeFileSync(
        `${OUT}/${theme}-${cat}.html`,
        `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:${pal.bg};color:${pal.ink};font:11px -apple-system,Helvetica,Arial;width:1260px}
.w{display:flex;flex-wrap:wrap;gap:6px}.c{width:168px;height:212px;border:1px solid ${pal.grid};border-radius:8px;display:flex;flex-direction:column;align-items:center;padding:4px}
.g{height:156px;display:flex;align-items:center;justify-content:center}.n{font-weight:600;text-align:center}.id{color:${pal.muted};font-size:9px;text-align:center}</style>
<h3>${cat} (${items.length})</h3><div class="w">${cells.join('')}</div>`,
      );
    }
  }
});
