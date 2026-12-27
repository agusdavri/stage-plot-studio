import type { LabelOptions } from '../pdf/labels';
import { zipSync, strToU8 } from 'fflate';
import { t } from '../i18n';
import { toCsv } from '../io/csv';
import { dataUrlToBytes, downloadBlob, safeFileName } from '../io/download';
import { sceneToDxf } from '../io/dxf';
import { buildViewerHtml } from '../io/html';
import { encodeSpstudio, EXT, toJson, toXml } from '../io/spstudio';
import { allTables, bomTable, cablesTable, inputTable, outputTable, patchTable, type Table } from '../io/tables';
import { buildXlsx } from '../io/xlsx';
import type { LayerId, Project, Scene } from '../model/schema';
import { renderElevationSvg, renderPlanSvg, type Theme } from '../render/svg';
import { store } from '../state/store';

export interface ImageOptions {
  theme: Theme;
  scale: number;
  layers?: Partial<Record<LayerId, boolean>>;
  labels: boolean;
  grid: boolean;
  dimensions: boolean;
  margin: number;
  view: 'plan' | 'front' | 'side';
}

export const DEFAULT_IMAGE: ImageOptions = {
  theme: 'light',
  scale: 80,
  labels: true,
  grid: true,
  dimensions: true,
  margin: 1,
  view: 'plan',
};

function base(): string {
  const p = store.project;
  const s = store.scene;
  return safeFileName(`${p.meta.title || 'stage-plot'}${p.scenes.length > 1 ? '-' + s.name : ''}`);
}

function tableById(id: string, project: Project, scene: Scene, truncate = false): Table {
  const lang = store.ui.lang;
  switch (id) {
    case 'inputs':
      return inputTable(project, scene, truncate);
    case 'outputs':
      return outputTable(scene, lang, project);
    case 'patch':
      return patchTable(scene);
    case 'bom':
      return bomTable(project, scene, lang);
    default:
      return cablesTable(scene);
  }
}

export function exportTable(id: string, fmt: 'csv' | 'xlsx', truncate = false) {
  const tb = tableById(id, store.project, store.scene, truncate);
  if (fmt === 'csv')
    downloadBlob(
      `${base()}-${id}.csv`,
      toCsv(tb.headers, tb.rows, store.ui.lang === 'it' ? ';' : ','),
      'text/csv;charset=utf-8',
    );
  else
    downloadBlob(
      `${base()}-${id}.xlsx`,
      buildXlsx([tb]),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
}

export function exportAllXlsx() {
  downloadBlob(
    `${base()}-liste.xlsx`,
    allXlsxBytes(),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

function allXlsxBytes(): Uint8Array {
  const p = store.project;
  const tables: Table[] = [];
  for (const s of p.scenes) {
    for (const tb of allTables(p, s, store.ui.lang))
      tables.push(p.scenes.length > 1 ? { ...tb, title: `${tb.title} ${s.name}` } : tb);
  }
  return buildXlsx(tables);
}

export function sceneSvg(o: ImageOptions, scene = store.scene, rich = false) {
  const opts = {
    theme: o.theme,
    lang: store.ui.lang,
    scale: o.scale,
    layers: o.layers,
    labels: o.labels,
    grid: o.grid,
    dimensions: o.dimensions,
    margin: o.margin,
    hierarchy: store.ui.hierarchy,
  };
  if (o.view === 'plan') return renderPlanSvg(store.project, scene, { ...opts, channelBadges: true, rich });
  return renderElevationSvg(store.project, scene, o.view, opts);
}

export function exportSvg(o: ImageOptions) {
  const r = sceneSvg(o);
  downloadBlob(`${base()}-${o.view}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${r.svg}`, 'image/svg+xml');
}

export async function svgToPng(svg: string, w: number, h: number): Promise<Blob> {
  const max = 8192;
  const k = Math.min(1, max / Math.max(w, h));
  const cw = Math.round(w * k);
  const ch = Math.round(h * k);
  const sized = svg.replace(/width="\d+" height="\d+"/, `width="${cw}" height="${ch}"`);
  const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('SVG → PNG'));
      img.src = url;
    });
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, cw, ch);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function exportPng(o: ImageOptions) {
  const r = sceneSvg(o, store.scene, true);
  const blob = await svgToPng(r.svg, r.width, r.height);
  downloadBlob(`${base()}-${o.view}.png`, blob);
}

export function exportDxf() {
  downloadBlob(`${base()}-pianta.dxf`, sceneToDxf(store.project, store.scene, store.ui.lang), 'application/dxf');
}

export function exportProject(fmt: 'spstudio' | 'json' | 'xml') {
  const p = store.project;
  const name = safeFileName(p.meta.title);
  if (fmt === 'spstudio') downloadBlob(`${name}${EXT}`, encodeSpstudio(p), 'application/gzip');
  if (fmt === 'json') downloadBlob(`${name}.json`, toJson(p), 'application/json');
  if (fmt === 'xml') downloadBlob(`${name}.xml`, toXml(p), 'application/xml');
}

export function exportHtml() {
  downloadBlob(
    `${safeFileName(store.project.meta.title)}-viewer.html`,
    buildViewerHtml(store.project, store.ui.lang),
    'text/html',
  );
}

export interface PdfOptions {
  format: 'a4' | 'a3';
  orientation: 'landscape' | 'portrait';
  sections: Record<string, boolean>;
  allScenes: boolean;
  layers?: Partial<Record<LayerId, boolean>>;
  margin: number;
  /** gerarchia visiva (predefinita: quella scelta nell'editor) */
  hierarchy?: boolean;
}

export const DEFAULT_PDF: PdfOptions = {
  format: 'a4',
  orientation: 'landscape',
  allScenes: true,
  margin: 12,
  sections: {
    cover: true,
    plan: true,
    elevations: true,
    view3d: true,
    inputs: true,
    outputs: true,
    monitors: true,
    patch: true,
    bom: true,
    cables: true,
    rider: true,
    power: true,
    checklists: false,
    notes: true,
  },
};

/** inquadrature 3D già calcolate: non cambiano finché non cambiano le scene o la lingua */
const shotCache = new WeakMap<object, Map<string, Promise<string[]>>>();

function sceneShots(project: Project, scene: Scene, w: number, h: number): Promise<string[]> {
  // la chiave è l'array delle scene: le opzioni di esportazione non lo ricreano
  let m = shotCache.get(project.scenes);
  if (!m) shotCache.set(project.scenes, (m = new Map()));
  const key = `${scene.id}|${w}|${store.ui.lang}|${project.customItems.length}`;
  let p = m.get(key);
  if (!p) {
    p = import('../three/offscreen').then(({ renderSceneShots }) =>
      renderSceneShots(project, scene, ['foh', 'top'], w, h, store.ui.lang),
    );
    p.catch(() => m!.delete(key));
    m.set(key, p);
  }
  return p;
}

export interface PdfBuild {
  bytes: Uint8Array;
  /** prima pagina di ogni sezione presente nel documento */
  pages: Record<string, number>;
}

/** costruisce il PDF; `preview` usa inquadrature 3D più piccole per aggiornare in fretta */
export async function buildPdfDoc(o: PdfOptions, preview = false): Promise<PdfBuild> {
  const { buildPdf } = await import('../pdf/pdf');
  const project = store.project;
  let shots: Record<string, string[]> = {};
  if (o.sections.view3d) {
    try {
      const scenes = o.allScenes ? project.scenes : [store.scene];
      for (const s of scenes) shots[s.id] = await sceneShots(project, s, preview ? 960 : 1600, preview ? 540 : 900);
    } catch (e) {
      console.warn('3D non disponibile per il PDF', e);
      shots = {};
    }
  }
  const pages: Record<string, number> = {};
  const bytes = await buildPdf(project, { hierarchy: store.ui.hierarchy, ...o }, store.ui.lang, shots, pages);
  return { bytes, pages };
}

export async function buildPdfBytes(o: PdfOptions): Promise<Uint8Array> {
  return (await buildPdfDoc(o)).bytes;
}

export async function exportPdf(o: PdfOptions) {
  const bytes = await buildPdfBytes(o);
  downloadBlob(`${safeFileName(store.project.meta.title)}-scheda-tecnica.pdf`, bytes, 'application/pdf');
}

export async function exportLabels(o: LabelOptions) {
  const { buildLabelsPdf } = await import('../pdf/labels');
  downloadBlob(
    `${base()}-${store.ui.lang === 'it' ? 'etichette' : 'labels'}.pdf`,
    buildLabelsPdf(store.scene, o),
    'application/pdf',
  );
}

export async function export3dPng(preset = 'foh') {
  const { renderSceneShots } = await import('../three/offscreen');
  const [url] = await renderSceneShots(store.project, store.scene, [preset], 2400, 1350, store.ui.lang);
  downloadBlob(`${base()}-3d-${preset}.png`, dataUrlToBytes(url), 'image/png');
}

export async function exportGlb() {
  const { exportSceneGlb } = await import('../three/offscreen');
  const bytes = await exportSceneGlb(store.project, store.scene);
  downloadBlob(`${base()}.glb`, bytes, 'model/gltf-binary');
}

export async function exportZip(onProgress?: (s: string) => void) {
  const p = store.project;
  const name = safeFileName(p.meta.title);
  const files: Record<string, Uint8Array> = {};
  const lang = store.ui.lang;
  onProgress?.(t('exp.zipProject'));
  files[`${name}${EXT}`] = encodeSpstudio(p);
  files[`${name}.json`] = strToU8(toJson(p));
  files[`${name}.xml`] = strToU8(toXml(p));
  files[`${name}-viewer.html`] = strToU8(buildViewerHtml(p, lang));
  files[`${name}-liste.xlsx`] = allXlsxBytes();
  for (const s of p.scenes) {
    const dir = p.scenes.length > 1 ? `${safeFileName(s.name, 'scena')}/` : '';
    onProgress?.(`${t('exp.zipScene')} ${s.name}`);
    for (const view of ['plan', 'front', 'side'] as const) {
      const r = sceneSvg({ ...DEFAULT_IMAGE, view }, s);
      files[`${dir}${view}.svg`] = strToU8(r.svg);
      if (view === 'plan')
        files[`${dir}${view}.png`] = new Uint8Array(await (await svgToPng(r.svg, r.width, r.height)).arrayBuffer());
    }
    files[`${dir}pianta.dxf`] = strToU8(sceneToDxf(p, s, lang));
    for (const tb of allTables(p, s, lang))
      files[`${dir}csv/${tb.id}.csv`] = strToU8(toCsv(tb.headers, tb.rows, lang === 'it' ? ';' : ','));
    try {
      const { exportSceneGlb, renderSceneShots } = await import('../three/offscreen');
      onProgress?.(`3D ${s.name}`);
      files[`${dir}scena-3d.glb`] = await exportSceneGlb(p, s);
      const shots = await renderSceneShots(p, s, ['foh', 'top'], 1600, 900, lang);
      shots.forEach((u, i) => (files[`${dir}3d-${i ? 'top' : 'foh'}.png`] = dataUrlToBytes(u)));
    } catch (e) {
      console.warn('3D non incluso', e);
    }
  }
  onProgress?.('PDF');
  try {
    files[`${name}-scheda-tecnica.pdf`] = await buildPdfBytes(DEFAULT_PDF);
  } catch (e) {
    console.warn('PDF non incluso', e);
  }
  const zip = zipSync(files, { level: 6 });
  downloadBlob(`${name}-pacchetto-produzione.zip`, zip, 'application/zip');
}

export async function printPdf(o: PdfOptions) {
  const bytes = await buildPdfBytes(o);
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
  const w = window.open(url, '_blank');
  if (!w) downloadBlob('stampa.pdf', bytes, 'application/pdf');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
