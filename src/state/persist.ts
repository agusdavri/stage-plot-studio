/**
 * Persistenza locale: IndexedDB (progetti + cronologia versioni) con fallback su localStorage.
 */
import type { Project } from '../model/schema';
import { parseProject } from '../model/migrate';

const DB_NAME = 'stage-plot-studio';
const DB_VERSION = 2;
const LS_LAST = 'sps:lastProject';
const LS_BACKUP = 'sps:backup';
export const MAX_VERSIONS = 50;

export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  scenes: number;
  objects: number;
  channels: number;
}

export interface VersionEntry {
  key?: number;
  projectId: string;
  savedAt: string;
  label: string;
  data: Project;
}

let dbp: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('versions')) {
          const v = db.createObjectStore('versions', { keyPath: 'key', autoIncrement: true });
          v.createIndex('projectId', 'projectId');
        }
        // v2: collegamento progetto -> file sul disco (FileSystemFileHandle)
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'projectId' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbp;
}

function tx<T>(
  db: IDBDatabase,
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const r = fn(s);
    t.oncomplete = () => resolve(r ? (r as IDBRequest<T>).result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

function summary(p: Project): ProjectSummary {
  return {
    id: p.id,
    title: p.meta.title || '—',
    updatedAt: p.updatedAt,
    scenes: p.scenes.length,
    objects: p.scenes.reduce((s, x) => s + x.objects.length, 0),
    channels: p.scenes.reduce((s, x) => s + x.channels.length, 0),
  };
}

export async function saveProject(p: Project): Promise<boolean> {
  try {
    localStorage.setItem(LS_LAST, p.id);
  } catch {}
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(LS_BACKUP, JSON.stringify(p));
      return true;
    } catch {
      return false;
    }
  }
  try {
    await tx(db, 'projects', 'readwrite', (s) => s.put({ id: p.id, summary: summary(p), data: p }));
    return true;
  } catch {
    return false;
  }
}

export async function loadProject(id: string): Promise<Project | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(LS_BACKUP);
      if (raw) {
        const p = parseProject(JSON.parse(raw));
        return p.id === id ? p : null;
      }
    } catch {}
    return null;
  }
  const rec = await tx<any>(db, 'projects', 'readonly', (s) => s.get(id));
  if (!rec) return null;
  try {
    return parseProject(rec.data);
  } catch {
    return null;
  }
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(LS_BACKUP);
      return raw ? [summary(JSON.parse(raw))] : [];
    } catch {
      return [];
    }
  }
  const all = (await tx<any[]>(db, 'projects', 'readonly', (s) => s.getAll())) ?? [];
  return all.map((r) => r.summary as ProjectSummary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await tx(db, 'projects', 'readwrite', (s) => s.delete(id));
  await deleteFileLink(id);
  const versions = await listVersions(id);
  for (const v of versions) if (v.key !== undefined) await tx(db, 'versions', 'readwrite', (s) => s.delete(v.key!));
}

export function lastProjectId(): string | null {
  try {
    return localStorage.getItem(LS_LAST);
  } catch {
    return null;
  }
}

export async function addVersion(p: Project, label: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await tx(db, 'versions', 'readwrite', (s) =>
    s.add({ projectId: p.id, savedAt: new Date().toISOString(), label, data: p }),
  );
  const vs = await listVersions(p.id);
  const excess = vs.slice(MAX_VERSIONS);
  for (const v of excess) if (v.key !== undefined) await tx(db, 'versions', 'readwrite', (s) => s.delete(v.key!));
}

export async function listVersions(projectId: string): Promise<VersionEntry[]> {
  const db = await openDb();
  if (!db) return [];
  const all =
    (await new Promise<VersionEntry[]>((resolve, reject) => {
      const t = db.transaction('versions', 'readonly');
      const r = t.objectStore('versions').index('projectId').getAll(projectId);
      r.onsuccess = () => resolve(r.result as VersionEntry[]);
      r.onerror = () => reject(r.error);
    })) ?? [];
  return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

// ---------------------------------------------------------------- file collegati

/**
 * Un progetto può essere collegato a un file sul disco (File System Access API).
 * Si salva l'handle, non il percorso: il browser lo conserva in IndexedDB e
 * chiede di nuovo il permesso alla riapertura.
 */
export interface FileLink<H = unknown> {
  projectId: string;
  name: string;
  handle: H;
}

export async function saveFileLink(link: FileLink): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  try {
    await tx(db, 'files', 'readwrite', (s) => s.put(link));
    return true;
  } catch {
    return false;
  }
}

export async function loadFileLink<H = unknown>(projectId: string): Promise<FileLink<H> | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    return ((await tx<FileLink<H>>(db, 'files', 'readonly', (s) => s.get(projectId))) as FileLink<H>) ?? null;
  } catch {
    return null;
  }
}

export async function deleteFileLink(projectId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await tx(db, 'files', 'readwrite', (s) => s.delete(projectId));
  } catch {}
}

/** nome del file collegato per ogni progetto (per l'elenco dei progetti) */
export async function listFileLinks(): Promise<Record<string, string>> {
  const db = await openDb();
  if (!db) return {};
  try {
    const all = ((await tx<FileLink[]>(db, 'files', 'readonly', (s) => s.getAll())) as FileLink[]) ?? [];
    return Object.fromEntries(all.map((l) => [l.projectId, l.name]));
  } catch {
    return {};
  }
}

/** preferenze UI */
export function loadPrefs<T extends object>(defaults: T): T {
  try {
    const raw = localStorage.getItem('sps:prefs');
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}
export function savePrefs(p: object) {
  try {
    localStorage.setItem('sps:prefs', JSON.stringify(p));
  } catch {}
}
