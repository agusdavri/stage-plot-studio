import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Icon } from './icons';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
/** Scorciatoia leggibile sulla piattaforma corrente (⌘/⌥ su Mac). */
export const fmtKbd = (k: string) =>
  IS_MAC
    ? k
        .replace(/Ctrl\+?/g, '⌘')
        .replace(/Alt\+?/g, '⌥')
        .replace(/Shift\+?/g, '⇧')
    : k;

export function Field({ label, children, wide }: { label: string; children: ComponentChildren; wide?: boolean }) {
  return (
    <label class={`field${wide ? ' wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Mini({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <label class="mini">
      <span>{label}</span>
      {children}
    </label>
  );
}

/** campo numerico che applica il valore al blur/invio (una sola voce di cronologia) */
export function NumberInput({
  value,
  onCommit,
  step = 0.1,
  min,
  max,
  disabled,
  ariaLabel,
  suffix,
}: {
  value: number;
  onCommit: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  ariaLabel?: string;
  suffix?: string;
}) {
  const [txt, setTxt] = useState(fmt(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setTxt(fmt(value));
  }, [value]);
  const commit = () => {
    const v = parseFloat(txt.replace(',', '.'));
    if (!Number.isFinite(v)) {
      setTxt(fmt(value));
      return;
    }
    let c = v;
    if (min !== undefined) c = Math.max(min, c);
    if (max !== undefined) c = Math.min(max, c);
    if (c !== value) onCommit(c);
    setTxt(fmt(c));
  };
  return (
    <span class="unit-input" style={suffix ? `--unit-w:${Math.max(1, suffix.length)}ch` : undefined}>
      <input
        type="number"
        value={txt}
        step={step}
        min={min}
        max={max}
        disabled={disabled}
        aria-label={ariaLabel}
        onFocus={() => (focused.current = true)}
        onInput={(e) => setTxt((e.target as HTMLInputElement).value)}
        onBlur={() => {
          focused.current = false;
          commit();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') {
            setTxt(fmt(value));
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      {suffix && (
        <span class="unit" aria-hidden="true">
          {suffix}
        </span>
      )}
    </span>
  );
}

function fmt(v: number) {
  return String(Math.round(v * 1000) / 1000);
}

/** campo di testo che applica al blur/invio */
export function TextInput({
  value,
  onCommit,
  placeholder,
  disabled,
  ariaLabel,
  maxLength,
  multiline,
  class: cls,
  testid,
  list,
}: {
  value: string;
  onCommit: (v: string) => void;
  /** id di un <datalist> con i suggerimenti */
  list?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  maxLength?: number;
  multiline?: boolean;
  class?: string;
  testid?: string;
}) {
  const [txt, setTxt] = useState(value);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setTxt(value);
  }, [value]);
  const commit = () => {
    if (txt !== value) onCommit(txt);
  };
  const props = {
    value: txt,
    placeholder,
    disabled,
    'aria-label': ariaLabel,
    maxLength,
    class: cls,
    'data-testid': testid,
    list,
    onFocus: () => (focused.current = true),
    onInput: (e: Event) => setTxt((e.target as HTMLInputElement).value),
    onBlur: () => {
      focused.current = false;
      commit();
    },
  };
  if (multiline) return <textarea {...props} rows={3} />;
  return (
    <input
      type="text"
      {...props}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setTxt(value);
          (e.target as HTMLInputElement).blur();
        }
      }}
    />
  );
}

export function Dialog({
  title,
  onClose,
  children,
  footer,
  wide,
  testid,
}: {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  footer?: ComponentChildren;
  wide?: boolean;
  testid?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // layout effect: Esc funziona anche se premuto subito dopo l'apertura
  useLayoutEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', k, true);
    const first = ref.current?.querySelector<HTMLElement>('input,button:not(.close),select,textarea');
    first?.focus();
    return () => {
      window.removeEventListener('keydown', k, true);
      prev?.focus?.();
    };
  }, []);
  return (
    <div class="overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        class={`dialog${wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
        data-testid={testid}
      >
        <div class="dialog-head">
          <h2>{title}</h2>
          <button
            class="btn icon ghost close"
            onClick={onClose}
            aria-label={t('common.close')}
            data-tip={t('common.close')}
            data-kbd="Esc"
          >
            <Icon name="x" />
          </button>
        </div>
        <div class="dialog-body">{children}</div>
        {footer && <div class="dialog-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Dropdown({
  label,
  children,
  right,
  up,
  icon,
  title,
  kbd,
  testid,
  variant = 'ghost',
  size,
  popover,
}: {
  label?: ComponentChildren;
  children: (close: () => void) => ComponentChildren;
  right?: boolean;
  up?: boolean;
  icon?: string;
  title?: string;
  kbd?: string;
  testid?: string;
  variant?: 'ghost' | 'default' | 'primary';
  size?: 'sm';
  popover?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Il menu è "fixed" e messo accanto al pulsante con le coordinate della finestra:
  // così nessun antenato con overflow (la barra della pianta scorre in orizzontale) lo taglia.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const btn = ref.current?.querySelector<HTMLElement>('[aria-haspopup]');
      const m = menuRef.current;
      if (!btn || !m) return;
      const b = btn.getBoundingClientRect();
      const gap = 4;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      m.style.position = 'fixed';
      m.style.right = 'auto';
      m.style.bottom = 'auto';
      m.style.maxHeight = '';
      const w = m.offsetWidth;
      const full = m.offsetHeight;
      const below = vh - b.bottom - 2 * gap;
      const above = b.top - 2 * gap;
      // si apre dal lato richiesto; passa all'altro se lì non entra e dall'altro c'è più spazio
      const goUp = up ? full <= above || above >= below : full > below && above > below;
      const room = Math.max(120, goUp ? above : below);
      const h = Math.min(full, room);
      if (full > room) m.style.maxHeight = `${Math.floor(room)}px`;
      let left = right ? b.right - w : b.left;
      left = Math.max(gap, Math.min(left, vw - w - gap));
      let top = goUp ? b.top - gap - h : b.bottom + gap;
      top = Math.max(gap, Math.min(top, vh - h - gap));
      m.style.left = `${Math.round(left)}px`;
      m.style.top = `${Math.round(top)}px`;
    };
    place();
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      place();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, right, up]);
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        ref.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !popover) {
        const items = [...(ref.current?.querySelectorAll<HTMLElement>('.menu button:not(:disabled)') ?? [])];
        if (!items.length) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        const n = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[n].focus();
      }
    };
    window.addEventListener('pointerdown', h, true);
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('pointerdown', h, true);
      window.removeEventListener('keydown', k);
    };
  }, [open]);
  const cls = ['btn', size, label ? '' : 'icon', variant === 'default' ? '' : variant, open ? 'active' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div class="dropdown" ref={ref}>
      <button
        class={cls}
        aria-haspopup={popover ? 'dialog' : 'menu'}
        aria-expanded={open}
        data-tip={open ? undefined : title}
        data-kbd={kbd}
        aria-label={label ? undefined : title}
        onClick={() => setOpen(!open)}
        data-testid={testid}
      >
        {icon && <Icon name={icon} />}
        {label}
        {label && <Icon name="chevronDown" size={14} class="chev" />}
      </button>
      {open && (
        <div
          ref={menuRef}
          class={`menu${right ? ' right' : ''}${up ? ' up' : ''}${popover ? ' popover' : ''}`}
          role={popover ? 'dialog' : 'menu'}
          aria-label={title}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** pulsante solo icona: nome accessibile e tooltip con scorciatoia sono obbligatori */
export function IconButton({
  icon,
  label,
  kbd,
  onClick,
  pressed,
  disabled,
  variant = 'ghost',
  size = 'sm',
  iconSize,
  testid,
  class: extra,
}: {
  icon: string;
  label: string;
  kbd?: string;
  onClick?: (e: MouseEvent) => void;
  pressed?: boolean;
  disabled?: boolean;
  variant?: 'ghost' | 'default' | 'danger' | 'primary';
  size?: 'sm' | 'md';
  iconSize?: number;
  testid?: string;
  class?: string;
}) {
  const cls = ['btn', 'icon', size === 'sm' ? 'sm' : '', variant === 'default' ? '' : variant, extra ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type="button"
      class={cls}
      aria-label={label}
      aria-pressed={pressed}
      aria-keyshortcuts={kbd ? kbdToAria(kbd) : undefined}
      data-tip={label}
      data-kbd={kbd}
      disabled={disabled}
      onClick={onClick}
      data-testid={testid}
    >
      <Icon name={icon} size={iconSize ?? 16} />
    </button>
  );
}

function kbdToAria(k: string) {
  return k.split(' ')[0].replace(/Ctrl/g, 'Control').replace(/Canc/g, 'Delete');
}

/** intestazione di pagina: titolo, descrizione, azione primaria a destra */
export function PageHead({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: ComponentChildren;
  children?: ComponentChildren;
}) {
  return (
    <header class="page-head">
      <div>
        <h1 class="page-title">{title}</h1>
        {desc && <p class="page-desc">{desc}</p>}
      </div>
      {children && <div class="page-actions">{children}</div>}
    </header>
  );
}

/** stato vuoto: cosa manca, perché serve, pulsante per farlo */
export function Empty({
  icon,
  title,
  text,
  children,
  compact,
  tone,
  testid,
}: {
  icon: string;
  title: string;
  text?: ComponentChildren;
  children?: ComponentChildren;
  compact?: boolean;
  tone?: 'ok';
  testid?: string;
}) {
  return (
    <div class={`empty${compact ? ' compact' : ''}${tone ? ' ' + tone : ''}`} data-testid={testid}>
      <div class="empty-ico">
        <Icon name={icon} size={compact ? 18 : 24} />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children && <div class="row">{children}</div>}
    </div>
  );
}
