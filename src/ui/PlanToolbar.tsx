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
import { Dropdown } from './controls';
import { Icon } from './icons';

const TOOLS: { id: Tool; icon: string; key: string }[] = [
  { id: 'select', icon: 'select', key: 'V' },
  { id: 'pan', icon: 'hand', key: 'H' },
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

export function PlanToolbar() {
  const st = useStore();
  const ui = st.ui;
  const grid = st.scene.grid;
  const ro = ui.readOnly;
  const nSel = ui.selection.length;
  const setGrid = (fn: (g: typeof grid) => void) => store.commit(t('hist.grid'), (_p, s) => fn(s.grid));
  return (
    <div class="toolbar" role="toolbar" aria-label={t('a11y.toolbar')}>
      <div class="btn-group" role="group" aria-label={t('a11y.views')}>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            class="btn sm"
            aria-pressed={ui.view2d === v.id}
            title={t(`view.${v.id}`)}
            onClick={() => store.setUI({ view2d: v.id, fitNonce: ui.fitNonce + 1 })}
            data-testid={`view-${v.id}`}
          >
            <Icon name={v.icon} size={15} />
            <span class="hide-mobile">{t(`view.${v.id}`)}</span>
          </button>
        ))}
      </div>
      <span class="sep" />
      {ui.view2d === 'plan' && !ro && (
        <div class="btn-group" role="group" aria-label={t('a11y.tools')}>
          {TOOLS.map((tl) => (
            <button
              key={tl.id}
              class="btn sm icon"
              aria-pressed={ui.tool === tl.id}
              title={`${t(`tool.${tl.id}`)} (${tl.key})`}
              aria-label={t(`tool.${tl.id}`)}
              onClick={() => setTool(tl.id)}
              data-testid={`tool-${tl.id}`}
            >
              <Icon name={tl.icon} size={15} />
            </button>
          ))}
        </div>
      )}
      {ui.view2d === 'plan' && (
        <>
          <span class="sep" />
          <button
            class="btn sm icon"
            aria-pressed={grid.visible}
            title={t('grid.show')}
            aria-label={t('grid.show')}
            disabled={ro}
            onClick={() => setGrid((g) => (g.visible = !g.visible))}
          >
            <Icon name="grid" size={15} />
          </button>
          <button
            class="btn sm icon"
            aria-pressed={grid.snap}
            title={`${t('grid.snap')} (Alt = off)`}
            aria-label={t('grid.snap')}
            disabled={ro}
            onClick={() => setGrid((g) => (g.snap = !g.snap))}
          >
            <Icon name="magnet" size={15} />
          </button>
          <button
            class="btn sm icon"
            aria-pressed={grid.guides}
            title={t('grid.guides')}
            aria-label={t('grid.guides')}
            disabled={ro}
            onClick={() => setGrid((g) => (g.guides = !g.guides))}
          >
            <Icon name="alignCenterH" size={15} />
          </button>
          <select
            class="sm"
            value={grid.size}
            disabled={ro}
            aria-label={t('grid.size')}
            title={t('grid.size')}
            onChange={(e) => setGrid((g) => (g.size = +(e.target as HTMLSelectElement).value))}
          >
            {[0.05, 0.1, 0.25, 0.5, 1].map((s) => (
              <option key={s} value={s}>
                {s < 1 ? `${s * 100} cm` : '1 m'}
              </option>
            ))}
          </select>
        </>
      )}
      {ui.view2d === 'plan' && nSel > 0 && !ro && (
        <>
          <span class="sep" />
          <button
            class="btn sm icon"
            title={`${t('cmd.rotate')} (R)`}
            aria-label={t('cmd.rotate')}
            onClick={() => rotateSelection(15)}
          >
            <Icon name="rotate" size={15} />
          </button>
          <button
            class="btn sm icon"
            title={`${t('cmd.duplicate')} (Ctrl+D)`}
            aria-label={t('cmd.duplicate')}
            onClick={duplicateSelection}
          >
            <Icon name="copy" size={15} />
          </button>
          <button
            class="btn sm icon"
            title={`${t('cmd.lock')} (Ctrl+L)`}
            aria-label={t('cmd.lock')}
            onClick={toggleLockSelection}
          >
            <Icon name="lock" size={15} />
          </button>
          {nSel > 1 && (
            <>
              <Dropdown icon="alignLeft" title={t('align.title')}>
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
                        <Icon name={a.icon} size={14} /> {t(`align.${a.id}`)}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        distributeSelection('x');
                        close();
                      }}
                    >
                      <Icon name="distH" size={14} /> {t('align.distX')}
                    </button>
                    <button
                      onClick={() => {
                        distributeSelection('y');
                        close();
                      }}
                    >
                      <Icon name="distV" size={14} /> {t('align.distY')}
                    </button>
                  </>
                )}
              </Dropdown>
              <button
                class="btn sm icon"
                title={`${t('cmd.group')} (Ctrl+G)`}
                aria-label={t('cmd.group')}
                onClick={groupSelection}
              >
                <Icon name="group" size={15} />
              </button>
            </>
          )}
          <button
            class="btn sm icon danger"
            title={`${t('cmd.delete')} (Canc)`}
            aria-label={t('cmd.delete')}
            onClick={deleteSelection}
          >
            <Icon name="trash" size={15} />
          </button>
        </>
      )}
      <span class="spacer" />
      {ui.view2d !== 'plan' && <span class="muted small hide-mobile">{t('view.elevationHint')}</span>}
      <button
        class="btn sm icon ghost hide-mobile"
        aria-pressed={ui.leftOpen}
        title={t('cmd.toggleLibrary')}
        aria-label={t('cmd.toggleLibrary')}
        onClick={() => store.setUI({ leftOpen: !ui.leftOpen })}
      >
        <Icon name="panelLeft" size={15} />
      </button>
      <button
        class="btn sm icon ghost hide-mobile"
        aria-pressed={ui.bottomOpen}
        title={t('cmd.toggleBottom')}
        aria-label={t('cmd.toggleBottom')}
        onClick={() => store.setUI({ bottomOpen: !ui.bottomOpen })}
      >
        <Icon name="panelBottom" size={15} />
      </button>
      <button
        class="btn sm icon ghost hide-mobile"
        aria-pressed={ui.rightOpen}
        title={t('cmd.toggleProps')}
        aria-label={t('cmd.toggleProps')}
        onClick={() => store.setUI({ rightOpen: !ui.rightOpen })}
      >
        <Icon name="panelRight" size={15} />
      </button>
    </div>
  );
}
