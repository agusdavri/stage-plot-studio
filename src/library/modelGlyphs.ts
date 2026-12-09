/**
 * Simboli dei modelli di marca, caricati a richiesta insieme al catalogo dei
 * modelli (vedi loadModels.ts) per non pesare sul primo caricamento.
 */
import { C, coneFlat, E, knob, L, P, PL, port, qbez, R, RC, TH, type GlyphFn, type Prim } from './glyphKit';

/** gruppi di modelli che sono lo stesso oggetto in misure diverse (vedi symbols/) */
export const MODEL_VARIANTS: string[][] = [];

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

export const MODEL_GLYPHS: Record<string, GlyphFn> = {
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
