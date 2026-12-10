/**
 * Opzioni di esportazione ricordate. Ordine di precedenza: quelle salvate nel progetto
 * (`settings.export`, viaggiano col file), poi le ultime usate in questo browser, poi i predefiniti.
 * Ogni modifica va in entrambi i posti, così un progetto nuovo parte dalle ultime scelte.
 */
import type { ExportSettings, Project } from '../model/schema';
import { store } from '../state/store';
import { DEFAULT_IMAGE, DEFAULT_PDF, type ImageOptions, type PdfOptions } from './exportActions';

const LS_KEY = 'stageio.export.last';

type PdfPart = NonNullable<ExportSettings['pdf']>;
type ImagePart = NonNullable<ExportSettings['image']>;

const defined = <T extends object>(o: T | undefined): Partial<T> =>
  Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined)) as Partial<T>;

/** unisce i livelli dal più debole al più forte; sezioni e livelli si uniscono voce per voce */
export function mergePdf(...parts: (PdfPart | undefined)[]): PdfOptions {
  let r: PdfOptions = { ...DEFAULT_PDF, sections: { ...DEFAULT_PDF.sections } };
  for (const p of parts) {
    if (!p) continue;
    const { sections, layers, ...rest } = p;
    r = { ...r, ...defined(rest) };
    if (sections) r.sections = { ...r.sections, ...sections };
    if (layers) r.layers = { ...(r.layers ?? {}), ...layers };
  }
  return r;
}

export function mergeImage(...parts: (ImagePart | undefined)[]): ImageOptions {
  let r: ImageOptions = { ...DEFAULT_IMAGE };
  for (const p of parts) {
    if (!p) continue;
    const { layers, ...rest } = p;
    r = { ...r, ...defined(rest) };
    if (layers) r.layers = { ...(r.layers ?? {}), ...layers };
  }
  return r;
}

/** solo ciò che si salva: niente margini o gerarchia, che restano dell'app o dell'editor */
export function pdfPart(o: PdfOptions): PdfPart {
  return {
    format: o.format,
    orientation: o.orientation,
    allScenes: o.allScenes,
    sections: { ...o.sections },
    ...(o.layers ? { layers: { ...o.layers } as Record<string, boolean> } : {}),
  };
}

export function imagePart(o: ImageOptions): ImagePart {
  const { layers, ...rest } = o;
  return { ...rest, ...(layers ? { layers: { ...layers } as Record<string, boolean> } : {}) };
}

export function readLast(): ExportSettings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? (v as ExportSettings) : {};
  } catch {
    return {};
  }
}

function writeLast(x: ExportSettings) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(x));
  } catch {
    /* archiviazione piena o disattivata: resta il progetto */
  }
}

export interface ExportPrefs {
  pdf: PdfOptions;
  image: ImageOptions;
  preset3d: string;
}

export function resolveExportPrefs(project: Project, last: ExportSettings = readLast()): ExportPrefs {
  const mine = project.settings.export;
  return {
    pdf: mergePdf(last.pdf, mine?.pdf),
    image: mergeImage(last.image, mine?.image),
    preset3d: mine?.preset3d ?? last.preset3d ?? 'foh',
  };
}

export function toExportSettings(p: ExportPrefs): ExportSettings {
  return { pdf: pdfPart(p.pdf), image: imagePart(p.image), preset3d: p.preset3d };
}

/** ricorda le scelte nel browser e nel progetto (senza voce di cronologia) */
export function saveExportPrefs(p: ExportPrefs) {
  const x = toExportSettings(p);
  writeLast(x);
  if (JSON.stringify(store.project.settings.export ?? null) !== JSON.stringify(x)) store.setExportSettings(x);
}
