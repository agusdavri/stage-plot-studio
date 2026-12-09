import { describe, expect, it } from 'vitest';
import { buildNewProject, presetDefaults, STAGE_PRESETS, TEMPLATE_PRESETS } from '../../src/ui/newProject';
import { parseProject } from '../../src/model/migrate';

const base = { title: '  Tour estivo  ', event: 'Festival di prova', date: '2027-07-01' };

describe('wizard nuovo progetto', () => {
  it('ogni preset di palco ha misure valide', () => {
    for (const sp of STAGE_PRESETS) {
      const d = presetDefaults(sp.id);
      expect(d.width).toBeGreaterThan(0);
      expect(d.depth).toBeGreaterThan(0);
    }
  });

  it('crea un palco da preset con misure personalizzate', () => {
    const p = buildNewProject({ ...base, preset: 'theatre', ...presetDefaults('theatre'), width: 12, depth: 8 });
    const s = p.scenes[0].stage;
    expect(p.meta.title).toBe('Tour estivo');
    expect(p.meta.event).toBe('Festival di prova');
    expect(p.meta.date).toBe('2027-07-01');
    expect(s.width).toBe(12);
    expect(s.depth).toBe(8);
    // i valori del preset non toccati dal modulo restano
    expect(s.proscenium).toBe(1);
    expect(p.scenes[0].objects).toHaveLength(0);
    // il progetto è valido per lo schema (si salva e si riapre)
    expect(parseProject(JSON.parse(JSON.stringify(p))).scenes[0].stage.width).toBe(12);
  });

  it('un modello mantiene i suoi oggetti e prende titolo e misure', () => {
    const tpl = TEMPLATE_PRESETS[0].id;
    const p = buildNewProject({ ...base, preset: tpl, ...presetDefaults(tpl), width: 15 });
    expect(p.meta.title).toBe('Tour estivo');
    expect(p.scenes[0].stage.width).toBe(15);
    expect(p.scenes[0].objects.length).toBeGreaterThan(0);
  });

  it('valori fuori scala o non numerici tornano nei limiti', () => {
    const p = buildNewProject({
      ...base,
      preset: 'club',
      ...presetDefaults('club'),
      width: 0,
      depth: NaN,
      height: -3,
      wings: 999,
    });
    const s = p.scenes[0].stage;
    expect(s.width).toBe(1);
    expect(s.depth).toBe(presetDefaults('club').depth);
    expect(s.height).toBe(0);
    expect(s.wings).toBe(20);
  });
});
