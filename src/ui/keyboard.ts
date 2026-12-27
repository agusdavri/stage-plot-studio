/** Scorciatoie da tastiera e comandi della palette (Ctrl/Cmd+K). */
import { store, type Tab, type Tool } from '../state/store';
import {
  copySelection,
  deleteChannels,
  deleteSelection,
  moveSelectedChannels,
  duplicateSelection,
  generateChannelsForSelection,
  groupSelection,
  newProject,
  nudge,
  openFileDialog,
  paste,
  reorderSelection,
  rotateSelection,
  runAutoPatch,
  saveSpstudio,
  selectAll,
  setTab,
  setTool,
  toggleLockSelection,
  togglePresentation,
  ungroupSelection,
  addChannel,
  addScene,
} from './commands';

export interface Command {
  id: string;
  label: string;
  keys?: string;
  run: () => void;
  when?: () => boolean;
}

const editable = () => !store.ui.readOnly;
const hasSel = () => editable() && store.ui.selection.length > 0;
const dialog = (d: NonNullable<typeof store.ui.dialog>) => () => store.setUI({ dialog: d });

const TABS: Tab[] = ['plan', '3d', 'channels', 'patch', 'monitor', 'project', 'rider', 'calc', 'checks', 'export'];
const TOOL_KEYS: Record<string, Tool> = {
  v: 'select',
  h: 'pan',
  m: 'measure',
  t: 'text',
  a: 'arrow',
  d: 'dimension',
  o: 'callout',
  c: 'cable',
};

export const COMMANDS: Command[] = [
  { id: 'new', label: 'cmd.new', run: () => store.setUI({ dialog: 'welcome' }) },
  { id: 'newEmpty', label: 'cmd.newEmpty', run: newProject },
  { id: 'open', label: 'cmd.open', keys: 'Ctrl+O', run: openFileDialog },
  { id: 'save', label: 'cmd.save', keys: 'Ctrl+S', run: saveSpstudio },
  { id: 'projects', label: 'cmd.projects', run: dialog('projects') },
  { id: 'templates', label: 'cmd.templates', run: dialog('templates') },
  { id: 'versions', label: 'cmd.versions', run: dialog('versions') },
  { id: 'share', label: 'cmd.share', run: dialog('share') },
  { id: 'undo', label: 'cmd.undo', keys: 'Ctrl+Z', run: () => store.undo(), when: () => store.canUndo },
  { id: 'redo', label: 'cmd.redo', keys: 'Ctrl+Shift+Z', run: () => store.redo(), when: () => store.canRedo },
  { id: 'selectAll', label: 'cmd.selectAll', keys: 'Ctrl+A', run: selectAll, when: editable },
  { id: 'duplicate', label: 'cmd.duplicate', keys: 'Ctrl+D', run: duplicateSelection, when: hasSel },
  { id: 'delete', label: 'cmd.delete', keys: 'Canc', run: deleteSelection, when: hasSel },
  { id: 'group', label: 'cmd.group', keys: 'Ctrl+G', run: groupSelection, when: hasSel },
  { id: 'ungroup', label: 'cmd.ungroup', keys: 'Ctrl+Shift+G', run: ungroupSelection, when: hasSel },
  { id: 'lock', label: 'cmd.lock', keys: 'Ctrl+L', run: toggleLockSelection, when: hasSel },
  { id: 'rotate', label: 'cmd.rotate', keys: 'R', run: () => rotateSelection(15), when: hasSel },
  { id: 'front', label: 'cmd.bringFront', keys: 'Ctrl+Shift+]', run: () => reorderSelection('front'), when: hasSel },
  { id: 'back', label: 'cmd.sendBack', keys: 'Ctrl+Shift+[', run: () => reorderSelection('back'), when: hasSel },
  { id: 'genCh', label: 'cmd.generateChannels', run: generateChannelsForSelection, when: hasSel },
  { id: 'addCh', label: 'cmd.addChannel', run: () => addChannel(), when: editable },
  { id: 'autopatch', label: 'cmd.autopatch', run: () => runAutoPatch(true), when: editable },
  { id: 'linecheck', label: 'tab.linecheck', run: () => store.setUI({ tab: 'linecheck' }) },
  { id: 'addScene', label: 'cmd.addScene', run: addScene, when: editable },
  { id: 'customItem', label: 'cmd.customItem', run: dialog('custom-item'), when: editable },
  { id: 'fit', label: 'cmd.fit', keys: '0', run: () => store.setUI({ tab: 'plan', fitNonce: store.ui.fitNonce + 1 }) },
  { id: 'presentation', label: 'cmd.presentation', keys: 'P', run: togglePresentation },
  { id: 'theme', label: 'cmd.theme', run: () => store.setUI({ theme: store.ui.theme === 'dark' ? 'light' : 'dark' }) },
  { id: 'lang', label: 'cmd.lang', run: () => store.setUI({ lang: store.ui.lang === 'it' ? 'en' : 'it' }) },
  { id: 'shortcuts', label: 'cmd.shortcuts', keys: '?', run: dialog('shortcuts') },
  { id: 'about', label: 'cmd.about', run: dialog('about') },
  ...TABS.map((tab, i) => ({
    id: 'tab-' + tab,
    label: 'tab.' + tab,
    keys: `Alt+${(i + 1) % 10}`,
    run: () => setTab(tab),
  })),
  ...Object.entries(TOOL_KEYS).map(([k, tool]) => ({
    id: 'tool-' + tool,
    label: 'tool.' + tool,
    keys: k.toUpperCase(),
    run: () => (setTab('plan'), setTool(tool)),
    when: editable,
  })),
];

export const SHORTCUT_GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'shortcuts.general',
    items: [
      ['Ctrl+K', 'cmd.palette'],
      ['Ctrl+S', 'cmd.save'],
      ['Ctrl+O', 'cmd.open'],
      ['Ctrl+Z', 'cmd.undo'],
      ['Ctrl+Shift+Z / Ctrl+Y', 'cmd.redo'],
      ['?', 'cmd.shortcuts'],
      ['P', 'cmd.presentation'],
      ['Alt+1 … Alt+0', 'shortcuts.tabs'],
      ['Esc', 'shortcuts.escape'],
    ],
  },
  {
    title: 'shortcuts.editing',
    items: [
      ['Ctrl+C / Ctrl+X / Ctrl+V', 'shortcuts.clipboard'],
      ['Ctrl+D', 'cmd.duplicate'],
      ['Ctrl+A', 'cmd.selectAll'],
      ['Canc / Backspace', 'cmd.delete'],
      ['Ctrl+G / Ctrl+Shift+G', 'shortcuts.groups'],
      ['Ctrl+L', 'cmd.lock'],
      ['R / Shift+R', 'shortcuts.rotate'],
      ['← ↑ → ↓', 'shortcuts.nudge'],
      ['Shift + ←↑→↓', 'shortcuts.nudgeBig'],
      ['Alt + ←↑→↓', 'shortcuts.nudgeFine'],
      ['Ctrl+Shift+] / [', 'shortcuts.order'],
    ],
  },
  {
    title: 'shortcuts.view',
    items: [
      ['V H M T A D O C', 'shortcuts.tools'],
      ['0', 'cmd.fit'],
      ['+ / −', 'shortcuts.zoom'],
      ['Space + drag', 'shortcuts.pan'],
      ['Shift + wheel', 'shortcuts.panWheel'],
      ['Ctrl + wheel / wheel', 'shortcuts.zoomWheel'],
    ],
  },
  {
    title: 'shortcuts.channels',
    items: [
      ['Shift + click / Ctrl + click', 'shortcuts.chSelect'],
      ['Alt+↑ / Alt+↓', 'shortcuts.chMove'],
      ['Ctrl+A', 'shortcuts.chAll'],
      ['Canc / Backspace', 'shortcuts.chDelete'],
    ],
  },
  {
    title: 'shortcuts.mouse',
    items: [
      ['Shift + click', 'shortcuts.addSel'],
      ['Drag', 'shortcuts.marquee'],
      ['Alt + drag', 'shortcuts.noSnap'],
      ['Shift + resize', 'shortcuts.keepAspect'],
      ['Doppio clic / Enter', 'shortcuts.finishCable'],
      ['Tasto destro', 'shortcuts.context'],
    ],
  },
];

function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  // una casella di spunta a fuoco (es. selezione dei canali) non sta ricevendo testo
  if (tag === 'INPUT' && ['checkbox', 'radio'].includes((el as HTMLInputElement).type)) return false;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function installKeyboard(): () => void {
  const h = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    // palette sempre disponibile
    if (mod && k === 'k') {
      e.preventDefault();
      store.setUI({ dialog: store.ui.dialog === 'palette' ? null : 'palette' });
      return;
    }
    if (mod && k === 's') {
      e.preventDefault();
      saveSpstudio();
      return;
    }
    if (mod && k === 'o') {
      e.preventDefault();
      openFileDialog();
      return;
    }
    if (isTyping(e) || store.ui.dialog) return;
    const plan = store.ui.tab === 'plan';
    if (mod && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
      return;
    }
    if (mod && k === 'y') {
      e.preventDefault();
      store.redo();
      return;
    }
    if (e.altKey && !mod && /^Digit\d$/.test(e.code)) {
      e.preventDefault();
      const n = Number(e.code.slice(5));
      setTab(TABS[(n + 9) % 10]);
      return;
    }
    if (e.key === 'Escape') {
      if (store.ui.presentation) togglePresentation();
      else if (store.ui.tool !== 'select') setTool('select');
      else store.setUI({ selection: [], selectedChannels: [] });
      return;
    }
    if (e.key === '?') {
      store.setUI({ dialog: 'shortcuts' });
      return;
    }
    if (store.ui.tab === 'channels' && !mod) {
      const chs = store.ui.selectedChannels;
      if ((e.key === 'Delete' || e.key === 'Backspace') && chs.length && !store.ui.readOnly) {
        e.preventDefault();
        deleteChannels(chs);
        return;
      }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && chs.length) {
        e.preventDefault();
        moveSelectedChannels(e.key === 'ArrowUp' ? -1 : 1);
        return;
      }
    }
    if (store.ui.tab === 'channels' && mod && k === 'a') {
      e.preventDefault();
      store.selectChannels(store.scene.channels.map((c) => c.id));
      return;
    }
    if (!plan) return;
    if (mod) {
      if (k === 'c') copySelection(false);
      else if (k === 'x') copySelection(true);
      else if (k === 'v') paste();
      else if (k === 'd') duplicateSelection();
      else if (k === 'a') selectAll();
      else if (k === 'g') {
        if (e.shiftKey) ungroupSelection();
        else groupSelection();
      } else if (k === 'l') toggleLockSelection();
      else if (e.key === ']' || e.key === '}') reorderSelection(e.shiftKey ? 'front' : 'forward');
      else if (e.key === '[' || e.key === '{') reorderSelection(e.shiftKey ? 'back' : 'backward');
      else return;
      e.preventDefault();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelection();
      return;
    }
    if (e.key.startsWith('Arrow') && store.ui.selection.length) {
      e.preventDefault();
      const step = e.altKey ? 0.01 : e.shiftKey ? 1 : store.scene.grid.size || 0.1;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[
        e.key as 'ArrowLeft'
      ] ?? [0, 0];
      nudge(d[0], d[1]);
      return;
    }
    if (k === 'r' && store.ui.selection.length) {
      rotateSelection(e.shiftKey ? -15 : 15);
      return;
    }
    if (k === 'p') {
      togglePresentation();
      return;
    }
    if (k === '0') {
      store.setUI({ fitNonce: store.ui.fitNonce + 1 });
      return;
    }
    if ((k === '+' || k === '=' || k === '-') && store.ui.view2d === 'plan') {
      window.dispatchEvent(new CustomEvent('sps-zoom', { detail: k === '-' ? 1 / 1.25 : 1.25 }));
      return;
    }
    if (!store.ui.readOnly && TOOL_KEYS[k] && store.ui.view2d === 'plan') setTool(TOOL_KEYS[k]);
  };
  window.addEventListener('keydown', h);
  return () => window.removeEventListener('keydown', h);
}
