import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import type { Point } from '../model/schema';
import { store } from '../state/store';
import { fmtKbd } from './controls';
import { isCoarse } from './device';
import { Icon } from './icons';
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
    ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => {
      window.removeEventListener('pointerdown', h, true);
      window.removeEventListener('keydown', k);
    };
  }, []);
  const ro = store.ui.readOnly;
  const has = store.ui.selection.length > 0;
  const multi = store.ui.selection.length > 1;
  // aperto tenendo premuto: il dito si alza sopra una voce e non deve attivarla
  const armed = useRef(!isCoarse());
  const run = (fn: () => void) => (e: MouseEvent) => {
    if (!armed.current && e.detail !== 0) return;
    fn();
    onClose();
  };
  // dentro la finestra con l'altezza vera (col dito le voci sono più alte); se non basta, scorre
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const gap = 8;
    m.style.maxHeight = `${window.innerHeight - 2 * gap}px`;
    m.style.overflowY = 'auto';
    m.style.left = `${Math.max(gap, Math.min(state.x, window.innerWidth - m.offsetWidth - gap))}px`;
    m.style.top = `${Math.max(gap, Math.min(state.y, window.innerHeight - m.offsetHeight - gap))}px`;
  }, [state.x, state.y]);
  type Item = { label: string; icon: string; kbd?: string; fn: () => void; off?: boolean; danger?: boolean } | null;
  const items: Item[] = [
    { label: t('cmd.cut'), icon: 'copy', kbd: 'Ctrl+X', fn: () => copySelection(true), off: !has || ro },
    { label: t('cmd.copy'), icon: 'copy', kbd: 'Ctrl+C', fn: () => copySelection(), off: !has },
    { label: t('cmd.paste'), icon: 'fileText', kbd: 'Ctrl+V', fn: paste, off: ro },
    { label: t('cmd.duplicate'), icon: 'plus', kbd: 'Ctrl+D', fn: duplicateSelection, off: !has || ro },
    null,
    { label: t('cmd.rotate90'), icon: 'rotate', kbd: 'R', fn: () => rotateSelection(90), off: !has || ro },
    { label: t('cmd.rotate90ccw'), icon: 'rotate', kbd: 'Shift+R', fn: () => rotateSelection(-90), off: !has || ro },
    { label: t('cmd.group'), icon: 'group', kbd: 'Ctrl+G', fn: groupSelection, off: !multi || ro },
    { label: t('cmd.ungroup'), icon: 'group', kbd: 'Ctrl+Shift+G', fn: ungroupSelection, off: !has || ro },
    { label: t('cmd.lock'), icon: 'lock', kbd: 'Ctrl+L', fn: toggleLockSelection, off: !has || ro },
    null,
    { label: t('cmd.toFront'), icon: 'layers', kbd: 'Ctrl+]', fn: () => reorderSelection('front'), off: !has || ro },
    { label: t('cmd.toBack'), icon: 'layers', kbd: 'Ctrl+[', fn: () => reorderSelection('back'), off: !has || ro },
    { label: t('cmd.genChannels'), icon: 'channels', fn: generateChannelsForSelection, off: !has || ro },
    null,
    { label: t('cmd.selectAll'), icon: 'select', kbd: 'Ctrl+A', fn: selectAll },
    { label: t('cmd.delete'), icon: 'trash', kbd: t('key.delete'), fn: deleteSelection, off: !has || ro, danger: true },
  ];
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const list = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    if (!list.length) return;
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    const n =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? list.length - 1
          : (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[n].focus();
  };
  return (
    <div
      class="menu"
      ref={ref}
      role="menu"
      aria-label={t('menu.context')}
      onKeyDown={onKey}
      onPointerDown={() => (armed.current = true)}
    >
      {items.map((it, k) =>
        it ? (
          <button
            key={k}
            role="menuitem"
            disabled={it.off}
            class={it.danger ? 'danger' : undefined}
            onClick={run(it.fn)}
          >
            <Icon name={it.icon} size={16} />
            {it.label}
            {it.kbd && <kbd>{fmtKbd(it.kbd)}</kbd>}
          </button>
        ) : (
          <hr key={k} />
        ),
      )}
    </div>
  );
}
