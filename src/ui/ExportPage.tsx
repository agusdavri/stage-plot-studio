import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { LAYER_IDS } from '../model/schema';
import { store, useStore } from '../state/store';
import { saveSpstudio } from './commands';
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

  return (
    <div class="page" data-testid="page-export">
      <h1 class="page-title">{t('tab.export')}</h1>
      {busy && (
        <div class="card" role="status" style="margin-bottom:10px">
          <span class="spin" /> {t('exp.working', { what: busy })}
        </div>
      )}
      <div class="export-grid">
        <section class="card">
          <h4>
            <Icon name="file" /> {t('exp.pdfTitle')}
          </h4>
          <p class="muted small">{t('exp.pdfDesc')}</p>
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
          <div class="small muted" style="margin-top:6px">
            {t('exp.sections')}
          </div>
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
          <details>
            <summary class="small">{t('exp.layers')}</summary>
            {layerToggle(pdf.layers, (l) => setPdf({ ...pdf, layers: l }))}
          </details>
          <div class="row" style="margin-top:8px">
            <button
              class="btn primary"
              disabled={!!busy}
              onClick={() => run('PDF', () => exportPdf(pdf))}
              data-testid="export-pdf"
            >
              <Icon name="download" /> PDF
            </button>
            <button class="btn" disabled={!!busy} onClick={() => run(t('exp.print'), () => printPdf(pdf))}>
              <Icon name="print" /> {t('exp.print')}
            </button>
          </div>
        </section>

        <section class="card">
          <h4>
            <Icon name="plan" /> {t('exp.imageTitle')}
          </h4>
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
          <div class="row" style="margin-top:8px">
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
          <h4>
            <Icon name="cube" /> {t('exp.3dTitle')}
          </h4>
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
          <div class="row" style="margin-top:8px">
            <button class="btn" disabled={!!busy} onClick={() => run('PNG 3D', () => export3dPng(preset))}>
              <Icon name="download" /> PNG 3D
            </button>
            <button class="btn" disabled={!!busy} onClick={() => run('glTF', () => exportGlb())}>
              <Icon name="download" /> GLB (glTF)
            </button>
          </div>
        </section>

        <section class="card">
          <h4>
            <Icon name="list" /> {t('exp.listsTitle')}
          </h4>
          <p class="muted small">{t('exp.listsDesc')}</p>
          {(['inputs', 'outputs', 'patch', 'bom', 'cables'] as const).map((id) => (
            <div class="row" key={id} style="margin-bottom:4px">
              <span class="grow small">{t(`tbl.${id}`)}</span>
              <button class="btn sm" onClick={() => exportTable(id, 'csv')} data-testid={`export-csv-${id}`}>
                CSV
              </button>
              <button class="btn sm" onClick={() => exportTable(id, 'xlsx')}>
                XLSX
              </button>
            </div>
          ))}
          <button class="btn" style="margin-top:6px" onClick={() => run('XLSX', () => exportAllXlsx())}>
            <Icon name="download" /> {t('exp.allXlsx')}
          </button>
        </section>

        <section class="card">
          <h4>
            <Icon name="save" /> {t('exp.projectTitle')}
          </h4>
          <p class="muted small">{t('exp.projectDesc')}</p>
          <div class="row">
            <button class="btn primary" onClick={() => saveSpstudio()} data-testid="export-spstudio">
              <Icon name="download" /> .spstudio
            </button>
            <button class="btn" onClick={() => exportProject('json')} data-testid="export-json">
              JSON
            </button>
            <button class="btn" onClick={() => exportProject('xml')}>
              XML
            </button>
            <button class="btn" onClick={() => run('HTML', () => exportHtml())} data-testid="export-html">
              {t('exp.htmlViewer')}
            </button>
          </div>
        </section>

        <section class="card">
          <h4>
            <Icon name="folder" /> {t('exp.zipTitle')}
          </h4>
          <p class="muted small">{t('exp.zipDesc')}</p>
          <button
            class="btn primary"
            disabled={!!busy}
            onClick={() => run('ZIP', () => exportZip((s) => setBusy(s)))}
            data-testid="export-zip"
          >
            <Icon name="download" /> {t('exp.zip')}
          </button>
        </section>

        <section class="card">
          <h4>
            <Icon name="share" /> {t('exp.shareTitle')}
          </h4>
          <p class="muted small">{t('exp.shareDesc')}</p>
          <button class="btn" onClick={() => store.setUI({ dialog: 'share' })}>
            <Icon name="link" /> {t('exp.shareOpen')}
          </button>
        </section>
      </div>
    </div>
  );
}
