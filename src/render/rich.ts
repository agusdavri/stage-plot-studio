/**
 * Resa "ricca" della pianta: assito, luce, ombre e pozze colorate sotto i proiettori.
 * Solo per lo schermo e per i PNG: PDF, SVG, DXF e viewer restano un disegno tecnico pulito.
 * Niente filtri SVG (lenti con centinaia di oggetti): ombre fatte di rettangoli sovrapposti.
 */
import { resolveItem } from '../library';
import type { Project, Scene, SceneObject } from '../model/schema';
import { lampColor } from '../library/lamp';

type Pt = { x: number; y: number };
const f = (n: number) => (Math.round(n * 1000) / 1000).toString();
const poly = (pts: Pt[], dy = 0) => pts.map((p) => `${f(p.x)},${f(p.y + dy)}`).join(' ');

/** sotto il palco: alone d'ombra, luce verso il pubblico e spessore del bordo (altezza del palco) */
export function richStageUnder(scene: Scene, outline: Pt[], dark: boolean): string {
  const h = scene.stage.height;
  const lip = Math.min(0.32, 0.05 + h * 0.16);
  const a = dark ? 0.2 : 0.045;
  let s = '';
  for (const w of [1.1, 0.7, 0.35])
    s += `<polygon points="${poly(outline, lip)}" fill="none" stroke="rgba(0,0,0,${a})" stroke-width="${w}" stroke-linejoin="round"/>`;
  const edge = dark ? '#0f0f11' : '#b9b4ab';
  s += `<polygon points="${poly(outline, lip)}" fill="${edge}" stroke="${edge}" stroke-width="0.03" stroke-linejoin="round"/>`;
  return s;
}

/** sopra il piano del palco: tavole, giunti dei pannelli e luce calda al centro */
export function richStageOver(scene: Scene, outline: Pt[], dark: boolean): string {
  const st = scene.stage;
  const minX = Math.min(...outline.map((p) => p.x));
  const maxX = Math.max(...outline.map((p) => p.x));
  const minY = Math.min(...outline.map((p) => p.y));
  const maxY = Math.max(...outline.map((p) => p.y));
  const w = maxX - minX;
  const h = maxY - minY;
  const seam = dark ? 'rgba(0,0,0,0.34)' : 'rgba(92,72,44,0.16)';
  const hi = dark ? 'rgba(255,240,220,0.035)' : 'rgba(150,112,64,0.05)';
  let alt = '';
  let lines = '';
  // pannelli 2×1 m sfalsati: scala reale, aiuta anche a leggere le distanze
  let row = 0;
  for (let y = minY; y < maxY - 1e-6; y += 1, row++) {
    const rh = Math.min(1, maxY - y);
    if (row) lines += `M${f(minX)} ${f(y)}H${f(maxX)}`;
    const off = row % 2 ? 1 : 0;
    let col = 0;
    for (let x = Math.ceil((minX - off) / 2) * 2 + off - 2; x < maxX; x += 2, col++) {
      if (x > minX + 1e-6) lines += `M${f(x)} ${f(y)}v${f(rh)}`;
      if ((col + row) % 2 === 0) alt += `<rect x="${f(x)}" y="${f(y)}" width="2" height="${f(rh)}"/>`;
    }
  }
  const glow = dark
    ? '<stop offset="0" stop-color="#ffd9a0" stop-opacity="0.17"/><stop offset="0.55" stop-color="#ffc48a" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.16"/>'
    : '<stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.2"/><stop offset="1" stop-color="#7a6a50" stop-opacity="0.07"/>';
  const box = `x="${f(minX)}" y="${f(minY)}" width="${f(w)}" height="${f(h)}"`;
  return (
    `<defs><clipPath id="rich-clip"><polygon points="${poly(outline)}"/></clipPath>` +
    `<radialGradient id="rich-glow" cx="0.5" cy="0.62" r="0.72">${glow}</radialGradient></defs>` +
    `<g clip-path="url(#rich-clip)" stroke="none">` +
    (st.color || st.shape === 'modular'
      ? ''
      : `<g fill="${hi}">${alt}</g><path d="${lines}" stroke="${seam}" stroke-width="0.014" fill="none"/>`) +
    `<rect ${box} fill="url(#rich-glow)"/></g>`
  );
}

/** planimetria della sala: sopra il piano del palco e sotto gli oggetti */
export function underlaySvg(scene: Scene): string {
  const u = scene.underlay;
  if (!u?.visible) return '';
  const h = u.w * u.ratio;
  return `<image href="${u.src}" x="${f(u.x - u.w / 2)}" y="${f(u.y - h / 2)}" width="${f(u.w)}" height="${f(h)}" opacity="${u.opacity}" preserveAspectRatio="none" style="pointer-events:none"/>`;
}

/** pozze di luce sotto i proiettori appesi, negli stessi colori dei fasci 3D */
export function richLightPools(scene: Scene, objs: SceneObject[], project: Project, dark: boolean): string {
  const colors = new Map<string, string>();
  let pools = '';
  for (const o of objs) {
    const item = resolveItem(o.type, project);
    if (item?.cat !== 'lights' || o.z < 1 || !/head|par|wash|spot|beam|fresnel|profile|led/.test(o.type)) continue;
    const c = lampColor(o.id, o.type);
    if (!colors.has(c)) colors.set(c, `rich-l${colors.size}`);
    // i proiettori puntano verso il centro del palco: la pozza cade un po' più in là
    const cy = o.y + (o.y < scene.stage.depth / 2 ? 1.1 : -1.1);
    const r = /spot|beam|profile/.test(o.type) ? 1.05 : 1.5;
    pools += `<ellipse cx="${f(o.x)}" cy="${f(cy)}" rx="${r}" ry="${f(r * 1.15)}" fill="url(#${colors.get(c)})"/>`;
  }
  if (!pools) return '';
  const a = dark ? 0.3 : 0.34;
  const defs = [...colors]
    .map(
      ([c, id]) =>
        `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="0.5" stop-color="${c}" stop-opacity="${f(a * 0.4)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
    )
    .join('');
  return `<defs>${defs}</defs><g stroke="none" style="pointer-events:none">${pools}</g>`;
}

/**
 * Ombra di appoggio di un oggetto, da mettere nel suo gruppo già ruotato. Cade sempre verso
 * il pubblico, qualunque sia la rotazione; più alto è l'oggetto, più l'ombra si stacca.
 */
export function richShadow(o: SceneObject, project: Project, dark: boolean): string {
  const shape = resolveItem(o.type, project)?.shape;
  if (o.z > 1.5 || o.h < 0.06 || shape === 'zone' || shape === 'truss') return '';
  const off = Math.min(0.1, 0.02 + o.h * 0.04);
  const r = (o.rotation * Math.PI) / 180;
  const dx = Math.sin(r) * off;
  const dy = Math.cos(r) * off;
  const a = dark ? 0.17 : 0.055;
  const round = Math.min(o.w, o.d) * (shape === 'person' || shape === 'mic' ? 0.5 : 0.18);
  let s = '';
  for (const g of [0.07, 0.035, 0])
    s += `<rect x="${f(-o.w / 2 - g + dx)}" y="${f(-o.d / 2 - g + dy)}" width="${f(o.w + 2 * g)}" height="${f(o.d + 2 * g)}" rx="${f(round + g)}"/>`;
  return `<g fill="rgba(0,0,0,${a})" stroke="none">${s}</g>`;
}

/**
 * Leggibilità a ogni zoom: da lontano le etichette crescono e restano solo le più utili
 * (persone, nomi scritti a mano, primo piano); da vicino tornano tutte alla misura di stampa.
 */
export function labelLod(zoom: number): { scale: number; level: 0 | 1 | 2 } {
  const want = 8.5 / (0.14 * zoom);
  if (want <= 1.1) return { scale: 1, level: 0 };
  if (want <= 1.5) return { scale: 1.35, level: 1 };
  if (want <= 2) return { scale: 1.75, level: 1 };
  return { scale: 2.3, level: 2 };
}
