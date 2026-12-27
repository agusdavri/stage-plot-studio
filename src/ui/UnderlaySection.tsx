import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { pickFile } from '../io/download';
import type { Underlay } from '../model/schema';
import { store } from '../state/store';
import { Mini, NumberInput } from './controls';
import { Icon } from './icons';

const MAX_SIDE = 1800;

/** immagine ridotta e compressa: entra nel file del progetto senza appesantirlo */
async function loadImage(f: File): Promise<{ src: string; ratio: number }> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const iw = img.naturalWidth || 1200;
    const ih = img.naturalHeight || 900;
    const k = Math.min(1, MAX_SIDE / Math.max(iw, ih));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(iw * k));
    c.height = Math.max(1, Math.round(ih * k));
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { src: c.toDataURL('image/jpeg', 0.82), ratio: c.height / c.width };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Planimetria della sala sotto agli oggetti, in scala. */
export function UnderlaySection() {
  const sc = store.scene;
  const u = sc.underlay;
  const ro = store.ui.readOnly;
  const [seen, setSeen] = useState(0);
  const [real, setReal] = useState(0);
  const upd = (fn: (x: Underlay) => void) =>
    store.commit(t('hist.underlay'), (_p, s) => {
      if (s.underlay) fn(s.underlay);
    });
  const pick = async () => {
    const f = await pickFile('image/png,image/jpeg,image/webp,image/svg+xml');
    if (!f) return;
    try {
      const im = await loadImage(f);
      store.commit(t('hist.underlay'), (_p, s) => {
        // sostituendo l'immagine restano scala e posizione già regolate
        const w = s.underlay?.w ?? s.stage.width + 2 * s.stage.wings + 4;
        s.underlay = {
          x: s.underlay?.x ?? 0,
          y: s.underlay?.y ?? s.stage.depth / 2,
          opacity: s.underlay?.opacity ?? 0.5,
          visible: true,
          w,
          ...im,
        };
      });
    } catch {
      store.toast(t('und.err'), 'error');
    }
  };
  if (!u)
    return (
      <>
        <p class="hint mt-0">{t('und.hint')}</p>
        <button class="btn sm" disabled={ro} onClick={pick} data-testid="underlay-pick">
          <Icon name="image" size={14} /> {t('und.pick')}
        </button>
      </>
    );
  return (
    <>
      <div class="grid3">
        <Mini label={t('und.width')}>
          <NumberInput
            value={u.w}
            suffix="m"
            min={0.5}
            step={0.5}
            disabled={ro}
            onCommit={(v) => upd((x) => (x.w = v))}
            ariaLabel={t('und.width')}
          />
        </Mini>
        <Mini label="X">
          <NumberInput
            value={u.x}
            suffix="m"
            step={0.1}
            disabled={ro}
            onCommit={(v) => upd((x) => (x.x = v))}
            ariaLabel={`${t('und.title')} X`}
          />
        </Mini>
        <Mini label="Y">
          <NumberInput
            value={u.y}
            suffix="m"
            step={0.1}
            disabled={ro}
            onCommit={(v) => upd((x) => (x.y = v))}
            ariaLabel={`${t('und.title')} Y`}
          />
        </Mini>
      </div>
      <p class="hint">{t('und.scaleHint')}</p>
      <div class="grid3">
        <Mini label={t('und.seen')}>
          <NumberInput value={seen} suffix="m" min={0} disabled={ro} onCommit={setSeen} ariaLabel={t('und.seen')} />
        </Mini>
        <Mini label={t('und.real')}>
          <NumberInput value={real} suffix="m" min={0} disabled={ro} onCommit={setReal} ariaLabel={t('und.real')} />
        </Mini>
        <Mini label=" ">
          <button
            class="btn sm"
            disabled={ro || !(seen > 0 && real > 0)}
            onClick={() => (
              upd((x) => (x.w = Math.round(((x.w * real) / seen) * 1000) / 1000)),
              setSeen(0),
              setReal(0)
            )}
            data-testid="underlay-scale"
          >
            {t('und.apply')}
          </button>
        </Mini>
      </div>
      <label class="field mt-2">
        <span>{t('und.opacity')}</span>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={u.opacity}
          disabled={ro}
          onChange={(e) => upd((x) => (x.opacity = +(e.target as HTMLInputElement).value))}
        />
      </label>
      <div class="row mt-2">
        <label class="check">
          <input
            type="checkbox"
            checked={u.visible}
            disabled={ro}
            onChange={(e) => upd((x) => (x.visible = (e.target as HTMLInputElement).checked))}
          />{' '}
          {t('und.visible')}
        </label>
        <button class="btn sm" disabled={ro} onClick={pick}>
          {t('und.replace')}
        </button>
        <button
          class="btn sm ghost danger"
          disabled={ro}
          onClick={() => store.commit(t('hist.underlay'), (_p, s) => void delete s.underlay)}
          data-testid="underlay-remove"
        >
          {t('und.remove')}
        </button>
      </div>
    </>
  );
}
