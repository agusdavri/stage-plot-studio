import { t } from '../i18n';
import { objectName } from '../library';
import { createOutput } from '../model/factory';
import type { Output, OutputKind } from '../model/schema';
import { renderPlanSvg } from '../render/svg';
import { store, useStore } from '../state/store';
import { useState } from 'preact/hooks';
import { Dropdown, Empty, IconButton, PageHead, TextInput } from './controls';
import { Icon } from './icons';

export const STANDARD_REQUESTS = [
  'own_voice',
  'lead_vox',
  'guitars',
  'bass',
  'keys',
  'kick',
  'snare',
  'drums',
  'click',
  'playback',
  'talkback',
  'little_of_all',
];
const MIX_KINDS: OutputKind[] = ['wedge', 'iem', 'sidefill', 'drumfill', 'aux'];
type Level = Output['content'][number]['level'];
const CYCLE: (Level | '')[] = ['', '+', '++', '+++', '-', 'ref'];

function upd(id: string, fn: (o: Output) => void) {
  store.commit(t('hist.editMix'), (_p, sc) => {
    const o = sc.outputs.find((x) => x.id === id);
    if (o) fn(o);
  });
}

/** imposta il livello di un canale in un mix mantenendo allineato channel.monitorMixes */
export function setMixLevel(outputId: string, channelId: string, level: Level | '') {
  store.commit(t('hist.editMix'), (_p, sc) => {
    const o = sc.outputs.find((x) => x.id === outputId);
    const c = sc.channels.find((x) => x.id === channelId);
    if (!o || !c) return;
    o.content = o.content.filter((x) => x.channelId !== channelId);
    c.monitorMixes = c.monitorMixes.filter((m) => m !== outputId);
    if (level) {
      // ordine = ordine dei canali
      const order = new Map(sc.channels.map((ch, i) => [ch.id, i]));
      o.content.push({ channelId, level });
      o.content.sort((a, b) => (order.get(a.channelId) ?? 0) - (order.get(b.channelId) ?? 0));
      c.monitorMixes.push(outputId);
    }
  });
}

export function MonitorPage() {
  const st = useStore();
  const scene = st.scene;
  const ro = st.ui.readOnly;
  const lang = st.ui.lang;
  const mixes = scene.outputs.filter((o) => MIX_KINDS.includes(o.kind));
  const [openMix, setOpenMix] = useState<Map<string, boolean>>(new Map());
  const people = scene.objects.filter((o) => o.person);
  const monitors = scene.objects.filter(
    (o) =>
      o.kind === 'item' &&
      (o.layer === 'audio' || o.type.includes('wedge') || o.type.startsWith('iem')) &&
      /wedge|iem|fill|hotspot/.test(o.type),
  );

  const add = (kind: OutputKind) => {
    let id = '';
    st.commit(t('hist.addOutput'), (_p, sc) => {
      const n = sc.outputs.filter((o) => MIX_KINDS.includes(o.kind)).length + 1;
      const o = createOutput(kind, { name: `${t('out.' + kind)} ${n}` });
      sc.outputs.push(o);
      id = o.id;
    });
    return id;
  };

  const plan = renderPlanSvg(st.project, scene, {
    theme: st.ui.theme,
    lang,
    scale: 26,
    grid: false,
    dimensions: false,
    channelBadges: false,
    margin: 0.6,
  });

  const isOpen = (id: string) => openMix.get(id) ?? mixes.length <= 4;
  const toggleMix = (id: string) => setOpenMix(new Map(openMix).set(id, !isOpen(id)));
  const addMenu = (primary: boolean) => (
    <Dropdown icon="plus" label={t('mon.addMix')} variant={primary ? 'primary' : 'default'} right testid="add-mix">
      {(close) =>
        MIX_KINDS.map((k) => (
          <button
            key={k}
            disabled={ro}
            onClick={() => {
              const id = add(k);
              setOpenMix(new Map(openMix).set(id, true));
              close();
            }}
            data-testid={`add-mix-${k}`}
          >
            <Icon name={k === 'iem' ? 'monitor' : k === 'aux' ? 'sliders' : 'speaker'} /> {t('out.' + k)}
          </button>
        ))
      }
    </Dropdown>
  );

  return (
    <div class="page" data-testid="page-monitor">
      <PageHead title={t('tab.monitor')} desc={t('mon.intro')}>
        {mixes.length > 1 && (
          <button
            class="btn ghost"
            onClick={() => {
              const all = mixes.every((m) => isOpen(m.id));
              setOpenMix(new Map(mixes.map((m) => [m.id, !all])));
            }}
          >
            <Icon name={mixes.every((m) => isOpen(m.id)) ? 'chevronUp' : 'chevronDown'} />
            {mixes.every((m) => isOpen(m.id)) ? t('mon.collapseAll') : t('mon.expandAll')}
          </button>
        )}
        {!ro && addMenu(true)}
      </PageHead>

      {mixes.length === 0 && (
        <div class="card mb-4">
          <Empty icon="monitor" title={t('mon.emptyTitle')} text={t('mon.empty')} testid="monitor-empty">
            <button class="btn" onClick={() => st.setUI({ tab: 'plan' })}>
              <Icon name="plan" /> {t('ch.goPlan')}
            </button>
            {!ro && addMenu(false)}
          </Empty>
        </div>
      )}

      <div class={mixes.length ? 'mon-layout' : 'hidden'}>
        <div class="stack">
          {mixes.map((o, i) => {
            const listener = o.listenerId ? scene.objects.find((x) => x.id === o.listenerId) : undefined;
            const open = isOpen(o.id);
            return (
              <div class="mix-card" key={o.id} data-testid="mix-card" data-collapsed={!open}>
                <header>
                  <IconButton
                    icon={open ? 'chevronDown' : 'chevronRight'}
                    label={open ? t('mon.collapse') : t('mon.expand')}
                    onClick={() => toggleMix(o.id)}
                  />
                  <span class="mix-num">{i + 1}</span>
                  <TextInput
                    value={o.name}
                    disabled={ro}
                    ariaLabel={t('col.name')}
                    onCommit={(v) => upd(o.id, (x) => (x.name = v))}
                  />
                  <select
                    value={o.kind}
                    disabled={ro}
                    aria-label={t('col.kind')}
                    onChange={(e) => upd(o.id, (x) => (x.kind = (e.target as HTMLSelectElement).value as OutputKind))}
                  >
                    {MIX_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {t('out.' + k)}
                      </option>
                    ))}
                  </select>
                  <label class="check small">
                    <input
                      type="checkbox"
                      checked={o.stereo}
                      disabled={ro}
                      onChange={(e) => upd(o.id, (x) => (x.stereo = (e.target as HTMLInputElement).checked))}
                    />
                    Stereo
                  </label>
                </header>
                {!open && (
                  <button class="mix-sum-row" onClick={() => toggleMix(o.id)}>
                    <span class="mix-sum">
                      {listener ? objectName(listener, lang, st.project) : t('mon.noListener')} ·{' '}
                      {t('mon.nChannels', { n: o.content.length })}
                      {o.standardRequests.length ? ` · ${o.standardRequests.map((k) => t(`req.${k}`)).join(', ')}` : ''}
                    </span>
                  </button>
                )}
                {open && (
                  <div class="mix-body">
                    <div class="grid2">
                      <label class="field">
                        <span>{t('col.listener')}</span>
                        <select
                          value={o.listenerId ?? ''}
                          disabled={ro}
                          onChange={(e) =>
                            upd(o.id, (x) => (x.listenerId = (e.target as HTMLSelectElement).value || undefined))
                          }
                        >
                          <option value="">—</option>
                          {people.map((p) => (
                            <option key={p.id} value={p.id}>
                              {objectName(p, lang, st.project)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label class="field">
                        <span>{t('mon.speakers')}</span>
                        <select
                          disabled={ro}
                          value=""
                          onChange={(e) => {
                            const v = (e.target as HTMLSelectElement).value;
                            if (!v) return;
                            st.commit(t('hist.editMix'), (_p, sc) => {
                              const x = sc.outputs.find((y) => y.id === o.id);
                              const ob = sc.objects.find((y) => y.id === v);
                              if (!x) return;
                              const linked = x.objectIds.includes(v);
                              x.objectIds = linked ? x.objectIds.filter((y) => y !== v) : [...x.objectIds, v];
                              if (ob) ob.mixNumber = linked ? undefined : String(i + 1);
                            });
                          }}
                        >
                          <option value="">
                            {o.objectIds.length
                              ? o.objectIds
                                  .map(
                                    (id) =>
                                      scene.objects.find((x) => x.id === id)?.label ||
                                      objectName(
                                        scene.objects.find((x) => x.id === id)!,
                                        lang,
                                        st.project,
                                      ),
                                  )
                                  .join(', ')
                              : t('mon.linkSpeaker')}
                          </option>
                          {monitors.map((m) => (
                            <option key={m.id} value={m.id}>
                              {o.objectIds.includes(m.id) ? '✓ ' : ''}
                              {objectName(m, lang, st.project)}
                              {m.mixNumber ? ` (mix ${m.mixNumber})` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div class="sublabel">{t('mon.requests')}</div>
                    <div class="chips">
                      {STANDARD_REQUESTS.map((k) => {
                        const on = o.standardRequests.includes(k);
                        return (
                          <button
                            class={`chip${on ? ' on' : ''}`}
                            key={k}
                            disabled={ro}
                            aria-pressed={on}
                            onClick={() =>
                              upd(
                                o.id,
                                (x) =>
                                  (x.standardRequests = on
                                    ? x.standardRequests.filter((y) => y !== k)
                                    : [...x.standardRequests, k]),
                              )
                            }
                          >
                            {t(`req.${k}`)}
                          </button>
                        );
                      })}
                    </div>
                    <div class="mt-2">
                      <TextInput
                        value={o.requests}
                        disabled={ro}
                        placeholder={t('mon.freeRequests')}
                        ariaLabel={t('mon.freeRequests')}
                        onCommit={(v) => upd(o.id, (x) => (x.requests = v))}
                      />
                    </div>
                    <div class="sublabel">
                      {t('mon.content')} {listener ? `· ${objectName(listener, lang, st.project)}` : ''}
                    </div>
                    <div class="chips">
                      {o.content.length === 0 && <span class="hint mt-0">{t('mon.noContent')}</span>}
                      {o.content.map((c) => {
                        const n = scene.channels.findIndex((x) => x.id === c.channelId);
                        if (n < 0) return null;
                        return (
                          <span class="chip on" key={c.channelId}>
                            {n + 1} {scene.channels[n].name} <b>{c.level}</b>
                          </span>
                        );
                      })}
                    </div>
                    <div class="row nowrap mt-3">
                      <TextInput
                        value={o.notes}
                        disabled={ro}
                        placeholder={t('col.notes')}
                        ariaLabel={t('col.notes')}
                        onCommit={(v) => upd(o.id, (x) => (x.notes = v))}
                      />
                      <button
                        class="btn sm icon ghost danger"
                        disabled={ro}
                        data-tip={t('mon.deleteMix')}
                        aria-label={`${t('mon.deleteMix')} ${o.name}`}
                        onClick={() =>
                          st.commit(t('hist.deleteOutput'), (_p, sc) => {
                            sc.outputs = sc.outputs.filter((x) => x.id !== o.id);
                            for (const c of sc.channels) c.monitorMixes = c.monitorMixes.filter((m) => m !== o.id);
                          })
                        }
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div class="stack sticky-side">
          <div class="card">
            <div class="card-head">
              <h3>{t('mon.map')}</h3>
            </div>
            <div
              class="mon-map"
              dangerouslySetInnerHTML={{ __html: plan.svg.replace(/width="\d+" height="\d+"/, 'width="100%"') }}
            />
          </div>
        </div>
      </div>

      {mixes.length > 0 && scene.channels.length > 0 && (
        <>
          <h2>{t('mon.matrix')}</h2>
          <p class="page-desc mb-2">{t('mon.matrixHint')}</p>
          <div class="matrix-wrap">
            <table class="data matrix" data-testid="mix-matrix">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('col.name')}</th>
                  {mixes.map((o, i) => (
                    <th class="vert" key={o.id}>
                      {i + 1} · {o.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scene.channels.map((c, ci) => (
                  <tr key={c.id}>
                    <td class="num">{ci + 1}</td>
                    <td>{c.name}</td>
                    {mixes.map((o) => {
                      const lv = o.content.find((x) => x.channelId === c.id)?.level ?? '';
                      const next = CYCLE[(CYCLE.indexOf(lv) + 1) % CYCLE.length];
                      return (
                        <td
                          key={o.id}
                          class={`cell${lv ? ' on' : ''}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${c.name} → ${o.name}: ${lv || '—'}`}
                          onClick={() => !ro && setMixLevel(o.id, c.id, next)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            if (!ro) setMixLevel(o.id, c.id, '');
                          }}
                          onKeyDown={(e) => {
                            if ((e.key === 'Enter' || e.key === ' ') && !ro) {
                              e.preventDefault();
                              setMixLevel(o.id, c.id, next);
                            }
                          }}
                        >
                          {lv}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
