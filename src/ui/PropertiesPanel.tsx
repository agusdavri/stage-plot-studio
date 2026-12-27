import { t, fmtNum } from '../i18n';
import { itemName, objectName, resolveItem } from '../library';
import { groupOf, NO_PERFORMER, performerGroups, performerNames, playKind } from '../library/performers';
import { isObjectEditable, polylineLength, supportHeight } from '../model/ops';
import { LAYER_IDS, type LayerId, type Scene, type SceneObject, type StageShape } from '../model/schema';
import { store, useStore } from '../state/store';
import { fmtM, objectColor, PALETTES } from '../render/svg';
import {
  alignSelection,
  deleteSelection,
  distributeSelection,
  duplicateSelection,
  generateChannelsForSelection,
  groupSelection,
  rotateSelection,
  toggleLockSelection,
  ungroupSelection,
} from './commands';
import type { ComponentChildren } from 'preact';
import { Field, IconButton, Mini, NumberInput, TextInput } from './controls';
import { UnderlaySection } from './UnderlaySection';
import { Icon } from './icons';

function updateObj(id: string, label: string, fn: (o: SceneObject, s: Scene) => void) {
  store.commit(label, (_p, sc) => {
    const o = sc.objects.find((x) => x.id === id);
    if (o) fn(o, sc);
  });
}

function updateMany(ids: string[], label: string, fn: (o: SceneObject) => void) {
  const set = new Set(ids);
  store.commit(label, (_p, sc) => {
    for (const o of sc.objects) if (set.has(o.id)) fn(o);
  });
}

/** sezione del pannello, comprimibile; ricorda se era aperta */
const openState = new Map<string, boolean>();
function Section({
  id,
  title,
  sub,
  children,
  collapsible,
  defaultOpen = true,
}: {
  id: string;
  title: ComponentChildren;
  sub?: ComponentChildren;
  children: ComponentChildren;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  if (!collapsible)
    return (
      <div class="section">
        <h3>
          {title}
          {sub && <span class="sub">{sub}</span>}
        </h3>
        {children}
      </div>
    );
  const open = openState.get(id) ?? defaultOpen;
  return (
    <details
      class="section"
      open={open}
      onToggle={(e) => openState.set(id, (e.currentTarget as HTMLDetailsElement).open)}
      data-testid={`section-${id}`}
    >
      <summary>
        {title}
        {sub && <span class="sub">{sub}</span>}
      </summary>
      <div class="section-body">{children}</div>
    </details>
  );
}

export function PropertiesPanel() {
  const st = useStore();
  const scene = st.scene;
  const sel = scene.objects.filter((o) => st.ui.selection.includes(o.id));
  const sub =
    sel.length === 0
      ? t('props.subStage')
      : sel.length === 1
        ? objectName(sel[0], st.ui.lang, st.project)
        : t('props.multi', { n: sel.length });
  return (
    <aside class="right" aria-label={t('props.title')}>
      <div class="panel-head">
        <h2>
          {t('props.title')} <span class="sub">· {sub}</span>
        </h2>
        {sel.length > 0 && (
          <IconButton icon="x" label={t('props.deselect')} kbd="Esc" onClick={() => store.setUI({ selection: [] })} />
        )}
        <IconButton
          icon="check"
          label={t('cmd.hideProps')}
          onClick={() => store.setUI({ rightOpen: false })}
          testid="props-close"
          class="only-narrow"
        />
      </div>
      <div class="panel-scroll">
        {sel.length === 0 && <StageProps />}
        {sel.length === 1 && <ObjectProps o={sel[0]} />}
        {sel.length > 1 && <MultiProps objs={sel} />}
        <LayersPanel />
      </div>
    </aside>
  );
}

/** collega (o scollega, con objectId undefined) un canale della lista a un oggetto della pianta */
export function linkChannel(channelId: string, objectId: string | undefined) {
  store.commit(t('hist.editChannel'), (_p, sc) => {
    const c = sc.channels.find((x) => x.id === channelId);
    if (!c) return;
    if (objectId) c.objectId = objectId;
    else delete c.objectId;
  });
}

function ObjectProps({ o }: { o: SceneObject }) {
  const st = store;
  const scene = st.scene;
  const ro = st.ui.readOnly || !isObjectEditable(scene, o);
  const item = resolveItem(o.type, st.project);
  const chs = scene.channels.map((c, i) => ({ c, n: i + 1 })).filter((x) => x.c.objectId === o.id);
  const outs = scene.outputs.filter((x) => x.objectIds.includes(o.id) || x.listenerId === o.id);
  const L = st.ui.lang;
  const upd = (label: string, fn: (o: SceneObject) => void) => updateObj(o.id, label, fn);
  const isAnn = o.kind !== 'item';
  const linkedName = (id: string) => {
    const x = scene.objects.find((y) => y.id === id);
    return x ? objectName(x, L, st.project) : '?';
  };
  return (
    <>
      <Section id="object" title={t('props.object')} sub={itemName(item, L)}>
        <Field label={t('props.label')}>
          <TextInput
            value={o.label}
            placeholder={itemName(item, L)}
            disabled={ro}
            onCommit={(v) => upd(t('hist.edit'), (x) => (x.label = v))}
            testid="prop-label"
          />
        </Field>
        {(o.kind === 'text' || o.kind === 'callout' || o.kind === 'arrow' || o.kind === 'dimension') && (
          <Field label={t('props.text')}>
            <TextInput
              value={o.text ?? ''}
              multiline={o.kind === 'callout'}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.text = v))}
            />
          </Field>
        )}
        {(o.kind === 'text' || o.kind === 'callout') && (
          <Field label={t('props.fontSize')}>
            <NumberInput
              value={o.fontSize ?? 0.3}
              step={0.05}
              min={0.05}
              disabled={ro}
              suffix="m"
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.fontSize = v))}
            />
          </Field>
        )}
        {o.kind === 'cable' && (
          <>
            <Field label={t('props.cableType')}>
              <TextInput
                value={o.cableType ?? ''}
                disabled={ro}
                onCommit={(v) => upd(t('hist.edit'), (x) => (x.cableType = v))}
              />
            </Field>
            <p class="small muted">{t('props.cableLength', { m: fmtM(polylineLength(o.points ?? [])) })}</p>
          </>
        )}
        {!o.points || o.kind === 'callout' ? (
          <div class="grid3">
            <Mini label="X">
              <NumberInput
                value={o.x}
                suffix="m"
                disabled={ro}
                onCommit={(v) => upd(t('hist.move'), (x) => (x.x = v))}
                ariaLabel="X"
              />
            </Mini>
            <Mini label="Y">
              <NumberInput
                value={o.y}
                suffix="m"
                disabled={ro}
                onCommit={(v) => upd(t('hist.move'), (x) => (x.y = v))}
                ariaLabel="Y"
              />
            </Mini>
            <Mini label={t('props.rot')}>
              <NumberInput
                value={o.rotation}
                step={5}
                suffix="°"
                disabled={ro}
                onCommit={(v) => upd(t('hist.rotate'), (x) => (x.rotation = ((v % 360) + 360) % 360))}
                ariaLabel={t('props.rot')}
              />
            </Mini>
            <Mini label={t('props.w')}>
              <NumberInput
                value={o.w}
                suffix="m"
                min={0.01}
                step={0.05}
                disabled={ro}
                onCommit={(v) => upd(t('hist.resize'), (x) => (x.w = v))}
                ariaLabel={t('props.w')}
              />
            </Mini>
            <Mini label={t('props.d')}>
              <NumberInput
                value={o.d}
                suffix="m"
                min={0.01}
                step={0.05}
                disabled={ro}
                onCommit={(v) => upd(t('hist.resize'), (x) => (x.d = v))}
                ariaLabel={t('props.d')}
              />
            </Mini>
            <Mini label={t('props.h')}>
              <NumberInput
                value={o.h}
                suffix="m"
                min={0}
                step={0.05}
                disabled={ro}
                onCommit={(v) => upd(t('hist.resize'), (x) => (x.h = v))}
                ariaLabel={t('props.h')}
              />
            </Mini>
            <Mini label={t('props.z')}>
              <NumberInput
                value={o.z}
                suffix="m"
                min={0}
                step={0.1}
                disabled={ro}
                onCommit={(v) => upd(t('hist.edit'), (x) => (x.z = v))}
                ariaLabel={t('props.z')}
              />
            </Mini>
          </div>
        ) : (
          <p class="small muted">{t('props.pointsHint', { n: o.points.length })}</p>
        )}
        {!isAnn && supportHeight(scene, o) > 0 && (
          <p class="small muted">{t('props.onRiser', { h: fmtM(supportHeight(scene, o)) })}</p>
        )}
        <div class="grid2 mt-2">
          <Mini label={t('props.layer')}>
            <select
              value={o.layer}
              disabled={ro}
              onChange={(e) => upd(t('hist.edit'), (x) => (x.layer = (e.target as HTMLSelectElement).value as LayerId))}
            >
              {LAYER_IDS.map((l) => (
                <option value={l} key={l}>
                  {t('layer.' + l)}
                </option>
              ))}
            </select>
          </Mini>
          <Mini label={t('props.color')}>
            <span class="row nowrap">
              <input
                type="color"
                value={
                  o.color ||
                  (/^#[0-9a-f]{6}$/i.test(objectColor(o, PALETTES[st.ui.theme], st.project))
                    ? objectColor(o, PALETTES[st.ui.theme], st.project)
                    : '#888888')
                }
                disabled={ro}
                aria-label={t('props.color')}
                onChange={(e) => upd(t('hist.edit'), (x) => (x.color = (e.target as HTMLInputElement).value))}
              />
              {o.color && (
                <button class="btn sm ghost" disabled={ro} onClick={() => upd(t('hist.edit'), (x) => delete x.color)}>
                  {t('common.reset')}
                </button>
              )}
            </span>
          </Mini>
        </div>
      </Section>

      {o.person && (
        <Section id="person" title={t('props.person')}>
          <Field label={t('props.personName')}>
            <TextInput
              value={o.person.name}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.person!.name = v))}
              testid="prop-person-name"
            />
          </Field>
          <Field label={t('props.role')}>
            <TextInput
              value={o.person.role}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.person!.role = v))}
            />
          </Field>
          <Field label={t('props.instrument')}>
            <TextInput
              value={o.person.instrument}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.person!.instrument = v))}
            />
          </Field>
          <Field label={t('props.notes')}>
            <TextInput
              value={o.person.notes}
              multiline
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.person!.notes = v))}
            />
          </Field>
        </Section>
      )}

      {!isAnn && playKind(item) && <PerformerProps o={o} ro={ro} />}

      {!isAnn && (
        <Section id="tech" title={t('props.tech')} sub={t('props.techSub')} collapsible defaultOpen={false}>
          <Field label={t('props.model')}>
            <TextInput
              value={o.model ?? ''}
              placeholder={item?.model}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.model = v || undefined))}
            />
          </Field>
          <Field label={t('props.mix')}>
            <TextInput
              value={o.mixNumber ?? ''}
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.mixNumber = v || undefined))}
            />
          </Field>
          <div class="grid2">
            <Mini label={t('props.power')}>
              <NumberInput
                value={o.powerW ?? 0}
                min={0}
                step={10}
                suffix="W"
                disabled={ro}
                onCommit={(v) => upd(t('hist.edit'), (x) => (x.powerW = v))}
              />
            </Mini>
            <Mini label={t('props.weight')}>
              <NumberInput
                value={o.weightKg ?? item?.weightKg ?? 0}
                min={0}
                step={1}
                suffix="kg"
                disabled={ro}
                onCommit={(v) => upd(t('hist.edit'), (x) => (x.weightKg = v))}
              />
            </Mini>
            <Mini label={t('props.phase')}>
              <select
                value={o.phase ?? 'auto'}
                disabled={ro}
                onChange={(e) =>
                  upd(t('hist.edit'), (x) => (x.phase = (e.target as HTMLSelectElement).value as 'auto'))
                }
              >
                <option value="auto">{t('props.phaseAuto')}</option>
                <option value="L1">L1</option>
                <option value="L2">L2</option>
                <option value="L3">L3</option>
              </select>
            </Mini>
            <Mini label={t('props.owned')}>
              <select
                value={o.owned ?? 'own'}
                disabled={ro}
                onChange={(e) => upd(t('hist.edit'), (x) => (x.owned = (e.target as HTMLSelectElement).value as 'own'))}
              >
                <option value="own">{t('owned.own')}</option>
                <option value="rental">{t('owned.rental')}</option>
                <option value="venue">{t('owned.venue')}</option>
              </select>
            </Mini>
          </div>
          <Field label={t('props.notes')} wide>
            <TextInput
              value={o.notes ?? ''}
              multiline
              disabled={ro}
              onCommit={(v) => upd(t('hist.edit'), (x) => (x.notes = v))}
            />
          </Field>
        </Section>
      )}

      {!isAnn && (
        <Section id="channels" title={t('props.channels')} sub={<span class="badge">{chs.length}</span>}>
          {chs.length ? (
            <ul class="ch-list small">
              {chs.map(({ c, n }) => (
                <li key={c.id} class="row nowrap">
                  <span class="num muted ch-n">{n}</span>
                  <b>{c.name || '—'}</b>
                  <span class="muted">{c.mic}</span>
                  {c.phantom && <span class="badge">48V</span>}
                  {!ro && (
                    <IconButton
                      icon="x"
                      size="sm"
                      label={t('props.unlinkChannel')}
                      onClick={() => linkChannel(c.id, undefined)}
                      testid={`unlink-ch-${n}`}
                    />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p class="small muted">{t('props.noChannels')}</p>
          )}
          {!ro && scene.channels.length > chs.length && (
            <select
              class="mt-2"
              value=""
              aria-label={t('props.linkChannel')}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                if (id) linkChannel(id, o.id);
              }}
              data-testid="link-channel"
            >
              <option value="">{t('props.linkChannel')}</option>
              {scene.channels.map((c, i) =>
                c.objectId === o.id ? null : (
                  <option key={c.id} value={c.id}>
                    {`${i + 1} · ${c.name || '—'}${c.objectId ? ` (${linkedName(c.objectId)})` : ''}`}
                  </option>
                ),
              )}
            </select>
          )}
          <div class="row mt-2">
            <button class="btn sm" disabled={ro} onClick={generateChannelsForSelection} data-testid="gen-channels">
              <Icon name="wand" /> {t('cmd.genChannels')}
            </button>
            <button class="btn sm ghost" onClick={() => store.setUI({ tab: 'channels' })}>
              {t('props.openChannels')} <Icon name="chevronRight" />
            </button>
          </div>
          {outs.length > 0 && (
            <p class="hint mt-2">
              {t('props.outputs')}: {outs.map((x) => x.name).join(', ')}
            </p>
          )}
        </Section>
      )}

      <div class="section row">
        <button class="btn sm" disabled={ro} onClick={() => rotateSelection(90)} data-tip={t('cmd.rotate90')}>
          <Icon name="rotate" /> 90°
        </button>
        <button class="btn sm" disabled={store.ui.readOnly} onClick={duplicateSelection}>
          <Icon name="copy" /> {t('cmd.duplicate')}
        </button>
        <button class="btn sm" disabled={store.ui.readOnly} onClick={toggleLockSelection}>
          <Icon name={o.locked ? 'unlock' : 'lock'} /> {o.locked ? t('cmd.unlock') : t('cmd.lockShort')}
        </button>
        <button class="btn sm danger" disabled={ro} onClick={deleteSelection}>
          <Icon name="trash" /> {t('cmd.delete')}
        </button>
      </div>
    </>
  );
}

/** chi suona lo strumento nella vista 3D: nome (stesso nome = stessa persona), nessuno o automatico */
function PerformerProps({ o, ro }: { o: SceneObject; ro: boolean }) {
  const st = store;
  const scene = st.scene;
  const L = st.ui.lang;
  const none = o.performer === NO_PERFORMER;
  const names = performerNames(scene, st.project);
  const g = none ? undefined : groupOf(performerGroups(scene, st.project), o.id);
  const others = g ? g.members.filter((m) => m.id !== o.id).map((m) => objectName(m, L, st.project)) : [];
  const hint = none
    ? t('perf.hintNone')
    : g?.claimedBy
      ? t('perf.hintPerson', { name: objectName(g.claimedBy, L, st.project) })
      : others.length
        ? t('perf.hintWith', { list: others.join(', ') })
        : t('perf.hintAlone');
  const upd = (v: string | undefined) =>
    updateObj(o.id, t('hist.edit'), (x) => {
      x.performer = v;
    });
  return (
    <Section id="performer" title={t('perf.title')} sub={t('perf.sub')}>
      <Field label={t('perf.name')}>
        <TextInput
          value={none ? '' : (o.performer ?? '')}
          placeholder={t('perf.auto')}
          list="performer-names"
          disabled={ro || none}
          onCommit={(v) => upd(v.trim() || undefined)}
          testid="prop-performer"
        />
      </Field>
      <datalist id="performer-names">
        {names.map((n) => (
          <option value={n} key={n} />
        ))}
      </datalist>
      <label class="check">
        <input
          type="checkbox"
          checked={none}
          disabled={ro}
          onChange={(e) => upd((e.target as HTMLInputElement).checked ? NO_PERFORMER : undefined)}
          data-testid="prop-performer-none"
        />
        {t('perf.none')}
      </label>
      <p class="hint m-0" data-testid="prop-performer-hint">
        {hint}
      </p>
    </Section>
  );
}

/** più strumenti selezionati: assegnali alla stessa persona (un solo musicista in 3D) */
function SamePerformer({ objs, ro }: { objs: SceneObject[]; ro: boolean }) {
  const playable = objs.filter((o) => playKind(resolveItem(o.type, store.project)));
  if (playable.length < 2) return null;
  const ids = playable.map((o) => o.id);
  const same = () => {
    const existing = playable.map((o) => o.performer?.trim()).find((v) => v && v !== NO_PERFORMER);
    const name = existing || t('perf.defaultName', { n: performerNames(store.scene, store.project).length + 1 });
    updateMany(ids, t('perf.same'), (o) => (o.performer = name));
  };
  return (
    <>
      <div class="sublabel">{t('perf.title')}</div>
      <div class="row mb-3 gap-1">
        <button class="btn sm" disabled={ro} onClick={same} data-testid="perf-same">
          {t('perf.same')}
        </button>
        <button
          class="btn sm ghost"
          disabled={ro}
          onClick={() => updateMany(ids, t('perf.reset'), (o) => (o.performer = undefined))}
        >
          {t('perf.reset')}
        </button>
      </div>
    </>
  );
}

function MultiProps({ objs }: { objs: SceneObject[] }) {
  const ro = store.ui.readOnly;
  const ids = objs.map((o) => o.id);
  const grouped = objs.every((o) => o.groupId && o.groupId === objs[0].groupId);
  return (
    <div class="section">
      <h3>{t('props.multi', { n: objs.length })}</h3>
      <div class="sublabel mt-0">{t('props.align')}</div>
      <div class="row mb-3 gap-1">
        {(
          [
            ['left', 'alignLeft'],
            ['centerX', 'alignCenterH'],
            ['right', 'alignRight'],
            ['top', 'alignTop'],
            ['centerY', 'alignCenterV'],
            ['bottom', 'alignBottom'],
          ] as const
        ).map(([m, ic]) => (
          <IconButton
            key={m}
            icon={ic}
            variant="default"
            label={t('align.' + m)}
            disabled={ro}
            onClick={() => alignSelection(m)}
          />
        ))}
        <IconButton
          icon="distH"
          variant="default"
          label={t('cmd.distH')}
          disabled={ro || objs.length < 3}
          onClick={() => distributeSelection('x')}
        />
        <IconButton
          icon="distV"
          variant="default"
          label={t('cmd.distV')}
          disabled={ro || objs.length < 3}
          onClick={() => distributeSelection('y')}
        />
      </div>
      <SamePerformer objs={objs} ro={ro} />
      <Field label={t('props.layer')}>
        <select
          disabled={ro}
          value=""
          onChange={(e) =>
            updateMany(ids, t('hist.edit'), (o) => (o.layer = (e.target as HTMLSelectElement).value as LayerId))
          }
        >
          <option value="">—</option>
          {LAYER_IDS.map((l) => (
            <option value={l} key={l}>
              {t('layer.' + l)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('props.owned')}>
        <select
          disabled={ro}
          value=""
          onChange={(e) =>
            updateMany(ids, t('hist.edit'), (o) => (o.owned = (e.target as HTMLSelectElement).value as 'own'))
          }
        >
          <option value="">—</option>
          <option value="own">{t('owned.own')}</option>
          <option value="rental">{t('owned.rental')}</option>
          <option value="venue">{t('owned.venue')}</option>
        </select>
      </Field>
      <div class="row">
        <button class="btn sm" disabled={ro} onClick={grouped ? ungroupSelection : groupSelection}>
          <Icon name="group" /> {grouped ? t('cmd.ungroup') : t('cmd.group')}
        </button>
        <button class="btn sm" disabled={ro} onClick={duplicateSelection}>
          <Icon name="copy" /> {t('cmd.duplicate')}
        </button>
        <button class="btn sm" disabled={ro} onClick={toggleLockSelection}>
          <Icon name="lock" /> {t('cmd.lockShort')}
        </button>
        <button class="btn sm" disabled={ro} onClick={() => rotateSelection(90)}>
          <Icon name="rotate" /> 90°
        </button>
        <button class="btn sm" disabled={ro} onClick={generateChannelsForSelection}>
          <Icon name="wand" /> {t('cmd.genChannels')}
        </button>
        <button class="btn sm danger" disabled={ro} onClick={deleteSelection}>
          <Icon name="trash" /> {t('cmd.delete')}
        </button>
      </div>
    </div>
  );
}

function StageProps() {
  const st = store;
  const s = st.scene.stage;
  const ro = st.ui.readOnly;
  const upd = (fn: (x: typeof s) => void) => st.commit(t('hist.stage'), (_p, sc) => fn(sc.stage));
  return (
    <>
      {!ro && (
        <div class="section-hint">
          <Icon name="info" size={14} />
          <span>{t('props.stageHint')}</span>
        </div>
      )}
      <Section id="stage" title={t('stage.title')} sub={t('stage.area', { a: fmtNum(s.width * s.depth, 1) })}>
        <Field label={t('stage.shape')}>
          <select
            value={s.shape}
            disabled={ro}
            onChange={(e) => upd((x) => (x.shape = (e.target as HTMLSelectElement).value as StageShape))}
            data-testid="stage-shape"
          >
            {(['rect', 'L', 'modular', 'semicircle', 'thrust'] as const).map((k) => (
              <option key={k} value={k}>
                {t('shape.' + k)}
              </option>
            ))}
          </select>
        </Field>
        <div class="grid3">
          <Mini label={t('stage.width')}>
            <NumberInput
              value={s.width}
              suffix="m"
              min={1}
              step={0.5}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.width = v))}
              ariaLabel={t('stage.width')}
            />
          </Mini>
          <Mini label={t('stage.depth')}>
            <NumberInput
              value={s.depth}
              suffix="m"
              min={1}
              step={0.5}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.depth = v))}
              ariaLabel={t('stage.depth')}
            />
          </Mini>
          <Mini label={t('stage.height')}>
            <NumberInput
              value={s.height}
              suffix="m"
              min={0}
              step={0.1}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.height = v))}
              ariaLabel={t('stage.height')}
            />
          </Mini>
        </div>
        {s.shape === 'L' && (
          <div class="grid3 mt-2">
            <Mini label={t('stage.cutWidth')}>
              <NumberInput
                value={s.cutWidth}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.cutWidth = v))}
              />
            </Mini>
            <Mini label={t('stage.cutDepth')}>
              <NumberInput
                value={s.cutDepth}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.cutDepth = v))}
              />
            </Mini>
            <Mini label={t('stage.cutSide')}>
              <select
                value={s.cutSide}
                disabled={ro}
                onChange={(e) => upd((x) => (x.cutSide = (e.target as HTMLSelectElement).value as 'left'))}
              >
                <option value="left">{t('side.left')}</option>
                <option value="right">{t('side.right')}</option>
              </select>
            </Mini>
          </div>
        )}
        {s.shape === 'thrust' && (
          <div class="grid2 mt-2">
            <Mini label={t('stage.thrustWidth')}>
              <NumberInput
                value={s.thrustWidth}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.thrustWidth = v))}
              />
            </Mini>
            <Mini label={t('stage.thrustLength')}>
              <NumberInput
                value={s.thrustLength}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.thrustLength = v))}
              />
            </Mini>
          </div>
        )}
        {s.shape === 'modular' && (
          <div class="grid2 mt-2">
            <Mini label={t('stage.moduleW')}>
              <NumberInput
                value={s.moduleW}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.moduleW = v))}
              />
            </Mini>
            <Mini label={t('stage.moduleD')}>
              <NumberInput
                value={s.moduleD}
                suffix="m"
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.moduleD = v))}
              />
            </Mini>
            <p class="hint span-all">
              {t('stage.modules', { n: Math.ceil(s.width / s.moduleW) * Math.ceil(s.depth / s.moduleD) })}
            </p>
          </div>
        )}
        <div class="grid2 mt-2">
          <Mini label={t('stage.stairs')}>
            <select
              value={s.stairs}
              disabled={ro}
              onChange={(e) => upd((x) => (x.stairs = (e.target as HTMLSelectElement).value as 'left'))}
            >
              {(['none', 'left', 'right', 'both'] as const).map((k) => (
                <option key={k} value={k}>
                  {t('stairs.' + k)}
                </option>
              ))}
            </select>
          </Mini>
          <Mini label={t('stage.foh')}>
            <NumberInput
              value={s.fohDistance}
              min={0}
              step={1}
              suffix="m"
              disabled={ro}
              onCommit={(v) => upd((x) => (x.fohDistance = v))}
            />
          </Mini>
        </div>
        <div class="row mt-2">
          <label class="check">
            <input
              type="checkbox"
              checked={s.backdrop}
              disabled={ro}
              onChange={(e) => upd((x) => (x.backdrop = (e.target as HTMLInputElement).checked))}
            />{' '}
            {t('stage.backdrop')}
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={s.ramp}
              disabled={ro}
              onChange={(e) => upd((x) => (x.ramp = (e.target as HTMLInputElement).checked))}
            />{' '}
            {t('stage.ramp')}
          </label>
        </div>
      </Section>
      <Section
        id="underlay"
        title={t('und.title')}
        sub={st.scene.underlay ? '' : t('stage.moreSub')}
        collapsible
        defaultOpen={false}
      >
        <UnderlaySection />
      </Section>
      <Section id="stage-more" title={t('stage.more')} sub={t('stage.moreSub')} collapsible defaultOpen={false}>
        <div class="grid3">
          <Mini label={t('stage.wings')}>
            <NumberInput
              value={s.wings}
              suffix="m"
              min={0}
              step={0.5}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.wings = v))}
            />
          </Mini>
          <Mini label={t('stage.proscenium')}>
            <NumberInput
              value={s.proscenium}
              suffix="m"
              min={0}
              step={0.1}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.proscenium = v))}
            />
          </Mini>
          <Mini label={t('stage.pit')}>
            <NumberInput
              value={s.pit}
              suffix="m"
              min={0}
              step={0.5}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.pit = v))}
            />
          </Mini>
        </div>
      </Section>
    </>
  );
}

function LayersPanel() {
  const st = store;
  const ro = st.ui.readOnly;
  const counts = new Map<string, number>();
  for (const o of st.scene.objects) counts.set(o.layer, (counts.get(o.layer) ?? 0) + 1);
  const upd = (id: string, fn: (l: { visible: boolean; locked: boolean }) => void) =>
    st.commit(t('hist.layer'), (_p, sc) => {
      const l = sc.layers.find((x) => x.id === id);
      if (l) fn(l);
    });
  return (
    <Section
      id="layers"
      title={t('layers.title')}
      sub={t('layers.sub', { n: st.scene.layers.filter((l) => !l.visible).length })}
      collapsible
      defaultOpen={false}
    >
      {st.scene.layers.map((l) => (
        <div key={l.id} class={`layer-row${l.visible ? '' : ' off'}`}>
          <span class="swatch" style={{ background: PALETTES[st.ui.theme].layers[l.id] }} />
          <span class="grow">{t('layer.' + l.id)}</span>
          <span class="muted mono xsmall">{counts.get(l.id) ?? 0}</span>
          <IconButton
            icon={l.visible ? 'eye' : 'eyeOff'}
            label={`${l.visible ? t('layers.hide') : t('layers.show')} ${t('layer.' + l.id)}`}
            pressed={!l.visible}
            onClick={() => upd(l.id, (x) => (x.visible = !x.visible))}
          />
          <IconButton
            icon={l.locked ? 'lock' : 'unlock'}
            label={`${l.locked ? t('layers.unlock') : t('layers.lock')} ${t('layer.' + l.id)}`}
            pressed={l.locked}
            disabled={ro}
            onClick={() => upd(l.id, (x) => (x.locked = !x.locked))}
          />
        </div>
      ))}
    </Section>
  );
}
