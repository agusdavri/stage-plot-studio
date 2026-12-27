import { t } from '../i18n';
import type { AlignMode } from '../model/ops';
import { store, useStore, type Tool, type View2D } from '../state/store';
import {
  alignSelection,
  deleteSelection,
  distributeSelection,
  duplicateSelection,
  groupSelection,
  rotateSelection,
  setTool,
  toggleLockSelection,
} from './commands';
import { Dropdown, IconButton } from './controls';
import type { LabelSettings } from '../model/schema';
import { isNarrow } from './device';
import { Icon } from './icons';

/** strumenti sempre visibili */
const TOOLS: { id: Tool; icon: string; key: string }[] = [
  { id: 'select', icon: 'select', key: 'V' },
  { id: 'pan', icon: 'hand', key: 'H' },
];
/** strumenti di annotazione, raccolti in un solo menu */
const ANNOTATE: { id: Tool; icon: string; key: string }[] = [
  { id: 'measure', icon: 'ruler', key: 'M' },
  { id: 'text', icon: 'text', key: 'T' },
  { id: 'arrow', icon: 'arrow', key: 'A' },
  { id: 'dimension', icon: 'dim', key: 'D' },
  { id: 'callout', icon: 'callout', key: 'O' },
  { id: 'cable', icon: 'cable', key: 'C' },
];

const VIEWS: { id: View2D; icon: string }[] = [
  { id: 'plan', icon: 'plan' },
  { id: 'front', icon: 'front' },
  { id: 'side', icon: 'side' },
];

const ALIGN: { id: AlignMode; icon: string }[] = [
  { id: 'left', icon: 'alignLeft' },
  { id: 'centerX', icon: 'alignCenterH' },
  { id: 'right', icon: 'alignRight' },
  { id: 'top', icon: 'alignTop' },
  { id: 'centerY', icon: 'alignCenterV' },
  { id: 'bottom', icon: 'alignBottom' },
];

/** opzioni delle etichette della pianta: valgono per il progetto, quindi anche per PNG, SVG e PDF */
function LabelsMenu() {
  const st = useStore();
  const ls = st.project.settings.labels;
  const ro = st.ui.readOnly;
  const set = (fn: (l: LabelSettings) => void) => store.commit(t('hist.labels'), (p) => fn(p.settings.labels));
  return (
    <Dropdown
      icon="text"
      label={<span class="label-wide">{t('labels.title')}</span>}
      title={t('labels.title')}
      size="sm"
      variant="default"
      popover
      testid="labels-menu"
    >
      {() => (
        <div class="stack">
          <label class="check">
            <input
              type="checkbox"
              checked={ls.show}
              disabled={ro}
              onChange={() => set((l) => (l.show = !l.show))}
              data-testid="labels-show"
            />
            {t('labels.show')}
          </label>
          <label class="mini">
            <span>
              {t('labels.size')} <span class="muted">{Math.round(ls.scale * 100)} %</span>
            </span>
            <input
              type="range"
              min={0.6}
              max={2}
              step={0.1}
              value={ls.scale}
              disabled={ro || !ls.show}
              onChange={(e) => set((l) => (l.scale = +(e.target as HTMLInputElement).value))}
              data-testid="labels-size"
            />
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={ls.box}
              disabled={ro || !ls.show || ls.layout === 'numbers'}
              onChange={() => set((l) => (l.box = !l.box))}
              data-testid="labels-box"
            />
            {t('labels.box')}
          </label>
          <label class="mini">
            <span>{t('labels.font')}</span>
            <select
              value={ls.font}
              disabled={ro || !ls.show}
              onChange={(e) => set((l) => (l.font = (e.target as HTMLSelectElement).value as LabelSettings['font']))}
              data-testid="labels-font"
            >
              {(['sans', 'serif', 'mono'] as const).map((f) => (
                <option key={f} value={f}>
                  {t(`labels.font.${f}`)}
                </option>
              ))}
            </select>
          </label>
          <label class="mini">
            <span>{t('labels.layout')}</span>
            <select
              value={ls.layout}
              disabled={ro || !ls.show}
              onChange={(e) =>
                set((l) => (l.layout = (e.target as HTMLSelectElement).value as LabelSettings['layout']))
              }
              data-testid="labels-layout"
            >
              {(['below', 'side', 'numbers'] as const).map((f) => (
                <option key={f} value={f}>
                  {t(`labels.layout.${f}`)}
                </option>
              ))}
            </select>
          </label>
          <p class="hint">{t('labels.hint')}</p>
        </div>
      )}
    </Dropdown>
  );
}

function AnnotateMenu() {
  const st = useStore();
  const cur = ANNOTATE.find((a) => a.id === st.ui.tool);
  return (
    <div class={`annotate${cur ? ' on' : ''}`}>
      <Dropdown
        icon={cur?.icon ?? 'edit'}
        label={<span class="label-wide">{cur ? t(`tool.${cur.id}`) : t('tool.annotate')}</span>}
        title={t('tool.annotate')}
        size="sm"
        testid="annotate-menu"
      >
        {(close) => (
          <>
            {ANNOTATE.map((a) => (
              <button
                key={a.id}
                aria-current={st.ui.tool === a.id ? 'true' : undefined}
                onClick={() => {
                  setTool(a.id);
                  close();
                }}
                data-testid={`tool-${a.id}`}
              >
                <Icon name={a.icon} /> {t(`tool.${a.id}`)} <kbd>{a.key}</kbd>
              </button>
            ))}
          </>
        )}
      </Dropdown>
    </div>
  );
}

export function PlanToolbar() {
  const st = useStore();
  const ui = st.ui;
  const grid = st.scene.grid;
  const ro = ui.readOnly;
  const nSel = ui.selection.length;
  const plan = ui.view2d === 'plan';
  const setGrid = (fn: (g: typeof grid) => void) => store.commit(t('hist.grid'), (_p, s) => fn(s.grid));
  return (
    <div class="toolbar" role="toolbar" aria-label={t('a11y.toolbar')}>
      <div class="seg" role="group" aria-label={t('a11y.views')}>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            class="btn sm"
            aria-pressed={ui.view2d === v.id}
            data-tip={v.id === 'plan' ? t(`view.${v.id}`) : `${t(`view.${v.id}`)} · ${t('view.readOnlyShort')}`}
            onClick={() => store.setUI({ view2d: v.id, fitNonce: ui.fitNonce + 1 })}
            data-testid={`view-${v.id}`}
          >
            <Icon name={v.icon} />
            <span class="label-wide">{t(`view.${v.id}`)}</span>
          </button>
        ))}
      </div>
      {plan && !ro && (
        <div class="tool-group" role="group" aria-label={t('a11y.tools')}>
          {TOOLS.map((tl) => (
            <IconButton
              key={tl.id}
              icon={tl.icon}
              label={t(`tool.${tl.id}`)}
              kbd={tl.key}
              pressed={ui.tool === tl.id}
              onClick={() => setTool(tl.id)}
              testid={`tool-${tl.id}`}
            />
          ))}
          <AnnotateMenu />
        </div>
      )}
      {plan && (
        <Dropdown
          icon="grid"
          label={<span class="label-wide">{t('grid.title')}</span>}
          title={t('grid.title')}
          size="sm"
          variant="default"
          popover
          testid="grid-menu"
        >
          {() => (
            <div class="stack">
              <label class="check">
                <input
                  type="checkbox"
                  checked={grid.visible}
                  disabled={ro}
                  onChange={() => setGrid((g) => (g.visible = !g.visible))}
                  data-testid="grid-visible"
                />
                {t('grid.show')}
              </label>
              <label class="check">
                <input
                  type="checkbox"
                  checked={grid.snap}
                  disabled={ro}
                  onChange={() => setGrid((g) => (g.snap = !g.snap))}
                />
                {t('grid.snap')}
              </label>
              <label class="check">
                <input
                  type="checkbox"
                  checked={grid.guides}
                  disabled={ro}
                  onChange={() => setGrid((g) => (g.guides = !g.guides))}
                />
                {t('grid.guides')}
              </label>
              <label class="mini">
                <span>{t('grid.size')}</span>
                <select
                  value={grid.size}
                  disabled={ro}
                  onChange={(e) => setGrid((g) => (g.size = +(e.target as HTMLSelectElement).value))}
                >
                  {[0.05, 0.1, 0.25, 0.5, 1].map((s) => (
                    <option key={s} value={s}>
                      {s < 1 ? `${s * 100} cm` : '1 m'}
                    </option>
                  ))}
                </select>
              </label>
              <p class="hint">{t('grid.altHint')}</p>
            </div>
          )}
        </Dropdown>
      )}
      {plan && <LabelsMenu />}
      <button
        class="btn sm"
        aria-pressed={ui.hierarchy}
        data-tip={t('hierarchy.tip')}
        onClick={() => store.setUI({ hierarchy: !ui.hierarchy })}
        data-testid="hierarchy-toggle"
      >
        <Icon name="layers" />
        <span class="label-wide">{t('hierarchy.title')}</span>
      </button>
      {plan && nSel > 0 && !ro && (
        <div class="sel-tools">
          <span class="sep" />
          <span class="muted xsmall nowrap-text hide-mobile">{t('sel.count', { n: nSel })}</span>
          <IconButton icon="rotate" label={t('cmd.rotate')} kbd="R" onClick={() => rotateSelection(15)} />
          <IconButton icon="copy" label={t('cmd.duplicate')} kbd="Ctrl+D" onClick={duplicateSelection} />
          <IconButton icon="lock" label={t('cmd.lock')} kbd="Ctrl+L" onClick={toggleLockSelection} />
          {nSel > 1 && (
            <>
              <Dropdown icon="alignLeft" title={t('align.title')} size="sm">
                {(close) => (
                  <>
                    {ALIGN.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          alignSelection(a.id);
                          close();
                        }}
                      >
                        <Icon name={a.icon} /> {t(`align.${a.id}`)}
                      </button>
                    ))}
                    <hr />
                    <button
                      onClick={() => {
                        distributeSelection('x');
                        close();
                      }}
                    >
                      <Icon name="distH" /> {t('align.distX')}
                    </button>
                    <button
                      onClick={() => {
                        distributeSelection('y');
                        close();
                      }}
                    >
                      <Icon name="distV" /> {t('align.distY')}
                    </button>
                  </>
                )}
              </Dropdown>
              <IconButton icon="group" label={t('cmd.group')} kbd="Ctrl+G" onClick={groupSelection} />
            </>
          )}
          <IconButton icon="trash" label={t('cmd.delete')} kbd="Canc" variant="danger" onClick={deleteSelection} />
        </div>
      )}
      <span class="spacer" />
      {!plan && (
        <span class="view-note hide-mobile">
          <Icon name="info" /> {t('view.elevationHint')}
        </span>
      )}
      <div class="row nowrap gap-1 panel-toggles">
        {!ro && (
          <IconButton
            icon="panelLeft"
            label={ui.leftOpen ? t('cmd.hideLibrary') : t('cmd.showLibrary')}
            pressed={ui.leftOpen}
            onClick={() => store.setUI({ leftOpen: !ui.leftOpen, ...(isNarrow() ? { rightOpen: false } : {}) })}
            testid="toggle-library"
          />
        )}
        {plan && (
          <IconButton
            icon="panelBottom"
            label={ui.bottomOpen ? t('cmd.hideBottom') : t('cmd.showBottom')}
            pressed={ui.bottomOpen}
            onClick={() => store.setUI({ bottomOpen: !ui.bottomOpen })}
            testid="toggle-bottom"
          />
        )}
        <IconButton
          icon="panelRight"
          label={ui.rightOpen ? t('cmd.hideProps') : t('cmd.showProps')}
          pressed={ui.rightOpen}
          onClick={() => store.setUI({ rightOpen: !ui.rightOpen, ...(isNarrow() ? { leftOpen: false } : {}) })}
          testid="toggle-props"
        />
      </div>
    </div>
  );
}
