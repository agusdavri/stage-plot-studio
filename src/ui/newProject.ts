/**
 * Dati e costruzione del progetto per il wizard "Nuovo progetto".
 * Funzioni pure: nessun accesso allo store, testabili da sole.
 */
import { createProject, defaultStage } from '../model/factory';
import type { Project, Stage, StageShape } from '../model/schema';
import { buildTemplate, TEMPLATES } from '../templates/projects';

export interface StagePreset {
  id: string;
  it: string;
  en: string;
  stage: Partial<Stage>;
}

/** palchi tipici, senza oggetti */
export const STAGE_PRESETS: StagePreset[] = [
  { id: 'blank', it: 'Palco vuoto', en: 'Empty stage', stage: {} },
  { id: 'club', it: 'Club', en: 'Club', stage: { width: 6, depth: 4, height: 0.6, wings: 0.5, fohDistance: 12 } },
  {
    id: 'theatre',
    it: 'Teatro',
    en: 'Theatre',
    stage: { width: 10, depth: 8, height: 1, wings: 2, proscenium: 1, fohDistance: 18 },
  },
  {
    id: 'festival',
    it: 'Festival',
    en: 'Festival',
    stage: { width: 14, depth: 10, height: 1.8, wings: 3, fohDistance: 30 },
  },
  {
    id: 'conference',
    it: 'Conferenza',
    en: 'Conference',
    stage: { width: 8, depth: 4, height: 0.4, wings: 0, backdrop: true, fohDistance: 15 },
  },
  {
    id: 'round',
    it: 'Semicircolare',
    en: 'Semicircular',
    stage: { shape: 'semicircle', width: 10, depth: 5, height: 1, wings: 1, fohDistance: 20 },
  },
];

export const SHAPES: StageShape[] = ['rect', 'L', 'modular', 'semicircle', 'thrust'];

export type SaveTarget = 'browser' | 'file';

export interface NewProjectOptions {
  /** id di STAGE_PRESETS oppure `tpl:<id>` per un modello */
  preset: string;
  title: string;
  event: string;
  date: string;
  shape: StageShape;
  width: number;
  depth: number;
  height: number;
  wings: number;
  fohDistance: number;
}

const clamp = (v: number, min: number, max: number, fallback: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

/** progetto di partenza per un preset (palco vuoto o modello completo) */
export function presetProject(preset: string): Project {
  if (preset.startsWith('tpl:')) {
    const p = buildTemplate(preset.slice(4));
    if (p) return p;
  }
  const p = createProject('');
  const sp = STAGE_PRESETS.find((x) => x.id === preset);
  p.scenes[0].stage = defaultStage(sp?.stage);
  return p;
}

/** valori iniziali del modulo per un preset */
export function presetDefaults(
  preset: string,
): Pick<NewProjectOptions, 'shape' | 'width' | 'depth' | 'height' | 'wings' | 'fohDistance'> {
  const s = presetProject(preset).scenes[0].stage;
  return {
    shape: s.shape,
    width: s.width,
    depth: s.depth,
    height: s.height,
    wings: s.wings,
    fohDistance: s.fohDistance,
  };
}

/** costruisce il progetto con titolo, evento e misure scelte nel wizard */
export function buildNewProject(o: NewProjectOptions): Project {
  const p = presetProject(o.preset);
  const d = presetDefaults(o.preset);
  p.meta.title = o.title.trim();
  if (o.event.trim()) p.meta.event = o.event.trim();
  if (o.date) p.meta.date = o.date;
  const s = p.scenes[0];
  s.stage = {
    ...s.stage,
    shape: SHAPES.includes(o.shape) ? o.shape : d.shape,
    width: clamp(o.width, 1, 100, d.width),
    depth: clamp(o.depth, 1, 100, d.depth),
    height: clamp(o.height, 0, 10, d.height),
    wings: clamp(o.wings, 0, 20, d.wings),
    fohDistance: clamp(o.fohDistance, 0, 200, d.fohDistance),
  };
  return p;
}

export const TEMPLATE_PRESETS = TEMPLATES.map((tp) => ({
  id: `tpl:${tp.id}`,
  it: tp.it,
  en: tp.en,
}));
