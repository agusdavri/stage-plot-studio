import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtKbd } from './controls';

interface Tip {
  text: string;
  kbd?: string;
  x: number;
  y: number;
  above: boolean;
}

/**
 * Tooltip unico per tutta l'app: qualsiasi elemento con `data-tip` (e opzionale
 * `data-kbd`) mostra nome e scorciatoia al passaggio del mouse (dopo 400 ms) o
 * subito quando riceve il focus da tastiera. Non intercetta i clic.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<number>(0);
  const current = useRef<HTMLElement | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = (el: HTMLElement) => {
      const text = el.dataset.tip;
      if (!text) return;
      const r = el.getBoundingClientRect();
      const above = r.bottom + 40 > window.innerHeight;
      setTip({ text, kbd: el.dataset.kbd, x: r.left + r.width / 2, y: above ? r.top - 6 : r.bottom + 6, above });
    };
    const hide = () => {
      clearTimeout(timer.current);
      current.current = null;
      setTip(null);
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = (e.target as HTMLElement | null)?.closest?.('[data-tip]') as HTMLElement | null;
      if (el === current.current) return;
      hide();
      if (!el) return;
      current.current = el;
      timer.current = window.setTimeout(() => show(el), 400);
    };
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!el?.matches?.('[data-tip]:focus-visible')) return;
      current.current = el;
      show(el);
    };
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', hide, true);
    window.addEventListener('focusin', focus);
    window.addEventListener('focusout', hide);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('keydown', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('focusin', focus);
      window.removeEventListener('focusout', hide);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('keydown', hide, true);
      window.removeEventListener('blur', hide);
    };
  }, []);

  // tieni il tooltip dentro la finestra
  useEffect(() => {
    const el = ref.current;
    if (!el || !tip) return;
    const w = el.offsetWidth;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, tip.x - w / 2));
    el.style.left = `${left}px`;
    el.style.top = tip.above ? `${tip.y - el.offsetHeight}px` : `${tip.y}px`;
    el.style.visibility = 'visible';
  }, [tip]);

  if (!tip) return null;
  return (
    <div class="tooltip" role="tooltip" ref={ref} style="visibility:hidden;left:0;top:0" data-testid="tooltip">
      <span>{tip.text}</span>
      {tip.kbd && <kbd>{fmtKbd(tip.kbd)}</kbd>}
    </div>
  );
}
