/**
 * Wizard "Nuovo progetto": preset a sinistra, anteprima al centro, dettagli a
 * destra (titolo, evento, palco, dove salvare). Caricato a richiesta.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { canLinkFiles, linkFile, pickSaveFile } from '../io/fileLink';
import type { StageShape } from '../model/schema';
import { renderPlanSvg } from '../render/svg';
import { store, useStore } from '../state/store';
import { downloadSpstudio, openProject } from './commands';
import { Dialog } from './controls';
import { Icon } from './icons';
import {
  buildNewProject,
  presetDefaults,
  SHAPES,
  STAGE_PRESETS,
  TEMPLATE_PRESETS,
  type NewProjectOptions,
  type SaveTarget,
} from './newProject';

const close = () => store.setUI({ dialog: null });
const fmtDims = (w: number, d: number) => `${w.toLocaleString(store.ui.lang)} × ${d.toLocaleString(store.ui.lang)} m`;

function MetreInput({
  label,
  value,
  onInput,
  min = 0,
  max = 100,
  testid,
}: {
  label: string;
  value: number;
  onInput: (v: number) => void;
  min?: number;
  max?: number;
  testid?: string;
}) {
  return (
    <label class="field">
      <span>{label}</span>
      <span class="unit-input" style="--unit-w:1ch">
        <input
          type="number"
          inputMode="decimal"
          step={0.5}
          min={min}
          max={max}
          value={value}
          data-testid={testid}
          onInput={(e) => {
            const v = parseFloat((e.target as HTMLInputElement).value.replace(',', '.'));
            if (Number.isFinite(v)) onInput(v);
          }}
        />
        <span class="unit" aria-hidden="true">
          m
        </span>
      </span>
    </label>
  );
}

export function NewProjectWizard() {
  const st = useStore();
  const lang = st.ui.lang;
  const canLink = canLinkFiles();
  const [o, setO] = useState<NewProjectOptions>({
    preset: 'blank',
    title: '',
    event: '',
    date: '',
    ...presetDefaults('blank'),
  });
  const [target, setTarget] = useState<SaveTarget>('browser');
  const [missingTitle, setMissingTitle] = useState(false);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const set = (p: Partial<NewProjectOptions>) => setO((x) => ({ ...x, ...p }));

  // il titolo è il primo campo da compilare
  useEffect(() => titleRef.current?.focus(), []);

  const tplDims = useMemo(() => Object.fromEntries(TEMPLATE_PRESETS.map((tp) => [tp.id, presetDefaults(tp.id)])), []);

  const preview = useMemo(() => {
    const p = buildNewProject(o);
    return renderPlanSvg(p, p.scenes[0], {
      theme: st.ui.theme,
      lang,
      labels: false,
      channelBadges: false,
      grid: true,
      margin: 0.6,
      scale: 12,
    }).svg;
  }, [o, st.ui.theme, lang]);

  const choose = (preset: string) => set({ preset, ...presetDefaults(preset) });

  async function create(e: Event) {
    e.preventDefault();
    if (busy) return;
    if (!o.title.trim()) {
      setMissingTitle(true);
      titleRef.current?.focus();
      return;
    }
    const p = buildNewProject(o);
    if (target === 'file' && canLink) {
      setBusy(true);
      const h = await pickSaveFile(p.meta.title);
      setBusy(false);
      if (!h) return; // scelta annullata: si resta nel wizard
      // collega prima di aprire: l'autosalvataggio trova subito il file
      await linkFile(p, h);
      openProject(p);
      store.toast(t('toast.savedTo', { name: h.name }), 'ok');
      return;
    }
    openProject(p);
    if (target === 'file') {
      downloadSpstudio(p);
      store.toast(t('wizard.downloaded'), 'ok');
    }
  }

  const presetBtn = (id: string, name: string, dims: string) => (
    <button
      type="button"
      key={id}
      class="np-preset"
      aria-pressed={o.preset === id}
      onClick={() => choose(id)}
      data-testid={`np-preset-${id.replace(':', '-')}`}
    >
      <b>{name}</b>
      <span class="mono">{dims}</span>
    </button>
  );

  return (
    <Dialog
      title={t('wizard.title')}
      onClose={close}
      wide
      testid="dialog-new-project"
      footer={
        <>
          <button type="button" class="btn" onClick={close}>
            {t('common.cancel')}
          </button>
          <button type="submit" form="np-form" class="btn primary" disabled={busy} data-testid="np-create">
            <Icon name="check" /> {t('wizard.create')}
          </button>
        </>
      }
    >
      <div class="np">
        <nav class="np-presets" aria-label={t('wizard.presets')}>
          <div class="section-label mt-0">{t('wizard.stages')}</div>
          {STAGE_PRESETS.map((sp) => {
            const d = presetDefaults(sp.id);
            return presetBtn(sp.id, lang === 'en' ? sp.en : sp.it, fmtDims(d.width, d.depth));
          })}
          <div class="section-label">{t('wizard.templates')}</div>
          {TEMPLATE_PRESETS.map((tp) =>
            presetBtn(tp.id, lang === 'en' ? tp.en : tp.it, fmtDims(tplDims[tp.id].width, tplDims[tp.id].depth)),
          )}
        </nav>

        <figure class="np-preview" aria-label={t('wizard.preview')}>
          <div class="np-svg" dangerouslySetInnerHTML={{ __html: preview }} />
          <figcaption class="mono">
            {fmtDims(o.width, o.depth)} · h {o.height.toLocaleString(lang)} m
          </figcaption>
        </figure>

        <form id="np-form" class="np-details" onSubmit={create} noValidate>
          <label class="field">
            <span>{t('wizard.name')}</span>
            <input
              ref={titleRef}
              value={o.title}
              placeholder={t('wizard.namePh')}
              required
              aria-invalid={missingTitle && !o.title.trim()}
              aria-describedby={missingTitle && !o.title.trim() ? 'np-title-err' : undefined}
              onInput={(e) => set({ title: (e.target as HTMLInputElement).value })}
              data-testid="np-title"
            />
          </label>
          {missingTitle && !o.title.trim() && (
            <p id="np-title-err" class="np-error" role="alert">
              {t('wizard.nameRequired')}
            </p>
          )}
          <div class="grid2">
            <label class="field">
              <span>{t('wizard.event')}</span>
              <input value={o.event} onInput={(e) => set({ event: (e.target as HTMLInputElement).value })} />
            </label>
            <label class="field">
              <span>{t('wizard.date')}</span>
              <input type="date" value={o.date} onInput={(e) => set({ date: (e.target as HTMLInputElement).value })} />
            </label>
          </div>

          <div class="section-label">{t('wizard.stage')}</div>
          <label class="field">
            <span>{t('stage.shape')}</span>
            <select
              value={o.shape}
              onChange={(e) => set({ shape: (e.target as HTMLSelectElement).value as StageShape })}
              data-testid="np-shape"
            >
              {SHAPES.map((s) => (
                <option key={s} value={s}>
                  {t(`shape.${s}`)}
                </option>
              ))}
            </select>
          </label>
          <div class="grid3">
            <MetreInput
              label={t('stage.width')}
              value={o.width}
              min={1}
              onInput={(width) => set({ width })}
              testid="np-width"
            />
            <MetreInput
              label={t('stage.depth')}
              value={o.depth}
              min={1}
              onInput={(depth) => set({ depth })}
              testid="np-depth"
            />
            <MetreInput label={t('stage.height')} value={o.height} max={10} onInput={(height) => set({ height })} />
          </div>
          <div class="grid2">
            <MetreInput label={t('wizard.wings')} value={o.wings} max={20} onInput={(wings) => set({ wings })} />
            <MetreInput
              label={t('wizard.foh')}
              value={o.fohDistance}
              max={200}
              onInput={(fohDistance) => set({ fohDistance })}
            />
          </div>

          <fieldset class="np-targets">
            <legend class="section-label">{t('wizard.saveTo')}</legend>
            <label class="np-target">
              <input
                type="radio"
                name="np-target"
                checked={target === 'browser'}
                onChange={() => setTarget('browser')}
                data-testid="np-target-browser"
              />
              <span>
                <b>{t('wizard.browser')}</b>
                <small>{t('wizard.browserDesc')}</small>
              </span>
            </label>
            <label class="np-target">
              <input
                type="radio"
                name="np-target"
                checked={target === 'file'}
                onChange={() => setTarget('file')}
                data-testid="np-target-file"
              />
              <span>
                <b>{t('wizard.file')}</b>
                <small>{canLink ? t('wizard.fileDesc') : t('wizard.fileFallback')}</small>
              </span>
            </label>
            {target === 'file' && <p class="hint mt-2">{t('wizard.cloudHint')}</p>}
          </fieldset>
        </form>
      </div>
    </Dialog>
  );
}
