/**
 * Progetto collegato a un file .spstudio sul disco (File System Access API,
 * Chrome ed Edge). Il file si riscrive a ogni salvataggio automatico, come in
 * un'app desktop; IndexedDB resta la copia locale e l'elenco dei recenti.
 * Dove l'API manca (Safari, Firefox) si continua a scaricare il file.
 */
import { t } from '../i18n';
import type { Project } from '../model/schema';
import { deleteFileLink, loadFileLink, saveFileLink } from '../state/persist';
import { store } from '../state/store';
import { safeFileName } from './download';
import { decodeAny, encodeSpstudio, EXT, MIME } from './spstudio';

export interface WritableLike {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
}
export interface FileHandleLike {
  name: string;
  createWritable(): Promise<WritableLike>;
  getFile?(): Promise<Blob>;
  queryPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
}
type SavePicker = (o: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileHandleLike>;

function picker(): SavePicker | null {
  const w = typeof window !== 'undefined' ? (window as unknown as { showSaveFilePicker?: SavePicker }) : null;
  return typeof w?.showSaveFilePicker === 'function' ? w.showSaveFilePicker.bind(window) : null;
}

/** il browser sa scrivere direttamente su un file scelto dall'utente */
export const canLinkFiles = () => picker() !== null;

let linked: { projectId: string; handle: FileHandleLike } | null = null;
let lastWriteFailed = false;

export function linkedHandle(projectId: string): FileHandleLike | null {
  return linked?.projectId === projectId ? linked.handle : null;
}

function setLinked(projectId: string, handle: FileHandleLike | null, needsPermission = false) {
  linked = handle ? { projectId, handle } : null;
  lastWriteFailed = false;
  if (store.ui.fileName !== (handle?.name ?? '') || store.ui.filePermission !== needsPermission)
    store.setUI({ fileName: handle?.name ?? '', filePermission: needsPermission });
}

/** chiede dove salvare il file; null se l'utente annulla o il browser non lo permette */
export async function pickSaveFile(title: string): Promise<FileHandleLike | null> {
  const pick = picker();
  if (!pick) return null;
  try {
    return await pick({
      suggestedName: safeFileName(title) + EXT,
      types: [{ description: 'Stage Plot Studio', accept: { [MIME]: [EXT] } }],
    });
  } catch {
    return null;
  }
}

async function permitted(h: FileHandleLike, ask: boolean): Promise<boolean> {
  try {
    if (!h.queryPermission) return true;
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    if (ask && h.requestPermission) return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
  } catch {}
  return false;
}

export type WriteResult = 'ok' | 'none' | 'permission' | 'error';

/** riscrive il file collegato al progetto, se c'è */
export async function writeLinked(p: Project): Promise<WriteResult> {
  const h = linkedHandle(p.id);
  if (!h) return 'none';
  if (!(await permitted(h, false))) {
    if (!store.ui.filePermission) store.setUI({ filePermission: true });
    return 'permission';
  }
  try {
    const w = await h.createWritable();
    await w.write(encodeSpstudio(p));
    await w.close();
    lastWriteFailed = false;
    if (store.ui.filePermission) store.setUI({ filePermission: false });
    return 'ok';
  } catch {
    // un solo avviso finché la scrittura non torna a funzionare
    if (!lastWriteFailed) store.toast(t('file.writeError', { name: h.name }), 'error', 6000);
    lastWriteFailed = true;
    return 'error';
  }
}

/** collega il progetto al file scelto e lo scrive subito */
export async function linkFile(p: Project, handle: FileHandleLike): Promise<boolean> {
  await saveFileLink({ projectId: p.id, name: handle.name, handle });
  setLinked(p.id, handle);
  return (await writeLinked(p)) === 'ok';
}

export async function unlinkFile(projectId: string): Promise<void> {
  await deleteFileLink(projectId);
  if (linked?.projectId === projectId) setLinked(projectId, null);
}

/** a ogni cambio di progetto: ritrova il file collegato, se c'è */
export async function attachProject(p: Project): Promise<void> {
  if (linked?.projectId === p.id) return;
  const link = await loadFileLink<FileHandleLike>(p.id);
  // nel frattempo è stato aperto altro, o il wizard ha già collegato un file
  if (store.project.id !== p.id || linked?.projectId === p.id) return;
  if (!link) return setLinked(p.id, null);
  const ok = await permitted(link.handle, false);
  setLinked(p.id, link.handle, !ok);
  if (ok) await syncFromFile(link.handle);
}

/** riconcede il permesso di scrittura (richiede un clic) e riallinea file e app */
export async function regrantFile(): Promise<boolean> {
  const h = linkedHandle(store.project.id);
  if (!h) return false;
  if (!(await permitted(h, true))) {
    store.toast(t('file.denied', { name: h.name }), 'error', 6000);
    return false;
  }
  store.setUI({ filePermission: false });
  if (!(await syncFromFile(h))) await writeLinked(store.project);
  return true;
}

/**
 * Se il file sul disco è più recente della copia nel browser (per esempio è
 * stato modificato su un altro computer e sincronizzato da iCloud, Drive o
 * Dropbox) lo carica al posto della copia locale.
 */
async function syncFromFile(h: FileHandleLike): Promise<boolean> {
  if (!h.getFile) return false;
  try {
    const p = decodeAny(new Uint8Array(await (await h.getFile()).arrayBuffer()));
    const cur = store.project;
    if (p.id !== cur.id || p.updatedAt <= cur.updatedAt) return false;
    store.load(p);
    store.toast(t('file.newer', { name: h.name }), 'info', 5000);
    return true;
  } catch {
    return false;
  }
}
