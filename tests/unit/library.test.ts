import { describe, it, expect } from 'vitest';
import { LIBRARY, CATEGORIES } from '../../src/library/items';
import { GLYPHS } from '../../src/library/glyphs';

describe('libreria', () => {
  it('ha almeno 400 elementi con id unici', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(400);
    expect(new Set(LIBRARY.map((i) => i.id)).size).toBe(LIBRARY.length);
  });
  it('ogni elemento ha categoria, glifo e dimensioni valide', () => {
    for (const i of LIBRARY) {
      expect(CATEGORIES).toContain(i.cat);
      expect(GLYPHS[i.glyph], i.id).toBeTruthy();
      expect(i.w).toBeGreaterThan(0);
      expect(i.d).toBeGreaterThan(0);
      expect(i.it.length).toBeGreaterThan(0);
      expect(i.en.length).toBeGreaterThan(0);
    }
  });
  it('ogni categoria è popolata', () => {
    for (const c of CATEGORIES)
      expect(
        LIBRARY.some((i) => i.cat === c),
        c,
      ).toBe(true);
  });
  it('ogni glifo produce primitive valide', () => {
    for (const [name, fn] of Object.entries(GLYPHS)) {
      const prims = fn(1, 0.6);
      expect(prims.length, name).toBeGreaterThan(0);
      for (const p of prims)
        for (const v of Object.values(p)) if (typeof v === 'number') expect(Number.isFinite(v), name).toBe(true);
    }
  });
});
