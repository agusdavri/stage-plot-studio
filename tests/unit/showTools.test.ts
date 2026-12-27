import { describe, expect, it } from 'vitest';
import { createProject } from '../../src/model/factory';
import { buildExampleProject } from '../../src/templates/projects';
import { ProjectSchema, UnderlaySchema } from '../../src/model/schema';
import { buildLabelsPdf, labelCells } from '../../src/pdf/labels';
import { labelLod, richShadow, underlaySvg } from '../../src/render/rich';
import { renderPlanSvg } from '../../src/render/svg';

const pages = (b: Uint8Array) => (new TextDecoder('latin1').decode(b).match(/\/Type \/Page\b/g) ?? []).length;
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('etichette da stampare', () => {
  const sc = buildExampleProject().scenes[0];
  it('una cella per canale, con porta e microfono', () => {
    const c = labelCells(sc, 'in');
    expect(c).toHaveLength(sc.channels.length);
    expect(c[0]).toMatchObject({ n: '1', name: sc.channels[0].name });
    expect(c.some((x) => x.port)).toBe(true);
  });
  it('24 adesivi per foglio, due copie per cavo', () => {
    const n = sc.channels.length;
    expect(pages(buildLabelsPdf(sc, { kind: 'stickers', what: 'in', copies: 2 }))).toBe(Math.ceil((2 * n) / 24));
    expect(pages(buildLabelsPdf(sc, { kind: 'strips', what: 'in', copies: 1 }))).toBe(1);
  });
});

describe('planimetria e line check nel file', () => {
  it('i file senza i campi nuovi restano validi, quelli con i campi li conservano', () => {
    const p = createProject();
    expect(ProjectSchema.parse(JSON.parse(JSON.stringify(p))).scenes[0].underlay).toBeUndefined();
    const s = p.scenes[0];
    s.underlay = { src: PNG, ratio: 0.5, x: 1, y: 2, w: 10, opacity: 0.4, visible: true };
    s.lineCheck = { a: { status: 'problem', note: 'ronzio' } };
    const back = ProjectSchema.parse(JSON.parse(JSON.stringify(p))).scenes[0];
    expect(back.underlay).toEqual(s.underlay);
    expect(back.lineCheck).toEqual(s.lineCheck);
    expect(underlaySvg(back)).toContain('width="10" height="5"');
  });
  it('accetta solo immagini incorporate', () => {
    const u = { ratio: 1, x: 0, y: 0, w: 1 };
    expect(UnderlaySchema.safeParse({ ...u, src: 'https://example.com/a.png' }).success).toBe(false);
    expect(UnderlaySchema.safeParse({ ...u, src: `${PNG}" onload="x` }).success).toBe(false);
  });
});

describe('resa ricca', () => {
  it('solo a richiesta: il disegno tecnico resta senza luci né ombre', () => {
    const p = buildExampleProject();
    expect(renderPlanSvg(p, p.scenes[0]).svg).not.toContain('rich-');
    expect(renderPlanSvg(p, p.scenes[0], { rich: true }).svg).toContain('rich-glow');
  });
  it('etichette alla misura di stampa da vicino, più grandi da lontano; niente ombra per ciò che è appeso', () => {
    expect(labelLod(200)).toEqual({ scale: 1, level: 0 });
    expect(labelLod(20).scale).toBeGreaterThan(1.5);
    const p = buildExampleProject();
    const flown = p.scenes[0].objects.find((o) => o.z > 2)!;
    expect(richShadow(flown, p, true)).toBe('');
  });
});
