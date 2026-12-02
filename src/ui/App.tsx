import { lazy, Suspense } from 'preact/compat';
import { currentIssues } from './issues';
import { useEffect, useRef, useState } from 'preact/hooks';
import { countBySeverity } from '../calc/checks';
import { LANGS, setLang, t } from '../i18n';
import { createProject } from '../model/factory';
import { store, useStore, type Tab } from '../state/store';
import { CalcPage } from './CalcPage';
import { Canvas2D } from './Canvas2D';
import { ChannelsPage, ChannelTable } from './ChannelTable';
import { ChecksPage } from './ChecksPage';
import {
  addScene,
  openFile,
  openFileDialog,
  openProject,
  persistNow,
  saveSpstudio,
  switchScene,
  togglePresentation,
} from './commands';
import { Dialogs } from './Dialogs';
import { Dropdown, TextInput } from './controls';
import { ExportPage } from './ExportPage';
import { Icon, Logo } from './icons';
import { installKeyboard } from './keyboard';
import { LibraryPanel } from './LibraryPanel';
import { MonitorPage } from './MonitorPage';
import { PatchPage } from './PatchPage';
import { PlanToolbar } from './PlanToolbar';
import { ProjectPage } from './ProjectPage';
import { PropertiesPanel } from './PropertiesPanel';
import { RiderPage } from './RiderPage';
import { Tour } from './Tour';

const View3D = lazy(() => import('./View3D'));

const TABS: { id: Tab; icon: string }[] = [
  { id: 'plan', icon: 'plan' },
  { id: '3d', icon: 'cube' },
  { id: 'channels', icon: 'list' },
  { id: 'patch', icon: 'link' },
  { id: 'monitor', icon: 'sun' },
  { id: 'project', icon: 'file' },
  { id: 'rider', icon: 'folder' },
  { id: 'calc', icon: 'ruler' },
  { id: 'checks', icon: 'alert' },
  { id: 'export', icon: 'download' },
];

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
  if (!st.ui.bottomOpen) return null;
  return (
    <div class="bottom" style={{ height: st.ui.bottomHeight }} ref={ref} data-tour="channels">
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

function TopBar() {
  const st = useStore();
  const p = st.project;
  const ui = st.ui;
  const issues = countBySeverity(currentIssues());
  return (
    <header class="topbar">
      <div class="brand">
        <Logo />
        <span class="hide-mobile">Stage Plot Studio</span>
      </div>
      <TextInput
        class="title-input hide-mobile"
        value={p.meta.title}
        disabled={ui.readOnly}
        ariaLabel={t('meta.title')}
        onCommit={(v) => store.commit(t('hist.editProject'), (d) => (d.meta.title = v))}
        testid="project-title"
      />
      <select
        aria-label={t('scene.select')}
        title={t('scene.select')}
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
      {ui.readOnly && <span class="readonly-banner">{t('ro.badge')}</span>}
      <nav class="tabs" role="tablist" aria-label={t('a11y.tabs')} data-tour="tabs">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            role="tab"
            class="tab"
            aria-selected={ui.tab === tb.id}
            onClick={() => store.setUI({ tab: tb.id })}
            data-testid={`tab-${tb.id}`}
          >
            <Icon name={tb.icon} size={15} />
            <span class="tab-label">{t(`tab.${tb.id}`)}</span>
            {tb.id === 'checks' && (issues.error > 0 || issues.warning > 0) && (
              <span class={`badge ${issues.error ? 'error' : 'warning'}`}>{issues.error || issues.warning}</span>
            )}
          </button>
        ))}
      </nav>
      <div class="btn-group hide-mobile">
        <button
          class="btn sm icon ghost"
          disabled={!st.canUndo || ui.readOnly}
          title={`${t('cmd.undo')} ${st.undoLabel} (Ctrl+Z)`}
          aria-label={t('cmd.undo')}
          onClick={() => store.undo()}
          data-testid="undo"
        >
          <Icon name="undo" />
        </button>
        <button
          class="btn sm icon ghost"
          disabled={!st.canRedo || ui.readOnly}
          title={`${t('cmd.redo')} ${st.redoLabel} (Ctrl+Shift+Z)`}
          aria-label={t('cmd.redo')}
          onClick={() => store.redo()}
          data-testid="redo"
        >
          <Icon name="redo" />
        </button>
      </div>
      <Dropdown icon="menu" title={t('menu.file')} right testid="file-menu">
        {(close) => (
          <>
            <button onClick={() => (close(), store.setUI({ dialog: 'welcome' }))}>
              <Icon name="plus" size={14} /> {t('cmd.new')}
            </button>
            <button onClick={() => (close(), openFileDialog())} data-testid="menu-open">
              <Icon name="folder" size={14} /> {t('cmd.open')} <kbd>Ctrl+O</kbd>
            </button>
            <button onClick={() => (close(), saveSpstudio())} data-testid="menu-save">
              <Icon name="save" size={14} /> {t('cmd.save')} <kbd>Ctrl+S</kbd>
            </button>
            <button onClick={() => (close(), store.setUI({ dialog: 'projects' }))} data-testid="menu-projects">
              <Icon name="file" size={14} /> {t('cmd.projects')}
            </button>
            <button onClick={() => (close(), store.setUI({ dialog: 'templates' }))}>
              <Icon name="file" size={14} /> {t('cmd.templates')}
            </button>
            <button onClick={() => (close(), store.setUI({ dialog: 'versions' }))}>
              <Icon name="history" size={14} /> {t('cmd.versions')}
            </button>
            <hr />
            <button onClick={() => (close(), store.setUI({ dialog: 'share' }))}>
              <Icon name="share" size={14} /> {t('cmd.share')}
            </button>
            <button onClick={() => (close(), store.setUI({ tab: 'export' }))}>
              <Icon name="download" size={14} /> {t('tab.export')}
            </button>
            <button onClick={() => (close(), togglePresentation())}>
              <Icon name="maximize" size={14} /> {t('cmd.presentation')} <kbd>P</kbd>
            </button>
            <button onClick={() => (close(), store.setUI({ readOnly: !ui.readOnly }))}>
              <Icon name={ui.readOnly ? 'unlock' : 'lock'} size={14} />{' '}
              {ui.readOnly ? t('ro.makeEditable') : t('ro.enable')}
            </button>
            <hr />
            <button onClick={() => (close(), store.setUI({ dialog: 'shortcuts' }))}>
              <Icon name="command" size={14} /> {t('cmd.shortcuts')} <kbd>?</kbd>
            </button>
            <button onClick={() => (close(), store.setUI({ tourStep: 0, tab: 'plan' }))}>
              <Icon name="help" size={14} /> {t('cmd.tour')}
            </button>
            <button
              onClick={() => (
                close(),
                store.setUI({ tab: 'project' }),
                window.open('https://github.com/agusdavri/stage-plot-studio#readme', '_blank', 'noopener')
              )}
            >
              <Icon name="info" size={14} /> {t('cmd.guide')}
            </button>
            <button onClick={() => (close(), store.setUI({ dialog: 'about' }))}>
              <Icon name="info" size={14} /> {t('cmd.about')}
            </button>
          </>
        )}
      </Dropdown>
      <button
        class="btn sm icon ghost"
        title={`${t('cmd.palette')} (Ctrl+K)`}
        aria-label={t('cmd.palette')}
        onClick={() => store.setUI({ dialog: 'palette' })}
        data-tour="palette"
        data-testid="open-palette"
      >
        <Icon name="command" />
      </button>
      <button
        class="btn sm icon ghost"
        title={t('cmd.theme')}
        aria-label={t('cmd.theme')}
        onClick={() => store.setUI({ theme: ui.theme === 'dark' ? 'light' : 'dark' })}
        data-testid="theme-toggle"
      >
        <Icon name={ui.theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <select
        class="sm"
        value={ui.lang}
        aria-label={t('cmd.lang')}
        title={t('cmd.lang')}
        onChange={(e) => store.setUI({ lang: (e.target as HTMLSelectElement).value as 'it' })}
        data-testid="lang-select"
      >
        {LANGS.map((l) => (
          <option key={l.id} value={l.id}>
            {l.id.toUpperCase()}
          </option>
        ))}
      </select>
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
      <span>
        {t('status.saved')} <span class="mono">{saved}</span>
      </span>
      <span>
        {t('status.objects')} <span class="mono">{s.objects.length}</span>
      </span>
      <span>
        {t('status.channels')} <span class="mono">{s.channels.length}</span>
      </span>
      <span class="hide-mobile">
        {t('status.outputs')} <span class="mono">{s.outputs.length}</span>
      </span>
      {ui.selection.length > 0 && (
        <span>
          {t('status.selected')} <span class="mono">{ui.selection.length}</span>
        </span>
      )}
      <span class="spacer" />
      <span class="hide-mobile">
        {t('status.history')} <span class="mono">{st.historySize}</span>
      </span>
      <span class="hide-mobile">
        <kbd>Ctrl+K</kbd> {t('status.paletteHint')}
      </span>
    </footer>
  );
}

function ReadOnlyBar() {
  const st = useStore();
  if (!st.ui.readOnly) return null;
  return (
    <div class="ro-bar" role="status">
      <Icon name="eye" size={14} /> {t('ro.text')}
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
        {page}
        {ui.presentation && (
          <button class="btn sm presentation-exit" onClick={togglePresentation}>
            <Icon name="x" size={14} /> {t('cmd.exitPresentation')}
          </button>
        )}
      </div>
      <StatusBar />
      <div class="toasts" role="status" aria-live="polite">
        {ui.toasts.map((x) => (
          <div class={`toast ${x.kind}`} key={x.id}>
            {x.text}
          </div>
        ))}
      </div>
      <Dialogs />
      {ui.tourStep >= 0 && <Tour />}
    </div>
  );
}
