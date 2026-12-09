/**
 * Simboli della pianta: famiglia "instruments" (tastiere, chitarre, orchestra). Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 *
 * Tastiere: il musicista sta dietro (-y) rivolto al pubblico, quindi i tasti sono
 * sul lato -y, i tasti neri verso +y e i bassi alla sua sinistra (+x).
 * Strumenti a corde e fiati: paletta / imboccatura verso -y, corpo / campana verso +y.
 */
import { C, E, L, P, PL, R, RC, TH, arc, lobes, qbez, tube, type Fill, type GlyphFn, type Prim } from '../glyphKit';

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ aiuti generali
/** spline chiusa (Catmull-Rom): x in semilarghezze, y in frazioni di d */
function smooth(pts: number[], w: number, d: number, n = 5): number[] {
  const m = pts.length / 2;
  const X = (i: number) => (pts[((i + m) % m) * 2] * w) / 2;
  const Y = (i: number) => pts[((i + m) % m) * 2 + 1] * d;
  const out: number[] = [];
  for (let i = 0; i < m; i++)
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, e: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
      out.push(f(X(i - 1), X(i), X(i + 1), X(i + 2)), f(Y(i - 1), Y(i), Y(i + 1), Y(i + 2)));
    }
  return out;
}
/** ellisse ruotata come poligono */
function rell(cx: number, cy: number, rx: number, ry: number, a: number, f: Fill = 'soft', sw?: number): Prim {
  const pts: number[] = [];
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * TAU;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push(cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a));
  }
  return P(pts, f, true, sw);
}
/** rettangolo ruotato */
function rbox(cx: number, cy: number, len: number, wid: number, a: number, f: Fill = 'soft', sw?: number): Prim {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const out: number[] = [];
  for (const [x, y] of [
    [-len / 2, -wid / 2],
    [len / 2, -wid / 2],
    [len / 2, wid / 2],
    [-len / 2, wid / 2],
  ])
    out.push(cx + x * c - y * s, cy + x * s + y * c);
  return P(out, f, true, sw);
}

// ------------------------------------------------------------------ tastiere
/**
 * Tastiera vista dall'alto con il musicista a -y: tasti bianchi da y a y+h,
 * neri verso +y, nota più grave a destra (+x). start: indice della prima nota in CDEFGAB.
 */
function keys(x: number, y: number, w: number, h: number, whites: number, start: number, reverse = false): Prim[] {
  const out: Prim[] = [R(x, y, w, h, reverse ? 'strong' : 'bg', 0, TH)];
  const kw = w / whites;
  for (let i = 1; i < whites; i++) out.push(L(x + w - kw * i, y, x + w - kw * i, y + h, TH * 0.4));
  for (let i = 0; i < whites - 1; i++) {
    const k = (start + i) % 7;
    if (k === 2 || k === 6) continue;
    out.push(R(x + w - kw * (i + 1) - kw * 0.32, y + h * 0.38, kw * 0.64, h * 0.62, reverse ? 'bg' : 'solid', 0, 0));
  }
  return out;
}
/** ruote pitch / modulation */
const wheels = (cx: number, cy: number, h: number, s: number): Prim[] => [
  RC(cx, cy, s * 0.16, h, 'strong', s * 0.02, 0),
  RC(cx - s * 0.04, cy, s * 0.05, h * 0.8, 'bg', s * 0.02, 0),
  RC(cx + s * 0.04, cy, s * 0.05, h * 0.8, 'bg', s * 0.02, 0),
];
const knobRow = (x0: number, x1: number, y: number, n: number, r: number, f: Fill = 'bg'): Prim[] =>
  Array.from({ length: n }, (_, i) => C(x0 + ((x1 - x0) * i) / Math.max(1, n - 1), y, r, f, TH));
const faderRow = (x0: number, x1: number, y: number, n: number, h: number, cw: number, seed = 0): Prim[] => {
  const out: Prim[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / Math.max(1, n - 1);
    out.push(
      L(x, y - h / 2, x, y + h / 2, TH * 0.6),
      RC(x, y - h * 0.3 + h * 0.6 * (((i + seed) * 0.37) % 1), cw, cw * 0.7, 'solid', 0, 0),
    );
  }
  return out;
};

/** tastiera / synth da palco: corpo, tasti, pannello sopra (verso +y) */
function synthBody(
  whites: number,
  start: number,
  keyK: number,
  panel: (w: number, d: number, s: number, py: number, ph: number) => Prim[],
  cheeks = false,
): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const ch = cheeks ? w * 0.04 : w * 0.015;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.08)];
    if (cheeks)
      for (const sx of [-1, 1]) out.push(R(sx > 0 ? w / 2 - ch : -w / 2, -d / 2, ch, d, 'strong', s * 0.04, TH));
    const kh = d * keyK;
    const kx = -w / 2 + ch + w * 0.01;
    const kwid = w - 2 * ch - w * 0.02;
    const py = -d / 2 + kh + d * 0.04;
    out.push(...panel(w, d, s, py, d / 2 - py - d * 0.04));
    out.push(...keys(kx, -d / 2 + d * 0.02, kwid, kh, whites, start));
    return out;
  };
}

/** caviglia / meccanica laterale */
const peg = (x: number, y: number, side: number, s: number, f: Fill = 'solid'): Prim[] => [
  L(x, y, x + side * s * 0.05, y, TH * 1.2),
  RC(x + side * s * 0.065, y, s * 0.04, s * 0.03, f, s * 0.01, 0),
];

// ------------------------------------------------------------------ strumenti a corde
type Head = 'sides' | 'inline' | 'slot' | 'none' | 'bent';
interface Neck {
  /** inizio del corpo (y assoluta) */
  y0: number;
  /** larghezza del manico al capotasto */
  nw: number;
  head: Head;
  /** lunghezza della paletta */
  hl: number;
  /** meccaniche per lato (sinistra, destra) */
  tl: number;
  tr: number;
  strings: number;
  /** y del ponte */
  yb: number;
  frets: boolean;
  board?: Fill;
}
function neck(w: number, d: number, o: Neck): Prim[] {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  const top = -d / 2;
  const nut = top + o.hl;
  const nw2 = o.nw * 1.22;
  const hw = o.nw * 1.7;
  // paletta
  if (o.head === 'sides' || o.head === 'slot') {
    const pts =
      o.head === 'slot'
        ? [-o.nw * 0.55, nut, -o.nw * 0.6, top, o.nw * 0.6, top, o.nw * 0.55, nut]
        : [
            -o.nw / 2,
            nut,
            -hw / 2,
            top + o.hl * 0.25,
            -hw * 0.36,
            top,
            0,
            top + o.hl * 0.08,
            hw * 0.36,
            top,
            hw / 2,
            top + o.hl * 0.25,
            o.nw / 2,
            nut,
          ];
    out.push(P(pts, 'mid', true, TH));
    if (o.head === 'slot')
      for (const sx of [-1, 1])
        out.push(RC(sx * o.nw * 0.2, top + o.hl * 0.48, o.nw * 0.18, o.hl * 0.72, 'bg', o.nw * 0.05, TH));
    const ex = o.head === 'slot' ? o.nw * 0.6 : hw / 2;
    for (let i = 0; i < o.tl; i++)
      out.push(...peg(-ex * 0.98, top + o.hl * (0.2 + (0.62 * i) / Math.max(1, o.tl - 1)), -1, s));
    for (let i = 0; i < o.tr; i++)
      out.push(...peg(ex * 0.98, top + o.hl * (0.2 + (0.62 * i) / Math.max(1, o.tr - 1)), 1, s));
  } else if (o.head === 'inline') {
    out.push(
      P(
        [
          -o.nw / 2,
          nut,
          -o.nw * 0.62,
          top + o.hl * 0.3,
          -o.nw * 0.3,
          top,
          o.nw * 0.45,
          top + o.hl * 0.04,
          o.nw * 0.85,
          top + o.hl * 0.55,
          o.nw / 2,
          nut,
        ],
        'mid',
        true,
        TH,
      ),
    );
    for (let i = 0; i < o.tl; i++)
      out.push(...peg(-o.nw * 0.56, top + o.hl * (0.15 + (0.7 * i) / Math.max(1, o.tl - 1)), -1, s));
  } else if (o.head === 'bent') {
    // cassetta dei piroli piegata all'indietro: vista di scorcio, corta e storta
    out.push(rbox(o.nw * 0.25, top + o.hl * 0.5, o.hl * 1.02, o.nw * 0.9, Math.PI / 2 - 0.28, 'mid', TH));
    for (let i = 0; i < o.tl; i++) {
      const t = 0.12 + (0.76 * i) / Math.max(1, o.tl - 1);
      const yy = nut - o.hl * t;
      const xc = o.nw * 0.25 * t * 2;
      out.push(...peg(xc - o.nw * 0.45, yy, -1, s), ...peg(xc + o.nw * 0.45, yy, 1, s));
    }
  }
  // manico e tastiera
  out.push(P([-o.nw / 2, nut, o.nw / 2, nut, nw2 / 2, o.y0, -nw2 / 2, o.y0], o.board ?? 'mid', true, TH));
  out.push(L(-o.nw / 2, nut, o.nw / 2, nut, 1.3));
  if (o.frets) {
    const scale = o.yb - nut;
    for (let n = 1; n < 24; n++) {
      const y = nut + scale * (1 - Math.pow(2, -n / 12));
      if (y > o.y0) break;
      const k = (y - nut) / (o.y0 - nut);
      const hw2 = (o.nw + (nw2 - o.nw) * k) / 2;
      out.push(L(-hw2, y, hw2, y, TH * 0.5));
    }
  }
  // corde
  const n = o.strings;
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1) - 0.5;
    out.push(L(k * o.nw * 0.8, nut, k * nw2 * 0.85, o.yb, TH * 0.3));
  }
  return out;
}
/** buca con rosetta */
const soundhole = (cx: number, cy: number, r: number, rings = 2): Prim[] => [
  C(cx, cy, r * 1.3, 'mid', TH * 0.6),
  ...Array.from({ length: rings - 1 }, (_, i) => C(cx, cy, r * (1.22 - i * 0.08), 'none', TH * 0.4)),
  C(cx, cy, r, 'strong', TH),
];
const humbucker = (cx: number, cy: number, w: number, h: number): Prim[] => [
  RC(cx, cy, w, h, 'strong', h * 0.2, 0),
  L(cx - w * 0.4, cy, cx + w * 0.4, cy, TH * 0.4),
];
const singleCoil = (cx: number, cy: number, w: number, h: number): Prim => RC(cx, cy, w, h, 'strong', h * 0.5, 0);
const ctrl = (pts: [number, number][], r: number): Prim[] => pts.map(([x, y]) => C(x, y, r, 'bg', TH));

/** corpo elettrico + dettagli + manico */
const electric =
  (body: number[], details: (w: number, d: number, s: number) => Prim[], nk: (w: number, d: number) => Neck): GlyphFn =>
  (w, d) => {
    const s = Math.min(w, d);
    return [P(smooth(body, w, d), 'soft'), ...details(w, d, s), ...neck(w, d, nk(w, d))];
  };

/** chitarra acustica: corpo a lobi, buca, ponte; manico */
const acoustic =
  (
    parts: { cy: number; rx: number; ry: number }[],
    details: (w: number, d: number, s: number) => Prim[],
    nk: (w: number, d: number) => Neck,
  ): GlyphFn =>
  (w, d) => {
    const s = Math.min(w, d);
    const body = lobes(parts.map((p) => ({ cy: p.cy * d, rx: p.rx * w, ry: p.ry * d })));
    return [P(body, 'soft'), P(body, 'none', true, 1.4), ...details(w, d, s), ...neck(w, d, nk(w, d))];
  };

/** famiglia del violino: sagoma, effe, tastiera, cordiera, riccio, puntale */
function bowed(o: {
  upper: number;
  cb: number;
  lower: number;
  slope: number;
  endpin: number;
  neckK: number;
  machines: boolean;
}): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const L0 = d * (1 - o.endpin);
    const y = (k: number) => -d / 2 + L0 * k;
    const bodyTop = y(o.neckK);
    const bh = L0 - L0 * o.neckK;
    const parts = [
      { cy: bodyTop + bh * 0.22, rx: w * o.upper * 0.5, ry: bh * 0.22 * (1 + o.slope) },
      { cy: bodyTop + bh * 0.47, rx: w * o.cb * 0.5, ry: bh * 0.12 },
      { cy: bodyTop + bh * 0.72, rx: w * o.lower * 0.5, ry: bh * 0.27 },
    ];
    const out: Prim[] = [];
    if (o.endpin > 0) out.push(L(0, bodyTop + bh * 0.98, 0, d / 2, 1.6), C(0, d / 2 - s * 0.01, s * 0.02, 'solid', 0));
    out.push(P(lobes(parts), 'soft'), P(lobes(parts), 'none', true, 1.3));
    // effe
    const fy = bodyTop + bh * 0.5;
    const fh = bh * 0.22;
    for (const sx of [-1, 1])
      out.push(
        PL(
          qbez(sx * w * o.cb * 0.42, fy - fh / 2, sx * w * o.cb * 0.25, fy, sx * w * o.cb * 0.42, fy + fh / 2, 6),
          1.2,
        ),
      );
    // ponticello, cordiera, mentoniera
    out.push(RC(0, fy + fh * 0.05, w * o.cb * 0.6, s * 0.025, 'strong', 0, 0));
    out.push(
      P(
        [
          -w * 0.05,
          bodyTop + bh * 0.66,
          w * 0.05,
          bodyTop + bh * 0.66,
          w * 0.035,
          bodyTop + bh * 0.95,
          -w * 0.035,
          bodyTop + bh * 0.95,
        ],
        'strong',
        true,
        0,
      ),
    );
    if (o.endpin === 0) out.push(E(-w * 0.18, bodyTop + bh * 0.9, w * 0.12, bh * 0.06, 'mid', TH));
    // tastiera
    const top = -d / 2;
    const pegH = L0 * 0.1;
    out.push(
      P(
        [-w * 0.04, top + pegH, w * 0.04, top + pegH, w * 0.06, bodyTop + bh * 0.42, -w * 0.06, bodyTop + bh * 0.42],
        'strong',
        true,
        TH,
      ),
    );
    for (const k of [-0.022, -0.008, 0.008, 0.022]) out.push(L(w * k, top + pegH, w * k * 2, fy, TH * 0.3));
    // cassetta dei piroli e riccio
    out.push(RC(0, top + pegH * 0.62, w * 0.07, pegH * 0.75, 'mid', w * 0.02, TH));
    out.push(C(0, top + s * 0.06, s * 0.06, 'mid', TH), C(0, top + s * 0.06, s * 0.025, 'strong', 0));
    for (let i = 0; i < 2; i++)
      for (const sx of [-1, 1]) {
        const yy = top + pegH * (0.45 + i * 0.3);
        if (o.machines)
          out.push(
            RC(sx * w * 0.06, yy, w * 0.04, pegH * 0.16, 'strong', 0, 0),
            C(sx * w * 0.11, yy, s * 0.025, 'bg', TH),
          );
        else out.push(L(sx * w * 0.035, yy, sx * w * 0.09, yy, 1.4), C(sx * w * 0.095, yy, s * 0.018, 'solid', 0));
      }
    return out;
  };
}

// ------------------------------------------------------------------ fiati
/** chiavi a bottone lungo una linea */
const keysAlong = (x: number, y0: number, y1: number, n: number, r: number, f: Fill = 'bg'): Prim[] =>
  Array.from({ length: n }, (_, i) => C(x, y0 + ((y1 - y0) * i) / Math.max(1, n - 1), r, f, f === 'bg' ? TH : 0));
/** campana vista dall'alto: svasatura e bocca */
const bell = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'mid'),
  C(cx, cy, r * 0.72, 'bg', TH),
  C(cx, cy, r * 0.3, 'none', TH * 0.4),
];

/** sax curvo: collo, corpo, culatta a U, campana; tipo alto / tenore / baritono */
function saxCurved(kind: 'alto' | 'tenor' | 'bari'): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    const body = [
      -w * 0.12,
      -d * 0.3,
      -w * 0.12,
      d * 0.1,
      -w * 0.1,
      d * 0.3,
      -w * 0.02,
      d * 0.42,
      w * 0.12,
      d * 0.42,
      w * 0.2,
      d * 0.34,
      w * 0.22,
      d * 0.2,
    ];
    const r0 = s * (kind === 'bari' ? 0.07 : 0.055);
    const r1 = s * (kind === 'bari' ? 0.15 : kind === 'tenor' ? 0.13 : 0.12);
    out.push(P(tube(body, r0, r1), 'soft'));
    // collo
    if (kind === 'alto') out.push(PL(qbez(-w * 0.12, -d * 0.3, -w * 0.12, -d * 0.44, w * 0.1, -d * 0.46, 8), 2.2));
    else if (kind === 'tenor')
      out.push(
        PL(
          [
            ...qbez(-w * 0.12, -d * 0.3, -w * 0.14, -d * 0.52, w * 0.02, -d * 0.47, 6),
            ...qbez(w * 0.02, -d * 0.47, w * 0.1, -d * 0.44, w * 0.16, -d * 0.36, 6).slice(2),
          ],
          2.4,
        ),
      );
    else {
      // baritono: anello del collo sopra il corpo
      out.push(
        PL([...arc(-w * 0.02, -d * 0.33, w * 0.11, d * 0.07, Math.PI, Math.PI * 2.85, 16), w * 0.22, -d * 0.46], 2.6),
      );
      out.push(RC(-w * 0.12, d * 0.36, s * 0.1, d * 0.12, 'mid', s * 0.03, TH));
    }
    out.push(
      C(
        kind === 'bari' ? w * 0.22 : kind === 'tenor' ? w * 0.16 : w * 0.1,
        kind === 'tenor' ? -d * 0.36 : -d * 0.46,
        s * 0.035,
        'strong',
        0,
      ),
    );
    // campana
    out.push(...bell(w * 0.22, d * 0.14, r1 * 1.5));
    // tasti madreperla e protezioni
    out.push(...keysAlong(-w * 0.12, -d * 0.24, d * 0.08, 6, s * 0.032));
    out.push(RC(-w * 0.2, -d * 0.02, s * 0.05, d * 0.14, 'strong', s * 0.02, 0));
    return out;
  };
}

// ------------------------------------------------------------------ simboli
export const GLYPHS: Record<string, GlyphFn> = {
  // ---------------------------------------------------------------- tastiere
  stagePiano88: synthBody(52, 5, 0.56, (w, _d, s, py, ph) => [
    RC(0, py + ph * 0.5, w * 0.12, ph * 0.5, 'strong', s * 0.03, 0),
    ...knobRow(-w * 0.4, -w * 0.3, py + ph * 0.5, 3, s * 0.035),
    ...Array.from({ length: 6 }, (_, i) =>
      RC(w * 0.12 + i * w * 0.035, py + ph * 0.5, w * 0.02, ph * 0.35, 'mid', 0, 0),
    ),
    RC(w * 0.42, py + ph * 0.5, w * 0.06, ph * 0.4, 'mid', s * 0.02, TH),
  ]),
  keyboard76: synthBody(45, 2, 0.5, (w, _d, s, py, ph) => [
    ...wheels(w * 0.44, py + ph * 0.48, ph * 0.8, s),
    RC(0, py + ph * 0.5, w * 0.22, ph * 0.7, 'strong', s * 0.02, TH),
    RC(0, py + ph * 0.5, w * 0.18, ph * 0.5, 'bg', 0, 0),
    ...knobRow(-w * 0.42, -w * 0.18, py + ph * 0.35, 6, s * 0.035),
    ...faderRow(-w * 0.42, -w * 0.18, py + ph * 0.75, 6, ph * 0.3, s * 0.03),
    ...knobRow(w * 0.16, w * 0.34, py + ph * 0.5, 4, s * 0.035, 'mid'),
  ]),
  keyboard61: synthBody(36, 0, 0.48, (w, _d, s, py, ph) => [
    ...wheels(w * 0.43, py + ph * 0.48, ph * 0.8, s),
    RC(-w * 0.06, py + ph * 0.5, w * 0.24, ph * 0.72, 'strong', s * 0.02, TH),
    RC(-w * 0.06, py + ph * 0.5, w * 0.2, ph * 0.5, 'bg', 0, 0),
    ...Array.from({ length: 8 }, (_, i) =>
      RC(
        -w * 0.42 + (i % 4) * w * 0.065,
        py + ph * (0.28 + Math.floor(i / 4) * 0.44),
        w * 0.05,
        ph * 0.34,
        'mid',
        s * 0.01,
        TH,
      ),
    ),
    ...knobRow(w * 0.12, w * 0.32, py + ph * 0.32, 4, s * 0.035),
    ...knobRow(w * 0.12, w * 0.32, py + ph * 0.72, 4, s * 0.035),
  ]),
  synth49: synthBody(
    29,
    0,
    0.5,
    (w, _d, s, py, ph) => {
      const out: Prim[] = [...wheels(w * 0.39, py + ph * 0.5, ph * 0.8, s)];
      for (let r = 0; r < 3; r++)
        out.push(...knobRow(-w * 0.4, w * 0.26, py + ph * (0.2 + r * 0.3), 10, s * 0.04, r === 1 ? 'mid' : 'bg'));
      return out;
    },
    true,
  ),
  synth37: synthBody(22, 0, 0.52, (w, _d, s, py, ph) => [
    RC(w * 0.38, py + ph * 0.5, w * 0.08, ph * 0.8, 'strong', s * 0.02, 0),
    RC(w * 0.38, py + ph * 0.5, w * 0.025, ph * 0.6, 'bg', 0, 0),
    ...faderRow(-w * 0.42, w * 0.06, py + ph * 0.5, 9, ph * 0.75, s * 0.04, 1),
    ...knobRow(w * 0.14, w * 0.28, py + ph * 0.25, 2, s * 0.05),
    ...knobRow(w * 0.14, w * 0.28, py + ph * 0.72, 2, s * 0.05),
  ]),
  synth25: synthBody(15, 0, 0.46, (w, _d, s, py, ph) => [
    ...Array.from({ length: 8 }, (_, i) =>
      RC(
        -w * 0.12 + (i % 4) * w * 0.1,
        py + ph * (0.27 + Math.floor(i / 4) * 0.46),
        w * 0.085,
        ph * 0.4,
        'mid',
        s * 0.02,
        TH,
      ),
    ),
    ...knobRow(-w * 0.4, -w * 0.22, py + ph * 0.3, 2, s * 0.05),
    ...knobRow(-w * 0.4, -w * 0.22, py + ph * 0.74, 2, s * 0.05),
    RC(w * 0.4, py + ph * 0.5, w * 0.08, ph * 0.8, 'strong', s * 0.02, 0),
  ]),
  synthBass: (w, d) => {
    // monosynth da basso: guance di legno, pannello inclinato profondo, 44 tasti
    const s = Math.min(w, d);
    const ch = w * 0.05;
    const kh = d * 0.38;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
    out.push(R(-w / 2 + ch, -d / 2 + kh + d * 0.04, w - 2 * ch, d * 0.56, 'mid', s * 0.02, TH));
    for (let g = 0; g < 5; g++) {
      const gx = -w * 0.38 + g * w * 0.16;
      out.push(L(gx + w * 0.08, -d / 2 + kh + d * 0.08, gx + w * 0.08, d * 0.44, TH * 0.4));
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 2; c++)
          out.push(
            C(gx + c * w * 0.06 + w * 0.01, -d * 0.02 + r * d * 0.15, s * 0.04, (g + r + c) % 3 ? 'bg' : 'strong', TH),
          );
    }
    for (const sx of [-1, 1]) out.push(R(sx > 0 ? w / 2 - ch : -w / 2, -d / 2, ch, d, 'strong', s * 0.03, TH));
    out.push(...wheels(w * 0.4, -d / 2 + d * 0.02 + kh / 2, kh * 0.8, s));
    out.push(...keys(-w / 2 + ch + w * 0.01, -d / 2 + d * 0.02, w * 0.76, kh, 26, 3));
    return out;
  },
  electricPiano: (w, d) => {
    // tipo Rhodes: coperchio arrotondato, listello col nome e due manopole, gambe cromate
    const s = Math.min(w, d);
    const kh = d * 0.3;
    const out: Prim[] = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.44, sy * d * 0.4, s * 0.04, 'solid', 0));
    out.push(R(-w / 2, -d / 2 + kh * 0.6, w, d - kh * 0.6, 'strong', s * 0.1));
    out.push(R(-w * 0.47, -d / 2 + kh + d * 0.08, w * 0.94, d * 0.52, 'soft', s * 0.18, TH));
    out.push(L(-w * 0.4, d * 0.2, w * 0.4, d * 0.2, TH * 0.5));
    out.push(R(-w * 0.47, -d / 2 + kh + d * 0.01, w * 0.94, d * 0.06, 'mid', 0, TH));
    out.push(
      C(w * 0.38, -d / 2 + kh + d * 0.04, s * 0.025, 'bg', 0),
      C(w * 0.42, -d / 2 + kh + d * 0.04, s * 0.025, 'bg', 0),
    );
    out.push(
      R(-w * 0.5, -d / 2, w * 0.035, kh + d * 0.06, 'strong', s * 0.02, TH),
      R(w * 0.465, -d / 2, w * 0.035, kh + d * 0.06, 'strong', s * 0.02, TH),
    );
    out.push(...keys(-w * 0.46, -d / 2 + d * 0.01, w * 0.92, kh, 43, 2));
    return out;
  },
  clavinet: (w, d) => {
    // cassa a cuneo, interruttori a bilanciere, cursore, 60 tasti
    const kh = d * 0.4;
    const out: Prim[] = [
      P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.48, d / 2, -w * 0.48, d / 2], 'soft'),
      P(
        [-w * 0.46, -d / 2 + kh + d * 0.04, w * 0.46, -d / 2 + kh + d * 0.04, w * 0.45, d * 0.44, -w * 0.45, d * 0.44],
        'mid',
        true,
        TH,
      ),
    ];
    for (let i = 0; i < 8; i++) {
      const x = w * 0.42 - i * w * 0.04 - (i > 3 ? w * 0.03 : 0);
      out.push(RC(x, d * 0.1, w * 0.025, d * 0.12, i % 2 ? 'bg' : 'strong', 0, TH * 0.6));
    }
    out.push(
      L(-w * 0.4, d * 0.1, -w * 0.2, d * 0.1, TH * 0.6),
      RC(-w * 0.32, d * 0.1, w * 0.03, d * 0.08, 'solid', 0, 0),
    );
    out.push(L(-w * 0.44, d * 0.3, w * 0.44, d * 0.3, TH * 0.4));
    out.push(...keys(-w * 0.47, -d / 2 + d * 0.02, w * 0.94, kh, 35, 3));
    return out;
  },
  organTonewheel: (w, d) => {
    // due manuali, tiranti armonici (due gruppi da 9), preset invertiti, guance e coperchio
    const s = Math.min(w, d);
    const ch = w * 0.06;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
    out.push(R(-w / 2 + ch, -d * 0.02, w - 2 * ch, d * 0.5, 'mid', s * 0.03, TH));
    for (const sx of [-1, 1]) out.push(R(sx > 0 ? w / 2 - ch : -w / 2, -d / 2, ch, d * 0.6, 'strong', s * 0.03, TH));
    const kx = -w / 2 + ch + w * 0.01;
    const kw = w - 2 * ch - w * 0.02;
    const pk = kw * 0.13;
    const kh = d * 0.2;
    for (const [y0] of [[-d * 0.48], [-d * 0.25]]) {
      out.push(...keys(kx, y0, kw - pk, kh, 35, 0));
      // tasti preset a colori invertiti (lato bassi)
      out.push(...keys(kx + kw - pk, y0, pk, kh, 7, 0, true));
    }
    // tiranti armonici
    for (const gx of [-w * 0.18, w * 0.18])
      for (let i = 0; i < 9; i++) {
        const f: Fill = i < 2 ? 'mid' : i === 2 || i === 4 || i === 7 || i === 8 ? 'solid' : 'bg';
        out.push(
          RC(
            gx - w * 0.13 + i * w * 0.0325,
            d * 0.05,
            w * 0.022,
            d * (0.06 + ((i * 5) % 7) * 0.012),
            f,
            s * 0.006,
            TH * 0.6,
          ),
        );
      }
    return out;
  },
  comboOrgan: (w, d) => {
    // organo combo: tastiera a colori invertiti, gruppo di tiranti, coperchio arrotondato, gambe a Z
    const s = Math.min(w, d);
    const kh = d * 0.42;
    const out: Prim[] = [];
    for (const sx of [-1, 1])
      out.push(
        L(sx * w * 0.44, -d * 0.48, sx * w * 0.44, d * 0.48, 1.6),
        C(sx * w * 0.44, d * 0.48, s * 0.03, 'solid', 0),
        C(sx * w * 0.44, -d * 0.48, s * 0.03, 'solid', 0),
      );
    out.push(R(-w * 0.48, -d * 0.4, w * 0.96, d * 0.8, 'mid', s * 0.2));
    out.push(R(-w * 0.45, -d * 0.4 + kh + d * 0.04, w * 0.9, d * 0.28, 'soft', s * 0.1, TH));
    for (let i = 0; i < 6; i++)
      out.push(
        RC(
          w * 0.36 - i * w * 0.03,
          -d * 0.4 + kh + d * 0.18,
          w * 0.018,
          d * 0.16,
          i % 2 ? 'bg' : 'strong',
          0,
          TH * 0.5,
        ),
      );
    out.push(...keys(-w * 0.44, -d * 0.38, w * 0.88, kh, 35, 3, true));
    return out;
  },
  harmonium: (w, d) => {
    // armonium a mano: cassa, tastiera, registri tondi, mantice piegato sul retro
    const s = Math.min(w, d);
    const kh = d * 0.32;
    const out: Prim[] = [R(-w / 2, -d / 2 + d * 0.05, w, d * 0.66, 'soft', s * 0.04)];
    // mantice
    const bp: number[] = [];
    for (let i = 0; i <= 10; i++) bp.push(-w * 0.46 + (w * 0.92 * i) / 10, d * 0.26 + (i % 2 ? d * 0.12 : 0.04 * d));
    out.push(R(-w * 0.47, d * 0.22, w * 0.94, d * 0.28, 'mid', s * 0.03, TH), PL(bp, TH));
    out.push(RC(-w * 0.44, d * 0.36, w * 0.04, d * 0.22, 'strong', 0, 0));
    // registri sul fronte
    for (let i = 0; i < 7; i++) out.push(C(-w * 0.4 + i * w * 0.1, -d * 0.48 + d * 0.02, s * 0.04, 'strong', 0));
    out.push(...keys(-w * 0.44, -d / 2 + d * 0.09, w * 0.88, kh, 22, 0));
    out.push(L(-w * 0.48, d * 0.1, w * 0.48, d * 0.1, TH * 0.5));
    return out;
  },
  accordionTop: (w, d) => {
    // fisarmonica: canto (tasti) a destra del musicista, bassi a bottoni, mantice a soffietto
    const s = Math.min(w, d);
    const out: Prim[] = [];
    out.push(R(-w / 2, -d / 2, w * 0.3, d, 'mid', s * 0.04));
    out.push(...keysV(-w / 2 + w * 0.06, -d * 0.44, w * 0.18, d * 0.88));
    out.push(R(w / 2 - w * 0.24, -d / 2, w * 0.24, d, 'mid', s * 0.04));
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 3; c++)
        out.push(
          C(
            w / 2 - w * 0.19 + c * w * 0.07,
            -d * 0.38 + r * d * 0.15,
            s * 0.025,
            c === 1 && r === 2 ? 'solid' : 'bg',
            TH * 0.5,
          ),
        );
    // mantice
    out.push(R(-w * 0.2, -d * 0.46, w * 0.46, d * 0.92, 'soft', 0, TH));
    for (let i = 1; i < 8; i++)
      out.push(
        L(-w * 0.2 + (w * 0.46 * i) / 8, -d * 0.46, -w * 0.2 + (w * 0.46 * i) / 8, d * 0.46, TH * (i % 2 ? 0.4 : 0.8)),
      );
    for (const sy of [-1, 1])
      for (const sx of [-0.2, 0.26]) out.push(RC(w * sx, sy * d * 0.44, s * 0.06, s * 0.06, 'strong', 0, 0));
    // cinghia
    out.push(RC(w * 0.38, 0, w * 0.03, d * 0.6, 'strong', 0, 0));
    return out;
  },
  uprightPiano: (w, d) => {
    const s = Math.min(w, d);
    const kh = d * 0.26;
    return [
      // cassa e coperchio
      R(-w / 2, -d / 2 + kh * 0.95, w, d - kh * 0.95, 'soft', s * 0.03),
      R(-w * 0.48, d * 0.02, w * 0.96, d * 0.44, 'mid', s * 0.02, TH),
      L(-w * 0.48, d * 0.1, w * 0.48, d * 0.1, TH * 0.5),
      ...[-0.36, 0, 0.36].map((k) => RC(w * k, d * 0.06, w * 0.04, d * 0.03, 'strong', 0, 0)),
      // leggio
      RC(0, -d / 2 + kh + d * 0.07, w * 0.5, d * 0.05, 'strong', 0, 0),
      // guance
      R(-w / 2, -d / 2, w * 0.045, kh + d * 0.04, 'strong', s * 0.02, TH),
      R(w / 2 - w * 0.045, -d / 2, w * 0.045, kh + d * 0.04, 'strong', s * 0.02, TH),
      ...keys(-w / 2 + w * 0.05, -d / 2 + d * 0.01, w * 0.9, kh, 52, 5),
    ];
  },
  pianoGrand: (w, d) => {
    // pianoforte a coda: tastiera dal lato del pianista (-y), fianco dritto (bassi) a +x,
    // fianco curvo a -x, coda verso +y; telaio in ghisa con fori, coperchio con cerniere
    const s = Math.min(w, d);
    const kh = Math.min(w * 0.11, d * 0.1);
    const y0 = -d / 2 + kh;
    const outline = [
      w * 0.5,
      y0,
      w * 0.5,
      d * 0.44,
      ...qbez(w * 0.5, d * 0.44, w * 0.46, d * 0.52, w * 0.2, d * 0.49, 6).slice(2),
      ...qbez(w * 0.2, d * 0.49, w * 0.02, d * 0.46, -w * 0.06, d * 0.3, 8).slice(2),
      ...qbez(-w * 0.06, d * 0.3, -w * 0.14, d * 0.12, -w * 0.4, -d * 0.04, 8).slice(2),
      ...qbez(-w * 0.4, -d * 0.04, -w * 0.5, -d * 0.12, -w * 0.5, -d * 0.26, 6).slice(2),
      -w * 0.5,
      y0,
    ];
    const inner = [
      w * 0.44,
      y0 + d * 0.05,
      w * 0.44,
      d * 0.42,
      ...qbez(w * 0.44, d * 0.42, w * 0.4, d * 0.46, w * 0.22, d * 0.44, 5).slice(2),
      ...qbez(w * 0.22, d * 0.44, w * 0.06, d * 0.4, 0, d * 0.28, 6).slice(2),
      ...qbez(0, d * 0.28, -w * 0.1, d * 0.1, -w * 0.36, -d * 0.06, 6).slice(2),
      ...qbez(-w * 0.36, -d * 0.06, -w * 0.44, -d * 0.12, -w * 0.44, -d * 0.24, 5).slice(2),
      -w * 0.44,
      y0 + d * 0.05,
    ];
    const out: Prim[] = [P(outline, 'soft'), P(inner, 'mid', true, TH)];
    // corde
    for (let i = 0; i < 7; i++) {
      const x = w * 0.4 - i * w * 0.12;
      out.push(L(x, y0 + d * 0.06, x + w * 0.04 * (i / 6), d * (0.4 - i * 0.075), TH * 0.35));
    }
    // fori del telaio
    for (const [x, y, r] of [
      [w * 0.26, -d * 0.12, 0.07],
      [w * 0.04, -d * 0.18, 0.06],
      [-w * 0.18, -d * 0.24, 0.055],
      [w * 0.18, d * 0.12, 0.065],
    ] as [number, number, number][])
      out.push(C(x, y, s * r, 'bg', TH));
    // cerniere sul fianco dritto, asta del coperchio
    for (const k of [-0.1, 0.12, 0.34]) out.push(RC(w * 0.5, d * k, s * 0.04, s * 0.08, 'solid', 0, 0));
    out.push(L(-w * 0.3, -d * 0.06, -w * 0.02, -d * 0.02, 1.4));
    // leggio, guance, tastiera
    out.push(RC(0, y0 + d * 0.03, w * 0.5, d * 0.025, 'strong', 0, 0));
    out.push(
      R(-w * 0.5, -d / 2, w * 0.06, kh + d * 0.01, 'strong', s * 0.02, TH),
      R(w * 0.44, -d / 2, w * 0.06, kh + d * 0.01, 'strong', s * 0.02, TH),
    );
    out.push(...keys(-w * 0.44, -d / 2 + d * 0.004, w * 0.88, kh, 52, 5));
    return out;
  },
  pianoBench: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * w * 0.44, sy * d * 0.4, s * 0.1, s * 0.1, 'strong', s * 0.02, 0));
    out.push(
      R(-w * 0.46, -d * 0.42, w * 0.92, d * 0.84, 'mid', s * 0.1),
      R(-w * 0.4, -d * 0.32, w * 0.8, d * 0.64, 'soft', s * 0.08, TH),
    );
    for (let i = 0; i < 4; i++)
      for (const sy of [-1, 1]) out.push(C(-w * 0.27 + i * w * 0.18, sy * d * 0.12, s * 0.025, 'solid', 0));
    for (const sx of [-1, 1])
      out.push(C(sx * w * 0.5, 0, s * 0.07, 'strong', TH), C(sx * w * 0.5, 0, s * 0.03, 'bg', 0));
    return out;
  },
  kbdStandX: (w, d) => {
    // supporto a X: piedi lungo y, croce al centro, bracci con tappi
    const s = Math.min(w, d);
    const out: Prim[] = [];
    for (const sx of [-1, 1]) {
      out.push(RC(sx * w * 0.44, 0, s * 0.06, d * 0.94, 'mid', s * 0.03, TH));
      out.push(RC(sx * w * 0.28, -d * 0.04, s * 0.05, d * 0.78, 'soft', s * 0.025, TH));
      for (const sy of [-1, 1])
        out.push(RC(sx * w * 0.28, sy * d * 0.38 - d * 0.04, s * 0.08, s * 0.06, 'strong', s * 0.02, 0));
    }
    out.push(L(-w * 0.44, -d * 0.03, w * 0.44, -d * 0.03, 2), L(-w * 0.44, d * 0.03, w * 0.44, d * 0.03, 2));
    out.push(C(0, 0, s * 0.07, 'strong'), C(0, 0, s * 0.03, 'bg', 0));
    return out;
  },
  kbdStandDouble: (w, d) => {
    // supporto a due ripiani: montanti ad A, ripiano basso davanti al musicista e alto dietro
    const s = Math.min(w, d);
    const out: Prim[] = [];
    for (const sx of [-1, 1]) {
      out.push(RC(sx * w * 0.46, 0, s * 0.07, d * 0.96, 'mid', s * 0.03, TH));
      out.push(RC(sx * w * 0.46, -d * 0.1, s * 0.1, s * 0.1, 'strong', s * 0.02, 0));
      // bracci del ripiano basso (corti, verso -y) e alto (lunghi, verso +y)
      out.push(RC(sx * w * 0.32, -d * 0.24, s * 0.05, d * 0.4, 'soft', s * 0.02, TH));
      out.push(RC(sx * w * 0.36, d * 0.2, s * 0.05, d * 0.46, 'soft', s * 0.02, TH));
      out.push(
        RC(sx * w * 0.32, -d * 0.43, s * 0.08, s * 0.05, 'strong', 0, 0),
        RC(sx * w * 0.36, d * 0.42, s * 0.08, s * 0.05, 'strong', 0, 0),
      );
    }
    out.push(L(-w * 0.46, -d * 0.1, w * 0.46, -d * 0.1, 2.2));
    out.push(L(-w * 0.36, d * 0.0, w * 0.36, d * 0.0, 1.2));
    return out;
  },
  kbdSetup2: (w, d) => {
    // postazione: piano 88 davanti, synth 61 sul ripiano alto dietro, montanti ai lati
    const s = Math.min(w, d);
    const out: Prim[] = [];
    for (const sx of [-1, 1]) out.push(RC(sx * w * 0.42, 0, s * 0.06, d * 0.98, 'strong', s * 0.03, TH));
    out.push(R(-w * 0.4, d * 0.02, w * 0.8, d * 0.4, 'soft', s * 0.05));
    out.push(...keys(-w * 0.37, d * 0.03, w * 0.74, d * 0.2, 36, 0));
    out.push(...knobRow(-w * 0.3, w * 0.0, d * 0.32, 5, s * 0.025));
    out.push(RC(w * 0.18, d * 0.32, w * 0.14, d * 0.1, 'strong', s * 0.01, 0));
    out.push(R(-w * 0.49, -d * 0.48, w * 0.98, d * 0.46, 'soft', s * 0.05));
    out.push(...keys(-w * 0.46, -d * 0.47, w * 0.92, d * 0.24, 52, 5));
    out.push(RC(0, -d * 0.12, w * 0.2, d * 0.08, 'strong', s * 0.01, 0));
    return out;
  },

  // ---------------------------------------------------------------- chitarre e bassi
  gtrElectricGeneric: electric(
    [
      0.16, 0.06, 0.3, -0.02, 0.44, -0.07, 0.62, -0.02, 0.72, 0.08, 0.68, 0.17, 0.86, 0.28, 0.96, 0.38, 0.84, 0.46, 0.5,
      0.5, 0, 0.505, -0.5, 0.5, -0.84, 0.46, -0.96, 0.38, -0.88, 0.27, -0.7, 0.17, -0.76, 0.07, -0.6, 0.0, -0.44, -0.02,
      -0.28, 0.02, -0.16, 0.07,
    ],
    (w, d, s) => [
      ...humbucker(0, d * 0.16, w * 0.3, d * 0.05),
      ...humbucker(0, d * 0.28, w * 0.3, d * 0.05),
      RC(0, d * 0.35, w * 0.34, d * 0.018, 'strong', 0, 0),
      RC(0, d * 0.4, w * 0.3, d * 0.02, 'mid', 0, TH),
      ...ctrl(
        [
          [w * 0.28, d * 0.33],
          [w * 0.36, d * 0.4],
          [w * 0.22, d * 0.42],
        ],
        s * 0.04,
      ),
      L(-w * 0.3, d * 0.1, -w * 0.38, d * 0.06, 1.4),
    ],
    (w, d) => ({
      y0: d * 0.05,
      nw: w * 0.13,
      head: 'sides',
      hl: d * 0.15,
      tl: 3,
      tr: 3,
      strings: 6,
      yb: d * 0.35,
      frets: true,
    }),
  ),
  gtrBaritone: electric(
    [
      0.15, 0.1, 0.3, 0.03, 0.5, -0.02, 0.68, 0.01, 0.74, 0.1, 0.64, 0.2, 0.82, 0.32, 0.98, 0.42, 0.82, 0.5, 0.4, 0.5,
      0, 0.49, -0.4, 0.47, -0.8, 0.46, -0.96, 0.37, -0.9, 0.26, -0.72, 0.17, -0.8, 0.08, -0.62, 0.04, -0.4, 0.06, -0.15,
      0.12,
    ],
    (w, d, s) => [
      singleCoil(0, d * 0.2, w * 0.3, d * 0.035),
      singleCoil(0, d * 0.3, w * 0.3, d * 0.035),
      RC(0, d * 0.4, w * 0.3, d * 0.03, 'strong', s * 0.01, 0),
      ...ctrl(
        [
          [w * 0.22, d * 0.4],
          [w * 0.3, d * 0.36],
        ],
        s * 0.04,
      ),
      RC(-w * 0.4, d * 0.16, w * 0.12, d * 0.03, 'mid', 0, TH),
    ],
    (w, d) => ({
      y0: d * 0.1,
      nw: w * 0.14,
      head: 'inline',
      hl: d * 0.13,
      tl: 6,
      tr: 0,
      strings: 6,
      yb: d * 0.4,
      frets: true,
    }),
  ),
  gtrAcousticDread: acoustic(
    [
      { cy: 0.13, rx: 0.42, ry: 0.13 },
      { cy: 0.32, rx: 0.5, ry: 0.18 },
    ],
    (w, d, s) => [
      ...soundhole(0, d * 0.15, w * 0.13, 3),
      P([w * 0.1, d * 0.2, w * 0.3, d * 0.18, w * 0.34, d * 0.28, w * 0.16, d * 0.3], 'mid', true, TH * 0.5),
      RC(0, d * 0.36, w * 0.42, d * 0.04, 'strong', s * 0.02, 0),
      ...[-0.12, -0.07, -0.02, 0.02, 0.07, 0.12].map((k) => C(w * k, d * 0.365, s * 0.012, 'bg', 0)),
    ],
    (w, d) => ({
      y0: d * 0.02,
      nw: w * 0.12,
      head: 'sides',
      hl: d * 0.15,
      tl: 3,
      tr: 3,
      strings: 6,
      yb: d * 0.36,
      frets: true,
    }),
  ),
  gtrClassical: acoustic(
    [
      { cy: 0.12, rx: 0.36, ry: 0.12 },
      { cy: 0.32, rx: 0.48, ry: 0.17 },
    ],
    (w, d, s) => [
      ...soundhole(0, d * 0.14, w * 0.12, 4),
      C(0, d * 0.14, w * 0.2, 'none', TH * 0.4),
      RC(0, d * 0.36, w * 0.44, d * 0.035, 'mid', s * 0.01, TH),
      RC(0, d * 0.37, w * 0.26, d * 0.015, 'bg', 0, 0),
    ],
    (w, d) => ({
      y0: -d * 0.01,
      nw: w * 0.15,
      head: 'slot',
      hl: d * 0.15,
      tl: 3,
      tr: 3,
      strings: 6,
      yb: d * 0.36,
      frets: true,
    }),
  ),
  gtr12String: acoustic(
    [
      { cy: 0.12, rx: 0.38, ry: 0.12 },
      { cy: 0.33, rx: 0.5, ry: 0.19 },
    ],
    (w, d, s) => [
      ...soundhole(0, d * 0.15, w * 0.12, 2),
      P([w * 0.1, d * 0.19, w * 0.3, d * 0.16, w * 0.36, d * 0.3, w * 0.16, d * 0.28], 'mid', true, TH * 0.5),
      RC(0, d * 0.37, w * 0.46, d * 0.05, 'strong', s * 0.02, 0),
      ...[-0.14, -0.085, -0.03, 0.03, 0.085, 0.14].flatMap((k) => [
        C(w * k, d * 0.36, s * 0.01, 'bg', 0),
        C(w * k, d * 0.38, s * 0.01, 'bg', 0),
      ]),
    ],
    (w, d) => ({
      y0: d * 0.0,
      nw: w * 0.13,
      head: 'sides',
      hl: d * 0.18,
      tl: 6,
      tr: 6,
      strings: 12,
      yb: d * 0.37,
      frets: true,
    }),
  ),
  bass4: electric(
    [
      0.15, 0.16, 0.26, 0.06, 0.4, -0.02, 0.56, 0.0, 0.64, 0.1, 0.6, 0.2, 0.82, 0.3, 0.96, 0.4, 0.82, 0.48, 0.4, 0.5, 0,
      0.5, -0.4, 0.5, -0.82, 0.48, -0.96, 0.38, -0.86, 0.27, -0.72, 0.2, -0.78, 0.12, -0.62, 0.08, -0.42, 0.1, -0.15,
      0.17,
    ],
    (w, d, s) => [
      RC(-w * 0.07, d * 0.23, w * 0.16, d * 0.035, 'strong', s * 0.01, 0),
      RC(w * 0.07, d * 0.26, w * 0.16, d * 0.035, 'strong', s * 0.01, 0),
      RC(0, d * 0.42, w * 0.34, d * 0.03, 'mid', s * 0.01, TH),
      ...ctrl(
        [
          [w * 0.24, d * 0.36],
          [w * 0.3, d * 0.4],
        ],
        s * 0.04,
      ),
    ],
    (w, d) => ({
      y0: d * 0.1,
      nw: w * 0.12,
      head: 'inline',
      hl: d * 0.13,
      tl: 4,
      tr: 0,
      strings: 4,
      yb: d * 0.42,
      frets: true,
    }),
  ),
  bass5: electric(
    [
      0.16, 0.14, 0.3, 0.06, 0.46, 0.0, 0.6, 0.06, 0.66, 0.16, 0.62, 0.24, 0.8, 0.33, 0.92, 0.42, 0.76, 0.5, 0.36, 0.52,
      0, 0.52, -0.36, 0.52, -0.76, 0.5, -0.92, 0.42, -0.84, 0.32, -0.66, 0.24, -0.7, 0.16, -0.6, 0.1, -0.44, 0.1, -0.16,
      0.15,
    ],
    (w, d, s) => [
      RC(0, d * 0.25, w * 0.36, d * 0.05, 'strong', s * 0.02, 0),
      RC(0, d * 0.34, w * 0.36, d * 0.05, 'strong', s * 0.02, 0),
      RC(0, d * 0.43, w * 0.36, d * 0.04, 'mid', s * 0.01, TH),
      ...ctrl(
        [
          [w * 0.2, d * 0.44],
          [w * 0.27, d * 0.4],
          [w * 0.34, d * 0.36],
        ],
        s * 0.035,
      ),
    ],
    (w, d) => ({
      y0: d * 0.1,
      nw: w * 0.15,
      head: 'sides',
      hl: d * 0.14,
      tl: 3,
      tr: 2,
      strings: 5,
      yb: d * 0.43,
      frets: true,
    }),
  ),
  bassFretless: electric(
    [
      0.15, 0.16, 0.24, 0.07, 0.36, -0.03, 0.52, -0.02, 0.6, 0.08, 0.54, 0.2, 0.78, 0.3, 0.96, 0.4, 0.84, 0.48, 0.44,
      0.5, 0, 0.5, -0.4, 0.49, -0.86, 0.46, -0.98, 0.36, -0.9, 0.26, -0.7, 0.18, -0.76, 0.09, -0.6, 0.05, -0.4, 0.09,
      -0.15, 0.17,
    ],
    (w, d, s) => [
      singleCoil(0, d * 0.25, w * 0.3, d * 0.03),
      singleCoil(0, d * 0.34, w * 0.3, d * 0.03),
      RC(0, d * 0.42, w * 0.32, d * 0.03, 'mid', s * 0.01, TH),
      ...ctrl(
        [
          [w * 0.22, d * 0.38],
          [w * 0.28, d * 0.42],
          [w * 0.34, d * 0.46],
        ],
        s * 0.035,
      ),
      // linee di posizione laterali sulla tastiera liscia
      ...[0.18, 0.31, 0.4, 0.47].map((k) => L(w * 0.065, -d * 0.36 + d * k, w * 0.075, -d * 0.36 + d * k, 1.2)),
    ],
    (w, d) => ({
      y0: d * 0.1,
      nw: w * 0.12,
      head: 'inline',
      hl: d * 0.13,
      tl: 4,
      tr: 0,
      strings: 4,
      yb: d * 0.42,
      frets: false,
      board: 'strong',
    }),
  ),
  bassAcoustic: acoustic(
    [
      { cy: 0.16, rx: 0.4, ry: 0.11 },
      { cy: 0.34, rx: 0.5, ry: 0.16 },
    ],
    (w, d, s) => [
      ...soundhole(0, d * 0.18, w * 0.11, 2),
      E(w * 0.32, d * 0.12, w * 0.08, d * 0.025, 'strong', 0),
      RC(0, d * 0.38, w * 0.36, d * 0.035, 'strong', s * 0.01, 0),
      ...[-0.09, -0.03, 0.03, 0.09].map((k) => C(w * k, d * 0.38, s * 0.012, 'bg', 0)),
    ],
    (w, d) => ({
      y0: d * 0.06,
      nw: w * 0.11,
      head: 'sides',
      hl: d * 0.13,
      tl: 2,
      tr: 2,
      strings: 4,
      yb: d * 0.38,
      frets: true,
    }),
  ),
  lapSteel: (w, d) => {
    // corde lungo x, appoggiata in grembo: corpo stretto, tastiera con segni, barra d'acciaio
    const s = Math.min(w, d);
    const out: Prim[] = [
      P(
        smooth(
          [-1, -0.2, -0.3, -0.28, 0.2, -0.3, 0.62, -0.42, 0.98, -0.3, 1, 0.1, 0.9, 0.36, 0.5, 0.4, -0.3, 0.28, -1, 0.2],
          w,
          d,
        ),
        'soft',
      ),
    ];
    out.push(R(-w * 0.44, -d * 0.18, w * 0.6, d * 0.36, 'mid', 0, TH));
    for (let i = 1; i < 12; i++) {
      const x = -w * 0.44 + w * 0.6 * (1 - Math.pow(2, -i / 12)) * 1.6;
      if (x > w * 0.16) break;
      out.push(L(x, -d * 0.18, x, d * 0.18, i % 12 === 0 || i === 3 || i === 5 || i === 7 || i === 9 ? 1 : TH * 0.4));
    }
    out.push(
      RC(w * 0.3, 0, w * 0.06, d * 0.44, 'strong', s * 0.02, 0),
      RC(w * 0.42, 0, w * 0.04, d * 0.4, 'mid', 0, TH),
    );
    for (let i = 0; i < 6; i++)
      out.push(L(-w * 0.48, -d * 0.15 + i * d * 0.06, w * 0.42, -d * 0.15 + i * d * 0.06, TH * 0.3));
    // paletta e meccaniche
    for (let i = 0; i < 6; i++) out.push(C(-w * 0.47, -d * 0.24 + i * d * 0.1, s * 0.03, 'solid', 0));
    // barra (steel)
    out.push(RC(-w * 0.06, 0, w * 0.05, d * 0.52, 'solid', w * 0.02, 0));
    return out;
  },
  pedalSteel: (w, d) => {
    // mobile con due manici (corde lungo x), meccanica a destra, piroli a sinistra, pedaliera davanti al musicista
    const s = Math.min(w, d);
    const out: Prim[] = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.44, sy * d * 0.3, s * 0.05, 'solid', 0));
    out.push(R(-w / 2, -d * 0.36, w, d * 0.72, 'soft', s * 0.04));
    for (const ny of [-d * 0.17, d * 0.13]) {
      out.push(R(-w * 0.4, ny - d * 0.12, w * 0.68, d * 0.24, 'mid', 0, TH));
      for (let i = 1; i < 12; i++) {
        const x = -w * 0.4 + w * 0.68 * (i / 12);
        out.push(L(x, ny - d * 0.12, x, ny + d * 0.12, i % 3 ? TH * 0.3 : TH));
      }
      for (let i = 0; i < 5; i++)
        out.push(L(-w * 0.46, ny - d * 0.1 + i * d * 0.05, w * 0.42, ny - d * 0.1 + i * d * 0.05, TH * 0.3));
      out.push(RC(w * 0.34, ny, w * 0.04, d * 0.24, 'strong', 0, 0));
      for (let i = 0; i < 5; i++) out.push(C(-w * 0.46, ny - d * 0.1 + i * d * 0.05, s * 0.018, 'solid', 0));
    }
    out.push(RC(w * 0.45, 0, w * 0.08, d * 0.66, 'strong', s * 0.02, TH));
    // pedaliera e leve al ginocchio (verso -y, lato musicista)
    out.push(L(-w * 0.3, -d * 0.44, w * 0.3, -d * 0.44, 1.6));
    for (let i = 0; i < 3; i++)
      out.push(RC(-w * 0.1 + i * w * 0.08, -d * 0.44, w * 0.04, d * 0.1, 'mid', s * 0.01, TH));
    out.push(L(-w * 0.2, -d * 0.36, -w * 0.22, -d * 0.44, 1.2), L(w * 0.24, -d * 0.36, w * 0.26, -d * 0.44, 1.2));
    return out;
  },
  banjo5: (w, d) => {
    // cerchio con molti ganci, pelle chiara, cordiera; quinta corda con pirolo a metà manico
    const s = Math.min(w, d);
    const r = Math.min(w * 0.5, d * 0.25);
    const cy = d * 0.24;
    const out: Prim[] = [C(0, cy, r, 'mid')];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      out.push(C(Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, s * 0.018, 'solid', 0));
    }
    out.push(C(0, cy, r * 0.82, 'bg', TH));
    out.push(
      P(
        [-w * 0.04, cy + r * 0.1, w * 0.04, cy + r * 0.1, w * 0.08, cy + r * 0.86, -w * 0.08, cy + r * 0.86],
        'strong',
        true,
        0,
      ),
    );
    out.push(RC(0, cy + r * 0.05, w * 0.3, s * 0.03, 'strong', 0, 0));
    const nk = neck(w, d, {
      y0: cy - r * 0.7,
      nw: w * 0.12,
      head: 'sides',
      hl: d * 0.13,
      tl: 2,
      tr: 2,
      strings: 4,
      yb: cy + r * 0.05,
      frets: true,
    });
    out.push(...nk);
    // quinta corda
    const y5 = -d * 0.06;
    out.push(...peg(w * 0.075, y5, 1, s), L(w * 0.06, y5, w * 0.06, cy, TH * 0.3));
    return out;
  },
  mandolinA: (w, d) => {
    // mandolino: cassa a goccia, effe, cordiera, 4+4 meccaniche, 8 corde
    const body = smooth(
      [
        0, -0.1, 0.5, -0.04, 0.92, 0.14, 1, 0.3, 0.84, 0.45, 0.4, 0.5, 0, 0.5, -0.4, 0.5, -0.84, 0.45, -1, 0.3, -0.92,
        0.14, -0.5, -0.04,
      ],
      w,
      d,
    );
    const out: Prim[] = [P(body, 'soft'), P(body, 'none', true, 1.3)];
    for (const sx of [-1, 1])
      out.push(PL(qbez(sx * w * 0.22, d * 0.08, sx * w * 0.34, d * 0.18, sx * w * 0.22, d * 0.28, 6), 1.3));
    out.push(RC(0, d * 0.32, w * 0.36, d * 0.02, 'strong', 0, 0));
    out.push(P([-w * 0.12, d * 0.4, w * 0.12, d * 0.4, w * 0.1, d * 0.5, -w * 0.1, d * 0.5], 'strong', true, 0));
    out.push(
      ...neck(w, d, {
        y0: -d * 0.06,
        nw: w * 0.2,
        head: 'sides',
        hl: d * 0.15,
        tl: 4,
        tr: 4,
        strings: 8,
        yb: d * 0.42,
        frets: true,
      }),
    );
    return out;
  },
  ukulele: acoustic(
    [
      { cy: 0.17, rx: 0.38, ry: 0.12 },
      { cy: 0.34, rx: 0.5, ry: 0.15 },
    ],
    (w, d, s) => [
      ...soundhole(0, d * 0.2, w * 0.13, 2),
      RC(0, d * 0.38, w * 0.4, d * 0.035, 'strong', s * 0.01, 0),
      RC(0, d * 0.38, w * 0.2, d * 0.012, 'bg', 0, 0),
    ],
    (w, d) => ({
      y0: d * 0.07,
      nw: w * 0.15,
      head: 'sides',
      hl: d * 0.15,
      tl: 2,
      tr: 2,
      strings: 4,
      yb: d * 0.38,
      frets: true,
    }),
  ),
  bouzouki: (w, d) => {
    // bouzouki: cassa tonda a guscio, manico lungo, rosetta decorata, 4+4
    const s = Math.min(w, d);
    const body = smooth(
      [
        0, 0.06, 0.5, 0.1, 0.88, 0.2, 1, 0.32, 0.92, 0.43, 0.5, 0.5, 0, 0.505, -0.5, 0.5, -0.92, 0.43, -1, 0.32, -0.88,
        0.2, -0.5, 0.1,
      ],
      w,
      d,
    );
    const out: Prim[] = [P(body, 'soft'), P(body, 'none', true, 1.3)];
    out.push(...soundhole(0, d * 0.22, w * 0.1, 3));
    for (let i = 0; i < 8; i++)
      out.push(C(Math.cos((i / 8) * TAU) * w * 0.2, d * 0.22 + Math.sin((i / 8) * TAU) * w * 0.2, s * 0.02, 'mid', 0));
    out.push(RC(0, d * 0.38, w * 0.34, d * 0.02, 'strong', 0, 0), RC(0, d * 0.47, w * 0.14, d * 0.04, 'strong', 0, 0));
    out.push(
      ...neck(w, d, {
        y0: d * 0.1,
        nw: w * 0.14,
        head: 'sides',
        hl: d * 0.13,
        tl: 4,
        tr: 4,
        strings: 8,
        yb: d * 0.38,
        frets: true,
      }),
    );
    return out;
  },
  oud: (w, d) => {
    // oud: cassa a pera, tre rose, manico corto senza tasti, cassetta piegata all'indietro
    const s = Math.min(w, d);
    const body = smooth(
      [
        0, -0.12, 0.3, -0.1, 0.66, 0.0, 0.92, 0.16, 1, 0.3, 0.86, 0.44, 0.44, 0.5, 0, 0.505, -0.44, 0.5, -0.86, 0.44,
        -1, 0.3, -0.92, 0.16, -0.66, 0.0, -0.3, -0.1,
      ],
      w,
      d,
    );
    const out: Prim[] = [P(body, 'soft'), P(body, 'none', true, 1.3)];
    for (let i = 0; i < 9; i++)
      out.push(L(-w * 0.4 + i * w * 0.1, d * 0.44, -w * 0.16 + i * w * 0.04, -d * 0.1, TH * 0.25));
    out.push(
      ...soundhole(0, d * 0.1, w * 0.12, 3),
      ...soundhole(-w * 0.22, d * 0.24, w * 0.06, 1),
      ...soundhole(w * 0.22, d * 0.24, w * 0.06, 1),
    );
    out.push(RC(0, d * 0.38, w * 0.4, d * 0.03, 'strong', s * 0.01, 0));
    out.push(
      ...neck(w, d, {
        y0: -d * 0.12,
        nw: w * 0.12,
        head: 'bent',
        hl: d * 0.16,
        tl: 5,
        tr: 0,
        strings: 11,
        yb: d * 0.38,
        frets: false,
        board: 'strong',
      }),
    );
    return out;
  },
  sitarGourd: (w, d) => {
    // sitar: zucca grande in basso, manico largo con tasti ad arco, zucca piccola in alto, piroli simpatici di lato
    const s = Math.min(w, d);
    const r = Math.min(w * 0.48, d * 0.2);
    const cy = d * 0.5 - r * 1.02;
    const out: Prim[] = [C(0, cy, r, 'soft'), C(0, cy, r * 0.8, 'none', TH * 0.5)];
    out.push(RC(0, cy + r * 0.15, w * 0.24, s * 0.04, 'strong', 0, 0));
    // manico
    const nw = w * 0.2;
    out.push(R(-nw / 2, -d * 0.46, nw, cy - r * 0.5 + d * 0.46, 'mid', 0, TH));
    for (let i = 0; i < 16; i++) {
      const y = -d * 0.36 + (i * (cy - r * 0.6 + d * 0.36)) / 16;
      out.push(PL(qbez(-nw * 0.42, y, 0, y - d * 0.012, nw * 0.42, y, 4), 1));
    }
    for (const k of [-0.2, 0, 0.2]) out.push(L(nw * k, -d * 0.44, nw * k * 1.4, cy + r * 0.15, TH * 0.3));
    // zucca alta e piroli
    out.push(
      C(w * 0.02, -d * 0.4, Math.min(w * 0.22, d * 0.07), 'soft', TH),
      C(w * 0.02, -d * 0.4, Math.min(w * 0.1, d * 0.03), 'mid', 0),
    );
    for (let i = 0; i < 4; i++) out.push(...peg(-nw / 2, -d * 0.48 + i * d * 0.035, -1, s));
    for (let i = 0; i < 3; i++) out.push(...peg(nw / 2, -d * 0.47 + i * d * 0.035, 1, s));
    for (let i = 0; i < 9; i++) out.push(C(nw * 0.56, -d * 0.3 + i * d * 0.04, s * 0.022, 'solid', 0));
    return out;
  },

  // ---------------------------------------------------------------- archi
  violinViola: bowed({ upper: 0.82, cb: 0.56, lower: 1, slope: 0, endpin: 0, neckK: 0.36, machines: false }),
  cello: bowed({ upper: 0.84, cb: 0.52, lower: 1, slope: 0.05, endpin: 0.12, neckK: 0.3, machines: false }),
  doubleBass: bowed({ upper: 0.7, cb: 0.6, lower: 1, slope: 0.3, endpin: 0.08, neckK: 0.34, machines: true }),
  harpConcert: (w, d) => {
    // arpa: colonna, collo a S, cassa armonica rastremata, corde, base con pedali
    const s = Math.min(w, d);
    const out: Prim[] = [];
    // base e pedali
    out.push(R(-w * 0.46, d * 0.32, w * 0.6, d * 0.14, 'mid', s * 0.04, TH));
    for (let i = 0; i < 7; i++) out.push(RC(-w * 0.42 + i * w * 0.085, d * 0.48, w * 0.03, d * 0.04, 'strong', 0, 0));
    // cassa armonica
    out.push(P([-w * 0.36, d * 0.34, -w * 0.2, d * 0.36, w * 0.42, -d * 0.36, w * 0.36, -d * 0.4], 'soft'));
    out.push(L(-w * 0.28, d * 0.35, w * 0.39, -d * 0.38, TH));
    for (const k of [0.25, 0.45, 0.65])
      out.push(E(-w * 0.28 + w * 0.67 * k, d * 0.35 - d * 0.73 * k, s * 0.025, s * 0.035, 'strong', 0));
    // colonna
    out.push(RC(-w * 0.4, -d * 0.06, w * 0.08, d * 0.8, 'mid', w * 0.04, TH));
    out.push(C(-w * 0.4, -d * 0.44, s * 0.07, 'strong'));
    // collo
    out.push(
      P(tube(qbez(-w * 0.4, -d * 0.44, 0, -d * 0.3, w * 0.38, -d * 0.46, 12), s * 0.035, s * 0.03), 'mid', true, TH),
    );
    // corde
    for (let i = 1; i < 12; i++) {
      const k = i / 12;
      const x = -w * 0.36 + k * w * 0.74;
      const yTop = -d * 0.36 - Math.sin(k * Math.PI) * d * 0.04 + (k > 0.6 ? -d * 0.04 * (k - 0.6) : 0);
      out.push(L(x, yTop, x, d * 0.35 - d * 0.73 * k, TH * 0.4));
    }
    return out;
  },

  // ---------------------------------------------------------------- fiati
  saxSoprano: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [P(tube([0, -d * 0.44, 0, d * 0.32], s * 0.04, s * 0.1), 'soft')];
    out.push(P([-s * 0.1, d * 0.3, s * 0.1, d * 0.3, s * 0.26, d * 0.48, -s * 0.26, d * 0.48], 'mid'));
    out.push(E(0, d * 0.47, s * 0.26, d * 0.025, 'strong', 0));
    out.push(RC(0, -d * 0.47, s * 0.05, d * 0.06, 'strong', s * 0.02, 0));
    out.push(...keysAlong(0, -d * 0.3, d * 0.16, 7, s * 0.035));
    out.push(...[-0.1, 0.05, 0.2].map((k) => RC(s * 0.1, d * k, s * 0.05, d * 0.06, 'strong', s * 0.02, 0)));
    return out;
  },
  saxAlto: saxCurved('alto'),
  saxTenor: saxCurved('tenor'),
  saxBaritone: saxCurved('bari'),
  trumpetBb: (w, d) => {
    // tromba: canneggio cilindrico a giri rettangolari, tre pistoni in fila, campana stretta
    const s = Math.min(w, d);
    return [
      R(-w * 0.26, -d * 0.3, w * 0.52, d * 0.34, 'none', w * 0.06, 1.6),
      R(-w * 0.12, -d * 0.4, w * 0.24, d * 0.16, 'none', w * 0.06, 1.4),
      L(w * 0.08, -d * 0.48, w * 0.08, -d * 0.3, 1.4),
      C(w * 0.08, -d * 0.48, s * 0.04, 'strong', 0),
      L(-w * 0.14, d * 0.04, -w * 0.14, d * 0.3, 1.8),
      P([-w * 0.2, d * 0.3, -w * 0.08, d * 0.3, w * 0.0, d * 0.46, -w * 0.28, d * 0.46], 'mid'),
      E(-w * 0.14, d * 0.46, w * 0.14, d * 0.03, 'strong', 0),
      ...[-0.1, -0.02, 0.06].map((k) => C(w * 0.06, d * k, s * 0.075, 'mid', TH)),
      ...[-0.1, -0.02, 0.06].map((k) => C(w * 0.06, d * k, s * 0.035, 'bg', 0)),
    ];
  },
  flugelhorn: (w, d) => {
    // flicorno: canneggio conico e tondo, campana grande che si apre gradualmente
    const s = Math.min(w, d);
    return [
      P(tube([w * 0.1, -d * 0.36, w * 0.18, -d * 0.1, w * 0.14, d * 0.06], s * 0.02, s * 0.03), 'mid', true, TH),
      E(0, -d * 0.08, w * 0.28, d * 0.2, 'none', 1.6),
      L(w * 0.1, -d * 0.48, w * 0.1, -d * 0.36, 1.4),
      C(w * 0.1, -d * 0.48, s * 0.04, 'strong', 0),
      P(tube([-w * 0.14, d * 0.0, -w * 0.14, d * 0.2, -w * 0.12, d * 0.34], s * 0.04, s * 0.09), 'soft'),
      P([-w * 0.24, d * 0.32, w * 0.0, d * 0.32, w * 0.16, d * 0.48, -w * 0.4, d * 0.48], 'mid'),
      E(-w * 0.12, d * 0.475, w * 0.28, d * 0.03, 'strong', 0),
      ...[-0.18, -0.1, -0.02].map((k) => C(w * 0.18, d * k, s * 0.075, 'mid', TH)),
      ...[-0.18, -0.1, -0.02].map((k) => C(w * 0.18, d * k, s * 0.035, 'bg', 0)),
    ];
  },
  tromboneSlide: (w, d) => {
    // trombone: coulisse lunga verso il pubblico, campana a fianco, pompa d'intonazione dietro
    const s = Math.min(w, d);
    return [
      L(-w * 0.14, -d * 0.36, -w * 0.14, d * 0.44, 1.4),
      L(w * 0.02, -d * 0.2, w * 0.02, d * 0.44, 1.4),
      PL(arc(-w * 0.06, d * 0.44, w * 0.08, d * 0.04, 0, Math.PI, 8), 1.6),
      RC(-w * 0.06, d * 0.08, w * 0.2, d * 0.025, 'strong', 0, 0),
      RC(-w * 0.06, -d * 0.28, w * 0.2, d * 0.025, 'strong', 0, 0),
      C(-w * 0.14, -d * 0.36, s * 0.04, 'strong', 0),
      // pompa e ritorno alla campana
      PL(
        [
          w * 0.02,
          -d * 0.2,
          w * 0.02,
          -d * 0.4,
          ...arc(w * 0.12, -d * 0.4, w * 0.1, d * 0.06, Math.PI, Math.PI * 2, 8).slice(2),
          w * 0.22,
          -d * 0.1,
        ],
        1.4,
      ),
      P(tube([w * 0.22, -d * 0.1, w * 0.22, d * 0.08, w * 0.24, d * 0.14], s * 0.03, s * 0.08), 'soft'),
      P([w * 0.14, d * 0.12, w * 0.32, d * 0.12, w * 0.48, d * 0.32, -w * 0.02, d * 0.32], 'mid'),
      E(w * 0.23, d * 0.31, w * 0.25, d * 0.025, 'strong', 0),
    ];
  },
  frenchHorn: (w, d) => {
    // corno: spire circolari concentriche, cilindri rotativi, campana larga di lato
    const s = Math.min(w, d);
    const cx = -w * 0.1;
    return [
      C(cx, -d * 0.04, s * 0.4, 'soft'),
      C(cx, -d * 0.04, s * 0.32, 'none', 1.2),
      C(cx, -d * 0.04, s * 0.24, 'none', 1.2),
      C(cx, -d * 0.04, s * 0.14, 'bg', 1.2),
      ...[-0.12, 0, 0.12].map((k) => C(cx + s * k, d * 0.1, s * 0.06, 'strong', TH)),
      PL([cx - s * 0.2, d * 0.04, cx - s * 0.36, -d * 0.38], 1.4),
      C(cx - s * 0.36, -d * 0.38, s * 0.035, 'strong', 0),
      P(tube([cx + s * 0.3, d * 0.0, w * 0.26, d * 0.16, w * 0.28, d * 0.26], s * 0.04, s * 0.1), 'soft'),
      ...bell(w * 0.24, d * 0.3, s * 0.22),
    ];
  },
  tuba: (w, d) => {
    // tuba: campana rivolta in alto (grande cerchio), quattro pistoni, giri ovali
    const s = Math.min(w, d);
    return [
      E(-w * 0.08, d * 0.12, w * 0.38, d * 0.36, 'soft'),
      E(-w * 0.08, d * 0.12, w * 0.28, d * 0.26, 'none', 1.4),
      ...[-0.16, -0.06, 0.04, 0.14].map((k) => C(w * k - w * 0.1, d * 0.3, s * 0.055, 'strong', TH)),
      PL([-w * 0.3, d * 0.08, -w * 0.44, -d * 0.2], 1.4),
      C(-w * 0.44, -d * 0.22, s * 0.04, 'strong', 0),
      C(w * 0.18, -d * 0.16, s * 0.32, 'mid'),
      C(w * 0.18, -d * 0.16, s * 0.25, 'bg', TH),
      C(w * 0.18, -d * 0.16, s * 0.12, 'none', TH * 0.5),
    ];
  },
  clarinet: (w, d) => {
    // clarinetto: corpo cilindrico scuro, barilotto, chiavi ad anello, campana piccola
    const s = Math.min(w, d);
    const r = s * 0.07;
    return [
      RC(0, -d * 0.47, r * 1.1, d * 0.05, 'mid', r * 0.4, TH),
      RC(0, -d * 0.41, r * 2.4, d * 0.07, 'strong', r * 0.6, TH),
      RC(0, -d * 0.02, r * 2, d * 0.72, 'strong', r * 0.8),
      RC(0, -d * 0.04, r * 2.6, d * 0.03, 'mid', 0, 0),
      P([-r, d * 0.34, r, d * 0.34, r * 2.6, d * 0.48, -r * 2.6, d * 0.48], 'strong'),
      E(0, d * 0.48, r * 2.6, d * 0.02, 'mid', 0),
      ...keysAlong(0, -d * 0.3, d * 0.26, 7, r * 0.6),
      ...[-0.25, -0.15, 0.1].map((k) => C(0, d * k, r * 0.85, 'none', TH)),
      L(r * 1.3, -d * 0.3, r * 1.3, d * 0.26, TH * 0.6),
    ];
  },
  bassClarinet: (w, d) => {
    // clarinetto basso: collo metallico curvo in alto, corpo lungo, campana rivolta in su
    const s = Math.min(w, d);
    const r = s * 0.08;
    return [
      PL([...qbez(0, -d * 0.32, -w * 0.02, -d * 0.44, w * 0.18, -d * 0.46, 8)], 1.8),
      RC(w * 0.2, -d * 0.46, s * 0.06, s * 0.04, 'strong', 0, 0),
      RC(0, d * 0.02, r * 2, d * 0.68, 'strong', r * 0.8),
      ...keysAlong(0, -d * 0.26, d * 0.28, 8, r * 0.6),
      L(r * 1.3, -d * 0.26, r * 1.3, d * 0.3, TH * 0.6),
      // culatta e campana in su
      PL([0, d * 0.36, ...qbez(0, d * 0.46, w * 0.12, d * 0.48, w * 0.18, d * 0.38, 6)], 2),
      ...bell(w * 0.2, d * 0.32, s * 0.14),
      L(0, d * 0.36, 0, d * 0.5, 1),
    ];
  },
  flute: (w, d) => {
    // flauto traverso: tubo d'argento lungo x, piastra labiale, chiavi a foro aperto, piede con rulli
    const s = Math.min(w, d);
    const r = s * 0.08;
    return [
      RC(0, 0, w * 0.94, r * 2, 'bg', r, 1.2),
      RC(-w * 0.47, 0, w * 0.02, r * 2.2, 'strong', 0, 0),
      E(-w * 0.33, -r * 0.2, w * 0.05, r * 1.5, 'mid', TH),
      E(-w * 0.33, -r * 0.2, w * 0.015, r * 0.6, 'solid', 0),
      L(-w * 0.22, -r, -w * 0.22, r, TH),
      ...Array.from({ length: 8 }, (_, i) => [
        C(-w * 0.12 + i * w * 0.055, 0, r * 0.8, 'mid', TH),
        C(-w * 0.12 + i * w * 0.055, 0, r * 0.25, 'bg', 0),
      ]).flat(),
      L(w * 0.34, -r, w * 0.34, r, TH),
      ...[0.39, 0.43].map((k) => RC(w * k, r * 0.7, w * 0.025, r * 0.8, 'strong', r * 0.3, 0)),
      L(-w * 0.12, r * 1.3, w * 0.3, r * 1.3, TH * 0.6),
    ];
  },
  piccolo: (w, d) => {
    // ottavino: corto, corpo scuro (legno), testata d'argento, chiavi chiuse piccole, senza piede
    const s = Math.min(w, d);
    const r = s * 0.065;
    return [
      RC(-w * 0.28, 0, w * 0.34, r * 2, 'bg', r, 1.2),
      E(-w * 0.28, -r * 0.2, w * 0.05, r * 1.4, 'mid', TH),
      E(-w * 0.28, -r * 0.2, w * 0.015, r * 0.55, 'solid', 0),
      RC(w * 0.14, 0, w * 0.54, r * 2.2, 'strong', r),
      RC(-w * 0.1, 0, w * 0.03, r * 2.4, 'mid', 0, 0),
      ...Array.from({ length: 6 }, (_, i) => C(-w * 0.02 + i * w * 0.07, 0, r * 0.6, 'bg', TH)),
      RC(w * 0.42, 0, w * 0.03, r * 2.4, 'mid', 0, 0),
    ];
  },
  oboe: (w, d) => {
    // oboe: ancia doppia sottile, corpo conico scuro, molte chiavi d'argento, campanetta
    const s = Math.min(w, d);
    const r = s * 0.06;
    return [
      P([-r * 0.2, -d * 0.5, r * 0.2, -d * 0.5, r * 0.35, -d * 0.42, -r * 0.35, -d * 0.42], 'mid', true, TH),
      RC(0, -d * 0.4, r * 0.9, d * 0.04, 'strong', 0, 0),
      P([-r * 1.1, -d * 0.38, r * 1.1, -d * 0.38, r * 1.6, d * 0.36, -r * 1.6, d * 0.36], 'strong'),
      ...[-0.1, 0.14].map((k) => RC(0, d * k, r * 3.2, d * 0.02, 'mid', 0, 0)),
      P([-r * 1.6, d * 0.36, r * 1.6, d * 0.36, r * 2.4, d * 0.48, -r * 2.4, d * 0.48], 'strong', true, TH),
      E(0, d * 0.48, r * 2.4, d * 0.018, 'mid', 0),
      ...keysAlong(0, -d * 0.32, d * 0.3, 9, r * 0.45),
      L(-r * 1.6, -d * 0.32, -r * 2, d * 0.3, TH * 0.6),
      L(r * 1.6, -d * 0.32, r * 2, d * 0.3, TH * 0.6),
    ];
  },
  bassoon: (w, d) => {
    // fagotto: due canne affiancate, culatta in basso, campana in alto, esse metallica con ancia
    const s = Math.min(w, d);
    const r = s * 0.075;
    return [
      RC(w * 0.06, -d * 0.06, r * 2.2, d * 0.84, 'strong', r * 0.6),
      RC(w * 0.06, -d * 0.44, r * 2.6, d * 0.05, 'mid', r * 0.4, TH),
      C(w * 0.06, -d * 0.47, r * 1.1, 'bg', TH),
      RC(-w * 0.1, d * 0.06, r * 1.8, d * 0.56, 'strong', r * 0.6),
      RC(-w * 0.02, d * 0.4, w * 0.3, d * 0.16, 'mid', r * 0.6, TH),
      ...keysAlong(-w * 0.1, -d * 0.12, d * 0.3, 5, r * 0.5),
      ...keysAlong(w * 0.06, d * 0.0, d * 0.3, 4, r * 0.5),
      PL(qbez(-w * 0.1, -d * 0.22, -w * 0.12, -d * 0.36, -w * 0.32, -d * 0.36, 8), 1.4),
      P([-w * 0.32, -d * 0.35, -w * 0.4, -d * 0.33, -w * 0.4, -d * 0.39, -w * 0.32, -d * 0.37], 'mid', true, TH),
    ];
  },
  harmonicaRack: (w, d) => {
    // armonica nel portarmonica da collo
    const s = Math.min(w, d);
    const out: Prim[] = [
      PL(
        [
          -w * 0.3,
          d * 0.1,
          -w * 0.42,
          -d * 0.1,
          ...arc(0, -d * 0.1, w * 0.42, d * 0.36, Math.PI, Math.PI * 2, 16),
          w * 0.3,
          d * 0.1,
        ],
        1.4,
      ),
    ];
    out.push(...[-1, 1].map((sx) => C(sx * w * 0.36, -d * 0.02, s * 0.04, 'strong', 0)));
    out.push(RC(0, d * 0.2, w * 0.74, d * 0.22, 'mid', s * 0.04));
    out.push(RC(0, d * 0.2, w * 0.68, d * 0.06, 'strong', 0, 0));
    for (let i = 0; i < 10; i++) out.push(RC(-w * 0.3 + (w * 0.6 * i) / 9, d * 0.29, w * 0.035, d * 0.05, 'bg', 0, 0));
    return out;
  },
  bagpipeHighland: (w, d) => {
    // cornamusa: sacca scozzese, tre bordoni sulla spalla, chanter, cannello
    const s = Math.min(w, d);
    const out: Prim[] = [E(0, d * 0.1, w * 0.3, d * 0.28, 'soft')];
    for (const k of [-0.15, 0, 0.15])
      out.push(
        L(w * k - w * 0.1, d * 0.1 - d * 0.14, w * k + w * 0.1, d * 0.1 + d * 0.14, TH * 0.5),
        L(w * k + w * 0.1, d * 0.1 - d * 0.14, w * k - w * 0.1, d * 0.1 + d * 0.14, TH * 0.5),
      );
    const drones: [number, number, number][] = [
      [-w * 0.18, -d * 0.48, 0.06],
      [-w * 0.02, -d * 0.4, 0.05],
      [w * 0.12, -d * 0.34, 0.05],
    ];
    for (const [x, y, r] of drones)
      out.push(
        L(x + w * 0.06, d * 0.0, x, y, 2),
        C(x, y, s * r, 'mid', TH),
        RC(x + w * 0.04, (y + d * 0.0) / 2, s * 0.06, s * 0.03, 'strong', 0, 0),
      );
    out.push(
      L(w * 0.16, d * 0.32, w * 0.36, d * 0.48, 2),
      ...[0.36, 0.4, 0.44].map((k) => C(w * (0.16 + (k - 0.32) * 1.25), d * k, s * 0.015, 'bg', 0)),
    );
    out.push(L(-w * 0.2, d * 0.2, -w * 0.44, d * 0.0, 1.6), C(-w * 0.44, d * 0.0, s * 0.03, 'strong', 0));
    out.push(...[0, 1, 2].map((i) => RC(-w * 0.08 + i * w * 0.08, -d * 0.06, w * 0.04, d * 0.03, 'solid', 0, 0)));
    return out;
  },
  stringSection: (w, d) => {
    // sezione archi: 4 leggii, 8 sedie con musicisti rivolti al pubblico
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', s * 0.06, TH * 0.6)];
    const desk = (cx: number, cy: number) => {
      for (const sx of [-1, 1]) {
        const x = cx + sx * w * 0.09;
        out.push(R(x - s * 0.11, cy - s * 0.13, s * 0.22, s * 0.04, 'strong', s * 0.01, 0));
        out.push(R(x - s * 0.11, cy - s * 0.09, s * 0.22, s * 0.2, 'soft', s * 0.03, TH));
        out.push(rell(x + s * 0.06, cy + s * 0.07, s * 0.04, s * 0.11, -0.5, 'mid', TH));
      }
      out.push(
        RC(cx, cy + s * 0.26, s * 0.24, s * 0.05, 'mid', s * 0.01, TH),
        L(cx, cy + s * 0.26, cx, cy + s * 0.34, 1.2),
      );
    };
    desk(-w * 0.25, d * 0.04);
    desk(w * 0.25, d * 0.04);
    desk(-w * 0.25, -d * 0.34);
    desk(w * 0.25, -d * 0.34);
    return out;
  },
  hornSection: (w, d) => {
    // sezione fiati: tre postazioni in piedi con leggio e microfono su asta
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', s * 0.08, TH * 0.6)];
    for (let i = 0; i < 3; i++) {
      const cx = -w / 3 + i * (w / 3);
      out.push(E(cx, -d * 0.18, s * 0.2, s * 0.13, 'soft'), C(cx, -d * 0.18, s * 0.08, 'mid', TH));
      out.push(
        RC(cx - w * 0.06, d * 0.14, s * 0.38, s * 0.07, 'mid', s * 0.01, TH),
        L(cx - w * 0.06, d * 0.14, cx - w * 0.06, d * 0.24, 1.2),
      );
      out.push(
        L(cx + w * 0.1, d * 0.32, cx + w * 0.03, d * 0.06, 1.2),
        RC(cx + w * 0.025, d * 0.04, s * 0.06, s * 0.1, 'strong', s * 0.03, 0),
        C(cx + w * 0.1, d * 0.32, s * 0.06, 'strong', TH),
      );
      out.push(C(cx, d * 0.02, s * 0.07, 'bg', TH));
    }
    return out;
  },
};

/** tastiera verticale (canto della fisarmonica): tasti lungo y */
function keysV(x: number, y: number, w: number, h: number): Prim[] {
  const out: Prim[] = [R(x, y, w, h, 'bg', 0, TH)];
  const n = 12;
  const kh = h / n;
  for (let i = 1; i < n; i++) out.push(L(x, y + kh * i, x + w, y + kh * i, TH * 0.4));
  for (let i = 0; i < n - 1; i++) {
    const k = i % 7;
    if (k === 2 || k === 6) continue;
    out.push(R(x + w * 0.38, y + kh * (i + 0.68), w * 0.62, kh * 0.64, 'solid', 0, 0));
  }
  return out;
}

export const ITEMS: Record<string, string[]> = {
  stagePiano88: ['stage-piano'],
  keyboard76: ['keyboard-76'],
  keyboard61: ['keyboard-61'],
  synth49: ['synth-49'],
  synth37: ['synth-37'],
  synth25: ['synth-25'],
  synthBass: ['synth-bass'],
  electricPiano: ['electric-piano'],
  clavinet: ['clavinet'],
  organTonewheel: ['organ-tonewheel'],
  comboOrgan: ['combo-organ'],
  harmonium: ['harmonium'],
  accordionTop: ['accordion'],
  uprightPiano: ['upright-piano'],
  pianoGrand: ['grand-concert', 'grand-half', 'grand-baby'],
  pianoBench: ['piano-bench'],
  kbdStandX: ['kbd-stand-1'],
  kbdStandDouble: ['kbd-stand-2'],
  kbdSetup2: ['kbd-setup-2'],
  gtrElectricGeneric: ['gtr-electric'],
  gtrBaritone: ['gtr-baritone'],
  gtrAcousticDread: ['gtr-acoustic'],
  gtrClassical: ['gtr-classical'],
  gtr12String: ['gtr-12'],
  bass4: ['bass-4'],
  bass5: ['bass-5'],
  bassFretless: ['bass-fretless'],
  bassAcoustic: ['bass-acoustic'],
  lapSteel: ['lap-steel'],
  pedalSteel: ['pedal-steel'],
  banjo5: ['banjo'],
  mandolinA: ['mandolin'],
  ukulele: ['ukulele'],
  bouzouki: ['bouzouki'],
  oud: ['oud'],
  sitarGourd: ['sitar'],
  violinViola: ['violin', 'viola'],
  cello: ['cello'],
  doubleBass: ['double-bass'],
  harpConcert: ['harp'],
  saxSoprano: ['sax-soprano'],
  saxAlto: ['sax-alto'],
  saxTenor: ['sax-tenor'],
  saxBaritone: ['sax-baritone'],
  trumpetBb: ['trumpet'],
  flugelhorn: ['flugelhorn'],
  tromboneSlide: ['trombone'],
  frenchHorn: ['french-horn'],
  tuba: ['tuba'],
  clarinet: ['clarinet'],
  bassClarinet: ['bass-clarinet'],
  flute: ['flute'],
  piccolo: ['piccolo-fl'],
  oboe: ['oboe'],
  bassoon: ['bassoon'],
  harmonicaRack: ['harmonica'],
  bagpipeHighland: ['bagpipe'],
  stringSection: ['string-section'],
  hornSection: ['horn-section'],
};

export const VARIANTS: string[][] = [
  ['grand-concert', 'grand-half', 'grand-baby'],
  ['violin', 'viola'],
];
