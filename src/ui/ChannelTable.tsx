import { useState } from 'preact/hooks';
import { currentIssues } from './issues';
import { t } from '../i18n';
import { LIBRARY, objectName } from '../library';
import { CHANNEL_TEMPLATES } from '../library/channelTemplates';
import { CONSOLES, getConsole, truncateScribble } from '../model/consoles';
import { createOutput } from '../model/factory';
import { moveChannels } from '../model/ops';
import { OutputKindSchema, type Channel, type Output, type OutputKind } from '../model/schema';
import { store, useStore } from '../state/store';
import { addChannel, applyChannelTemplate, deleteChannels, importChannels, runAutoPatch } from './commands';
import { Dropdown, Empty, NumberInput, PageHead, TextInput } from './controls';
import { Icon } from './icons';
import { exportTable } from './exportActions';

export const SCRIBBLE_COLORS = ['', 'red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink', 'white'];
const CSS_COLOR: Record<string, string> = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  green: '#22c55e',
  cyan: '#06b6d4',
  blue: '#3b82f6',
  purple: '#a855f7',
  pink: '#ec4899',
  white: '#e5e7eb',
};
export const STANDS = ['Dritta', 'Giraffa', 'Giraffa corta', 'Giraffa alta', 'Corta', 'Clip', 'Da tavolo', 'Treppiede'];
const MIC_MODELS = [...new Set(LIBRARY.filter((i) => i.cat === 'mics' && i.model).map((i) => i.model!))].concat([
  'DI attiva',
  'DI passiva',
  'DI stereo',
  'DI USB',
  'Linea (XLR)',
  'Radiomicrofono palmare',
  'Bodypack + headset',
]);

function updCh(id: string, fn: (c: Channel) => void) {
  store.commit(t('hist.editChannel'), (_p, sc) => {
    const c = sc.channels.find((x) => x.id === id);
    if (c) fn(c);
  });
}

export function ChannelTable({ compact = false }: { compact?: boolean }) {
  const st = useStore();
  const scene = st.scene;
  const ro = st.ui.readOnly;
  const sel = new Set(st.ui.selectedChannels);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const con = getConsole(st.project.settings.consoleModel);
  const max = Math.min(st.project.settings.scribbleMax, con.scribble);
  const issues = currentIssues();
  const issueBy = new Map<string, string>();
  for (const i of issues)
    if (i.channelId && !issueBy.has(i.channelId) && i.severity !== 'info') issueBy.set(i.channelId, i.severity);
  const objs = new Map(scene.objects.map((o) => [o.id, o]));
  const outs = new Map(scene.outputs.map((o) => [o.id, o.name]));

  const onRowClick = (e: MouseEvent, c: Channel, idx: number) => {
    if ((e.target as HTMLElement).closest('input,select,button,textarea')) {
      if (!sel.has(c.id)) store.selectChannels([c.id]);
      return;
    }
    if (e.shiftKey && st.ui.selectedChannels.length) {
      const last = scene.channels.findIndex((x) => x.id === st.ui.selectedChannels[st.ui.selectedChannels.length - 1]);
      const [a, b] = [Math.min(last, idx), Math.max(last, idx)];
      store.selectChannels(scene.channels.slice(a, b + 1).map((x) => x.id));
    } else if (e.metaKey || e.ctrlKey)
      store.selectChannels(sel.has(c.id) ? [...sel].filter((x) => x !== c.id) : [...sel, c.id]);
    else store.selectChannels([c.id]);
  };

  const drop = (idx: number) => {
    if (!dragId) return;
    const ids = sel.has(dragId) ? scene.channels.filter((c) => sel.has(c.id)).map((c) => c.id) : [dragId];
    store.commit(t('hist.reorderChannels'), (_p, sc) => moveChannels(sc, ids, idx));
    setDragId(null);
    setOverIdx(null);
  };

  const addAfterSel = () =>
    addChannel(
      st.ui.selectedChannels.length
        ? scene.channels.findIndex((c) => c.id === st.ui.selectedChannels[st.ui.selectedChannels.length - 1])
        : undefined,
    );
  const templates = (
    <Dropdown label={t('ch.templates')} testid="ch-templates" size="sm" variant="default" title={t('ch.templatesTip')}>
      {(close) =>
        CHANNEL_TEMPLATES.map((tp) => (
          <button
            key={tp.id}
            disabled={ro}
            onClick={() => {
              applyChannelTemplate(tp.id);
              close();
            }}
          >
            {st.ui.lang === 'en' ? tp.en : tp.it} <kbd>{tp.channels.length} ch</kbd>
          </button>
        ))
      }
    </Dropdown>
  );

  return (
    <div class={compact ? 'ch-compact' : 'table-shell'}>
      <div class={compact ? 'bottom-head' : 'toolbar'}>
        {compact && (
          <h2>
            {t('tbl.inputs')} <span class="badge">{scene.channels.length}</span>
          </h2>
        )}
        <button
          class={`btn sm${compact ? '' : ' primary'}`}
          disabled={ro}
          onClick={addAfterSel}
          data-testid="add-channel"
          data-tip={t('ch.addTip')}
        >
          <Icon name="plus" /> {t('ch.add')}
        </button>
        {sel.size > 0 && (
          <button class="btn sm danger" disabled={ro} onClick={() => deleteChannels([...sel])}>
            <Icon name="trash" /> {t('ch.deleteN', { n: sel.size })}
          </button>
        )}
        {templates}
        {!compact && (
          <>
            <span class="sep" />
            <Dropdown label={t('ch.import')} size="sm" icon="upload">
              {(close) => (
                <>
                  <button disabled={ro} onClick={() => (close(), importChannels('append'))}>
                    <Icon name="plus" /> {t('ch.importAppend')}
                  </button>
                  <button disabled={ro} onClick={() => (close(), importChannels('replace'))}>
                    <Icon name="upload" /> {t('ch.importReplace')}
                  </button>
                </>
              )}
            </Dropdown>
            <Dropdown label={t('ch.export')} size="sm" icon="download">
              {(close) => (
                <>
                  <button onClick={() => (close(), exportTable('inputs', 'csv'))}>
                    <Icon name="table" /> CSV
                  </button>
                  <button onClick={() => (close(), exportTable('inputs', 'xlsx'))}>
                    <Icon name="table" /> Excel (XLSX)
                  </button>
                  <button onClick={() => (close(), exportTable('inputs', 'csv', true))}>
                    <Icon name="sliders" /> {t('ch.exportConsole', { console: con.name })}
                  </button>
                </>
              )}
            </Dropdown>
            <span class="spacer" />
            <Dropdown
              label={
                <>
                  <span class="muted">{t('ch.console')}:</span>{' '}
                  {con.id === 'generic' ? t('ch.consoleGeneric') : con.name}
                </>
              }
              size="sm"
              icon="sliders"
              right
              popover
              title={t('ch.consoleTip')}
              testid="console-menu"
            >
              {() => (
                <div class="stack console-pop">
                  <label class="mini">
                    <span>{t('ch.console')}</span>
                    <select
                      value={st.project.settings.consoleModel}
                      disabled={ro}
                      onChange={(e) =>
                        st.commit(
                          t('hist.settings'),
                          (p) => (p.settings.consoleModel = (e.target as HTMLSelectElement).value),
                        )
                      }
                      data-testid="console-model"
                    >
                      {CONSOLES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id === 'generic' ? t('ch.consoleGeneric') : c.name} ({c.inputs} in · {c.scribble}{' '}
                          {t('ch.chars')})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label class="mini">
                    <span>{t('ch.scribbleMax')}</span>
                    <NumberInput
                      value={st.project.settings.scribbleMax}
                      min={3}
                      max={32}
                      step={1}
                      suffix={t('ch.chars')}
                      disabled={ro}
                      onCommit={(v) => st.commit(t('hist.settings'), (p) => (p.settings.scribbleMax = Math.round(v)))}
                    />
                  </label>
                  <button
                    class="btn sm"
                    disabled={ro}
                    onClick={() =>
                      st.commit(t('hist.truncate'), (_p, sc) => {
                        for (const c of sc.channels) c.name = truncateScribble(c.name, max);
                      })
                    }
                  >
                    {t('ch.truncate', { n: max })}
                  </button>
                  <p class="hint">{t('ch.truncateHint')}</p>
                </div>
              )}
            </Dropdown>
            <button class="btn sm" disabled={ro} onClick={() => runAutoPatch(true)} data-tip={t('ch.autopatchTip')}>
              <Icon name="wand" /> {t('patch.auto')}
            </button>
          </>
        )}
        {compact && (
          <button class="btn sm ghost ml-auto" onClick={() => st.setUI({ tab: 'channels' })}>
            {t('ch.openFull')} <Icon name="chevronRight" />
          </button>
        )}
      </div>
      <div class="table-wrap">
        <table class="data" aria-label={t('tbl.inputs')} data-testid="channel-table">
          <thead>
            <tr>
              <th class="w-grip">
                <span class="sr-only">{t('ch.dragHint')}</span>
              </th>
              <th class="w-n num">#</th>
              <th>{t('col.name')}</th>
              <th>{t('col.source')}</th>
              <th>{t('col.mic')}</th>
              <th>{t('col.stand')}</th>
              <th class="c">
                <abbr data-tip={t('ch.phantomTip')}>48V</abbr>
              </th>
              {!compact && (
                <th class="c">
                  <abbr data-tip={t('ch.padTip')}>Pad</abbr>
                </th>
              )}
              {!compact && (
                <th>
                  <abbr data-tip={t('ch.hpfTip')}>HPF</abbr>
                  <span class="unit">Hz</span>
                </th>
              )}
              {!compact && (
                <th class="c">
                  <abbr data-tip={t('ch.polarityTip')}>Ø</abbr>
                </th>
              )}
              {!compact && (
                <th>
                  {t('col.gain')}
                  <span class="unit">dB</span>
                </th>
              )}
              {!compact && <th>{t('col.insert')}</th>}
              {!compact && <th>{t('col.group')}</th>}
              {!compact && <th>{t('col.mixes')}</th>}
              <th>{t('col.stagebox')}</th>
              <th>{t('col.port')}</th>
              {!compact && <th>{t('col.console')}</th>}
              {!compact && <th>{t('col.color')}</th>}
              <th>{t('col.linked')}</th>
              <th>{t('col.notes')}</th>
            </tr>
          </thead>
          <tbody>
            {scene.channels.map((c, idx) => {
              const linked = c.objectId ? objs.get(c.objectId) : undefined;
              const sev = issueBy.get(c.id);
              return (
                <tr
                  key={c.id}
                  class={`${sel.has(c.id) ? 'sel' : ''}${overIdx === idx ? ' drop-target' : ''}`}
                  onClick={(e) => onRowClick(e as MouseEvent, c, idx)}
                  onDragOver={(e) => {
                    if (dragId) {
                      e.preventDefault();
                      setOverIdx(idx);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    drop(idx);
                  }}
                  data-ch={idx + 1}
                >
                  <td>
                    <span
                      class="drag-handle"
                      draggable={!ro}
                      data-tip={t('ch.dragHint')}
                      aria-hidden="true"
                      onDragStart={(e) => {
                        setDragId(c.id);
                        e.dataTransfer!.setData('text/plain', c.id);
                        e.dataTransfer!.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverIdx(null);
                      }}
                    >
                      <Icon name="grip" />
                    </span>
                  </td>
                  <td
                    class="num"
                    data-tip={sev ? t('sev.' + sev) : undefined}
                    style={{
                      color:
                        sev === 'error' ? 'var(--danger-text)' : sev === 'warning' ? 'var(--warn-text)' : undefined,
                      borderLeft: c.color ? `3px solid ${CSS_COLOR[c.color] ?? c.color}` : undefined,
                    }}
                  >
                    {idx + 1}
                  </td>
                  <td class="w-m">
                    <TextInput
                      value={c.name}
                      disabled={ro}
                      ariaLabel={`${t('col.name')} ${idx + 1}`}
                      onCommit={(v) => updCh(c.id, (x) => (x.name = v))}
                      class={c.name.length > max ? 'warn' : ''}
                      testid={`ch-name-${idx + 1}`}
                    />
                  </td>
                  <td class="w-l">
                    <TextInput
                      value={c.source}
                      disabled={ro}
                      ariaLabel={`${t('col.source')} ${idx + 1}`}
                      onCommit={(v) => updCh(c.id, (x) => (x.source = v))}
                    />
                  </td>
                  <td class="w-l">
                    <input
                      list="mic-models"
                      value={c.mic}
                      disabled={ro}
                      aria-label={`${t('col.mic')} ${idx + 1}`}
                      onChange={(e) => updCh(c.id, (x) => (x.mic = (e.target as HTMLInputElement).value))}
                    />
                  </td>
                  <td class="w-m">
                    <input
                      list="stand-types"
                      value={c.stand}
                      disabled={ro}
                      aria-label={`${t('col.stand')} ${idx + 1}`}
                      onChange={(e) => updCh(c.id, (x) => (x.stand = (e.target as HTMLInputElement).value))}
                    />
                  </td>
                  <td class="c">
                    <input
                      type="checkbox"
                      checked={c.phantom}
                      disabled={ro}
                      aria-label={`48V ${idx + 1}`}
                      onChange={(e) => updCh(c.id, (x) => (x.phantom = (e.target as HTMLInputElement).checked))}
                    />
                  </td>
                  {!compact && (
                    <td class="c">
                      <input
                        type="checkbox"
                        checked={c.pad}
                        disabled={ro}
                        aria-label={`Pad ${idx + 1}`}
                        onChange={(e) => updCh(c.id, (x) => (x.pad = (e.target as HTMLInputElement).checked))}
                      />
                    </td>
                  )}
                  {!compact && (
                    <td class="w-s">
                      <NumberInput
                        value={c.hpf}
                        min={0}
                        step={10}
                        disabled={ro}
                        suffix="Hz"
                        ariaLabel={`HPF ${idx + 1}`}
                        onCommit={(v) => updCh(c.id, (x) => (x.hpf = v))}
                      />
                    </td>
                  )}
                  {!compact && (
                    <td class="c">
                      <input
                        type="checkbox"
                        checked={c.polarity}
                        disabled={ro}
                        aria-label={`${t('col.polarity')} ${idx + 1}`}
                        onChange={(e) => updCh(c.id, (x) => (x.polarity = (e.target as HTMLInputElement).checked))}
                      />
                    </td>
                  )}
                  {!compact && (
                    <td class="w-s">
                      <TextInput
                        value={c.gain}
                        disabled={ro}
                        ariaLabel={`${t('col.gain')} ${idx + 1}`}
                        onCommit={(v) => updCh(c.id, (x) => (x.gain = v))}
                      />
                    </td>
                  )}
                  {!compact && (
                    <td class="w-m">
                      <TextInput value={c.insert} disabled={ro} onCommit={(v) => updCh(c.id, (x) => (x.insert = v))} />
                    </td>
                  )}
                  {!compact && (
                    <td class="w-s">
                      <TextInput value={c.group} disabled={ro} onCommit={(v) => updCh(c.id, (x) => (x.group = v))} />
                    </td>
                  )}
                  {!compact && (
                    <td class="small muted">
                      {c.monitorMixes
                        .map((id) => outs.get(id))
                        .filter(Boolean)
                        .join(', ')}
                    </td>
                  )}
                  <td class="w-m">
                    <select
                      value={c.patch.stageboxId}
                      disabled={ro}
                      aria-label={`${t('col.stagebox')} ${idx + 1}`}
                      onChange={(e) => updCh(c.id, (x) => (x.patch.stageboxId = (e.target as HTMLSelectElement).value))}
                    >
                      <option value="">—</option>
                      {scene.stageboxes.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td class="w-s">
                    <NumberInput
                      value={c.patch.port}
                      min={0}
                      step={1}
                      disabled={ro}
                      ariaLabel={`${t('col.port')} ${idx + 1}`}
                      onCommit={(v) => updCh(c.id, (x) => (x.patch.port = Math.round(v)))}
                    />
                  </td>
                  {!compact && (
                    <td class="w-s">
                      <NumberInput
                        value={c.consoleInput || idx + 1}
                        min={1}
                        step={1}
                        disabled={ro}
                        onCommit={(v) =>
                          updCh(c.id, (x) => (x.consoleInput = Math.round(v) === idx + 1 ? 0 : Math.round(v)))
                        }
                      />
                    </td>
                  )}
                  {!compact && (
                    <td>
                      <select
                        value={c.color}
                        disabled={ro}
                        aria-label={`${t('col.color')} ${idx + 1}`}
                        onChange={(e) => updCh(c.id, (x) => (x.color = (e.target as HTMLSelectElement).value))}
                      >
                        {SCRIBBLE_COLORS.map((k) => (
                          <option key={k} value={k}>
                            {k ? t('color.' + k) : '—'}
                          </option>
                        ))}
                      </select>
                    </td>
                  )}
                  <td class="small w-link">
                    {linked ? (
                      <button
                        class="btn sm ghost link-btn"
                        onClick={() => store.select([linked.id])}
                        data-tip={t('ch.showOnPlan')}
                      >
                        <span class="ellipsis">{objectName(linked, st.ui.lang, st.project)}</span>
                      </button>
                    ) : (
                      <span class="muted">—</span>
                    )}
                  </td>
                  <td class="w-l">
                    <TextInput value={c.notes} disabled={ro} onCommit={(v) => updCh(c.id, (x) => (x.notes = v))} />
                  </td>
                </tr>
              );
            })}
            {!scene.channels.length && (
              <tr>
                <td colSpan={20} class="empty-row">
                  <Empty
                    icon="channels"
                    compact
                    title={t('ch.emptyTitle')}
                    text={t('ch.empty')}
                    testid="channels-empty"
                  >
                    {st.ui.tab !== 'plan' && (
                      <button class="btn sm" onClick={() => st.setUI({ tab: 'plan' })}>
                        <Icon name="plan" /> {t('ch.goPlan')}
                      </button>
                    )}
                    {!ro && templates}
                  </Empty>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <datalist id="mic-models">
          {MIC_MODELS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <datalist id="stand-types">
          {STANDS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

function updOut(id: string, fn: (o: Output) => void) {
  store.commit(t('hist.editOutput'), (_p, sc) => {
    const o = sc.outputs.find((x) => x.id === id);
    if (o) fn(o);
  });
}

export function OutputTable() {
  const st = useStore();
  const scene = st.scene;
  const ro = st.ui.readOnly;
  const people = scene.objects.filter((o) => o.person);
  const add = (kind: OutputKind) =>
    st.commit(t('hist.addOutput'), (_p, sc) => {
      const n = sc.outputs.filter((o) => o.kind === kind).length + 1;
      sc.outputs.push(createOutput(kind, { name: `${t('out.' + kind)} ${n}` }));
    });
  return (
    <div class="table-shell">
      <div class="toolbar">
        <Dropdown label={t('out.add')} testid="add-output" size="sm" icon="plus" variant="default">
          {(close) =>
            OutputKindSchema.options.map((k) => (
              <button
                key={k}
                disabled={ro}
                onClick={() => {
                  add(k);
                  close();
                }}
              >
                {t('out.' + k)}
              </button>
            ))
          }
        </Dropdown>
        <Dropdown label={t('ch.export')} size="sm" icon="download">
          {(close) => (
            <>
              <button onClick={() => (close(), exportTable('outputs', 'csv'))}>
                <Icon name="table" /> CSV
              </button>
              <button onClick={() => (close(), exportTable('outputs', 'xlsx'))}>
                <Icon name="table" /> Excel (XLSX)
              </button>
            </>
          )}
        </Dropdown>
      </div>
      <div class="table-wrap">
        <table class="data" aria-label={t('tbl.outputs')}>
          <thead>
            <tr>
              <th>#</th>
              <th>{t('col.name')}</th>
              <th>{t('col.kind')}</th>
              <th>{t('col.dest')}</th>
              <th>{t('col.listener')}</th>
              <th>Stereo</th>
              <th>{t('col.stagebox')}</th>
              <th>{t('col.port')}</th>
              <th>{t('col.consoleOut')}</th>
              <th>{t('col.notes')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {scene.outputs.map((o, i) => (
              <tr key={o.id}>
                <td class="num">{i + 1}</td>
                <td class="w-l">
                  <TextInput value={o.name} disabled={ro} onCommit={(v) => updOut(o.id, (x) => (x.name = v))} />
                </td>
                <td>
                  <select
                    value={o.kind}
                    disabled={ro}
                    onChange={(e) =>
                      updOut(o.id, (x) => (x.kind = (e.target as HTMLSelectElement).value as OutputKind))
                    }
                  >
                    {OutputKindSchema.options.map((k) => (
                      <option key={k} value={k}>
                        {t('out.' + k)}
                      </option>
                    ))}
                  </select>
                </td>
                <td class="w-l">
                  <TextInput
                    value={o.destination}
                    disabled={ro}
                    onCommit={(v) => updOut(o.id, (x) => (x.destination = v))}
                  />
                </td>
                <td>
                  <select
                    value={o.listenerId ?? ''}
                    disabled={ro}
                    onChange={(e) =>
                      updOut(o.id, (x) => (x.listenerId = (e.target as HTMLSelectElement).value || undefined))
                    }
                  >
                    <option value="">—</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {objectName(p, st.ui.lang, st.project)}
                      </option>
                    ))}
                  </select>
                </td>
                <td class="c">
                  <input
                    type="checkbox"
                    checked={o.stereo}
                    disabled={ro}
                    aria-label="Stereo"
                    onChange={(e) => updOut(o.id, (x) => (x.stereo = (e.target as HTMLInputElement).checked))}
                  />
                </td>
                <td>
                  <select
                    value={o.patch.stageboxId}
                    disabled={ro}
                    onChange={(e) => updOut(o.id, (x) => (x.patch.stageboxId = (e.target as HTMLSelectElement).value))}
                  >
                    <option value="">—</option>
                    {scene.stageboxes.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td class="w-s">
                  <NumberInput
                    value={o.patch.port}
                    min={0}
                    step={1}
                    disabled={ro}
                    onCommit={(v) => updOut(o.id, (x) => (x.patch.port = Math.round(v)))}
                  />
                </td>
                <td class="w-m">
                  <TextInput
                    value={o.consoleOut}
                    disabled={ro}
                    onCommit={(v) => updOut(o.id, (x) => (x.consoleOut = v))}
                  />
                </td>
                <td class="w-l">
                  <TextInput value={o.notes} disabled={ro} onCommit={(v) => updOut(o.id, (x) => (x.notes = v))} />
                </td>
                <td>
                  <button
                    class="btn sm icon ghost danger"
                    disabled={ro}
                    aria-label={`${t('cmd.delete')} ${o.name}`}
                    data-tip={t('cmd.delete')}
                    onClick={() =>
                      st.commit(t('hist.deleteOutput'), (_p, sc) => {
                        sc.outputs = sc.outputs.filter((x) => x.id !== o.id);
                        for (const c of sc.channels) c.monitorMixes = c.monitorMixes.filter((m) => m !== o.id);
                      })
                    }
                  >
                    <Icon name="trash" />
                  </button>
                </td>
              </tr>
            ))}
            {!scene.outputs.length && (
              <tr>
                <td colSpan={11} class="empty-row">
                  <Empty icon="monitor" compact title={t('out.empty')} text={t('out.emptyText')} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ChannelsPage() {
  const st = useStore();
  return (
    <div class="page" data-testid="page-channels">
      <PageHead title={t('tbl.inputs')} desc={t('ch.intro')} />
      <div class="ch-page-table">
        <ChannelTable />
      </div>
      <div class="page-head mt-4 mb-2">
        <div>
          <h2 class="mt-0 mb-1">
            {t('tbl.outputs')} <span class="badge">{st.scene.outputs.length}</span>
          </h2>
          <p class="page-desc">{t('out.intro')}</p>
        </div>
      </div>
      <OutputTable />
    </div>
  );
}
