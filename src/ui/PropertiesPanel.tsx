import { t, fmtNum } from '../i18n';
import { itemName, resolveItem } from '../library';
import { isObjectEditable, polylineLength, supportHeight } from '../model/ops';
import { LAYER_IDS, type LayerId, type Scene, type SceneObject, type StageShape } from '../model/schema';
import { store, useStore } from '../state/store';
import { fmtM, PALETTES } from '../render/svg';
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
import { Field, Mini, NumberInput, TextInput } from './controls';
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

export function PropertiesPanel() {
  const st = useStore();
  const scene = st.scene;
  const sel = scene.objects.filter((o) => st.ui.selection.includes(o.id));
  return (
    <aside class="right" aria-label={t('props.title')} data-tour="properties">
      <div class="panel-scroll">
        {sel.length === 0 && <StageProps />}
        {sel.length === 1 && <ObjectProps o={sel[0]} />}
        {sel.length > 1 && <MultiProps objs={sel} />}
        <LayersPanel />
      </div>
    </aside>
  );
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
  return (
    <>
      <div class="section">
        <h3>
          {t('props.object')}
          <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">
            · {itemName(item, L)}
          </span>
        </h3>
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
            <Mini label="X (m)">
              <NumberInput
                value={o.x}
                disabled={ro}
                onCommit={(v) => upd(t('hist.move'), (x) => (x.x = v))}
                ariaLabel="X"
              />
            </Mini>
            <Mini label="Y (m)">
              <NumberInput
                value={o.y}
                disabled={ro}
                onCommit={(v) => upd(t('hist.move'), (x) => (x.y = v))}
                ariaLabel="Y"
              />
            </Mini>
            <Mini label={t('props.rot')}>
              <NumberInput
                value={o.rotation}
                step={5}
                disabled={ro}
                onCommit={(v) => upd(t('hist.rotate'), (x) => (x.rotation = ((v % 360) + 360) % 360))}
                ariaLabel={t('props.rot')}
              />
            </Mini>
            <Mini label={t('props.w')}>
              <NumberInput
                value={o.w}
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
        <div class="grid2" style="margin-top:6px">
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
                value={o.color || '#888888'}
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
      </div>

      {o.person && (
        <div class="section">
          <h3>{t('props.person')}</h3>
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
        </div>
      )}

      {!isAnn && (
        <div class="section">
          <h3>{t('props.tech')}</h3>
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
        </div>
      )}

      {!isAnn && (
        <div class="section">
          <h3>
            {t('props.channels')} <span class="badge">{chs.length}</span>
          </h3>
          {chs.length ? (
            <ul style="margin:0;padding:0;list-style:none" class="small">
              {chs.map(({ c, n }) => (
                <li key={c.id} class="row nowrap" style="padding:2px 0">
                  <span class="mono muted" style="width:24px;text-align:right">
                    {n}
                  </span>
                  <b>{c.name || '—'}</b>
                  <span class="muted">{c.mic}</span>
                  {c.phantom && <span class="badge">48V</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p class="small muted">{t('props.noChannels')}</p>
          )}
          <div class="row" style="margin-top:6px">
            <button class="btn sm" disabled={ro} onClick={generateChannelsForSelection} data-testid="gen-channels">
              <Icon name="wand" /> {t('cmd.genChannels')}
            </button>
            <button class="btn sm" onClick={() => store.setUI({ tab: 'channels' })}>
              {t('props.openChannels')}
            </button>
          </div>
          {outs.length > 0 && (
            <p class="small muted" style="margin-top:8px">
              {t('props.outputs')}: {outs.map((x) => x.name).join(', ')}
            </p>
          )}
        </div>
      )}

      <div class="section row">
        <button class="btn sm" disabled={ro} onClick={() => rotateSelection(90)} title={t('cmd.rotate90')}>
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

function MultiProps({ objs }: { objs: SceneObject[] }) {
  const ro = store.ui.readOnly;
  const ids = objs.map((o) => o.id);
  const grouped = objs.every((o) => o.groupId && o.groupId === objs[0].groupId);
  return (
    <div class="section">
      <h3>{t('props.multi', { n: objs.length })}</h3>
      <div class="row" style="margin-bottom:8px">
        <span class="small muted" style="width:100%">
          {t('props.align')}
        </span>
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
          <button
            key={m}
            class="btn sm icon"
            disabled={ro}
            title={t('align.' + m)}
            aria-label={t('align.' + m)}
            onClick={() => alignSelection(m)}
          >
            <Icon name={ic} />
          </button>
        ))}
        <button
          class="btn sm icon"
          disabled={ro || objs.length < 3}
          title={t('cmd.distH')}
          aria-label={t('cmd.distH')}
          onClick={() => distributeSelection('x')}
        >
          <Icon name="distH" />
        </button>
        <button
          class="btn sm icon"
          disabled={ro || objs.length < 3}
          title={t('cmd.distV')}
          aria-label={t('cmd.distV')}
          onClick={() => distributeSelection('y')}
        >
          <Icon name="distV" />
        </button>
      </div>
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
  const g = st.scene.grid;
  const ro = st.ui.readOnly;
  const upd = (fn: (x: typeof s) => void) => st.commit(t('hist.stage'), (_p, sc) => fn(sc.stage));
  const updG = (fn: (x: typeof g) => void) => st.commit(t('hist.grid'), (_p, sc) => fn(sc.grid));
  return (
    <>
      <div class="section">
        <h3>{t('stage.title')}</h3>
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
              min={0}
              step={0.1}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.height = v))}
              ariaLabel={t('stage.height')}
            />
          </Mini>
          <Mini label={t('stage.wings')}>
            <NumberInput value={s.wings} min={0} step={0.5} disabled={ro} onCommit={(v) => upd((x) => (x.wings = v))} />
          </Mini>
          <Mini label={t('stage.proscenium')}>
            <NumberInput
              value={s.proscenium}
              min={0}
              step={0.1}
              disabled={ro}
              onCommit={(v) => upd((x) => (x.proscenium = v))}
            />
          </Mini>
          <Mini label={t('stage.pit')}>
            <NumberInput value={s.pit} min={0} step={0.5} disabled={ro} onCommit={(v) => upd((x) => (x.pit = v))} />
          </Mini>
        </div>
        {s.shape === 'L' && (
          <div class="grid3" style="margin-top:6px">
            <Mini label={t('stage.cutWidth')}>
              <NumberInput
                value={s.cutWidth}
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.cutWidth = v))}
              />
            </Mini>
            <Mini label={t('stage.cutDepth')}>
              <NumberInput
                value={s.cutDepth}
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
          <div class="grid2" style="margin-top:6px">
            <Mini label={t('stage.thrustWidth')}>
              <NumberInput
                value={s.thrustWidth}
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.thrustWidth = v))}
              />
            </Mini>
            <Mini label={t('stage.thrustLength')}>
              <NumberInput
                value={s.thrustLength}
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.thrustLength = v))}
              />
            </Mini>
          </div>
        )}
        {s.shape === 'modular' && (
          <div class="grid2" style="margin-top:6px">
            <Mini label={t('stage.moduleW')}>
              <NumberInput
                value={s.moduleW}
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.moduleW = v))}
              />
            </Mini>
            <Mini label={t('stage.moduleD')}>
              <NumberInput
                value={s.moduleD}
                min={0.5}
                step={0.5}
                disabled={ro}
                onCommit={(v) => upd((x) => (x.moduleD = v))}
              />
            </Mini>
            <p class="small muted" style="grid-column:1/-1;margin:0">
              {t('stage.modules', { n: Math.ceil(s.width / s.moduleW) * Math.ceil(s.depth / s.moduleD) })}
            </p>
          </div>
        )}
        <div class="grid2" style="margin-top:6px">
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
        <div class="row" style="margin-top:8px">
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
        <p class="small muted" style="margin:8px 0 0">
          {t('stage.area', { a: fmtNum(s.width * s.depth, 1) })}
        </p>
      </div>
      <div class="section">
        <h3>{t('grid.title')}</h3>
        <div class="grid2">
          <Mini label={t('grid.size')}>
            <select
              value={String(g.size)}
              disabled={ro}
              onChange={(e) => updG((x) => (x.size = Number((e.target as HTMLSelectElement).value)))}
            >
              {[0.1, 0.25, 0.5, 1].map((v) => (
                <option key={v} value={v}>
                  {fmtNum(v)} m
                </option>
              ))}
            </select>
          </Mini>
        </div>
        <div class="row" style="margin-top:6px">
          <label class="check">
            <input
              type="checkbox"
              checked={g.visible}
              onChange={(e) => updG((x) => (x.visible = (e.target as HTMLInputElement).checked))}
            />{' '}
            {t('grid.visible')}
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={g.snap}
              onChange={(e) => updG((x) => (x.snap = (e.target as HTMLInputElement).checked))}
            />{' '}
            {t('grid.snap')}
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={g.guides}
              onChange={(e) => updG((x) => (x.guides = (e.target as HTMLInputElement).checked))}
            />{' '}
            {t('grid.guides')}
          </label>
        </div>
      </div>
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
    <div class="section" data-tour="layers">
      <h3>
        <Icon name="layers" size={13} /> {t('layers.title')}
      </h3>
      {st.scene.layers.map((l) => (
        <div key={l.id} class="row nowrap" style="padding:2px 0">
          <button
            class="btn sm icon ghost"
            title={l.visible ? t('layers.hide') : t('layers.show')}
            aria-label={`${t('layer.' + l.id)}: ${l.visible ? t('layers.hide') : t('layers.show')}`}
            onClick={() => upd(l.id, (x) => (x.visible = !x.visible))}
          >
            <Icon name={l.visible ? 'eye' : 'eyeOff'} />
          </button>
          <button
            class="btn sm icon ghost"
            disabled={ro}
            title={l.locked ? t('layers.unlock') : t('layers.lock')}
            aria-label={`${t('layer.' + l.id)}: ${l.locked ? t('layers.unlock') : t('layers.lock')}`}
            onClick={() => upd(l.id, (x) => (x.locked = !x.locked))}
          >
            <Icon name={l.locked ? 'lock' : 'unlock'} />
          </button>
          <span class="swatch" style={{ background: PALETTES[st.ui.theme].layers[l.id] }} />
          <span style={{ opacity: l.visible ? 1 : 0.5 }}>{t('layer.' + l.id)}</span>
          <span class="muted mono small" style="margin-left:auto">
            {counts.get(l.id) ?? 0}
          </span>
        </div>
      ))}
    </div>
  );
}
