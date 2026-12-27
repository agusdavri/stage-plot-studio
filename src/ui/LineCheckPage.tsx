import { useState } from 'preact/hooks';
import { t } from '../i18n';
import type { LineCheckEntry } from '../model/schema';
import { store, useStore } from '../state/store';
import { Empty, IconButton, PageHead, TextInput } from './controls';
import { Icon } from './icons';

type Status = LineCheckEntry['status'];

/** segna una linea; toccare di nuovo lo stesso esito lo toglie */
function mark(id: string, status: Status) {
  store.commit(t('hist.lineCheck'), (_p, sc) => {
    const all = (sc.lineCheck ??= {});
    const cur = all[id];
    if (cur?.status === status) {
      if (cur.note) all[id] = { status: 'todo', note: cur.note };
      else delete all[id];
    } else all[id] = { status, note: cur?.note ?? '' };
  });
}

function setNote(id: string, note: string) {
  store.commit(t('hist.lineCheck'), (_p, sc) => {
    const all = (sc.lineCheck ??= {});
    const cur = all[id] ?? { status: 'todo' as const, note: '' };
    if (!note && cur.status === 'todo') delete all[id];
    else all[id] = { ...cur, note };
  });
}

interface Line {
  id: string;
  n: string;
  name: string;
  detail: string;
  phantom: boolean;
}

/** Line check dal telefono, sul palco: una riga per linea, esito con un tocco. */
export function LineCheckPage() {
  const st = useStore();
  const scene = st.scene;
  const ro = st.ui.readOnly;
  const [kind, setKind] = useState<'in' | 'out'>('in');
  const [open, setOpen] = useState(false);
  const boxes = new Map(scene.stageboxes.map((b) => [b.id, b.name]));
  const port = (p: { stageboxId: string; port: number }) =>
    p.port ? `${boxes.get(p.stageboxId) ?? ''} → ${p.port}`.trim() : '';
  const join = (...x: string[]) => x.filter(Boolean).join(' · ');
  const lines: Line[] =
    kind === 'in'
      ? scene.channels.map((c, i) => ({
          id: c.id,
          n: String(i + 1),
          name: c.name || c.source,
          detail: join(c.mic, port(c.patch)),
          phantom: c.phantom,
        }))
      : scene.outputs.map((o, i) => ({
          id: o.id,
          n: String(i + 1),
          name: o.name,
          detail: join(o.destination, port(o.patch)),
          phantom: false,
        }));
  const res = scene.lineCheck ?? {};
  const count = (s: Status) => lines.filter((l) => res[l.id]?.status === s).length;
  const ok = count('ok');
  const bad = count('problem');
  const todo = lines.length - ok - bad;
  const shown = open ? lines.filter((l) => res[l.id]?.status !== 'ok') : lines;
  const next = lines.find((l) => (res[l.id]?.status ?? 'todo') === 'todo')?.id;
  const started = lines.some((l) => res[l.id]);
  const reset = () =>
    store.commit(t('hist.lineCheckReset'), (_p, sc) => {
      for (const l of lines) delete sc.lineCheck?.[l.id];
    });
  const pct = (n: number) => `${lines.length ? (n / lines.length) * 100 : 0}%`;

  return (
    <div class="page page-narrow" data-testid="page-linecheck">
      <PageHead title={t('tab.linecheck')} desc={t('lc.intro')}>
        <div class="seg" role="group" aria-label={t('lc.what')}>
          {(['in', 'out'] as const).map((k) => (
            <button key={k} class="btn sm" aria-pressed={kind === k} onClick={() => setKind(k)} data-testid={`lc-${k}`}>
              {t(`lc.${k}`)}
              <span class="count">{k === 'in' ? scene.channels.length : scene.outputs.length}</span>
            </button>
          ))}
        </div>
      </PageHead>
      {lines.length === 0 ? (
        <div class="card">
          <Empty icon="channels" title={t('lc.emptyTitle')} text={t('lc.empty')} />
        </div>
      ) : (
        <>
          <div class="lc-head">
            <div class="lc-bar" role="img" aria-label={t('lc.progress', { ok, bad, todo })}>
              <span class="ok" style={{ width: pct(ok) }} />
              <span class="bad" style={{ width: pct(bad) }} />
            </div>
            <div class="row">
              <span class="small num grow" data-testid="lc-progress">
                {t('lc.progress', { ok, bad, todo })}
              </span>
              <label class="check small">
                <input
                  type="checkbox"
                  checked={open}
                  onChange={(e) => setOpen((e.target as HTMLInputElement).checked)}
                  data-testid="lc-open"
                />
                {t('lc.onlyOpen')}
              </label>
              {!ro && (
                <IconButton icon="undo" label={t('lc.reset')} disabled={!started} onClick={reset} testid="lc-reset" />
              )}
            </div>
          </div>
          {shown.length === 0 && (
            <div class="card">
              <Empty icon="checks" tone="ok" title={t('lc.doneTitle')} text={t('lc.done')} testid="lc-done" />
            </div>
          )}
          <ul class="lc-list">
            {shown.map((l) => {
              const r = res[l.id];
              const s = r?.status ?? 'todo';
              return (
                <li key={l.id} class={`lc-row ${s}${l.id === next ? ' next' : ''}`} data-testid="lc-row">
                  <span class="lc-n num">{l.n}</span>
                  <div class="lc-txt">
                    <b>{l.name || '—'}</b>
                    <span class="small muted">
                      {l.detail}
                      {l.phantom && <span class="lc-48">48V</span>}
                    </span>
                  </div>
                  <button
                    class="lc-btn bad"
                    aria-pressed={s === 'problem'}
                    aria-label={`${t('lc.problem')}: ${l.name}`}
                    disabled={ro}
                    onClick={() => mark(l.id, 'problem')}
                    data-testid="lc-problem"
                  >
                    <Icon name="alert" size={20} />
                  </button>
                  <button
                    class="lc-btn ok"
                    aria-pressed={s === 'ok'}
                    aria-label={`${t('lc.ok')}: ${l.name}`}
                    disabled={ro}
                    onClick={() => mark(l.id, 'ok')}
                    data-testid="lc-ok"
                  >
                    <Icon name="check" size={22} />
                  </button>
                  {(s === 'problem' || r?.note) && (
                    <TextInput
                      value={r?.note ?? ''}
                      placeholder={t('lc.notePh')}
                      ariaLabel={`${t('lc.note')}: ${l.name}`}
                      disabled={ro}
                      onCommit={(v) => setNote(l.id, v.trim())}
                      class="lc-note"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
