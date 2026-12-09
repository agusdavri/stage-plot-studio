import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '../../src/model/factory';
import { decodeAny } from '../../src/io/spstudio';
import type { FileLink } from '../../src/state/persist';

// IndexedDB non sa clonare un handle finto con metodi: memoria al posto del database
const links = new Map<string, FileLink>();
vi.mock('../../src/state/persist', () => ({
  saveFileLink: async (l: FileLink) => (links.set(l.projectId, l), true),
  loadFileLink: async (id: string) => links.get(id) ?? null,
  deleteFileLink: async (id: string) => void links.delete(id),
}));

const { attachProject, canLinkFiles, linkFile, regrantFile, unlinkFile, writeLinked } =
  await import('../../src/io/fileLink');
const { store } = await import('../../src/state/store');

function fakeHandle(name = 'tour.spstudio', perm: PermissionState = 'granted') {
  const h = {
    name,
    perm,
    data: null as Uint8Array | null,
    writes: 0,
    async createWritable() {
      return {
        write: async (d: Uint8Array) => void ((h.data = d), h.writes++),
        close: async () => {},
      };
    },
    async getFile() {
      return new Blob([(h.data ?? new Uint8Array()) as Uint8Array<ArrayBuffer>]);
    },
    async queryPermission() {
      return h.perm;
    },
    async requestPermission() {
      h.perm = 'granted';
      return h.perm;
    },
  };
  return h;
}

describe('progetto collegato a un file', () => {
  beforeEach(() => links.clear());

  it('senza File System Access API si ricade sul download', () => {
    expect(canLinkFiles()).toBe(false);
  });

  it('collega, scrive il .spstudio e mostra il nome del file', async () => {
    const p = createProject('Tour');
    store.load(p);
    const h = fakeHandle();
    expect(await linkFile(p, h)).toBe(true);
    expect(store.ui.fileName).toBe('tour.spstudio');
    expect(decodeAny(h.data!).id).toBe(p.id);
    expect(await writeLinked(p)).toBe('ok');
    expect(h.writes).toBe(2);
    // un altro progetto non scrive su quel file
    expect(await writeLinked(createProject('Altro'))).toBe('none');
    await unlinkFile(p.id);
    expect(store.ui.fileName).toBe('');
  });

  it('senza permesso chiede di riconcederlo e poi riprende a scrivere', async () => {
    const p = createProject('Permesso');
    store.load(p);
    const h = fakeHandle('p.spstudio', 'granted');
    await linkFile(p, h);
    h.perm = 'prompt';
    expect(await writeLinked(p)).toBe('permission');
    expect(store.ui.filePermission).toBe(true);
    expect(await regrantFile()).toBe(true);
    expect(store.ui.filePermission).toBe(false);
    expect(await writeLinked(p)).toBe('ok');
  });

  it('riaprendo il progetto ritrova il file e carica la versione più recente', async () => {
    const p = createProject('Sync');
    const h = fakeHandle('sync.spstudio');
    const newer = { ...structuredClone(p), updatedAt: '2999-01-01T00:00:00.000Z' };
    newer.meta.title = 'Modificato altrove';
    await linkFile(newer, h); // il file sul disco contiene la versione più nuova
    await unlinkFile(createProject().id); // nessun effetto su altri progetti
    store.load(createProject('Intermezzo'));
    await attachProject(store.project);
    store.load(p);
    await attachProject(p);
    expect(store.ui.fileName).toBe('sync.spstudio');
    expect(store.project.meta.title).toBe('Modificato altrove');
  });
});
