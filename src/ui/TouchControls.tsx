import { t } from '../i18n';
import { store, useStore } from '../state/store';
import { deleteSelection, duplicateSelection, rotateSelection } from './commands';
import { IconButton } from './controls';
import { Icon } from './icons';

/**
 * Comandi della pianta a portata di pollice (telefono e tablet, visibili solo con il dito o su
 * finestre strette): annulla/ripeti e proprietà in alto, "+" per aggiungere, e con un oggetto
 * selezionato una barra con le azioni più usate.
 */
export function TouchControls() {
  const st = useStore();
  const ui = st.ui;
  if (ui.readOnly || ui.presentation || ui.view2d !== 'plan') return null;
  const n = ui.selection.length;
  const props = () => store.setUI({ rightOpen: !ui.rightOpen, leftOpen: false });
  return (
    <>
      <div class="touch-top" role="group" aria-label={t('a11y.tools')}>
        <IconButton
          icon="undo"
          label={t('cmd.undo')}
          size="md"
          disabled={!st.canUndo}
          onClick={() => store.undo()}
          testid="touch-undo"
        />
        <IconButton
          icon="redo"
          label={t('cmd.redo')}
          size="md"
          disabled={!st.canRedo}
          onClick={() => store.redo()}
          testid="touch-redo"
        />
        <IconButton
          icon="fit"
          label={t('cmd.fit')}
          size="md"
          onClick={() => store.setUI({ fitNonce: ui.fitNonce + 1 })}
          testid="touch-fit"
        />
        <IconButton icon="sliders" label={t('props.title')} size="md" onClick={props} testid="touch-stage" />
      </div>
      {n > 0 ? (
        <div class="touch-sel" role="toolbar" aria-label={t('sel.count', { n })} data-testid="touch-sel">
          <button onClick={() => rotateSelection(45)} data-testid="touch-rotate">
            <Icon name="rotate" size={20} />
            <span>{t('touch.rotate')}</span>
          </button>
          <button onClick={duplicateSelection}>
            <Icon name="copy" size={20} />
            <span>{t('cmd.duplicate')}</span>
          </button>
          <button onClick={props} data-testid="touch-props">
            <Icon name="sliders" size={20} />
            <span>{t('touch.edit')}</span>
          </button>
          <button class="danger" onClick={deleteSelection} data-testid="touch-delete">
            <Icon name="trash" size={20} />
            <span>{t('cmd.delete')}</span>
          </button>
          <button onClick={() => store.select([])} data-testid="touch-done">
            <Icon name="check" size={20} />
            <span>{t('touch.done')}</span>
          </button>
        </div>
      ) : (
        !ui.leftOpen && (
          <button
            class="fab"
            aria-label={t('touch.add')}
            onClick={() => store.setUI({ leftOpen: true, rightOpen: false })}
            data-testid="touch-add"
          >
            <Icon name="plus" size={24} />
            <span>{t('touch.add')}</span>
          </button>
        )
      )}
    </>
  );
}
