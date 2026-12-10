import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '../../src/model/factory';
import { parseProject } from '../../src/model/migrate';
import { Store } from '../../src/state/store';
import { DEFAULT_PDF } from '../../src/ui/exportActions';
import { mergePdf, readLast, resolveExportPrefs, saveExportPrefs, toExportSettings } from '../../src/ui/exportPrefs';
import { focusPage } from '../../src/ui/ExportPage';
import { store } from '../../src/state/store';

describe('opzioni di esportazione ricordate', () => {
  beforeEach(() => localStorage.clear());

  it('senza nulla di salvato valgono i predefiniti', () => {
    const p = resolveExportPrefs(createProject('A'), {});
    expect(p.pdf).toEqual(DEFAULT_PDF);
    expect(p.preset3d).toBe('foh');
  });

  it('il progetto vince sulle ultime usate, voce per voce', () => {
    const pr = createProject('A');
    pr.settings.export = { pdf: { sections: { bom: false } } };
    const last = { pdf: { format: 'a3' as const, sections: { bom: true, cables: false } } };
    const r = resolveExportPrefs(pr, last);
    expect(r.pdf.format).toBe('a3');
    expect(r.pdf.sections.bom).toBe(false);
    expect(r.pdf.sections.cables).toBe(false);
    expect(r.pdf.sections.plan).toBe(true);
  });

  it('salvate nel browser e nel progetto, che passano dal file', () => {
    store.load(createProject('B'));
    const prefs = resolveExportPrefs(store.project);
    prefs.pdf = mergePdf({ orientation: 'portrait', sections: { view3d: false, rider: false } });
    saveExportPrefs(prefs);
    expect(readLast().pdf?.sections?.view3d).toBe(false);
    const reopened = parseProject(JSON.parse(JSON.stringify(store.project)));
    const r = resolveExportPrefs(reopened, {});
    expect(r.pdf.orientation).toBe('portrait');
    expect(r.pdf.sections.rider).toBe(false);
    // un progetto nuovo parte dalle ultime scelte
    expect(resolveExportPrefs(createProject('C')).pdf.sections.view3d).toBe(false);
  });

  it('i file vecchi senza opzioni si aprono uguali', () => {
    const raw = JSON.parse(JSON.stringify(createProject('Vecchio')));
    delete raw.settings.export;
    expect(parseProject(raw).settings.export).toBeUndefined();
  });

  it('niente voce di cronologia, e annulla non riporta indietro le opzioni', () => {
    const s = new Store(createProject('D'));
    s.commit('titolo', (p) => (p.meta.title = 'Nuovo'));
    const x = toExportSettings(resolveExportPrefs(s.project, {}));
    x.pdf!.sections!.cover = false;
    s.setExportSettings(x);
    expect(s.historySize).toBe(1);
    s.undo();
    expect(s.project.meta.title).toBe('D');
    expect(s.project.settings.export?.pdf?.sections?.cover).toBe(false);
    s.redo();
    expect(s.project.settings.export?.pdf?.sections?.cover).toBe(false);
  });
});

describe('anteprima: pagina da mostrare', () => {
  const pages = { cover: 1, plan: 2, inputs: 4, rider: 7 };
  it('quella della sezione toccata', () => expect(focusPage(pages, 'inputs')).toBe(4));
  it('se la sezione è sparita, la successiva', () => expect(focusPage(pages, 'elevations')).toBe(4));
  it('se non ce ne sono dopo, la precedente', () => expect(focusPage(pages, 'notes')).toBe(7));
  it('senza sezione, la prima pagina', () => expect(focusPage(pages, null)).toBe(1));
});
