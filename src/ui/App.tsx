import { lazy, Suspense } from 'preact/compat';
import { canLinkFiles, regrantFile } from '../io/fileLink';
import { currentIssues } from './issues';
import { useEffect, useRef, useState } from 'preact/hooks';
import { countBySeverity } from '../calc/checks';
import { LANGS, onLangLoaded, setLang, t } from '../i18n';
import { createProject } from '../model/factory';
import { store, useStore, type Tab } from '../state/store';
import { Canvas2D } from './Canvas2D';
import { ChannelsPage, ChannelTable } from './ChannelTable';
import {
  addScene,
  openFile,
  openFileDialog,
  openProject,
  persistNow,
  openNewProjectWizard,
  saveSpstudio,
  saveToFile,
  switchScene,
  togglePresentation,
} from './commands';
import { Dropdown, fmtKbd, IconButton, TextInput } from './controls';
import { Icon, Logo } from './icons';
import { installKeyboard } from './keyboard';
import { LibraryPanel } from './LibraryPanel';
import { PlanToolbar } from './PlanToolbar';
import { PropertiesPanel } from './PropertiesPanel';
import { TooltipLayer } from './tooltip';

const LineCheckPage = lazy(() => import('./LineCheckPage').then((m) => ({ default: m.LineCheckPage })));
const View3D = lazy(() => import('./View3D'));
// pagine secondarie caricate a richiesta: il primo avvio scarica solo pianta e canali
const PatchPage = lazy(() => import('./PatchPage').then((m) => ({ default: m.PatchPage })));
const MonitorPage = lazy(() => import('./MonitorPage').then((m) => ({ default: m.MonitorPage })));
const ProjectPage = lazy(() => import('./ProjectPage').then((m) => ({ default: m.ProjectPage })));
const RiderPage = lazy(() => import('./RiderPage').then((m) => ({ default: m.RiderPage })));
const CalcPage = lazy(() => import('./CalcPage').then((m) => ({ default: m.CalcPage })));
const ChecksPage = lazy(() => import('./ChecksPage').then((m) => ({ default: m.ChecksPage })));
// i dialoghi (benvenuto, wizard, progetti, palette…) si scaricano alla prima apertura
const Dialogs = lazy(() => import('./Dialogs').then((m) => ({ default: m.Dialogs })));
const ExportPage = lazy(() => import('./ExportPage').then((m) => ({ default: m.ExportPage })));

/** `bar: false`: su schermo grande si apre dalla pagina Canali, non occupa posto nella barra */
type NavItem = { id: Tab; icon: string; kbd: string; bar?: false };
/** sezioni raggruppate per fase di lavoro: disegno, audio, documento, strumenti */
const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'nav.draw',
    items: [
      { id: 'plan', icon: 'plan', kbd: '1' },
      { id: '3d', icon: 'cube', kbd: '2' },
    ],
  },
  {
    group: 'nav.audio',
    items: [
      { id: 'channels', icon: 'channels', kbd: '3' },
      { id: 'patch', icon: 'patch', kbd: '4' },
      { id: 'monitor', icon: 'monitor', kbd: '5' },
      { id: 'linecheck', icon: 'linecheck', kbd: '', bar: false },
    ],
  },
  {
    group: 'nav.doc',
    items: [
      { id: 'project', icon: 'project', kbd: '6' },
      { id: 'rider', icon: 'rider', kbd: '7' },
      { id: 'checks', icon: 'checks', kbd: '9' },
    ],
  },
  { group: 'nav.tools', items: [{ id: 'calc', icon: 'calc', kbd: '8' }] },
];

/** su telefono restano in vista le sezioni più usate, le altre stanno nel foglio "Altro" */
const PHONE_TABS: Tab[] = ['plan', '3d', 'channels'];

function NavTabs({ mobile }: { mobile?: boolean }) {
  const st = useStore();
  const ui = st.ui;
  const [more, setMore] = useState(false);
  const secondary = NAV.flatMap((g) => g.items).filter((i) => !PHONE_TABS.includes(i.id));
  const go = (tab: Tab) => {
    setMore(false);
    store.setUI({ tab });
  };
  const issues = countBySeverity(currentIssues());
  const alerts = issues.error + issues.warning > 0;
  return (
    <nav
      class={mobile ? 'bottom-nav' : 'tabs'}
      role="tablist"
      aria-label={t('a11y.tabs')}
      data-testid={mobile ? 'bottom-nav' : undefined}
    >
      {NAV.map((g) => (
        <div
          class={`tab-group${g.items.some((i) => PHONE_TABS.includes(i.id)) ? '' : ' nav-sec'}`}
          role="group"
          aria-label={t(g.group)}
          key={g.group}
        >
          {g.items
            .filter((tb) => tb.bar !== false)
            .map((tb) => (
              <button
                key={tb.id}
                role="tab"
                class={`tab${PHONE_TABS.includes(tb.id) ? '' : ' nav-sec'}`}
                aria-selected={ui.tab === tb.id}
                onClick={() => go(tb.id)}
                data-testid={mobile ? `mtab-${tb.id}` : `tab-${tb.id}`}
                data-tip={mobile ? undefined : t(`tab.${tb.id}`)}
                data-kbd={mobile ? undefined : `Alt+${tb.kbd}`}
              >
                <Icon name={tb.icon} size={mobile ? 20 : 16} />
                <span class="tab-label">{t(`tab.${tb.id}`)}</span>
                {tb.id === 'checks' && (issues.error > 0 || issues.warning > 0) && (
                  <span
                    class={`badge ${issues.error ? 'error' : 'warning'}`}
                    aria-label={t('checks.badge', { n: issues.error || issues.warning })}
                  >
                    {issues.error || issues.warning}
                  </span>
                )}
              </button>
            ))}
        </div>
      ))}
      {mobile && (
        <div class="tab-group">
          <button
            role="tab"
            class="tab"
            aria-selected={ui.tab === 'export'}
            onClick={() => go('export')}
            data-testid="mtab-export"
          >
            <Icon name="download" size={20} />
            <span class="tab-label">{t('tab.export')}</span>
          </button>
          <button
            type="button"
            class="tab nav-more"
            aria-haspopup="dialog"
            aria-expanded={more}
            aria-selected={secondary.some((i) => i.id === ui.tab)}
            role="tab"
            onClick={() => setMore(!more)}
            data-testid="mtab-more"
          >
            <Icon name="more" size={20} />
            <span class="tab-label">{t('nav.more')}</span>
            {alerts && <span class="nav-dot" aria-hidden="true" />}
          </button>
        </div>
      )}
      {mobile && more && (
        <div class="nav-scrim" onClick={(e) => e.target === e.currentTarget && setMore(false)}>
          <div class="nav-sheet" role="dialog" aria-label={t('nav.more')} data-testid="nav-sheet">
            {secondary.map((i) => (
              <button
                key={i.id}
                class="nav-tile"
                aria-current={ui.tab === i.id ? 'page' : undefined}
                onClick={() => go(i.id)}
                data-testid={`sheet-${i.id}`}
              >
                <Icon name={i.icon} size={22} />
                <span>{t(`tab.${i.id}`)}</span>
                {i.id === 'checks' && alerts && (
                  <span class={`badge ${issues.error ? 'error' : 'warning'}`}>{issues.error || issues.warning}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}

function BottomPanel() {
  const st = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const startDrag = (e: PointerEvent) => {
    e.preventDefault();
    const y0 = e.clientY;
    const h0 = st.ui.bottomHeight;
    const move = (ev: PointerEvent) =>
      store.setUI({ bottomHeight: Math.max(110, Math.min(window.innerHeight * 0.7, h0 - (ev.clientY - y0))) });
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  // a palco vuoto la lista ingressi non serve: la pianta ha già il suo invito a iniziare
  if (!st.ui.bottomOpen || (!st.scene.objects.length && !st.scene.channels.length)) return null;
  return (
    <div class="bottom" style={{ height: st.ui.bottomHeight }} ref={ref}>
      <div
        class="resizer"
        onPointerDown={startDrag}
        role="separator"
        aria-orientation="horizontal"
        aria-label={t('a11y.resize')}
      />
      <ChannelTable compact />
    </div>
  );
}

function PlanWorkspace() {
  const st = useStore();
  const ui = st.ui;
  return (
    <div
      class={`main${ui.leftOpen && !ui.readOnly ? ' show-left' : ' no-left'}${ui.rightOpen ? ' show-right' : ' no-right'}`}
    >
      <LibraryPanel />
      <section class="center">
        <PlanToolbar />
        <Canvas2D />
        {ui.view2d === 'plan' && <BottomPanel />}
      </section>
      <PropertiesPanel />
    </div>
  );
}

function MoreMenu() {
  const st = useStore();
  const ui = st.ui;
  return (
    <Dropdown icon="menu" title={t('menu.more')} right testid="file-menu">
      {(close) => (
        <>
          <div class="menu-label">{t('menu.project')}</div>
          <button onClick={() => (close(), openNewProjectWizard())} data-testid="menu-new">
            <Icon name="filePlus" /> {t('cmd.new')}
          </button>
          <button onClick={() => (close(), openFileDialog())} data-testid="menu-open">
            <Icon name="folder" /> {t('cmd.open')} <kbd>{fmtKbd('Ctrl+O')}</kbd>
          </button>
          <button onClick={() => (close(), saveSpstudio())} data-testid="menu-save">
            <Icon name="save" /> {t('cmd.save')} <kbd>{fmtKbd('Ctrl+S')}</kbd>
          </button>
          {canLinkFiles() && !ui.fileName && (
            <button onClick={() => (close(), saveToFile())} data-testid="menu-save-file">
              <Icon name="file" /> {t('cmd.saveToFile')}
            </button>
          )}
          <button onClick={() => (close(), store.setUI({ dialog: 'projects' }))} data-testid="menu-projects">
            <Icon name="file" /> {t('cmd.projects')}
          </button>
          <button onClick={() => (close(), store.setUI({ dialog: 'templates' }))}>
            <Icon name="fileText" /> {t('cmd.templates')}
          </button>
          <button onClick={() => (close(), store.setUI({ dialog: 'versions' }))}>
            <Icon name="history" /> {t('cmd.versions')}
          </button>
          <hr />
          <div class="menu-label">{t('menu.share')}</div>
          <button onClick={() => (close(), store.setUI({ dialog: 'share' }))}>
            <Icon name="share" /> {t('cmd.share')}
          </button>
          <button onClick={() => (close(), togglePresentation())}>
            <Icon name="presentation" /> {t('cmd.presentation')} <kbd>P</kbd>
          </button>
          <button onClick={() => (close(), store.setUI({ readOnly: !ui.readOnly }))}>
            <Icon name={ui.readOnly ? 'unlock' : 'lock'} /> {ui.readOnly ? t('ro.makeEditable') : t('ro.enable')}
          </button>
          <hr />
          <div class="menu-label">{t('menu.view')}</div>
          <button
            onClick={() => (close(), store.setUI({ theme: ui.theme === 'dark' ? 'light' : 'dark' }))}
            data-testid="theme-toggle"
          >
            <Icon name={ui.theme === 'dark' ? 'sun' : 'moon'} />{' '}
            {ui.theme === 'dark' ? t('cmd.themeLight') : t('cmd.themeDark')}
          </button>
          <label class="menu-row">
            <Icon name="globe" />
            <span>{t('cmd.lang')}</span>
            <select
              class="sm"
              value={ui.lang}
              onChange={(e) => store.setUI({ lang: (e.target as HTMLSelectElement).value as 'it' })}
              data-testid="lang-select"
            >
              {LANGS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <hr />
          <div class="menu-label">{t('menu.help')}</div>
          <button onClick={() => (close(), store.setUI({ dialog: 'shortcuts' }))}>
            <Icon name="keyboard" /> {t('cmd.shortcuts')} <kbd>?</kbd>
          </button>
          <button
            onClick={() => (
              close(),
              window.open('https://github.com/agusdavri/stage-plot-studio#readme', '_blank', 'noopener')
            )}
          >
            <Icon name="external" /> {t('cmd.guide')}
          </button>
          <button onClick={() => (close(), store.setUI({ dialog: 'about' }))}>
            <Icon name="info" /> {t('cmd.about')}
          </button>
        </>
      )}
    </Dropdown>
  );
}

function TopBar() {
  const st = useStore();
  const p = st.project;
  const ui = st.ui;
  return (
    <header class="topbar">
      <div class="brand">
        <Logo />
        <span class="brand-name">Stage Plot Studio</span>
      </div>
      <div class="topbar-doc">
        <TextInput
          class="title-input"
          value={p.meta.title}
          disabled={ui.readOnly}
          ariaLabel={t('meta.title')}
          placeholder={t('meta.titlePh')}
          onCommit={(v) => store.commit(t('hist.editProject'), (d) => (d.meta.title = v))}
          testid="project-title"
        />
        <span class="crumb-sep hide-mobile" aria-hidden="true">
          /
        </span>
        <select
          class="scene-select"
          aria-label={t('scene.select')}
          data-tip={t('scene.select')}
          value={p.activeSceneId}
          data-testid="scene-select"
          onChange={(e) => {
            const v = (e.target as HTMLSelectElement).value;
            if (v === '__new') addScene();
            else switchScene(v);
          }}
        >
          {p.scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          {!ui.readOnly && <option value="__new">+ {t('meta.addScene')}</option>}
        </select>
      </div>
      {ui.readOnly && <span class="readonly-banner">{t('ro.badge')}</span>}
      <NavTabs />
      <div class="topbar-actions">
        <IconButton
          icon="undo"
          label={st.canUndo ? `${t('cmd.undo')}: ${st.undoLabel}` : t('cmd.undo')}
          kbd="Ctrl+Z"
          disabled={!st.canUndo || ui.readOnly}
          onClick={() => store.undo()}
          testid="undo"
          class="hide-mobile"
        />
        <IconButton
          icon="redo"
          label={st.canRedo ? `${t('cmd.redo')}: ${st.redoLabel}` : t('cmd.redo')}
          kbd="Ctrl+Shift+Z"
          disabled={!st.canRedo || ui.readOnly}
          onClick={() => store.redo()}
          testid="redo"
          class="hide-mobile"
        />
        <IconButton
          icon="search"
          label={t('cmd.palette')}
          kbd="Ctrl+K"
          onClick={() => store.setUI({ dialog: 'palette' })}
          testid="open-palette"
        />
        <button
          class={`btn sm ${ui.tab === 'export' ? 'active' : 'primary'} hide-mobile`}
          aria-current={ui.tab === 'export' ? 'page' : undefined}
          onClick={() => store.setUI({ tab: 'export' })}
          data-tip={t('export.ctaTip')}
          data-kbd="Alt+0"
          data-testid="tab-export"
        >
          <Icon name="download" />
          {t('tab.export')}
        </button>
        <MoreMenu />
      </div>
    </header>
  );
}

function StatusBar() {
  const st = useStore();
  const s = st.scene;
  const ui = st.ui;
  const saved = ui.lastSaved
    ? new Date(ui.lastSaved).toLocaleTimeString(ui.lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '—';
  return (
    <footer class="statusbar" aria-live="polite">
      {!ui.readOnly && (
        <span
          class="save-where"
          data-testid="save-location"
          data-tip={ui.fileName ? t('status.fileTip') : t('status.browserTip')}
        >
          <Icon name={ui.fileName ? 'file' : 'globe'} size={12} />
          <span class="save-name">{ui.fileName || t('status.browser')}</span>
        </span>
      )}
      {ui.filePermission ? (
        <button class="btn sm" onClick={() => regrantFile()} data-testid="file-regrant">
          <Icon name="alert" /> {t('file.allow')}
        </button>
      ) : (
        <span data-testid="save-status">
          <span class={`saved-dot${ui.saving ? ' busy' : ''}`} aria-hidden="true" />
          {ui.saving ? (
            t('status.saving')
          ) : (
            <>
              {t('status.saved')} <span class="num">{saved}</span>
            </>
          )}
        </span>
      )}
      <span>
        {t('status.objects')} <span class="num">{s.objects.length}</span>
      </span>
      <span>
        {t('status.channels')} <span class="num">{s.channels.length}</span>
      </span>
      <span class="hide-mobile">
        {t('status.outputs')} <span class="num">{s.outputs.length}</span>
      </span>
      {ui.selection.length > 0 && (
        <span>
          {t('status.selected')} <span class="num">{ui.selection.length}</span>
        </span>
      )}
      <span class="spacer" />
      <span class="hide-mobile hide-touch">
        <kbd>{fmtKbd('Ctrl+K')}</kbd> {t('status.paletteHint')}
      </span>
    </footer>
  );
}

function ReadOnlyBar() {
  const st = useStore();
  if (!st.ui.readOnly) return null;
  return (
    <div class="ro-bar" role="status">
      <Icon name="eye" /> {t('ro.text')}
      <button
        class="btn sm primary"
        onClick={() => {
          const copy = structuredClone(st.project);
          copy.id = createProject().id;
          openProject(copy, false);
          history.replaceState(null, '', location.pathname + location.search);
          store.toast(t('ro.copied'), 'ok');
        }}
        data-testid="ro-copy"
      >
        {t('ro.makeCopy')}
      </button>
    </div>
  );
}

export function App() {
  const st = useStore();
  const ui = st.ui;
  const [drop, setDrop] = useState(false);

  useEffect(() => installKeyboard(), []);
  const [, setDictTick] = useState(0);
  useEffect(() => onLangLoaded(() => setDictTick((n) => n + 1)), []);
  useEffect(() => {
    document.documentElement.dataset.theme = ui.theme;
    document.documentElement.lang = ui.lang;
    document.documentElement.classList.toggle('presentation', ui.presentation);
  }, [ui.theme, ui.lang, ui.presentation]);
  setLang(ui.lang);
  useEffect(() => {
    document.title = `${st.project.meta.title || 'Stage Plot Studio'} · Stage Plot Studio`;
  }, [st.project.meta.title]);
  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && store.ui.presentation)
        store.setUI({ presentation: false, fitNonce: store.ui.fitNonce + 1 });
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // trascina-e-rilascia di file di progetto/viewer
  useEffect(() => {
    let depth = 0;
    const isFile = (e: DragEvent) => [...(e.dataTransfer?.types ?? [])].includes('Files');
    const enter = (e: DragEvent) => {
      if (!isFile(e)) return;
      depth++;
      setDrop(true);
    };
    const leave = (e: DragEvent) => {
      if (!isFile(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setDrop(false);
    };
    const over = (e: DragEvent) => {
      if (isFile(e)) e.preventDefault();
    };
    const dropH = (e: DragEvent) => {
      if (!isFile(e)) return;
      e.preventDefault();
      depth = 0;
      setDrop(false);
      const f = e.dataTransfer?.files?.[0];
      if (f) openFile(f);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', dropH);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', dropH);
    };
  }, []);

  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      persistNow();
      if (st.ui.readOnly) return;
      void e;
    };
    window.addEventListener('beforeunload', before);
    return () => window.removeEventListener('beforeunload', before);
  }, []);

  let page;
  switch (ui.tab) {
    case 'plan':
      page = <PlanWorkspace />;
      break;
    case '3d':
      page = (
        <Suspense fallback={<div class="empty-state">{t('v3d.loading')}</div>}>
          <View3D />
        </Suspense>
      );
      break;
    case 'channels':
      page = <ChannelsPage />;
      break;
    case 'patch':
      page = <PatchPage />;
      break;
    case 'monitor':
      page = <MonitorPage />;
      break;
    case 'linecheck':
      page = <LineCheckPage />;
      break;
    case 'project':
      page = <ProjectPage />;
      break;
    case 'rider':
      page = <RiderPage />;
      break;
    case 'calc':
      page = <CalcPage />;
      break;
    case 'checks':
      page = <ChecksPage />;
      break;
    default:
      page = <ExportPage />;
  }

  return (
    <div class={`app${drop ? ' dropzone-active' : ''}`} data-drop={t('drop.hint')} data-testid="app">
      <TopBar />
      <div class="workspace">
        <ReadOnlyBar />
        <Suspense fallback={<div class="empty-state" />}>{page}</Suspense>
        {ui.presentation && (
          <button class="btn sm presentation-exit" onClick={togglePresentation}>
            <Icon name="x" /> {t('cmd.exitPresentation')}
          </button>
        )}
      </div>
      <StatusBar />
      <NavTabs mobile />
      <div class="toasts" role="status" aria-live="polite">
        {ui.toasts.map((x) => (
          <div class={`toast ${x.kind}`} key={x.id}>
            {x.text}
          </div>
        ))}
      </div>
      {ui.dialog && (
        <Suspense fallback={null}>
          <Dialogs />
        </Suspense>
      )}
      <TooltipLayer />
    </div>
  );
}
