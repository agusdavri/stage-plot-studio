/**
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
const TH = 0.55;

// ------------------------------------------------------------------ primitive
const R = (x: number, y: number, w: number, h: number, f: Fill = 'soft', rx = 0, sw?: number): Prim => ({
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
const RC = (cx: number, cy: number, w: number, h: number, f: Fill = 'soft', rx = 0, sw?: number): Prim =>
  R(cx - w / 2, cy - h / 2, w, h, f, rx, sw);
const C = (cx: number, cy: number, r: number, f: Fill = 'soft', sw?: number): Prim => ({
  t: 'circle',
  cx,
  cy,
  r: Math.max(r, 0.001),
  f,
  sw,
});
const E = (cx: number, cy: number, rx: number, ry: number, f: Fill = 'soft', sw?: number): Prim => ({
  t: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  f,
  sw,
});
const L = (x1: number, y1: number, x2: number, y2: number, sw?: number, dash = false): Prim => ({
  t: 'line',
  x1,
  y1,
  x2,
  y2,
  sw,
  dash,
});
const P = (pts: number[], f: Fill = 'soft', closed = true, sw?: number): Prim => ({ t: 'poly', pts, f, closed, sw });
const PL = (pts: number[], sw?: number, dash = false): Prim => ({ t: 'poly', pts, f: 'none', closed: false, sw, dash });

// ------------------------------------------------------------------ aiuti geometrici
/** pseudo-casuale deterministico in [0,1) */
const rnd = (i: number, seed = 1) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** punti di un arco di ellisse (angoli in radianti, 0 = +x, senso orario su schermo) */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 16): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  }
  return out;
}

/** curva di Bézier quadratica campionata */
function qbez(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, n = 10): number[] {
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
function lobes(parts: { cy: number; rx: number; ry: number }[], cx = 0, n = 28): number[] {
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
function tube(center: number[], r0: number, r1: number): number[] {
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
const cone = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'mid'),
  C(cx, cy, r * 0.64, 'bg', TH),
  C(cx, cy, r * 0.3, 'strong', 0),
];
/** cono schiacciato, per il fronte di un mobile visto dall'alto */
const coneFlat = (cx: number, cy: number, rx: number, ry: number): Prim[] => [
  E(cx, cy, rx, ry, 'bg', TH),
  E(cx, cy, rx * 0.42, ry * 0.42, 'strong', 0),
];
/** pelle di tamburo con cerchio e tiranti */
function drumHead(cx: number, cy: number, r: number, f: Fill = 'soft', lugs = 8): Prim[] {
  const out: Prim[] = [C(cx, cy, r, f), C(cx, cy, r * 0.84, 'bg', TH)];
  if (r > 0.05)
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2 + Math.PI / lugs;
      out.push(C(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93, r * 0.055, 'solid', 0));
    }
  return out;
}
/** piatto: superficie tenue, solchi, campana */
const cymbalAt = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'soft'),
  C(cx, cy, r * 0.66, 'none', TH * 0.7),
  C(cx, cy, r * 0.26, 'mid', TH),
  C(cx, cy, r * 0.07, 'solid', 0),
];
/** manopola */
const knob = (cx: number, cy: number, r: number): Prim => C(cx, cy, r, 'bg', TH);
/** connettore XLR / jack visto di fronte */
const port = (cx: number, cy: number, r: number): Prim[] => [C(cx, cy, r, 'bg', TH), C(cx, cy, r * 0.38, 'solid', 0)];
/** piedini di un treppiede */
function tripod(cx: number, cy: number, r: number, rot = -Math.PI / 2, legs = 3): Prim[] {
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
function keybed(x: number, y: number, w: number, h: number): Prim[] {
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
function padGrid(x: number, y: number, w: number, h: number, cols: number, rows: number, f: Fill = 'mid'): Prim[] {
  const out: Prim[] = [];
  const cw = w / cols;
  const ch = h / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      out.push(R(x + cw * i + cw * 0.12, y + ch * j + ch * 0.12, cw * 0.76, ch * 0.76, f, Math.min(cw, ch) * 0.15, TH));
  return out;
}
/** sagoma di persona vista dall'alto: spalle, braccia, testa, naso verso il pubblico */
function body(w: number, d: number, cx = 0, cy = 0): Prim[] {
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

// ------------------------------------------------------------------ simboli
const box: GlyphFn = (w, d) => {
  const s = Math.min(w, d);
  const i = s * 0.1;
  return [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.08),
    R(-w / 2 + i, -d / 2 + i, w - 2 * i, d - 2 * i, 'none', s * 0.05, TH),
  ];
};

const speakerBox =
  (fill: boolean): GlyphFn =>
  (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [P([-w / 2, d / 2, w / 2, d / 2, w * 0.36, -d / 2, -w * 0.36, -d / 2], 'soft')];
    const band = d * 0.3;
    out.push(P([-w / 2, d / 2, w / 2, d / 2, w * 0.46, d / 2 - band, -w * 0.46, d / 2 - band], 'mid', true, TH));
    out.push(...coneFlat(-w * 0.16, d / 2 - band / 2, w * 0.2, band * 0.32));
    out.push(RC(w * 0.24, d / 2 - band / 2, w * 0.2, band * 0.36, 'strong', s * 0.02, 0));
    if (fill) {
      // sub sotto il top: cono grande nel corpo
      out.push(...cone(0, -d * 0.12, s * 0.26));
    } else {
      out.push(C(0, -d * 0.3, s * 0.04, 'solid', 0));
    }
    return out;
  };

export const GLYPHS: Record<string, GlyphFn> = {
  box,

  // ---------------------------------------------------------------- amplificazione strumenti
  amp: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.08),
      R(-w / 2, d * 0.18, w, d * 0.32, 'mid', s * 0.06, TH),
      ...Array.from({ length: 5 }, (_, i) => knob(-w * 0.32 + (w * 0.64 * i) / 4, d * 0.34, s * 0.05)),
    ];
  },
  head: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.1),
      R(-w / 2, d * 0.1, w, d * 0.4, 'strong', s * 0.08, TH),
      RC(0, -d * 0.14, w * 0.34, d * 0.14, 'mid', d * 0.07, TH),
    ];
    const n = Math.max(4, Math.min(8, Math.round(w / 0.08)));
    for (let i = 0; i < n; i++) out.push(knob(-w * 0.38 + (w * 0.76 * i) / (n - 1), d * 0.3, s * 0.07));
    out.push(C(w * 0.44, d * 0.3, s * 0.035, 'bg', 0));
    return out;
  },
  cab: (w, d) => {
    const s = Math.min(w, d);
    const band = d * 0.26;
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
      R(-w / 2, d / 2 - band, w, band, 'mid', s * 0.04, TH),
      RC(0, -d * 0.1, w * 0.3, d * 0.1, 'bg', d * 0.05, TH),
    ];
    const n = Math.max(1, Math.round(w / 0.32));
    for (let i = 0; i < n; i++)
      out.push(...coneFlat(-w / 2 + (w * (i + 0.5)) / n, d / 2 - band / 2, (w / n) * 0.34, band * 0.3));
    for (const sx of [-1, 1]) {
      out.push(RC(sx * (w / 2 - s * 0.07), -d / 2 + s * 0.07, s * 0.14, s * 0.14, 'strong', s * 0.02, 0));
      out.push(RC(sx * (w / 2 - s * 0.07), d / 2 - s * 0.07, s * 0.14, s * 0.14, 'strong', s * 0.02, 0));
    }
    return out;
  },
  combo: (w, d) => {
    const s = Math.min(w, d);
    const band = d * 0.3;
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
      R(-w / 2, -d / 2, w, d * 0.22, 'strong', s * 0.05, TH),
      R(-w / 2, d / 2 - band, w, band, 'mid', s * 0.04, TH),
      RC(0, -d * 0.02, w * 0.3, d * 0.1, 'bg', d * 0.05, TH),
    ];
    const k = Math.max(4, Math.min(9, Math.round(w / 0.07)));
    for (let i = 0; i < k; i++) out.push(knob(-w * 0.4 + (w * 0.8 * i) / (k - 1), -d / 2 + d * 0.11, s * 0.045));
    const n = Math.max(1, Math.round(w / 0.32));
    for (let i = 0; i < n; i++)
      out.push(...coneFlat(-w / 2 + (w * (i + 0.5)) / n, d / 2 - band / 2, (w / n) * 0.34, band * 0.3));
    return out;
  },
  leslie: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.1),
      C(0, 0, s * 0.4, 'mid'),
      C(0, 0, s * 0.33, 'bg', TH),
      RC(0, 0, s * 0.62, s * 0.1, 'strong', s * 0.05, 0),
      C(0, 0, s * 0.07, 'solid', 0),
      PL(arc(0, 0, s * 0.45, s * 0.45, -2.6, -1.4, 8), TH),
      PL(arc(0, 0, s * 0.45, s * 0.45, 0.5, 1.7, 8), TH),
    ];
  },

  // ---------------------------------------------------------------- diffusione
  speaker: speakerBox(false),
  fill: speakerBox(true),
  sub: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
      R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.04, TH),
    ];
    const n = w > d * 1.5 ? 2 : 1;
    for (let i = 0; i < n; i++) out.push(...cone(-w / 2 + (w * (i + 0.5)) / n, -d * 0.06, Math.min(w / n, d) * 0.34));
    out.push(
      RC(-w * 0.3, d * 0.41, w * 0.22, d * 0.05, 'strong', 0, 0),
      RC(w * 0.3, d * 0.41, w * 0.22, d * 0.05, 'strong', 0, 0),
    );
    return out;
  },
  linearray: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [P([-w / 2, d / 2, w / 2, d / 2, w * 0.4, -d / 2, -w * 0.4, -d / 2], 'soft')];
    const el = Math.max(1, Math.min(8, Math.round(d / 0.25)));
    for (let i = 1; i < el; i++) {
      const y = -d / 2 + (d * i) / el;
      const k = 0.4 + (0.1 * i) / el;
      out.push(L(-w * k, y, w * k, y, TH * 0.6));
    }
    out.push(RC(0, 0, w * 0.12, d * 0.96, 'strong', w * 0.04, TH));
    out.push(...coneFlat(-w * 0.27, d * 0.36, w * 0.12, d * 0.08), ...coneFlat(w * 0.27, d * 0.36, w * 0.12, d * 0.08));
    out.push(
      RC(-w * 0.44, -d * 0.44, s * 0.06, s * 0.06, 'solid', 0, 0),
      RC(w * 0.44, -d * 0.44, s * 0.06, s * 0.06, 'solid', 0, 0),
    );
    return out;
  },
  wedge: (w, d) => {
    const s = Math.min(w, d);
    const face = d * 0.58;
    return [
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.44, d / 2, -w * 0.44, d / 2], 'soft'),
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.47, -d / 2 + face, -w * 0.47, -d / 2 + face], 'mid', true, TH),
      ...coneFlat(-w * 0.15, -d / 2 + face / 2, w * 0.22, face * 0.34),
      RC(w * 0.25, -d / 2 + face / 2, w * 0.18, face * 0.42, 'strong', s * 0.03, 0),
      RC(0, d * 0.3, w * 0.28, d * 0.08, 'bg', d * 0.04, TH),
    ];
  },
  iem: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d * 0.32, w, d * 0.82, 'soft', s * 0.16),
      RC(0, -d * 0.02, w * 0.62, d * 0.24, 'strong', s * 0.05, 0),
      C(-w * 0.18, d * 0.28, s * 0.09, 'bg', TH),
      C(w * 0.18, d * 0.28, s * 0.09, 'bg', TH),
      L(w * 0.28, -d * 0.32, w * 0.28, -d * 0.48),
      C(w * 0.28, -d * 0.48, s * 0.05, 'solid', 0),
    ];
  },

  // ---------------------------------------------------------------- microfoni
  mic: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-s * 0.11, -d * 0.12, s * 0.11, -d * 0.12, s * 0.065, d * 0.42, -s * 0.065, d * 0.42], 'soft'),
      RC(0, d * 0.44, s * 0.1, d * 0.06, 'strong', 0, 0),
      C(0, -d * 0.26, s * 0.2, 'mid'),
      L(-s * 0.14, -d * 0.26, s * 0.14, -d * 0.26, TH * 0.6),
      L(0, -d * 0.26 - s * 0.14, 0, -d * 0.26 + s * 0.14, TH * 0.6),
      C(-s * 0.07, -d * 0.33, s * 0.04, 'bg', 0),
    ];
  },
  micWl: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-s * 0.11, -d * 0.12, s * 0.11, -d * 0.12, s * 0.07, d * 0.34, -s * 0.07, d * 0.34], 'soft'),
      RC(0, d * 0.4, s * 0.14, d * 0.14, 'strong', s * 0.03, 0),
      C(0, -d * 0.26, s * 0.2, 'mid'),
      L(-s * 0.14, -d * 0.26, s * 0.14, -d * 0.26, TH * 0.6),
      L(0, -d * 0.26 - s * 0.14, 0, -d * 0.26 + s * 0.14, TH * 0.6),
      C(-s * 0.07, -d * 0.33, s * 0.04, 'bg', 0),
      RC(0, d * 0.08, s * 0.1, d * 0.05, 'bg', 0, 0),
    ];
  },
  micCond: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, d * 0.04, s * 0.15, d * 0.8, 'soft', s * 0.07),
      RC(0, -d * 0.29, s * 0.17, d * 0.18, 'mid', s * 0.08, TH),
      L(-s * 0.06, -d * 0.32, s * 0.06, -d * 0.32, TH * 0.5),
      L(-s * 0.06, -d * 0.26, s * 0.06, -d * 0.26, TH * 0.5),
      L(-s * 0.075, -d * 0.17, s * 0.075, -d * 0.17, TH),
      RC(0, d * 0.42, s * 0.09, d * 0.05, 'strong', 0, 0),
    ];
  },
  micLD: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      E(0, -d * 0.1, s * 0.34, s * 0.34, 'none', TH),
      RC(0, d * 0.22, s * 0.2, d * 0.4, 'soft', s * 0.08),
      RC(0, -d * 0.1, s * 0.36, d * 0.44, 'mid', s * 0.18),
    ];
    for (const k of [-0.18, -0.1, -0.02]) out.push(L(-s * 0.12, d * k, s * 0.12, d * k, TH * 0.5));
    out.push(C(0, -d * 0.24, s * 0.03, 'solid', 0));
    return out;
  },
  micKick: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, d * 0.32, s * 0.12, d * 0.24, 'soft', s * 0.04),
      E(0, -d * 0.06, s * 0.3, d * 0.36, 'mid'),
      E(0, -d * 0.06, s * 0.2, d * 0.26, 'none', TH * 0.6),
      L(-s * 0.26, -d * 0.06, s * 0.26, -d * 0.06, TH * 0.5),
      C(-s * 0.1, -d * 0.2, s * 0.05, 'bg', 0),
    ];
  },
  micBoundary: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([...arc(0, d * 0.2, s * 0.44, d * 0.62, Math.PI, Math.PI * 2, 18)], 'soft'),
      RC(0, d * 0.1, s * 0.3, d * 0.12, 'mid', s * 0.05, TH),
      C(0, -d * 0.1, s * 0.05, 'solid', 0),
      L(0, d * 0.2, 0, d * 0.48, TH),
    ];
  },
  micClip: (w, d) => {
    const s = Math.min(w, d);
    return [
      PL(qbez(0, d * 0.36, s * 0.3, d * 0.1, 0, -d * 0.22), TH * 1.2),
      RC(0, d * 0.34, s * 0.34, d * 0.2, 'soft', s * 0.05),
      PL([-s * 0.17, d * 0.24, -s * 0.24, d * 0.18, -s * 0.24, d * 0.48, -s * 0.17, d * 0.44], TH),
      C(0, -d * 0.26, s * 0.1, 'mid'),
      C(0, -d * 0.26, s * 0.035, 'solid', 0),
    ];
  },
  micLav: (w, d) => {
    const s = Math.min(w, d);
    return [
      PL([0, -d * 0.12, s * 0.12, d * 0.05, -s * 0.12, d * 0.2, s * 0.08, d * 0.36, 0, d * 0.46], TH),
      RC(0, -d * 0.22, s * 0.16, d * 0.2, 'mid', s * 0.04),
      C(0, -d * 0.36, s * 0.07, 'solid', 0),
    ];
  },
  micHead: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, 0, s * 0.3, 'soft', 0),
      PL(arc(0, 0, s * 0.34, s * 0.34, Math.PI * 0.95, Math.PI * 2.05, 18), 1.2),
      PL(qbez(s * 0.34, 0, s * 0.3, d * 0.3, 0, d * 0.38), TH),
      C(0, d * 0.38, s * 0.06, 'solid', 0),
    ];
  },
  micShotgun: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      RC(0, 0, s * 0.13, d * 0.92, 'soft', s * 0.06),
      RC(0, d * 0.35, s * 0.15, d * 0.16, 'mid', s * 0.04, TH),
    ];
    for (let i = 0; i < 5; i++)
      out.push(L(-s * 0.03, -d * 0.36 + i * d * 0.09, s * 0.03, -d * 0.36 + i * d * 0.09, TH));
    return out;
  },
  micGoose: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, d * 0.32, s * 0.5, d * 0.26, 'soft', s * 0.06),
      C(s * 0.16, d * 0.32, s * 0.04, 'solid', 0),
      PL(qbez(0, d * 0.22, -s * 0.36, -d * 0.05, 0, -d * 0.3), 1.3),
      C(0, -d * 0.34, s * 0.08, 'mid'),
    ];
  },
  micstand: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...tripod(0, 0, s * 0.44, -Math.PI / 2),
      C(0, 0, s * 0.1, 'strong', TH),
      ...[
        P([-s * 0.06, s * 0.0, s * 0.06, s * 0.0, s * 0.035, s * 0.26, -s * 0.035, s * 0.26], 'soft', true, TH),
        C(0, -s * 0.02, s * 0.1, 'mid', TH),
      ],
    ];
  },
  micstandRound: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, 0, s * 0.44, 'soft'),
      C(0, 0, s * 0.36, 'none', TH * 0.6),
      C(0, 0, s * 0.08, 'strong', TH),
      C(0, 0, s * 0.03, 'bg', 0),
    ];
  },
  micPair: (w, d) => {
    const out: Prim[] = [];
    const s = Math.min(w / 2, d);
    for (const sx of [-1, 1]) {
      out.push(...tripod((sx * w) / 4, 0, s * 0.42, -Math.PI / 2), C((sx * w) / 4, 0, s * 0.12, 'mid', TH));
    }
    out.push(L(-w / 4, 0, w / 4, 0, TH, true));
    return out;
  },
  stereoBar: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, 0, w * 0.9, s * 0.16, 'soft', s * 0.08),
      C(-w * 0.32, 0, s * 0.14, 'mid'),
      C(w * 0.32, 0, s * 0.14, 'mid'),
      C(0, 0, s * 0.06, 'solid', 0),
    ];
  },
  boom: (w, d) => {
    const s = Math.min(w, d);
    const hx = -w * 0.14;
    const hy = -d * 0.12;
    return [
      ...tripod(hx, hy, s * 0.36, -Math.PI / 2),
      L(-w * 0.38, -d * 0.36, w * 0.36, d * 0.34, 1.2),
      C(-w * 0.38, -d * 0.36, s * 0.07, 'strong', 0),
      C(hx, hy, s * 0.08, 'strong', TH),
      C(w * 0.36, d * 0.34, s * 0.1, 'mid'),
      C(w * 0.36, d * 0.34, s * 0.035, 'solid', 0),
    ];
  },

  // ---------------------------------------------------------------- segnale
  di: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.14), R(-w / 2, -d / 2, w * 0.2, d, 'mid', s * 0.12, TH)];
    out.push(...port(-w * 0.4, -d * 0.18, s * 0.11), ...port(-w * 0.4, d * 0.18, s * 0.11));
    out.push(...port(w * 0.32, 0, s * 0.16));
    // trasformatore: due avvolgimenti
    for (const sx of [-1, 1])
      for (let i = 0; i < 3; i++) out.push(C(sx * w * 0.05, -d * 0.18 + i * d * 0.18, s * 0.07, 'none', TH));
    out.push(RC(w * 0.32, -d * 0.34, w * 0.12, d * 0.12, 'strong', s * 0.02, 0));
    return out;
  },
  stagebox: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.08),
      R(-w * 0.44, -d * 0.36, w * 0.88, d * 0.62, 'mid', s * 0.04, TH),
    ];
    const cols = Math.max(2, Math.min(16, Math.round((w * 0.84) / 0.045)));
    const rows = d > 0.25 ? 2 : 1;
    const pw = (w * 0.84) / cols;
    const ph = (d * 0.56) / rows;
    const r = Math.min(pw, ph) * 0.34;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) out.push(...port(-w * 0.42 + pw * (i + 0.5), -d * 0.33 + ph * (j + 0.5), r));
    out.push(
      RC(-w * 0.3, d * 0.38, w * 0.2, d * 0.08, 'strong', d * 0.04, 0),
      RC(w * 0.3, d * 0.38, w * 0.2, d * 0.08, 'strong', d * 0.04, 0),
    );
    return out;
  },
  splitter: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    const cols = Math.max(3, Math.min(16, Math.round(w / 0.05)));
    for (const y of [-d * 0.3, d * 0.3]) {
      out.push(RC(0, y, w * 0.92, d * 0.24, 'mid', s * 0.04, TH));
      for (let i = 0; i < cols; i++)
        out.push(C(-w * 0.44 + (w * 0.88 * (i + 0.5)) / cols, y, Math.min(w / cols, d * 0.24) * 0.3, 'bg', TH));
    }
    out.push(L(-w * 0.4, 0, w * 0.4, 0, TH, true));
    return out;
  },
  rack: (w, d) => {
    const s = Math.min(w, d);
    const rail = w * 0.1;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    const n = Math.max(2, Math.min(8, Math.round(d / 0.12)));
    const uh = (d * 0.9) / n;
    for (let i = 0; i < n; i++) {
      const y = -d * 0.45 + uh * i;
      out.push(R(-w / 2 + rail, y + uh * 0.08, w - 2 * rail, uh * 0.84, i % 3 === 1 ? 'strong' : 'mid', s * 0.02, TH));
      out.push(C(w / 2 - rail - s * 0.06, y + uh / 2, Math.min(uh * 0.12, s * 0.025), 'bg', 0));
      out.push(C(-w / 2 + rail + s * 0.06, y + uh / 2, Math.min(uh * 0.1, s * 0.02), 'bg', 0));
    }
    for (const sx of [-1, 1]) {
      out.push(R(sx > 0 ? w / 2 - rail : -w / 2, -d / 2, rail, d, 'strong', s * 0.04, 0));
      for (let i = 0; i < n; i++)
        out.push(C(sx * (w / 2 - rail / 2), -d * 0.45 + uh * (i + 0.5), rail * 0.18, 'bg', 0));
    }
    return out;
  },
  device: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.12),
      R(-w / 2, d * 0.12, w, d * 0.38, 'mid', s * 0.1, TH),
    ];
    const n = Math.max(2, Math.min(10, Math.round(w / 0.04)));
    for (let i = 0; i < n; i++)
      out.push(RC(-w * 0.4 + (w * 0.8 * i) / (n - 1), d * 0.31, Math.min(w / n, d) * 0.4, d * 0.13, 'bg', 0, TH * 0.6));
    out.push(RC(-w * 0.22, -d * 0.18, w * 0.36, d * 0.2, 'strong', s * 0.03, 0));
    for (let i = 0; i < 3; i++) out.push(C(w * 0.12 + i * w * 0.1, -d * 0.18, s * 0.035, i === 0 ? 'solid' : 'mid', 0));
    return out;
  },
  modular: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'strong', s * 0.06)];
    const cols = Math.max(3, Math.round(w / 0.08));
    for (let i = 0; i < cols; i++) {
      const x = -w * 0.46 + (w * 0.92 * i) / cols;
      const cw = (w * 0.92) / cols;
      out.push(R(x + cw * 0.06, -d * 0.44, cw * 0.88, d * 0.88, i % 2 ? 'soft' : 'mid', s * 0.02, TH * 0.6));
      for (let j = 0; j < 3; j++) out.push(C(x + cw / 2, -d * 0.3 + j * d * 0.24, cw * 0.22, 'bg', 0));
    }
    // cavi di patch
    for (let i = 0; i < 3; i++) {
      const x0 = -w * 0.35 + rnd(i, 3) * w * 0.3;
      const x1 = w * 0.05 + rnd(i, 5) * w * 0.3;
      out.push(PL(qbez(x0, -d * 0.3, (x0 + x1) / 2, d * 0.45, x1, -d * 0.06 + rnd(i, 7) * d * 0.3), 1.4));
    }
    return out;
  },
  console: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    const master = w * 0.18;
    const x0 = -w * 0.46;
    const x1 = w / 2 - master - w * 0.02;
    out.push(R(w / 2 - master, -d * 0.44, master * 0.88, d * 0.88, 'mid', s * 0.03, TH));
    out.push(RC(w / 2 - master / 2 - master * 0.06, -d * 0.26, master * 0.6, d * 0.3, 'strong', s * 0.02, 0));
    // schermo sul fondo
    out.push(R(x0, -d * 0.44, (x1 - x0) * 0.5, d * 0.22, 'strong', s * 0.02, TH));
    const n = Math.max(4, Math.min(24, Math.round((x1 - x0) / 0.05)));
    const cw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + cw * (i + 0.5);
      out.push(L(x, d * 0.04, x, d * 0.42, TH * 0.5));
      out.push(RC(x, d * 0.1 + rnd(i) * d * 0.28, cw * 0.62, d * 0.05, 'solid', 0, 0));
      if (i % 2 === 0 || cw > 0.03) out.push(C(x, -d * 0.12, cw * 0.26, 'bg', TH * 0.6));
    }
    return out;
  },
  lightdesk: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    out.push(R(-w * 0.46, -d * 0.44, w * 0.44, d * 0.34, 'strong', s * 0.03, TH));
    out.push(R(w * 0.02, -d * 0.44, w * 0.44, d * 0.34, 'strong', s * 0.03, TH));
    const n = Math.max(6, Math.min(20, Math.round(w / 0.06)));
    for (let i = 0; i < n; i++) {
      const x = -w * 0.44 + (w * 0.6 * (i + 0.5)) / n;
      out.push(
        L(x, d * 0.02, x, d * 0.4, TH * 0.5),
        RC(x, d * 0.08 + rnd(i, 2) * d * 0.28, (w * 0.6 * 0.6) / n, d * 0.05, 'solid', 0, 0),
      );
    }
    out.push(...padGrid(w * 0.2, d * 0.0, w * 0.26, d * 0.42, 4, 3, 'mid'));
    return out;
  },
  switcher: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    out.push(...padGrid(-w * 0.46, -d * 0.4, w * 0.66, d * 0.5, 10, 3, 'mid'));
    out.push(RC(w * 0.34, 0, w * 0.1, d * 0.7, 'strong', s * 0.03, TH));
    out.push(RC(w * 0.34, -d * 0.05, w * 0.18, d * 0.07, 'solid', s * 0.02, 0));
    out.push(R(-w * 0.46, d * 0.2, w * 0.66, d * 0.2, 'none', s * 0.02, TH));
    return out;
  },
  mixer: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.1)];
    const n = Math.max(3, Math.min(8, Math.round(w / 0.06)));
    for (let i = 0; i < n; i++) {
      const x = -w * 0.38 + (w * 0.76 * i) / (n - 1);
      out.push(knob(x, -d * 0.28, Math.min(w / n, d) * 0.2), L(x, -d * 0.04, x, d * 0.38, TH * 0.6));
      out.push(RC(x, d * 0.04 + rnd(i, 4) * d * 0.3, (w / n) * 0.5, d * 0.07, 'solid', 0, 0));
    }
    return out;
  },
  pads: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.08)];
    const side = Math.min(w * 0.6, d * 0.86);
    out.push(...padGrid(-w * 0.46, -side / 2, side, side, 4, 4, 'mid'));
    const rx = -w * 0.46 + side + w * 0.04;
    const rw = w * 0.46 - rx;
    out.push(R(rx, -d * 0.4, rw, d * 0.24, 'strong', s * 0.03, 0));
    for (let i = 0; i < 4; i++)
      out.push(knob(rx + rw * (0.2 + 0.6 * (i % 2)), d * (0.04 + 0.24 * Math.floor(i / 2)), Math.min(rw, d) * 0.12));
    return out;
  },
  laptop: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d * 0.36, w, d * 0.86, 'soft', s * 0.06),
      R(-w / 2, -d / 2, w, d * 0.12, 'strong', s * 0.04, TH),
    ];
    out.push(R(-w * 0.42, -d * 0.28, w * 0.84, d * 0.38, 'bg', s * 0.02, TH * 0.6));
    for (let i = 1; i < 4; i++)
      out.push(L(-w * 0.42, -d * 0.28 + (d * 0.38 * i) / 4, w * 0.42, -d * 0.28 + (d * 0.38 * i) / 4, TH * 0.4));
    out.push(RC(0, d * 0.3, w * 0.34, d * 0.24, 'mid', s * 0.03, TH * 0.6));
    return out;
  },
  dj: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
    const decks = w > d * 3.2 ? 4 : 2;
    const mixW = Math.min(w * 0.22, d * 0.9);
    const dw = (w - mixW - w * 0.04) / decks;
    const deck = (cx: number) => {
      out.push(RC(cx, 0, dw * 0.92, d * 0.9, 'mid', s * 0.04, TH));
      const r = Math.min(dw * 0.38, d * 0.32);
      out.push(
        C(cx, d * 0.06, r, 'strong', TH),
        C(cx, d * 0.06, r * 0.6, 'bg', TH * 0.6),
        C(cx, d * 0.06, r * 0.12, 'solid', 0),
      );
      out.push(RC(cx, -d * 0.34, dw * 0.5, d * 0.1, 'bg', 0, 0));
    };
    const half = decks / 2;
    for (let i = 0; i < half; i++) deck(-mixW / 2 - w * 0.02 - dw * (i + 0.5));
    for (let i = 0; i < half; i++) deck(mixW / 2 + w * 0.02 + dw * (i + 0.5));
    out.push(RC(0, 0, mixW, d * 0.9, 'strong', s * 0.03, TH));
    for (let i = 0; i < 4; i++) {
      const x = -mixW * 0.34 + (mixW * 0.68 * i) / 3;
      out.push(
        knob(x, -d * 0.28, mixW * 0.06),
        knob(x, -d * 0.12, mixW * 0.06),
        RC(x, d * 0.18, mixW * 0.08, d * 0.06, 'bg', 0, 0),
      );
    }
    out.push(RC(0, d * 0.38, mixW * 0.3, d * 0.05, 'bg', 0, 0));
    return out;
  },
  turntable: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    const n = w > d * 1.5 ? 2 : 1;
    const uw = w / n;
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + uw * (i + 0.5);
      const r = Math.min(uw, d) * 0.4;
      out.push(RC(cx, 0, uw * 0.94, d * 0.94, 'soft', s * 0.04));
      out.push(
        C(cx - uw * 0.06, 0, r, 'strong', TH),
        C(cx - uw * 0.06, 0, r * 0.75, 'none', TH * 0.4),
        C(cx - uw * 0.06, 0, r * 0.5, 'none', TH * 0.4),
      );
      out.push(C(cx - uw * 0.06, 0, r * 0.3, 'bg', 0), C(cx - uw * 0.06, 0, r * 0.05, 'solid', 0));
      out.push(
        C(cx + uw * 0.36, -d * 0.34, uw * 0.05, 'mid', TH),
        PL([cx + uw * 0.36, -d * 0.34, cx + uw * 0.34, d * 0.12, cx + uw * 0.2, d * 0.22], 1.1),
      );
    }
    return out;
  },

  // ---------------------------------------------------------------- batteria e percussioni
  drumkit: (w, d) => {
    const s = Math.min(w, d);
    return [
      // tappeto
      R(-w / 2, -d / 2, w, d, 'none', s * 0.06, TH * 0.6),
      // cassa
      RC(0, d * 0.22, w * 0.22, d * 0.3, 'mid', w * 0.04),
      L(-w * 0.11, d * 0.1, w * 0.11, d * 0.1, TH),
      L(-w * 0.11, d * 0.34, w * 0.11, d * 0.34, TH),
      RC(0, d * 0.02, w * 0.06, d * 0.06, 'strong', 0, 0),
      // timpano
      ...drumHead(w * 0.24, -d * 0.02, s * 0.15),
      // tom
      ...drumHead(-w * 0.07, d * 0.04, s * 0.09),
      ...drumHead(w * 0.08, d * 0.06, s * 0.1),
      // rullante
      ...drumHead(-w * 0.17, -d * 0.12, s * 0.12),
      L(-w * 0.17 - s * 0.06, -d * 0.12, -w * 0.17 + s * 0.06, -d * 0.12, TH * 0.5),
      // charleston
      C(-w * 0.35, -d * 0.12, s * 0.11, 'soft'),
      C(-w * 0.35 + s * 0.015, -d * 0.12 + s * 0.015, s * 0.11, 'none', TH * 0.6),
      C(-w * 0.35, -d * 0.12, s * 0.025, 'solid', 0),
      // piatti
      ...cymbalAt(-w * 0.3, d * 0.28, s * 0.16),
      ...cymbalAt(w * 0.33, d * 0.26, s * 0.17),
      // sgabello
      C(0, -d * 0.32, s * 0.11, 'strong'),
      C(0, -d * 0.32, s * 0.06, 'none', TH * 0.6),
    ];
  },
  edrum: (w, d) => {
    const s = Math.min(w, d);
    const pad = (x: number, y: number, r: number) => [C(x, y, r, 'mid'), C(x, y, r * 0.7, 'strong', 0)];
    return [
      PL(qbez(-w * 0.42, -d * 0.1, 0, d * 0.32, w * 0.42, -d * 0.1, 14), 1.6),
      RC(0, d * 0.22, w * 0.14, d * 0.14, 'strong', s * 0.02),
      ...pad(-w * 0.18, -d * 0.1, s * 0.11),
      ...pad(-w * 0.06, d * 0.08, s * 0.09),
      ...pad(w * 0.1, d * 0.08, s * 0.09),
      ...pad(w * 0.26, -d * 0.04, s * 0.11),
      ...pad(-w * 0.34, -d * 0.12, s * 0.1),
      C(-w * 0.3, d * 0.3, s * 0.13, 'soft'),
      C(w * 0.32, d * 0.26, s * 0.14, 'soft'),
      RC(-w * 0.42, -d * 0.36, w * 0.12, d * 0.1, 'strong', s * 0.02, 0),
      C(0, -d * 0.32, s * 0.11, 'strong'),
    ];
  },
  drum: (w, d) => drumHead(0, 0, Math.min(w, d) / 2),
  kick: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'mid', s * 0.08),
      R(-w / 2, -d / 2, w, d * 0.07, 'strong', 0, TH),
      R(-w / 2, d / 2 - d * 0.07, w, d * 0.07, 'strong', 0, TH),
      ...[-0.36, -0.12, 0.12, 0.36].map((k) => L(w * k, -d * 0.43, w * k, d * 0.43, TH * 0.5)),
      RC(0, -d / 2 - s * 0.0, w * 0.22, d * 0.1, 'solid', s * 0.02, 0),
    ];
  },
  snare: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...drumHead(0, 0, s / 2, 'soft', 10),
      ...[-0.12, -0.04, 0.04, 0.12].map((k) => L(s * k, -s * 0.3, s * k, s * 0.3, TH * 0.4)),
      RC(s * 0.42, 0, s * 0.08, s * 0.16, 'strong', 0, 0),
    ];
  },
  cymbal: (w, d) => cymbalAt(0, 0, Math.min(w, d) / 2),
  hihat: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, -s * 0.02, s * 0.46, 'soft'),
      C(s * 0.04, s * 0.02, s * 0.46, 'none', TH * 0.8),
      C(0, -s * 0.02, s * 0.3, 'none', TH * 0.5),
      C(0, -s * 0.02, s * 0.12, 'mid', TH),
      C(0, -s * 0.02, s * 0.04, 'solid', 0),
    ];
  },
  gong: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w * 0.08, d, 'strong', s * 0.02),
      R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', s * 0.02),
      C(0, 0, s * 0.4, 'mid'),
      C(0, 0, s * 0.3, 'none', TH * 0.5),
      C(0, 0, s * 0.12, 'strong', TH),
    ];
  },
  timpani: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...drumHead(0, 0, s * 0.48, 'mid', 10),
      C(0, 0, s * 0.05, 'solid', 0),
      RC(0, s * 0.46, s * 0.18, s * 0.08, 'strong', 0, 0),
    ];
  },
  conga: (w, d) => {
    const n = Math.max(1, Math.round(w / d));
    const out: Prim[] = [];
    const cw = w / n;
    for (let i = 0; i < n; i++) {
      const r = Math.min(cw, d) * (0.46 - 0.04 * ((i + 1) % 2));
      out.push(...drumHead(-w / 2 + cw * (i + 0.5), 0, r, 'soft', 6));
    }
    return out;
  },
  cajon: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
      R(-w / 2, d / 2 - d * 0.12, w, d * 0.12, 'mid', 0, TH),
      C(0, -d * 0.1, s * 0.16, 'bg', TH),
      C(0, -d * 0.1, s * 0.05, 'strong', 0),
    ];
  },
  percset: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'none', s * 0.08, TH * 0.6),
      P([-w * 0.42, -d * 0.3, -w * 0.18, -d * 0.3, -w * 0.12, d * 0.3, -w * 0.48, d * 0.3], 'mid'),
      RC(w * 0.08, -d * 0.1, w * 0.18, d * 0.36, 'strong', s * 0.06),
      E(w * 0.34, d * 0.1, w * 0.1, d * 0.22, 'soft'),
      ...[0, 1, 2].map((i) => C(w * 0.34, d * (0.0 + i * 0.1), s * 0.025, 'solid', 0)),
    ];
  },
  shaker: (w, d) => {
    const s = Math.min(w, d);
    return [
      E(0, 0, w * 0.42, d * 0.36, 'soft'),
      E(-w * 0.12, -d * 0.1, w * 0.12, d * 0.08, 'bg', 0),
      ...[0, 1, 2, 3].map((i) => C(-w * 0.15 + i * w * 0.1, d * 0.05 + rnd(i) * d * 0.12, s * 0.035, 'solid', 0)),
    ];
  },
  mallets: (w, d) => {
    const out: Prim[] = [
      P([-w / 2, -d * 0.36, w / 2, -d * 0.2, w / 2, d * 0.2, -w / 2, d * 0.36], 'none', true, TH * 0.6),
    ];
    const n = Math.max(6, Math.min(30, Math.round(w / 0.06)));
    const bw = w / n;
    for (let i = 0; i < n; i++) {
      const k = 1 - (0.45 * i) / (n - 1);
      const x = -w / 2 + bw * i;
      out.push(
        R(
          x + bw * 0.1,
          -d * 0.4 * k,
          bw * 0.8,
          d * 0.8 * k,
          i % 7 === 2 || i % 7 === 5 ? 'strong' : 'mid',
          bw * 0.15,
          TH * 0.6,
        ),
      );
    }
    return out;
  },

  // ---------------------------------------------------------------- tastiere
  keyboard: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.12)];
    out.push(...keybed(-w * 0.46, -d * 0.04, w * 0.92, d * 0.46));
    out.push(R(-w * 0.46, -d * 0.42, w * 0.22, d * 0.26, 'strong', s * 0.04, 0));
    const k = Math.max(3, Math.min(10, Math.round(w / 0.1)));
    for (let i = 0; i < k; i++) out.push(knob(-w * 0.18 + (w * 0.62 * i) / (k - 1), -d * 0.28, s * 0.06));
    return out;
  },
  organ: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    out.push(...keybed(-w * 0.44, d * 0.16, w * 0.88, d * 0.26));
    out.push(...keybed(-w * 0.44, -d * 0.14, w * 0.88, d * 0.24));
    const n = 9;
    for (let i = 0; i < n; i++)
      out.push(
        RC(-w * 0.3 + (w * 0.6 * i) / (n - 1), -d * 0.34, w * 0.02, d * 0.1 + rnd(i, 6) * d * 0.12, 'strong', 0, 0),
      );
    return out;
  },
  kbd2: (w, d) => {
    const s = Math.min(w, d);
    return [
      L(-w * 0.36, -d / 2, -w * 0.36, d / 2, 1.2),
      L(w * 0.36, -d / 2, w * 0.36, d / 2, 1.2),
      R(-w * 0.48, d * 0.04, w * 0.96, d * 0.42, 'soft', s * 0.06),
      ...keybed(-w * 0.44, d * 0.16, w * 0.88, d * 0.26),
      R(-w * 0.44, -d * 0.46, w * 0.88, d * 0.4, 'soft', s * 0.06),
      ...keybed(-w * 0.4, -d * 0.36, w * 0.8, d * 0.24),
    ];
  },
  steel: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d * 0.4, w, d * 0.8, 'soft', s * 0.1)];
    for (let i = 0; i < 6; i++)
      out.push(L(-w * 0.46, -d * 0.25 + i * d * 0.1, w * 0.46, -d * 0.25 + i * d * 0.1, TH * 0.5));
    out.push(
      RC(-w * 0.1, 0, w * 0.14, d * 0.62, 'mid', s * 0.04, TH),
      RC(w * 0.34, 0, w * 0.08, d * 0.7, 'strong', s * 0.02, 0),
    );
    return out;
  },
  upright: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
      R(-w / 2, -d / 2, w, d * 0.45, 'mid', s * 0.05, TH),
      ...keybed(-w * 0.44, d * 0.02, w * 0.88, d * 0.3),
      RC(-w * 0.47, d * 0.18, w * 0.04, d * 0.6, 'strong', 0, 0),
      RC(w * 0.47, d * 0.18, w * 0.04, d * 0.6, 'strong', 0, 0),
    ];
  },
  grandpiano: (w, d) => {
    // cassa con fianco curvo: tastiera sul fronte (+y), coda verso il fondo
    const s = Math.min(w, d);
    const outline = [
      -w / 2,
      d / 2,
      w / 2,
      d / 2,
      w / 2,
      d * 0.12,
      ...qbez(w / 2, d * 0.12, w * 0.46, -d * 0.12, w * 0.12, -d * 0.22, 8).slice(2),
      ...qbez(w * 0.12, -d * 0.22, -w * 0.18, -d * 0.34, -w * 0.28, -d / 2, 8).slice(2),
      ...qbez(-w * 0.28, -d / 2, -w * 0.4, -d * 0.62, -w / 2, -d * 0.4, 6).slice(2),
    ];
    return [
      P(outline, 'soft'),
      P(
        [
          -w * 0.44,
          d * 0.26,
          w * 0.44,
          d * 0.26,
          w * 0.44,
          d * 0.12,
          ...qbez(w * 0.44, d * 0.12, w * 0.4, -d * 0.08, w * 0.1, -d * 0.16, 6).slice(2),
          ...qbez(w * 0.1, -d * 0.16, -w * 0.2, -d * 0.28, -w * 0.3, -d * 0.42, 6).slice(2),
          -w * 0.44,
          -d * 0.36,
        ],
        'mid',
        true,
        TH,
      ),
      ...[0, 1, 2, 3, 4].map((i) =>
        L(-w * 0.36 + i * w * 0.15, d * 0.24, -w * 0.4 + i * w * 0.08, -d * 0.2 + i * d * 0.06, TH * 0.4),
      ),
      L(-w * 0.44, d * 0.26, w * 0.2, -d * 0.12, 1.1),
      ...keybed(-w * 0.44, d * 0.3, w * 0.88, d * 0.16),
      C(-w * 0.1, d * 0.05, s * 0.05, 'bg', 0),
    ];
  },
  accordion: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w * 0.24, d, 'mid', s * 0.06),
      R(w / 2 - w * 0.24, -d / 2, w * 0.24, d, 'mid', s * 0.06),
    ];
    const pts: number[] = [];
    const n = 8;
    for (let i = 0; i <= n; i++) pts.push(-w * 0.26 + (w * 0.52 * i) / n, i % 2 ? -d * 0.42 : d * 0.42);
    out.push(R(-w * 0.26, -d * 0.44, w * 0.52, d * 0.88, 'soft', 0, TH * 0.6), PL(pts, TH));
    for (let i = 0; i < 4; i++) out.push(C(w / 2 - w * 0.12, -d * 0.3 + i * d * 0.2, s * 0.035, 'bg', 0));
    return out;
  },

  // ---------------------------------------------------------------- corde
  guitar: (w, d) => {
    const s = Math.min(w, d);
    const bodyPts = lobes([
      { cy: d * 0.27, rx: w * 0.5, ry: d * 0.22 },
      { cy: d * 0.0, rx: w * 0.38, ry: d * 0.15 },
    ]);
    return [
      P(bodyPts, 'soft'),
      C(0, d * 0.08, s * 0.12, 'strong', TH),
      RC(0, d * 0.36, w * 0.36, d * 0.035, 'strong', 0, 0),
      RC(0, -d * 0.3, w * 0.13, d * 0.42, 'mid', 0, TH),
      RC(0, -d * 0.45, w * 0.18, d * 0.1, 'mid', s * 0.04, TH),
      ...[-0.03, 0, 0.03].map((k) => L(w * k, -d * 0.45, w * k, d * 0.36, TH * 0.35)),
    ];
  },
  egtr: (w, d) => {
    const s = Math.min(w, d);
    const bodyPts = lobes([
      { cy: d * 0.26, rx: w * 0.48, ry: d * 0.22 },
      { cy: d * 0.04, rx: w * 0.4, ry: d * 0.14 },
    ]);
    return [
      P(bodyPts, 'soft'),
      P([w * 0.16, d * 0.06, w * 0.34, -d * 0.12, w * 0.4, -d * 0.04, w * 0.3, d * 0.12], 'soft', true, TH),
      RC(0, d * 0.12, w * 0.28, d * 0.05, 'strong', s * 0.01, 0),
      RC(0, d * 0.24, w * 0.28, d * 0.05, 'strong', s * 0.01, 0),
      RC(0, d * 0.36, w * 0.3, d * 0.03, 'mid', 0, 0),
      C(w * 0.26, d * 0.34, s * 0.04, 'bg', TH),
      C(w * 0.18, d * 0.42, s * 0.04, 'bg', TH),
      RC(0, -d * 0.24, w * 0.12, d * 0.5, 'mid', 0, TH),
      P([-w * 0.08, -d * 0.48, w * 0.1, -d * 0.5, w * 0.08, -d * 0.4, -w * 0.06, -d * 0.4], 'mid', true, TH),
    ];
  },
  bass: (w, d) => {
    const s = Math.min(w, d);
    const bodyPts = lobes([
      { cy: d * 0.3, rx: w * 0.48, ry: d * 0.18 },
      { cy: d * 0.12, rx: w * 0.38, ry: d * 0.12 },
    ]);
    return [
      P(bodyPts, 'soft'),
      RC(0, d * 0.2, w * 0.3, d * 0.05, 'strong', s * 0.01, 0),
      RC(0, d * 0.4, w * 0.28, d * 0.03, 'mid', 0, 0),
      RC(0, -d * 0.18, w * 0.12, d * 0.56, 'mid', 0, TH),
      RC(0, -d * 0.46, w * 0.2, d * 0.08, 'strong', s * 0.03, TH),
      ...[-0.03, -0.01, 0.01, 0.03].map((k) => L(w * k, -d * 0.44, w * k, d * 0.4, TH * 0.35)),
    ];
  },
  lute: (w, d) => {
    const s = Math.min(w, d);
    const bodyPts = lobes([
      { cy: d * 0.22, rx: w * 0.5, ry: d * 0.26 },
      { cy: d * 0.0, rx: w * 0.26, ry: d * 0.2 },
    ]);
    return [
      P(bodyPts, 'soft'),
      C(0, d * 0.08, s * 0.1, 'strong', TH),
      RC(0, d * 0.34, w * 0.3, d * 0.03, 'strong', 0, 0),
      RC(0, -d * 0.3, w * 0.12, d * 0.36, 'mid', 0, TH),
      P([-w * 0.08, -d * 0.48, w * 0.08, -d * 0.48, w * 0.06, -d * 0.4, -w * 0.06, -d * 0.4], 'mid', true, TH),
    ];
  },
  banjo: (w, d) => {
    const s = Math.min(w, d);
    const r = Math.min(w * 0.5, d * 0.28);
    return [
      ...drumHead(0, d * 0.22, r, 'mid', 12),
      C(0, d * 0.22, r * 0.78, 'bg', 0),
      RC(0, d * 0.3, w * 0.3, d * 0.02, 'strong', 0, 0),
      RC(0, -d * 0.22, w * 0.12, d * 0.5, 'mid', 0, TH),
      RC(0, -d * 0.45, w * 0.18, d * 0.08, 'strong', s * 0.03, TH),
    ];
  },
  sitar: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, d * 0.28, Math.min(w * 0.5, d * 0.22), 'soft'),
      C(0, d * 0.28, Math.min(w * 0.36, d * 0.15), 'none', TH * 0.5),
      RC(0, -d * 0.12, w * 0.14, d * 0.7, 'mid', 0, TH),
      C(0, -d * 0.4, Math.min(w * 0.22, d * 0.08), 'soft'),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        L(-w * 0.07, -d * 0.36 + i * d * 0.09, w * 0.07, -d * 0.36 + i * d * 0.09, TH * 0.5),
      ),
      C(0, d * 0.3, s * 0.03, 'solid', 0),
    ];
  },
  violin: (w, d) => {
    const s = Math.min(w, d);
    const bodyPts = lobes([
      { cy: d * 0.24, rx: w * 0.46, ry: d * 0.2 },
      { cy: d * 0.1, rx: w * 0.3, ry: d * 0.08 },
      { cy: -d * 0.04, rx: w * 0.4, ry: d * 0.15 },
    ]);
    return [
      P(bodyPts, 'soft'),
      PL(qbez(-w * 0.16, d * 0.02, -w * 0.08, d * 0.12, -w * 0.16, d * 0.24, 6), TH),
      PL(qbez(w * 0.16, d * 0.02, w * 0.08, d * 0.12, w * 0.16, d * 0.24, 6), TH),
      RC(0, d * 0.14, w * 0.24, d * 0.02, 'strong', 0, 0),
      RC(0, -d * 0.12, w * 0.1, d * 0.46, 'strong', s * 0.03, TH),
      RC(0, -d * 0.41, w * 0.08, d * 0.1, 'mid', 0, TH),
      C(0, -d * 0.47, s * 0.06, 'mid', TH),
      L(0, d * 0.44, 0, d / 2, 1.2),
    ];
  },
  harp: (w, d) => {
    const out: Prim[] = [
      P([-w * 0.42, d * 0.46, w * 0.46, -d * 0.36, w * 0.36, -d * 0.46, -w * 0.48, d * 0.36], 'soft'),
      RC(-w * 0.42, -d * 0.02, w * 0.1, d * 0.9, 'mid', w * 0.04),
      PL(qbez(-w * 0.42, -d * 0.46, w * 0.1, -d * 0.3, w * 0.42, -d * 0.42, 10), 1.4),
    ];
    for (let i = 1; i < 8; i++) {
      const k = i / 8;
      out.push(
        L(-w * 0.38 + k * w * 0.8, -d * 0.44 + k * d * 0.04, -w * 0.38 + k * w * 0.8, d * 0.4 - k * d * 0.78, TH * 0.4),
      );
    }
    return out;
  },

  // ---------------------------------------------------------------- fiati
  sax: (w, d) => {
    const s = Math.min(w, d);
    const center = [
      -w * 0.08,
      -d * 0.46,
      -w * 0.04,
      -d * 0.36,
      0,
      -d * 0.2,
      0,
      0,
      -w * 0.02,
      d * 0.2,
      w * 0.06,
      d * 0.34,
      w * 0.2,
      d * 0.32,
      w * 0.26,
      d * 0.18,
    ];
    return [
      P(tube(center, s * 0.04, s * 0.14), 'soft'),
      C(w * 0.26, d * 0.12, s * 0.2, 'mid'),
      C(w * 0.26, d * 0.12, s * 0.12, 'bg', TH),
      ...[0, 1, 2, 3, 4].map((i) => C(-w * 0.07, -d * 0.16 + i * d * 0.08, s * 0.035, 'solid', 0)),
    ];
  },
  trumpet: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, -d * 0.02, w * 0.5, d * 0.48, 'none', w * 0.2, 1.2),
      RC(0, d * 0.02, w * 0.28, d * 0.28, 'none', w * 0.12, TH),
      L(-w * 0.06, -d * 0.46, -w * 0.06, d * 0.28, 1.2),
      P([-w * 0.1, d * 0.28, w * 0.1, d * 0.28, w * 0.34, d * 0.48, -w * 0.34, d * 0.48], 'mid'),
      E(0, d * 0.47, w * 0.34, d * 0.035, 'strong', 0),
      ...[-0.1, 0, 0.1].map((k) => C(w * k, -d * 0.06, s * 0.07, 'solid', TH)),
      C(-w * 0.06, -d * 0.46, s * 0.05, 'strong', 0),
    ];
  },
  trombone: (w, d) => {
    const s = Math.min(w, d);
    return [
      L(-w * 0.12, -d * 0.46, -w * 0.12, d * 0.44, 1.2),
      L(w * 0.04, -d * 0.2, w * 0.04, d * 0.44, 1.2),
      PL(arc(-w * 0.04, d * 0.44, w * 0.08, d * 0.04, 0, Math.PI, 8), 1.2),
      L(-w * 0.12, -d * 0.1, w * 0.04, -d * 0.1, TH),
      L(-w * 0.12, d * 0.2, w * 0.04, d * 0.2, TH),
      L(w * 0.04, -d * 0.2, w * 0.24, -d * 0.36, 1.2),
      P([w * 0.18, -d * 0.32, w * 0.3, -d * 0.4, w * 0.48, -d * 0.04, w * 0.06, -d * 0.04], 'mid'),
      C(-w * 0.12, -d * 0.46, s * 0.05, 'strong', 0),
    ];
  },
  horn: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(-w * 0.06, 0, s * 0.42, 'soft'),
      C(-w * 0.06, 0, s * 0.3, 'none', TH),
      C(-w * 0.06, 0, s * 0.18, 'none', TH),
      C(w * 0.22, d * 0.12, s * 0.26, 'mid'),
      C(w * 0.22, d * 0.12, s * 0.16, 'bg', TH),
      ...[-0.08, 0, 0.08].map((k) => C(-w * 0.06 + w * k, -d * 0.04, s * 0.05, 'solid', 0)),
    ];
  },
  woodwind: (w, d) => {
    const s = Math.min(w, d);
    const horiz = w > d;
    const len = Math.max(w, d) * 0.9;
    const r = s * 0.11;
    const out: Prim[] = [];
    const pt = (a: number, b: number): [number, number] => (horiz ? [a, b] : [b, a]);
    const [x0, y0] = pt(-len / 2, 0);
    out.push(horiz ? RC(0, 0, len, r * 2, 'soft', r) : RC(0, 0, r * 2, len, 'soft', r));
    for (let i = 0; i < 7; i++) {
      const [x, y] = pt(-len * 0.3 + (len * 0.6 * i) / 6, 0);
      out.push(C(x, y, r * 0.5, i % 3 === 2 ? 'bg' : 'solid', i % 3 === 2 ? TH : 0));
    }
    const [bx, by] = pt(len / 2 - r, 0);
    out.push(C(bx, by, r * 1.6, 'mid'));
    out.push(C(x0, y0, r * 0.8, 'strong', 0));
    return out;
  },
  harmonica: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [RC(0, 0, w * 0.9, d * 0.36, 'mid', s * 0.06)];
    for (let i = 0; i < 10; i++) out.push(RC(-w * 0.38 + (w * 0.76 * i) / 9, d * 0.08, w * 0.04, d * 0.1, 'bg', 0, 0));
    out.push(L(-w * 0.45, -d * 0.06, w * 0.45, -d * 0.06, TH * 0.5));
    return out;
  },
  bagpipe: (w, d) => {
    const s = Math.min(w, d);
    return [
      E(0, d * 0.1, w * 0.34, d * 0.3, 'soft'),
      ...[-0.25, -0.05, 0.15].map((k, i) => L(w * k, -d * 0.1, w * (k - 0.1), -d * (0.4 + i * 0.03), 1.3)),
      ...[-0.25, -0.05, 0.15].map((k, i) => C(w * (k - 0.1), -d * (0.4 + i * 0.03), s * 0.05, 'mid', TH)),
      L(w * 0.2, d * 0.3, w * 0.42, d * 0.46, 1.3),
      C(-w * 0.1, d * 0.05, s * 0.06, 'bg', 0),
    ];
  },
  brass: (w, d) => [
    C(0, d * 0.2, Math.min(w, d) * 0.3, 'mid'),
    L(0, -d / 2, 0, d * 0.2, 1.2),
    C(0, d * 0.2, Math.min(w, d) * 0.18, 'bg', TH),
  ],

  // ---------------------------------------------------------------- persone e arredi
  person: (w, d) => body(w, d),
  tech: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...body(w, d),
      PL(arc(0, 0, w * 0.25, w * 0.25, Math.PI * 1.02, Math.PI * 1.98, 12), 1.3),
      C(-w * 0.25, 0, s * 0.06, 'solid', 0),
      C(w * 0.25, 0, s * 0.06, 'solid', 0),
      PL(qbez(-w * 0.25, 0, -w * 0.22, d * 0.22, -w * 0.06, d * 0.26), 1),
    ];
  },
  chair: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d * 0.36, w, d * 0.86, 'soft', s * 0.16),
      R(-w * 0.4, -d * 0.24, w * 0.8, d * 0.64, 'none', s * 0.12, TH * 0.6),
      R(-w / 2, -d / 2, w, d * 0.2, 'mid', s * 0.08),
    ];
  },
  bench: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.12),
      R(-w * 0.44, -d * 0.36, w * 0.88, d * 0.72, 'none', s * 0.1, TH * 0.6),
      ...[-0.25, 0, 0.25].map((k) => C(w * k, 0, s * 0.04, 'strong', 0)),
      RC(w * 0.46, 0, w * 0.04, d * 0.3, 'strong', 0, 0),
    ];
  },
  sofa: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'mid', s * 0.16),
      R(-w * 0.42, -d * 0.24, w * 0.84, d * 0.68, 'soft', s * 0.08, TH),
    ];
    const n = Math.max(2, Math.round(w / 0.7));
    for (let i = 1; i < n; i++)
      out.push(L(-w * 0.42 + (w * 0.84 * i) / n, -d * 0.24, -w * 0.42 + (w * 0.84 * i) / n, d * 0.44, TH));
    return out;
  },
  stool: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...[0, 1, 2, 3].map((i) => {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        return C(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.05, 'solid', 0);
      }),
      C(0, 0, s * 0.38, 'soft'),
      C(0, 0, s * 0.3, 'none', TH * 0.6),
      C(-s * 0.1, -s * 0.1, s * 0.08, 'bg', 0),
    ];
  },
  lectern: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-w / 2, -d * 0.3, w / 2, -d * 0.3, w * 0.44, d / 2, -w * 0.44, d / 2], 'soft'),
      R(-w / 2, -d / 2, w, d * 0.22, 'mid', s * 0.04, TH),
      RC(0, d * 0.1, w * 0.4, d * 0.4, 'bg', s * 0.02, TH * 0.6),
      ...[0, 1, 2].map((i) => L(-w * 0.14, -d * 0.02 + i * d * 0.1, w * 0.14, -d * 0.02 + i * d * 0.1, TH * 0.5)),
    ];
  },
  paper: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-w / 2, -d / 2, w * 0.3, -d / 2, w / 2, -d * 0.3, w / 2, d / 2, -w / 2, d / 2], 'bg'),
      P([w * 0.3, -d / 2, w * 0.3, -d * 0.3, w / 2, -d * 0.3], 'mid', true, TH),
      ...[0, 1, 2, 3, 4].map((i) =>
        L(-w * 0.34, -d * 0.24 + i * d * 0.16, w * (i % 2 ? 0.1 : 0.32), -d * 0.24 + i * d * 0.16, TH * 0.7),
      ),
      C(-w * 0.38, -d * 0.36, s * 0.03, 'solid', 0),
    ];
  },
  stand: (w, d) => {
    const s = Math.min(w, d);
    return [...tripod(0, 0, s * 0.46, -Math.PI / 2), C(0, 0, s * 0.12, 'mid'), C(0, 0, s * 0.05, 'solid', 0)];
  },
  kbdstand: (w, d) => {
    const s = Math.min(w, d);
    const tiers = d > 0.6 ? 2 : 1;
    const out: Prim[] = [
      L(-w * 0.42, -d * 0.42, w * 0.42, d * 0.42, 1.4),
      L(w * 0.42, -d * 0.42, -w * 0.42, d * 0.42, 1.4),
    ];
    for (let t = 0; t < tiers; t++) {
      const y = tiers === 1 ? 0 : -d * 0.2 + t * d * 0.4;
      out.push(
        L(-w * 0.46, y - d * 0.12, -w * 0.46, y + d * 0.12, 1.4),
        L(w * 0.46, y - d * 0.12, w * 0.46, y + d * 0.12, 1.4),
      );
      out.push(
        RC(-w * 0.46, y + d * 0.12, s * 0.08, s * 0.05, 'solid', 0, 0),
        RC(w * 0.46, y + d * 0.12, s * 0.08, s * 0.05, 'solid', 0, 0),
      );
    }
    out.push(C(0, 0, s * 0.08, 'strong'));
    return out;
  },
  gtrstand: (w, d) => {
    const s = Math.min(w, d);
    const n = Math.max(1, Math.round(w / 0.3));
    const out: Prim[] = [];
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + (w * (i + 0.5)) / n;
      const uw = w / n;
      out.push(
        L(cx - uw * 0.36, d * 0.4, cx, -d * 0.2, 1.2),
        L(cx + uw * 0.36, d * 0.4, cx, -d * 0.2, 1.2),
        L(cx, -d * 0.2, cx, -d * 0.44, 1.2),
      );
      out.push(PL(arc(cx, d * 0.18, uw * 0.24, d * 0.12, 0, Math.PI, 8), 1.2), C(cx, -d * 0.44, s * 0.05, 'mid', TH));
    }
    return out;
  },
  ampstand: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'none', s * 0.06, 1.3),
      R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.8, 'soft', s * 0.04, 0),
      L(-w / 2, 0, w / 2, 0, TH),
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => C((sx * w) / 2, (sy * d) / 2, s * 0.05, 'solid', 0))),
    ];
  },
  tbar: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...tripod(0, 0, s * 0.44, -Math.PI / 2),
      RC(0, 0, w * 0.96, s * 0.06, 'strong', 0, 0),
      ...[-0.4, -0.14, 0.14, 0.4].map((k) => C(w * k, 0, s * 0.08, 'mid', TH)),
      C(0, 0, s * 0.06, 'solid', 0),
    ];
  },
  musicstand: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...tripod(0, d * 0.1, s * 0.38, -Math.PI / 2),
      RC(0, -d * 0.06, w, d * 0.22, 'soft', s * 0.04),
      L(-w * 0.48, d * 0.04, w * 0.48, d * 0.04, 1.2),
      C(0, -d * 0.06, s * 0.05, 'strong', 0),
    ];
  },
  table: (w, d) => {
    const s = Math.min(w, d);
    const i = s * 0.08;
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
      R(-w / 2 + i, -d / 2 + i, w - 2 * i, d - 2 * i, 'none', s * 0.03, TH * 0.5),
      ...[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => C(sx * (w / 2 - i * 1.4), sy * (d / 2 - i * 1.4), s * 0.04, 'mid', 0)),
      ),
    ];
  },
  pedalboard: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'strong', s * 0.06),
      R(-w * 0.46, -d * 0.42, w * 0.92, d * 0.84, 'soft', s * 0.04, 0),
    ];
    const n = Math.max(2, Math.round(w / 0.1));
    const pw = (w * 0.9) / n;
    const rows = d > 0.35 ? 2 : 1;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < n; i++) {
        const cx = -w * 0.45 + pw * (i + 0.5);
        const cy = rows === 1 ? 0 : -d * 0.2 + r * d * 0.4;
        const ph = (d * 0.76) / rows;
        const big = rnd(i + r * 10, 9) > 0.7;
        out.push(RC(cx, cy, pw * (big ? 0.86 : 0.7), ph * 0.8, 'mid', s * 0.03, TH));
        out.push(C(cx, cy + ph * 0.2, Math.min(pw, ph) * 0.12, 'bg', TH * 0.6));
        out.push(
          C(cx - pw * 0.15, cy - ph * 0.22, Math.min(pw, ph) * 0.06, 'solid', 0),
          C(cx + pw * 0.15, cy - ph * 0.22, Math.min(pw, ph) * 0.06, 'solid', 0),
        );
      }
    return out;
  },
  floorfx: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.1),
      R(-w * 0.3, -d * 0.4, w * 0.6, d * 0.26, 'strong', s * 0.04, 0),
    ];
    const n = Math.max(2, Math.min(8, Math.round(w / 0.08)));
    for (let i = 0; i < n; i++)
      out.push(...port(-w * 0.4 + (w * 0.8 * i) / (n - 1), d * 0.26, Math.min(w / n, d) * 0.18));
    return out;
  },

  // ---------------------------------------------------------------- palco
  riser: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', Math.min(0.04, s * 0.04))];
    const horiz = w >= d;
    const n = Math.max(2, Math.min(16, Math.round((horiz ? d : w) / 0.25)));
    for (let i = 1; i < n; i++) {
      const k = -0.5 + i / n;
      out.push(horiz ? L(-w / 2, d * k, w / 2, d * k, TH * 0.4) : L(w * k, -d / 2, w * k, d / 2, TH * 0.4));
    }
    const c = Math.min(0.12, s * 0.12);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - c * 0.7), sy * (d / 2 - c * 0.7), c, c, 'mid', c * 0.2, TH));
    // piedini intermedi ogni ~1 m
    const mx = Math.round(w) - 1;
    const my = Math.round(d) - 1;
    for (let i = 1; i <= mx; i++)
      for (const sy of [-1, 1])
        out.push(RC(-w / 2 + (w * i) / (mx + 1), sy * (d / 2 - c * 0.7), c * 0.7, c * 0.7, 'mid', 0, 0));
    for (let j = 1; j <= my; j++)
      for (const sx of [-1, 1])
        out.push(RC(sx * (w / 2 - c * 0.7), -d / 2 + (d * j) / (my + 1), c * 0.7, c * 0.7, 'mid', 0, 0));
    return out;
  },
  stairs: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft')];
    const n = Math.max(2, Math.round(d / 0.3));
    for (let i = 1; i < n; i++) {
      const y = -d / 2 + (d * i) / n;
      out.push(R(-w / 2, y - (d / n) * 0.16, w, (d / n) * 0.16, 'mid', 0, 0), L(-w / 2, y, w / 2, y, TH));
    }
    out.push(R(-w / 2, -d / 2, w * 0.06, d, 'strong', 0, 0), R(w / 2 - w * 0.06, -d / 2, w * 0.06, d, 'strong', 0, 0));
    const s = Math.min(w, d);
    out.push(
      P([0, -d * 0.36, s * 0.12, -d * 0.2, -s * 0.12, -d * 0.2], 'solid', true, 0),
      L(0, -d * 0.2, 0, d * 0.3, 1.2),
    );
    return out;
  },
  ramp: (w, d) => {
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft'),
      R(-w / 2, -d / 2, w * 0.06, d, 'mid', 0, 0),
      R(w / 2 - w * 0.06, -d / 2, w * 0.06, d, 'mid', 0, 0),
    ];
    const n = Math.max(2, Math.round(d / Math.max(0.4, w * 0.5)));
    for (let i = 0; i < n; i++) {
      const y = -d * 0.4 + (d * 0.8 * i) / n;
      out.push(PL([-w * 0.3, y + (d * 0.8) / n / 2, 0, y, w * 0.3, y + (d * 0.8) / n / 2], 1.1));
    }
    return out;
  },
  cableramp: (w, d) => {
    const s = Math.min(w, d);
    const horiz = w >= d;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'mid', s * 0.1)];
    const n = 5;
    for (let i = 0; i < n; i++) {
      const k = -0.32 + (0.64 * i) / (n - 1);
      out.push(
        horiz ? RC(0, d * k, w * 0.92, d * 0.08, 'strong', 0, 0) : RC(w * k, 0, w * 0.08, d * 0.92, 'strong', 0, 0),
      );
    }
    const m = Math.max(2, Math.round(Math.max(w, d) / 0.3));
    for (let i = 0; i < m; i++) {
      const k = -0.5 + (i + 0.5) / m;
      out.push(horiz ? RC(w * k, 0, w * 0.04, d * 0.94, 'bg', 0, 0) : RC(0, d * k, w * 0.94, d * 0.04, 'bg', 0, 0));
    }
    return out;
  },
  zone: (w, d) => {
    const s = Math.min(w, d);
    const c = Math.min(0.4, s * 0.18);
    const out: Prim[] = [{ t: 'rect', x: -w / 2, y: -d / 2, w, h: d, f: 'soft', dash: true, sw: TH }];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = (sx * w) / 2;
        const y = (sy * d) / 2;
        out.push(PL([x - sx * c, y, x, y, x, y - sy * c], 1.6));
      }
    return out;
  },
  screen: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', 0, TH),
      R(-w * 0.48, -d * 0.1, w * 0.96, d * 0.6, 'bg', 0, TH * 0.5),
      RC(-w / 2 + s * 0.3, 0, s * 0.6, d, 'strong', 0, 0),
      RC(w / 2 - s * 0.3, 0, s * 0.6, d, 'strong', 0, 0),
    ];
  },
  truss: (w, d) => {
    const horiz = w >= d;
    const len = horiz ? w : d;
    const th = horiz ? d : w;
    const out: Prim[] = [];
    const rail = th * 0.14;
    const pr = (a: number, b: number, aw: number, bh: number, f: Fill, sw?: number) =>
      horiz ? R(a, b, aw, bh, f, 0, sw) : R(b, a, bh, aw, f, 0, sw);
    out.push(pr(-len / 2, -th / 2, len, th, 'soft', 0));
    out.push(pr(-len / 2, -th / 2, len, rail, 'mid', TH), pr(-len / 2, th / 2 - rail, len, rail, 'mid', TH));
    const n = Math.max(2, Math.round(len / (th * 1.0)));
    const zz: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = -len / 2 + (len * i) / n;
      const b = i % 2 ? th / 2 - rail : -th / 2 + rail;
      if (horiz) zz.push(a, b);
      else zz.push(b, a);
    }
    out.push(PL(zz, TH));
    out.push(
      pr(-len / 2, -th / 2, th * 0.12, th, 'strong', 0),
      pr(len / 2 - th * 0.12, -th / 2, th * 0.12, th, 'strong', 0),
    );
    return out;
  },

  // ---------------------------------------------------------------- luci
  movinghead: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.14),
      PL([-s * 0.4, -d * 0.1, -s * 0.4, d * 0.34, s * 0.4, d * 0.34, s * 0.4, -d * 0.1], 1.4),
      C(0, 0, s * 0.32, 'mid'),
      C(0, 0, s * 0.22, 'bg', TH),
      C(0, 0, s * 0.11, 'solid', 0),
      RC(0, -d * 0.4, w * 0.3, d * 0.08, 'strong', 0, 0),
    ];
  },
  par: (w, d) => {
    const s = Math.min(w, d);
    return [
      L(-s * 0.48, 0, s * 0.48, 0, 1.4),
      C(0, 0, s * 0.4, 'mid'),
      C(0, 0, s * 0.3, 'bg', TH),
      C(0, 0, s * 0.2, 'none', TH * 0.5),
      C(0, 0, s * 0.09, 'solid', 0),
      RC(0, -s * 0.44, s * 0.16, s * 0.08, 'strong', 0, 0),
    ];
  },
  parled: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [L(-s * 0.48, 0, s * 0.48, 0, 1.4), C(0, 0, s * 0.4, 'mid'), C(0, 0, s * 0.32, 'strong', TH)];
    out.push(C(0, 0, s * 0.06, 'bg', 0));
    for (let ring = 1; ring <= 2; ring++) {
      const n = ring * 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        out.push(C(Math.cos(a) * s * 0.11 * ring, Math.sin(a) * s * 0.11 * ring, s * 0.04, 'bg', 0));
      }
    }
    return out;
  },
  fresnel: (w, d) => {
    const s = Math.min(w, d);
    return [
      RC(0, -d * 0.06, w * 0.8, d * 0.76, 'soft', s * 0.1),
      L(-w * 0.48, -d * 0.06, w * 0.48, -d * 0.06, 1.4),
      C(0, d * 0.12, s * 0.32, 'mid'),
      C(0, d * 0.12, s * 0.24, 'bg', TH),
      C(0, d * 0.12, s * 0.16, 'none', TH * 0.5),
      C(0, d * 0.12, s * 0.08, 'none', TH * 0.5),
      ...[0, 1, 2].map((i) => L(-w * 0.22 + i * w * 0.22, -d * 0.4, -w * 0.22 + i * w * 0.22, -d * 0.3, TH)),
    ];
  },
  profile: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w * 0.24, -d / 2, w * 0.48, d * 0.5, 'soft', s * 0.1),
      P([-w * 0.18, 0, w * 0.18, 0, w * 0.14, d * 0.42, -w * 0.14, d * 0.42], 'mid'),
      RC(0, d * 0.44, w * 0.34, d * 0.06, 'strong', s * 0.02, 0),
      ...[-1, 1].map((sx) => L(sx * w * 0.24, -d * 0.06, sx * w * 0.42, -d * 0.06, 1.2)),
      L(-w * 0.44, -d * 0.2, w * 0.44, -d * 0.2, 1.4),
      C(0, -d * 0.3, s * 0.1, 'bg', TH),
    ];
  },
  ledbar: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'strong', s * 0.2)];
    const n = Math.max(3, Math.min(24, Math.round(w / 0.08)));
    const cw = w / n;
    for (let i = 0; i < n; i++) {
      out.push(RC(-w / 2 + cw * (i + 0.5), 0, cw * 0.76, d * 0.66, 'mid', Math.min(cw, d) * 0.2, 0));
      out.push(C(-w / 2 + cw * (i + 0.5), 0, Math.min(cw, d) * 0.18, 'bg', 0));
    }
    return out;
  },
  blinder: (w, d) => {
    const s = Math.min(w, d);
    const cols = Math.max(1, Math.round(w / d));
    const rows = cols >= 4 ? 2 : 1;
    const c2 = Math.max(1, Math.round(cols / rows));
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'strong', s * 0.08)];
    const cw = w / c2;
    const ch = d / rows;
    for (let i = 0; i < c2; i++)
      for (let j = 0; j < rows; j++) {
        const cx = -w / 2 + cw * (i + 0.5);
        const cy = -d / 2 + ch * (j + 0.5);
        const r = Math.min(cw, ch) * 0.4;
        out.push(C(cx, cy, r, 'mid', TH), C(cx, cy, r * 0.55, 'bg', 0), C(cx, cy, r * 0.18, 'solid', 0));
      }
    return out;
  },
  strobe: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'strong', s * 0.12),
      R(-w * 0.42, -d * 0.36, w * 0.84, d * 0.72, 'mid', s * 0.08, 0),
      P(
        [
          -w * 0.04,
          -d * 0.32,
          w * 0.14,
          -d * 0.32,
          w * 0.02,
          -d * 0.02,
          w * 0.14,
          -d * 0.02,
          -w * 0.12,
          d * 0.34,
          -w * 0.02,
          d * 0.06,
          -w * 0.14,
          d * 0.06,
        ],
        'bg',
        true,
        0,
      ),
    ];
  },
  motor: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, 0, s * 0.42, 'soft'),
      R(-s * 0.3, -s * 0.24, s * 0.6, s * 0.48, 'mid', s * 0.08, TH),
      C(0, 0, s * 0.12, 'strong', 0),
      L(0, -s * 0.48, 0, s * 0.48, TH, true),
      PL(arc(0, s * 0.34, s * 0.1, s * 0.1, -Math.PI * 0.2, Math.PI * 1.2, 8), 1.3),
    ];
  },
  haze: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d * 0.7, 'soft', s * 0.1),
      R(-w * 0.36, -d * 0.4, w * 0.4, d * 0.16, 'strong', s * 0.03, 0),
      C(w * 0.28, -d * 0.3, s * 0.06, 'bg', TH),
      RC(0, d * 0.22, w * 0.16, d * 0.1, 'mid', 0, TH),
      C(-w * 0.16, d * 0.38, s * 0.12, 'soft', 0),
      C(w * 0.04, d * 0.4, s * 0.14, 'soft', 0),
      C(w * 0.24, d * 0.36, s * 0.1, 'soft', 0),
    ];
  },
  mirrorball: (w, d) => {
    const s = Math.min(w, d);
    const r = s / 2;
    const out: Prim[] = [C(0, 0, r, 'mid')];
    for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const hw = r * Math.sqrt(1 - k * k);
      out.push(L(-hw, r * k, hw, r * k, TH * 0.5), L(r * k, -hw, r * k, hw, TH * 0.5));
    }
    out.push(C(-r * 0.35, -r * 0.35, r * 0.14, 'bg', 0), C(r * 0.2, -r * 0.5, r * 0.07, 'bg', 0));
    return out;
  },

  // ---------------------------------------------------------------- video
  ledwall: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'strong', 0)];
    const horiz = w >= d;
    const n = Math.max(1, Math.round((horiz ? w : d) / 0.5));
    for (let i = 1; i < n; i++) {
      const k = -0.5 + i / n;
      out.push(horiz ? L(w * k, -d / 2, w * k, d / 2, TH * 0.6) : L(-w / 2, d * k, w / 2, d * k, TH * 0.6));
    }
    out.push(horiz ? R(-w / 2, d * 0.1, w, d * 0.4, 'mid', 0, 0) : R(w * 0.1, -d / 2, w * 0.4, d, 'mid', 0, 0));
    return out;
  },
  projector: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-w * 0.24, d / 2, w * 0.24, d / 2, w * 0.1, d * 0.3, -w * 0.1, d * 0.3], 'soft', true, 0),
      R(-w / 2, -d / 2, w, d * 0.8, 'mid', s * 0.08),
      C(0, d * 0.18, s * 0.16, 'bg', TH),
      C(0, d * 0.18, s * 0.08, 'solid', 0),
      ...[0, 1, 2, 3].map((i) => L(-w * 0.4, -d * 0.36 + i * d * 0.08, -w * 0.16, -d * 0.36 + i * d * 0.08, TH * 0.6)),
      C(w * 0.3, -d * 0.3, s * 0.05, 'strong', 0),
    ];
  },
  camera: (w, d) => {
    const s = Math.min(w, d);
    return [
      ...tripod(0, 0, s * 0.46, -Math.PI / 2),
      RC(0, -d * 0.04, w * 0.36, d * 0.46, 'soft', s * 0.05),
      RC(0, d * 0.26, w * 0.22, d * 0.2, 'mid', s * 0.04, TH),
      E(0, d * 0.38, w * 0.14, d * 0.04, 'strong', 0),
      RC(w * 0.16, -d * 0.18, w * 0.12, d * 0.12, 'strong', s * 0.02, 0),
      L(-w * 0.1, -d * 0.26, -w * 0.3, -d * 0.4, 1.2),
    ];
  },
  monitor: (w, d) => {
    const s = Math.min(w, d);
    return [
      E(0, -d * 0.12, w * 0.24, d * 0.28, 'soft', TH),
      R(-w / 2, d * 0.06, w, d * 0.34, 'strong', s * 0.04),
      R(-w * 0.47, d * 0.08, w * 0.94, d * 0.12, 'mid', 0, 0),
    ];
  },

  // ---------------------------------------------------------------- energia e cavi
  power: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
      R(-w * 0.44, -d * 0.4, w * 0.88, d * 0.3, 'strong', s * 0.04, 0),
    ];
    const n = Math.max(3, Math.min(12, Math.round(w / 0.06)));
    for (let i = 0; i < n; i++)
      out.push(RC(-w * 0.4 + (w * 0.8 * (i + 0.5)) / n, -d * 0.25, (w * 0.8 * 0.5) / n, d * 0.16, 'bg', 0, 0));
    const m = Math.max(2, Math.min(6, Math.round(w / 0.12)));
    for (let i = 0; i < m; i++) {
      const cx = -w * 0.36 + (w * 0.72 * i) / Math.max(1, m - 1);
      const r = Math.min(w / m, d) * 0.2;
      out.push(C(cx, d * 0.2, r, 'mid', TH), C(cx, d * 0.2 - r * 0.7, r * 0.18, 'strong', 0));
    }
    out.push(P([w * 0.36, -d * 0.48, w * 0.3, -d * 0.43, w * 0.35, -d * 0.43, w * 0.3, -d * 0.36], 'none', false, TH));
    return out;
  },
  generator: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
      R(w * 0.18, -d * 0.4, w * 0.26, d * 0.5, 'strong', s * 0.03, TH),
    ];
    for (let i = 0; i < 8; i++)
      out.push(L(-w * 0.42, -d * 0.36 + i * d * 0.1, w * 0.06, -d * 0.36 + i * d * 0.1, TH * 0.6));
    out.push(C(w * 0.31, d * 0.3, s * 0.1, 'mid', TH), C(w * 0.31, d * 0.3, s * 0.05, 'solid', 0));
    return out;
  },
  socket: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [C(0, 0, s * 0.48, 'soft'), C(0, 0, s * 0.36, 'mid', TH)];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      out.push(C(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2, s * 0.05, 'solid', 0));
    }
    out.push(RC(0, -s * 0.42, s * 0.1, s * 0.08, 'bg', 0, 0));
    return out;
  },
  cable: (w, d) => {
    const plug = (x: number, dir: number) => [
      RC(x, 0, d * 0.7, d * 0.5, 'mid', d * 0.12, TH),
      L(x + dir * d * 0.35, -d * 0.12, x + dir * d * 0.55, -d * 0.12, TH),
      L(x + dir * d * 0.35, d * 0.12, x + dir * d * 0.55, d * 0.12, TH),
    ];
    return [
      PL(qbez(-w / 2 + d * 0.35, 0, 0, -d * 0.4, w / 2 - d * 0.35, 0, 12), 1.4),
      ...plug(-w / 2 + d * 0.35, -1),
      ...plug(w / 2 - d * 0.35, 1),
    ];
  },
  wireless: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d * 0.3, w, d * 0.8, 'soft', s * 0.06),
      RC(-w * 0.1, d * 0.1, w * 0.4, d * 0.26, 'strong', s * 0.03, 0),
    ];
    for (let i = 0; i < 5; i++)
      out.push(RC(w * 0.16 + i * w * 0.05, d * 0.1, w * 0.03, d * 0.2, i < 3 ? 'solid' : 'mid', 0, 0));
    for (const sx of [-1, 1])
      out.push(
        L(sx * w * 0.38, -d * 0.3, sx * w * 0.44, -d * 0.48, 1.3),
        C(sx * w * 0.44, -d * 0.48, s * 0.05, 'solid', 0),
      );
    return out;
  },
  antenna: (w, d) => {
    const s = Math.min(w, d);
    return [
      P([-w * 0.4, d * 0.3, w * 0.4, d * 0.3, w * 0.1, -d * 0.46, -w * 0.1, -d * 0.46], 'soft'),
      P([-w * 0.24, d * 0.18, w * 0.24, d * 0.18, w * 0.06, -d * 0.3, -w * 0.06, -d * 0.3], 'mid', true, TH),
      RC(0, d * 0.4, w * 0.2, d * 0.14, 'strong', s * 0.03, 0),
    ];
  },

  // ---------------------------------------------------------------- sicurezza e logistica
  exit: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'mid', s * 0.08),
      R(-w * 0.42, -d * 0.36, w * 0.36, d * 0.72, 'bg', s * 0.04, TH),
      P(
        [
          -w * 0.02,
          -d * 0.12,
          w * 0.2,
          -d * 0.12,
          w * 0.2,
          -d * 0.3,
          w * 0.44,
          0,
          w * 0.2,
          d * 0.3,
          w * 0.2,
          d * 0.12,
          -w * 0.02,
          d * 0.12,
        ],
        'solid',
        true,
        0,
      ),
    ];
  },
  barrier: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
      R(-w / 2, d * 0.2, w, d * 0.18, 'strong', s * 0.04, 0),
    ];
    const n = Math.max(2, Math.round(w / 0.1));
    for (let i = 1; i < n; i++) out.push(L(-w / 2 + (w * i) / n, -d * 0.42, -w / 2 + (w * i) / n, d * 0.12, TH * 0.6));
    const m = Math.max(1, Math.round(w / 1));
    for (let i = 0; i <= m; i++) out.push(RC(-w / 2 + (w * i) / m, d * 0.29, s * 0.12, d * 0.3, 'solid', 0, 0));
    return out;
  },
  extinguisher: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, s * 0.04, s * 0.38, 'mid'),
      C(-s * 0.12, -s * 0.08, s * 0.1, 'bg', 0),
      RC(0, -s * 0.38, s * 0.3, s * 0.1, 'strong', s * 0.04, 0),
      PL(qbez(s * 0.1, -s * 0.38, s * 0.48, -s * 0.2, s * 0.38, s * 0.3), 1.3),
      C(0, s * 0.04, s * 0.06, 'solid', 0),
    ];
  },
  firstaid: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'mid', s * 0.14),
      RC(0, 0, s * 0.2, s * 0.64, 'bg', s * 0.03, 0),
      RC(0, 0, s * 0.64, s * 0.2, 'bg', s * 0.03, 0),
      RC(0, -d * 0.46, w * 0.3, d * 0.06, 'strong', 0, 0),
    ];
  },
  case: (w, d) => {
    const s = Math.min(w, d);
    const c = s * 0.14;
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
      R(-w / 2 + c * 0.5, -d / 2 + c * 0.5, w - c, d - c, 'none', s * 0.03, TH * 0.6),
    ];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - c / 2), sy * (d / 2 - c / 2), c, c, 'strong', c * 0.25, 0));
    out.push(RC(0, 0, Math.min(w * 0.3, 0.2), s * 0.08, 'mid', s * 0.04, TH));
    out.push(
      RC(-w * 0.3, d / 2 - c * 0.3, c * 0.8, c * 0.5, 'mid', 0, 0),
      RC(w * 0.3, d / 2 - c * 0.3, c * 0.8, c * 0.5, 'mid', 0, 0),
    );
    return out;
  },
  vehicle: (w, d) => {
    const s = Math.min(w, d);
    const horiz = w > d;
    if (horiz) {
      const cab = Math.min(w * 0.22, 2.2);
      const out: Prim[] = [R(-w / 2, -d / 2, w - cab - s * 0.04, d, 'soft', s * 0.03)];
      const n = Math.max(2, Math.round((w - cab) / 0.8));
      for (let i = 1; i < n; i++)
        out.push(L(-w / 2 + ((w - cab) * i) / n, -d / 2, -w / 2 + ((w - cab) * i) / n, d / 2, TH * 0.5));
      out.push(
        R(w / 2 - cab, -d * 0.46, cab, d * 0.92, 'mid', s * 0.12),
        R(w / 2 - cab * 0.4, -d * 0.4, cab * 0.26, d * 0.8, 'bg', s * 0.06, TH),
      );
      return out;
    }
    const cab = Math.min(d * 0.22, 2.2);
    const out: Prim[] = [R(-w / 2, -d / 2 + cab + s * 0.04, w, d - cab - s * 0.04, 'soft', s * 0.03)];
    out.push(
      R(-w * 0.46, -d / 2, w * 0.92, cab, 'mid', s * 0.12),
      R(-w * 0.4, -d / 2 + cab * 0.14, w * 0.8, cab * 0.26, 'bg', s * 0.06, TH),
    );
    return out;
  },
  tent: (w, d) => [
    P([-w / 2, -d / 2, w / 2, -d / 2, 0, 0], 'soft'),
    P([w / 2, -d / 2, w / 2, d / 2, 0, 0], 'mid'),
    P([w / 2, d / 2, -w / 2, d / 2, 0, 0], 'soft'),
    P([-w / 2, d / 2, -w / 2, -d / 2, 0, 0], 'mid'),
    C(0, 0, Math.min(w, d) * 0.03, 'solid', 0),
  ],
  fan: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [C(0, 0, s * 0.48, 'soft'), C(0, 0, s * 0.42, 'none', TH * 0.5)];
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const b = a + 0.9;
      out.push(
        P(
          [0, 0, Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38, Math.cos(b) * s * 0.3, Math.sin(b) * s * 0.3],
          'mid',
          true,
          TH,
        ),
      );
    }
    out.push(C(0, 0, s * 0.08, 'strong', 0));
    return out;
  },
};

// ------------------------------------------------------------------ modelli di marca
// Sagome semplificate dei modelli reali (vista dall'alto, manico verso il fondo):
// solo contorno e parti funzionali, mai loghi o scritte di marca.

/** spline chiusa (Catmull-Rom) per punti normalizzati: x in semilarghezze, y in profondità */
function smoothBody(pts: number[], w: number, d: number, n = 5): number[] {
  const m = pts.length / 2;
  const X = (i: number) => (pts[((i + m) % m) * 2] * w) / 2;
  const Y = (i: number) => pts[((i + m) % m) * 2 + 1] * d;
  const out: number[] = [];
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, e: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
      out.push(f(X(i - 1), X(i), X(i + 1), X(i + 2)), f(Y(i - 1), Y(i), Y(i + 1), Y(i + 2)));
    }
  }
  return out;
}
/** spezzata spigolosa, stessi riferimenti di smoothBody */
const sharpBody = (pts: number[], w: number, d: number): number[] =>
  pts.map((v, i) => (i % 2 === 0 ? (v * w) / 2 : v * d));
/** metà destra (dal manico al fondo) specchiata a sinistra */
function mirrored(right: number[]): number[] {
  const left: number[] = [];
  for (let i = right.length - 2; i >= 0; i -= 2) if (right[i] !== 0) left.push(-right[i], right[i + 1]);
  return [...right, ...left];
}

type Head = 'inline6' | '3x3' | 'inline4' | '2x2';
/** manico, paletta, meccaniche e corde; y0 = inizio del corpo (frazione di d) */
function neckHead(w: number, d: number, y0: number, head: Head, nwK = 0.13, yBridge = 0.4): Prim[] {
  const s = Math.min(w, d);
  const nw = w * nwK;
  const hl = d * (head === '3x3' || head === '2x2' ? 0.17 : 0.16);
  const yTop = -d / 2;
  const yNut = yTop + hl;
  const out: Prim[] = [];
  if (head === 'inline6' || head === 'inline4') {
    out.push(
      P(
        [
          -nw / 2,
          yNut,
          -nw * 0.62,
          yTop + hl * 0.25,
          -nw * 0.2,
          yTop,
          nw * 0.5,
          yTop + hl * 0.05,
          nw * 0.8,
          yTop + hl * (head === 'inline4' ? 0.35 : 0.5),
          nw / 2,
          yNut,
        ],
        'mid',
        true,
        TH,
      ),
    );
    const k = head === 'inline4' ? 4 : 6;
    for (let i = 0; i < k; i++)
      out.push(C(-nw * 0.3, yTop + hl * (0.12 + (0.78 * i) / (k - 1)), s * 0.025, 'solid', 0));
  } else {
    out.push(
      P(
        [
          -nw / 2,
          yNut,
          -nw * 0.78,
          yTop + hl * 0.12,
          -nw * 0.5,
          yTop,
          0,
          yTop + hl * 0.08,
          nw * 0.5,
          yTop,
          nw * 0.78,
          yTop + hl * 0.12,
          nw / 2,
          yNut,
        ],
        'mid',
        true,
        TH,
      ),
    );
    const k = head === '2x2' ? 2 : 3;
    for (let i = 0; i < k; i++)
      for (const sx of [-1, 1])
        out.push(C(sx * nw * 0.95, yTop + hl * (0.2 + (0.6 * i) / Math.max(1, k - 1)), s * 0.025, 'solid', 0));
  }
  out.push(RC(0, (yNut + y0 * d) / 2 + d * 0.02, nw, y0 * d - yNut + d * 0.04, 'mid', 0, TH));
  out.push(L(-nw / 2, yNut, nw / 2, yNut, 1.2));
  const strings = head === 'inline4' || head === '2x2' ? [-0.3, -0.1, 0.1, 0.3] : [-0.34, -0.2, -0.07, 0.07, 0.2, 0.34];
  for (const k of strings) out.push(L(nw * k, yNut, nw * k * 1.2, yBridge * d, TH * 0.3));
  return out;
}
const humbucker = (cx: number, cy: number, w: number, h: number): Prim => RC(cx, cy, w, h, 'strong', h * 0.25, 0);
const single = (cx: number, cy: number, w: number, h: number): Prim => RC(cx, cy, w, h, 'strong', h * 0.5, 0);
/** fori a f di una cassa semiacustica */
const fHole = (cx: number, cy: number, h: number, sx: number): Prim =>
  PL(qbez(cx - sx * h * 0.12, cy - h / 2, cx + sx * h * 0.18, cy, cx - sx * h * 0.05, cy + h / 2, 6), 1.3);

/** strumento a corde da modello: corpo + dettagli + manico */
const gtrModel =
  (
    bodyPts: number[],
    details: (w: number, d: number, s: number) => Prim[],
    head: Head,
    sharp = false,
    y0 = 0.1,
    nwK = 0.13,
  ): GlyphFn =>
  (w, d) => {
    const s = Math.min(w, d);
    return [
      P(sharp ? sharpBody(bodyPts, w, d) : smoothBody(bodyPts, w, d), 'soft'),
      ...details(w, d, s),
      ...neckHead(w, d, y0, head, nwK),
    ];
  };

const STRAT = [
  0.14, 0.1, 0.3, 0.13, 0.44, 0.05, 0.56, 0.01, 0.7, 0.06, 0.84, 0.17, 0.76, 0.26, 0.96, 0.36, 0.9, 0.46, 0.5, 0.5, 0,
  0.505, -0.5, 0.5, -0.9, 0.46, -0.98, 0.36, -0.78, 0.25, -0.86, 0.13, -0.72, -0.01, -0.58, -0.05, -0.46, 0.0, -0.3,
  0.12, -0.14, 0.1,
];
const TELE = [
  0.14, 0.1, 0.3, 0.14, 0.52, 0.08, 0.74, 0.1, 0.88, 0.2, 0.9, 0.36, 0.86, 0.46, 0.5, 0.5, 0, 0.505, -0.5, 0.5, -0.86,
  0.46, -0.92, 0.36, -0.9, 0.18, -0.8, 0.09, -0.5, 0.06, -0.14, 0.07,
];
const LESPAUL = [
  0.14, 0.1, 0.28, 0.14, 0.44, 0.05, 0.6, 0.07, 0.78, 0.18, 0.74, 0.27, 0.96, 0.36, 0.88, 0.47, 0.5, 0.51, 0, 0.515,
  -0.5, 0.51, -0.88, 0.47, -0.96, 0.36, -0.8, 0.24, -0.82, 0.14, -0.6, 0.07, -0.14, 0.07,
];
const SG = mirrored([
  0.14, 0.1, 0.3, 0.13, 0.5, -0.01, 0.62, -0.03, 0.72, 0.1, 0.66, 0.22, 0.9, 0.34, 0.86, 0.46, 0.5, 0.5, 0, 0.505,
]);
const ES335 = mirrored([
  0.12, 0.1, 0.3, 0.14, 0.48, 0.03, 0.66, 0.04, 0.84, 0.14, 0.8, 0.26, 0.98, 0.38, 0.9, 0.48, 0.5, 0.52, 0, 0.525,
]);
const EXPLORER = [
  0.12, 0.1, 0.3, 0.16, 0.66, -0.06, 0.8, 0.0, 0.42, 0.3, 1.0, 0.44, 0.92, 0.52, -0.3, 0.52, -0.98, 0.3, -0.6, 0.12,
  -0.12, 0.1,
];
const FLYINGV = [0.12, 0.06, 1.0, 0.46, 0.86, 0.53, 0.04, 0.3, -0.04, 0.3, -0.86, 0.53, -1.0, 0.46, -0.12, 0.06];
const OFFSET = [
  0.14, 0.1, 0.28, 0.13, 0.44, 0.06, 0.6, 0.06, 0.78, 0.16, 0.74, 0.28, 0.96, 0.42, 0.86, 0.5, 0.4, 0.52, -0.3, 0.5,
  -0.9, 0.44, -0.98, 0.3, -0.82, 0.2, -0.84, 0.06, -0.66, -0.02, -0.46, 0.0, -0.3, 0.12, -0.14, 0.1,
];
const RICK = [
  0.14, 0.12, 0.32, 0.12, 0.5, 0.02, 0.66, 0.06, 0.8, 0.2, 0.76, 0.3, 0.96, 0.4, 0.88, 0.5, 0.4, 0.52, -0.3, 0.5, -0.9,
  0.44, -0.96, 0.3, -0.82, 0.16, -0.9, 0.0, -0.74, -0.1, -0.5, -0.04, -0.34, 0.06, -0.14, 0.1,
];
const DREAD = mirrored([0.12, 0.02, 0.62, 0.03, 0.78, 0.1, 0.74, 0.22, 0.9, 0.34, 0.96, 0.44, 0.8, 0.52, 0, 0.53]);
const ROUNDSH = mirrored([0.12, 0.02, 0.5, 0.03, 0.74, 0.12, 0.7, 0.24, 0.92, 0.36, 0.94, 0.46, 0.7, 0.52, 0, 0.53]);
const JUMBO = mirrored([0.12, 0.0, 0.5, 0.0, 0.72, 0.08, 0.62, 0.22, 0.96, 0.34, 1.0, 0.44, 0.76, 0.52, 0, 0.535]);
const VIOLINB = mirrored([0.12, 0.08, 0.62, 0.1, 0.74, 0.18, 0.5, 0.28, 0.5, 0.32, 0.82, 0.4, 0.76, 0.5, 0, 0.52]);

const stratBits = (w: number, d: number, s: number, hss = false): Prim[] => [
  P(
    smoothBody(
      [0.14, 0.1, 0.36, 0.14, 0.52, 0.18, 0.6, 0.3, 0.74, 0.4, 0.5, 0.44, 0.1, 0.42, -0.5, 0.4, -0.62, 0.2, -0.4, 0.1],
      w,
      d,
    ),
    'bg',
    true,
    TH,
  ),
  ...(hss ? [humbucker(0, d * 0.34, w * 0.3, d * 0.045)] : [single(w * 0.01, d * 0.34, w * 0.3, d * 0.025)]),
  single(0, d * 0.27, w * 0.3, d * 0.025),
  single(0, d * 0.2, w * 0.3, d * 0.025),
  RC(0, d * 0.41, w * 0.3, d * 0.035, 'mid', 0, TH),
  knob(w * 0.22, d * 0.33, s * 0.04),
  knob(w * 0.27, d * 0.38, s * 0.04),
  knob(w * 0.3, d * 0.43, s * 0.04),
];

const MODEL_GLYPHS: Record<string, GlyphFn> = {
  gtrStrat: gtrModel(STRAT, (w, d, s) => stratBits(w, d, s), 'inline6'),
  gtrSuperstrat: gtrModel(STRAT, (w, d, s) => stratBits(w, d, s, true), 'inline6'),
  gtrTele: gtrModel(
    TELE,
    (w, d, s) => [
      P(
        smoothBody([0.14, 0.1, 0.32, 0.15, 0.34, 0.3, 0.1, 0.36, -0.5, 0.36, -0.7, 0.2, -0.5, 0.08], w, d),
        'bg',
        true,
        TH,
      ),
      single(0, d * 0.2, w * 0.26, d * 0.025),
      RC(0, d * 0.37, w * 0.36, d * 0.1, 'mid', s * 0.02, TH),
      single(0, d * 0.35, w * 0.24, d * 0.025),
      RC(w * 0.3, d * 0.36, w * 0.1, d * 0.16, 'mid', s * 0.04, TH),
      knob(w * 0.3, d * 0.32, s * 0.035),
      knob(w * 0.3, d * 0.39, s * 0.035),
    ],
    'inline6',
  ),
  gtrLesPaul: gtrModel(
    LESPAUL,
    (w, d, s) => [
      P(smoothBody([0.5, 0.13, 0.62, 0.18, 0.5, 0.26, 0.3, 0.3, 0.22, 0.2, 0.3, 0.14], w, d), 'bg', true, TH),
      humbucker(0, d * 0.2, w * 0.3, d * 0.045),
      humbucker(0, d * 0.32, w * 0.3, d * 0.045),
      L(-w * 0.17, d * 0.38, w * 0.17, d * 0.38, 2),
      L(-w * 0.17, d * 0.43, w * 0.17, d * 0.43, 2.4),
      knob(w * 0.22, d * 0.33, s * 0.04),
      knob(w * 0.33, d * 0.36, s * 0.04),
      knob(w * 0.2, d * 0.42, s * 0.04),
      knob(w * 0.31, d * 0.45, s * 0.04),
      C(-w * 0.3, d * 0.16, s * 0.03, 'strong', 0),
    ],
    '3x3',
  ),
  gtrSG: gtrModel(
    SG,
    (w, d, s) => [
      P(
        smoothBody(
          [0.12, 0.1, 0.36, 0.14, 0.36, 0.3, 0.2, 0.44, -0.2, 0.44, -0.36, 0.3, -0.36, 0.14, -0.12, 0.1],
          w,
          d,
        ),
        'bg',
        true,
        TH,
      ),
      humbucker(0, d * 0.2, w * 0.3, d * 0.045),
      humbucker(0, d * 0.32, w * 0.3, d * 0.045),
      L(-w * 0.17, d * 0.38, w * 0.17, d * 0.38, 2),
      L(-w * 0.17, d * 0.43, w * 0.17, d * 0.43, 2.4),
      knob(w * 0.22, d * 0.36, s * 0.04),
      knob(w * 0.32, d * 0.39, s * 0.04),
      knob(w * 0.2, d * 0.43, s * 0.04),
      knob(w * 0.3, d * 0.46, s * 0.04),
    ],
    '3x3',
  ),
  gtrES335: gtrModel(
    ES335,
    (w, d, s) => [
      fHole(-w * 0.34, d * 0.3, d * 0.14, -1),
      fHole(w * 0.34, d * 0.3, d * 0.14, 1),
      humbucker(0, d * 0.2, w * 0.24, d * 0.04),
      humbucker(0, d * 0.31, w * 0.24, d * 0.04),
      L(-w * 0.14, d * 0.37, w * 0.14, d * 0.37, 2),
      L(-w * 0.14, d * 0.42, w * 0.14, d * 0.42, 2.4),
      knob(w * 0.22, d * 0.4, s * 0.035),
      knob(w * 0.32, d * 0.42, s * 0.035),
      knob(w * 0.2, d * 0.46, s * 0.035),
      knob(w * 0.3, d * 0.48, s * 0.035),
    ],
    '3x3',
    false,
    0.1,
    0.11,
  ),
  gtrExplorer: gtrModel(
    EXPLORER,
    (w, d, s) => [
      humbucker(0, d * 0.2, w * 0.26, d * 0.045),
      humbucker(0, d * 0.31, w * 0.26, d * 0.045),
      L(-w * 0.14, d * 0.38, w * 0.14, d * 0.38, 2),
      knob(w * 0.18, d * 0.45, s * 0.04),
      knob(w * 0.28, d * 0.47, s * 0.04),
      knob(w * 0.38, d * 0.49, s * 0.04),
    ],
    'inline6',
    true,
  ),
  gtrFlyingV: gtrModel(
    FLYINGV,
    (w, d, s) => [
      P(sharpBody([0.14, 0.12, 0.5, 0.3, 0.06, 0.26, -0.06, 0.26, -0.5, 0.3, -0.14, 0.12], w, d), 'bg', true, TH),
      humbucker(0, d * 0.15, w * 0.2, d * 0.04),
      humbucker(0, d * 0.22, w * 0.2, d * 0.04),
      knob(w * 0.3, d * 0.4, s * 0.04),
      knob(w * 0.36, d * 0.45, s * 0.04),
      knob(-w * 0.32, d * 0.42, s * 0.04),
    ],
    '3x3',
    true,
  ),
  gtrOffset: gtrModel(
    OFFSET,
    (w, d, s) => [
      P(
        smoothBody(
          [0.14, 0.1, 0.44, 0.12, 0.58, 0.24, 0.66, 0.42, 0.2, 0.44, -0.5, 0.42, -0.7, 0.3, -0.56, 0.12],
          w,
          d,
        ),
        'bg',
        true,
        TH,
      ),
      RC(0, d * 0.19, w * 0.3, d * 0.04, 'strong', d * 0.01, 0),
      RC(0, d * 0.3, w * 0.3, d * 0.04, 'strong', d * 0.01, 0),
      RC(0, d * 0.4, w * 0.26, d * 0.025, 'mid', 0, TH),
      RC(-w * 0.04, d * 0.47, w * 0.24, d * 0.04, 'mid', s * 0.02, TH),
      RC(-w * 0.3, d * 0.13, w * 0.16, d * 0.04, 'mid', s * 0.02, TH),
      knob(w * 0.28, d * 0.4, s * 0.04),
      knob(w * 0.36, d * 0.43, s * 0.04),
    ],
    'inline6',
  ),
  bassP: gtrModel(
    STRAT,
    (w, d, s) => [
      P(smoothBody([0.14, 0.1, 0.4, 0.13, 0.5, 0.3, 0.3, 0.4, -0.4, 0.38, -0.6, 0.2, -0.4, 0.1], w, d), 'bg', true, TH),
      single(-w * 0.07, d * 0.22, w * 0.16, d * 0.03),
      single(w * 0.07, d * 0.25, w * 0.16, d * 0.03),
      RC(0, d * 0.43, w * 0.26, d * 0.035, 'mid', 0, TH),
      knob(w * 0.24, d * 0.36, s * 0.04),
      knob(w * 0.3, d * 0.41, s * 0.04),
    ],
    'inline4',
    false,
    0.12,
    0.12,
  ),
  bassJ: gtrModel(
    OFFSET,
    (w, d, s) => [
      P(
        smoothBody([0.14, 0.1, 0.4, 0.13, 0.46, 0.3, 0.2, 0.38, -0.4, 0.36, -0.6, 0.2, -0.4, 0.1], w, d),
        'bg',
        true,
        TH,
      ),
      single(0, d * 0.22, w * 0.28, d * 0.025),
      single(0, d * 0.33, w * 0.28, d * 0.025),
      RC(0, d * 0.43, w * 0.26, d * 0.035, 'mid', 0, TH),
      RC(w * 0.28, d * 0.38, w * 0.1, d * 0.14, 'mid', s * 0.03, TH),
      knob(w * 0.28, d * 0.34, s * 0.035),
      knob(w * 0.28, d * 0.38, s * 0.035),
      knob(w * 0.28, d * 0.42, s * 0.035),
    ],
    'inline4',
    false,
    0.12,
    0.12,
  ),
  bassStingray: gtrModel(
    STRAT,
    (w, d, s) => [
      P(
        smoothBody([0.14, 0.1, 0.36, 0.13, 0.44, 0.24, 0.3, 0.32, -0.3, 0.32, -0.5, 0.2, -0.36, 0.1], w, d),
        'bg',
        true,
        TH,
      ),
      humbucker(0, d * 0.3, w * 0.32, d * 0.06),
      RC(0, d * 0.43, w * 0.26, d * 0.035, 'mid', 0, TH),
      RC(w * 0.28, d * 0.4, w * 0.12, d * 0.16, 'mid', s * 0.04, TH),
      knob(w * 0.26, d * 0.35, s * 0.03),
      knob(w * 0.3, d * 0.4, s * 0.03),
      knob(w * 0.26, d * 0.45, s * 0.03),
    ],
    'inline4',
    false,
    0.12,
    0.12,
  ),
  bassRick: gtrModel(
    RICK,
    (w, d, s) => [
      P(
        smoothBody(
          [0.14, 0.12, 0.5, 0.14, 0.62, 0.3, 0.3, 0.36, -0.4, 0.34, -0.62, 0.18, -0.5, 0.06, -0.3, 0.12],
          w,
          d,
        ),
        'bg',
        true,
        TH,
      ),
      single(0, d * 0.18, w * 0.24, d * 0.03),
      RC(0, d * 0.34, w * 0.3, d * 0.06, 'mid', s * 0.02, TH),
      single(0, d * 0.34, w * 0.22, d * 0.03),
      RC(0, d * 0.45, w * 0.24, d * 0.04, 'mid', 0, TH),
      knob(w * 0.24, d * 0.4, s * 0.035),
      knob(w * 0.33, d * 0.42, s * 0.035),
      knob(w * 0.22, d * 0.46, s * 0.035),
      knob(w * 0.31, d * 0.48, s * 0.035),
    ],
    '2x2',
    false,
    0.12,
    0.12,
  ),
  bassViolin: gtrModel(
    VIOLINB,
    (w, d, s) => [
      single(0, d * 0.16, w * 0.3, d * 0.03),
      single(0, d * 0.22, w * 0.3, d * 0.03),
      RC(-w * 0.3, d * 0.3, w * 0.36, d * 0.06, 'mid', s * 0.02, TH),
      RC(0, d * 0.38, w * 0.3, d * 0.02, 'strong', 0, 0),
      RC(0, d * 0.47, w * 0.2, d * 0.04, 'mid', s * 0.02, TH),
    ],
    '2x2',
    false,
    0.08,
    0.16,
  ),
  gtrDread: gtrModel(
    DREAD,
    (w, d, s) => [
      C(0, d * 0.16, s * 0.15, 'strong', TH),
      C(0, d * 0.16, s * 0.19, 'none', TH * 0.6),
      P(smoothBody([0.36, 0.12, 0.56, 0.18, 0.62, 0.32, 0.44, 0.34, 0.34, 0.22], w, d), 'mid', true, TH),
      RC(0, d * 0.4, w * 0.36, d * 0.03, 'strong', d * 0.01, 0),
    ],
    '3x3',
    false,
    0.02,
    0.11,
  ),
  gtrRound: gtrModel(
    ROUNDSH,
    (w, d, s) => [
      C(0, d * 0.16, s * 0.15, 'strong', TH),
      C(0, d * 0.16, s * 0.19, 'none', TH * 0.6),
      P(smoothBody([0.34, 0.12, 0.54, 0.2, 0.58, 0.32, 0.42, 0.32, 0.32, 0.22], w, d), 'mid', true, TH),
      RC(0, d * 0.4, w * 0.34, d * 0.03, 'strong', d * 0.01, 0),
    ],
    '3x3',
    false,
    0.02,
    0.11,
  ),
  gtrJumbo: gtrModel(
    JUMBO,
    (w, d, s) => [
      C(0, d * 0.15, s * 0.14, 'strong', TH),
      C(0, d * 0.15, s * 0.18, 'none', TH * 0.6),
      P(smoothBody([0.3, 0.08, 0.6, 0.14, 0.7, 0.3, 0.5, 0.36, 0.3, 0.2], w, d), 'mid', true, TH),
      P(
        smoothBody([0.0, 0.38, 0.3, 0.37, 0.5, 0.42, 0.3, 0.44, 0.0, 0.42, -0.3, 0.44, -0.5, 0.42, -0.3, 0.37], w, d),
        'strong',
        true,
        0,
      ),
    ],
    '3x3',
    false,
    0.0,
    0.1,
  ),

  // ------------------------------------------------ radio e in-ear in rack (frontale verso +y)
  rxHalf: (w, d) => rackDevice(w, d, 1, 2),
  rxDual: (w, d) => rackDevice(w, d, 2, 2),
  rxQuad: (w, d) => rackDevice(w, d, 4, 2),
  iemTx: (w, d) => rackDevice(w, d, 1, 1, true),
  iemTx2: (w, d) => rackDevice(w, d, 2, 2, true),
  antDist: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
      R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.03, TH),
    ];
    for (let i = 0; i < 8; i++) out.push(...port(-w * 0.42 + (w * 0.84 * i) / 7, d * 0.41, s * 0.05));
    out.push(RC(0, -d * 0.05, w * 0.5, d * 0.1, 'strong', s * 0.02, 0));
    return out;
  },
  combiner: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
      R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.03, TH),
    ];
    for (let i = 0; i < 4; i++) out.push(...port(-w * 0.38 + w * 0.16 * i, d * 0.41, s * 0.05));
    out.push(...port(w * 0.36, d * 0.41, s * 0.07));
    out.push(L(-w * 0.38, -d * 0.1, w * 0.36, -d * 0.1, 1.4), L(w * 0.36, -d * 0.1, w * 0.36, d * 0.3, 1.4));
    return out;
  },
  /** antenna direttiva a paletta (log-periodica): elementi a lisca di pesce */
  antPaddle: (w, d) => {
    const out: Prim[] = [
      P([-w * 0.48, d * 0.36, w * 0.48, d * 0.36, w * 0.12, -d * 0.48, -w * 0.12, -d * 0.48], 'soft'),
    ];
    for (let i = 0; i < 7; i++) {
      const y = d * 0.28 - (d * 0.7 * i) / 6;
      const k = 0.4 - (0.28 * i) / 6;
      out.push(L(-w * k, y, w * k, y, TH));
    }
    out.push(L(0, -d * 0.46, 0, d * 0.34, 1.2), RC(0, d * 0.44, w * 0.22, d * 0.12, 'strong', w * 0.03, 0));
    return out;
  },
  /** antenna direttiva attiva a pinna (corpo chiuso con amplificatore) */
  antFin: (w, d) => {
    const s = Math.min(w, d);
    return [
      P(smoothBody([0, -0.48, 0.5, -0.1, 0.84, 0.3, 0.4, 0.38, -0.4, 0.38, -0.84, 0.3, -0.5, -0.1], w, d), 'soft'),
      P(smoothBody([0, -0.3, 0.3, -0.02, 0.5, 0.24, -0.5, 0.24, -0.3, -0.02], w, d), 'mid', true, TH),
      C(w * 0.3, d * 0.3, s * 0.04, 'solid', 0),
      RC(0, d * 0.44, w * 0.2, d * 0.12, 'strong', s * 0.03, 0),
    ];
  },
  /** antenna elicoidale: piano di massa e spirale */
  antHelical: (w, d) => {
    const s = Math.min(w, d);
    const pts: number[] = [];
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2 * 4;
      const r = s * (0.06 + (0.3 * i) / 80);
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    return [C(0, 0, s * 0.48, 'soft'), C(0, 0, s * 0.4, 'none', TH * 0.5), PL(pts, 1.1), C(0, 0, s * 0.05, 'solid', 0)];
  },
  /** antenna omnidirezionale a stilo su base */
  antOmni: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, 0, s * 0.3, 'soft'),
      C(0, 0, s * 0.12, 'mid', TH),
      L(0, 0, 0, -d * 0.48, 1.6),
      C(0, -d * 0.48, s * 0.04, 'solid', 0),
    ];
  },
  /** trasmettitore bodypack con antenna */
  bodypack: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w * 0.4, -d * 0.3, w * 0.8, d * 0.76, 'soft', s * 0.1),
      RC(0, -d * 0.04, w * 0.5, d * 0.2, 'strong', s * 0.03, 0),
      knob(-w * 0.2, d * 0.28, s * 0.07),
      RC(w * 0.18, d * 0.28, w * 0.16, d * 0.08, 'mid', s * 0.02, TH),
      L(w * 0.24, -d * 0.3, w * 0.3, -d * 0.48, 1.4),
      C(w * 0.3, -d * 0.48, s * 0.04, 'solid', 0),
    ];
  },

  // ------------------------------------------------ spie da modello
  /** spia coassiale bassa: un solo cono con tromba al centro, maniglie ai lati */
  wedgeCoax: (w, d) => {
    const s = Math.min(w, d);
    const face = d * 0.66;
    return [
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.46, d / 2, -w * 0.46, d / 2], 'soft'),
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.48, -d / 2 + face, -w * 0.48, -d / 2 + face], 'mid', true, TH),
      E(0, -d / 2 + face / 2, w * 0.34, face * 0.4, 'bg', TH),
      E(0, -d / 2 + face / 2, w * 0.16, face * 0.2, 'strong', 0),
      E(0, -d / 2 + face / 2, w * 0.05, face * 0.07, 'bg', 0),
      RC(-w * 0.44, d * 0.3, w * 0.06, d * 0.2, 'strong', s * 0.02, 0),
      RC(w * 0.44, d * 0.3, w * 0.06, d * 0.2, 'strong', s * 0.02, 0),
    ];
  },
  /** spia a due coni con tromba centrale */
  wedgeDual: (w, d) => {
    const s = Math.min(w, d);
    const face = d * 0.62;
    return [
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.44, d / 2, -w * 0.44, d / 2], 'soft'),
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.47, -d / 2 + face, -w * 0.47, -d / 2 + face], 'mid', true, TH),
      ...coneFlat(-w * 0.27, -d / 2 + face / 2, w * 0.18, face * 0.34),
      ...coneFlat(w * 0.27, -d / 2 + face / 2, w * 0.18, face * 0.34),
      RC(0, -d / 2 + face / 2, w * 0.14, face * 0.5, 'strong', s * 0.02, 0),
      RC(0, d * 0.32, w * 0.26, d * 0.08, 'bg', d * 0.04, TH),
    ];
  },
};

/** apparecchio in rack visto dall'alto: frontale con display per canale, antenne */
function rackDevice(w: number, d: number, ch: number, ant: number, iem = false): Prim[] {
  const s = Math.min(w, d);
  const fy = d * 0.3;
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.03), R(-w / 2, fy, w, d / 2 - fy, 'mid', s * 0.02, TH)];
  // orecchie da rack per i modelli a larghezza piena
  if (w > 0.4)
    for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - w * 0.02), d * 0.4, w * 0.03, d * 0.2, 'strong', 0, 0));
  const x0 = -w * 0.36;
  const span = w * 0.64;
  for (let i = 0; i < ch; i++) {
    const cx = x0 + (span * (i + 0.5)) / ch;
    const cw = (span / ch) * 0.78;
    out.push(RC(cx - cw * 0.12, (fy + d / 2) / 2, cw * 0.6, (d / 2 - fy) * 0.5, 'strong', s * 0.01, 0));
    out.push(knob(cx + cw * 0.36, (fy + d / 2) / 2, Math.min(cw * 0.12, (d / 2 - fy) * 0.3)));
  }
  if (iem) out.push(...port(w * 0.34, (fy + d / 2) / 2, (d / 2 - fy) * 0.22));
  // antenne BNC: sul frontale per i ricevitori, sul retro per i trasmettitori IEM
  const ay = iem ? -d * 0.42 : d * 0.38;
  const ends = ant === 1 ? [w * 0.42] : [-w * 0.44, w * 0.44];
  for (const ax of ends) {
    out.push(C(ax, ay, s * 0.035, 'solid', 0));
    out.push(L(ax, ay, ax + (ax > 0 ? 1 : -1) * w * 0.03, ay - d * 0.1, 1.4));
  }
  // feritoie di ventilazione sul coperchio
  for (let i = 0; i < 5; i++)
    out.push(L(-w * 0.3 + i * w * 0.05, -d * 0.36, -w * 0.3 + i * w * 0.05, -d * 0.12, TH * 0.5));
  return out;
}
Object.assign(GLYPHS, MODEL_GLYPHS);

/** nomi leggibili dei simboli, per il selettore negli elementi personalizzati */
export const GLYPH_NAMES = Object.keys(GLYPHS);

export function glyphPrims(glyph: string, w: number, d: number): Prim[] {
  return (GLYPHS[glyph] ?? box)(w, d);
}
