/**
 * Kit di disegno dei simboli della pianta (primitive, aiuti geometrici, motivi).
 * I simboli stanno in glyphs.ts e nei file per famiglia in ./symbols/.
 *
 * Simboli vettoriali (vista dall'alto), generati in metri reali centrati
 * sull'origine dell'oggetto. +y = verso il pubblico (proscenio), -y = fondo.
 * Un solo set di primitive usato da editor, SVG/PNG/PDF e DXF.
 *
 * Stile: un colore per oggetto (quello del livello o dell'elemento) declinato
 * in toni: `soft` (corpo), `mid` (parti in rilievo), `strong` (dettagli scuri),
 * `solid` (pieno), `bg` (fori e superfici chiare). Contorno sottile e costante;
 * `sw` moltiplica lo spessore del tratto (0 = senza contorno).
 */
export type Fill = 'none' | 'soft' | 'mid' | 'strong' | 'solid' | 'bg';
interface Style {
  f?: Fill;
  dash?: boolean;
  /** moltiplicatore dello spessore del tratto; 0 = nessun contorno */
  sw?: number;
}
export type Prim =
  | ({ t: 'rect'; x: number; y: number; w: number; h: number; rx?: number } & Style)
  | ({ t: 'circle'; cx: number; cy: number; r: number } & Style)
  | ({ t: 'ellipse'; cx: number; cy: number; rx: number; ry: number } & Style)
  | ({ t: 'line'; x1: number; y1: number; x2: number; y2: number } & Style)
  | ({ t: 'poly'; pts: number[]; closed?: boolean } & Style)
  | { t: 'text'; x: number; y: number; s: string; size: number };

export type GlyphFn = (w: number, d: number) => Prim[];

/** tratto sottile per i dettagli */
export const TH = 0.55;

// ------------------------------------------------------------------ primitive
export const R = (x: number, y: number, w: number, h: number, f: Fill = 'soft', rx = 0, sw?: number): Prim => ({
  t: 'rect',
  x,
  y,
  w,
  h,
  f,
  rx,
  sw,
});
/** rettangolo centrato */
export const RC = (cx: number, cy: number, w: number, h: number, f: Fill = 'soft', rx = 0, sw?: number): Prim =>
  R(cx - w / 2, cy - h / 2, w, h, f, rx, sw);
export const C = (cx: number, cy: number, r: number, f: Fill = 'soft', sw?: number): Prim => ({
  t: 'circle',
  cx,
  cy,
  r: Math.max(r, 0.001),
  f,
  sw,
});
export const E = (cx: number, cy: number, rx: number, ry: number, f: Fill = 'soft', sw?: number): Prim => ({
  t: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  f,
  sw,
});
export const L = (x1: number, y1: number, x2: number, y2: number, sw?: number, dash = false): Prim => ({
  t: 'line',
  x1,
  y1,
  x2,
  y2,
  sw,
  dash,
});
export const P = (pts: number[], f: Fill = 'soft', closed = true, sw?: number): Prim => ({
  t: 'poly',
  pts,
  f,
  closed,
  sw,
});
export const PL = (pts: number[], sw?: number, dash = false): Prim => ({
  t: 'poly',
  pts,
  f: 'none',
  closed: false,
  sw,
  dash,
});

// ------------------------------------------------------------------ aiuti geometrici
/** pseudo-casuale deterministico in [0,1) */
export const rnd = (i: number, seed = 1) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** punti di un arco di ellisse (angoli in radianti, 0 = +x, senso orario su schermo) */
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 16): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  }
  return out;
}

/** curva di Bézier quadratica campionata */
export function qbez(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, n = 10): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    out.push(a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2);
  }
  return out;
}

/**
 * Sagoma simmetrica (cassa di chitarra, violino, liuto…) come unione di ellissi
 * impilate lungo y: per ogni quota la semilarghezza è la massima tra le ellissi.
 */
export function lobes(parts: { cy: number; rx: number; ry: number }[], cx = 0, n = 28): number[] {
  const top = Math.min(...parts.map((p) => p.cy - p.ry));
  const bot = Math.max(...parts.map((p) => p.cy + p.ry));
  const half = (y: number) => {
    let m = 0;
    for (const p of parts) {
      const k = (y - p.cy) / p.ry;
      if (Math.abs(k) < 1) m = Math.max(m, p.rx * Math.sqrt(1 - k * k));
    }
    return m;
  };
  const right: number[] = [];
  const left: number[] = [];
  for (let i = 0; i <= n; i++) {
    const y = top + ((bot - top) * i) / n;
    const h = half(y);
    right.push(cx + h, y);
    left.unshift(cx - h, y);
  }
  return [...right, ...left];
}

/** tubo di spessore variabile lungo una spezzata (sax, trombone, colli…) */
export function tube(center: number[], r0: number, r1: number): number[] {
  const n = center.length / 2;
  const L1: number[] = [];
  const L2: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const dx = center[b * 2] - center[a * 2];
    const dy = center[b * 2 + 1] - center[a * 2 + 1];
    const len = Math.hypot(dx, dy) || 1;
    const r = r0 + ((r1 - r0) * i) / Math.max(1, n - 1);
    const nx = -dy / len;
    const ny = dx / len;
    L1.push(center[i * 2] + nx * r, center[i * 2 + 1] + ny * r);
    L2.push(center[i * 2] - nx * r, center[i * 2 + 1] - ny * r);
  }
  const back: number[] = [];
  for (let i = L2.length - 2; i >= 0; i -= 2) back.push(L2[i], L2[i + 1]);
  return [...L1, ...back];
}

// ------------------------------------------------------------------ motivi ricorrenti
/** cono di altoparlante visto di fronte */
export const cone = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'mid'),
  C(cx, cy, r * 0.64, 'bg', TH),
  C(cx, cy, r * 0.3, 'strong', 0),
];
/** cono schiacciato, per il fronte di un mobile visto dall'alto */
export const coneFlat = (cx: number, cy: number, rx: number, ry: number): Prim[] => [
  E(cx, cy, rx, ry, 'bg', TH),
  E(cx, cy, rx * 0.42, ry * 0.42, 'strong', 0),
];
/** pelle di tamburo con cerchio e tiranti */
export function drumHead(cx: number, cy: number, r: number, f: Fill = 'soft', lugs = 8): Prim[] {
  const out: Prim[] = [C(cx, cy, r, f), C(cx, cy, r * 0.84, 'bg', TH)];
  if (r > 0.05)
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2 + Math.PI / lugs;
      out.push(C(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93, r * 0.055, 'solid', 0));
    }
  return out;
}
/** piatto: superficie tenue, solchi, campana */
export const cymbalAt = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'soft'),
  C(cx, cy, r * 0.66, 'none', TH * 0.7),
  C(cx, cy, r * 0.26, 'mid', TH),
  C(cx, cy, r * 0.07, 'solid', 0),
];
/** manopola */
export const knob = (cx: number, cy: number, r: number): Prim => C(cx, cy, r, 'bg', TH);
/** connettore XLR / jack visto di fronte */
export const port = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'bg', TH),
  C(cx, cy, r * 0.38, 'solid', 0),
];
/** piedini di un treppiede */
export function tripod(cx: number, cy: number, r: number, rot = -Math.PI / 2, legs = 3): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < legs; i++) {
    const a = rot + (i * Math.PI * 2) / legs;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    out.push(L(cx, cy, x, y), C(x, y, r * 0.09, 'solid', 0));
  }
  return out;
}
/** fila di tasti di pianoforte in un rettangolo */
export function keybed(x: number, y: number, w: number, h: number): Prim[] {
  const out: Prim[] = [R(x, y, w, h, 'bg', 0, TH)];
  const n = Math.max(7, Math.min(36, Math.round(w / 0.04)));
  const kw = w / n;
  for (let i = 1; i < n; i++) out.push(L(x + kw * i, y, x + kw * i, y + h, TH * 0.6));
  for (let i = 0; i < n - 1; i++) {
    const k = i % 7;
    if (k === 2 || k === 6) continue;
    out.push(R(x + kw * (i + 0.68), y, kw * 0.64, h * 0.6, 'solid', 0, 0));
  }
  return out;
}
/** pulsanti/pad in griglia */
export function padGrid(
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  f: Fill = 'mid',
): Prim[] {
  const out: Prim[] = [];
  const cw = w / cols;
  const ch = h / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      out.push(R(x + cw * i + cw * 0.12, y + ch * j + ch * 0.12, cw * 0.76, ch * 0.76, f, Math.min(cw, ch) * 0.15, TH));
  return out;
}
/** sagoma di persona vista dall'alto: spalle, braccia, testa, naso verso il pubblico */
export function body(w: number, d: number, cx = 0, cy = 0): Prim[] {
  const s = Math.min(w, d);
  const hr = Math.min(s * 0.27, w * 0.2);
  return [
    RC(cx, cy + d * 0.06, w, d * 0.56, 'soft', d * 0.28),
    L(cx - w * 0.3, cy - d * 0.12, cx - w * 0.3, cy + d * 0.24, TH * 0.6),
    L(cx + w * 0.3, cy - d * 0.12, cx + w * 0.3, cy + d * 0.24, TH * 0.6),
    C(cx, cy, hr, 'mid'),
    C(cx, cy - hr * 0.2, hr * 0.62, 'strong', 0),
    P([cx - hr * 0.3, cy + hr * 0.92, cx, cy + hr * 1.38, cx + hr * 0.3, cy + hr * 0.92], 'solid', true, 0),
  ];
}
