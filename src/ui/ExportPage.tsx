import type { LabelOptions } from '../pdf/labels';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { LAYER_IDS } from '../model/schema';
import { store, useStore } from '../state/store';
import { downloadSpstudio } from './commands';
import {
  buildPdfDoc,
  export3dPng,
  exportAllXlsx,
  exportDxf,
  exportGlb,
  exportHtml,
  exportLabels,
  exportPdf,
  exportPng,
  exportProject,
  exportSvg,
  exportTable,
  exportZip,
  printPdf,
  type ImageOptions,
  type PdfOptions,
} from './exportActions';
import { Icon } from './icons';
import { IconButton, PageHead } from './controls';
import { currentIssues } from './issues';
import { mergePdf, resolveExportPrefs, saveExportPrefs } from './exportPrefs';

/** numero di pagine di un PDF di jsPDF (conta gli oggetti /Type /Page) */
function pdfPageCount(bytes: Uint8Array): number {
  const txt = new TextDecoder('latin1').decode(bytes);
  return (txt.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

export const PDF_SECTIONS = [
  'cover',
  'plan',
  'elevations',
  'view3d',
  'inputs',
  'outputs',
  'monitors',
  'patch',
  'bom',
  'cables',
  'power',
  'rider',
  'checklists',
  'notes',
];

/** pagina da mostrare dopo una modifica: quella della sezione toccata o, se non c'è più, la successiva */
export function focusPage(pages: Record<string, number>, key: string | null): number {
  if (!key) return 1;
  if (pages[key]) return pages[key];
  const i = PDF_SECTIONS.indexOf(key);
  for (const k of PDF_SECTIONS.slice(i + 1)) if (pages[k]) return pages[k];
  for (const k of PDF_SECTIONS.slice(0, i).reverse()) if (pages[k]) return pages[k];
  return 1;
}

const hasViewer = () => typeof navigator === 'undefined' || navigator.pdfViewerEnabled !== false;

/**
 * Anteprima nel visore PDF del browser. Due cornici sovrapposte: la nuova si carica sotto
 * quella attuale e prende il suo posto solo quando è pronta, così l'anteprima non lampeggia.
 */
function PdfFrame({ src, title }: { src: string; title: string }) {
  const [shown, setShown] = useState(src);
  const pending = src !== shown ? src : null;
  useEffect(() => {
    if (!pending) return;
    // alcuni visori non segnalano il caricamento: dopo un po' si passa comunque alla nuova
    const id = setTimeout(() => setShown(pending), 2500);
    return () => clearTimeout(id);
  }, [pending]);
  const frames = pending ? [shown, pending] : [shown];
  return (
    <div class="pdf-frame">
      {frames.map((u) => (
        <iframe
          key={u}
          src={u}
          title={title}
          class={u === pending ? 'loading' : ''}
          tabIndex={u === pending ? -1 : 0}
          onLoad={() => u === pending && setShown(u)}
        />
      ))}
    </div>
  );
}

export function ExportPage() {
  const st = useStore();
  const [prefs, setPrefs] = useState(() => resolveExportPrefs(store.project));
  const { pdf, image: img, preset3d: preset } = prefs;
  const setPdf = (o: PdfOptions) => setPrefs((p) => ({ ...p, pdf: o }));
  const setImg = (o: ImageOptions) => setPrefs((p) => ({ ...p, image: o }));
  const setPreset = (v: string) => setPrefs((p) => ({ ...p, preset3d: v }));
  const [busy, setBusy] = useState('');
  const [lab, setLab] = useState<LabelOptions>({ kind: 'stickers', what: 'in', copies: 2 });
  // anteprima: documento costruito, pagina da mostrare, sezione toccata per ultima
  const [doc, setDoc] = useState<{ url: string; pages: Record<string, number>; count: number } | null>(null);
  const [building, setBuilding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const focus = useRef<string | null>(null);
  const viewer = hasViewer();

  // ogni scelta è ricordata nel progetto e nel browser
  const saved = useRef(prefs);
  useEffect(() => {
    if (saved.current === prefs) return;
    saved.current = prefs;
    saveExportPrefs(prefs);
  }, [prefs]);

  // un altro progetto aperto: si riparte dalle sue scelte
  const pid = st.project.id;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const next = resolveExportPrefs(store.project);
    saved.current = next;
    setPrefs(next);
  }, [pid]);

  // documento ricostruito poco dopo ogni modifica; un risultato superato viene scartato
  const p = st.project;
  const gen = useRef(0);
  useEffect(() => {
    const my = ++gen.current;
    setBuilding(true);
    const id = setTimeout(async () => {
      try {
        const r = await buildPdfDoc(pdf, true);
        if (my !== gen.current) return;
        const url = URL.createObjectURL(new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
        setDoc((old) => {
          // la vecchia resta visibile finché la nuova non è caricata
          if (old) setTimeout(() => URL.revokeObjectURL(old.url), 10000);
          return { url, pages: r.pages, count: pdfPageCount(r.bytes) };
        });
        setPage(focusPage(r.pages, focus.current));
        setFailed(false);
      } catch (e) {
        console.error(e);
        if (my === gen.current) setFailed(true);
      } finally {
        if (my === gen.current) setBuilding(false);
      }
    }, 350);
    return () => clearTimeout(id);
  }, [
    pdf,
    p.scenes,
    p.meta,
    p.rider,
    p.checklists,
    p.customItems,
    p.activeSceneId,
    p.settings.labels,
    p.settings.units,
    st.ui.lang,
    st.ui.hierarchy,
  ]);
  const lastUrl = useRef('');
  lastUrl.current = doc?.url ?? '';
  useEffect(() => () => void (lastUrl.current && URL.revokeObjectURL(lastUrl.current)), []);

  const run = async (label: string, fn: () => unknown) => {
    setBusy(label);
    try {
      await fn();
      store.toast(t('toast.exported', { what: label }), 'ok');
    } catch (e) {
      console.error(e);
      store.toast(t('err.export') + ': ' + (e as Error).message, 'error', 8000);
    } finally {
      setBusy('');
    }
  };

  const layerToggle = (layers: ImageOptions['layers'], set: (l: ImageOptions['layers']) => void) => (
    <div class="opt-list">
      {LAYER_IDS.map((l) => (
        <label class="check small" key={l}>
          <input
            type="checkbox"
            checked={layers?.[l] !== false}
            onChange={(e) => set({ ...(layers ?? {}), [l]: (e.target as HTMLInputElement).checked })}
          />
          {t(`layer.${l}`)}
        </label>
      ))}
    </div>
  );

  const selected = PDF_SECTIONS.filter((k) => pdf.sections[k]);
  const issues = currentIssues();
  const errors = issues.filter((i) => i.severity === 'error').length;
  const scenes = pdf.allScenes ? st.project.scenes.length : 1;
  const src = doc ? `${doc.url}#page=${page}&view=FitH&navpanes=0&pagemode=none` : '';
  const touch = (key: string | null) => (focus.current = key);

  return (
    <div class="page" data-testid="page-export">
      <PageHead title={t('tab.export')} desc={t('exp.intro')} />
      {busy && (
        <div class="card mb-3" role="status">
          <span class="spin" /> {t('exp.working', { what: busy })}
        </div>
      )}
      <section class="card featured export-hero" aria-labelledby="exp-pdf-title">
        <div class="export-opts">
          <h2 id="exp-pdf-title" class="card-title">
            <Icon name="pdf" /> {t('exp.pdfTitle')}
          </h2>
          <p class="hint mt-0">{t('exp.pdfDesc')}</p>
          <div class="grid2">
            <label class="field">
              <span>{t('exp.format')}</span>
              <select
                value={pdf.format}
                onChange={(e) => setPdf({ ...pdf, format: (e.target as HTMLSelectElement).value as 'a4' })}
              >
                <option value="a4">A4</option>
                <option value="a3">A3</option>
              </select>
            </label>
            <label class="field">
              <span>{t('exp.orientation')}</span>
              <select
                value={pdf.orientation}
                onChange={(e) => setPdf({ ...pdf, orientation: (e.target as HTMLSelectElement).value as 'landscape' })}
              >
                <option value="landscape">{t('exp.landscape')}</option>
                <option value="portrait">{t('exp.portrait')}</option>
              </select>
            </label>
          </div>
          {st.project.scenes.length > 1 && (
            <label class="check small">
              <input
                type="checkbox"
                checked={pdf.allScenes}
                onChange={(e) => setPdf({ ...pdf, allScenes: (e.target as HTMLInputElement).checked })}
              />
              {t('exp.allScenes')}
            </label>
          )}
          <div class="section-label mt-3">{t('exp.sections')}</div>
          <ul class="sec-list" data-testid="export-sections">
            {PDF_SECTIONS.map((k) => {
              const on = !!pdf.sections[k];
              const pg = doc?.pages[k];
              return (
                <li key={k} class={on ? '' : 'off'}>
                  <label class="check small">
                    <input
                      type="checkbox"
                      checked={on}
                      data-testid={`exp-sec-${k}`}
                      onChange={(e) => {
                        touch(k);
                        setPdf({ ...pdf, sections: { ...pdf.sections, [k]: (e.target as HTMLInputElement).checked } });
                      }}
                    />
                    {t(`exp.sec.${k}`)}
                  </label>
                  {on && pg ? (
                    <button
                      class={`sec-page num${page === pg ? ' on' : ''}`}
                      onClick={() => (touch(k), setPage(pg))}
                      aria-label={t('exp.goPage', { n: pg })}
                      data-testid={`exp-page-${k}`}
                    >
                      p. {pg}
                    </button>
                  ) : on && doc && !building ? (
                    <span class="sec-page muted" title={t('exp.secEmptyTip')}>
                      {t('exp.secEmpty')}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <details class="section">
            <summary>{t('exp.layers')}</summary>
            {layerToggle(pdf.layers, (l) => (touch('plan'), setPdf({ ...pdf, layers: l })))}
          </details>
          <div class="row wrap gap-3 mt-auto">
            <span class="hint small grow">{t('exp.remembered')}</span>
            <button class="btn ghost sm" onClick={() => (touch(null), setPdf(mergePdf()))} data-testid="export-reset">
              {t('exp.reset')}
            </button>
          </div>
        </div>
        <aside class="export-summary export-preview" aria-label={t('exp.preview')} data-testid="export-summary">
          <div class="row gap-3">
            <div class="section-label">{t('exp.preview')}</div>
            <span class="muted small num" data-testid="export-pagecount">
              {doc ? t('exp.pages', { n: doc.count }) : ''}
              {scenes > 1 ? ` · ${t('exp.summaryScenes', { n: scenes })}` : ''} · {pdf.format.toUpperCase()}{' '}
              {t(pdf.orientation === 'landscape' ? 'exp.landscape' : 'exp.portrait').toLowerCase()}
            </span>
            {building && (
              <span class="muted small preview-status" role="status">
                <span class="spin" /> {t('exp.updating')}
              </span>
            )}
          </div>
          {selected.length === 0 ? (
            <div class="pdf-frame empty">
              <p class="muted">{t('exp.noSections')}</p>
            </div>
          ) : failed && !doc ? (
            <div class="pdf-frame empty">
              <p class="muted">{t('exp.previewError')}</p>
            </div>
          ) : !viewer ? (
            <div class="pdf-frame empty">
              <Icon name="pdf" size={24} />
              <p class="muted">{t('exp.noViewer')}</p>
              <button class="btn" disabled={!doc} onClick={() => doc && window.open(doc.url, '_blank')}>
                {t('exp.openPreview')}
              </button>
            </div>
          ) : doc ? (
            <PdfFrame src={src} title={t('exp.preview')} />
          ) : (
            <div class="pdf-frame empty">
              <span class="spin" />
            </div>
          )}
          {errors > 0 && (
            <button class="btn ghost sm warn-link start" onClick={() => store.setUI({ tab: 'checks' })}>
              <Icon name="alert" size={14} /> {t('exp.checksFirst', { n: errors })}
            </button>
          )}
          <div class="row">
            <button
              class="btn primary lg grow"
              disabled={!!busy || selected.length === 0}
              onClick={() => run('PDF', () => exportPdf(pdf))}
              data-testid="export-pdf"
            >
              <Icon name="download" /> {t('exp.downloadPdf')}
            </button>
            <IconButton
              icon="print"
              label={t('exp.print')}
              variant="default"
              size="md"
              disabled={!!busy}
              onClick={() => run(t('exp.print'), () => printPdf(pdf))}
            />
          </div>
        </aside>
      </section>

      <h2 class="section-title">{t('exp.otherFormats')}</h2>
      <div class="export-grid">
        <section class="card">
          <h3 class="card-title">
            <Icon name="image" /> {t('exp.imageTitle')}
          </h3>
          <div class="grid2">
            <label class="field">
              <span>{t('exp.view')}</span>
              <select
                value={img.view}
                onChange={(e) => setImg({ ...img, view: (e.target as HTMLSelectElement).value as 'plan' })}
              >
                <option value="plan">{t('view.plan')}</option>
                <option value="front">{t('view.front')}</option>
                <option value="side">{t('view.side')}</option>
              </select>
            </label>
            <label class="field">
              <span>{t('exp.theme')}</span>
              <select
                value={img.theme}
                onChange={(e) => setImg({ ...img, theme: (e.target as HTMLSelectElement).value as 'light' })}
              >
                <option value="light">{t('exp.light')}</option>
                <option value="dark">{t('exp.dark')}</option>
              </select>
            </label>
            <label class="field">
              <span>{t('exp.resolution')}</span>
              <select
                value={img.scale}
                onChange={(e) => setImg({ ...img, scale: +(e.target as HTMLSelectElement).value })}
              >
                <option value={40}>40 px/m</option>
                <option value={80}>80 px/m</option>
                <option value={150}>150 px/m</option>
                <option value={300}>300 px/m</option>
              </select>
            </label>
            <label class="field">
              <span>{t('exp.margin')}</span>
              <select
                value={img.margin}
                onChange={(e) => setImg({ ...img, margin: +(e.target as HTMLSelectElement).value })}
              >
                <option value={0.3}>0.3 m</option>
                <option value={1}>1 m</option>
                <option value={2}>2 m</option>
              </select>
            </label>
          </div>
          {(['labels', 'grid', 'dimensions'] as const).map((k) => (
            <label class="check small" key={k}>
              <input
                type="checkbox"
                checked={img[k]}
                onChange={(e) => setImg({ ...img, [k]: (e.target as HTMLInputElement).checked })}
              />
              {t(`exp.${k}`)}
            </label>
          ))}
          <details>
            <summary class="small">{t('exp.layers')}</summary>
            {layerToggle(img.layers, (l) => setImg({ ...img, layers: l }))}
          </details>
          <div class="row wrap mt-2">
            <button
              class="btn"
              disabled={!!busy}
              onClick={() => run('PNG', () => exportPng(img))}
              data-testid="export-png"
            >
              <Icon name="download" /> PNG
            </button>
            <button
              class="btn"
              disabled={!!busy}
              onClick={() => run('SVG', () => exportSvg(img))}
              data-testid="export-svg"
            >
              <Icon name="download" /> SVG
            </button>
            <button
              class="btn"
              disabled={!!busy}
              onClick={() => run('DXF', () => exportDxf())}
              data-testid="export-dxf"
            >
              <Icon name="download" /> DXF
            </button>
          </div>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="cube" /> {t('exp.3dTitle')}
          </h3>
          <label class="field">
            <span>{t('v3d.presets')}</span>
            <select value={preset} onChange={(e) => setPreset((e.target as HTMLSelectElement).value)}>
              {['foh', 'audience', 'top', 'left', 'right', 'back'].map((p) => (
                <option key={p} value={p}>
                  {t(`v3d.p.${p}`)}
                </option>
              ))}
            </select>
          </label>
          <div class="row wrap mt-2">
            <button class="btn" disabled={!!busy} onClick={() => run('PNG 3D', () => export3dPng(preset))}>
              <Icon name="download" /> PNG 3D
            </button>
            <button class="btn" disabled={!!busy} onClick={() => run('glTF', () => exportGlb())}>
              <Icon name="download" /> GLB (glTF)
            </button>
          </div>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="table" /> {t('exp.listsTitle')}
          </h3>
          <p class="hint mt-0">{t('exp.listsDesc')}</p>
          {(['inputs', 'outputs', 'patch', 'bom', 'cables'] as const).map((id) => (
            <div class="fmt-row" key={id}>
              <span class="small">{t(`tbl.${id}`)}</span>
              <button class="btn sm" onClick={() => exportTable(id, 'csv')} data-testid={`export-csv-${id}`}>
                CSV
              </button>
              <button class="btn sm" onClick={() => exportTable(id, 'xlsx')}>
                XLSX
              </button>
            </div>
          ))}
          <button class="btn mt-2" onClick={() => run('XLSX', () => exportAllXlsx())}>
            <Icon name="download" /> {t('exp.allXlsx')}
          </button>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="print" /> {t('lab.title')}
          </h3>
          <p class="hint mt-0">{t('lab.desc')}</p>
          <div class="grid2">
            <label class="field">
              <span>{t('lab.kind')}</span>
              <select
                value={lab.kind}
                onChange={(e) => setLab({ ...lab, kind: (e.target as HTMLSelectElement).value as 'strips' })}
                data-testid="labels-kind"
              >
                <option value="stickers">{t('lab.stickers')}</option>
                <option value="strips">{t('lab.strips')}</option>
              </select>
            </label>
            <label class="field">
              <span>{t('lc.what')}</span>
              <select
                value={lab.what}
                onChange={(e) => setLab({ ...lab, what: (e.target as HTMLSelectElement).value as 'in' })}
              >
                <option value="in">{t('lc.in')}</option>
                <option value="out">{t('lc.out')}</option>
              </select>
            </label>
          </div>
          {lab.kind === 'stickers' && (
            <label class="check small">
              <input
                type="checkbox"
                checked={lab.copies === 2}
                onChange={(e) => setLab({ ...lab, copies: (e.target as HTMLInputElement).checked ? 2 : 1 })}
              />
              {t('lab.both')}
            </label>
          )}
          <button
            class="btn mt-2"
            disabled={!!busy || !(lab.what === 'in' ? st.scene.channels : st.scene.outputs).length}
            onClick={() => run(t('lab.title'), () => exportLabels(lab))}
            data-testid="export-labels"
          >
            <Icon name="download" /> PDF
          </button>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="package" /> {t('exp.projectTitle')}
          </h3>
          <p class="hint mt-0">{t('exp.projectDesc')}</p>
          <div class="row wrap">
            <button
              class="btn"
              onClick={() => (downloadSpstudio(), store.toast(t('toast.saved'), 'ok'))}
              data-testid="export-spstudio"
            >
              <Icon name="download" /> .spstudio
            </button>
            <button class="btn" onClick={() => exportProject('json')} data-testid="export-json">
              JSON
            </button>
            <button class="btn" onClick={() => exportProject('xml')}>
              XML
            </button>
            <button class="btn" onClick={() => run('HTML', () => exportHtml())} data-testid="export-html">
              <Icon name="code" /> {t('exp.htmlViewer')}
            </button>
          </div>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="folder" /> {t('exp.zipTitle')}
          </h3>
          <p class="hint mt-0">{t('exp.zipDesc')}</p>
          <button
            class="btn"
            disabled={!!busy}
            onClick={() => run('ZIP', () => exportZip((s) => setBusy(s)))}
            data-testid="export-zip"
          >
            <Icon name="download" /> {t('exp.zip')}
          </button>
        </section>

        <section class="card">
          <h3 class="card-title">
            <Icon name="share" /> {t('exp.shareTitle')}
          </h3>
          <p class="hint mt-0">{t('exp.shareDesc')}</p>
          <button class="btn" onClick={() => store.setUI({ dialog: 'share' })}>
            <Icon name="link" /> {t('exp.shareOpen')}
          </button>
        </section>
      </div>
    </div>
  );
}
