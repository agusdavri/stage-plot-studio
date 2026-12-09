import { lazy, Suspense } from 'preact/compat';
import { t } from '../i18n';
import { store, useStore } from '../state/store';
import { TEMPLATES } from '../templates/projects';
import { newProject, openExample, openFileDialog, openTemplate } from './commands';
import { Dialog } from './controls';
import { Icon } from './icons';

const MoreDialogs = lazy(() => import('./DialogsMore'));

const close = () => store.setUI({ dialog: null });

export function Dialogs() {
  const st = useStore();
  switch (st.ui.dialog) {
    case 'welcome':
      return <WelcomeDialog />;
    case 'templates':
      return <WelcomeDialog templatesOnly />;
    case null:
    case undefined:
      return null;
    default:
      return (
        <Suspense fallback={null}>
          <MoreDialogs kind={st.ui.dialog} />
        </Suspense>
      );
  }
}

function WelcomeDialog({ templatesOnly = false }: { templatesOnly?: boolean }) {
  const lang = store.ui.lang;
  return (
    <Dialog
      title={templatesOnly ? t('welcome.templates') : t('welcome.title')}
      onClose={close}
      wide
      testid="dialog-welcome"
    >
      {!templatesOnly && <p class="page-desc welcome-intro">{t('welcome.intro')}</p>}
      <div class="welcome-main">
        <button class="tpl big primary" onClick={() => newProject()} data-testid="welcome-new">
          <Icon name="filePlus" size={24} />
          <b>{t('welcome.empty')}</b>
          <span>{t('welcome.emptyDesc')}</span>
        </button>
        <button class="tpl big" onClick={() => openExample()} data-testid="welcome-example">
          <Icon name="play" size={24} />
          <b>{t('welcome.example')}</b>
          <span>{t('welcome.exampleDesc')}</span>
        </button>
        {!templatesOnly && (
          <button
            class="tpl big"
            onClick={() => {
              close();
              openFileDialog();
            }}
          >
            <Icon name="folder" size={24} />
            <b>{t('welcome.open')}</b>
            <span>{t('welcome.openDesc')}</span>
          </button>
        )}
      </div>
      <div class="section-label">{t('welcome.fromTemplate')}</div>
      <div class="welcome-grid">
        {TEMPLATES.map((tp) => (
          <button class="tpl" key={tp.id} onClick={() => openTemplate(tp.id)} data-testid={`tpl-${tp.id}`}>
            <b>{lang === 'en' ? tp.en : tp.it}</b>
            <span>{lang === 'en' ? tp.descEn : tp.descIt}</span>
          </button>
        ))}
      </div>
      {!templatesOnly && <p class="hint welcome-privacy">{t('welcome.privacy')}</p>}
    </Dialog>
  );
}
