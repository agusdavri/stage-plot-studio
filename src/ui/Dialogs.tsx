import { lazy, Suspense } from 'preact/compat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { downloadBlob, pickFile, readFileBytes } from '../io/download';
import { GLYPH_NAMES } from '../library/glyphs';
import { customToItem, searchLibrary } from '../library';
import { uid } from '../model/factory';
import { CustomItemSchema, LAYER_IDS, type CustomItem, type LayerId } from '../model/schema';
import {
  deleteProject,
  listFileLinks,
  listProjects,
  listVersions,
  loadProject,
  type ProjectSummary,
  type VersionEntry,
} from '../state/persist';
import { store, useStore } from '../state/store';
import { TEMPLATES } from '../templates/projects';
import {
  addLibraryItem,
  openExample,
  openFileDialog,
  openNewProjectWizard,
  openProject,
  openTemplate,
  persistNow,
  shareUrl,
} from './commands';
import { COMMANDS, SHORTCUT_GROUPS } from './keyboard';
import { Dialog, fmtKbd } from './controls';
import { Icon } from './icons';
import { ItemIcon } from './LibraryPanel';

const close = () => store.setUI({ dialog: null });
const NewProjectWizard = lazy(() => import('./NewProjectWizard').then((m) => ({ default: m.NewProjectWizard })));

export function Dialogs() {
  const st = useStore();
  switch (st.ui.dialog) {
    case 'welcome':
      return <WelcomeDialog />;
    case 'new-project':
      return (
        <Suspense fallback={null}>
          <NewProjectWizard />
        </Suspense>
      );
    case 'templates':
      return <WelcomeDialog templatesOnly />;
    case 'projects':
      return <ProjectsDialog />;
    case 'versions':
      return <VersionsDialog />;
    case 'shortcuts':
      return <ShortcutsDialog />;
    case 'palette':
      return <CommandPalette />;
    case 'custom-item':
      return <CustomItemDialog />;
    case 'share':
      return <ShareDialog />;
    case 'about':
      return <AboutDialog />;
    default:
      return null;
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
        <button class="tpl big primary" onClick={openNewProjectWizard} data-testid="welcome-new">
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

function ProjectsDialog() {
  const [list, setList] = useState<ProjectSummary[] | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const refresh = () => {
    listProjects().then(setList);
    listFileLinks().then(setFiles);
  };
  useEffect(() => {
    refresh();
  }, []);
  return (
    <Dialog title={t('projects.title')} onClose={close} wide testid="dialog-projects">
      <div class="row mb-3">
        <button class="btn primary" onClick={openNewProjectWizard} data-testid="projects-new">
          <Icon name="plus" /> {t('projects.new')}
        </button>
        <button class="btn" onClick={() => store.setUI({ dialog: 'templates' })}>
          <Icon name="fileText" /> {t('welcome.templates')}
        </button>
        <button
          class="btn"
          onClick={() => {
            close();
            openFileDialog();
          }}
        >
          <Icon name="folder" /> {t('cmd.open')}
        </button>
      </div>
      {list === null && <p class="muted">…</p>}
      {list?.length === 0 && <p class="muted">{t('projects.empty')}</p>}
      {list && list.length > 0 && (
        <div class="table-wrap">
          <table class="data">
            <thead>
              <tr>
                <th>{t('meta.title')}</th>
                <th>{t('projects.updated')}</th>
                <th>{t('projects.contents')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.title || t('project.untitled')}</b>
                    {p.id === store.project.id && <span class="badge accent ml-1">{t('projects.current')}</span>}
                    <div class="small muted">
                      <Icon name={files[p.id] ? 'file' : 'globe'} size={12} /> {files[p.id] || t('status.browser')}
                    </div>
                  </td>
                  <td class="small">{new Date(p.updatedAt).toLocaleString(store.ui.lang)}</td>
                  <td class="small muted">{t('projects.stats', { s: p.scenes, o: p.objects, c: p.channels })}</td>
                  <td class="nowrap-text right-text">
                    <button
                      class="btn sm"
                      onClick={async () => {
                        const pr = await loadProject(p.id);
                        if (pr) openProject(pr);
                      }}
                    >
                      {t('meta.open')}
                    </button>
                    <button
                      class="btn sm icon ghost danger"
                      disabled={p.id === store.project.id}
                      data-tip={t('cmd.delete')}
                      aria-label={t('cmd.delete')}
                      onClick={async () => {
                        if (!confirm(t('projects.confirmDelete', { name: p.title }))) return;
                        await deleteProject(p.id);
                        refresh();
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p class="muted small">{t('projects.localNote')}</p>
    </Dialog>
  );
}

function VersionsDialog() {
  const [list, setList] = useState<VersionEntry[] | null>(null);
  const refresh = () => listVersions(store.project.id).then(setList);
  useEffect(() => {
    refresh();
  }, []);
  return (
    <Dialog title={t('versions.title')} onClose={close} testid="dialog-versions">
      <p class="page-desc mb-3">{t('versions.intro')}</p>
      <button
        class="btn"
        disabled={store.ui.readOnly}
        onClick={async () => {
          await persistNow(t('version.manual'));
          refresh();
        }}
      >
        <Icon name="save" /> {t('versions.snapshot')}
      </button>
      {list?.length === 0 && <p class="muted">{t('versions.empty')}</p>}
      <div class="mt-2">
        {list?.map((v) => (
          <div class="fmt-row" key={v.key}>
            <Icon name="history" />
            <span class="grow small">
              <b>{v.label}</b> · {new Date(v.savedAt).toLocaleString(store.ui.lang)}
            </span>
            <button
              class="btn sm"
              disabled={store.ui.readOnly}
              onClick={async () => {
                await persistNow(t('version.beforeRestore'));
                store.commit(t('hist.restore'), (p) => Object.assign(p, structuredClone(v.data)));
                close();
                store.toast(t('toast.restored'), 'ok');
              }}
            >
              {t('versions.restore')}
            </button>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

function ShortcutsDialog() {
  const fmt = fmtKbd;
  return (
    <Dialog title={t('shortcuts.title')} onClose={close} wide testid="dialog-shortcuts">
      <div class="grid2 start">
        {SHORTCUT_GROUPS.map((g) => (
          <div key={g.title}>
            <h4>{t(g.title)}</h4>
            <table class="data">
              <tbody>
                {g.items.map(([k, label]) => (
                  <tr key={k}>
                    <td class="nowrap-text">
                      <kbd>{fmt(k)}</kbd>
                    </td>
                    <td>{t(label)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

function CommandPalette() {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const lang = store.ui.lang;
  const items = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const words = norm(q).split(/\s+/).filter(Boolean);
    const cmds = COMMANDS.filter((c) => !c.when || c.when()).map((c) => ({
      id: c.id,
      label: t(c.label),
      hint: c.keys ?? '',
      run: c.run,
      kind: 'cmd' as const,
    }));
    const res = cmds.filter((c) => words.every((w) => norm(c.label).includes(w)));
    return res;
  }, [q, lang]);
  const libHits = useMemo(() => {
    if (!q.trim() || store.ui.readOnly) return [];
    return searchLib(q).slice(0, 8);
  }, [q]);
  const all = [
    ...items.map((i) => ({ ...i })),
    ...libHits.map((it) => ({
      id: 'lib:' + it.id,
      label: `${t('palette.add')}: ${lang === 'en' ? it.en : it.it}`,
      hint: '',
      run: () => addLibraryItem(it),
      kind: 'lib' as const,
      item: it,
    })),
  ];
  useEffect(() => setIdx(0), [q]);
  // fuoco subito, prima del disegno: l'attributo autofocus scatta un fotogramma dopo e i primi
  // tasti battuti dopo Ctrl+K finivano alla pagina (e alle sue scorciatoie)
  useLayoutEffect(() => input.current?.focus(), []);
  const exec = (i: number) => {
    const c = all[i];
    if (!c) return;
    close();
    setTimeout(() => c.run(), 0);
  };
  return (
    <div class="overlay" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div class="dialog palette" role="dialog" aria-modal="true" aria-label={t('palette.title')} data-testid="palette">
        <input
          ref={input}
          autoFocus
          class="palette-input"
          placeholder={t('palette.placeholder')}
          value={q}
          aria-label={t('palette.placeholder')}
          onInput={(e) => setQ((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIdx(Math.min(all.length - 1, idx + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIdx(Math.max(0, idx - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              exec(idx);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              close();
            }
          }}
        />
        <div class="palette-list" role="listbox">
          {all.map((c, i) => (
            <div
              key={c.id}
              role="option"
              aria-selected={i === idx}
              class={`palette-item${i === idx ? ' active' : ''}`}
              onMouseMove={() => i !== idx && setIdx(i)}
              onClick={() => exec(i)}
            >
              {'item' in c && c.item ? (
                <ItemIcon item={c.item} size={20} />
              ) : (
                <Icon name={c.kind === 'cmd' && c.id.startsWith('tab-') ? 'chevronRight' : 'command'} />
              )}
              <span class="grow">{c.label}</span>
              {c.hint && <kbd>{c.hint}</kbd>}
            </div>
          ))}
          {!all.length && <div class="muted small p-3">{t('palette.none')}</div>}
        </div>
      </div>
    </div>
  );
}

function searchLib(q: string) {
  return searchLibrary(q, store.project.customItems.map(customToItem));
}

function CustomItemDialog() {
  const st = useStore();
  const [d, setD] = useState<CustomItem>({
    id: '',
    name: '',
    category: 'custom',
    w: 1,
    d: 1,
    h: 1,
    glyph: 'box',
    color: '#6b7280',
    layer: 'backline',
    powerW: 0,
    weightKg: 0,
    notes: '',
  });
  const set = (p: Partial<CustomItem>) => setD({ ...d, ...p });
  const preview = customToItem({ ...d, id: 'preview' });
  const save = (addToPlan: boolean) => {
    if (!d.name.trim()) {
      store.toast(t('custom.nameRequired'), 'error');
      return;
    }
    const item: CustomItem = { ...d, id: uid('c') };
    store.commit(t('hist.customItem'), (p) => p.customItems.push(item));
    if (addToPlan) addLibraryItem(customToItem(item));
    close();
  };
  const num = (k: 'w' | 'd' | 'h' | 'powerW' | 'weightKg', label: string, step = 0.1) => {
    const unit = k === 'powerW' ? 'W' : k === 'weightKg' ? 'kg' : 'm';
    return (
      <label class="field">
        <span>{label}</span>
        <span class="unit-input" style={`--unit-w:${unit.length}ch`}>
          <input
            type="number"
            value={d[k]}
            step={step}
            min={k === 'h' || k === 'powerW' || k === 'weightKg' ? 0 : 0.05}
            onInput={(e) => set({ [k]: Math.max(0, parseFloat((e.target as HTMLInputElement).value) || 0) })}
          />
          <span class="unit" aria-hidden="true">
            {unit}
          </span>
        </span>
      </label>
    );
  };
  const exportLib = () =>
    downloadBlob(
      'libreria-personalizzata.json',
      JSON.stringify({ format: 'spstudio-library', items: st.project.customItems }, null, 2),
      'application/json',
    );
  const importLib = async () => {
    const f = await pickFile('.json,application/json');
    if (!f) return;
    try {
      const raw = JSON.parse(new TextDecoder().decode(await readFileBytes(f)));
      const arr = Array.isArray(raw) ? raw : raw.items;
      const items = (arr as unknown[]).map((x) => CustomItemSchema.parse(x));
      store.commit(t('hist.customItem'), (p) => {
        const ids = new Set(p.customItems.map((c) => c.id));
        for (const it of items) p.customItems.push(ids.has(it.id) ? { ...it, id: uid('c') } : it);
      });
      store.toast(t('custom.imported', { n: items.length }), 'ok');
    } catch (e) {
      store.toast(t('err.import') + ': ' + (e as Error).message, 'error');
    }
  };
  return (
    <Dialog
      title={t('custom.title')}
      onClose={close}
      testid="dialog-custom"
      footer={
        <>
          <button class="btn ghost" onClick={importLib}>
            <Icon name="upload" /> {t('custom.importLib')}
          </button>
          <button class="btn ghost" onClick={exportLib} disabled={!st.project.customItems.length}>
            <Icon name="download" /> {t('custom.exportLib')}
          </button>
          <span class="spacer" />
          <button class="btn" onClick={() => save(false)}>
            {t('custom.save')}
          </button>
          <button class="btn primary" onClick={() => save(true)} data-testid="custom-save-add">
            {t('custom.saveAdd')}
          </button>
        </>
      }
    >
      <div class="row start gap-4">
        <div class="custom-preview">
          <ItemIcon item={preview} size={80} />
        </div>
        <div class="grow stack">
          <label class="field">
            <span>{t('col.name')}</span>
            <input
              type="text"
              value={d.name}
              onInput={(e) => set({ name: (e.target as HTMLInputElement).value })}
              data-testid="custom-name"
            />
          </label>
          <div class="grid3">
            {num('w', t('props.w'))}
            {num('d', t('props.d'))}
            {num('h', t('props.h'))}
          </div>
        </div>
      </div>
      <div class="grid3">
        <label class="field">
          <span>{t('custom.symbol')}</span>
          <select value={d.glyph} onChange={(e) => set({ glyph: (e.target as HTMLSelectElement).value })}>
            {GLYPH_NAMES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label class="field">
          <span>{t('props.layer')}</span>
          <select value={d.layer} onChange={(e) => set({ layer: (e.target as HTMLSelectElement).value as LayerId })}>
            {LAYER_IDS.map((l) => (
              <option key={l} value={l}>
                {t(`layer.${l}`)}
              </option>
            ))}
          </select>
        </label>
        <label class="field">
          <span>{t('props.color')}</span>
          <input type="color" value={d.color} onInput={(e) => set({ color: (e.target as HTMLInputElement).value })} />
        </label>
        {num('powerW', t('props.power'), 10)}
        {num('weightKg', t('props.weight'), 1)}
      </div>
      <label class="field">
        <span>{t('col.notes')}</span>
        <textarea rows={2} value={d.notes} onInput={(e) => set({ notes: (e.target as HTMLTextAreaElement).value })} />
      </label>
      {st.project.customItems.length > 0 && (
        <>
          <h4>{t('custom.existing', { n: st.project.customItems.length })}</h4>
          <div class="chips">
            {st.project.customItems.map((c) => (
              <span class="chip" key={c.id}>
                {c.name}
                <button
                  class="btn sm icon ghost"
                  aria-label={t('cmd.delete')}
                  data-tip={t('cmd.delete')}
                  onClick={() =>
                    store.commit(
                      t('hist.customItem'),
                      (p) => (p.customItems = p.customItems.filter((x) => x.id !== c.id)),
                    )
                  }
                >
                  <Icon name="x" size={12} />
                </button>
              </span>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}

function ShareDialog() {
  const r = useMemo(() => shareUrl(), []);
  const [copied, setCopied] = useState(false);
  const kb = (r.length / 1024).toFixed(1);
  return (
    <Dialog title={t('share.title')} onClose={close} testid="dialog-share">
      <p class="page-desc mb-3">{t('share.intro')}</p>
      {r.tooLong ? (
        <div class="card danger row nowrap">
          <Icon name="alert" /> {t('share.tooLong', { kb })}
        </div>
      ) : (
        <>
          {r.warn && (
            <div class="card warn row nowrap mb-2">
              <Icon name="alert" /> {t('share.long', { kb })}
            </div>
          )}
          <textarea
            readOnly
            rows={4}
            value={r.url}
            class="mono xsmall"
            data-testid="share-url"
            onFocus={(e) => (e.target as HTMLTextAreaElement).select()}
          />
          <div class="row mt-2">
            <button
              class="btn primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(r.url);
                  setCopied(true);
                } catch {
                  store.toast(t('share.copyFail'), 'error');
                }
              }}
            >
              <Icon name={copied ? 'check' : 'copy'} /> {copied ? t('share.copied') : t('share.copy')}
            </button>
            <span class="muted small">{t('share.size', { kb })}</span>
          </div>
        </>
      )}
      <p class="muted small">{t('share.alt')}</p>
    </Dialog>
  );
}

function AboutDialog() {
  return (
    <Dialog title="Stage Plot Studio" onClose={close}>
      <p>{t('about.text')}</p>
      <p class="muted small">{t('about.privacy')}</p>
      <p class="small">
        <a href="https://github.com/agusdavri/stage-plot-studio" target="_blank" rel="noopener">
          GitHub
        </a>{' '}
        · v{__APP_VERSION__}
      </p>
    </Dialog>
  );
}
