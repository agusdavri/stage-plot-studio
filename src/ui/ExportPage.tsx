import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { LAYER_IDS } from '../model/schema';
import { store, useStore } from '../state/store';
import { downloadSpstudio } from './commands';
import {
  DEFAULT_IMAGE,
  DEFAULT_PDF,
  export3dPng,
  exportAllXlsx,
  exportDxf,
  exportGlb,
  exportHtml,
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

const PDF_SECTIONS = [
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

export function ExportPage() {
  const st = useStore();
  const [pdf, setPdf] = useState<PdfOptions>({ ...DEFAULT_PDF, sections: { ...DEFAULT_PDF.sections } });
  const [img, setImg] = useState<ImageOptions>({ ...DEFAULT_IMAGE });
  const [busy, setBusy] = useState('');
  const [preset, setPreset] = useState('foh');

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

  return (
    <div class="page" data-testid="page-export">
      <PageHead title={t('tab.export')} desc={t('exp.intro')} />
      {busy && (
        <div class="card mb-3" role="status">
          <span class="spin" /> {t('exp.working', { what: busy })}
        </div>
      )}
      <section class="card featured export-hero" aria-labelledby="exp-pdf-title">
        <div>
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
          <div class="opt-list">
            {PDF_SECTIONS.map((k) => (
              <label class="check small" key={k}>
                <input
                  type="checkbox"
                  checked={!!pdf.sections[k]}
                  onChange={(e) =>
                    setPdf({ ...pdf, sections: { ...pdf.sections, [k]: (e.target as HTMLInputElement).checked } })
                  }
                />
                {t(`exp.sec.${k}`)}
              </label>
            ))}
          </div>
          <details class="section">
            <summary>{t('exp.layers')}</summary>
            {layerToggle(pdf.layers, (l) => setPdf({ ...pdf, layers: l }))}
          </details>
        </div>
        <aside class="export-summary" aria-label={t('exp.summary')}>
          <div class="section-label">{t('exp.summary')}</div>
          <p class="m-0">
            <strong>{t('exp.summaryCount', { n: selected.length })}</strong>
            {scenes > 1 && <span class="muted"> · {t('exp.summaryScenes', { n: scenes })}</span>}
            <br />
            <span class="muted small">
              {pdf.format.toUpperCase()} · {t(pdf.orientation === 'landscape' ? 'exp.landscape' : 'exp.portrait')}
            </span>
          </p>
          <ul class="summary-list" data-testid="export-summary">
            {selected.map((k) => (
              <li key={k}>
                <Icon name="check" size={14} /> {t(`exp.sec.${k}`)}
              </li>
            ))}
            {selected.length === 0 && <li>{t('exp.noSections')}</li>}
          </ul>
          {errors > 0 && (
            <button class="btn ghost sm warn-link start" onClick={() => store.setUI({ tab: 'checks' })}>
              <Icon name="alert" size={14} /> {t('exp.checksFirst', { n: errors })}
            </button>
          )}
          <div class="row mt-auto">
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
