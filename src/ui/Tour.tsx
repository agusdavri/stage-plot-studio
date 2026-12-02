import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { store, useStore } from '../state/store';

const STEPS = [
  { sel: '[data-tour="library"]', key: 'library' },
  { sel: '.canvas-wrap', key: 'canvas' },
  { sel: '[data-tour="properties"]', key: 'properties' },
  { sel: '[data-tour="channels"]', key: 'channels' },
  { sel: '[data-tour="tabs"]', key: 'tabs' },
  { sel: '[data-tour="palette"]', key: 'palette' },
];

export function Tour() {
  const st = useStore();
  const step = st.ui.tourStep;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const s = STEPS[step];
  useEffect(() => {
    if (st.ui.tab !== 'plan') store.setUI({ tab: 'plan', leftOpen: true, rightOpen: true, bottomOpen: true });
  }, [step]);
  useLayoutEffect(() => {
    const measure = () => {
      const el = s && (document.querySelector(s.sel) as HTMLElement | null);
      setRect(el && el.offsetParent !== null ? el.getBoundingClientRect() : null);
    };
    measure();
    const id = setTimeout(measure, 60);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', measure);
    };
  }, [step, st.ui.tab]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft' && step > 0) store.setUI({ tourStep: step - 1 });
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [step]);
  if (!s) return null;
  const end = () => store.setUI({ tourStep: -1 });
  const next = () => store.setUI({ tourStep: step + 1 >= STEPS.length ? -1 : step + 1 });
  const W = 340;
  let left = window.innerWidth / 2 - W / 2;
  let top = window.innerHeight / 2 - 80;
  if (rect) {
    const spaceRight = window.innerWidth - rect.right;
    if (spaceRight > W + 24) {
      left = rect.right + 12;
      top = Math.min(window.innerHeight - 200, Math.max(12, rect.top + 20));
    } else if (rect.left > W + 24) {
      left = rect.left - W - 12;
      top = Math.min(window.innerHeight - 200, Math.max(12, rect.top + 20));
    } else {
      left = Math.max(12, Math.min(window.innerWidth - W - 12, rect.left + rect.width / 2 - W / 2));
      top = rect.bottom + 12 < window.innerHeight - 180 ? rect.bottom + 12 : Math.max(12, rect.top - 190);
    }
  }
  return (
    <>
      {rect && (
        <div
          class="tour-ring"
          style={{ left: rect.left - 4, top: rect.top - 4, width: rect.width + 8, height: rect.height + 8 }}
        />
      )}
      <div class="tour" role="dialog" aria-label={t('tour.title')} style={{ left, top, width: W }} data-testid="tour">
        <div class="small muted">{t('tour.step', { n: step + 1, total: STEPS.length })}</div>
        <h3 style="margin:4px 0 6px">{t(`tour.${s.key}.title`)}</h3>
        <p style="margin:0 0 10px">{t(`tour.${s.key}.text`)}</p>
        <div class="row">
          <button class="btn sm ghost" onClick={end}>
            {t('tour.skip')}
          </button>
          <span class="spacer" />
          {step > 0 && (
            <button class="btn sm" onClick={() => store.setUI({ tourStep: step - 1 })}>
              {t('tour.prev')}
            </button>
          )}
          <button class="btn sm primary" onClick={next} data-testid="tour-next">
            {step + 1 >= STEPS.length ? t('tour.done') : t('tour.next')}
          </button>
        </div>
      </div>
    </>
  );
}
