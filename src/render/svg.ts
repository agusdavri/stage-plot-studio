/**
 * Renderer SVG puro (stringa) della scena: usato dall'editor (per i simboli),
 * dagli export SVG/PNG/PDF e dal viewer HTML autonomo.
 */
import { underlaySvg, richLightPools, richShadow, richStageOver, richStageUnder } from './rich';
import { glyphPrims, type Prim } from '../library/glyphs';
import { objectName, resolveItem, type CategoryId, type Lang, type LibraryItem } from '../library';
import { isObjectVisible, objectBounds, polylineLength, stageOutline, supportHeight } from '../model/ops';
import type { LabelSettings, LayerId, Project, Scene, SceneObject } from '../model/schema';
import { FLAT_STYLE, TIER_ORDER, tierStyle, visualTier, type TierStyle, type VisualTier } from './tier';
import { layoutLabels, textWidth, type LabelBox, type Obstacle, type Rect } from './labels';

export type Theme = 'light' | 'dark';

export interface Palette {
  bg: string;
  ink: string;
  muted: string;
  stage: string;
  stageStroke: string;
  grid: string;
  gridMajor: string;
  objFill: string;
  accent: string;
  layers: Record<LayerId, string>;
  /** tinte per famiglia di strumenti (stesso livello backline, colori diversi) */
  cats: Partial<Record<CategoryId, string>>;
}

export const PALETTES: Record<Theme, Palette> = {
  light: {
    bg: '#ffffff',
    ink: '#111827',
    muted: '#6b7280',
    stage: '#f3f1ec',
    stageStroke: '#3a3a3f',
    grid: '#ececef',
    gridMajor: '#dcdce0',
    objFill: '#ffffff',
    accent: '#d97706',
    layers: {
      stage: '#374151',
      audio: '#1d4ed8',
      lights: '#b45309',
      video: '#6d28d9',
      backline: '#334155',
      safety: '#15803d',
      power: '#b91c1c',
      cables: '#0e7490',
      notes: '#4b5563',
    },
    cats: {
      guitars: '#c2410c',
      drums: '#be185d',
      percussion: '#7e22ce',
      keys: '#0f766e',
      orchestra: '#a16207',
      electronic: '#4338ca',
    },
  },
  dark: {
    bg: '#1a1a1c',
    ink: '#ececf0',
    muted: '#a1a1a8',
    stage: '#2b2a2c',
    stageStroke: '#8e8e95',
    grid: '#232326',
    gridMajor: '#2e2e32',
    objFill: '#1e1e20',
    accent: '#f59e0b',
    layers: {
      stage: '#cbd5e1',
      audio: '#60a5fa',
      lights: '#fbbf24',
      video: '#a78bfa',
      backline: '#cbd5e1',
      safety: '#4ade80',
      power: '#f87171',
      cables: '#22d3ee',
      notes: '#9ca3af',
    },
    cats: {
      guitars: '#fb923c',
      drums: '#f472b6',
      percussion: '#c084fc',
      keys: '#2dd4bf',
      orchestra: '#e0b973',
      electronic: '#818cf8',
    },
  },
};

/** colore predefinito di un elemento di catalogo (tinta di famiglia o del livello) */
export function itemColor(item: LibraryItem, pal: Palette, layer: LayerId = item.layer): string {
  if (item.color) return item.color;
  if (layer === item.layer && pal.cats[item.cat]) return pal.cats[item.cat]!;
  return pal.layers[layer];
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const f2 = (n: number) => (Math.round(n * 1000) / 1000).toString();

/** opacità dei toni di riempimento dei simboli */
export const GLYPH_TONES = { soft: 0.14, mid: 0.34, strong: 0.62 } as const;

export function primsToSvg(prims: Prim[], stroke: string, bg: string, sw: number): string {
  const fillOf = (f?: string) =>
    f === 'soft' || f === 'mid' || f === 'strong'
      ? hexWithAlpha(stroke, GLYPH_TONES[f])
      : f === 'solid'
        ? stroke
        : f === 'bg'
          ? bg
          : 'none';
  const st = (p: { sw?: number; dash?: boolean }) =>
    (p.sw === 0 ? ' stroke="none"' : p.sw !== undefined && p.sw !== 1 ? ` stroke-width="${f2(sw * p.sw)}"` : '') +
    (p.dash ? ` stroke-dasharray="${f2(sw * 4)} ${f2(sw * 3)}"` : '');
  let s = '';
  for (const p of prims) {
    switch (p.t) {
      case 'rect':
        s += `<rect x="${f2(p.x)}" y="${f2(p.y)}" width="${f2(p.w)}" height="${f2(p.h)}"${p.rx ? ` rx="${f2(p.rx)}"` : ''} fill="${fillOf(p.f)}"${st(p)}/>`;
        break;
      case 'circle':
        s += `<circle cx="${f2(p.cx)}" cy="${f2(p.cy)}" r="${f2(Math.max(p.r, 0.001))}" fill="${fillOf(p.f)}"${st(p)}/>`;
        break;
      case 'ellipse':
        s += `<ellipse cx="${f2(p.cx)}" cy="${f2(p.cy)}" rx="${f2(p.rx)}" ry="${f2(p.ry)}" fill="${fillOf(p.f)}"${st(p)}/>`;
        break;
      case 'line':
        s += `<line x1="${f2(p.x1)}" y1="${f2(p.y1)}" x2="${f2(p.x2)}" y2="${f2(p.y2)}"${st(p)}/>`;
        break;
      case 'poly': {
        const pts = [];
        for (let i = 0; i < p.pts.length; i += 2) pts.push(`${f2(p.pts[i])},${f2(p.pts[i + 1])}`);
        s += `<${p.closed === false ? 'polyline' : 'polygon'} points="${pts.join(' ')}" fill="${p.closed === false ? 'none' : fillOf(p.f)}"${st(p)}/>`;
        break;
      }
      case 'text':
        s += `<text x="${f2(p.x)}" y="${f2(p.y)}" font-size="${f2(p.size)}" text-anchor="middle" dominant-baseline="central" fill="${stroke}" stroke="none" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="600">${esc(p.s)}</text>`;
        break;
    }
  }
  return s;
}

export function hexWithAlpha(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function objectColor(o: SceneObject, pal: Palette, project?: Project): string {
  if (o.color) return o.color;
  const item = resolveItem(o.type, project);
  return item ? itemColor(item, pal, o.layer) : pal.layers[o.layer];
}

/** SVG del simbolo di un oggetto, centrato sull'origine, non ruotato */
export function objectSymbolSvg(o: SceneObject, pal: Palette, project?: Project, strokeK = 1): string {
  const item = resolveItem(o.type, project);
  const color = objectColor(o, pal, project);
  const sw = Math.max(0.008, Math.min(0.022, Math.min(o.w, o.d) * 0.035)) * strokeK;
  const prims = glyphPrims(item?.glyph ?? 'box', o.w, o.d);
  return `<g stroke="${color}" stroke-width="${f2(sw)}" stroke-linejoin="round" stroke-linecap="round">${primsToSvg(prims, color, pal.bg, sw)}</g>`;
}

export function compressRanges(nums: number[]): string {
  const s = [...new Set(nums)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(j > i + 1 ? `${s[i]}–${s[j]}` : j === i + 1 ? `${s[i]},${s[j]}` : `${s[i]}`);
    i = j;
  }
  return out.join(',');
}

export interface PlanOptions {
  theme: Theme;
  lang: Lang;
  grid: boolean;
  labels: boolean;
  channelBadges: boolean;
  dimensions: boolean;
  layers?: Partial<Record<LayerId, boolean>>;
  margin: number;
  /** pixel per metro per width/height */
  scale: number;
  title?: string;
  /** gerarchia visiva a tre piani (primo piano, contesto, sfondo) */
  hierarchy: boolean;
  /** oggetti sempre al 100% (selezionati, in trascinamento) */
  active?: string[];
  /** escludi gli oggetti (solo palco), utile per l'editor */
  stageOnly?: boolean;
  audienceLabel?: string;
  frontLabel?: string;
  /** titolo dentro le viste frontale e laterale (il PDF lo mette fuori dal disegno) */
  viewTitle?: boolean;
  /** resa per lo schermo: assito, luce e ombre (editor e PNG, mai nel PDF) */
  rich?: boolean;
}

export const DEFAULT_PLAN_OPTIONS: PlanOptions = {
  theme: 'light',
  lang: 'it',
  grid: true,
  labels: true,
  channelBadges: true,
  dimensions: true,
  hierarchy: true,
  margin: 1.5,
  scale: 60,
};

export function sceneBounds(scene: Scene, includeObjects = true) {
  const pts = stageOutline(scene);
  let minX = Math.min(...pts.map((p) => p.x)) - scene.stage.wings;
  let maxX = Math.max(...pts.map((p) => p.x)) + scene.stage.wings;
  let minY = Math.min(...pts.map((p) => p.y));
  let maxY = Math.max(...pts.map((p) => p.y)) + scene.stage.pit + 1.2;
  if (includeObjects)
    for (const o of scene.objects) {
      if (o.hidden) continue;
      const b = objectBounds(o);
      minX = Math.min(minX, b.minX);
      maxX = Math.max(maxX, b.maxX);
      minY = Math.min(minY, b.minY);
      maxY = Math.max(maxY, b.maxY);
      if (o.points)
        for (const p of o.points) {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        }
    }
  return { minX, maxX, minY, maxY };
}

function arrowHead(x1: number, y1: number, x2: number, y2: number, size: number, color: string): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p1 = [x2 - size * Math.cos(a - 0.4), y2 - size * Math.sin(a - 0.4)];
  const p2 = [x2 - size * Math.cos(a + 0.4), y2 - size * Math.sin(a + 0.4)];
  return `<polygon points="${f2(x2)},${f2(y2)} ${f2(p1[0])},${f2(p1[1])} ${f2(p2[0])},${f2(p2[1])}" fill="${color}" stroke="none"/>`;
}

export function dimensionSvg(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  color: string,
  offset = 0,
  size = 0.22,
  opts: { t?: number; halo?: string } = {},
): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a) * offset;
  const ny = Math.cos(a) * offset;
  const ax = x1 + nx;
  const ay = y1 + ny;
  const bx = x2 + nx;
  const by = y2 + ny;
  const tick = 0.12;
  const tx = Math.cos(a + Math.PI / 4) * tick;
  const ty = Math.sin(a + Math.PI / 4) * tick;
  const pt = opts.t ?? 0.5;
  const mx = ax + (bx - ax) * pt;
  const my = ay + (by - ay) * pt;
  let deg = (a * 180) / Math.PI;
  // testo sempre leggibile: le quote verticali si leggono dal basso (come le scritte dei lati)
  if (deg > 89.99 || deg < -90.01) deg += 180;
  if (deg > 180) deg -= 360;
  return (
    `<g stroke="${color}" stroke-width="0.015" fill="none">` +
    (offset
      ? `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(ax + nx * 0.15)}" y2="${f2(ay + ny * 0.15)}" stroke-opacity="0.5"/><line x1="${f2(x2)}" y1="${f2(y2)}" x2="${f2(bx + nx * 0.15)}" y2="${f2(by + ny * 0.15)}" stroke-opacity="0.5"/>`
      : '') +
    `<line x1="${f2(ax)}" y1="${f2(ay)}" x2="${f2(bx)}" y2="${f2(by)}"/>` +
    `<line x1="${f2(ax - tx)}" y1="${f2(ay - ty)}" x2="${f2(ax + tx)}" y2="${f2(ay + ty)}"/>` +
    `<line x1="${f2(bx - tx)}" y1="${f2(by - ty)}" x2="${f2(bx + tx)}" y2="${f2(by + ty)}"/></g>` +
    `<text x="${f2(mx)}" y="${f2(my)}" transform="rotate(${f2(deg)} ${f2(mx)} ${f2(my)}) translate(0 ${f2(-size * 0.6)})" font-size="${f2(size)}" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, Menlo, monospace" paint-order="stroke" stroke="${opts.halo ?? '#0000'}" stroke-width="${f2(opts.halo ? size * 0.3 : 0)}" stroke-linejoin="round">${esc(label)}</text>`
  );
}

/**
 * Rettangolo (allineato agli assi) occupato dal testo di una quota orizzontale o verticale
 * disegnata da dimensionSvg con offset 0, nel punto t del segmento.
 */
export function dimensionTextRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  size: number,
  t: number,
): Rect {
  const mx = x1 + (x2 - x1) * t;
  const my = y1 + (y2 - y1) * t;
  const w = label.length * size * 0.62;
  if (Math.abs(x2 - x1) >= Math.abs(y2 - y1))
    return { minX: mx - w / 2, maxX: mx + w / 2, minY: my - size * 1.45, maxY: my - size * 0.1 };
  // verticale: il testo ruotato di -90° si sposta verso sinistra
  return { minX: mx - size * 1.45, maxX: mx - size * 0.1, minY: my - w / 2, maxY: my + w / 2 };
}

/**
 * Punto lungo la quota dove il suo testo copre meno simboli ed etichette:
 * prova il centro e poi posizioni via via più laterali, restando dentro il segmento.
 */
export function dimensionTextT(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  size: number,
  obstacles: Rect[],
): number {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const half = (label.length * size * 0.62) / 2 / Math.max(len, 1e-6);
  const lo = Math.min(0.5, half + 0.02);
  const hi = 1 - lo;
  const cands = [0.5, 0.38, 0.62, 0.26, 0.74, 0.14, 0.86].map((t) => Math.min(hi, Math.max(lo, t)));
  let best = 0.5;
  let bestCost = Infinity;
  for (const t of cands) {
    const r = dimensionTextRect(x1, y1, x2, y2, label, size, t);
    let cost = Math.abs(t - 0.5) * 0.01; // a parità, il centro
    for (const o of obstacles) {
      const ox = Math.min(r.maxX, o.maxX) - Math.max(r.minX, o.minX);
      const oy = Math.min(r.maxY, o.maxY) - Math.max(r.minY, o.minY);
      if (ox > 0 && oy > 0) cost += ox * oy;
    }
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      best = t;
    }
  }
  return best;
}

export const fmtM = (m: number) =>
  `${(Math.round(m * 100) / 100).toLocaleString('it-IT', { maximumFractionDigits: 2 })} m`;

/** sfondo: griglia + palco (quinte, fondale, proscenio, buca, scale, moduli) */
export function stageSvg(
  project: Project,
  scene: Scene,
  opts: PlanOptions,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
): string {
  const pal = PALETTES[opts.theme];
  const s = scene.stage;
  let out = '';
  if (opts.grid && scene.grid.visible) {
    const g = scene.grid.size;
    let lines = '';
    let major = '';
    const x0 = Math.floor(bounds.minX / g) * g;
    const y0 = Math.floor(bounds.minY / g) * g;
    for (let x = x0; x <= bounds.maxX + 1e-6; x += g) {
      const isMajor = Math.abs(x - Math.round(x)) < 1e-6;
      const seg = `M${f2(x)} ${f2(bounds.minY)}V${f2(bounds.maxY)}`;
      if (isMajor) major += seg;
      else lines += seg;
    }
    for (let y = y0; y <= bounds.maxY + 1e-6; y += g) {
      const isMajor = Math.abs(y - Math.round(y)) < 1e-6;
      const seg = `M${f2(bounds.minX)} ${f2(y)}H${f2(bounds.maxX)}`;
      if (isMajor) major += seg;
      else lines += seg;
    }
    out += `<path d="${lines}" stroke="${pal.grid}" stroke-width="0.01" fill="none"/><path d="${major}" stroke="${pal.gridMajor}" stroke-width="0.015" fill="none"/>`;
  }
  const outline = stageOutline(scene);
  const hw = s.width / 2;
  const dark = opts.theme === 'dark';
  if (opts.rich) out += richStageUnder(scene, outline, dark);
  // quinte
  if (s.wings > 0) {
    out += `<rect x="${f2(-hw - s.wings)}" y="0" width="${f2(s.wings)}" height="${f2(s.depth)}" fill="${hexWithAlpha(pal.muted, 0.08)}" stroke="${pal.muted}" stroke-width="0.012" stroke-dasharray="0.1 0.08"/>`;
    out += `<rect x="${f2(hw)}" y="0" width="${f2(s.wings)}" height="${f2(s.depth)}" fill="${hexWithAlpha(pal.muted, 0.08)}" stroke="${pal.muted}" stroke-width="0.012" stroke-dasharray="0.1 0.08"/>`;
  }
  out += `<polygon points="${outline.map((p) => `${f2(p.x)},${f2(p.y)}`).join(' ')}" fill="${s.color || pal.stage}" stroke="${pal.stageStroke}" stroke-width="${opts.hierarchy ? 0.028 : 0.04}"${opts.hierarchy ? ' stroke-opacity="0.6"' : ''} stroke-linejoin="round"/>`;
  if (opts.rich) out += richStageOver(scene, outline, dark);
  if (s.shape === 'modular') {
    let m = '';
    for (let x = -hw + s.moduleW; x < hw - 1e-6; x += s.moduleW) m += `M${f2(x)} 0V${f2(s.depth)}`;
    for (let y = s.moduleD; y < s.depth - 1e-6; y += s.moduleD) m += `M${f2(-hw)} ${f2(y)}H${f2(hw)}`;
    out += `<path d="${m}" stroke="${pal.muted}" stroke-width="0.012" fill="none"/>`;
  }
  if (s.backdrop)
    out += `<line x1="${f2(-hw)}" y1="0.08" x2="${f2(hw)}" y2="0.08" stroke="${pal.ink}" stroke-width="0.06"/>`;
  if (s.proscenium > 0)
    out += `<line x1="${f2(-hw)}" y1="${f2(s.depth - s.proscenium)}" x2="${f2(hw)}" y2="${f2(s.depth - s.proscenium)}" stroke="${pal.muted}" stroke-width="0.02" stroke-dasharray="0.25 0.12"/>`;
  if (s.pit > 0)
    out += `<rect x="${f2(-hw + 0.5)}" y="${f2(s.depth)}" width="${f2(s.width - 1)}" height="${f2(s.pit)}" fill="${hexWithAlpha(pal.muted, 0.15)}" stroke="${pal.muted}" stroke-width="0.015" stroke-dasharray="0.15 0.1"/><text x="0" y="${f2(s.depth + s.pit / 2)}" font-size="0.25" text-anchor="middle" dominant-baseline="central" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${opts.lang === 'en' ? 'PIT' : 'BUCA'}</text>`;
  const stairW = 1;
  const stairD = Math.max(0.6, s.height * 1.4);
  const stairs = (x: number) =>
    `<g stroke="${pal.muted}" stroke-width="0.015" fill="${hexWithAlpha(pal.muted, 0.08)}"><rect x="${f2(x)}" y="${f2(s.depth)}" width="${stairW}" height="${f2(stairD)}"/>${Array.from({ length: Math.max(2, Math.round(stairD / 0.3)) - 1 }, (_, i) => `<line x1="${f2(x)}" x2="${f2(x + stairW)}" y1="${f2(s.depth + ((i + 1) * stairD) / Math.max(2, Math.round(stairD / 0.3)))}" y2="${f2(s.depth + ((i + 1) * stairD) / Math.max(2, Math.round(stairD / 0.3)))}"/>`).join('')}</g>`;
  if (s.height > 0.15) {
    if (s.stairs === 'left' || s.stairs === 'both') out += stairs(-hw + 0.2);
    if (s.stairs === 'right' || s.stairs === 'both') out += stairs(hw - 0.2 - stairW);
  }
  if (s.ramp)
    out += `<rect x="${f2(hw + s.wings)}" y="${f2(0.3)}" width="${f2(Math.max(1, s.height * 4))}" height="1.4" fill="${hexWithAlpha(pal.muted, 0.08)}" stroke="${pal.muted}" stroke-width="0.015"/><text x="${f2(hw + s.wings + Math.max(1, s.height * 4) / 2)}" y="1" font-size="0.2" text-anchor="middle" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${opts.lang === 'en' ? 'RAMP' : 'RAMPA'}</text>`;
  // etichette fronte/pubblico
  const audience = opts.audienceLabel ?? (opts.lang === 'en' ? 'AUDIENCE' : 'PUBBLICO');
  const ann = stageAnnotations(scene, opts.lang);
  out += `<g fill="${pal.muted}" font-family="${SANS}" font-size="0.28" font-weight="600" letter-spacing="${STAGE_TRACKING}">`;
  const au = ann.audience;
  out += `<text x="0" y="${f2(au.y)}" text-anchor="middle">${esc(audience)}</text>`;
  // frecce disegnate (il carattere ▼ manca nei font standard del PDF)
  const tri = (cx: number) =>
    `<polygon points="${f2(cx - 0.1)},${f2(au.y - 0.19)} ${f2(cx + 0.1)},${f2(au.y - 0.19)} ${f2(cx)},${f2(au.y - 0.02)}"/>`;
  const aw = spacedWidth(audience, 0.28);
  out += tri(-aw / 2 - 0.25) + tri(aw / 2 + 0.25);
  out += `<text x="0" y="${f2(ann.upstage.y)}" text-anchor="middle" font-size="0.2">${esc(ann.upstage.text)}</text>`;
  out += `<text x="${f2(ann.sr.x)}" y="${f2(ann.sr.y)}" text-anchor="middle" font-size="0.2" transform="rotate(-90 ${f2(ann.sr.x)} ${f2(ann.sr.y)})">${esc(ann.sr.text)}</text>`;
  out += `<text x="${f2(ann.sl.x)}" y="${f2(ann.sl.y)}" text-anchor="middle" font-size="0.2" transform="rotate(90 ${f2(ann.sl.x)} ${f2(ann.sl.y)})">${esc(ann.sl.text)}</text>`;
  out += `</g>`;
  if (opts.dimensions) {
    out += dimensionSvg(-hw, 0, hw, 0, fmtM(s.width), pal.ink, -ann.dimW.offset);
    out += dimensionSvg(-hw, 0, -hw, s.depth, fmtM(s.depth), pal.ink, ann.dimD.offset);
    if (s.height > 0)
      out += `<text x="${f2(hw - 0.15)}" y="${f2(s.depth - 0.2)}" font-size="0.2" text-anchor="end" fill="${pal.muted}" font-family="${MONO}">h ${fmtM(s.height)}</text>`;
  }
  void project;
  return out;
}

/**
 * Posizione dei testi fissi attorno al palco: scritte dei lati, fondo palco, pubblico e
 * quote di larghezza e profondità. Unica fonte per il disegno (`stageSvg`) e per gli
 * ostacoli delle etichette (`planFixedObstacles`): dall'esterno del palco verso fuori
 * vengono quinta, scritta del lato, linea di quota e numero della quota, così quota e
 * scritte non si sovrappongono mai (anche con quinte larghe o palchi poco profondi).
 */
/** spaziatura delle lettere dei testi fissi del palco (m) */
const STAGE_TRACKING = 0.08;
/** larghezza di un testo fisso del palco, compresa la spaziatura delle lettere */
const spacedWidth = (text: string, size: number) => textWidth(text, size) * 1.08 + text.length * STAGE_TRACKING;

export function stageAnnotations(scene: Scene, lang: Lang) {
  const s = scene.stage;
  const hw = s.width / 2;
  const en = lang === 'en';
  const frontY = Math.max(...stageOutline(scene).map((p) => p.y)) + s.pit;
  const SIDE_FS = 0.2;
  const DIM_FS = 0.22;
  const edgeL = -hw - s.wings;
  const edgeR = hw + s.wings;
  // scritta del lato: dal bordo +0,2 a +0,36 (altezza delle maiuscole ~0,72 em)
  const sideGap = 0.2;
  const sideBase = sideGap + SIDE_FS * 0.72;
  // quota: linea oltre la scritta, numero ancora più fuori
  const dimLine = sideBase + 0.3;
  const dimText = dimLine + DIM_FS * 0.6;
  const srText = en ? 'STAGE RIGHT' : 'LATO DESTRO (SR)';
  const slText = en ? 'STAGE LEFT' : 'LATO SINISTRO (SL)';
  const upText = en ? 'UPSTAGE' : 'FONDO PALCO';
  const audText = en ? 'AUDIENCE' : 'PUBBLICO';
  const sideLen = spacedWidth(srText, SIDE_FS);
  const slLen = spacedWidth(slText, SIDE_FS);
  const upW = spacedWidth(upText, SIDE_FS);
  const audW = spacedWidth(audText, 0.28);
  const depthLabel = textWidth(fmtM(s.depth), DIM_FS, 'mono') * 1.1;
  const widthLabel = textWidth(fmtM(s.width), DIM_FS, 'mono') * 1.1;
  const upY = -0.25;
  const audY = frontY + 0.75;
  const r = (minX: number, minY: number, maxX: number, maxY: number): Rect => ({ minX, minY, maxX, maxY });
  // larghezza: sopra il palco, oltre la scritta "fondo palco"
  const dimWOffset = Math.max(0.6, -upY + SIDE_FS + 0.15);
  const cy = s.depth / 2;
  return {
    sr: { x: edgeL - sideGap, y: cy, text: srText },
    sl: { x: edgeR + sideGap, y: cy, text: slText },
    upstage: { y: upY, text: upText },
    audience: { y: audY, text: audText },
    dimD: { offset: s.wings + dimLine },
    dimW: { offset: dimWOffset },
    rects: {
      sr: r(edgeL - sideBase - 0.03, cy - sideLen / 2, edgeL - sideGap + 0.03, cy + sideLen / 2),
      sl: r(edgeR + sideGap - 0.03, cy - slLen / 2, edgeR + sideBase + 0.03, cy + slLen / 2),
      upstage: r(-upW / 2, upY - 0.2, upW / 2, upY + 0.04),
      audience: r(-audW / 2 - 0.4, audY - 0.3, audW / 2 + 0.4, audY + 0.06),
      dimDText: r(edgeL - dimText - DIM_FS * 0.85, cy - depthLabel / 2, edgeL - dimText + 0.02, cy + depthLabel / 2),
      dimDLine: r(edgeL - dimLine - 0.04, 0, edgeL - dimLine + 0.04, s.depth),
      dimWText: r(
        -widthLabel / 2,
        -dimWOffset - DIM_FS * 0.6 - DIM_FS * 0.85,
        widthLabel / 2,
        -dimWOffset - DIM_FS * 0.6 + 0.02,
      ),
      dimWLine: r(-hw, -dimWOffset - 0.04, hw, -dimWOffset + 0.04),
    } as Record<string, Rect>,
  };
}

/**
 * Testi fissi della pianta (pubblico, fondo palco, lati, altezza, legenda) come ostacoli
 * per le etichette: le etichette non li coprono.
 */
export function planFixedObstacles(scene: Scene, lang: Lang): Obstacle[] {
  const s = scene.stage;
  const hw = s.width / 2;
  const out: Obstacle[] = [];
  const add = (id: string, cx: number, cy: number, w: number, h: number) =>
    out.push({
      id: `stage:${id}`,
      rect: { minX: cx - w / 2, minY: cy - h / 2, maxX: cx + w / 2, maxY: cy + h / 2 },
      weight: 1,
    });
  const ann = stageAnnotations(scene, lang);
  for (const [id, r] of Object.entries(ann.rects)) out.push({ id: `stage:${id}`, rect: r, weight: 1 });
  if (s.height > 0) add('height', hw - 0.15 - 0.35, s.depth - 0.27, 0.75, 0.24);
  for (const o of scene.objects) {
    if (o.kind !== 'legend' || !isObjectVisible(scene, o)) continue;
    const types = new Set<string>();
    for (const x of scene.objects) if (x.kind === 'item' && isObjectVisible(scene, x)) types.add(x.type);
    const cols = Math.max(1, Math.floor(o.w / 2.6));
    const h = Math.max(o.d, Math.ceil(Math.min(40, types.size) / cols) * 0.42 + 0.6);
    out.push({
      id: `${o.id}:legend`,
      rect: { minX: o.x - o.w / 2, minY: o.y - o.d / 2, maxX: o.x + o.w / 2, maxY: o.y - o.d / 2 + h },
      weight: 2,
    });
  }
  return out;
}

export function channelNumbersByObject(scene: Scene): Map<string, number[]> {
  const m = new Map<string, number[]>();
  scene.channels.forEach((c, i) => {
    if (!c.objectId) return;
    m.set(c.objectId, [...(m.get(c.objectId) ?? []), i + 1]);
  });
  return m;
}

/** annotazioni (testo, frecce, quote, callout, cavi, legenda) */
export function annotationSvg(o: SceneObject, pal: Palette, lang: Lang, project: Project, scene: Scene): string {
  const color = o.color || pal.layers[o.layer] || pal.ink;
  switch (o.kind) {
    case 'text':
      return `<text x="${f2(o.x)}" y="${f2(o.y)}" font-size="${f2(o.fontSize ?? 0.35)}" text-anchor="middle" dominant-baseline="central" fill="${o.color || pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="500" transform="rotate(${f2(o.rotation)} ${f2(o.x)} ${f2(o.y)})">${esc(o.text ?? '')}</text>`;
    case 'arrow': {
      const pts = o.points ?? [];
      if (pts.length < 2) return '';
      const a = pts[pts.length - 2];
      const b = pts[pts.length - 1];
      const label = o.text
        ? `<text x="${f2((pts[0].x + b.x) / 2)}" y="${f2((pts[0].y + b.y) / 2 - 0.25)}" font-size="0.28" text-anchor="middle" fill="${color}" font-weight="700" font-family="Inter, Helvetica, Arial, sans-serif">${esc(o.text)}</text>`
        : '';
      return `<g stroke="${color}" stroke-width="0.04" fill="none"><polyline points="${pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join(' ')}"/></g>${arrowHead(a.x, a.y, b.x, b.y, 0.3, color)}${label}`;
    }
    case 'dimension': {
      const pts = o.points ?? [];
      if (pts.length < 2) return '';
      return dimensionSvg(
        pts[0].x,
        pts[0].y,
        pts[1].x,
        pts[1].y,
        o.text || fmtM(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        color,
        0,
        0.24,
      );
    }
    case 'callout': {
      const t = o.points?.[0];
      const leader = t
        ? `<line x1="${f2(o.x)}" y1="${f2(o.y)}" x2="${f2(t.x)}" y2="${f2(t.y)}" stroke="${color}" stroke-width="0.025"/><circle cx="${f2(t.x)}" cy="${f2(t.y)}" r="0.06" fill="${color}"/>`
        : '';
      const lines = (o.text ?? '').split('\n');
      const fs = o.fontSize ?? 0.3;
      return `${leader}<rect x="${f2(o.x - o.w / 2)}" y="${f2(o.y - o.d / 2)}" width="${f2(o.w)}" height="${f2(o.d)}" rx="0.06" fill="${pal.bg}" stroke="${color}" stroke-width="0.025"/>${lines.map((l, i) => `<text x="${f2(o.x)}" y="${f2(o.y - ((lines.length - 1) * fs * 1.2) / 2 + i * fs * 1.2)}" font-size="${f2(fs)}" text-anchor="middle" dominant-baseline="central" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${esc(l)}</text>`).join('')}`;
    }
    case 'cable': {
      const pts = o.points ?? [];
      if (pts.length < 2) return '';
      const len = polylineLength(pts);
      const mid = pts[Math.floor((pts.length - 1) / 2)];
      const nxt = pts[Math.floor((pts.length - 1) / 2) + 1];
      return `<polyline points="${pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="0.035" stroke-dasharray="0.18 0.07" stroke-linejoin="round"/>${pts.map((p) => `<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="0.05" fill="${color}"/>`).join('')}<text x="${f2((mid.x + nxt.x) / 2)}" y="${f2((mid.y + nxt.y) / 2 - 0.12)}" font-size="0.17" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, Menlo, monospace">${esc((o.cableType ?? '') + ' ' + fmtM(len))}</text>`;
    }
    case 'legend':
      return legendSvg(o, pal, lang, project, scene);
    default:
      return '';
  }
}

/** accorcia un testo con "…" perché stia nella larghezza data (stima per sans) */
export function fitText(text: string, maxW: number, size: number): string {
  if (textWidth(text, size) <= maxW) return text;
  let t = text;
  while (t.length > 1 && textWidth(t + '…', size) > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

export function legendSvg(o: SceneObject, pal: Palette, lang: Lang, project: Project, scene: Scene): string {
  const types = new Map<string, SceneObject>();
  for (const x of scene.objects)
    if (x.kind === 'item' && !x.hidden && isObjectVisible(scene, x) && !types.has(x.type)) types.set(x.type, x);
  const entries = [...types.values()].slice(0, 40);
  const rowH = 0.42;
  const cols = Math.max(1, Math.floor(o.w / 2.6));
  const rows = Math.ceil(entries.length / cols);
  const h = Math.max(o.d, rows * rowH + 0.6);
  const x0 = o.x - o.w / 2;
  const y0 = o.y - o.d / 2;
  let s = `<rect x="${f2(x0)}" y="${f2(y0)}" width="${f2(o.w)}" height="${f2(h)}" fill="${pal.bg}" stroke="${pal.ink}" stroke-width="0.02"/>`;
  s += `<text x="${f2(x0 + 0.15)}" y="${f2(y0 + 0.3)}" font-size="0.22" font-weight="700" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${lang === 'en' ? 'LEGEND' : 'LEGENDA'}</text>`;
  entries.forEach((e, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const cx = x0 + 0.35 + c * (o.w / cols);
    const cy = y0 + 0.65 + r * rowH;
    const k = 0.3 / Math.max(e.w, e.d);
    const sym = objectSymbolSvg({ ...e, w: e.w * k, d: e.d * k }, pal, project);
    s += `<g transform="translate(${f2(cx)} ${f2(cy)})">${sym}</g>`;
    const item = resolveItem(e.type, project);
    const name = item ? (lang === 'en' ? item.en : item.it) : e.type;
    s += `<text x="${f2(cx + 0.3)}" y="${f2(cy)}" font-size="0.16" dominant-baseline="central" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${esc(fitText(name, o.w / cols - 0.45, 0.16))}</text>`;
  });
  return s;
}

/** contenuto di un'etichetta: nome, riga secondaria e stile secondo forma e piano */
interface LabelContent {
  o: SceneObject;
  kind: 'area' | 'long' | 'text';
  name: string;
  /** canali / mix, in grigio dopo il nome sulla stessa riga */
  sub: string;
  fs: number;
  tier: VisualTier;
  flat: boolean;
}

const SANS = 'Inter, -apple-system, Helvetica, Arial, sans-serif';
const MONO = 'JetBrains Mono, Menlo, monospace';

function clip(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

/** corpo delle etichette degli oggetti (m) in primo piano; contesto e sfondo più piccoli */
export const LABEL_FS = 0.14;

function labelContent(
  o: SceneObject,
  lang: Lang,
  project: Project,
  chNums: number[] | undefined,
  badges: boolean,
  tier: VisualTier,
  style: TierStyle,
  scale = 1,
): LabelContent | undefined {
  const name = clip(objectName(o, lang, project), 28);
  const b = objectBounds(o);
  const shape = resolveItem(o.type, project)?.shape;
  const flat = style === FLAT_STYLE;
  if (shape === 'zone' || shape === 'riser') {
    if (!name) return undefined;
    const fs = Math.max(0.11, Math.min(0.15, Math.min(o.w, o.d) * 0.1)) * scale;
    return { o, kind: 'area', name, sub: '', fs, tier, flat };
  }
  const bw = b.maxX - b.minX;
  const bd = b.maxY - b.minY;
  if (shape === 'truss' || Math.max(bw, bd) > 5 * Math.max(0.05, Math.min(bw, bd))) {
    if (!name) return undefined;
    return { o, kind: 'long', name, sub: '', fs: 0.13 * scale, tier, flat };
  }
  // una riga sola: nome e, in grigio, il mix. I canali stanno nella lista canali (ripeterli qui
  // era ridondante); modello e strumento restano in Proprietà e legenda.
  const sub: string[] = [];
  void chNums;
  void badges;
  // mix solo se breve (numero o sigla): un nome lungo come "Side fill L/R" ripeterebbe il nome
  if (o.mixNumber && o.mixNumber.length <= 4) sub.push(`Mix ${o.mixNumber}`);
  if (!name && !sub.length) return undefined;
  return { o, kind: 'text', name, sub: sub.join(' '), fs: LABEL_FS * style.label * scale, tier, flat };
}

export const DEFAULT_LABEL_SETTINGS: LabelSettings = {
  show: true,
  scale: 1,
  box: false,
  font: 'sans',
  layout: 'below',
};

/** famiglie dei tre caratteri delle etichette (nel PDF: Helvetica, Times, Courier) */
const LABEL_FONTS: Record<LabelSettings['font'], { family: string; pdf: string; w: 'sans' | 'mono'; k: number }> = {
  sans: { family: SANS, pdf: 'helvetica', w: 'sans', k: 1 },
  serif: { family: 'Georgia, "Times New Roman", Times, serif', pdf: 'times', w: 'sans', k: 0.97 },
  mono: { family: MONO, pdf: 'courier', w: 'mono', k: 1 },
};

/** misure dell'etichetta a una riga: nome + spazio + mix (+ margini del riquadro) */
function textLabelMetrics(c: LabelContent, ls: LabelSettings) {
  const f = LABEL_FONTS[ls.font];
  const subFs = c.fs * 0.86;
  const gap = c.name && c.sub ? c.fs * 0.4 : 0;
  const nameW = c.name ? textWidth(c.name, c.fs, f.w) * f.k : 0;
  const subW = c.sub ? textWidth(c.sub, subFs, 'mono') : 0;
  const padX = ls.box ? c.fs * 0.35 : 0;
  const padY = ls.box ? c.fs * 0.12 : 0;
  return { subFs, gap, nameW, padX, padY, w: nameW + gap + subW + 2 * padX, h: c.fs * 1.22 + 2 * padY };
}

/** sagoma (4 vertici) di un oggetto ruotato, o undefined se è allineato agli assi */
function rotatedPoly(o: SceneObject) {
  const r = ((o.rotation % 90) + 90) % 90;
  if (r < 1 || r > 89 || o.points?.length) return undefined;
  const a = (o.rotation * Math.PI) / 180;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const x = (sx * o.w) / 2;
    const y = (sy * o.d) / 2;
    return { x: o.x + x * c - y * sn, y: o.y + x * sn + y * c };
  });
}

/** peso di un oggetto come ostacolo per le etichette */
function obstacleWeight(o: SceneObject, project: Project, tier: VisualTier | undefined): number {
  if (o.kind === 'cable') return 0;
  if (o.kind === 'arrow' || o.kind === 'dimension') return 0.3;
  if (o.kind !== 'item') return 1;
  const shape = resolveItem(o.type, project)?.shape;
  if (shape === 'zone' || shape === 'riser' || shape === 'truss' || o.type.startsWith('riser')) return 0;
  if (tier === 'bg') return 0.15;
  // grandi superfici di contesto (regia, postazioni): si può scrivere sopra, con moderazione
  if (tier === 'ctx') return o.w * o.d > 8 ? 0.25 : 0.6;
  return 1;
}

/**
 * Etichette di tutti gli oggetti della pianta, disposte senza sovrapporsi fra loro né
 * coprire i simboli degli altri oggetti (vedi `layoutLabels`). Le aree (tappeti, pedane,
 * zone) tengono l'etichetta nell'angolo in alto a sinistra, gli elementi lunghi (americane,
 * schermi) sopra l'estremo sinistro: gli altri le evitano.
 */
export function planLabelsSvg(
  objs: SceneObject[],
  obstacles: SceneObject[],
  pal: Palette,
  lang: Lang,
  project: Project,
  chMap: Map<string, number[]>,
  badges: boolean,
  tiers: Map<string, { tier: VisualTier; style: TierStyle }>,
  view?: Rect,
  extraObstacles: Obstacle[] = [],
  stage?: Rect,
  ls: LabelSettings = project.settings?.labels ?? DEFAULT_LABEL_SETTINGS,
): string {
  if (!ls.show) return '';
  const font = LABEL_FONTS[ls.font];
  const contents: LabelContent[] = [];
  for (const o of objs) {
    const t = tiers.get(o.id) ?? { tier: 'fg' as VisualTier, style: FLAT_STYLE };
    const c = labelContent(o, lang, project, chMap.get(o.id), badges, t.tier, t.style, ls.scale);
    if (c) contents.push(c);
  }
  const numbers =
    ls.layout === 'numbers' ? numberedObjects(contents.filter((c) => c.kind === 'text').map((c) => c.o)) : undefined;
  const boxes: LabelBox[] = contents.map((c) => {
    const b = objectBounds(c.o);
    if (c.kind === 'text') {
      const n = numbers?.get(c.o.id);
      const m = textLabelMetrics(c, ls);
      const d = c.fs * 1.35;
      return {
        id: c.o.id,
        anchor: b,
        w: n ? Math.max(d, textWidth(String(n), c.fs * 0.8) + c.fs * 0.6) : m.w,
        h: n ? d : m.h,
        priority: TIER_ORDER[c.tier],
        poly: rotatedPoly(c.o),
        prefer: ls.layout === 'side' ? 'side' : undefined,
      };
    }
    const w = textWidth(c.name, c.fs, font.w) * font.k;
    const h = c.fs * 1.2;
    const fixed =
      c.kind === 'area'
        ? { x: b.minX + c.fs * 0.5, y: b.minY + c.fs * 0.35 }
        : { x: b.minX, y: b.minY - h - c.fs * 0.15 };
    return { id: c.o.id, anchor: b, w, h, priority: 9, fixed };
  });
  const obs: Obstacle[] = [
    ...obstacles.map((o) => ({
      id: o.id,
      rect: objectBounds(o),
      weight: obstacleWeight(o, project, tiers.get(o.id)?.tier),
      poly: rotatedPoly(o),
    })),
    ...extraObstacles,
  ];
  // legenda dei numeri accanto al palco: un ostacolo anche lei
  const key =
    numbers && stage
      ? numberedKeyLayout(
          contents,
          numbers,
          stage,
          ls,
          lang,
          Math.max(stage.maxX, ...obstacles.map((o) => objectBounds(o).maxX)),
        )
      : undefined;
  if (key) obs.push({ id: 'labels:key', rect: key.rect, weight: 2 });
  const placements = layoutLabels(boxes, obs, { view, stage });
  let leaders = '';
  let texts = '';
  const fam = `font-family="${esc(font.family)}"`;
  contents.forEach((c, i) => {
    const p = placements[i];
    const dim = !c.flat && c.tier !== 'fg';
    const halo = `paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(c.fs * 0.32)}" stroke-linejoin="round"`;
    if (c.kind !== 'text') {
      texts += `<text x="${f2(p.x)}" y="${f2(p.y + c.fs * 0.92)}" font-size="${f2(c.fs)}" fill="${pal.muted}" ${fam} font-weight="500" ${halo}>${esc(c.name)}</text>`;
      return;
    }
    if (p.leader) {
      const { from, to } = p.leader;
      leaders += `<g class="lbl-leader" data-label="${esc(c.o.id)}" stroke="${pal.muted}" fill="${pal.muted}" opacity="${dim ? 0.5 : 0.8}"><line x1="${f2(from.x)}" y1="${f2(from.y)}" x2="${f2(to.x)}" y2="${f2(to.y)}" stroke-width="0.012" stroke-linecap="round"/><circle cx="${f2(from.x)}" cy="${f2(from.y)}" r="0.025" stroke="none"/></g>`;
    }
    const ink = dim ? pal.muted : pal.ink;
    const n = numbers?.get(c.o.id);
    let g = '';
    if (n) {
      // numero in un cerchio (o pillola per due cifre), legenda accanto al palco
      const r = p.h / 2;
      g += `<rect class="lbl-num" x="${f2(p.x)}" y="${f2(p.y)}" width="${f2(p.w)}" height="${f2(p.h)}" rx="${f2(r)}" fill="${pal.bg}" stroke="${ink}" stroke-width="${f2(c.fs * 0.07)}"/>`;
      g += `<text x="${f2(p.x + p.w / 2)}" y="${f2(p.y + r + c.fs * 0.29)}" font-size="${f2(c.fs * 0.8)}" text-anchor="middle" fill="${ink}" ${fam} font-weight="600">${n}</text>`;
    } else {
      const m = textLabelMetrics(c, ls);
      if (ls.box)
        g += `<rect x="${f2(p.x)}" y="${f2(p.y)}" width="${f2(p.w)}" height="${f2(p.h)}" rx="${f2(c.fs * 0.22)}" fill="${pal.bg}" fill-opacity="0.92" stroke="${pal.muted}" stroke-opacity="0.6" stroke-width="${f2(c.fs * 0.05)}"/>`;
      const base = p.y + m.padY + c.fs * 0.93;
      const tx = p.x + m.padX;
      const h = ls.box ? '' : halo;
      if (c.name)
        g += `<text x="${f2(tx)}" y="${f2(base)}" font-size="${f2(c.fs)}" fill="${ink}" ${fam} font-weight="${dim ? 500 : 600}" ${h}>${esc(c.name)}</text>`;
      if (c.sub)
        g += `<text x="${f2(tx + m.nameW + m.gap)}" y="${f2(base)}" font-size="${f2(m.subFs)}" fill="${pal.muted}" font-family="${MONO}" ${h}>${esc(c.sub)}</text>`;
    }
    texts += `<g data-label="${esc(c.o.id)}" data-box="${f2(p.x)} ${f2(p.y)} ${f2(p.w)} ${f2(p.h)}">${g}</g>`;
  });
  if (key) texts += key.svg(pal, fam);
  return `<g class="plan-labels" data-pdf-font="${font.pdf}">${leaders}${texts}</g>`;
}

/** numeri delle etichette: per file dal fondo verso il pubblico, poi da sinistra a destra */
export function numberedObjects(objs: SceneObject[]): Map<string, number> {
  const sorted = [...objs].sort(
    (a, b) => Math.round(a.y / 0.8) - Math.round(b.y / 0.8) || a.x - b.x || (a.id < b.id ? -1 : 1),
  );
  return new Map(sorted.map((o, i) => [o.id, i + 1]));
}

/** legenda dei numeri: colonna a destra del palco (quinte comprese) */
function numberedKeyLayout(
  contents: LabelContent[],
  numbers: Map<string, number>,
  stage: Rect,
  ls: LabelSettings,
  lang: Lang,
  rightmost = stage.maxX,
) {
  const fs = LABEL_FS * ls.scale;
  const font = LABEL_FONTS[ls.font];
  const rows = contents
    .filter((c) => numbers.has(c.o.id))
    .map((c) => ({ n: numbers.get(c.o.id)!, text: c.sub ? `${c.name} · ${c.sub}` : c.name }))
    .sort((a, b) => a.n - b.n);
  const rowH = fs * 1.45;
  const numW = fs * 1.6;
  const w = numW + Math.max(0, ...rows.map((r) => textWidth(r.text, fs, font.w) * font.k)) + fs;
  const title = lang === 'en' ? 'LEGEND' : 'LEGENDA';
  // a destra del palco e di tutto ciò che c'è accanto (legenda dei simboli, PA, regia)
  const x0 = Math.max(stage.maxX + 0.9, rightmost + 0.5);
  const y0 = stage.minY;
  const h = (rows.length + 1) * rowH + fs * 0.5;
  return {
    rect: { minX: x0 - 0.1, minY: y0 - 0.1, maxX: x0 + w, maxY: y0 + h },
    svg: (pal: Palette, fam: string) => {
      let s = `<g class="label-key"><text x="${f2(x0)}" y="${f2(y0 + fs)}" font-size="${f2(fs * 0.85)}" fill="${pal.muted}" ${fam} font-weight="600" letter-spacing="${f2(fs * 0.08)}">${title}</text>`;
      rows.forEach((r, i) => {
        const y = y0 + (i + 1) * rowH + fs;
        s += `<text x="${f2(x0 + numW - fs * 0.4)}" y="${f2(y)}" font-size="${f2(fs * 0.9)}" text-anchor="end" fill="${pal.ink}" ${fam} font-weight="600">${r.n}</text><text x="${f2(x0 + numW)}" y="${f2(y)}" font-size="${f2(fs)}" fill="${pal.ink}" ${fam}>${esc(r.text)}</text>`;
      });
      return s + '</g>';
    },
  };
}

/** spazio in più (m) a destra del palco per la legenda dei numeri, per allargare l'export */
export function numberedKeyExtent(
  project: Project,
  scene: Scene,
  lang: Lang,
): { maxX: number; maxY: number } | undefined {
  const ls = project.settings?.labels ?? DEFAULT_LABEL_SETTINGS;
  if (!ls.show || ls.layout !== 'numbers') return undefined;
  const items = scene.objects.filter((o) => o.kind === 'item' && isObjectVisible(scene, o));
  const contents = items
    .map((o) => labelContent(o, lang, project, undefined, false, 'fg', FLAT_STYLE, ls.scale))
    .filter((c): c is LabelContent => !!c && c.kind === 'text');
  if (!contents.length) return undefined;
  const all = scene.objects.filter((o) => isObjectVisible(scene, o));
  const stage = stageLabelArea(scene);
  const key = numberedKeyLayout(
    contents,
    numberedObjects(contents.map((c) => c.o)),
    stage,
    ls,
    lang,
    Math.max(stage.maxX, ...all.map((o) => objectBounds(o).maxX)),
  );
  return { maxX: key.rect.maxX, maxY: key.rect.maxY };
}

/** palco con le quinte: le etichette preferiscono restarci dentro */
export function stageLabelArea(scene: Scene): Rect {
  const pts = stageOutline(scene);
  return {
    minX: Math.min(...pts.map((p) => p.x)) - scene.stage.wings,
    maxX: Math.max(...pts.map((p) => p.x)) + scene.stage.wings,
    minY: Math.min(...pts.map((p) => p.y)),
    maxY: Math.max(...pts.map((p) => p.y)) + scene.stage.pit,
  };
}

export function objectSvg(
  o: SceneObject,
  pal: Palette,
  project: Project,
  style: TierStyle = FLAT_STYLE,
  under = '',
): string {
  const op = style.opacity < 1 ? ` opacity="${style.opacity}"` : '';
  return `<g transform="translate(${f2(o.x)} ${f2(o.y)}) rotate(${f2(o.rotation)})"${op}>${under}${objectSymbolSvg(o, pal, project, style.stroke)}</g>`;
}

/** piano visivo di ogni oggetto secondo le opzioni (gerarchia accesa/spenta, oggetti attivi) */
export function tiersFor(objs: SceneObject[], project: Project, opts: Pick<PlanOptions, 'hierarchy' | 'active'>) {
  const active = new Set(opts.active ?? []);
  const m = new Map<string, { tier: VisualTier; style: TierStyle }>();
  for (const o of objs) {
    const tier = opts.hierarchy ? visualTier(o, resolveItem(o.type, project), active.has(o.id)) : 'fg';
    m.set(o.id, { tier, style: tierStyle(tier, opts.hierarchy) });
  }
  return m;
}

/** ordina per piano (sfondo, contesto, primo piano) mantenendo l'ordine originale dentro ogni piano */
export function sortByTier<T extends SceneObject>(objs: T[], tiers: Map<string, { tier: VisualTier }>): T[] {
  return objs
    .map((o, i) => ({ o, i }))
    .sort((a, b) => TIER_ORDER[tiers.get(a.o.id)!.tier] - TIER_ORDER[tiers.get(b.o.id)!.tier] || a.i - b.i)
    .map((x) => x.o);
}

/** pianta completa come stringa SVG */
export function renderPlanSvg(project: Project, scene: Scene, partial: Partial<PlanOptions> = {}) {
  const opts: PlanOptions = { ...DEFAULT_PLAN_OPTIONS, ...partial };
  const pal = PALETTES[opts.theme];
  const raw = sceneBounds(scene);
  const keyExt = opts.labels ? numberedKeyExtent(project, scene, opts.lang) : undefined;
  if (keyExt) {
    raw.maxX = Math.max(raw.maxX, keyExt.maxX);
    raw.maxY = Math.max(raw.maxY, keyExt.maxY);
  }
  const m = opts.margin;
  const bounds = { minX: raw.minX - m, maxX: raw.maxX + m, minY: raw.minY - m, maxY: raw.maxY + m };
  const titleH = opts.title ? 0.9 : 0;
  const vbW = bounds.maxX - bounds.minX;
  const vbH = bounds.maxY - bounds.minY + titleH;
  const layerOn = (o: SceneObject) =>
    (opts.layers ? opts.layers[o.layer] !== false : true) && isObjectVisible(scene, o);
  const chMap = channelNumbersByObject(scene);
  let body = stageSvg(project, scene, opts, bounds);
  const visible = scene.objects.filter(layerOn);
  const dark = opts.theme === 'dark';
  if (opts.rich) body += underlaySvg(scene) + richLightPools(scene, visible, project, dark);
  const shadow = (o: SceneObject) => (opts.rich ? richShadow(o, project, dark) : '');
  const tiers = tiersFor(visible, project, opts);
  // pedane prima, poi oggetti per piano (sfondo, contesto, primo piano), poi annotazioni
  const risers = visible.filter((o) => o.kind === 'item' && o.type.startsWith('riser'));
  const items = sortByTier(
    visible.filter((o) => o.kind === 'item' && !o.type.startsWith('riser')),
    tiers,
  );
  const cables = visible.filter((o) => o.kind === 'cable');
  const notes = visible.filter((o) => o.kind !== 'item' && o.kind !== 'cable');
  for (const o of cables) {
    const op = tiers.get(o.id)!.style.opacity;
    body += `<g${op < 1 ? ` opacity="${op}"` : ''}>${annotationSvg(o, pal, opts.lang, project, scene)}</g>`;
  }
  const riserTags: Obstacle[] = [];
  for (const o of risers) {
    body += objectSvg(o, pal, project, tiers.get(o.id)!.style, shadow(o));
    const tag = `${fmtM(o.w)}×${fmtM(o.d)} h${Math.round((o.z + o.h) * 100)}`;
    const tx = o.x + o.w / 2 - 0.08;
    // in basso a destra: in alto a sinistra c'è il nome del tappeto o dell'area sopra la pedana
    const ty = o.y + o.d / 2 - 0.1;
    body += `<text x="${f2(tx)}" y="${f2(ty)}" font-size="0.15" text-anchor="end" fill="${pal.muted}" font-family="${MONO}">${tag}</text>`;
    const tw = textWidth(tag, 0.15, 'mono');
    riserTags.push({
      id: `${o.id}:tag`,
      rect: { minX: tx - tw, minY: ty - 0.14, maxX: tx, maxY: ty + 0.04 },
      weight: 1,
    });
  }
  for (const o of items) body += objectSvg(o, pal, project, tiers.get(o.id)!.style, shadow(o));
  // annotazioni sotto le etichette: le etichette le evitano, ma se si toccano resta leggibile il nome
  for (const o of notes) body += annotationSvg(o, pal, opts.lang, project, scene);
  if (opts.labels)
    body += planLabelsSvg(
      items,
      [...items, ...notes, ...cables],
      pal,
      opts.lang,
      project,
      chMap,
      opts.channelBadges,
      tiers,
      bounds,
      [...riserTags, ...planFixedObstacles(scene, opts.lang)],
      stageLabelArea(scene),
    );
  const title = opts.title
    ? `<text x="${f2(bounds.minX + 0.3)}" y="${f2(bounds.minY - titleH + 0.55)}" font-size="0.4" font-weight="700" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${esc(opts.title)}</text>`
    : '';
  const w = Math.round(vbW * opts.scale);
  const h = Math.round(vbH * opts.scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(bounds.minX)} ${f2(bounds.minY - titleH)} ${f2(vbW)} ${f2(vbH)}" width="${w}" height="${h}"><rect x="${f2(bounds.minX)}" y="${f2(bounds.minY - titleH)}" width="${f2(vbW)}" height="${f2(vbH)}" fill="${pal.bg}"/>${title}${body}</svg>`;
  return { svg, width: w, height: h, bounds };
}

// ------------------------------------------------------------- viste frontale / laterale

/**
 * Etichette delle viste frontale e laterale con lo stesso impaginatore della pianta: sopra
 * l'oggetto se c'è posto, altrimenti di lato o più in alto con una linea di richiamo. Aste,
 * microfoni e oggetti minuscoli non hanno etichetta (in elevazione si sovrappongono a chi li
 * usa e si leggono già in pianta); con la gerarchia accesa nemmeno lo sfondo.
 */
function elevationLabelsSvg(
  sorted: SceneObject[],
  tiers: Map<string, { tier: VisualTier; style: TierStyle }>,
  project: Project,
  opts: PlanOptions,
  pal: Palette,
  span: (o: SceneObject) => number[],
  H: (o: SceneObject) => number,
  vb: { vbX: number; vbY: number; vbW: number; vbH: number },
  dimHRect: Rect,
): string {
  const rectOf = (o: SceneObject): Rect => {
    const [a, b] = span(o);
    return { minX: a, maxX: b, minY: -(H(o) + o.h), maxY: -H(o) };
  };
  const labelled: { o: SceneObject; name: string; fs: number; tier: VisualTier }[] = [];
  const seen = new Set<string>();
  for (const o of sorted) {
    const item = resolveItem(o.type, project);
    const shape = item?.shape ?? 'box';
    if (shape === 'zone' || o.type.startsWith('riser')) continue;
    if (shape === 'mic' || shape === 'stand' || shape === 'tripod') continue;
    const t = tiers.get(o.id)!;
    if (opts.hierarchy && t.tier === 'bg') continue;
    const [a, b] = span(o);
    if (b - a < 0.2 && o.h < 0.25) continue;
    // il contesto piccolo (stagebox, DI, postazioni di servizio, side fill) si legge in pianta
    if (opts.hierarchy && t.tier === 'ctx' && (b - a) * o.h < 1.5) continue;
    const name = objectName(o, opts.lang, project);
    // stesso nome alla stessa quota (es. sei fari identici su un'americana): una etichetta sola
    const key = `${name}|${Math.round(H(o) * 2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    labelled.push({ o, name, fs: 0.2 * t.style.label, tier: t.tier });
  }
  const boxes: LabelBox[] = labelled.map((l) => ({
    id: l.o.id,
    anchor: rectOf(l.o),
    // margine sulla stima: in PDF il grassetto di Helvetica è più largo del semibold di Inter
    w: textWidth(l.name, l.fs) * 1.12 + l.fs * 0.4,
    h: l.fs * 1.5,
    priority: TIER_ORDER[l.tier],
    prefer: 'above',
  }));
  const obstacles: Obstacle[] = sorted.map((o) => {
    const t = tiers.get(o.id)!.tier;
    const shape = resolveItem(o.type, project)?.shape;
    const weight = shape === 'zone' || o.type.startsWith('riser') ? 0 : t === 'bg' ? 0.15 : t === 'ctx' ? 0.5 : 1;
    return { id: o.id, rect: rectOf(o), weight };
  });
  // scala delle altezze a sinistra e titolo in alto
  obstacles.push({ id: 'scale', rect: { minX: vb.vbX, maxX: vb.vbX + 1, minY: vb.vbY, maxY: 0.2 }, weight: 1 });
  obstacles.push({
    id: 'title',
    rect: { minX: vb.vbX, maxX: vb.vbX + 4.5, minY: vb.vbY, maxY: vb.vbY + 0.6 },
    weight: 1,
  });
  // quota dell'altezza del palco (a destra in frontale, a sinistra in laterale)
  obstacles.push({ id: 'dimH', rect: dimHRect, weight: 1 });
  const view = { minX: vb.vbX, minY: vb.vbY, maxX: vb.vbX + vb.vbW, maxY: 0 };
  const placed = layoutLabels(boxes, obstacles, { view });
  let leaders = '';
  let texts = '';
  labelled.forEach((l, i) => {
    const p = placed[i];
    const ink = l.tier === 'fg' || !opts.hierarchy ? pal.ink : pal.muted;
    if (p.leader)
      leaders += `<line x1="${f2(p.leader.from.x)}" y1="${f2(p.leader.from.y)}" x2="${f2(p.leader.to.x)}" y2="${f2(p.leader.to.y)}" stroke="${pal.muted}" stroke-width="0.012" stroke-opacity="0.8"/><circle cx="${f2(p.leader.from.x)}" cy="${f2(p.leader.from.y)}" r="0.03" fill="${pal.muted}"/>`;
    texts += `<text x="${f2(p.x + p.w / 2)}" y="${f2(p.y + p.h * 0.7)}" font-size="${f2(l.fs)}" text-anchor="middle" fill="${ink}" font-family="${SANS}" font-weight="${l.tier === 'fg' ? 600 : 500}" paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(l.fs * 0.28)}" stroke-linejoin="round">${esc(l.name)}</text>`;
  });
  return `<g class="elev-labels">${leaders}${texts}</g>`;
}

export function renderElevationSvg(
  project: Project,
  scene: Scene,
  view: 'front' | 'side',
  partial: Partial<PlanOptions> = {},
) {
  const opts: PlanOptions = { ...DEFAULT_PLAN_OPTIONS, ...partial };
  const pal = PALETTES[opts.theme];
  const s = scene.stage;
  const layerOn = (o: SceneObject) =>
    (opts.layers ? opts.layers[o.layer] !== false : true) && isObjectVisible(scene, o) && o.kind === 'item';
  const objs = scene.objects.filter(layerOn);
  // asse orizzontale: front = x (vista dal pubblico, SR a sinistra → specchio: il pubblico vede x crescente a destra)
  // side = y (fondo a sinistra, pubblico a destra)
  const H = (o: SceneObject) => s.height + supportHeight(scene, o) + o.z;
  const span = (o: SceneObject) => {
    const b = objectBounds(o);
    return view === 'front' ? [b.minX, b.maxX] : [b.minY, b.maxY];
  };
  const depthKey = (o: SceneObject) => (view === 'front' ? o.y : -o.x);
  const tiers = tiersFor(objs, project, opts);
  // per piano (sfondo, contesto, primo piano), poi dal fondo verso chi guarda
  const sorted = [...objs].sort(
    (a, b) => TIER_ORDER[tiers.get(a.id)!.tier] - TIER_ORDER[tiers.get(b.id)!.tier] || depthKey(a) - depthKey(b),
  );
  const hMin = view === 'front' ? -s.width / 2 - s.wings : 0;
  const hMax = view === 'front' ? s.width / 2 + s.wings : s.depth + (s.shape === 'thrust' ? s.thrustLength : 0) + 1.5;
  let minH = hMin;
  let maxH = hMax;
  let topZ = Math.max(4, s.height + 3);
  for (const o of objs) {
    const [a, b] = span(o);
    minH = Math.min(minH, a);
    maxH = Math.max(maxH, b);
    topZ = Math.max(topZ, H(o) + o.h + 0.5);
  }
  const m = opts.margin;
  const vbX = minH - m;
  const vbW = maxH - minH + 2 * m;
  const vbY = -topZ - m;
  const vbH = topZ + 2 * m;
  let body = '';
  // pavimento e palco
  body += `<line x1="${f2(vbX)}" y1="0" x2="${f2(vbX + vbW)}" y2="0" stroke="${pal.ink}" stroke-width="0.03"/>`;
  if (view === 'front') {
    body += `<rect x="${f2(-s.width / 2)}" y="${f2(-s.height)}" width="${f2(s.width)}" height="${f2(s.height)}" fill="${pal.stage}" stroke="${pal.stageStroke}" stroke-width="0.03"/>`;
    if (s.backdrop)
      body += `<rect x="${f2(-s.width / 2)}" y="${f2(-s.height - Math.max(4, topZ - s.height - 0.6))}" width="${f2(s.width)}" height="${f2(Math.max(4, topZ - s.height - 0.6))}" fill="${hexWithAlpha(pal.muted, 0.06)}" stroke="${pal.muted}" stroke-width="0.012" stroke-dasharray="0.15 0.1"/>`;
  } else {
    const len = s.depth + (s.shape === 'thrust' ? s.thrustLength : 0);
    body += `<rect x="0" y="${f2(-s.height)}" width="${f2(len)}" height="${f2(s.height)}" fill="${pal.stage}" stroke="${pal.stageStroke}" stroke-width="0.03"/>`;
  }
  // quote altezza (scala metrica verticale)
  for (let z = 0; z <= topZ; z += 1)
    body += `<line x1="${f2(vbX + 0.2)}" x2="${f2(vbX + 0.4)}" y1="${f2(-z)}" y2="${f2(-z)}" stroke="${pal.muted}" stroke-width="0.012"/><text x="${f2(vbX + 0.45)}" y="${f2(-z)}" font-size="0.16" dominant-baseline="central" fill="${pal.muted}" font-family="JetBrains Mono, Menlo, monospace">${z} m</text>`;
  for (const o of sorted) {
    const [a, b] = span(o);
    const base = H(o);
    const color = objectColor(o, pal, project);
    const item = resolveItem(o.type, project);
    const shape = item?.shape ?? 'box';
    const w = b - a;
    const cx = (a + b) / 2;
    const top = -(base + o.h);
    const fill = hexWithAlpha(color, 0.14);
    let piece = '';
    if (shape === 'person') {
      const hh = o.h;
      const r = 0.11;
      piece += `<g stroke="${color}" stroke-width="0.025" fill="${fill}"><circle cx="${f2(cx)}" cy="${f2(-(base + hh - r))}" r="${r}"/><rect x="${f2(cx - 0.2)}" y="${f2(-(base + hh - 2 * r - 0.03))}" width="0.4" height="${f2(hh * 0.4)}" rx="0.08"/><line x1="${f2(cx - 0.08)}" y1="${f2(-(base + hh * 0.48))}" x2="${f2(cx - 0.1)}" y2="${f2(-base)}"/><line x1="${f2(cx + 0.08)}" y1="${f2(-(base + hh * 0.48))}" x2="${f2(cx + 0.1)}" y2="${f2(-base)}"/></g>`;
    } else if (shape === 'mic' || shape === 'tripod' || shape === 'stand') {
      piece += `<g stroke="${color}" stroke-width="0.02" fill="none"><line x1="${f2(cx)}" y1="${f2(-base)}" x2="${f2(cx)}" y2="${f2(top)}"/><line x1="${f2(cx - 0.2)}" y1="${f2(-base)}" x2="${f2(cx)}" y2="${f2(-(base + 0.25))}"/><line x1="${f2(cx + 0.2)}" y1="${f2(-base)}" x2="${f2(cx)}" y2="${f2(-(base + 0.25))}"/>${shape === 'mic' ? `<circle cx="${f2(cx)}" cy="${f2(top)}" r="0.04" fill="${color}"/>` : ''}</g>`;
    } else if (shape === 'truss') {
      piece += `<rect x="${f2(a)}" y="${f2(top)}" width="${f2(w)}" height="${f2(o.h)}" fill="none" stroke="${color}" stroke-width="0.02"/>`;
      const n = Math.max(1, Math.round(Math.max(w, o.h) / Math.max(0.3, Math.min(w, o.h))));
      for (let i = 0; i < n; i++) {
        if (w >= o.h)
          piece += `<line x1="${f2(a + (w * i) / n)}" y1="${f2(top)}" x2="${f2(a + (w * (i + 1)) / n)}" y2="${f2(top + o.h)}" stroke="${color}" stroke-width="0.012"/>`;
        else
          piece += `<line x1="${f2(a)}" y1="${f2(top + (o.h * i) / n)}" x2="${f2(b)}" y2="${f2(top + (o.h * (i + 1)) / n)}" stroke="${color}" stroke-width="0.012"/>`;
      }
    } else if (shape === 'zone') {
      continue;
    } else if (shape === 'light') {
      piece += `<rect x="${f2(cx - Math.min(w, 0.4) / 2)}" y="${f2(top)}" width="${f2(Math.min(w, 0.4))}" height="${f2(o.h)}" rx="0.04" fill="${fill}" stroke="${color}" stroke-width="0.02"/><polygon points="${f2(cx - 0.12)},${f2(top + o.h)} ${f2(cx + 0.12)},${f2(top + o.h)} ${f2(cx + 0.5)},${f2(top + o.h + 0.9)} ${f2(cx - 0.5)},${f2(top + o.h + 0.9)}" fill="${hexWithAlpha(color, 0.06)}" stroke="none"/>`;
    } else {
      piece += `<rect x="${f2(a)}" y="${f2(top)}" width="${f2(w)}" height="${f2(Math.max(o.h, 0.02))}" rx="${shape === 'cyl' || shape === 'cymbal' ? 0.03 : 0.01}" fill="${fill}" stroke="${color}" stroke-width="0.02"/>`;
      if (shape === 'riser')
        piece += `<line x1="${f2(a)}" y1="${f2(top)}" x2="${f2(b)}" y2="${f2(-base)}" stroke="${color}" stroke-width="0.01" stroke-dasharray="0.08 0.06"/>`;
    }
    if (!piece) continue;
    const st = tiers.get(o.id)!.style;
    if (st.stroke !== 1)
      piece = piece.replace(
        /stroke-width="([\d.]+)"/g,
        (_m, v: string) => `stroke-width="${f2(parseFloat(v) * st.stroke)}"`,
      );
    body += st.opacity < 1 ? `<g opacity="${st.opacity}">${piece}</g>` : piece;
  }
  const dimX = view === 'front' ? s.width / 2 + 0.6 : -0.3;
  const dimHRect = { minX: dimX - 0.5, maxX: dimX + 0.1, minY: -s.height - 0.1, maxY: 0 };
  if (opts.labels)
    body += elevationLabelsSvg(sorted, tiers, project, opts, pal, span, H, { vbX, vbY, vbW, vbH }, dimHRect);
  if (opts.dimensions) {
    if (view === 'front') body += dimensionSvg(-s.width / 2, 0, s.width / 2, 0, fmtM(s.width), pal.ink, 0.5);
    else body += dimensionSvg(0, 0, s.depth, 0, fmtM(s.depth), pal.ink, 0.5);
    body += dimensionSvg(dimX, 0, dimX, -s.height, fmtM(s.height), pal.ink, 0);
  }
  const lab =
    view === 'front'
      ? opts.lang === 'en'
        ? 'FRONT VIEW (from audience)'
        : 'VISTA FRONTALE (dal pubblico)'
      : opts.lang === 'en'
        ? 'SIDE VIEW (from stage left)'
        : 'VISTA LATERALE (da lato sinistro)';
  if (opts.viewTitle !== false)
    body += `<text x="${f2(vbX + 0.3)}" y="${f2(vbY + 0.4)}" font-size="0.22" font-weight="700" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${lab}</text>`;
  if (view === 'side')
    body += `<text x="${f2(vbX + vbW - 0.3)}" y="${f2(-0.15)}" font-size="0.18" text-anchor="end" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${opts.lang === 'en' ? 'AUDIENCE →' : 'PUBBLICO →'}</text>`;
  const w = Math.round(vbW * opts.scale);
  const h = Math.round(vbH * opts.scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(vbX)} ${f2(vbY)} ${f2(vbW)} ${f2(vbH)}" width="${w}" height="${h}"><rect x="${f2(vbX)}" y="${f2(vbY)}" width="${f2(vbW)}" height="${f2(vbH)}" fill="${pal.bg}"/>${body}</svg>`;
  return { svg, width: w, height: h };
}
