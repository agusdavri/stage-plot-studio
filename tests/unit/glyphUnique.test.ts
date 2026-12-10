import { beforeAll, describe, expect, it } from 'vitest';
import { loadModels } from '../../src/library/loadModels';
import { LIBRARY } from '../../src/library/items';
import { GLYPHS } from '../../src/library/glyphs';
import { FAMILY_VARIANTS } from '../../src/library/symbols';
import { MODEL_VARIANTS } from '../../src/library/modelGlyphs';

beforeAll(() => loadModels());

/**
 * Regola (decisione 54): ogni elemento del catalogo ha la sua sagoma. Due
 * elementi possono condividere un simbolo solo se sono lo stesso oggetto in
 * misure diverse, dichiarati in un gruppo VARIANTS dei file in src/library/symbols/.
 */
describe('simboli unici', () => {
  it('un simbolo condiviso solo tra varianti di misura dichiarate', () => {
    const groups = [...FAMILY_VARIANTS, ...MODEL_VARIANTS].map((g) => new Set(g));
    const byGlyph = new Map<string, string[]>();
    for (const i of LIBRARY) byGlyph.set(i.glyph, [...(byGlyph.get(i.glyph) ?? []), i.id]);
    const bad: string[] = [];
    for (const [g, ids] of byGlyph) {
      if (ids.length < 2) continue;
      if (!groups.some((s) => ids.every((id) => s.has(id)))) bad.push(`${g}: ${ids.join(', ')}`);
    }
    expect(bad).toEqual([]);
  });
  it('nessun simbolo è la copia di un altro', () => {
    const used = [...new Set(LIBRARY.map((i) => i.glyph))];
    const seen = new Map<string, string>();
    const dup: string[] = [];
    for (const g of used) {
      const key = JSON.stringify(GLYPHS[g](0.6, 0.5));
      if (seen.has(key)) dup.push(`${g} = ${seen.get(g) ?? seen.get(key)}`);
      else seen.set(key, g);
    }
    expect(dup).toEqual([]);
  });
  it('le varianti dichiarate esistono nel catalogo', () => {
    const ids = new Set(LIBRARY.map((i) => i.id));
    for (const g of [...FAMILY_VARIANTS, ...MODEL_VARIANTS]) for (const id of g) expect(ids.has(id), id).toBe(true);
  });
});
