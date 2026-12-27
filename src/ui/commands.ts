import { t } from '../i18n';
import { getItem, resolveItem, type LibraryItem } from '../library';
import { CHANNEL_TEMPLATES } from '../library/channelTemplates';
import { decodeAny, encodeShare, encodeSpstudio, EXT, SHARE_URL_HARD_LIMIT } from '../io/spstudio';
import { downloadBlob, pickFile, readFileBytes, safeFileName } from '../io/download';
import { parseCsv } from '../io/csv';
import { readXlsx } from '../io/xlsx';
import { channelsFromRows } from '../io/tables';
import { createProject, createScene, uid } from '../model/factory';
import {
  addItem,
  alignObjects,
  autoPatch,
  channelFromTpl,
  distributeObjects,
  duplicateObjects,
  expandGroups,
  generateChannelsFor,
  groupObjects,
  isObjectEditable,
  moveChannels,
  nudgeChannels,
  removeObjects,
  reorder,
  translateObject,
  ungroupObjects,
  type AlignMode,
} from '../model/ops';
import { ProjectFormatError } from '../model/migrate';
import type { Channel, Project, SceneObject } from '../model/schema';
import { store, type Tab, type Tool } from '../state/store';
import { addVersion, saveProject } from '../state/persist';
import { canLinkFiles, linkFile, pickSaveFile, regrantFile, writeLinked } from '../io/fileLink';
import { buildExampleProject, buildTemplate } from '../templates/projects';
import { isNarrow } from './device';

// ---------------------------------------------------------------- oggetti

export function addLibraryItem(item: LibraryItem, x?: number, y?: number) {
  const s = store.scene;
  let px = x ?? 0;
  let py = y ?? s.stage.depth / 2;
  if (x === undefined && y === undefined) [px, py] = freeSpot(px, py, item.w, item.d);
  let newId = '';
  store.commit(t('hist.add', { name: store.ui.lang === 'en' ? item.en : item.it }), (_p, sc) => {
    const r = addItem(sc, item, px, py, true);
    newId = r.object.id;
  });
  store.select([newId]);
  // telefono e tablet in verticale: la libreria copre la pianta, si chiude per mostrare l'elemento
  if (isNarrow()) store.setUI({ leftOpen: false });
  if (store.ui.tab !== 'plan') store.setUI({ tab: 'plan' });
}

/** primo punto libero vicino a (x,y), a spirale su passi di griglia: evita di impilare oggetti aggiunti col clic */
function freeSpot(x: number, y: number, w: number, d: number): [number, number] {
  const objs = store.scene.objects.filter((o) => o.kind === 'item' && !o.type.startsWith('riser'));
  const step = Math.max(0.5, store.scene.grid.size || 0.5);
  const busy = (cx: number, cy: number) =>
    objs.some((o) => Math.abs(o.x - cx) < (o.w + w) / 2 - 0.05 && Math.abs(o.y - cy) < (o.d + d) / 2 - 0.05);
  if (!busy(x, y)) return [x, y];
  for (let r = 1; r <= 12; r++)
    for (let i = -r; i <= r; i++)
      for (const [dx, dy] of [
        [i, -r],
        [i, r],
        [-r, i],
        [r, i],
      ]) {
        const cx = x + dx * step;
        const cy = y + dy * step;
        if (!busy(cx, cy)) return [cx, cy];
      }
  return [x, y];
}

export function selectedObjects(): SceneObject[] {
  const set = new Set(store.ui.selection);
  return store.scene.objects.filter((o) => set.has(o.id));
}

export function deleteSelection() {
  const s = store.scene;
  const ids = new Set(
    selectedObjects()
      .filter((o) => isObjectEditable(s, o))
      .map((o) => o.id),
  );
  if (ids.size) {
    store.commit(t('hist.delete', { n: ids.size }), (_p, sc) => removeObjects(sc, ids, true));
    store.setUI({ selection: [], selectedChannels: [] });
    return;
  }
  if (store.ui.selectedChannels.length) deleteChannels(store.ui.selectedChannels);
}

export function duplicateSelection() {
  const ids = new Set(store.ui.selection);
  if (!ids.size) return;
  let out: string[] = [];
  store.commit(t('hist.duplicate'), (_p, sc) => {
    out = duplicateObjects(sc, expandGroups(sc, ids), sc.grid.size || 0.5, sc.grid.size || 0.5, true);
  });
  store.select(out);
}

interface Clip {
  objects: SceneObject[];
  channels: Channel[];
}
let clipboard: Clip | null = null;

export function copySelection(cut = false) {
  const s = store.scene;
  const ids = expandGroups(s, new Set(store.ui.selection));
  if (!ids.size) return;
  clipboard = {
    objects: structuredClone(s.objects.filter((o) => ids.has(o.id))),
    channels: structuredClone(s.channels.filter((c) => c.objectId && ids.has(c.objectId))),
  };
  try {
    navigator.clipboard?.writeText(JSON.stringify({ spstudioClip: 1, ...clipboard })).catch(() => {});
  } catch {}
  if (cut) deleteSelection();
  store.toast(t(cut ? 'toast.cut' : 'toast.copied', { n: ids.size }));
}

export function paste() {
  if (!clipboard) return;
  const clip = clipboard;
  const idMap = new Map<string, string>();
  const groupMap = new Map<string, string>();
  const off = store.scene.grid.size || 0.5;
  store.commit(t('hist.paste'), (_p, sc) => {
    for (const o of clip.objects) {
      const c = structuredClone(o);
      c.id = uid('e');
      idMap.set(o.id, c.id);
      translateObject(c, off, off);
      if (c.groupId) {
        if (!groupMap.has(c.groupId)) groupMap.set(c.groupId, uid('g'));
        c.groupId = groupMap.get(c.groupId);
      }
      sc.objects.push(c);
    }
    for (const ch of clip.channels)
      sc.channels.push({
        ...structuredClone(ch),
        id: uid('c'),
        objectId: idMap.get(ch.objectId!),
        patch: { stageboxId: '', port: 0 },
        consoleInput: 0,
      });
  });
  // il prossimo incolla si sposta ancora
  clipboard = {
    objects: clip.objects.map((o) => {
      const c = structuredClone(o);
      translateObject(c, off, off);
      return c;
    }),
    channels: clip.channels,
  };
  store.select([...idMap.values()]);
}

export function selectAll() {
  const s = store.scene;
  store.select(s.objects.filter((o) => !o.hidden && isObjectEditable(s, o)).map((o) => o.id));
}

export function nudge(dx: number, dy: number) {
  const ids = new Set(store.ui.selection);
  if (!ids.size) return;
  store.commit(t('hist.move'), (_p, sc) => {
    for (const o of sc.objects) if (ids.has(o.id) && isObjectEditable(sc, o)) translateObject(o, dx, dy);
  });
}

export function rotateSelection(deg: number) {
  const ids = new Set(store.ui.selection);
  if (!ids.size) return;
  store.commit(t('hist.rotate'), (_p, sc) => {
    for (const o of sc.objects)
      if (ids.has(o.id) && isObjectEditable(sc, o)) o.rotation = (((o.rotation + deg) % 360) + 360) % 360;
  });
}

export function alignSelection(mode: AlignMode) {
  const ids = new Set(store.ui.selection);
  store.commit(t('hist.align'), (_p, sc) =>
    alignObjects(
      sc.objects.filter((o) => ids.has(o.id)),
      mode,
    ),
  );
}
export function distributeSelection(axis: 'x' | 'y') {
  const ids = new Set(store.ui.selection);
  store.commit(t('hist.distribute'), (_p, sc) =>
    distributeObjects(
      sc.objects.filter((o) => ids.has(o.id)),
      axis,
    ),
  );
}
export function groupSelection() {
  const ids = new Set(store.ui.selection);
  if (ids.size < 2) return;
  store.commit(t('hist.group'), (_p, sc) => groupObjects(sc, ids));
}
export function ungroupSelection() {
  const ids = new Set(store.ui.selection);
  store.commit(t('hist.ungroup'), (_p, sc) => ungroupObjects(sc, expandGroups(sc, ids)));
}
export function toggleLockSelection() {
  const ids = new Set(store.ui.selection);
  const objs = selectedObjects();
  const lock = !objs.every((o) => o.locked);
  store.commit(t(lock ? 'hist.lock' : 'hist.unlock'), (_p, sc) => {
    for (const o of sc.objects) if (ids.has(o.id)) o.locked = lock;
  });
}
export function reorderSelection(where: 'front' | 'back' | 'forward' | 'backward') {
  const ids = new Set(store.ui.selection);
  store.commit(t('hist.order'), (_p, sc) => reorder(sc, ids, where));
}
export function generateChannelsForSelection() {
  const objs = selectedObjects();
  if (!objs.length) return;
  store.commit(t('hist.genChannels'), (p, sc) => {
    for (const o of objs) {
      const obj = sc.objects.find((x) => x.id === o.id)!;
      if (sc.channels.some((c) => c.objectId === obj.id)) continue;
      generateChannelsFor(sc, obj, resolveItem(obj.type, p));
    }
  });
  store.select(objs.map((o) => o.id));
}

// ---------------------------------------------------------------- canali

export function addChannel(after?: number) {
  let id = '';
  store.commit(t('hist.addChannel'), (_p, sc) => {
    const c = channelFromTpl({ name: '' });
    id = c.id;
    if (after === undefined) sc.channels.push(c);
    else sc.channels.splice(after + 1, 0, c);
  });
  store.selectChannels([id]);
}

/** sposta i canali selezionati: di una riga (-1/+1) o in cima/in fondo ('top'/'bottom') */
export function moveSelectedChannels(to: -1 | 1 | 'top' | 'bottom') {
  const ids = store.ui.selectedChannels;
  if (!ids.length || store.ui.readOnly) return;
  store.commit(t('hist.reorderChannels'), (_p, sc) => {
    if (to === 'top') moveChannels(sc, ids, 0);
    else if (to === 'bottom') moveChannels(sc, ids, sc.channels.length);
    else nudgeChannels(sc, ids, to);
  });
}

export function deleteChannels(ids: string[]) {
  const set = new Set(ids);
  store.commit(t('hist.deleteChannels', { n: ids.length }), (_p, sc) => {
    sc.channels = sc.channels.filter((c) => !set.has(c.id));
    for (const o of sc.outputs) o.content = o.content.filter((c) => !set.has(c.channelId));
  });
  store.setUI({ selectedChannels: [] });
}

export function applyChannelTemplate(id: string) {
  const tpl = CHANNEL_TEMPLATES.find((x) => x.id === id);
  if (!tpl) return;
  store.commit(t('hist.channelTemplate', { name: store.ui.lang === 'en' ? tpl.en : tpl.it }), (_p, sc) => {
    for (const c of tpl.channels) sc.channels.push(channelFromTpl(c));
  });
}

export function runAutoPatch(onlyEmpty = true) {
  if (!store.scene.stageboxes.length) {
    store.toast(t('toast.noStagebox'), 'error');
    return;
  }
  store.commit(t('hist.autopatch'), (_p, sc) => autoPatch(sc, onlyEmpty));
  store.toast(t('toast.autopatched'), 'ok');
}

export async function importChannels(mode: 'append' | 'replace' = 'append') {
  const f = await pickFile('.csv,.tsv,.txt,.xlsx');
  if (!f) return;
  try {
    let rows: string[][];
    if (f.name.toLowerCase().endsWith('.xlsx')) rows = readXlsx(await readFileBytes(f), 'input');
    else rows = parseCsv(await f.text());
    const chs = channelsFromRows(rows);
    if (!chs.length) throw new Error(t('err.noChannelsInFile'));
    store.commit(t('hist.importChannels', { n: chs.length }), (_p, sc) => {
      if (mode === 'replace') sc.channels = chs;
      else sc.channels.push(...chs);
    });
    store.toast(t('toast.importedChannels', { n: chs.length }), 'ok');
  } catch (e) {
    store.toast(t('err.import') + ': ' + (e as Error).message, 'error', 6000);
  }
}

// ---------------------------------------------------------------- progetto / file

export async function persistNow(label?: string) {
  const ok = await saveProject(store.project);
  if (label) await addVersion(store.project, label);
  store.setUI({ lastSaved: new Date().toISOString() });
  return ok;
}

export function newProject() {
  const p = createProject(t('project.untitled'));
  store.load(p);
  persistNow();
  store.setUI({ dialog: null, tab: 'plan' });
}

export function openProject(p: Project, readOnly = false) {
  store.load(p, readOnly);
  if (!readOnly) persistNow();
  store.setUI({ dialog: null, tab: 'plan' });
}

export function openExample() {
  openProject(buildExampleProject());
  store.toast(t('toast.exampleLoaded'), 'ok');
}

export function openTemplate(id: string) {
  const p = buildTemplate(id);
  if (p) openProject(p);
}

export async function openFileDialog() {
  const f = await pickFile(`${EXT},.json,.xml,application/json,application/xml`);
  if (f) await openFile(f);
}

export async function openFile(f: File) {
  try {
    const p = decodeAny(await readFileBytes(f));
    // un file importato diventa un nuovo progetto locale se l'id esiste già? manteniamo l'id del file
    openProject(p);
    store.toast(t('toast.opened', { name: f.name }), 'ok');
  } catch (e) {
    const err = e as Error;
    const details = e instanceof ProjectFormatError && e.details.length ? '\n' + e.details.slice(0, 3).join('\n') : '';
    store.toast(t('err.open') + ': ' + err.message + details, 'error', 8000);
  }
}

export function downloadSpstudio(p: Project = store.project) {
  downloadBlob(`${safeFileName(p.meta.title)}${EXT}`, encodeSpstudio(p), 'application/gzip');
}

/** Ctrl+S: riscrive il file collegato; senza file collegato scarica una copia */
export async function saveSpstudio() {
  const p = store.project;
  let r = await writeLinked(p);
  if (r === 'permission' && (await regrantFile())) r = await writeLinked(store.project);
  if (r === 'ok') {
    persistNow(t('version.manual'));
    store.toast(t('toast.savedTo', { name: store.ui.fileName }), 'ok');
    return;
  }
  if (r !== 'none') return;
  downloadSpstudio(p);
  persistNow(t('version.manual'));
  store.toast(t('toast.saved'), 'ok');
}

/** collega il progetto aperto a un file sul computer (solo dove il browser lo permette) */
export async function saveToFile() {
  if (!canLinkFiles()) return saveSpstudio();
  const h = await pickSaveFile(store.project.meta.title);
  if (!h) return;
  if (await linkFile(store.project, h)) store.toast(t('toast.savedTo', { name: h.name }), 'ok');
}

export function openNewProjectWizard() {
  store.setUI({ dialog: 'new-project' });
}

export function shareUrl(): { url: string; length: number; tooLong: boolean; warn: boolean } {
  const hash = encodeShare(store.project);
  const base = location.href.split('#')[0];
  const url = `${base}#view=${hash}`;
  return { url, length: url.length, tooLong: url.length > SHARE_URL_HARD_LIMIT, warn: url.length > 8000 };
}

export function addScene() {
  let id = '';
  store.commit(t('hist.addScene'), (p) => {
    const s = createScene(t('scene.new', { n: p.scenes.length + 1 }), { kind: 'other' });
    p.scenes.push(s);
    p.activeSceneId = s.id;
    id = s.id;
  });
  store.setUI({ selection: [], selectedChannels: [], fitNonce: store.ui.fitNonce + 1 });
  return id;
}

export function switchScene(id: string) {
  // cambiare scena attiva non entra nella cronologia
  store.project = { ...store.project, activeSceneId: id };
  store.setUI({ selection: [], selectedChannels: [], fitNonce: store.ui.fitNonce + 1 });
  store.onChange?.(store.project);
}

export function duplicateScene(id: string) {
  store.commit(t('hist.duplicateScene'), (p) => {
    const src = p.scenes.find((s) => s.id === id);
    if (!src) return;
    const copy = structuredClone(src);
    copy.id = uid('s');
    copy.name = src.name + ' (2)';
    p.scenes.push(copy);
    p.activeSceneId = copy.id;
  });
}

export function deleteScene(id: string) {
  if (store.project.scenes.length < 2) return;
  store.commit(t('hist.deleteScene'), (p) => {
    p.scenes = p.scenes.filter((s) => s.id !== id);
    if (p.activeSceneId === id) p.activeSceneId = p.scenes[0].id;
  });
}

export function setTab(tab: Tab) {
  store.setUI({ tab });
}
export function setTool(tool: Tool) {
  store.setUI({ tool });
}

export function libraryItemById(id: string) {
  return getItem(id);
}

export function togglePresentation() {
  const on = !store.ui.presentation;
  store.setUI({ presentation: on });
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  } catch {}
  store.setUI({ fitNonce: store.ui.fitNonce + 1 });
}
