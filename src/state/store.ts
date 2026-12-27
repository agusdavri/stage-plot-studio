import { useEffect, useReducer } from 'preact/hooks';
import { activeScene } from '../model/ops';
import type { ExportSettings, Project, Scene } from '../model/schema';
import { createProject } from '../model/factory';
import type { Lang } from '../library';

export type Tab =
  'plan' | '3d' | 'channels' | 'patch' | 'monitor' | 'linecheck' | 'project' | 'rider' | 'calc' | 'checks' | 'export';
export type View2D = 'plan' | 'front' | 'side';
export type Tool = 'select' | 'pan' | 'measure' | 'text' | 'arrow' | 'dimension' | 'cable' | 'callout';
export type ThemeMode = 'light' | 'dark';
export type Dialog =
  | null
  | 'welcome'
  | 'new-project'
  | 'projects'
  | 'templates'
  | 'shortcuts'
  | 'palette'
  | 'custom-item'
  | 'share'
  | 'versions'
  | 'about';

export interface Toast {
  id: number;
  kind: 'info' | 'ok' | 'error';
  text: string;
}

export interface UIState {
  tab: Tab;
  view2d: View2D;
  tool: Tool;
  selection: string[];
  selectedChannels: string[];
  zoom: number;
  panX: number;
  panY: number;
  theme: ThemeMode;
  lang: Lang;
  readOnly: boolean;
  dialog: Dialog;
  toasts: Toast[];
  bottomOpen: boolean;
  bottomHeight: number;
  leftOpen: boolean;
  rightOpen: boolean;
  presentation: boolean;
  lastSaved: string;
  /** salvataggio in corso (browser e, se collegato, file) */
  saving: boolean;
  /** nome del file .spstudio collegato al progetto ('' = solo nel browser) */
  fileName: string;
  /** il file collegato aspetta che l'utente riconceda il permesso di scrittura */
  filePermission: boolean;
  tourStep: number;
  /** richiesta di "fit" della vista 2D */
  fitNonce: number;
  libraryQuery: string;
  /** gerarchia visiva a tre piani nelle viste (spenta = tutto al 100%) */
  hierarchy: boolean;
  /** colonne nascoste della lista canali (preferenza dell'utente, non del progetto) */
  chHidden: string[];
}

type Listener = () => void;

const MAX_HISTORY = 1000;

/** le opzioni di esportazione restano quelle attuali quando si annulla o si ripete */
function keepExportSettings(target: Project, current: Project): Project {
  if (target.settings.export === current.settings.export) return target;
  return { ...target, settings: { ...target.settings, export: current.settings.export } };
}

export class Store {
  project: Project;
  ui: UIState;
  private undoStack: { p: Project; label: string }[] = [];
  private redoStack: { p: Project; label: string }[] = [];
  private listeners = new Set<Listener>();
  private gestureBase: Project | null = null;
  private gestureChanged = false;
  private emitQueued = false;
  onChange: ((p: Project) => void) | null = null;
  version = 0;

  constructor(project?: Project) {
    this.project = project ?? createProject();
    this.ui = {
      tab: 'plan',
      view2d: 'plan',
      tool: 'select',
      selection: [],
      selectedChannels: [],
      zoom: 1,
      panX: 0,
      panY: 0,
      theme: 'dark',
      lang: 'it',
      readOnly: false,
      dialog: null,
      toasts: [],
      bottomOpen: true,
      bottomHeight: 220,
      leftOpen: true,
      rightOpen: true,
      presentation: false,
      lastSaved: '',
      saving: false,
      fileName: '',
      filePermission: false,
      tourStep: -1,
      fitNonce: 0,
      libraryQuery: '',
      hierarchy: true,
      chHidden: [],
    };
  }

  get scene(): Scene {
    return activeScene(this.project);
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  emit() {
    this.version++;
    if (this.emitQueued) return;
    this.emitQueued = true;
    queueMicrotask(() => {
      this.emitQueued = false;
      for (const l of this.listeners) l();
    });
  }

  emitSync() {
    this.version++;
    for (const l of this.listeners) l();
  }

  setUI(partial: Partial<UIState>) {
    this.ui = { ...this.ui, ...partial };
    this.emit();
  }

  /** applica una modifica con voce di cronologia (annulla/ripeti) */
  commit(label: string, fn: (draft: Project, scene: Scene) => void): boolean {
    if (this.ui.readOnly) return false;
    if (this.gestureBase) this.endGesture(label);
    const before = this.project;
    const draft = structuredClone(before);
    fn(draft, activeScene(draft));
    draft.updatedAt = new Date().toISOString();
    this.undoStack.push({ p: before, label });
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
    this.project = draft;
    this.afterChange();
    return true;
  }

  /**
   * salva le opzioni di esportazione nel progetto senza voce di cronologia: sono preferenze
   * del documento, non modifiche al palco, e annulla/ripeti non devono toccarle
   */
  setExportSettings(x: ExportSettings) {
    if (this.ui.readOnly) return;
    const p = this.project;
    this.project = { ...p, updatedAt: new Date().toISOString(), settings: { ...p.settings, export: x } };
    this.afterChange();
  }

  /** sostituisce l'intero progetto (apertura file) azzerando la cronologia */
  load(p: Project, readOnly = false) {
    this.project = p;
    this.undoStack = [];
    this.redoStack = [];
    this.ui = { ...this.ui, selection: [], selectedChannels: [], readOnly, fitNonce: this.ui.fitNonce + 1 };
    this.emit();
    if (!readOnly) this.onChange?.(p);
  }

  // ------- gesture (trascinamenti): una sola voce di cronologia
  beginGesture() {
    if (this.ui.readOnly || this.gestureBase) return;
    this.gestureBase = this.project;
    this.project = structuredClone(this.project);
    this.gestureChanged = false;
  }
  gesture(fn: (draft: Project, scene: Scene) => void) {
    if (!this.gestureBase) return;
    fn(this.project, activeScene(this.project));
    this.gestureChanged = true;
    this.emit();
  }
  endGesture(label: string) {
    if (!this.gestureBase) return;
    if (this.gestureChanged) {
      this.undoStack.push({ p: this.gestureBase, label });
      this.redoStack = [];
      this.project.updatedAt = new Date().toISOString();
      this.gestureBase = null;
      this.afterChange();
    } else {
      this.project = this.gestureBase;
      this.gestureBase = null;
      this.emit();
    }
  }
  cancelGesture() {
    if (!this.gestureBase) return;
    this.project = this.gestureBase;
    this.gestureBase = null;
    this.emit();
  }
  get inGesture() {
    return this.gestureBase !== null;
  }

  undo() {
    const e = this.undoStack.pop();
    if (!e) return;
    this.redoStack.push({ p: this.project, label: e.label });
    this.project = keepExportSettings(e.p, this.project);
    this.pruneSelection();
    this.afterChange();
  }
  redo() {
    const e = this.redoStack.pop();
    if (!e) return;
    this.undoStack.push({ p: this.project, label: e.label });
    this.project = keepExportSettings(e.p, this.project);
    this.pruneSelection();
    this.afterChange();
  }
  get canUndo() {
    return this.undoStack.length > 0;
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }
  get undoLabel() {
    return this.undoStack[this.undoStack.length - 1]?.label ?? '';
  }
  get redoLabel() {
    return this.redoStack[this.redoStack.length - 1]?.label ?? '';
  }
  get historySize() {
    return this.undoStack.length;
  }

  private pruneSelection() {
    const ids = new Set(this.scene.objects.map((o) => o.id));
    const chs = new Set(this.scene.channels.map((c) => c.id));
    this.ui = {
      ...this.ui,
      selection: this.ui.selection.filter((i) => ids.has(i)),
      selectedChannels: this.ui.selectedChannels.filter((i) => chs.has(i)),
    };
  }

  private afterChange() {
    this.emit();
    this.onChange?.(this.project);
  }

  toast(text: string, kind: Toast['kind'] = 'info', ms = 3500) {
    const id = Date.now() + Math.random();
    this.setUI({ toasts: [...this.ui.toasts, { id, kind, text }] });
    setTimeout(() => this.setUI({ toasts: this.ui.toasts.filter((t) => t.id !== id) }), ms);
  }

  select(ids: string[]) {
    // selezionando oggetti, evidenzia anche i canali collegati
    const set = new Set(ids);
    const chs = this.scene.channels.filter((c) => c.objectId && set.has(c.objectId)).map((c) => c.id);
    this.setUI({ selection: ids, selectedChannels: chs });
  }

  selectChannels(ids: string[]) {
    const set = new Set(ids);
    const objs = [...new Set(this.scene.channels.filter((c) => set.has(c.id) && c.objectId).map((c) => c.objectId!))];
    this.setUI({ selectedChannels: ids, selection: objs });
  }
}

export const store = new Store();

/** hook: ri-renderizza il componente a ogni cambiamento dello store */
export function useStore(): Store {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const seen = store.version;
  useEffect(() => {
    const off = store.subscribe(() => force(1));
    // eventi emessi tra il render e la sottoscrizione (es. caricamento all'avvio)
    if (store.version !== seen) force(1);
    return off;
  }, []);
  return store;
}
