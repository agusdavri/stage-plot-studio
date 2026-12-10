import { describe, it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { TEMPLATES, buildExampleProject, buildStressScene } from '../../src/templates/projects';
import { renderPlanSvg } from '../../src/render/svg';
import { labelOverlaps, layoutLabels, type Obstacle } from '../../src/render/labels';
import { createProject } from '../../src/model/factory';
import { objectFromItem } from '../../src/model/ops';
import { getItem } from '../../src/library';
import { ChannelSchema } from '../../src/model/schema';

/** palco piccolo e affollato (come la segnalazione dell'utente): 6×4 m, batteria ruotata, archi e fiati vicini */
function buildSmall() {
  const p = createProject('Piccolo');
  const s = p.scenes[0];
  Object.assign(s.stage, { width: 6, depth: 4, height: 0.3 });
  let ch = 0;
  const add = (type: string, x: number, y: number, extra: Record<string, unknown> = {}, chans = 1) => {
    const o = objectFromItem(getItem(type)!, x, y, extra);
    s.objects.push(o);
    for (let i = 0; i < chans; i++) s.channels.push(ChannelSchema.parse({ id: `c${++ch}`, objectId: o.id }));
    return o;
  };
  add('drumkit-4', 1.9, 1.2, { rotation: 22 }, 7);
  add('keyboard-61', -1.9, 1.0, { rotation: -28, label: 'Tastiera' }, 2);
  add('gtr-electric', -0.4, 1.1, { label: 'Chitarra' }, 0);
  add('bass-4', 1.6, 2.8, { label: 'Basso' }, 1);
  add('violin', -2.5, 3.4, { label: 'V. 1' });
  add('violin', -2.0, 2.8, { label: 'V. 2' });
  add('violin', -1.5, 2.6, { label: 'V. 3' });
  add('flute', -0.9, 2.5, { label: 'Flauto 1' });
  add('flute', -0.1, 2.7, { label: 'Flauto 2' });
  add('vox-lead', 0, 3.4, { label: 'Vox' });
  return p;
}

/** riquadri delle etichette nell'SVG della pianta (attributo data-box) */
function chipRects(svg: string) {
  const out: { id: string; x: number; y: number; w: number; h: number }[] = [];
  const re = /<g data-label="([^"]+)" data-box="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/g;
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
    { id: 'piccolo', build: buildSmall },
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
  it('piccolo: ogni etichetta resta attaccata al suo oggetto (richiamo corto o nessuno)', () => {
    const p = buildSmall();
    const { svg } = renderPlanSvg(p, p.scenes[0], { scale: 120 });
    for (const m of svg.matchAll(
      /<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)" stroke-width="0.012"/g,
    ))
      expect(Math.hypot(+m[3] - +m[1], +m[4] - +m[2])).toBeLessThan(0.5);
  });
  it('160 oggetti: impaginazione in tempi da editor', () => {
    const p = buildStressScene(160);
    const t0 = performance.now();
    renderPlanSvg(p, p.scenes[0]);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
  it('niente numeri di canale nelle etichette (stanno nella lista canali)', () => {
    const p = buildSmall();
    const { svg } = renderPlanSvg(p, p.scenes[0]);
    expect(svg).toContain('data-label=');
    expect(svg).not.toMatch(/>Ch \d/);
  });
  it('opzioni: nascoste, riquadro, carattere, a lato', () => {
    const p = buildSmall();
    p.settings.labels.show = false;
    expect(renderPlanSvg(p, p.scenes[0]).svg).not.toContain('data-label=');
    p.settings.labels = { show: true, scale: 1.5, box: true, font: 'serif', layout: 'side' };
    const { svg } = renderPlanSvg(p, p.scenes[0]);
    expect(svg).toContain('data-pdf-font="times"');
    expect(svg).toMatch(/<g data-label="[^"]+" data-box="[^"]+"><rect /);
    const rs = chipRects(svg).map((r) => ({ ...r, leader: undefined }));
    expect(labelOverlaps(rs)).toEqual([]);
    if (dir) writeFileSync(`${dir}/piccolo-lato.svg`, svg);
  });
  it('numeri e legenda: un numero per oggetto e la legenda dentro il disegno', () => {
    const p = buildSmall();
    p.settings.labels.layout = 'numbers';
    const r = renderPlanSvg(p, p.scenes[0]);
    if (dir) writeFileSync(`${dir}/piccolo-numeri.svg`, r.svg);
    const n = p.scenes[0].objects.length;
    expect(r.svg).toContain('class="label-key"');
    expect(chipRects(r.svg)).toHaveLength(n);
    expect(labelOverlaps(chipRects(r.svg).map((x) => ({ ...x, leader: undefined })))).toEqual([]);
    // la legenda sta nel riquadro esportato
    expect(r.bounds.maxX).toBeGreaterThan(4);
  });
});

describe('testo delle quote automatiche', () => {
  it('lascia il centro libero e si sposta se il centro è coperto', async () => {
    const { dimensionTextT, dimensionTextRect } = await import('../../src/render/svg');
    expect(dimensionTextT(0, 0, 4, 0, '4 m', 0.18, [])).toBe(0.5);
    const block = { minX: 1.6, maxX: 2.4, minY: -0.5, maxY: 0.5 };
    const t = dimensionTextT(0, 0, 4, 0, '4 m', 0.18, [block]);
    expect(t).not.toBe(0.5);
    const r = dimensionTextRect(0, 0, 4, 0, '4 m', 0.18, t);
    expect(r.maxX <= block.minX || r.minX >= block.maxX).toBe(true);
    // verticale: resta dentro il segmento
    const tv = dimensionTextT(0, 0, 0, 1, '1 m', 0.18, [{ minX: -1, maxX: 1, minY: 0.3, maxY: 0.7 }]);
    expect(tv).toBeGreaterThan(0);
    expect(tv).toBeLessThan(1);
  });
});
