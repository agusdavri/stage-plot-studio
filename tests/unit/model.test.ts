import { describe, it, expect } from 'vitest';
import { createProject, createStagebox } from '../../src/model/factory';
import {
  addItem,
  alignObjects,
  autoPatch,
  distributeObjects,
  duplicateObjects,
  moveChannel,
  moveChannels,
  nudgeChannels,
  removeObjects,
  stageOutline,
  groupObjects,
  expandGroups,
  reorder,
} from '../../src/model/ops';
import { getItem } from '../../src/library/items';
import { parseProject, ProjectFormatError, migrate } from '../../src/model/migrate';
import { SCHEMA_VERSION } from '../../src/model/schema';
import { truncateScribble } from '../../src/model/consoles';

function sample() {
  const p = createProject('Test');
  const s = p.scenes[0];
  addItem(s, getItem('drumkit-5')!, 0, 1.5);
  addItem(s, getItem('vox-lead')!, 0, 4.5);
  addItem(s, getItem('wedge-12')!, 0, 5.3);
  addItem(s, getItem('gtr-combo-112')!, -3, 2);
  s.stageboxes.push(createStagebox('SB1', 32, 8));
  return p;
}

describe('modello dati', () => {
  it('crea un progetto valido secondo lo schema', () => {
    const p = createProject();
    expect(() => parseProject(p)).not.toThrow();
    expect(p.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('aggiungere un elemento genera canali e uscite collegati', () => {
    const p = sample();
    const s = p.scenes[0];
    expect(s.objects).toHaveLength(4);
    expect(s.channels.length).toBe(10 + 1 + 1);
    const kit = s.objects[0];
    expect(s.channels.filter((c) => c.objectId === kit.id)).toHaveLength(10);
    expect(s.outputs).toHaveLength(1);
    expect(s.outputs[0].objectIds).toContain(s.objects[2].id);
  });

  it('rimuovere un oggetto rimuove canali e uscite automatiche collegate', () => {
    const p = sample();
    const s = p.scenes[0];
    removeObjects(s, new Set([s.objects[0].id, s.objects[2].id]));
    expect(s.channels.length).toBe(2);
    expect(s.outputs).toHaveLength(0);
  });

  it('duplica con canali', () => {
    const p = sample();
    const s = p.scenes[0];
    const ids = duplicateObjects(s, new Set([s.objects[1].id]));
    expect(ids).toHaveLength(1);
    expect(s.channels.filter((c) => c.objectId === ids[0])).toHaveLength(1);
  });

  it('riordina canali (rinumerazione implicita)', () => {
    const p = sample();
    const s = p.scenes[0];
    const first = s.channels[0].id;
    moveChannel(s, 0, 5);
    expect(s.channels[5].id).toBe(first);
    expect(s.channels).toHaveLength(12);
  });

  it('sposta più canali insieme, anche non contigui', () => {
    const p = sample();
    const s = p.scenes[0];
    const ids = s.channels.map((c) => c.id);
    const name = () => s.channels.map((c) => ids.indexOf(c.id));
    // 0 è già in cima: resta fermo; 3 e 5 salgono di una riga senza scavalcarsi
    nudgeChannels(s, [ids[0], ids[3], ids[5]], -1);
    expect(name().slice(0, 6)).toEqual([0, 1, 3, 2, 5, 4]);
    // blocco contiguo che scende
    nudgeChannels(s, [ids[3], ids[2]], 1);
    expect(name().slice(0, 6)).toEqual([0, 1, 5, 3, 2, 4]);
    // in fondo alla lista, l'ordine relativo resta
    moveChannels(s, [ids[1], ids[0]], s.channels.length);
    expect(name().slice(-2)).toEqual([0, 1]);
    nudgeChannels(s, [ids[0], ids[1]], 1);
    expect(name().slice(-2)).toEqual([0, 1]);
    expect(s.channels).toHaveLength(12);
  });

  it('patch automatico senza porte doppie', () => {
    const p = sample();
    const s = p.scenes[0];
    autoPatch(s);
    const ports = s.channels.map((c) => c.patch.port);
    expect(new Set(ports).size).toBe(ports.length);
    expect(Math.max(...ports)).toBe(12);
  });

  it('allinea e distribuisce', () => {
    const p = sample();
    const s = p.scenes[0];
    const objs = s.objects.slice(1, 4);
    alignObjects(objs, 'top');
    const tops = objs.map((o) => o.y - o.d / 2);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1e-9);
    objs[0].x = 0;
    objs[1].x = 1;
    objs[2].x = 10;
    distributeObjects(objs, 'x');
    const xs = objs.map((o) => o.x).sort((a, b) => a - b);
    expect(xs[1]).toBeCloseTo(5);
  });

  it('gruppi e ordine', () => {
    const p = sample();
    const s = p.scenes[0];
    groupObjects(s, new Set([s.objects[0].id, s.objects[1].id]));
    expect(expandGroups(s, new Set([s.objects[0].id])).size).toBe(2);
    const last = s.objects[3].id;
    reorder(s, new Set([last]), 'back');
    expect(s.objects[0].id).toBe(last);
  });

  it('contorni palco per tutte le forme', () => {
    const p = createProject();
    const s = p.scenes[0];
    for (const shape of ['rect', 'L', 'modular', 'semicircle', 'thrust'] as const) {
      s.stage.shape = shape;
      expect(stageOutline(s).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('migrazione dalla versione 0', () => {
    const p = createProject();
    const legacy: any = { ...structuredClone(p), version: 0 };
    delete legacy.schemaVersion;
    delete legacy.format;
    legacy.scenes = legacy.scenes.map((s: any) => {
      const { objects, layers, ...rest } = s;
      void layers;
      return { ...rest, items: objects };
    });
    const migrated = migrate(legacy);
    expect(migrated.schemaVersion).toBe(1);
    const parsed = parseProject(legacy);
    expect(parsed.scenes[0].layers.length).toBeGreaterThan(0);
  });

  it('rifiuta versioni future e dati non validi', () => {
    const p: any = createProject();
    p.schemaVersion = 999;
    expect(() => parseProject(p)).toThrow(ProjectFormatError);
    expect(() => parseProject({ foo: 1 })).toThrow(ProjectFormatError);
  });

  it('troncamento scribble', () => {
    expect(truncateScribble('Kick In', 8)).toBe('Kick In');
    expect(truncateScribble('Overhead Left', 8).length).toBeLessThanOrEqual(8);
    expect(truncateScribble('Lead Vocal', 6)).toBe('LdVcl');
  });
});
