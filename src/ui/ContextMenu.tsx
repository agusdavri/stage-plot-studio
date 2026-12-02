import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import type { Point } from '../model/schema';
import { store } from '../state/store';
import {
  copySelection,
  deleteSelection,
  duplicateSelection,
  generateChannelsForSelection,
  groupSelection,
  paste,
  reorderSelection,
  rotateSelection,
  selectAll,
  toggleLockSelection,
  ungroupSelection,
} from './commands';

export interface MenuState {
  x: number;
  y: number;
  world: Point;
  onObject: boolean;
}

export function ContextMenu({ state, onClose }: { state: MenuState; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', h, true);
    window.addEventListener('keydown', k);
    ref.current?.querySelector('button')?.focus();
    return () => {
      window.removeEventListener('pointerdown', h, true);
      window.removeEventListener('keydown', k);
    };
  }, []);
  const ro = store.ui.readOnly;
  const has = store.ui.selection.length > 0;
  const multi = store.ui.selection.length > 1;
  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };
  const left = Math.min(state.x, window.innerWidth - 230);
  const top = Math.min(state.y, window.innerHeight - 360);
  return (
    <div class="menu" ref={ref} style={{ left, top }} role="menu">
      <button role="menuitem" disabled={!has || ro} onClick={run(() => copySelection(true))}>
        {t('cmd.cut')} <kbd>Ctrl+X</kbd>
      </button>
      <button role="menuitem" disabled={!has} onClick={run(() => copySelection())}>
        {t('cmd.copy')} <kbd>Ctrl+C</kbd>
      </button>
      <button role="menuitem" disabled={ro} onClick={run(paste)}>
        {t('cmd.paste')} <kbd>Ctrl+V</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(duplicateSelection)}>
        {t('cmd.duplicate')} <kbd>Ctrl+D</kbd>
      </button>
      <hr />
      <button role="menuitem" disabled={!has || ro} onClick={run(() => rotateSelection(90))}>
        {t('cmd.rotate90')} <kbd>R</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(() => rotateSelection(-90))}>
        {t('cmd.rotate90ccw')} <kbd>Shift+R</kbd>
      </button>
      <button role="menuitem" disabled={!multi || ro} onClick={run(groupSelection)}>
        {t('cmd.group')} <kbd>Ctrl+G</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(ungroupSelection)}>
        {t('cmd.ungroup')} <kbd>Ctrl+Shift+G</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(toggleLockSelection)}>
        {t('cmd.lock')} <kbd>Ctrl+L</kbd>
      </button>
      <hr />
      <button role="menuitem" disabled={!has || ro} onClick={run(() => reorderSelection('front'))}>
        {t('cmd.toFront')} <kbd>Ctrl+]</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(() => reorderSelection('back'))}>
        {t('cmd.toBack')} <kbd>Ctrl+[</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} onClick={run(generateChannelsForSelection)}>
        {t('cmd.genChannels')}
      </button>
      <hr />
      <button role="menuitem" onClick={run(selectAll)}>
        {t('cmd.selectAll')} <kbd>Ctrl+A</kbd>
      </button>
      <button role="menuitem" disabled={!has || ro} class="danger" onClick={run(deleteSelection)}>
        {t('cmd.delete')} <kbd>Canc</kbd>
      </button>
    </div>
  );
}
