import { beforeAll, describe, it, expect } from 'vitest';
import { loadModels } from '../../src/library/loadModels';
import { LIBRARY, CATEGORIES, LIBRARY_BY_ID } from '../../src/library/items';
import { searchLibrary } from '../../src/library';
import { GLYPHS } from '../../src/library/glyphs';

// il catalogo completo comprende i modelli di marca, caricati a richiesta
beforeAll(() => loadModels());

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

describe('modelli di marca', () => {
  const ids = (q: string) => searchLibrary(q).map((i) => i.id);
  it('la ricerca trova i modelli per marca e sigla', () => {
    expect(ids('ulxd')).toContain('m-shure-ulxd4q');
    expect(ids('ulxd4q')).toContain('m-shure-ulxd4q');
    expect(ids('strat')).toContain('m-fender-stratocaster');
    expect(ids('m4')).toContain('m-d-b-m4');
    expect(ids('ew-dx')).toContain('m-sennheiser-ew-dx-em-4-dante');
    expect(ids('helical')).toContain('m-shure-ha-8089');
    expect(ids('sennheiser antenna').length).toBeGreaterThanOrEqual(3);
  });
  it('ogni modello ha marca, simbolo dedicato e dati coerenti', () => {
    const models = LIBRARY.filter((i) => i.id.startsWith('m-'));
    expect(models.length).toBeGreaterThanOrEqual(100);
    for (const m of models) {
      expect(m.model, m.id).toBeTruthy();
      expect(m.it.startsWith(m.model!), m.id).toBe(true);
      expect(GLYPHS[m.glyph], m.id).toBeTruthy();
      expect(m.h, m.id).toBeGreaterThan(0);
    }
    // le spie di marca creano un'uscita monitor, i palmari un canale radio
    expect(LIBRARY_BY_ID.get('m-d-b-m4')?.output).toBe('wedge');
    expect(LIBRARY_BY_ID.get('m-shure-ulxd2-sm58')?.ch?.[0].wl).toBe(true);
  });
  it('i simboli dei modelli restano dentro il riquadro', () => {
    for (const m of LIBRARY.filter((i) => i.id.startsWith('m-'))) {
      for (const p of GLYPHS[m.glyph](m.w, m.d)) {
        const xs: number[] = [];
        const ys: number[] = [];
        if (p.t === 'poly') p.pts.forEach((v, k) => (k % 2 ? ys : xs).push(v));
        else if (p.t === 'rect') {
          xs.push(p.x, p.x + p.w);
          ys.push(p.y, p.y + p.h);
        } else if (p.t === 'circle') {
          xs.push(p.cx - p.r, p.cx + p.r);
          ys.push(p.cy - p.r, p.cy + p.r);
        }
        for (const x of xs) expect(Math.abs(x), m.id).toBeLessThanOrEqual(m.w * 0.56);
        for (const y of ys) expect(Math.abs(y), m.id).toBeLessThanOrEqual(m.d * 0.56);
      }
    }
  });
});
