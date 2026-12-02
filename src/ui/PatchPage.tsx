import { useState } from 'preact/hooks';
import { runChecks } from '../calc/checks';
import { t } from '../i18n';
import { createStagebox } from '../model/factory';
import { effectiveConsoleInput } from '../model/ops';
import type { Stagebox } from '../model/schema';
import { store, useStore } from '../state/store';
import { runAutoPatch } from './commands';
import { exportTable } from './exportActions';
import { NumberInput, TextInput } from './controls';
import { Icon } from './icons';

const KINDS: Stagebox['kind'][] = ['stagebox', 'subsnake', 'splitter', 'console', 'multicore'];

interface Sel {
  boxId: string;
  port: number;
  dir: 'in' | 'out';
}

function updBox(id: string, fn: (b: Stagebox) => void) {
  store.commit(t('hist.editStagebox'), (_p, sc) => {
    const b = sc.stageboxes.find((x) => x.id === id);
    if (b) fn(b);
  });
}

export function PatchPage() {
  const st = useStore();
  const scene = st.scene;
  const ro = st.ui.readOnly;
  const [sel, setSel] = useState<Sel | null>(null);
  const issues = runChecks(st.project, scene).filter((i) =>
    /^(box|port|unpatched|console|outPort|tooMany)/.test(i.code),
  );

  const addBox = () =>
    st.commit(t('hist.addStagebox'), (_p, sc) => {
      sc.stageboxes.push(createStagebox(`${t('patch.box')} ${sc.stageboxes.length + 1}`, 16, 8));
    });

  const assign = (channelId: string) => {
    if (!sel) return;
    st.commit(t('hist.patch'), (_p, sc) => {
      if (sel.dir === 'in') {
        // libera la porta se occupata
        for (const c of sc.channels)
          if (c.patch.stageboxId === sel.boxId && c.patch.port === sel.port) c.patch = { stageboxId: '', port: 0 };
        const c = sc.channels.find((x) => x.id === channelId);
        if (c) c.patch = { stageboxId: sel.boxId, port: sel.port };
      } else {
        for (const o of sc.outputs)
          if (o.patch.stageboxId === sel.boxId && o.patch.port === sel.port) o.patch = { stageboxId: '', port: 0 };
        const o = sc.outputs.find((x) => x.id === channelId);
        if (o) o.patch = { stageboxId: sel.boxId, port: sel.port };
      }
    });
    setSel(null);
  };

  const clear = () => {
    if (!sel) return;
    st.commit(t('hist.patch'), (_p, sc) => {
      const list = sel.dir === 'in' ? sc.channels : sc.outputs;
      for (const c of list)
        if (c.patch.stageboxId === sel.boxId && c.patch.port === sel.port) c.patch = { stageboxId: '', port: 0 };
    });
    setSel(null);
  };

  return (
    <div class="page" data-testid="page-patch">
      <h1 class="page-title">{t('tab.patch')}</h1>
      <p class="muted small" style="margin-top:0">
        {t('patch.intro')}
      </p>
      <div class="row" style="margin-bottom:12px">
        <button class="btn" onClick={addBox} disabled={ro} data-testid="add-stagebox">
          <Icon name="plus" /> {t('patch.addBox')}
        </button>
        <button
          class="btn"
          onClick={() => runAutoPatch(true)}
          disabled={ro || !scene.stageboxes.length}
          data-testid="autopatch"
        >
          <Icon name="wand" /> {t('patch.autoEmpty')}
        </button>
        <button class="btn" onClick={() => runAutoPatch(false)} disabled={ro || !scene.stageboxes.length}>
          <Icon name="wand" /> {t('patch.autoAll')}
        </button>
        <span class="spacer" />
        <button class="btn" onClick={() => exportTable('patch', 'csv')}>
          <Icon name="download" /> CSV
        </button>
        <button class="btn" onClick={() => exportTable('patch', 'xlsx')}>
          <Icon name="download" /> XLSX
        </button>
      </div>

      {issues.length > 0 && (
        <div class="card" style="margin-bottom:12px">
          <h4>{t('patch.issues', { n: issues.length })}</h4>
          {issues.slice(0, 12).map((i, k) => (
            <div class="issue" key={k} onClick={() => i.channelId && st.selectChannels([i.channelId])}>
              <span class={`sev ${i.severity}`}>{t(`sev.${i.severity}`)}</span>
              <span>{t(`chk.${i.code}`, i.params)}</span>
            </div>
          ))}
        </div>
      )}

      {!scene.stageboxes.length && <div class="card muted">{t('patch.noBoxes')}</div>}

      {scene.stageboxes.map((b) => {
        const ins = new Map<number, string[]>();
        for (const c of scene.channels)
          if (c.patch.stageboxId === b.id && c.patch.port)
            ins.set(c.patch.port, [...(ins.get(c.patch.port) ?? []), `${effectiveConsoleInput(scene, c)} ${c.name}`]);
        const outs = new Map<number, string[]>();
        for (const o of scene.outputs)
          if (o.patch.stageboxId === b.id && o.patch.port) {
            outs.set(o.patch.port, [...(outs.get(o.patch.port) ?? []), o.stereo ? `${o.name} L` : o.name]);
            if (o.stereo) outs.set(o.patch.port + 1, [...(outs.get(o.patch.port + 1) ?? []), `${o.name} R`]);
          }
        return (
          <section class="card" style="margin-bottom:14px" key={b.id}>
            <div class="row" style="margin-bottom:8px">
              <TextInput
                value={b.name}
                disabled={ro}
                ariaLabel={t('col.name')}
                onCommit={(v) => updBox(b.id, (x) => (x.name = v))}
              />
              <select
                value={b.kind}
                disabled={ro}
                aria-label={t('col.kind')}
                onChange={(e) =>
                  updBox(b.id, (x) => (x.kind = (e.target as HTMLSelectElement).value as Stagebox['kind']))
                }
              >
                {KINDS.map((k) => (
                  <option value={k} key={k}>
                    {t(`box.${k}`)}
                  </option>
                ))}
              </select>
              <label class="mini">
                <span>In</span>
                <NumberInput
                  value={b.inputs}
                  min={0}
                  max={256}
                  step={1}
                  disabled={ro}
                  onCommit={(v) => updBox(b.id, (x) => (x.inputs = Math.round(v)))}
                />
              </label>
              <label class="mini">
                <span>Out</span>
                <NumberInput
                  value={b.outputs}
                  min={0}
                  max={128}
                  step={1}
                  disabled={ro}
                  onCommit={(v) => updBox(b.id, (x) => (x.outputs = Math.round(v)))}
                />
              </label>
              <label class="mini">
                <span>{t('patch.location')}</span>
                <TextInput value={b.location} disabled={ro} onCommit={(v) => updBox(b.id, (x) => (x.location = v))} />
              </label>
              <span class="spacer" />
              <span class="muted small">{t('patch.usage', { used: ins.size, total: b.inputs })}</span>
              <button
                class="btn sm icon ghost danger"
                disabled={ro}
                title={t('cmd.delete')}
                aria-label={t('cmd.delete')}
                onClick={() =>
                  st.commit(t('hist.deleteStagebox'), (_p, sc) => {
                    sc.stageboxes = sc.stageboxes.filter((x) => x.id !== b.id);
                    for (const c of sc.channels) if (c.patch.stageboxId === b.id) c.patch = { stageboxId: '', port: 0 };
                    for (const o of sc.outputs) if (o.patch.stageboxId === b.id) o.patch = { stageboxId: '', port: 0 };
                  })
                }
              >
                <Icon name="trash" />
              </button>
            </div>
            <h4 class="small muted">{t('patch.inputs')}</h4>
            <div class="port-grid">
              {Array.from({ length: b.inputs }, (_, i) => i + 1).map((p) => {
                const u = ins.get(p);
                const isSel = sel?.boxId === b.id && sel.port === p && sel.dir === 'in';
                return (
                  <button
                    class={`port${u ? ' used' : ''}${u && u.length > 1 ? ' dup' : ''}${isSel ? ' sel' : ''}`}
                    key={p}
                    disabled={ro}
                    onClick={() => setSel(isSel ? null : { boxId: b.id, port: p, dir: 'in' })}
                    data-testid={`port-${b.id}-in-${p}`}
                  >
                    <b>{p}</b>
                    {(u ?? []).map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </button>
                );
              })}
            </div>
            {b.outputs > 0 && (
              <>
                <h4 class="small muted">{t('patch.outputs')}</h4>
                <div class="port-grid">
                  {Array.from({ length: b.outputs }, (_, i) => i + 1).map((p) => {
                    const u = outs.get(p);
                    const isSel = sel?.boxId === b.id && sel.port === p && sel.dir === 'out';
                    return (
                      <button
                        class={`port out${u ? ' used' : ''}${u && u.length > 1 ? ' dup' : ''}${isSel ? ' sel' : ''}`}
                        key={p}
                        disabled={ro}
                        onClick={() => setSel(isSel ? null : { boxId: b.id, port: p, dir: 'out' })}
                      >
                        <b>{p}</b>
                        {(u ?? []).map((s) => (
                          <span key={s}>{s}</span>
                        ))}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {sel?.boxId === b.id && (
              <div class="row" style="margin-top:8px">
                <span class="small">{t('patch.assignTo', { box: b.name, port: sel.port })}</span>
                <select
                  autoFocus
                  aria-label={t('patch.assign')}
                  onChange={(e) => {
                    const v = (e.target as HTMLSelectElement).value;
                    if (v) assign(v);
                  }}
                >
                  <option value="">{t('patch.choose')}</option>
                  {sel.dir === 'in'
                    ? scene.channels.map((c, i) => (
                        <option value={c.id} key={c.id}>
                          {i + 1} {c.name}
                          {c.patch.stageboxId
                            ? ` (${scene.stageboxes.find((x) => x.id === c.patch.stageboxId)?.name ?? '?'}:${c.patch.port})`
                            : ''}
                        </option>
                      ))
                    : scene.outputs.map((o) => (
                        <option value={o.id} key={o.id}>
                          {o.name}
                          {o.patch.stageboxId ? ` (${o.patch.port})` : ''}
                        </option>
                      ))}
                </select>
                <button class="btn sm" onClick={clear}>
                  {t('patch.clear')}
                </button>
                <button class="btn sm ghost" onClick={() => setSel(null)}>
                  {t('common.cancel')}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
