import { describe, it, expect } from 'vitest';
import { TEMPLATES, buildExampleProject } from '../../src/templates/projects';
import { stageAnnotations, renderPlanSvg, renderElevationSvg, dimensionSvg } from '../../src/render/svg';
import type { Rect } from '../../src/render/labels';

const hit = (a: Rect, b: Rect) => a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY;

const projects = [{ id: 'example', p: buildExampleProject() }, ...TEMPLATES.map((t) => ({ id: t.id, p: t.build() }))];

describe('testi fissi attorno al palco', () => {
  for (const { id, p } of projects)
    for (const scene of p.scenes)
      for (const wings of [0, 0.5, 2])
        for (const depth of [2, 4, 7])
          for (const lang of ['it', 'en'] as const)
            it(`${id}/${scene.name} quinte ${wings} profondità ${depth} ${lang}: quote e scritte dei lati non si toccano`, () => {
              const sc = { ...scene, stage: { ...scene.stage, wings, depth } };
              const r = stageAnnotations(sc, lang).rects;
              const pairs: [string, string][] = [
                ['sr', 'dimDText'],
                ['sr', 'dimDLine'],
                ['sl', 'dimDText'],
                ['upstage', 'dimWText'],
                ['upstage', 'dimWLine'],
                ['audience', 'dimWText'],
              ];
              for (const [a, b] of pairs) expect(hit(r[a], r[b]), `${a} / ${b}`).toBe(false);
            });

  it('le quote verticali si leggono dal basso e il numero sta fuori dalla linea', () => {
    // quota a sinistra del palco, linea a x = -1: il numero va verso -x (fuori), ruotato di -90°
    const svg = dimensionSvg(0, 0, 0, 4, '4 m', '#000', 1);
    expect(svg).toMatch(/rotate\(-90 /);
    expect(svg).not.toMatch(/rotate\(90 /);
  });

  it('niente caratteri fuori dai font standard del PDF nei testi fissi', () => {
    for (const { p } of projects) {
      const s = p.scenes[0];
      const plan = renderPlanSvg(p, s, { theme: 'light', lang: 'it' }).svg;
      expect(plan).not.toContain('▼');
      for (const v of ['front', 'side'] as const) {
        const e = renderElevationSvg(p, s, v, { theme: 'light', lang: 'it', viewTitle: false }).svg;
        expect(e).not.toContain('VISTA FRONTALE');
        expect(e).toContain('elev-labels');
      }
    }
  });
});
