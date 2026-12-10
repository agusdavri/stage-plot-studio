import { describe, it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { TEMPLATES, buildExampleProject, buildStressScene } from '../../src/templates/projects';
import { renderPlanSvg } from '../../src/render/svg';
import { labelOverlaps, layoutLabels, type Obstacle } from '../../src/render/labels';

/** riquadri delle targhette nell'SVG della pianta (il primo <rect> di ogni data-label) */
function chipRects(svg: string) {
  const out: { id: string; x: number; y: number; w: number; h: number }[] = [];
  const re = /<g data-label="([^"]+)"><rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g;
  for (const m of svg.matchAll(re)) out.push({ id: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] });
  return out;
}

const dir = process.env.LABEL_SHOTS;
if (dir) mkdirSync(dir, { recursive: true });

describe('etichette della pianta', () => {
  it('due oggetti vicini: le etichette non si sovrappongono', () => {
    const a = { minX: 0, minY: 0, maxX: 0.5, maxY: 0.5 };
    const b = { minX: 0.1, minY: 0.6, maxX: 0.6, maxY: 1.1 };
    const obs: Obstacle[] = [
      { id: 'a', rect: a, weight: 1 },
      { id: 'b', rect: b, weight: 1 },
    ];
    const ps = layoutLabels(
      [
        { id: 'a', anchor: a, w: 1, h: 0.25, priority: 2 },
        { id: 'b', anchor: b, w: 1, h: 0.25, priority: 2 },
      ],
      obs,
    );
    expect(labelOverlaps(ps)).toEqual([]);
    // nessuna etichetta copre un simbolo
    for (const p of ps)
      for (const o of obs) {
        const ov =
          Math.max(0, Math.min(p.x + p.w, o.rect.maxX) - Math.max(p.x, o.rect.minX)) *
          Math.max(0, Math.min(p.y + p.h, o.rect.maxY) - Math.max(p.y, o.rect.minY));
        expect(ov, `${p.id} su ${o.id}`).toBe(0);
      }
  });
  it('deterministico', () => {
    const p = buildExampleProject();
    expect(renderPlanSvg(p, p.scenes[0]).svg).toBe(renderPlanSvg(p, p.scenes[0]).svg);
  });
  const cases = [
    ...TEMPLATES.map((t) => ({ id: t.id, build: t.build })),
    { id: 'esempio', build: buildExampleProject },
  ];
  for (const c of cases)
    it(`${c.id}: nessuna targhetta sovrapposta a un'altra`, () => {
      const p = c.build();
      for (const theme of ['light', 'dark'] as const) {
        const { svg } = renderPlanSvg(p, p.scenes[0], { theme, scale: 80 });
        if (dir) writeFileSync(`${dir}/${c.id}-${theme}.svg`, svg);
        const rs = chipRects(svg).map((r) => ({ ...r, leader: undefined }));
        expect(rs.length).toBeGreaterThan(0);
        expect(labelOverlaps(rs)).toEqual([]);
      }
    });
  it('160 oggetti: impaginazione in tempi da editor', () => {
    const p = buildStressScene(160);
    const t0 = performance.now();
    renderPlanSvg(p, p.scenes[0]);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
