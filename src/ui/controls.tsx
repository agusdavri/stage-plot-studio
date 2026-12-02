import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Icon } from './icons';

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
    <span class="row nowrap" style="gap:3px">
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
      {suffix && <span class="muted small">{suffix}</span>}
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
}: {
  value: string;
  onCommit: (v: string) => void;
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
  useEffect(() => {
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
            title={t('common.close')}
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
  icon,
  title,
  testid,
}: {
  label?: ComponentChildren;
  children: (close: () => void) => ComponentChildren;
  right?: boolean;
  icon?: string;
  title?: string;
  testid?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', h, true);
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('pointerdown', h, true);
      window.removeEventListener('keydown', k);
    };
  }, [open]);
  return (
    <div class="dropdown" ref={ref}>
      <button
        class={`btn${label ? '' : ' icon'} ghost`}
        aria-haspopup="menu"
        aria-expanded={open}
        title={title}
        aria-label={title}
        onClick={() => setOpen(!open)}
        data-testid={testid}
      >
        {icon && <Icon name={icon} />}
        {label}
        {label && <Icon name="chevronDown" size={12} />}
      </button>
      {open && (
        <div class={`menu${right ? ' right' : ''}`} role="menu">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
