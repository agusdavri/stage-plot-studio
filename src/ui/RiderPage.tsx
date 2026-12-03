import { useState } from 'preact/hooks';
import { computeCables } from '../calc/cables';
import { computePower, lineLoad, suggestedBreaker } from '../calc/power';
import { totalWeight } from '../calc/bom';
import { fmtNum, t } from '../i18n';
import { objectName } from '../library';
import { bomTable, cablesTable, type Table } from '../io/tables';
import type { Project, Rider } from '../model/schema';
import { store, useStore } from '../state/store';
import { exportTable } from './exportActions';
import { Field, NumberInput, PageHead, TextInput } from './controls';
import { Icon } from './icons';

function upRider(fn: (r: Rider, p: Project) => void) {
  store.commit(t('hist.editRider'), (p) => fn(p.rider, p));
}

const TEXT_FIELDS: (keyof Rider)[] = [
  'pa',
  'foh',
  'monitors',
  'lights',
  'video',
  'backline',
  'power',
  'crew',
  'hospitality',
  'safety',
];

function SimpleTable({ tb }: { tb: Table }) {
  return (
    <div class="table-wrap">
      <table class="data">
        <thead>
          <tr>
            {tb.headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tb.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{typeof c === 'boolean' ? (c ? '✓' : '') : String(c)}</td>
              ))}
            </tr>
          ))}
          {!tb.rows.length && (
            <tr>
              <td colSpan={tb.headers.length} class="muted center-text">
                {t('rider.emptyTable')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function RiderPage() {
  const st = useStore();
  const p = st.project;
  const scene = st.scene;
  const r = p.rider;
  const ro = st.ui.readOnly;
  const lang = st.ui.lang;
  const [newItem, setNewItem] = useState({ load: '', setup: '', soundcheck: '' });
  const power = computePower(scene.objects, r.voltage, r.powerFactor, (o) => objectName(o, lang, p));
  const maxPhase = Math.max(power.phaseAmps.L1, power.phaseAmps.L2, power.phaseAmps.L3, 1);
  const three = lineLoad(power.totalW, r.voltage, r.powerFactor, true);
  const weight = totalWeight(p, scene);
  const runs = computeCables(scene);
  const cableTotal = runs.reduce((a, b) => a + b.standard, 0);

  return (
    <div class="page" data-testid="page-rider">
      <PageHead title={t('tab.rider')} desc={t('rider.intro')}>
        <button class="btn" onClick={() => st.setUI({ tab: 'export' })}>
          <Icon name="pdf" /> {t('rider.toPdf')}
        </button>
      </PageHead>
      <div class="kpi mb-4">
        <div>
          <b>
            {fmtNum(power.kW, 2)}
            <small>kW</small>
          </b>
          <span>{t('pw.total')}</span>
        </div>
        <div>
          <b>
            {fmtNum(power.ampsSingle, 1)}
            <small>A</small>
          </b>
          <span>{t('pw.single')}</span>
        </div>
        <div>
          <b>
            {fmtNum(Math.max(power.phaseAmps.L1, power.phaseAmps.L2, power.phaseAmps.L3), 1)}
            <small>A</small>
          </b>
          <span>{t('pw.maxPhase')}</span>
        </div>
        <div>
          <b>
            {fmtNum(weight, 0)}
            <small>kg</small>
          </b>
          <span>{t('rider.totalWeight')}</span>
        </div>
        <div>
          <b>
            {fmtNum(cableTotal, 0)}
            <small>m</small>
          </b>
          <span>{t('rider.cableTotal')}</span>
        </div>
        <div>
          <b>
            {r.setupMinutes + r.soundcheckMinutes}
            <small>min</small>
          </b>
          <span>{t('rider.setupSoundcheck')}</span>
        </div>
      </div>

      <div class="grid2 start gap-4">
        <section class="card form-card">
          <h2>{t('rider.requirements')}</h2>
          {TEXT_FIELDS.map((k) => (
            <Field key={k} label={t(`rider.${k}`)}>
              <TextInput
                value={String(r[k])}
                multiline
                disabled={ro}
                ariaLabel={t(`rider.${k}`)}
                onCommit={(v) => upRider((x) => ((x as Record<string, unknown>)[k] = v))}
              />
            </Field>
          ))}
          <div class="grid3">
            <Field label={t('rider.setup')}>
              <NumberInput
                value={r.setupMinutes}
                min={0}
                step={5}
                suffix="min"
                disabled={ro}
                onCommit={(v) => upRider((x) => (x.setupMinutes = v))}
              />
            </Field>
            <Field label={t('rider.soundcheck')}>
              <NumberInput
                value={r.soundcheckMinutes}
                min={0}
                step={5}
                suffix="min"
                disabled={ro}
                onCommit={(v) => upRider((x) => (x.soundcheckMinutes = v))}
              />
            </Field>
            <Field label={t('rider.teardown')}>
              <NumberInput
                value={r.teardownMinutes}
                min={0}
                step={5}
                suffix="min"
                disabled={ro}
                onCommit={(v) => upRider((x) => (x.teardownMinutes = v))}
              />
            </Field>
          </div>
        </section>

        <div class="stack sticky-side">
          <section class="card form-card">
            <h2>{t('rider.powerTitle')}</h2>
            <div class="grid2">
              <Field label={t('pw.voltage')}>
                <NumberInput
                  value={r.voltage}
                  min={100}
                  max={400}
                  step={1}
                  suffix="V"
                  disabled={ro}
                  onCommit={(v) => upRider((x) => (x.voltage = v))}
                />
              </Field>
              <Field label={t('pw.pf')}>
                <NumberInput
                  value={r.powerFactor}
                  min={0.5}
                  max={1}
                  step={0.01}
                  disabled={ro}
                  onCommit={(v) => upRider((x) => (x.powerFactor = v))}
                />
              </Field>
            </div>
            {(['L1', 'L2', 'L3'] as const).map((ph) => (
              <div key={ph} class="mt-2">
                <div class="row small">
                  <b>{ph}</b>
                  <span class="spacer" />
                  <span class="mono">
                    {fmtNum(power.phases[ph], 0)} W · {fmtNum(power.phaseAmps[ph], 1)} A
                  </span>
                </div>
                <div class="bar">
                  <i style={`width:${(power.phaseAmps[ph] / maxPhase) * 100}%`} />
                </div>
              </div>
            ))}
            <p class="hint mb-3">
              {t('pw.summary', {
                imb: fmtNum(power.imbalancePct, 0),
                kva: fmtNum(power.kVA, 2),
                brk1: suggestedBreaker(power.ampsSingle),
                brk3: three.breaker,
                sec: three.section,
              })}
            </p>
            <div class="table-wrap scroll-300">
              <table class="data">
                <thead>
                  <tr>
                    <th>{t('col.item')}</th>
                    <th class="num">W</th>
                    <th>{t('pw.phase')}</th>
                  </tr>
                </thead>
                <tbody>
                  {power.items.map((it) => {
                    const o = scene.objects.find((x) => x.id === it.id);
                    return (
                      <tr key={it.id}>
                        <td>{it.label}</td>
                        <td class="num">{it.w}</td>
                        <td>
                          <select
                            value={o?.phase ?? 'auto'}
                            disabled={ro}
                            aria-label={t('pw.phase')}
                            onChange={(e) =>
                              store.commit(t('hist.editObject'), (_p, sc) => {
                                const x = sc.objects.find((y) => y.id === it.id);
                                if (x) x.phase = (e.target as HTMLSelectElement).value as 'auto';
                              })
                            }
                          >
                            <option value="auto">{t('pw.auto', { ph: it.phase })}</option>
                            <option value="L1">L1</option>
                            <option value="L2">L2</option>
                            <option value="L3">L3</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                  {!power.items.length && (
                    <tr>
                      <td colSpan={3} class="muted">
                        {t('pw.none')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <section class="card form-card mt-4">
        <div class="row mb-3">
          <h2 class="m-0">{t('tbl.bom')}</h2>
          <span class="spacer" />
          <button class="btn sm" onClick={() => exportTable('bom', 'csv')}>
            <Icon name="download" /> CSV
          </button>
          <button class="btn sm" onClick={() => exportTable('bom', 'xlsx')}>
            <Icon name="download" /> XLSX
          </button>
        </div>
        <SimpleTable tb={bomTable(p, scene, lang)} />
      </section>

      <section class="card form-card">
        <div class="row mb-2">
          <h2 class="m-0">{t('tbl.cables')}</h2>
          <span class="spacer" />
          <button class="btn sm" onClick={() => exportTable('cables', 'csv')}>
            <Icon name="download" /> CSV
          </button>
        </div>
        <p class="hint mb-3">{t('pdf.cablesNote')}</p>
        <SimpleTable tb={cablesTable(scene)} />
      </section>

      <section class="card form-card">
        <h2>{t('pdf.checklists')}</h2>
        <div class="grid3 start">
          {(['load', 'setup', 'soundcheck'] as const).map((k) => (
            <div class="scene-row" key={k}>
              <h3 class="mt-0 mb-2">
                {t(`cl.${k}`)}{' '}
                <span class="muted xsmall">
                  {p.checklists[k].filter((x) => x.done).length}/{p.checklists[k].length}
                </span>
              </h3>
              {p.checklists[k].map((it, i) => (
                <div class={`checklist-item${it.done ? ' done' : ''}`} key={i}>
                  <input
                    type="checkbox"
                    checked={it.done}
                    disabled={ro}
                    aria-label={it.text}
                    onChange={(e) =>
                      store.commit(
                        t('hist.checklist'),
                        (pp) => (pp.checklists[k][i].done = (e.target as HTMLInputElement).checked),
                      )
                    }
                  />
                  <TextInput
                    value={it.text}
                    disabled={ro}
                    ariaLabel={t(`cl.${k}`)}
                    onCommit={(v) => store.commit(t('hist.checklist'), (pp) => (pp.checklists[k][i].text = v))}
                  />
                  <button
                    class="btn sm icon ghost"
                    disabled={ro}
                    aria-label={`${t('cmd.delete')}: ${it.text}`}
                    data-tip={t('cmd.delete')}
                    onClick={() => store.commit(t('hist.checklist'), (pp) => pp.checklists[k].splice(i, 1))}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              ))}
              <form
                class="row nowrap mt-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = newItem[k].trim();
                  if (!v) return;
                  store.commit(t('hist.checklist'), (pp) => pp.checklists[k].push({ text: v, done: false }));
                  setNewItem({ ...newItem, [k]: '' });
                }}
              >
                <input
                  type="text"
                  value={newItem[k]}
                  disabled={ro}
                  placeholder={t('cl.add')}
                  aria-label={t('cl.add')}
                  onInput={(e) => setNewItem({ ...newItem, [k]: (e.target as HTMLInputElement).value })}
                />
                <button class="btn sm icon" type="submit" disabled={ro} aria-label={t('cl.add')} data-tip={t('cl.add')}>
                  <Icon name="plus" />
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
