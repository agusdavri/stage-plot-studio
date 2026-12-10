/**
 * Renderer SVG puro (stringa) della scena: usato dall'editor (per i simboli),
 * dagli export SVG/PNG/PDF e dal viewer HTML autonomo.
 */
import { glyphPrims, type Prim } from '../library/glyphs';
import { objectName, resolveItem, type CategoryId, type Lang, type LibraryItem } from '../library';
import { isObjectVisible, objectBounds, polylineLength, stageOutline, supportHeight } from '../model/ops';
import type { LayerId, Project, Scene, SceneObject } from '../model/schema';
import { FLAT_STYLE, TIER_ORDER, tierStyle, visualTier, type TierStyle, type VisualTier } from './tier';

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
    stage: '#f4f4f6',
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
    stage: '#252528',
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
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  let deg = (a * 180) / Math.PI;
  if (deg > 90 || deg < -90) deg += 180;
  return (
    `<g stroke="${color}" stroke-width="0.015" fill="none">` +
    (offset
      ? `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(ax + nx * 0.15)}" y2="${f2(ay + ny * 0.15)}" stroke-opacity="0.5"/><line x1="${f2(x2)}" y1="${f2(y2)}" x2="${f2(bx + nx * 0.15)}" y2="${f2(by + ny * 0.15)}" stroke-opacity="0.5"/>`
      : '') +
    `<line x1="${f2(ax)}" y1="${f2(ay)}" x2="${f2(bx)}" y2="${f2(by)}"/>` +
    `<line x1="${f2(ax - tx)}" y1="${f2(ay - ty)}" x2="${f2(ax + tx)}" y2="${f2(ay + ty)}"/>` +
    `<line x1="${f2(bx - tx)}" y1="${f2(by - ty)}" x2="${f2(bx + tx)}" y2="${f2(by + ty)}"/></g>` +
    `<text x="${f2(mx)}" y="${f2(my)}" transform="rotate(${f2(deg)} ${f2(mx)} ${f2(my)}) translate(0 ${f2(-size * 0.6)})" font-size="${f2(size)}" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, Menlo, monospace" paint-order="stroke" stroke="${'#0000'}">${esc(label)}</text>`
  );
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
  // quinte
  if (s.wings > 0) {
    out += `<rect x="${f2(-hw - s.wings)}" y="0" width="${f2(s.wings)}" height="${f2(s.depth)}" fill="${hexWithAlpha(pal.muted, 0.08)}" stroke="${pal.muted}" stroke-width="0.012" stroke-dasharray="0.1 0.08"/>`;
    out += `<rect x="${f2(hw)}" y="0" width="${f2(s.wings)}" height="${f2(s.depth)}" fill="${hexWithAlpha(pal.muted, 0.08)}" stroke="${pal.muted}" stroke-width="0.012" stroke-dasharray="0.1 0.08"/>`;
  }
  out += `<polygon points="${outline.map((p) => `${f2(p.x)},${f2(p.y)}`).join(' ')}" fill="${s.color || pal.stage}" stroke="${pal.stageStroke}" stroke-width="${opts.hierarchy ? 0.028 : 0.04}"${opts.hierarchy ? ' stroke-opacity="0.6"' : ''} stroke-linejoin="round"/>`;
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
  const frontY = Math.max(...outline.map((p) => p.y)) + s.pit;
  const audience = opts.audienceLabel ?? (opts.lang === 'en' ? 'AUDIENCE' : 'PUBBLICO');
  out += `<g fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif" font-size="0.28" font-weight="600" letter-spacing="0.08">`;
  out += `<text x="0" y="${f2(frontY + 0.75)}" text-anchor="middle">▼ ${esc(audience)} ▼</text>`;
  out += `<text x="0" y="-0.25" text-anchor="middle" font-size="0.2">${opts.lang === 'en' ? 'UPSTAGE' : 'FONDO PALCO'}</text>`;
  out += `<text x="${f2(-hw - s.wings - 0.2)}" y="${f2(s.depth / 2)}" text-anchor="middle" font-size="0.2" transform="rotate(-90 ${f2(-hw - s.wings - 0.2)} ${f2(s.depth / 2)})">${opts.lang === 'en' ? 'STAGE RIGHT' : 'LATO DESTRO (SR)'}</text>`;
  out += `<text x="${f2(hw + s.wings + 0.2)}" y="${f2(s.depth / 2)}" text-anchor="middle" font-size="0.2" transform="rotate(90 ${f2(hw + s.wings + 0.2)} ${f2(s.depth / 2)})">${opts.lang === 'en' ? 'STAGE LEFT' : 'LATO SINISTRO (SL)'}</text>`;
  out += `</g>`;
  if (opts.dimensions) {
    out += dimensionSvg(-hw, 0, hw, 0, fmtM(s.width), pal.ink, -0.6);
    out += dimensionSvg(-hw, 0, -hw, s.depth, fmtM(s.depth), pal.ink, 0.6 + s.wings);
    if (s.height > 0)
      out += `<text x="${f2(hw - 0.15)}" y="${f2(s.depth - 0.2)}" font-size="0.2" text-anchor="end" fill="${pal.muted}" font-family="JetBrains Mono, Menlo, monospace">h ${fmtM(s.height)}</text>`;
  }
  void project;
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
    s += `<text x="${f2(cx + 0.3)}" y="${f2(cy)}" font-size="0.16" dominant-baseline="central" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${esc(name.length > 34 ? name.slice(0, 33) + '…' : name)}</text>`;
  });
  return s;
}

export function objectLabelSvg(
  o: SceneObject,
  pal: Palette,
  lang: Lang,
  project: Project,
  chNums?: number[],
  badges = true,
  tier: VisualTier = 'fg',
  style: TierStyle = FLAT_STYLE,
): string {
  const name = objectName(o, lang, project);
  const b = objectBounds(o);
  let s = '';
  const shape = resolveItem(o.type, project)?.shape;
  // aree (tappeti, zone, pedane): etichetta discreta nell'angolo in alto a sinistra,
  // così non si sovrappone a quella degli oggetti appoggiati sopra
  if (shape === 'zone' || shape === 'riser') {
    const fz = Math.max(0.12, Math.min(0.18, Math.min(o.w, o.d) * 0.12));
    if (!name) return '';
    return `<text x="${f2(b.minX + fz * 0.6)}" y="${f2(b.minY + fz * 1.3)}" font-size="${f2(fz)}" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="600" paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(fz * 0.25)}">${esc(name)}</text>`;
  }
  // elementi lunghi e sottili (americane, LED wall, schermi): etichetta all'estremo sinistro, sopra
  if (Math.max(b.maxX - b.minX, b.maxY - b.minY) > 5 * Math.max(0.05, Math.min(b.maxX - b.minX, b.maxY - b.minY))) {
    const fz = 0.17;
    if (!name) return '';
    return `<text x="${f2(b.minX)}" y="${f2(b.minY - fz * 0.45)}" font-size="${f2(fz)}" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="600" paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(fz * 0.25)}">${esc(name)}</text>`;
  }
  const fs = Math.max(0.14, Math.min(0.22, Math.max(o.w, o.d) * 0.18)) * style.label;
  // contesto e sfondo: etichetta più piccola e in grigio; primo piano in inchiostro pieno (AA)
  const ink = tier === 'fg' || style === FLAT_STYLE ? pal.ink : pal.muted;
  let y = b.maxY + fs * 0.9;
  const sub: string[] = [];
  if (o.person?.name && o.person.instrument) sub.push(o.person.instrument);
  if (o.mixNumber) sub.push(o.mixNumber);
  if (badges && chNums?.length) sub.push(`Ch ${compressRanges(chNums)}`);
  if (o.model && !name.includes(o.model)) sub.push(o.model);
  if (name)
    s += `<text x="${f2(o.x)}" y="${f2(y)}" font-size="${f2(fs)}" text-anchor="middle" fill="${ink}" font-family="Inter, Helvetica, Arial, sans-serif" font-weight="${tier === 'fg' ? 600 : 500}" paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(fs * 0.25)}">${esc(name)}</text>`;
  if (sub.length) {
    y += fs * 1.05;
    s += `<text x="${f2(o.x)}" y="${f2(y)}" font-size="${f2(fs * 0.82)}" text-anchor="middle" fill="${pal.muted}" font-family="JetBrains Mono, Menlo, monospace" paint-order="stroke" stroke="${pal.bg}" stroke-width="${f2(fs * 0.2)}">${esc(sub.join(' · '))}</text>`;
  }
  return s;
}

export function objectSvg(o: SceneObject, pal: Palette, project: Project, style: TierStyle = FLAT_STYLE): string {
  const op = style.opacity < 1 ? ` opacity="${style.opacity}"` : '';
  return `<g transform="translate(${f2(o.x)} ${f2(o.y)}) rotate(${f2(o.rotation)})"${op}>${objectSymbolSvg(o, pal, project, style.stroke)}</g>`;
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
  for (const o of risers) {
    body += objectSvg(o, pal, project, tiers.get(o.id)!.style);
    body += `<text x="${f2(o.x + o.w / 2 - 0.08)}" y="${f2(o.y - o.d / 2 + 0.2)}" font-size="0.15" text-anchor="end" fill="${pal.muted}" font-family="JetBrains Mono, Menlo, monospace">${fmtM(o.w)}×${fmtM(o.d)} h${Math.round((o.z + o.h) * 100)}</text>`;
  }
  for (const o of items) body += objectSvg(o, pal, project, tiers.get(o.id)!.style);
  if (opts.labels)
    for (const o of items) {
      const t = tiers.get(o.id)!;
      body += objectLabelSvg(o, pal, opts.lang, project, chMap.get(o.id), opts.channelBadges, t.tier, t.style);
    }
  for (const o of notes) body += annotationSvg(o, pal, opts.lang, project, scene);
  const title = opts.title
    ? `<text x="${f2(bounds.minX + 0.3)}" y="${f2(bounds.minY - titleH + 0.55)}" font-size="0.4" font-weight="700" fill="${pal.ink}" font-family="Inter, Helvetica, Arial, sans-serif">${esc(opts.title)}</text>`
    : '';
  const w = Math.round(vbW * opts.scale);
  const h = Math.round(vbH * opts.scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(bounds.minX)} ${f2(bounds.minY - titleH)} ${f2(vbW)} ${f2(vbH)}" width="${w}" height="${h}"><rect x="${f2(bounds.minX)}" y="${f2(bounds.minY - titleH)}" width="${f2(vbW)}" height="${f2(vbH)}" fill="${pal.bg}"/>${title}${body}</svg>`;
  return { svg, width: w, height: h, bounds };
}

// ------------------------------------------------------------- viste frontale / laterale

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
  if (opts.labels)
    for (const o of sorted) {
      const item = resolveItem(o.type, project);
      if (item?.shape === 'zone' || o.type.startsWith('riser')) continue;
      const [a, b] = span(o);
      const name = objectName(o, opts.lang, project);
      const t = tiers.get(o.id)!;
      body += `<text x="${f2((a + b) / 2)}" y="${f2(-(H(o) + o.h) - 0.12)}" font-size="${f2(0.15 * t.style.label)}" text-anchor="middle" fill="${t.tier === 'fg' || !opts.hierarchy ? pal.ink : pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif" paint-order="stroke" stroke="${pal.bg}" stroke-width="0.04">${esc(name)}</text>`;
    }
  if (opts.dimensions) {
    if (view === 'front') body += dimensionSvg(-s.width / 2, 0, s.width / 2, 0, fmtM(s.width), pal.ink, 0.5);
    else body += dimensionSvg(0, 0, s.depth, 0, fmtM(s.depth), pal.ink, 0.5);
    body += dimensionSvg(
      view === 'front' ? s.width / 2 + 0.3 : -0.3,
      0,
      view === 'front' ? s.width / 2 + 0.3 : -0.3,
      -s.height,
      fmtM(s.height),
      pal.ink,
      0,
    );
  }
  const lab =
    view === 'front'
      ? opts.lang === 'en'
        ? 'FRONT VIEW (from audience)'
        : 'VISTA FRONTALE (dal pubblico)'
      : opts.lang === 'en'
        ? 'SIDE VIEW (from stage left)'
        : 'VISTA LATERALE (da lato sinistro)';
  body += `<text x="${f2(vbX + 0.3)}" y="${f2(vbY + 0.4)}" font-size="0.22" font-weight="700" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${lab}</text>`;
  if (view === 'side')
    body += `<text x="${f2(vbX + vbW - 0.3)}" y="${f2(-0.15)}" font-size="0.18" text-anchor="end" fill="${pal.muted}" font-family="Inter, Helvetica, Arial, sans-serif">${opts.lang === 'en' ? 'AUDIENCE →' : 'PUBBLICO →'}</text>`;
  const w = Math.round(vbW * opts.scale);
  const h = Math.round(vbH * opts.scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(vbX)} ${f2(vbY)} ${f2(vbW)} ${f2(vbH)}" width="${w}" height="${h}"><rect x="${f2(vbX)}" y="${f2(vbY)}" width="${f2(vbW)}" height="${f2(vbH)}" fill="${pal.bg}"/>${body}</svg>`;
  return { svg, width: w, height: h };
}
