/**
 * Simboli della pianta: famiglia "audio". Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 *
 * Convenzioni: vista dall'alto, +y verso il pubblico. I microfoni hanno la
 * capsula verso +y e il connettore verso il fondo; i diffusori il fronte verso +y.
 */
import {
  arc,
  C,
  cone,
  coneFlat,
  E,
  knob,
  L,
  P,
  PL,
  port,
  qbez,
  R,
  RC,
  TH,
  tripod,
  type Fill,
  type GlyphFn,
  type Prim,
} from '../glyphKit';

// ================================================================== aiuti
const mn = (w: number, d: number) => Math.min(w, d);

/** fila di connettori XLR tra x0 e x1 */
function xlrRow(x0: number, x1: number, y: number, n: number, r: number): Prim[] {
  const out: Prim[] = [];
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) out.push(...port(x0 + step * (i + 0.5), y, r));
  return out;
}
/** linee parallele all'asse x dentro un rettangolo (griglie a fessure) */
function slotsX(cx: number, cy: number, w: number, h: number, n: number, sw = 0.9): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < n; i++) {
    const y = cy - h / 2 + (h * (i + 0.5)) / n;
    out.push(L(cx - w / 2, y, cx + w / 2, y, sw));
  }
  return out;
}
/** linee parallele all'asse y */
function slotsY(cx: number, cy: number, w: number, h: number, n: number, sw = 0.9): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + (w * (i + 0.5)) / n;
    out.push(L(x, cy - h / 2, x, cy + h / 2, sw));
  }
  return out;
}
/** cavo morbido */
const cable = (pts: number[], sw = TH): Prim => PL(pts, sw);
/** antenna a stilo con punta */
const whip = (x0: number, y0: number, x1: number, y1: number, r: number): Prim[] => [
  L(x0, y0, x1, y1, 1.2),
  C(x1, y1, r, 'solid', 0),
];
/** collo d'oca: curva spessa a segmenti */
const goose = (pts: number[]): Prim[] => [PL(pts, 2.2), PL(pts, 0.8)];
/** frecce di emissione verso +y */
const waves = (cx: number, cy: number, r: number, n = 2): Prim[] =>
  Array.from({ length: n }, (_, i) =>
    PL(arc(cx, cy, r * (1 + i * 0.6), r * (1 + i * 0.6), Math.PI * 0.3, Math.PI * 0.7, 8), TH),
  );

// ================================================================== microfoni a mano
type Grille = 'ball' | 'egg' | 'flat' | 'cyl' | 'wide';
type Mesh = 'cross' | 'lines' | 'grid' | 'dots' | 'rings';
interface Handheld {
  /** semilarghezza griglia (frazione di s) */
  gr: number;
  /** semilunghezza griglia (frazione di d) */
  gl: number;
  shape: Grille;
  /** semilarghezza del corpo sotto la griglia e in coda (frazioni di s) */
  neck: number;
  tail: number;
  mesh: Mesh;
  /** anello tra griglia e corpo (frazione di d) */
  band?: number;
  /** anello scuro (fascia colorata) */
  bandDark?: boolean;
  sw?: boolean;
  dark?: boolean;
  end?: 'xlr' | 'flare' | 'round' | 'cap';
  /** paracolpi in gomma attorno alla griglia */
  bumper?: boolean;
}
const handheld =
  (p: Handheld): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const front = d * 0.47;
    const gy = front - p.gl * d;
    const gx = p.gr * s;
    const gh = p.gl * d;
    const neckY = gy - gh * 0.7;
    const tailY = -d * 0.42;
    const out: Prim[] = [];
    const bf: Fill = p.dark ? 'mid' : 'soft';
    // corpo
    if (p.end === 'flare')
      out.push(
        P(
          [
            -p.neck * s,
            neckY,
            p.neck * s,
            neckY,
            p.tail * s,
            tailY + d * 0.06,
            p.tail * s * 1.35,
            tailY,
            -p.tail * s * 1.35,
            tailY,
            -p.tail * s,
            tailY + d * 0.06,
          ],
          bf,
        ),
      );
    else out.push(P([-p.neck * s, neckY, p.neck * s, neckY, p.tail * s, tailY, -p.tail * s, tailY], bf));
    if (p.end === 'round') out.push(E(0, tailY, p.tail * s, d * 0.03, bf));
    else if (p.end === 'cap') out.push(RC(0, tailY - d * 0.02, p.tail * s * 2.2, d * 0.05, 'mid', s * 0.01, TH));
    else out.push(RC(0, tailY - d * 0.025, p.tail * s * 1.4, d * 0.05, 'strong', 0, 0));
    if (p.band)
      out.push(RC(0, neckY + p.band * d * 0.5, p.neck * s * 2.15, p.band * d, p.bandDark ? 'solid' : 'strong', 0, 0));
    if (p.sw) out.push(RC(0, (neckY + tailY) / 2, s * 0.07, d * 0.1, 'strong', s * 0.02, 0));
    // griglia
    if (p.bumper) out.push(E(0, gy, gx * 1.18, gh * 1.12, 'strong', 0));
    if (p.shape === 'ball' || p.shape === 'wide') out.push(E(0, gy, gx, gh, 'mid'));
    else if (p.shape === 'egg')
      out.push(
        P(
          [...arc(0, gy, gx, gh * 0.9, Math.PI, Math.PI * 2, 10), ...arc(0, gy, gx * 0.9, gh * 1.1, 0, Math.PI, 10)],
          'mid',
        ),
      );
    else if (p.shape === 'flat') out.push(RC(0, gy, gx * 2, gh * 2, 'mid', gx * 0.45));
    else out.push(RC(0, gy, gx * 2, gh * 2, 'mid', gx * 0.9));
    const ix = gx * 0.72;
    const iy = gh * 0.72;
    if (p.mesh === 'cross' || p.mesh === 'grid') {
      out.push(L(-ix, gy, ix, gy, TH * 1.1), L(0, gy - iy, 0, gy + iy, TH * 1.1));
      if (p.mesh === 'grid')
        out.push(
          L(-ix * 0.7, gy - iy * 0.5, ix * 0.7, gy - iy * 0.5, TH * 0.8),
          L(-ix * 0.7, gy + iy * 0.5, ix * 0.7, gy + iy * 0.5, TH * 0.8),
          L(-ix * 0.5, gy - iy * 0.7, -ix * 0.5, gy + iy * 0.7, TH * 0.8),
          L(ix * 0.5, gy - iy * 0.7, ix * 0.5, gy + iy * 0.7, TH * 0.8),
        );
    } else if (p.mesh === 'lines') out.push(...slotsX(0, gy, ix * 1.6, iy * 1.8, 4));
    else if (p.mesh === 'dots') {
      for (const [a, b] of [
        [-0.4, -0.4],
        [0.4, -0.4],
        [0, 0],
        [-0.4, 0.4],
        [0.4, 0.4],
      ])
        out.push(C(a * gx, gy + b * gh, s * 0.022, 'strong', 0));
    } else out.push(E(0, gy, gx * 0.62, gh * 0.62, 'none', TH * 1.1), E(0, gy, gx * 0.28, gh * 0.28, 'none', TH * 1.1));
    return out;
  };

const HANDHELD: Record<string, Handheld> = {
  micSm58: { gr: 0.21, gl: 0.2, shape: 'ball', neck: 0.12, tail: 0.075, mesh: 'cross', band: 0.03, end: 'xlr' },
  micBeta58a: {
    gr: 0.19,
    gl: 0.21,
    shape: 'egg',
    neck: 0.12,
    tail: 0.08,
    mesh: 'grid',
    band: 0.06,
    bandDark: true,
    end: 'xlr',
  },
  micSm57: { gr: 0.1, gl: 0.17, shape: 'cyl', neck: 0.1, tail: 0.085, mesh: 'lines', band: 0.02, end: 'xlr' },
  micBeta57a: {
    gr: 0.13,
    gl: 0.15,
    shape: 'flat',
    neck: 0.11,
    tail: 0.075,
    mesh: 'grid',
    band: 0.05,
    bandDark: true,
    bumper: true,
    end: 'xlr',
  },
  micE935: { gr: 0.2, gl: 0.19, shape: 'ball', neck: 0.13, tail: 0.085, mesh: 'lines', band: 0.06, end: 'cap' },
  micE945: { gr: 0.22, gl: 0.2, shape: 'ball', neck: 0.13, tail: 0.09, mesh: 'dots', band: 0.04, end: 'cap' },
  micE835: { gr: 0.17, gl: 0.17, shape: 'ball', neck: 0.11, tail: 0.07, mesh: 'lines', end: 'cap' },
  micOm7: { gr: 0.24, gl: 0.15, shape: 'wide', neck: 0.14, tail: 0.08, mesh: 'grid', band: 0.02, end: 'round' },
  micKsm8: { gr: 0.18, gl: 0.22, shape: 'egg', neck: 0.12, tail: 0.08, mesh: 'lines', band: 0.03, end: 'flare' },
  micM80: { gr: 0.19, gl: 0.17, shape: 'flat', neck: 0.12, tail: 0.07, mesh: 'rings', band: 0.025, end: 'round' },
  micMd431: { gr: 0.16, gl: 0.17, shape: 'ball', neck: 0.1, tail: 0.085, mesh: 'cross', band: 0.04, sw: true },
  micM88: { gr: 0.13, gl: 0.2, shape: 'egg', neck: 0.11, tail: 0.11, mesh: 'lines', dark: true, end: 'xlr' },
  micM201: { gr: 0.12, gl: 0.2, shape: 'cyl', neck: 0.12, tail: 0.12, mesh: 'grid', band: 0.03, dark: true },
  micI5: { gr: 0.13, gl: 0.14, shape: 'flat', neck: 0.12, tail: 0.1, mesh: 'lines', band: 0.05, end: 'flare' },
  micSm86: { gr: 0.17, gl: 0.19, shape: 'ball', neck: 0.1, tail: 0.065, mesh: 'dots', end: 'xlr' },
  micBeta87a: { gr: 0.14, gl: 0.22, shape: 'egg', neck: 0.1, tail: 0.07, mesh: 'grid', band: 0.05, bandDark: true },
  micKsm9: { gr: 0.2, gl: 0.2, shape: 'ball', neck: 0.12, tail: 0.08, mesh: 'grid', band: 0.03, sw: true },
  micKms105: { gr: 0.17, gl: 0.18, shape: 'ball', neck: 0.1, tail: 0.07, mesh: 'rings', band: 0.03, dark: true },
  micE965: { gr: 0.21, gl: 0.2, shape: 'ball', neck: 0.13, tail: 0.09, mesh: 'dots', band: 0.05, sw: true, end: 'cap' },
};

// ================================================================== matite
interface Pencil {
  r: number;
  /** coda del corpo (frazione di d, negativa = lunga) */
  tail: number;
  cap: 'mesh' | 'slots' | 'dome';
  capL: number;
  rings?: number[];
  sw?: number;
  dot?: boolean;
  angled?: boolean;
}
const pencil =
  (p: Pencil): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const r = p.r * s;
    const front = d * 0.46;
    const capL = p.capL * d;
    const out: Prim[] = [];
    if (p.angled) {
      // capsula su snodo, inclinata di lato
      const jy = front - capL * 0.9;
      out.push(RC(0, (jy + p.tail * d) / 2, r * 2, jy - p.tail * d, 'soft', r * 0.5));
      out.push(C(0, jy, r * 1.15, 'strong', TH));
      const ax = r * 2.2;
      out.push(P([-r * 0.9, jy, r * 0.9, jy, ax + r, front, ax - r, front + r * 0.2], 'mid', true));
      out.push(L(ax * 0.3, jy + capL * 0.3, ax * 0.9, front - capL * 0.05, TH * 0.6));
    } else {
      out.push(RC(0, (front - capL + p.tail * d) / 2, r * 2, front - capL - p.tail * d, 'soft', r * 0.4));
      out.push(RC(0, front - capL / 2, r * 2.1, capL, 'mid', p.cap === 'dome' ? r : r * 0.35));
      if (p.cap === 'mesh') out.push(...slotsX(0, front - capL / 2, r * 1.5, capL * 0.8, 3));
      else if (p.cap === 'slots') out.push(...slotsY(0, front - capL / 2, r * 1.4, capL * 0.7, 3));
      else out.push(L(-r * 0.7, front - capL * 0.45, r * 0.7, front - capL * 0.45, TH * 0.6));
    }
    out.push(RC(0, p.tail * d - d * 0.02, r * 1.6, d * 0.04, 'strong', 0, 0));
    for (const k of p.rings ?? []) out.push(RC(0, k * d, r * 2.25, d * 0.035, 'strong', 0, 0));
    if (p.sw !== undefined) out.push(RC(r * 0.2, p.sw * d, r * 0.9, d * 0.07, 'bg', r * 0.2, TH));
    if (p.dot) out.push(C(0, front - capL - d * 0.08, r * 0.45, 'solid', 0));
    return out;
  };

const PENCILS: Record<string, Pencil> = {
  micKm184: { r: 0.075, tail: -0.38, cap: 'mesh', capL: 0.16, rings: [0.26] },
  micSm81: { r: 0.08, tail: -0.46, cap: 'slots', capL: 0.18, rings: [0.0], sw: -0.18 },
  micC451: { r: 0.08, tail: -0.44, cap: 'mesh', capL: 0.2, angled: true, rings: [-0.1] },
  micNt5: { r: 0.075, tail: -0.22, cap: 'mesh', capL: 0.15, dot: true },
  micKsm137: { r: 0.08, tail: -0.4, cap: 'slots', capL: 0.16, sw: -0.05, rings: [-0.22] },
  micE914: { r: 0.095, tail: -0.42, cap: 'mesh', capL: 0.18, rings: [0.12, -0.06], dot: true },
};

// ================================================================== altri microfoni
const md421: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // corpo largo e piatto, griglia a fessure, clip a molla dietro, anello del filtro bassi
  return [
    P([-s * 0.2, d * 0.46, s * 0.2, d * 0.46, s * 0.17, -d * 0.2, -s * 0.12, -d * 0.36, -s * 0.17, -d * 0.2], 'soft'),
    RC(0, d * 0.3, s * 0.4, d * 0.3, 'mid', s * 0.03),
    ...slotsX(0, d * 0.3, s * 0.32, d * 0.24, 5),
    RC(0, d * 0.1, s * 0.38, d * 0.06, 'strong', 0, 0),
    knob(s * 0.06, -d * 0.12, s * 0.07),
    P([-s * 0.12, -d * 0.36, -s * 0.2, -d * 0.48, -s * 0.06, -d * 0.48], 'strong', true, 0),
  ];
};
const md441: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, -d * 0.02, s * 0.2, d * 0.92, 'soft', s * 0.06),
    RC(0, d * 0.33, s * 0.2, d * 0.24, 'mid', s * 0.04),
    ...slotsX(0, d * 0.33, s * 0.14, d * 0.2, 6),
    RC(-s * 0.04, -d * 0.04, s * 0.06, d * 0.1, 'strong', 0, 0),
    RC(-s * 0.04, -d * 0.18, s * 0.06, d * 0.1, 'strong', 0, 0),
    L(-s * 0.1, d * 0.12, s * 0.1, d * 0.12, TH),
    RC(0, -d * 0.46, s * 0.14, d * 0.04, 'strong', 0, 0),
  ];
};
const e906: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // piatto rettangolare, side-address: griglia sul lato frontale, selettore a 3 posizioni
  const out: Prim[] = [
    RC(0, 0, s * 0.36, d * 0.86, 'soft', s * 0.05),
    RC(0, d * 0.26, s * 0.36, d * 0.34, 'mid', s * 0.05),
  ];
  for (const x of [-0.08, 0.08]) for (const y of [0.16, 0.26, 0.36]) out.push(C(x * s, y * d, s * 0.025, 'strong', 0));
  out.push(RC(0, -d * 0.12, s * 0.2, d * 0.08, 'bg', s * 0.02, TH));
  out.push(C(-s * 0.06, -d * 0.12, s * 0.025, 'solid', 0));
  out.push(RC(0, -d * 0.45, s * 0.16, d * 0.04, 'strong', 0, 0));
  return out;
};
const e609: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // mattoncino piatto, griglia su tutta la testa, cavo con gancio
  const out: Prim[] = [
    RC(0, d * 0.14, s * 0.5, d * 0.5, 'soft', s * 0.12),
    RC(0, d * 0.18, s * 0.4, d * 0.36, 'mid', s * 0.08),
  ];
  out.push(...slotsY(0, d * 0.18, s * 0.32, d * 0.3, 6));
  out.push(cable(qbez(0, -d * 0.11, s * 0.3, -d * 0.3, 0, -d * 0.47), 1.4));
  out.push(RC(0, -d * 0.13, s * 0.12, d * 0.05, 'strong', 0, 0));
  return out;
};
const re20: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // lungo cilindro, metà frontale forata, attacco ad anello sul retro
  const out: Prim[] = [RC(0, 0, s * 0.3, d * 0.9, 'soft', s * 0.1), RC(0, d * 0.21, s * 0.3, d * 0.46, 'mid', s * 0.1)];
  for (let j = 0; j < 5; j++)
    for (const x of [-0.07, 0, 0.07]) out.push(C(x * s, d * (0.04 + j * 0.08), s * 0.018, 'strong', 0));
  out.push(RC(0, -d * 0.18, s * 0.44, d * 0.07, 'strong', s * 0.02, 0));
  out.push(C(-s * 0.24, -d * 0.18, s * 0.05, 'mid', TH));
  return out;
};
const sm7b: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // forcella a U attorno al corpo e antivento grande
  return [
    PL([-s * 0.28, d * 0.05, -s * 0.28, -d * 0.3, s * 0.28, -d * 0.3, s * 0.28, d * 0.05], 2.2),
    RC(0, -d * 0.1, s * 0.4, d * 0.44, 'soft', s * 0.06),
    C(-s * 0.28, d * 0.02, s * 0.05, 'strong', 0),
    C(s * 0.28, d * 0.02, s * 0.05, 'strong', 0),
    E(0, d * 0.26, s * 0.27, d * 0.2, 'mid'),
    E(0, d * 0.26, s * 0.18, d * 0.12, 'none', TH * 0.5),
    RC(0, -d * 0.41, s * 0.12, d * 0.06, 'strong', 0, 0),
    L(0, -d * 0.3, 0, -d * 0.47, 1.4),
  ];
};

/** condensatori a diaframma largo, visti di fronte (sagoma riconoscibile) */
const c414: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, -d * 0.24, s * 0.32, d * 0.42, 'soft', s * 0.02),
    RC(0, d * 0.2, s * 0.42, d * 0.5, 'mid', s * 0.03),
    RC(0, d * 0.2, s * 0.32, d * 0.4, 'bg', s * 0.02, TH),
    L(-s * 0.16, d * 0.2, s * 0.16, d * 0.2, TH * 0.6),
    L(0, d * 0.0, 0, d * 0.4, TH * 0.6),
    ...[-1, 1].map((k) => RC(k * s * 0.07, -d * 0.12, s * 0.07, d * 0.05, 'strong', 0, 0)),
    RC(0, -d * 0.44, s * 0.18, d * 0.04, 'strong', 0, 0),
  ];
};
const c214: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    C(0, d * 0.04, s * 0.44, 'none', TH),
    L(-s * 0.44, d * 0.04, -s * 0.2, d * 0.04, TH),
    L(s * 0.44, d * 0.04, s * 0.2, d * 0.04, TH),
    RC(0, -d * 0.2, s * 0.3, d * 0.36, 'soft', s * 0.06),
    RC(0, d * 0.2, s * 0.38, d * 0.42, 'mid', s * 0.1),
    ...slotsX(0, d * 0.2, s * 0.26, d * 0.32, 3),
    RC(0, -d * 0.1, s * 0.07, d * 0.05, 'strong', 0, 0),
  ];
};
const u87: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // corpo cilindrico, cesto a punta arrotondata con fascia centrale
  return [
    RC(0, -d * 0.18, s * 0.3, d * 0.56, 'soft', s * 0.15),
    P([...arc(0, d * 0.22, s * 0.17, d * 0.24, 0, Math.PI, 12), -s * 0.17, d * 0.05, s * 0.17, d * 0.05], 'mid'),
    L(0, d * 0.05, 0, d * 0.46, 1.6),
    L(-s * 0.15, d * 0.2, s * 0.15, d * 0.2, TH * 0.5),
    C(0, -d * 0.12, s * 0.04, 'strong', 0),
    RC(0, -d * 0.45, s * 0.2, d * 0.04, 'strong', 0, 0),
  ];
};
const tlm103: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, -d * 0.16, s * 0.3, d * 0.6, 'soft', s * 0.05),
    C(0, d * 0.26, s * 0.21, 'mid'),
    E(0, d * 0.26, s * 0.15, s * 0.15, 'none', TH * 0.5),
    L(-s * 0.2, d * 0.26, s * 0.2, d * 0.26, TH),
    RC(0, d * 0.06, s * 0.32, d * 0.04, 'strong', 0, 0),
    RC(0, -d * 0.44, s * 0.18, d * 0.04, 'strong', 0, 0),
  ];
};
const at4050: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, -d * 0.2, s * 0.26, d * 0.52, 'soft', s * 0.04),
    RC(0, d * 0.22, s * 0.36, d * 0.46, 'mid', s * 0.12),
    RC(0, d * 0.22, s * 0.26, d * 0.36, 'none', s * 0.08, TH * 0.6),
    ...slotsX(0, d * 0.22, s * 0.2, d * 0.3, 4),
    ...[-0.06, 0, 0.06].map((x) => C(x * s, -d * 0.1, s * 0.022, 'strong', 0)),
    RC(0, -d * 0.45, s * 0.16, d * 0.04, 'strong', 0, 0),
  ];
};
const r121: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // nastro: lungo e piatto con fessure trasversali su tutta la testa
  return [
    RC(0, 0, s * 0.22, d * 0.9, 'soft', s * 0.03),
    RC(0, d * 0.14, s * 0.22, d * 0.58, 'mid', s * 0.03),
    ...slotsX(0, d * 0.14, s * 0.16, d * 0.54, 9),
    C(-s * 0.18, -d * 0.24, s * 0.04, 'strong', 0),
    C(s * 0.18, -d * 0.24, s * 0.04, 'strong', 0),
    L(-s * 0.18, -d * 0.24, s * 0.18, -d * 0.24, TH),
  ];
};
const m160: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, -d * 0.18, s * 0.24, d * 0.52, 'soft', s * 0.04),
    RC(0, d * 0.22, s * 0.3, d * 0.34, 'mid', s * 0.03),
    ...slotsX(0, d * 0.22, s * 0.3, d * 0.3, 5),
    RC(0, d * 0.03, s * 0.3, d * 0.04, 'strong', 0, 0),
    RC(0, -d * 0.44, s * 0.16, d * 0.04, 'strong', 0, 0),
  ];
};

// ---------------------------------------------------------------- cassa
const beta52a: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // griglia a sfera grande e snodo integrato con ghiera
  return [
    P([-s * 0.13, d * 0.0, s * 0.13, d * 0.0, s * 0.09, -d * 0.3, -s * 0.09, -d * 0.3], 'soft'),
    RC(-s * 0.04, -d * 0.36, s * 0.38, d * 0.1, 'strong', s * 0.03, 0),
    C(-s * 0.24, -d * 0.36, s * 0.07, 'mid', TH),
    E(0, d * 0.2, s * 0.3, d * 0.26, 'mid'),
    E(0, d * 0.2, s * 0.2, d * 0.17, 'none', TH * 0.5),
    L(-s * 0.26, d * 0.2, s * 0.26, d * 0.2, TH * 0.5),
    L(0, d * -0.04, 0, d * 0.44, TH * 0.5),
  ];
};
const d112: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // uovo
  return [
    P(
      [
        ...arc(0, d * 0.1, s * 0.3, d * 0.34, Math.PI * 0, Math.PI, 14),
        ...arc(0, d * 0.1, s * 0.3, d * 0.42, Math.PI, Math.PI * 2, 14),
      ].map((v, i) => (i % 2 ? -v + d * 0.2 : v)),
      'mid',
    ),
    E(0, d * 0.16, s * 0.18, d * 0.18, 'none', TH * 0.5),
    C(-s * 0.1, d * 0.28, s * 0.045, 'bg', 0),
    RC(0, -d * 0.36, s * 0.1, d * 0.16, 'soft', s * 0.02),
    RC(0, -d * 0.45, s * 0.14, d * 0.04, 'strong', 0, 0),
  ];
};
const d6: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // tamburello: fronte largo e piatto, retro corto conico
  return [
    P([-s * 0.24, d * 0.04, s * 0.24, d * 0.04, s * 0.1, -d * 0.3, -s * 0.1, -d * 0.3], 'soft'),
    RC(0, d * 0.22, s * 0.7, d * 0.36, 'mid', s * 0.08),
    ...slotsY(0, d * 0.22, s * 0.56, d * 0.28, 7),
    RC(0, -d * 0.36, s * 0.2, d * 0.12, 'strong', s * 0.02, 0),
  ];
};
const e602: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // a pera con collo lungo e snodo
  return [
    P(
      [
        ...arc(0, d * 0.18, s * 0.26, d * 0.28, -Math.PI * 0.15, Math.PI * 1.15, 16),
        -s * 0.09,
        -d * 0.3,
        s * 0.09,
        -d * 0.3,
      ],
      'soft',
    ),
    E(0, d * 0.22, s * 0.22, d * 0.22, 'mid'),
    ...slotsX(0, d * 0.22, s * 0.3, d * 0.26, 4),
    RC(s * 0.06, -d * 0.36, s * 0.3, d * 0.08, 'strong', s * 0.02, 0),
    C(s * 0.22, -d * 0.36, s * 0.05, 'bg', TH),
  ];
};
// ---------------------------------------------------------------- boundary
const beta91a: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    P(arc(0, -d * 0.2, s * 0.46, d * 0.66, 0, Math.PI, 20), 'soft'),
    E(0, d * 0.12, s * 0.16, d * 0.1, 'mid'),
    ...slotsX(0, d * 0.12, s * 0.16, d * 0.1, 3),
    RC(0, -d * 0.2, s * 0.92, d * 0.04, 'strong', 0, 0),
    L(0, -d * 0.22, 0, -d * 0.48, 1.3),
  ];
};
const pcc160: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    RC(0, d * 0.04, s * 0.8, d * 0.74, 'soft', s * 0.03),
    RC(0, d * 0.04, s * 0.68, d * 0.62, 'none', s * 0.02, TH * 0.5),
    RC(0, d * 0.3, s * 0.3, d * 0.1, 'mid', s * 0.02),
    C(0, d * 0.3, s * 0.03, 'solid', 0),
    L(0, -d * 0.33, 0, -d * 0.48, 1.3),
    RC(0, -d * 0.3, s * 0.1, d * 0.06, 'strong', 0, 0),
  ];
};
// ---------------------------------------------------------------- clip e miniature
/** morsetto da bordo tamburo (vista dall'alto) */
const rimClamp = (cx: number, cy: number, s: number): Prim[] => [
  P(
    [
      cx - s * 0.14,
      cy - s * 0.06,
      cx + s * 0.14,
      cy - s * 0.06,
      cx + s * 0.14,
      cy + s * 0.08,
      cx - s * 0.14,
      cy + s * 0.08,
    ],
    'strong',
    true,
    0,
  ),
  L(cx - s * 0.16, cy + s * 0.08, cx - s * 0.16, cy + s * 0.16, 1.4),
  L(cx + s * 0.16, cy + s * 0.08, cx + s * 0.16, cy + s * 0.16, 1.4),
  C(cx, cy - s * 0.12, s * 0.04, 'mid', TH),
];
const e604: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // barilotto corto con clip integrata a ganascia
  return [
    ...rimClamp(0, -d * 0.32, s),
    L(0, -d * 0.2, 0, -d * 0.05, 1.6),
    RC(0, d * 0.16, s * 0.3, d * 0.4, 'soft', s * 0.08),
    RC(0, d * 0.3, s * 0.3, d * 0.16, 'mid', s * 0.06),
    ...slotsX(0, d * 0.3, s * 0.22, d * 0.12, 3),
    C(0, d * 0.02, s * 0.05, 'strong', 0),
  ];
};
const e904: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // capsula cardioide su snodo inclinato, clip con vite
  return [
    ...rimClamp(-s * 0.1, -d * 0.32, s),
    L(-s * 0.1, -d * 0.2, s * 0.02, d * 0.0, 1.8),
    C(s * 0.02, d * 0.0, s * 0.05, 'strong', 0),
    P([-s * 0.08, d * 0.02, s * 0.12, -d * 0.02, s * 0.26, d * 0.38, s * 0.04, d * 0.44], 'soft'),
    P([s * 0.05, d * 0.3, s * 0.22, d * 0.26, s * 0.27, d * 0.4, s * 0.06, d * 0.46], 'mid'),
  ];
};
const dpa4099: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // collo di cigno lungo e capsula minuscola, morsetto piatto
  return [
    RC(0, -d * 0.38, s * 0.36, d * 0.14, 'soft', s * 0.03),
    RC(0, -d * 0.38, s * 0.24, d * 0.05, 'strong', 0, 0),
    ...goose(qbez(0, -d * 0.31, -s * 0.36, d * 0.1, 0, d * 0.36, 12)),
    RC(0, d * 0.41, s * 0.08, d * 0.1, 'mid', s * 0.03),
    C(0, d * 0.46, s * 0.03, 'solid', 0),
  ];
};
const beta98: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    ...rimClamp(0, -d * 0.34, s * 0.9),
    ...goose([0, -d * 0.24, 0, -d * 0.04, s * 0.18, d * 0.18]),
    P([s * 0.12, d * 0.14, s * 0.24, d * 0.2, s * 0.2, d * 0.32, s * 0.08, d * 0.26], 'mid'),
    C(s * 0.16, d * 0.25, s * 0.025, 'solid', 0),
  ];
};
const e908: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // collo d'oca corto, morsetto ad anello per la campana
  return [
    PL(arc(0, -d * 0.24, s * 0.4, d * 0.2, Math.PI * 1.1, Math.PI * 1.9, 12), 2.4),
    RC(0, -d * 0.4, s * 0.22, d * 0.1, 'strong', s * 0.03, 0),
    ...goose(qbez(0, -d * 0.36, s * 0.22, d * 0.0, 0, d * 0.32, 10)),
    RC(0, d * 0.38, s * 0.12, d * 0.14, 'mid', s * 0.04),
    L(-s * 0.04, d * 0.42, s * 0.04, d * 0.42, TH * 0.5),
  ];
};
const atm350: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // clip a molla a pinza e collo d'oca
  return [
    P([-s * 0.22, -d * 0.46, -s * 0.04, -d * 0.24, s * 0.04, -d * 0.24, s * 0.22, -d * 0.46], 'none', false, 2),
    RC(0, -d * 0.2, s * 0.2, d * 0.1, 'soft', s * 0.03),
    C(0, -d * 0.2, s * 0.03, 'solid', 0),
    ...goose(qbez(0, -d * 0.15, -s * 0.24, d * 0.15, s * 0.0, d * 0.34, 10)),
    RC(0, d * 0.4, s * 0.1, d * 0.12, 'mid', s * 0.05),
  ];
};
const beta56a: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // corpo compatto con morsetto a snodo integrato e manopola
  return [
    RC(0, -d * 0.34, s * 0.44, d * 0.16, 'strong', s * 0.04, 0),
    knob(s * 0.28, -d * 0.34, s * 0.07),
    RC(0, -d * 0.18, s * 0.12, d * 0.2, 'soft', 0),
    P([-s * 0.15, -d * 0.08, s * 0.15, -d * 0.08, s * 0.12, d * 0.16, -s * 0.12, d * 0.16], 'soft'),
    E(0, d * 0.28, s * 0.2, d * 0.16, 'mid'),
    L(-s * 0.15, d * 0.28, s * 0.15, d * 0.28, TH * 0.5),
    L(0, d * 0.16, 0, d * 0.4, TH * 0.5),
  ];
};
// ---------------------------------------------------------------- lavalier, headset
const dpa4061: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    cable([0, -d * 0.2, s * 0.06, -d * 0.32, -s * 0.06, -d * 0.4, 0, -d * 0.48], TH),
    RC(0, -d * 0.16, s * 0.07, d * 0.08, 'strong', s * 0.02, 0),
    RC(0, d * 0.05, s * 0.12, d * 0.34, 'soft', s * 0.05),
    RC(0, d * 0.26, s * 0.12, d * 0.08, 'mid', s * 0.05),
    C(0, d * 0.29, s * 0.025, 'solid', 0),
  ];
};
const b6: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    cable(qbez(0, d * 0.1, s * 0.3, -d * 0.2, -s * 0.05, -d * 0.48, 10), TH * 0.8),
    C(0, d * 0.16, s * 0.07, 'mid'),
    C(0, d * 0.16, s * 0.025, 'solid', 0),
    E(0, d * 0.16, s * 0.16, d * 0.16, 'none', TH * 0.4),
  ];
};
const mke2: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // capsula con clip a coccodrillo
  return [
    cable([0, -d * 0.04, -s * 0.12, -d * 0.24, s * 0.1, -d * 0.36, 0, -d * 0.48], TH),
    P([-s * 0.18, -d * 0.12, s * 0.18, -d * 0.12, s * 0.1, d * 0.06, -s * 0.1, d * 0.06], 'strong', true, 0),
    RC(0, d * 0.2, s * 0.14, d * 0.2, 'soft', s * 0.05),
    RC(0, d * 0.28, s * 0.14, d * 0.06, 'mid', s * 0.03),
  ];
};
/** trasmettitore bodypack */
const bodypack = (cx: number, cy: number, bw: number, bh: number, s: number): Prim[] => [
  RC(cx, cy, bw, bh, 'soft', s * 0.04),
  RC(cx, cy + bh * 0.12, bw * 0.6, bh * 0.28, 'strong', s * 0.02, 0),
  C(cx - bw * 0.25, cy - bh * 0.3, s * 0.025, 'solid', 0),
  ...whip(cx + bw * 0.3, cy - bh / 2, cx + bw * 0.3, cy - bh / 2 - s * 0.2, s * 0.03),
];
const wlLav: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    ...bodypack(-s * 0.14, -d * 0.04, s * 0.4, d * 0.48, s),
    cable(qbez(-s * 0.14, d * 0.2, s * 0.3, d * 0.2, s * 0.28, d * 0.38, 8), TH),
    C(s * 0.28, d * 0.42, s * 0.06, 'mid'),
    C(s * 0.28, d * 0.42, s * 0.02, 'solid', 0),
  ];
};
/** archetto: fascia sopra la testa, auricolari, braccetto fino alla bocca (+y) */
const headband = (s: number, d: number, cy: number): Prim[] => [
  PL(arc(0, cy, s * 0.3, s * 0.3, Math.PI * 0.95, Math.PI * 2.05, 18), 1.6),
  RC(-s * 0.3, cy, s * 0.07, s * 0.12, 'mid', s * 0.03),
  RC(s * 0.3, cy, s * 0.07, s * 0.12, 'mid', s * 0.03),
  PL(qbez(s * 0.3, cy + s * 0.04, s * 0.24, cy + s * 0.34, s * 0.02, cy + s * 0.38), 1.1),
  C(0, Math.min(d * 0.47, cy + s * 0.38), s * 0.04, 'solid', 0),
];
const dpa4088: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [E(0, -d * 0.02, s * 0.25, s * 0.26, 'soft', 0), ...headband(s, d, -d * 0.02)];
};
const wlHeadset: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    ...headband(s * 0.72, d, d * 0.14),
    ...bodypack(-s * 0.26, -d * 0.28, s * 0.28, d * 0.3, s * 0.7),
    cable(qbez(-s * 0.12, -d * 0.28, s * 0.26, -d * 0.24, s * 0.22, d * 0.1, 8), 1.1),
  ];
};
const mkh416: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // tubo lungo con fessure laterali
  const out: Prim[] = [
    RC(0, 0, s * 0.11, d * 0.94, 'soft', s * 0.05),
    RC(0, d * 0.2, s * 0.11, d * 0.5, 'mid', s * 0.05),
  ];
  for (let i = 0; i < 6; i++) out.push(RC(0, d * (0.0 + i * 0.075), s * 0.05, d * 0.04, 'bg', s * 0.01, 0));
  out.push(RC(0, -d * 0.45, s * 0.09, d * 0.04, 'strong', 0, 0));
  return out;
};
const mx412: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // base da tavolo con pulsante e LED, collo d'oca
  return [
    RC(0, -d * 0.3, s * 0.56, d * 0.3, 'soft', s * 0.06),
    RC(s * 0.12, -d * 0.3, s * 0.18, d * 0.14, 'strong', s * 0.03, 0),
    C(-s * 0.16, -d * 0.36, s * 0.03, 'solid', 0),
    ...goose(qbez(-s * 0.08, -d * 0.18, -s * 0.24, d * 0.18, s * 0.02, d * 0.34, 12)),
    RC(0, d * 0.4, s * 0.1, d * 0.14, 'mid', s * 0.05),
    RC(0, d * 0.32, s * 0.12, d * 0.03, 'solid', 0, 0),
  ];
};
const ecm8000: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // misura: ago lungo e sottile, punta ancora più sottile
  return [
    P(
      [
        -s * 0.06,
        -d * 0.44,
        s * 0.06,
        -d * 0.44,
        s * 0.05,
        d * 0.06,
        s * 0.025,
        d * 0.18,
        -s * 0.025,
        d * 0.18,
        -s * 0.05,
        d * 0.06,
      ],
      'soft',
    ),
    RC(0, d * 0.31, s * 0.035, d * 0.26, 'mid', s * 0.015),
    C(0, d * 0.45, s * 0.022, 'solid', 0),
    RC(0, -d * 0.12, s * 0.12, d * 0.03, 'strong', 0, 0),
    RC(0, -d * 0.46, s * 0.1, d * 0.04, 'strong', 0, 0),
  ];
};
const wlHandheld: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // palmare radio: griglia, display, coda col vano pile e antenna corta
  return [
    P([-s * 0.13, d * 0.14, s * 0.13, d * 0.14, s * 0.09, -d * 0.3, -s * 0.09, -d * 0.3], 'soft'),
    RC(0, -d * 0.38, s * 0.2, d * 0.18, 'mid', s * 0.05),
    RC(0, -d * 0.38, s * 0.2, d * 0.03, 'strong', 0, 0),
    RC(0, -d * 0.12, s * 0.1, d * 0.08, 'bg', s * 0.01, TH),
    C(0, d * 0.02, s * 0.03, 'solid', 0),
    E(0, d * 0.3, s * 0.21, d * 0.18, 'mid'),
    L(-s * 0.15, d * 0.3, s * 0.15, d * 0.3, TH * 0.6),
    L(0, d * 0.16, 0, d * 0.44, TH * 0.6),
  ];
};
const wlInstrument: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // bodypack con cavo jack verso lo strumento
  return [
    ...bodypack(-s * 0.08, -d * 0.06, s * 0.5, d * 0.56, s),
    cable(qbez(-s * 0.08, d * 0.22, -s * 0.1, d * 0.4, s * 0.26, d * 0.38, 8), 1.2),
    RC(s * 0.32, d * 0.38, s * 0.16, d * 0.07, 'strong', s * 0.02, 0),
    C(s * 0.42, d * 0.38, s * 0.02, 'mid', 0),
  ];
};
const ambientPair: GlyphFn = (w, d) => {
  const s = mn(w / 2, d);
  const out: Prim[] = [];
  for (const sx of [-1, 1]) {
    const cx = (sx * w) / 4;
    out.push(...tripod(cx, -d * 0.1, s * 0.36, -Math.PI / 2), C(cx, -d * 0.1, s * 0.07, 'strong', 0));
    // microfono a matita puntato verso l'esterno e il pubblico
    const a = Math.PI / 2 - sx * 0.5;
    const tx = cx + Math.cos(a) * s * 0.52;
    const ty = -d * 0.1 + Math.sin(a) * s * 0.52;
    out.push(L(cx, -d * 0.1, tx, ty, 2.6), C(tx, ty, s * 0.05, 'mid'));
  }
  out.push(L(-w / 4, -d * 0.1, w / 4, -d * 0.1, TH, true));
  return out;
};
const rxRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // rack con 4 ricevitori a mezzo rack (2 per U) e antenne sul fronte
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(R(-w / 2, -d / 2, w * 0.08, d, 'strong', 0, 0), R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', 0, 0));
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const x = -w * 0.42 + i * w * 0.43;
      const y = -d * 0.34 + j * d * 0.34;
      out.push(R(x + w * 0.01, y, w * 0.4, d * 0.28, 'mid', s * 0.02, TH));
      out.push(RC(x + w * 0.14, y + d * 0.14, w * 0.18, d * 0.12, 'strong', 0, 0));
      for (let k = 0; k < 3; k++)
        out.push(RC(x + w * 0.28 + k * w * 0.03, y + d * 0.14, w * 0.018, d * 0.14, 'solid', 0, 0));
    }
  out.push(
    ...whip(-w * 0.3, d * 0.36, -w * 0.42, d * 0.5, s * 0.03),
    ...whip(w * 0.3, d * 0.36, w * 0.42, d * 0.5, s * 0.03),
  );
  out.push(R(-w * 0.42, d * 0.32, w * 0.84, d * 0.06, 'strong', 0, 0));
  return out;
};
const antennaDist: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // unità 1U con due antenne a stilo sul fronte e uscite BNC in fila
  const out: Prim[] = [R(-w / 2, -d * 0.3, w, d * 0.6, 'soft', s * 0.04)];
  out.push(R(-w / 2, d * 0.18, w, d * 0.12, 'mid', 0, TH));
  for (let i = 0; i < 5; i++) out.push(C(-w * 0.12 + i * w * 0.07, d * 0.24, s * 0.03, 'bg', TH * 0.6));
  out.push(
    ...whip(-w * 0.38, d * 0.3, -w * 0.46, d * 0.48, s * 0.035),
    ...whip(w * 0.38, d * 0.3, w * 0.46, d * 0.48, s * 0.035),
  );
  out.push(C(-w * 0.3, d * 0.24, s * 0.025, 'solid', 0));
  out.push(...slotsY(0, -d * 0.06, w * 0.5, d * 0.2, 8));
  return out;
};
const antennaPaddle: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // log-periodica a pinna: elementi a lisca di pesce che si accorciano verso il pubblico
  const out: Prim[] = [P([-w * 0.42, -d * 0.24, w * 0.42, -d * 0.24, w * 0.06, d * 0.44, -w * 0.06, d * 0.44], 'soft')];
  out.push(L(0, -d * 0.24, 0, d * 0.44, 1.4));
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const y = -d * 0.16 + t * d * 0.54;
    const hw = w * (0.36 - t * 0.28);
    out.push(L(-hw, y, hw, y, TH));
  }
  out.push(RC(0, -d * 0.34, w * 0.14, d * 0.16, 'strong', s * 0.02, 0), L(0, -d * 0.42, 0, -d * 0.5, 1.3));
  return out;
};

// ================================================================== aste
/** clip con microfono puntato verso +y */
const micHead = (cx: number, cy: number, s: number, ang = Math.PI / 2): Prim[] => {
  const tx = cx + Math.cos(ang) * s;
  const ty = cy + Math.sin(ang) * s;
  return [L(cx, cy, tx, ty, 2.4), C(tx, ty, s * 0.32, 'mid', TH)];
};
const standRound: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    C(0, 0, s * 0.42, 'soft'),
    C(0, 0, s * 0.34, 'none', TH * 0.5),
    C(0, 0, s * 0.07, 'strong', TH),
    RC(0, s * 0.1, s * 0.05, s * 0.08, 'mid', 0, TH),
    C(0, 0, s * 0.025, 'bg', 0),
  ];
};
const standDesk: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // base pesante piccola, gommini, asta corta col fermo
  return [
    C(0, 0, s * 0.26, 'mid'),
    C(0, 0, s * 0.2, 'soft', TH * 0.5),
    ...[0, 1, 2].map((i) =>
      C(Math.cos(i * 2.09 - 1.57) * s * 0.22, Math.sin(i * 2.09 - 1.57) * s * 0.22, s * 0.025, 'solid', 0),
    ),
    C(0, 0, s * 0.06, 'strong', 0),
    L(0, 0, 0, s * 0.3, 1.6),
    RC(0, s * 0.3, s * 0.09, s * 0.04, 'strong', 0, 0),
  ];
};
const standTripodStraight: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    ...tripod(0, 0, s * 0.44, -Math.PI / 2),
    C(0, 0, s * 0.08, 'strong', TH),
    C(0, 0, s * 0.035, 'bg', 0),
    RC(0, s * 0.1, s * 0.05, s * 0.08, 'mid', 0, TH),
  ];
};
/** giraffa: k = lunghezza braccio, cw = contrappeso */
const boomStand =
  (k: number, legs: number, cw: boolean): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const hx = -w * 0.12;
    const hy = -d * 0.12;
    const ax = hx + (w * 0.5 - hx) * k;
    const ay = hy + (d * 0.48 - hy) * k;
    const bx = hx - (ax - hx) * 0.36;
    const by = hy - (ay - hy) * 0.36;
    const out: Prim[] = [...tripod(hx, hy, s * legs, -Math.PI / 2), L(bx, by, ax, ay, 1.3)];
    if (cw) out.push(C(bx, by, s * 0.08, 'solid', 0));
    else out.push(RC(bx, by, s * 0.05, s * 0.05, 'strong', 0, 0));
    out.push(C(hx, hy, s * 0.07, 'strong', TH), C(hx, hy, s * 0.03, 'bg', 0));
    out.push(C(ax, ay, s * 0.05, 'mid', TH));
    return out;
  };
const kickStand: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // bassa: treppiede basso, braccio corto, microfono da cassa
  return [
    ...tripod(0, -d * 0.18, s * 0.26, -Math.PI / 2),
    C(0, -d * 0.18, s * 0.05, 'strong', TH),
    L(0, -d * 0.18, 0, d * 0.22, 1.3),
    E(0, d * 0.3, s * 0.12, s * 0.12, 'mid', TH),
    RC(0, -d * 0.18, s * 0.18, s * 0.04, 'strong', 0, 0),
  ];
};
const standClip: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // morsetto da bordo: ganascia a C, vite e snodo
  return [
    P(
      [
        -w * 0.36,
        -d * 0.36,
        w * 0.36,
        -d * 0.36,
        w * 0.36,
        d * 0.06,
        w * 0.16,
        d * 0.06,
        w * 0.16,
        -d * 0.18,
        -w * 0.16,
        -d * 0.18,
        -w * 0.16,
        d * 0.06,
        -w * 0.36,
        d * 0.06,
      ],
      'soft',
    ),
    RC(0, d * 0.14, s * 0.16, s * 0.12, 'strong', 0, 0),
    L(0, d * 0.2, 0, d * 0.44, 1.6),
    C(0, d * 0.44, s * 0.06, 'mid', TH),
    C(0, -d * 0.28, s * 0.06, 'bg', TH),
  ];
};
const stereoBar: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // barra con due microfoni in XY verso il pubblico
  const out: Prim[] = [RC(0, -d * 0.12, w * 0.92, s * 0.12, 'soft', s * 0.06), C(0, -d * 0.12, s * 0.07, 'strong', 0)];
  for (let i = 0; i < 4; i++)
    out.push(L(-w * 0.36 + i * w * 0.24, -d * 0.16, -w * 0.36 + i * w * 0.24, -d * 0.08, TH * 0.5));
  for (const sx of [-1, 1]) {
    const cx = sx * w * 0.1;
    out.push(L(cx, -d * 0.12, cx + sx * w * 0.22, d * 0.36, 3), C(cx + sx * w * 0.22, d * 0.38, s * 0.05, 'mid', TH));
  }
  return out;
};
const speakerPole: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // palo telescopico con ghiera e perno a cappello
  return [
    C(0, 0, s * 0.26, 'soft'),
    C(0, 0, s * 0.18, 'none', TH * 0.5),
    C(0, 0, s * 0.1, 'mid', TH),
    C(0, 0, s * 0.045, 'strong', 0),
    RC(s * 0.3, 0, s * 0.2, s * 0.05, 'strong', s * 0.02, 0),
    C(s * 0.42, 0, s * 0.045, 'solid', 0),
  ];
};
const measureMic: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // treppiede con microfono di misura puntato verso il palco (-y)... qui verso l'alto: punta sottile al centro
  return [
    ...tripod(0, 0, s * 0.44, Math.PI / 2),
    C(0, 0, s * 0.07, 'strong', TH),
    P([-s * 0.03, 0, s * 0.03, 0, s * 0.015, -s * 0.42, -s * 0.015, -s * 0.42], 'mid', true, TH),
    C(0, -s * 0.44, s * 0.025, 'solid', 0),
    PL(arc(0, -s * 0.44, s * 0.12, s * 0.12, Math.PI * 1.25, Math.PI * 1.75, 6), TH),
  ];
};

// ================================================================== voci
const voxLead: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    C(0, -d * 0.08, s * 0.32, 'soft'),
    C(0, -d * 0.08, s * 0.26, 'none', TH * 0.5),
    C(0, -d * 0.08, s * 0.05, 'strong', TH),
    P([-s * 0.04, -d * 0.04, s * 0.04, -d * 0.04, s * 0.06, d * 0.26, -s * 0.06, d * 0.26], 'mid', true, TH),
    C(0, d * 0.34, s * 0.1, 'mid', TH),
    L(-s * 0.07, d * 0.34, s * 0.07, d * 0.34, TH * 0.5),
  ];
};
const voxLeadWl: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    C(0, -d * 0.08, s * 0.32, 'soft'),
    C(0, -d * 0.08, s * 0.26, 'none', TH * 0.5),
    C(0, -d * 0.08, s * 0.05, 'strong', TH),
    RC(0, -d * 0.04, s * 0.1, s * 0.06, 'strong', 0, 0),
    P([-s * 0.05, -d * 0.0, s * 0.05, -d * 0.0, s * 0.06, d * 0.26, -s * 0.06, d * 0.26], 'mid', true, TH),
    RC(0, -d * 0.0, s * 0.1, d * 0.06, 'solid', 0, 0),
    C(0, d * 0.34, s * 0.1, 'mid', TH),
    PL(arc(0, d * 0.34, s * 0.16, s * 0.16, Math.PI * 0.25, Math.PI * 0.75, 8), TH),
    PL(arc(0, d * 0.34, s * 0.22, s * 0.22, Math.PI * 0.3, Math.PI * 0.7, 8), TH),
  ];
};
const voxBack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  const hx = -w * 0.16;
  const hy = -d * 0.2;
  return [
    ...tripod(hx, hy, s * 0.3, -Math.PI / 2),
    C(hx, hy, s * 0.06, 'strong', TH),
    L(hx - w * 0.14, hy - d * 0.08, w * 0.12, d * 0.22, 1.3),
    C(hx - w * 0.14, hy - d * 0.08, s * 0.05, 'solid', 0),
    ...micHead(w * 0.12, d * 0.22, s * 0.16, 1.1),
  ];
};
const voxTalkback: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // asta tonda e mic col pulsante di parola (on/off)
  return [
    C(0, -d * 0.1, s * 0.3, 'soft'),
    C(0, -d * 0.1, s * 0.05, 'strong', TH),
    P([-s * 0.06, -d * 0.04, s * 0.06, -d * 0.04, s * 0.05, d * 0.24, -s * 0.05, d * 0.24], 'mid', true, TH),
    RC(0, d * 0.08, s * 0.16, d * 0.1, 'solid', s * 0.03, 0),
    C(0, d * 0.08, s * 0.03, 'bg', 0),
    C(0, d * 0.33, s * 0.1, 'mid', TH),
  ];
};
const voxSpeech: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // leggio inclinato visto dall'alto con collo d'oca verso chi parla (-y) e fogli
  return [
    P([-w * 0.46, -d * 0.1, w * 0.46, -d * 0.1, w * 0.4, d * 0.46, -w * 0.4, d * 0.46], 'soft'),
    RC(0, -d * 0.08, w * 0.92, d * 0.06, 'mid', 0, TH),
    RC(-w * 0.08, d * 0.2, w * 0.36, d * 0.3, 'bg', s * 0.01, TH * 0.6),
    ...goose(qbez(w * 0.26, -d * 0.1, w * 0.3, -d * 0.36, w * 0.06, -d * 0.4)),
    C(w * 0.04, -d * 0.42, s * 0.05, 'mid', TH),
    C(w * 0.26, -d * 0.08, s * 0.04, 'solid', 0),
  ];
};
const head = (cx: number, cy: number, r: number): Prim[] => [
  C(cx, cy, r, 'mid'),
  P([cx - r * 0.3, cy + r * 0.9, cx, cy + r * 1.35, cx + r * 0.3, cy + r * 0.9], 'solid', true, 0),
];
const choirRow: GlyphFn = (w, d) => {
  const n = 4;
  const cw = w / n;
  const s = Math.min(cw, d);
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', s * 0.1, TH)];
  out.push(L(-w * 0.46, -d * 0.36, w * 0.46, -d * 0.36, TH, true));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + cw * (i + 0.5);
    out.push(RC(x, -d * 0.04, cw * 0.82, d * 0.38, 'soft', d * 0.19), ...head(x, -d * 0.06, s * 0.17));
    out.push(C(x, d * 0.36, s * 0.06, 'strong', 0), L(x, d * 0.36, x, d * 0.2, 1.2));
  }
  return out;
};
const choirRiser: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // tre gradoni a ventaglio, il più alto sul fondo, teste sui gradini
  const out: Prim[] = [];
  const tones: Fill[] = ['strong', 'mid', 'soft'];
  for (let i = 0; i < 3; i++) {
    const y0 = -d / 2 + (d * i) / 3;
    const inset = w * 0.06 * (2 - i);
    out.push(
      P(
        [
          -w / 2 + inset * 0.6,
          y0,
          w / 2 - inset * 0.6,
          y0,
          w / 2 - inset * 0.3,
          y0 + d / 3,
          -w / 2 + inset * 0.3,
          y0 + d / 3,
        ],
        tones[i],
        true,
        TH,
      ),
    );
  }
  for (let i = 0; i < 3; i++) {
    const y = -d / 2 + (d * (i + 0.5)) / 3;
    const n = 6 - (2 - i);
    for (let k = 0; k < n; k++) out.push(C(-w * 0.38 + (w * 0.76 * (k + 0.5)) / n, y, s * 0.06, 'bg', TH));
  }
  return out;
};
const beatbox: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // asta treppiede e mic stretto a coppa dalle mani
  return [
    ...tripod(0, -d * 0.12, s * 0.34, -Math.PI / 2),
    C(0, -d * 0.12, s * 0.06, 'strong', TH),
    P([-s * 0.04, -d * 0.12, s * 0.04, -d * 0.12, s * 0.05, d * 0.2, -s * 0.05, d * 0.2], 'soft', true, TH),
    C(0, d * 0.28, s * 0.09, 'mid', TH),
    PL(arc(0, d * 0.28, s * 0.16, s * 0.16, -Math.PI * 0.15, Math.PI * 0.65, 10), 2.6),
    PL(arc(0, d * 0.28, s * 0.16, s * 0.16, Math.PI * 0.85, Math.PI * 1.25, 8), 2.6),
  ];
};

// ================================================================== segnale
const diBox =
  (kind: 'passive' | 'active' | 'stereo' | 'laptop'): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.12)];
    if (kind === 'passive') {
      out.push(R(-w / 2, -d / 2, w, d * 0.18, 'mid', s * 0.1, TH));
      out.push(...port(-w * 0.2, -d * 0.4, s * 0.07), ...port(w * 0.2, -d * 0.4, s * 0.07));
      out.push(R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.1, TH), ...port(0, d * 0.41, s * 0.08));
      // trasformatore
      for (const sx of [-1, 1])
        for (let i = 0; i < 3; i++)
          out.push(C(sx * w * 0.07, -d * 0.12 + i * d * 0.12, s * 0.065, i % 2 ? 'strong' : 'mid', 0));
      out.push(RC(0, 0, s * 0.02, d * 0.36, 'solid', 0, 0));
      out.push(
        RC(w * 0.32, 0, w * 0.1, d * 0.2, 'strong', s * 0.02, 0),
        RC(-w * 0.32, 0, w * 0.1, d * 0.2, 'strong', s * 0.02, 0),
      );
    } else if (kind === 'active') {
      out.push(R(-w / 2, -d / 2, w, d * 0.18, 'mid', s * 0.1, TH));
      out.push(...port(-w * 0.2, -d * 0.4, s * 0.07), ...port(w * 0.2, -d * 0.4, s * 0.07));
      out.push(R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.1, TH), ...port(-w * 0.15, d * 0.41, s * 0.08));
      // vano pila e LED
      out.push(
        RC(-w * 0.06, 0, w * 0.46, d * 0.3, 'strong', s * 0.03, 0),
        RC(-w * 0.06, 0, w * 0.3, d * 0.14, 'bg', s * 0.02, 0),
      );
      out.push(C(w * 0.32, -d * 0.12, s * 0.05, 'solid', 0), C(w * 0.25, d * 0.41, s * 0.05, 'solid', 0));
      out.push(RC(w * 0.32, d * 0.14, w * 0.1, d * 0.14, 'bg', s * 0.02, TH));
    } else if (kind === 'stereo') {
      out.push(R(-w / 2, -d / 2, w, d * 0.2, 'mid', s * 0.1, TH), R(-w / 2, d * 0.3, w, d * 0.2, 'mid', s * 0.1, TH));
      for (const sx of [-1, 1]) {
        out.push(...port(sx * w * 0.25, -d * 0.4, s * 0.07), ...port(sx * w * 0.25, d * 0.4, s * 0.08));
        for (let i = 0; i < 3; i++)
          out.push(C(sx * w * 0.25, -d * 0.1 + i * d * 0.1, s * 0.055, i % 2 ? 'strong' : 'mid', 0));
      }
      out.push(RC(0, 0, s * 0.03, d * 0.5, 'solid', 0, 0));
    } else {
      // laptop/USB: minijack e USB sul retro, due XLR sul fronte, isolamento di massa
      out.push(R(-w / 2, -d / 2, w, d * 0.2, 'mid', s * 0.1, TH));
      out.push(RC(-w * 0.18, -d * 0.4, w * 0.18, d * 0.08, 'bg', 0, TH), C(w * 0.2, -d * 0.4, s * 0.05, 'bg', TH));
      out.push(R(-w / 2, d * 0.3, w, d * 0.2, 'mid', s * 0.1, TH));
      out.push(...port(-w * 0.22, d * 0.4, s * 0.08), ...port(w * 0.22, d * 0.4, s * 0.08));
      out.push(
        RC(0, 0, w * 0.34, d * 0.22, 'strong', s * 0.03, 0),
        C(-w * 0.3, 0, s * 0.05, 'bg', TH),
        C(w * 0.3, 0, s * 0.05, 'bg', TH),
      );
    }
    return out;
  };
const diRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // 1U visto dall'alto: fronte con 8 jack in e 8 XLR (+y), retro con le uscite, orecchie
  const out: Prim[] = [R(-w * 0.44, -d / 2, w * 0.88, d, 'soft', s * 0.03)];
  out.push(R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.02, TH));
  for (let i = 0; i < 8; i++) {
    const x = -w * 0.4 + (w * 0.8 * (i + 0.5)) / 8;
    out.push(C(x, d * 0.41, s * 0.03, 'bg', TH * 0.6));
    out.push(...port(x, -d * 0.4, s * 0.035));
    out.push(L(x, -d * 0.3, x, d * 0.28, TH * 0.4));
  }
  for (let i = 0; i < 8; i++) {
    const x = -w * 0.4 + (w * 0.8 * (i + 0.5)) / 8;
    for (let k = 0; k < 2; k++) out.push(C(x + (k - 0.5) * s * 0.04, -d * 0.02, s * 0.018, 'none', TH * 0.5));
  }
  out.push(C(-w * 0.47, d * 0.41, s * 0.015, 'solid', 0), C(w * 0.47, d * 0.41, s * 0.015, 'solid', 0));
  return out;
};
/** stagebox con il numero di ingressi visibile; out = ritorni */
const stagebox =
  (n: number, outs: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    const rows = n <= 8 ? 1 : n <= 16 ? 2 : n <= 32 ? 4 : n <= 48 ? 6 : 8;
    const cols = Math.ceil(n / rows);
    const panel = { x: -w * 0.44, y: -d * 0.38, w: w * 0.88, h: d * (outs > 0 ? 0.56 : 0.66) };
    out.push(R(panel.x, panel.y, panel.w, panel.h, 'mid', s * 0.03, TH));
    const pw = panel.w / cols;
    const ph = panel.h / rows;
    const r = Math.min(pw, ph) * 0.36;
    let k = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols && k < n; i++, k++) {
        const cx = panel.x + pw * (i + 0.5);
        const cy = panel.y + ph * (j + 0.5);
        if (r > s * 0.022) out.push(...port(cx, cy, r));
        else out.push(C(cx, cy, r, 'bg', TH * 0.5));
      }
    if (outs > 0) {
      const y = panel.y + panel.h + d * 0.08;
      for (let i = 0; i < outs; i++)
        out.push(
          C(
            -w * 0.4 + (w * 0.6 * (i + 0.5)) / outs,
            y,
            Math.min(r * 1.1, d * 0.04, (w * 0.6) / outs / 2.6),
            'strong',
            0,
          ),
        );
      out.push(C(w * 0.32, y, Math.min(d * 0.07, s * 0.09), 'solid', TH));
    }
    // maniglie
    out.push(
      RC(-w * 0.5, 0, s * 0.05, d * 0.5, 'strong', s * 0.02, 0),
      RC(w * 0.5, 0, s * 0.05, d * 0.5, 'strong', s * 0.02, 0),
    );
    return out;
  };
const subsnake =
  (n: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    // scatola piccola con N XLR sul fronte e coda di multicavo sul fondo
    const out: Prim[] = [RC(0, d * 0.08, w * 0.9, d * 0.6, 'soft', s * 0.06)];
    const rows = n > 8 ? 2 : 1;
    const cols = Math.ceil(n / rows);
    const pw = (w * 0.8) / cols;
    const ph = (d * 0.44) / rows;
    const r = Math.min(pw, ph) * 0.36;
    let k = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols && k < n; i++, k++)
        out.push(...port(-w * 0.4 + pw * (i + 0.5), d * 0.08 - d * 0.22 + ph * (j + 0.5), r));
    out.push(RC(0, -d * 0.27, w * 0.16, d * 0.08, 'strong', s * 0.02, 0));
    out.push(cable(qbez(0, -d * 0.3, w * 0.2, -d * 0.4, w * 0.44, -d * 0.48), 3));
    return out;
  };
const splitterActive: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // 2 file di uscite, file di LED di presenza, alimentazione doppia
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(...stagebox(16, 0)(w * 0.92, d * 0.3).map((p) => shift(p, 0, -d * 0.28)));
  out.push(...stagebox(16, 0)(w * 0.92, d * 0.3).map((p) => shift(p, 0, d * 0.28)));
  for (let i = 0; i < 16; i++)
    out.push(C(-w * 0.42 + (w * 0.84 * (i + 0.5)) / 16, 0, s * 0.012, i % 4 ? 'mid' : 'solid', 0));
  out.push(RC(w * 0.44, 0, w * 0.06, d * 0.14, 'strong', 0, 0));
  return out;
};
const splitterPassive: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // trasformatori in fila tra ingressi e doppie uscite, nessun LED
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(
    RC(0, -d * 0.36, w * 0.92, d * 0.2, 'mid', s * 0.02, TH),
    RC(0, d * 0.36, w * 0.92, d * 0.2, 'mid', s * 0.02, TH),
  );
  out.push(
    ...xlrRow(-w * 0.44, w * 0.44, -d * 0.36, 12, s * 0.025),
    ...xlrRow(-w * 0.44, w * 0.44, d * 0.36, 12, s * 0.025),
  );
  for (let i = 0; i < 12; i++) {
    const x = -w * 0.44 + (w * 0.88 * (i + 0.5)) / 12;
    out.push(RC(x, 0, (w * 0.88 * 0.6) / 12, d * 0.26, 'strong', s * 0.01, 0));
  }
  return out;
};
const broadcastSplit: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // split con uscite su multipolari (connettori grandi) verso il furgone OB
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(RC(0, -d * 0.3, w * 0.92, d * 0.3, 'mid', s * 0.02, TH));
  out.push(...stagebox(24, 0)(w * 0.9, d * 0.28).map((p) => shift(p, 0, -d * 0.3)));
  for (const x of [-0.3, 0, 0.3])
    out.push(
      C(x * w, d * 0.2, s * 0.12, 'strong', TH),
      C(x * w, d * 0.2, s * 0.07, 'bg', TH),
      C(x * w, d * 0.2, s * 0.025, 'solid', 0),
    );
  out.push(cable(qbez(w * 0.3, d * 0.32, w * 0.4, d * 0.46, w * 0.5, d * 0.46), 3));
  return out;
};
/** sposta una primitiva */
function shift(p: Prim, dx: number, dy: number): Prim {
  switch (p.t) {
    case 'rect':
      return { ...p, x: p.x + dx, y: p.y + dy };
    case 'circle':
    case 'ellipse':
      return { ...p, cx: p.cx + dx, cy: p.cy + dy };
    case 'line':
      return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy };
    case 'poly':
      return { ...p, pts: p.pts.map((v, i) => v + (i % 2 ? dy : dx)) };
    default:
      return { ...p, x: p.x + dx, y: p.y + dy };
  }
}
/** specchia in x */
function mirrorX(p: Prim): Prim {
  switch (p.t) {
    case 'rect':
      return { ...p, x: -p.x - p.w };
    case 'circle':
    case 'ellipse':
      return { ...p, cx: -p.cx };
    case 'line':
      return { ...p, x1: -p.x1, x2: -p.x2 };
    case 'poly':
      return { ...p, pts: p.pts.map((v, i) => (i % 2 ? v : -v)) };
    default:
      return { ...p, x: -p.x };
  }
}
/** ruota attorno all'origine (le rect diventano poligoni) */
function rot(p: Prim, a: number): Prim[] {
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const rp = (x: number, y: number) => [x * c - y * sn, x * sn + y * c];
  switch (p.t) {
    case 'rect': {
      const pts = [p.x, p.y, p.x + p.w, p.y, p.x + p.w, p.y + p.h, p.x, p.y + p.h];
      const out: number[] = [];
      for (let i = 0; i < 8; i += 2) out.push(...rp(pts[i], pts[i + 1]));
      return [{ t: 'poly', pts: out, f: p.f, closed: true, sw: p.sw }];
    }
    case 'circle': {
      const [cx, cy] = rp(p.cx, p.cy);
      return [{ ...p, cx, cy }];
    }
    case 'ellipse': {
      const pts = arc(p.cx, p.cy, p.rx, p.ry, 0, Math.PI * 2, 20);
      const out: number[] = [];
      for (let i = 0; i < pts.length; i += 2) out.push(...rp(pts[i], pts[i + 1]));
      return [{ t: 'poly', pts: out, f: p.f, closed: true, sw: p.sw }];
    }
    case 'line': {
      const [x1, y1] = rp(p.x1, p.y1);
      const [x2, y2] = rp(p.x2, p.y2);
      return [{ ...p, x1, y1, x2, y2 }];
    }
    case 'poly': {
      const out: number[] = [];
      for (let i = 0; i < p.pts.length; i += 2) out.push(...rp(p.pts[i], p.pts[i + 1]));
      return [{ ...p, pts: out }];
    }
    default:
      return [p];
  }
}
const place = (prims: Prim[], dx: number, dy: number, a = 0): Prim[] =>
  prims.flatMap((p) => rot(p, a)).map((p) => shift(p, dx, dy));

const fanout: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // multipolare sul fondo, code a ventaglio che finiscono in XLR
  const out: Prim[] = [
    C(0, -d * 0.36, s * 0.13, 'strong', TH),
    C(0, -d * 0.36, s * 0.07, 'bg', TH),
    RC(0, -d * 0.2, s * 0.1, d * 0.12, 'mid', s * 0.02),
  ];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = -w * 0.42 + t * w * 0.84;
    const y = d * 0.36 - Math.abs(t - 0.5) * d * 0.2;
    out.push(PL(qbez(0, -d * 0.14, x * 0.4, d * 0.05, x, y - d * 0.06, 8), TH));
    out.push(RC(x, y, s * 0.06, d * 0.12, 'soft', s * 0.02, TH));
  }
  return out;
};
const patchPanel: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // pannello rack 1U lungo e sottile: doppia fila di XLR, orecchie con fori
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(R(-w * 0.44, -d * 0.4, w * 0.88, d * 0.8, 'mid', s * 0.03, TH));
  out.push(...xlrRow(-w * 0.44, w * 0.44, -d * 0.18, 16, Math.min(d * 0.16, w * 0.02)));
  out.push(...xlrRow(-w * 0.44, w * 0.44, d * 0.2, 16, Math.min(d * 0.16, w * 0.02)));
  for (const sx of [-1, 1]) out.push(C(sx * w * 0.47, 0, s * 0.08, 'bg', TH));
  return out;
};
const multicoreReel: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // bobina su telaio vista dall'alto: due flange, cavo avvolto tra le flange, manovella, coda col multipolare
  const fx = w * 0.3;
  const out: Prim[] = [
    R(-w * 0.46, -d * 0.4, w * 0.92, d * 0.8, 'none', s * 0.02, 1.4),
    RC(-fx, 0, w * 0.06, d * 0.92, 'mid', s * 0.01),
    RC(fx, 0, w * 0.06, d * 0.92, 'mid', s * 0.01),
    RC(0, 0, fx * 2 - w * 0.06, d * 0.72, 'soft', 0, 0),
  ];
  for (let i = 0; i < 9; i++) {
    const x = -fx + w * 0.06 + ((fx * 2 - w * 0.12) * i) / 8;
    out.push(L(x, -d * 0.36, x, d * 0.36, 1));
  }
  out.push(RC(-w * 0.4, 0, w * 0.12, s * 0.05, 'strong', 0, 0), C(-w * 0.46, 0, s * 0.04, 'solid', 0));
  out.push(cable(qbez(fx * 0.4, d * 0.36, fx * 0.5, d * 0.46, w * 0.2, d * 0.5), 2.4));
  out.push(C(w * 0.2, d * 0.47, s * 0.04, 'strong', 0));
  return out;
};
const networkSwitch: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // fronte con 2 file di prese RJ45 (rettangoli a gradino) e LED
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
    R(-w / 2, d * 0.14, w, d * 0.36, 'mid', s * 0.03, TH),
  ];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 8; i++) {
      const x = -w * 0.42 + (w * 0.6 * (i + 0.5)) / 8;
      const y = d * 0.22 + j * d * 0.16;
      out.push(
        R(x - w * 0.025, y - d * 0.05, w * 0.05, d * 0.1, 'bg', 0, TH * 0.5),
        RC(x, y + d * 0.04, w * 0.02, d * 0.02, 'solid', 0, 0),
      );
    }
  for (let i = 0; i < 2; i++) out.push(RC(w * 0.3 + i * w * 0.08, d * 0.3, w * 0.06, d * 0.14, 'strong', 0, 0));
  out.push(...slotsY(0, -d * 0.2, w * 0.8, d * 0.3, 12));
  return out;
};
const fibreConverter: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // scatoletta: connettore fibra tondo a scatto da un lato, RJ45 dall'altro
  return [
    R(-w / 2, -d * 0.3, w, d * 0.6, 'soft', s * 0.08),
    C(-w * 0.26, d * 0.3, s * 0.16, 'strong', TH),
    C(-w * 0.26, d * 0.3, s * 0.09, 'bg', TH),
    C(-w * 0.26, d * 0.3, s * 0.03, 'solid', 0),
    R(w * 0.12, d * 0.18, w * 0.14, d * 0.12, 'bg', 0, TH),
    R(w * 0.3, d * 0.18, w * 0.14, d * 0.12, 'bg', 0, TH),
    cable(qbez(-w * 0.26, d * 0.46, -w * 0.4, d * 0.5, -w * 0.5, d * 0.44), 1.2),
    ...[0, 1, 2].map((i) => C(-w * 0.1 + i * w * 0.12, -d * 0.1, s * 0.03, i === 0 ? 'solid' : 'mid', 0)),
  ];
};
const clickDistro: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // fila di uscite cuffia con volume ciascuna, XLR d'ingresso sul retro
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.06),
    R(-w / 2, d * 0.04, w, d * 0.46, 'mid', s * 0.04, TH),
  ];
  for (let i = 0; i < 6; i++) {
    const x = -w * 0.4 + (w * 0.8 * (i + 0.5)) / 6;
    out.push(
      knob(x, d * 0.16, s * 0.08),
      L(x, d * 0.1, x, d * 0.16, TH),
      C(x, d * 0.38, s * 0.045, 'bg', TH),
      C(x, d * 0.38, s * 0.015, 'solid', 0),
    );
  }
  out.push(
    ...port(-w * 0.3, -d * 0.28, s * 0.09),
    ...port(-w * 0.1, -d * 0.28, s * 0.09),
    RC(w * 0.26, -d * 0.28, w * 0.2, d * 0.14, 'strong', s * 0.02, 0),
  );
  return out;
};

// ================================================================== monitor
/** spia: trapezio (fronte basso verso il pubblico… qui il pannello inclinato guarda l'artista, -y) */
const wedgeBody = (w: number, d: number, face: number, coax: boolean, two: boolean): Prim[] => {
  const s = mn(w, d);
  const out: Prim[] = [
    P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.44, d / 2, -w * 0.44, d / 2], 'soft'),
    P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.47, -d / 2 + face, -w * 0.47, -d / 2 + face], 'mid', true, TH),
  ];
  const fy = -d / 2 + face / 2;
  if (two) {
    out.push(...coneFlat(-w * 0.24, fy, w * 0.18, face * 0.36), ...coneFlat(w * 0.24, fy, w * 0.18, face * 0.36));
    out.push(RC(0, fy, w * 0.1, face * 0.4, 'strong', s * 0.02, 0));
  } else if (coax) {
    out.push(
      E(0, fy, w * 0.3, face * 0.4, 'bg', TH),
      E(0, fy, w * 0.16, face * 0.22, 'mid', TH),
      E(0, fy, w * 0.06, face * 0.08, 'solid', 0),
    );
  } else {
    out.push(
      ...coneFlat(-w * 0.15, fy, w * 0.24, face * 0.36),
      RC(w * 0.28, fy, w * 0.16, face * 0.42, 'strong', s * 0.03, 0),
    );
  }
  out.push(RC(0, d * 0.34, w * 0.26, d * 0.07, 'bg', d * 0.035, TH));
  return out;
};
const wedge: GlyphFn = (w, d) => wedgeBody(w, d, d * 0.58, true, false);
const wedgeLow: GlyphFn = (w, d) => {
  // basso profilo: pannello lungo e poco inclinato, due coni affiancati
  const s = mn(w, d);
  return [
    ...wedgeBody(w, d, d * 0.78, false, true),
    L(-w * 0.46, -d / 2 + d * 0.78, w * 0.46, -d / 2 + d * 0.78, 1.4),
    C(0, d * 0.42, s * 0.02, 'solid', 0),
  ];
};
const wedgePair: GlyphFn = (w, d) => {
  const ww = w * 0.44;
  const out: Prim[] = [];
  for (const sx of [-1, 1])
    out.push(...place(wedgeBody(ww, d * 0.86, d * 0.5, false, false), sx * w * 0.26, 0, sx * 0.18));
  out.push(cable(qbez(-w * 0.2, d * 0.3, 0, d * 0.48, w * 0.2, d * 0.3), TH));
  return out;
};
const hotspot: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // piccolo monitor da asta: cassettina con cono unico e staffa al tubo
  return [
    RC(0, d * 0.08, w * 0.86, d * 0.7, 'soft', s * 0.08),
    RC(0, -d * 0.18, w * 0.86, d * 0.2, 'mid', s * 0.06, TH),
    ...coneFlat(0, -d * 0.18, w * 0.26, d * 0.08),
    C(0, d * 0.3, s * 0.14, 'strong', TH),
    C(0, d * 0.3, s * 0.06, 'bg', 0),
    RC(0, d * 0.44, s * 0.36, s * 0.06, 'strong', 0, 0),
  ];
};
/** sub + top (top girato verso l'artista o il centro) */
const stackTopSub = (w: number, d: number, a: number, s: number): Prim[] => {
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
    R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.04, TH),
  ];
  out.push(...coneFlat(0, d * 0.41, w * 0.3, d * 0.05));
  const top = P([-w * 0.3, d * 0.2, w * 0.3, d * 0.2, w * 0.22, -d * 0.26, -w * 0.22, -d * 0.26], 'mid', true, TH);
  const face = RC(0, -d * 0.21, w * 0.44, d * 0.08, 'strong', s * 0.02, 0);
  out.push(...place([top, face, ...coneFlat(-w * 0.08, -d * 0.21, w * 0.1, d * 0.025)], 0, 0, a));
  return out;
};
const drumfill: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // sub 18" con top girato verso il batterista (fondo), maniglie laterali
  return [
    ...stackTopSub(w, d, 0, s),
    RC(-w * 0.5, 0, s * 0.04, d * 0.2, 'strong', 0, 0),
    RC(w * 0.5, 0, s * 0.04, d * 0.2, 'strong', 0, 0),
    C(0, 0, s * 0.05, 'solid', 0),
  ];
};
const sidefill =
  (side: -1 | 1): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    // impilato: sub + top inclinato verso il centro palco; freccia di copertura
    const prims: Prim[] = [
      ...stackTopSub(w, d, -0.5, s),
      PL(arc(0, 0, s * 0.4, s * 0.4, -Math.PI * 0.95, -Math.PI * 0.6, 8), 1.2, true),
    ];
    return side > 0 ? prims : prims.map(mirrorX);
  };
const iemPack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // ricevitore a cintura con antenna e auricolari
  return [
    ...bodypack(-w * 0.12, -d * 0.02, w * 0.5, d * 0.66, s),
    PL(qbez(-w * 0.12, d * 0.3, w * 0.0, d * 0.48, w * 0.24, d * 0.3), 1.2),
    PL(qbez(w * 0.24, d * 0.3, w * 0.36, d * 0.16, w * 0.3, d * 0.0), 1.2),
    C(w * 0.3, d * 0.0, s * 0.06, 'mid'),
    C(w * 0.24, d * 0.3, s * 0.06, 'mid'),
  ];
};
const iemWired: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // amplificatore cuffia a cintura: niente antenna, cavo d'ingresso e volume grande
  return [
    RC(-w * 0.1, 0, w * 0.5, d * 0.64, 'soft', s * 0.04),
    knob(-w * 0.1, -d * 0.12, s * 0.12),
    C(-w * 0.1, -d * 0.12, s * 0.03, 'solid', 0),
    ...port(-w * 0.1, d * 0.16, s * 0.07),
    cable(qbez(-w * 0.1, -d * 0.32, -w * 0.3, -d * 0.5, -w * 0.5, -d * 0.42), 1.4),
    PL(qbez(-w * 0.1, d * 0.32, w * 0.1, d * 0.5, w * 0.3, d * 0.3), 1.2),
    C(w * 0.3, d * 0.28, s * 0.06, 'mid'),
    C(w * 0.36, d * 0.08, s * 0.06, 'mid'),
    PL(qbez(w * 0.3, d * 0.28, w * 0.42, d * 0.2, w * 0.36, d * 0.08), 1.2),
  ];
};
const iemTx: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // mezzo rack: display, volume, antenna sul fronte
  return [
    R(-w * 0.46, -d / 2, w * 0.92, d * 0.8, 'soft', s * 0.04),
    R(-w * 0.46, d * 0.16, w * 0.92, d * 0.14, 'mid', 0, TH),
    RC(-w * 0.12, d * 0.23, w * 0.3, d * 0.09, 'strong', 0, 0),
    knob(w * 0.2, d * 0.23, s * 0.05),
    C(-w * 0.38, d * 0.23, s * 0.03, 'solid', 0),
    ...whip(w * 0.36, d * 0.3, w * 0.44, d * 0.48, s * 0.04),
    ...slotsY(0, -d * 0.18, w * 0.6, d * 0.3, 8),
    ...port(-w * 0.3, -d * 0.38, s * 0.05),
    ...port(-w * 0.14, -d * 0.38, s * 0.05),
  ];
};
const iemRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // rack con 4 trasmettitori e combinatore d'antenna con una sola antenna a pinna
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(R(-w / 2, -d / 2, w * 0.08, d, 'strong', 0, 0), R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', 0, 0));
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const x = -w * 0.42 + i * w * 0.43;
      const y = -d * 0.42 + j * d * 0.24;
      out.push(R(x + w * 0.01, y, w * 0.4, d * 0.2, 'mid', s * 0.02, TH));
      out.push(
        RC(x + w * 0.14, y + d * 0.1, w * 0.16, d * 0.08, 'strong', 0, 0),
        knob(x + w * 0.32, y + d * 0.1, s * 0.03),
      );
    }
  out.push(R(-w * 0.41, d * 0.08, w * 0.82, d * 0.16, 'strong', s * 0.02, TH));
  out.push(P([-w * 0.14, d * 0.26, w * 0.14, d * 0.26, w * 0.03, d * 0.5, -w * 0.03, d * 0.5], 'mid', true, TH));
  out.push(L(0, d * 0.26, 0, d * 0.5, TH));
  return out;
};
const personalMixer: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // mixer personale: schermo, griglia di tasti canale, grande volume
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.1),
    RC(-w * 0.1, -d * 0.3, w * 0.6, d * 0.2, 'strong', s * 0.02, TH),
  ];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++)
      out.push(RC(-w * 0.34 + i * w * 0.16, d * 0.02 + j * d * 0.18, w * 0.1, d * 0.1, 'mid', s * 0.02, TH * 0.6));
  out.push(
    knob(w * 0.32, d * 0.12, s * 0.12),
    C(w * 0.32, d * 0.12, s * 0.03, 'solid', 0),
    C(w * 0.36, -d * 0.3, s * 0.05, 'bg', TH),
  );
  return out;
};
const shaker: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // trasduttore tattile: disco con staffa sotto il sedile
  return [
    C(0, 0, s * 0.46, 'none', TH),
    C(0, 0, s * 0.34, 'soft'),
    C(0, 0, s * 0.24, 'mid', TH),
    C(0, 0, s * 0.08, 'strong', 0),
    ...[0, 1, 2].map((i) =>
      C(Math.cos(i * 2.09 + 0.5) * s * 0.29, Math.sin(i * 2.09 + 0.5) * s * 0.29, s * 0.03, 'solid', 0),
    ),
    RC(0, s * 0.42, s * 0.2, s * 0.08, 'strong', s * 0.02, 0),
  ];
};
const headphoneAmp: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // 1U: coppie volume + uscita cuffia, una per canale, più alimentazione
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05), R(-w / 2, d * 0.2, w, d * 0.3, 'mid', s * 0.03, TH)];
  for (let i = 0; i < 4; i++) {
    const x = -w * 0.3 + i * w * 0.18;
    out.push(knob(x - w * 0.04, d * 0.35, s * 0.07), C(x + w * 0.05, d * 0.35, s * 0.04, 'strong', TH * 0.6));
  }
  out.push(C(-w * 0.43, d * 0.35, s * 0.04, 'solid', 0));
  out.push(...port(-w * 0.25, -d * 0.3, s * 0.07), ...port(-w * 0.05, -d * 0.3, s * 0.07));
  out.push(...slotsY(w * 0.26, -d * 0.2, w * 0.3, d * 0.3, 6));
  return out;
};
const monitorWorld: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // zona tratteggiata con banco monitor, rack IEM e spia d'ascolto
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', s * 0.04, TH)];
  out[0] = { ...(out[0] as Prim & { t: 'rect' }), dash: true };
  out.push(...consoleDigital(1, 1)(w * 0.5, d * 0.34).map((p) => shift(p, -w * 0.08, -d * 0.04)));
  out.push(
    R(w * 0.24, -d * 0.36, w * 0.2, d * 0.3, 'mid', s * 0.02, TH),
    ...slotsX(w * 0.34, -d * 0.21, w * 0.16, d * 0.26, 4),
  );
  out.push(...place(wedgeBody(w * 0.2, d * 0.18, d * 0.1, true, false), -w * 0.08, d * 0.3, Math.PI));
  out.push(C(-w * 0.08, d * 0.12, s * 0.06, 'strong', 0));
  return out;
};

// ================================================================== PA
const pointSource: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // trapezio con griglia frontale, guida d'onda a tromba e maniglia sul retro
  return [
    P([-w / 2, d / 2, w / 2, d / 2, w * 0.36, -d / 2, -w * 0.36, -d / 2], 'soft'),
    P([-w / 2, d / 2, w / 2, d / 2, w * 0.47, d * 0.24, -w * 0.47, d * 0.24], 'mid', true, TH),
    P([-w * 0.24, d * 0.22, w * 0.24, d * 0.22, w * 0.06, -d * 0.06, -w * 0.06, -d * 0.06], 'strong', true, 0),
    RC(0, -d * 0.38, w * 0.3, d * 0.06, 'bg', d * 0.03, TH),
    C(0, -d * 0.2, s * 0.03, 'solid', 0),
  ];
};
const columnArray: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // base sub con colonna slanciata innestata al centro
  return [
    RC(0, 0, w * 0.96, d * 0.96, 'soft', s * 0.06),
    RC(0, d * 0.42, w * 0.9, d * 0.1, 'mid', s * 0.02, TH),
    RC(0, d * 0.05, w * 0.34, d * 0.18, 'strong', s * 0.04, TH),
    RC(0, d * 0.11, w * 0.3, d * 0.04, 'bg', 0, 0),
    C(0, -d * 0.3, s * 0.05, 'solid', 0),
  ];
};
const frontfill: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // basso e largo, tirato indietro sul bordo palco, fronte inclinato verso l'alto
  return [
    P([-w / 2, d * 0.3, w / 2, d * 0.3, w * 0.42, -d * 0.36, -w * 0.42, -d * 0.36], 'soft'),
    P([-w / 2, d * 0.3, w / 2, d * 0.3, w * 0.45, d * 0.0, -w * 0.45, d * 0.0], 'mid', true, TH),
    ...coneFlat(-w * 0.18, d * 0.15, w * 0.16, d * 0.08),
    RC(w * 0.2, d * 0.15, w * 0.18, d * 0.08, 'strong', s * 0.02, 0),
    L(-w / 2, d * 0.44, w / 2, d * 0.44, TH, true),
  ];
};
const outfill: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // cassa ruotata verso l'esterno con area di copertura
  return [
    ...place(
      [
        P([-w * 0.38, d * 0.32, w * 0.38, d * 0.32, w * 0.28, -d * 0.32, -w * 0.28, -d * 0.32], 'soft'),
        P([-w * 0.38, d * 0.32, w * 0.38, d * 0.32, w * 0.36, d * 0.12, -w * 0.36, d * 0.12], 'mid', true, TH),
        RC(0, d * 0.22, w * 0.2, d * 0.08, 'strong', 0, 0),
      ],
      0,
      -d * 0.04,
      -0.6,
    ),
    PL(arc(0, 0, s * 0.5, s * 0.5, Math.PI * 0.05, Math.PI * 0.45, 8), TH, true),
  ];
};
const delaySpeaker: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // cassa su palo con onde ritardate (tratteggiate)
  return [
    C(0, -d * 0.18, s * 0.14, 'none', TH),
    P([-w * 0.42, d * 0.12, w * 0.42, d * 0.12, w * 0.3, -d * 0.4, -w * 0.3, -d * 0.4], 'soft'),
    P([-w * 0.42, d * 0.12, w * 0.42, d * 0.12, w * 0.4, -d * 0.04, -w * 0.4, -d * 0.04], 'mid', true, TH),
    C(0, -d * 0.2, s * 0.06, 'strong', 0),
    PL(arc(0, d * 0.1, w * 0.3, d * 0.2, Math.PI * 0.2, Math.PI * 0.8, 8), TH, true),
    PL(arc(0, d * 0.1, w * 0.44, d * 0.34, Math.PI * 0.25, Math.PI * 0.75, 8), TH, true),
  ];
};
const laElement: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // elemento line array: trapezio, guida d'onda centrale, woofer ai lati, rigging dietro
  return [
    P([-w / 2, d / 2, w / 2, d / 2, w * 0.4, -d * 0.4, -w * 0.4, -d * 0.4], 'soft'),
    RC(0, d * 0.05, w * 0.12, d * 0.9, 'strong', w * 0.03, TH),
    ...coneFlat(-w * 0.27, d * 0.36, w * 0.12, d * 0.08),
    ...coneFlat(w * 0.27, d * 0.36, w * 0.12, d * 0.08),
    R(-w * 0.44, -d / 2, s * 0.08, d * 0.14, 'solid', 0, 0),
    R(w * 0.44 - s * 0.08, -d / 2, s * 0.08, d * 0.14, 'solid', 0, 0),
    L(-w * 0.4, -d * 0.4, w * 0.4, -d * 0.4, 1.2),
  ];
};
/** cluster appeso: vista dall'alto del primo elemento + profilo a J con n moduli */
const laHang =
  (n: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [];
    // bumper
    out.push(R(-w * 0.48, -d / 2, w * 0.96, d * 0.12, 'strong', s * 0.02, TH));
    out.push(C(-w * 0.2, -d * 0.44, s * 0.03, 'bg', 0), C(w * 0.2, -d * 0.44, s * 0.03, 'bg', 0));
    // moduli impilati sfalsati (curvatura): ognuno un po' più avanti
    const top = -d * 0.36;
    const h = (d * 0.84) / n;
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      const k = 0.46 - 0.04 * t;
      const y = top + h * i;
      out.push(
        P(
          [-w * k, y, w * k, y, w * (k - 0.02), y + h * 0.92, -w * (k - 0.02), y + h * 0.92],
          i % 2 ? 'mid' : 'soft',
          true,
          TH,
        ),
      );
    }
    out.push(RC(0, top + (d * 0.84) / 2, w * 0.1, d * 0.84, 'strong', w * 0.03, 0));
    return out;
  };
const laGround: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // ground stack: sub di base largo + 4 moduli inclinati sopra, piedini regolabili
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
    R(-w / 2, d * 0.36, w, d * 0.14, 'mid', s * 0.02, TH),
  ];
  for (let i = 0; i < 4; i++) {
    const y = -d * 0.34 + i * d * 0.16;
    out.push(P([-w * 0.42, y, w * 0.42, y, w * 0.4, y + d * 0.14, -w * 0.4, y + d * 0.14], 'mid', true, TH));
  }
  out.push(RC(0, -d * 0.02, w * 0.1, d * 0.62, 'strong', w * 0.03, 0));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.46, sy * d * 0.44, s * 0.04, 'solid', 0));
  return out;
};
const subBox =
  (n: number, flown: boolean): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
      R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.04, TH),
    ];
    for (let i = 0; i < n; i++) out.push(...cone(-w / 2 + (w * (i + 0.5)) / n, -d * 0.04, Math.min(w / n, d) * 0.32));
    // porte reflex
    out.push(
      RC(-w * 0.32, d * 0.41, w * 0.2, d * 0.06, 'strong', 0, 0),
      RC(w * 0.32, d * 0.41, w * 0.2, d * 0.06, 'strong', 0, 0),
    );
    if (flown) {
      for (const sx of [-1, 1]) out.push(R(sx > 0 ? w / 2 - s * 0.1 : -w / 2, -d / 2, s * 0.1, d, 'strong', 0, 0));
      out.push(C(-w * 0.45, -d * 0.4, s * 0.03, 'bg', 0), C(w * 0.45, -d * 0.4, s * 0.03, 'bg', 0));
      out.push(C(-w * 0.45, d * 0.4, s * 0.03, 'bg', 0), C(w * 0.45, d * 0.4, s * 0.03, 'bg', 0));
    } else {
      out.push(
        RC(-w * 0.5, -d * 0.1, s * 0.04, d * 0.2, 'strong', 0, 0),
        RC(w * 0.5, -d * 0.1, s * 0.04, d * 0.2, 'strong', 0, 0),
      );
    }
    return out;
  };
const subCardioid: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // tre sub in fila: quello centrale girato verso il palco
  const out: Prim[] = [];
  const h = d / 3;
  for (let i = 0; i < 3; i++) {
    const y = -d / 2 + h * i;
    const rev = i === 1;
    out.push(R(-w / 2, y, w, h, 'soft', s * 0.04));
    out.push(R(-w / 2, rev ? y : y + h * 0.82, w, h * 0.18, 'mid', s * 0.03, TH));
    out.push(...cone(0, y + h * 0.46, Math.min(w, h) * 0.3));
    out.push(
      P(
        rev
          ? [-w * 0.1, y + h * 0.06, w * 0.1, y + h * 0.06, 0, y - h * 0.02]
          : [-w * 0.1, y + h * 0.94, w * 0.1, y + h * 0.94, 0, y + h * 1.02],
        'solid',
        true,
        0,
      ),
    );
  }
  return out;
};
const pointOnPole: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // sub con palo e top sopra, top più piccolo e centrato
  return [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.05),
    R(-w / 2, d * 0.32, w, d * 0.18, 'mid', s * 0.04, TH),
    RC(-w * 0.3, d * 0.41, w * 0.2, d * 0.05, 'strong', 0, 0),
    RC(w * 0.3, d * 0.41, w * 0.2, d * 0.05, 'strong', 0, 0),
    P([-w * 0.3, d * 0.2, w * 0.3, d * 0.2, w * 0.22, -d * 0.24, -w * 0.22, -d * 0.24], 'mid', true, TH),
    P([-w * 0.3, d * 0.2, w * 0.3, d * 0.2, w * 0.28, d * 0.06, -w * 0.28, d * 0.06], 'strong', true, 0),
    C(0, -d * 0.04, s * 0.06, 'bg', TH),
    C(0, -d * 0.04, s * 0.025, 'solid', 0),
  ];
};
const delayTower: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // torre in americana quadra con zavorre e cluster rivolto al pubblico
  const t = s * 0.3;
  const out: Prim[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) out.push(RC(sx * w * 0.38, sy * d * 0.38, s * 0.18, s * 0.18, 'strong', s * 0.02, 0));
  out.push(
    L(-w * 0.38, -d * 0.38, -t / 2, -t / 2, 1.2),
    L(w * 0.38, -d * 0.38, t / 2, -t / 2, 1.2),
    L(-w * 0.38, d * 0.38, -t / 2, t / 2, 1.2),
    L(w * 0.38, d * 0.38, t / 2, t / 2, 1.2),
  );
  out.push(R(-t / 2, -t / 2, t, t, 'soft', 0, 1.2));
  out.push(L(-t / 2, -t / 2, t / 2, t / 2, TH), L(t / 2, -t / 2, -t / 2, t / 2, TH));
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    out.push(C((x * t) / 2, (y * t) / 2, s * 0.025, 'solid', 0));
  out.push(
    P(
      [-w * 0.2, t / 2 + d * 0.02, w * 0.2, t / 2 + d * 0.02, w * 0.16, t / 2 + d * 0.16, -w * 0.16, t / 2 + d * 0.16],
      'mid',
      true,
      TH,
    ),
  );
  return out;
};
const ampRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // rack di finali: ventole e LED di livello per ogni unità, ruote
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
  out.push(R(-w / 2, -d / 2, w * 0.08, d, 'strong', 0, 0), R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', 0, 0));
  for (let i = 0; i < 4; i++) {
    const y = -d * 0.44 + i * d * 0.22;
    out.push(R(-w * 0.4, y, w * 0.8, d * 0.19, 'mid', s * 0.02, TH));
    for (const sx of [-1, 1])
      out.push(
        C(sx * w * 0.24, y + d * 0.095, Math.min(d * 0.07, w * 0.1), 'bg', TH),
        L(sx * w * 0.24 - w * 0.06, y + d * 0.095, sx * w * 0.24 + w * 0.06, y + d * 0.095, TH * 0.5),
      );
    for (let k = 0; k < 3; k++)
      out.push(RC(-w * 0.03 + k * w * 0.03, y + d * 0.095, w * 0.015, d * 0.1, k < 2 ? 'solid' : 'strong', 0, 0));
  }
  return out;
};
const processorRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // rack corto: unità DSP con display e meter, patch in basso
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
  out.push(R(-w / 2, -d / 2, w * 0.08, d, 'strong', 0, 0), R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', 0, 0));
  for (let i = 0; i < 3; i++) {
    const y = -d * 0.42 + i * d * 0.2;
    out.push(R(-w * 0.4, y, w * 0.8, d * 0.16, 'mid', s * 0.02, TH));
    out.push(RC(-w * 0.18, y + d * 0.08, w * 0.3, d * 0.09, 'strong', 0, 0));
    for (let k = 0; k < 6; k++)
      out.push(RC(w * 0.06 + k * w * 0.045, y + d * 0.08, w * 0.025, d * 0.08, k < 4 ? 'solid' : 'bg', 0, 0));
  }
  out.push(
    R(-w * 0.4, d * 0.22, w * 0.8, d * 0.2, 'mid', s * 0.02, TH),
    ...xlrRow(-w * 0.4, w * 0.4, d * 0.32, 8, s * 0.025),
  );
  return out;
};
const paWing: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // area tratteggiata con sub a terra e line array appeso (proiezione)
  const area = R(-w / 2, -d / 2, w, d, 'none', s * 0.04, TH);
  const out: Prim[] = [{ ...(area as Prim & { t: 'rect' }), dash: true }];
  out.push(...subBox(2, false)(w * 0.7, d * 0.26).map((p) => shift(p, 0, d * 0.26)));
  out.push(...laElement(w * 0.6, d * 0.3).map((p) => shift(p, 0, -d * 0.12)));
  out.push(R(-w * 0.32, -d * 0.4, w * 0.64, d * 0.1, 'none', 0, TH));
  out[out.length - 1] = { ...(out[out.length - 1] as Prim & { t: 'rect' }), dash: true };
  return out;
};
const speakerStand: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // treppiede largo con sicura e palo con perno
  return [
    ...tripod(0, 0, s * 0.46, -Math.PI / 2),
    ...[0, 1, 2].map((i) =>
      L(Math.cos(-Math.PI / 2 + i * 2.094) * s * 0.18, Math.sin(-Math.PI / 2 + i * 2.094) * s * 0.18, 0, 0, TH),
    ),
    C(0, 0, s * 0.11, 'mid', TH),
    C(0, 0, s * 0.06, 'strong', 0),
    RC(s * 0.15, 0, s * 0.12, s * 0.04, 'strong', 0, 0),
  ];
};
const speakerLift: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // quattro stabilizzatori a croce, colonna con argano e manovella, forche
  const out: Prim[] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    out.push(
      L(0, 0, sx * w * 0.42, sy * d * 0.42, 2.4),
      RC(sx * w * 0.42, sy * d * 0.42, s * 0.08, s * 0.08, 'strong', s * 0.02, 0),
    );
  }
  out.push(RC(0, 0, s * 0.2, s * 0.2, 'mid', s * 0.02), RC(0, 0, s * 0.12, s * 0.12, 'soft', 0, TH));
  out.push(
    RC(0, s * 0.2, s * 0.32, s * 0.16, 'none', 0, TH),
    L(-s * 0.1, s * 0.12, -s * 0.1, s * 0.3, 1.6),
    L(s * 0.1, s * 0.12, s * 0.1, s * 0.3, 1.6),
  );
  out.push(C(-s * 0.18, -s * 0.06, s * 0.05, 'bg', TH), L(-s * 0.18, -s * 0.06, -s * 0.28, -s * 0.12, 1.4));
  return out;
};

// ================================================================== FOH
/** console digitale: k = numero di touchscreen, banks = banchi da 8 fader */
const consoleDigital =
  (screens: number, banks: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
    // cappello inclinato sul fondo con gli schermi
    out.push(R(-w / 2, -d / 2, w, d * 0.42, 'mid', s * 0.05, TH));
    const sw = (w * 0.9) / screens;
    for (let i = 0; i < screens; i++) {
      out.push(R(-w * 0.45 + sw * i + sw * 0.06, -d * 0.44, sw * 0.88, d * 0.3, 'strong', s * 0.02, TH));
      out.push(L(-w * 0.45 + sw * i + sw * 0.2, -d * 0.36, -w * 0.45 + sw * i + sw * 0.6, -d * 0.36, TH * 0.4));
    }
    // banchi di fader motorizzati
    const fw = (w * 0.9) / banks;
    for (let b = 0; b < banks; b++) {
      const x0 = -w * 0.45 + fw * b + fw * 0.04;
      const bw = fw * 0.92;
      out.push(R(x0, -d * 0.02, bw, d * 0.48, 'bg', s * 0.02, TH * 0.6));
      for (let i = 0; i < 8; i++) {
        const x = x0 + (bw * (i + 0.5)) / 8;
        out.push(L(x, d * 0.12, x, d * 0.42, TH * 0.4));
        out.push(RC(x, d * 0.2 + ((i * 37 + b * 11) % 9) * d * 0.02, (bw / 8) * 0.6, d * 0.04, 'solid', 0, 0));
        out.push(RC(x, d * 0.04, (bw / 8) * 0.6, d * 0.04, 'mid', 0, 0));
      }
    }
    return out;
  };
/** console analogica: file di canali dense, ciascuna con colonna di manopole */
const consoleAnalog =
  (n: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
    const master = w * (n > 16 ? 0.12 : 0.18);
    const x0 = -w * 0.47;
    const x1 = w / 2 - master - w * 0.02;
    // meter bridge sul fondo
    out.push(R(-w / 2, -d / 2, w, d * 0.08, 'strong', s * 0.02, 0));
    const cw = (x1 - x0) / n;
    const knobs = 6;
    for (let i = 0; i < n; i++) {
      const x = x0 + cw * (i + 0.5);
      out.push(L(x0 + cw * i, -d * 0.4, x0 + cw * i, d * 0.46, TH * 0.3));
      for (let k = 0; k < knobs; k++)
        out.push(C(x, -d * 0.34 + k * d * 0.08, Math.min(cw * 0.32, d * 0.03), k === 3 ? 'mid' : 'bg', 0));
      out.push(L(x, d * 0.18, x, d * 0.44, TH * 0.4), RC(x, d * 0.36, cw * 0.6, d * 0.04, 'solid', 0, 0));
    }
    out.push(R(w / 2 - master, -d * 0.4, master * 0.9, d * 0.86, 'mid', s * 0.02, TH));
    for (let k = 0; k < 4; k++)
      out.push(L(w / 2 - master * (0.8 - k * 0.2), d * 0.14, w / 2 - master * (0.8 - k * 0.2), d * 0.42, TH * 0.6));
    out.push(RC(w / 2 - master * 0.55, -d * 0.2, master * 0.6, d * 0.2, 'strong', s * 0.02, 0));
    return out;
  };
const monitorConsole: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // console digitale con due schermi e la spia d'ascolto (cue) accanto
  return [
    ...consoleDigital(2, 2)(w * 0.8, d).map((p) => shift(p, -w * 0.1, 0)),
    ...place(wedgeBody(w * 0.18, d * 0.3, d * 0.16, true, false), w * 0.4, -d * 0.2, Math.PI),
    C(w * 0.4, d * 0.2, s * 0.06, 'strong', TH),
    C(w * 0.4, d * 0.2, s * 0.02, 'bg', 0),
  ];
};
const fohPosition: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // area tratteggiata, tavolo con console verso il palco (-y), rack e sedia del fonico
  const area = R(-w / 2, -d / 2, w, d, 'none', s * 0.04, TH);
  const out: Prim[] = [{ ...(area as Prim & { t: 'rect' }), dash: true }];
  out.push(R(-w * 0.4, -d * 0.36, w * 0.8, d * 0.32, 'soft', s * 0.02, TH));
  out.push(...place(consoleDigital(2, 3)(w * 0.42, d * 0.26), -w * 0.12, -d * 0.2));
  out.push(R(w * 0.18, -d * 0.32, w * 0.18, d * 0.24, 'mid', s * 0.01, TH));
  out.push(C(-w * 0.12, d * 0.12, s * 0.08, 'mid', TH), C(w * 0.27, d * 0.06, s * 0.06, 'mid', TH));
  out.push(P([-w * 0.06, -d * 0.5, w * 0.06, -d * 0.5, 0, -d * 0.42], 'solid', true, 0));
  return out;
};
const fohRiser: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // pedana con parapetto su tre lati e scaletta sul retro
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.01)];
  out.push(PL([-w * 0.48, d * 0.48, -w * 0.48, -d * 0.48, w * 0.48, -d * 0.48, w * 0.48, d * 0.48], 2.2));
  out.push(L(0, -d / 2, 0, d / 2, TH * 0.5), L(-w / 2, 0, w / 2, 0, TH * 0.5));
  out.push(
    R(-w * 0.15, d * 0.38, w * 0.3, d * 0.12, 'mid', 0, TH),
    L(-w * 0.15, d * 0.44, w * 0.15, d * 0.44, TH * 0.6),
  );
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    out.push(RC((x * w) / 2 - x * s * 0.04, (y * d) / 2 - y * s * 0.04, s * 0.05, s * 0.05, 'strong', 0, 0));
  return out;
};
const fohTent: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // gazebo: tetto a padiglione (spigoli in diagonale), gambe agli angoli, telo di fondo
  return [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.01),
    L(-w / 2, -d / 2, w / 2, d / 2, TH),
    L(w / 2, -d / 2, -w / 2, d / 2, TH),
    C(0, 0, s * 0.04, 'mid', TH),
    R(-w * 0.42, -d * 0.42, w * 0.84, d * 0.84, 'none', 0, TH * 0.5),
    ...[
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => RC((x * w) / 2, (y * d) / 2, s * 0.05, s * 0.05, 'solid', 0, 0)),
    L(-w / 2, -d / 2, w / 2, -d / 2, 2.6),
  ];
};
const fohTable: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // tavolo lungo con gonna, impronta del mixer e del laptop
  return [
    R(-w / 2, -d / 2, w, d, 'soft', s * 0.03),
    R(-w / 2, -d / 2, w, d * 0.08, 'mid', 0, 0),
    R(-w * 0.32, -d * 0.34, w * 0.4, d * 0.62, 'none', s * 0.02, TH),
    R(w * 0.16, -d * 0.2, w * 0.16, d * 0.4, 'none', s * 0.02, TH),
    ...[
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => C(x * w * 0.46, y * d * 0.4, s * 0.03, 'strong', 0)),
  ].map((p, i) => (i === 2 || i === 3 ? { ...(p as Prim & { t: 'rect' }), dash: true } : p));
};
const outboardRack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // unità miste: compressori a manopole, riverbero con display, EQ a cursori
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
  out.push(R(-w / 2, -d / 2, w * 0.08, d, 'strong', 0, 0), R(w / 2 - w * 0.08, -d / 2, w * 0.08, d, 'strong', 0, 0));
  const u = d * 0.18;
  for (let i = 0; i < 5; i++) {
    const y = -d * 0.45 + i * u;
    out.push(R(-w * 0.4, y + u * 0.06, w * 0.8, u * 0.88, i % 2 ? 'mid' : 'bg', s * 0.02, TH));
    if (i === 0 || i === 2)
      for (let k = 0; k < 6; k++) out.push(knob(-w * 0.32 + k * w * 0.13, y + u / 2, Math.min(u * 0.3, s * 0.04)));
    else if (i === 1)
      out.push(RC(-w * 0.1, y + u / 2, w * 0.36, u * 0.5, 'strong', 0, 0), knob(w * 0.24, y + u / 2, u * 0.3));
    else if (i === 3)
      for (let k = 0; k < 10; k++)
        out.push(
          L(-w * 0.34 + k * w * 0.075, y + u * 0.2, -w * 0.34 + k * w * 0.075, y + u * 0.8, TH * 0.5),
          RC(-w * 0.34 + k * w * 0.075, y + u * (0.3 + ((k * 3) % 5) * 0.1), w * 0.035, u * 0.12, 'solid', 0, 0),
        );
    else out.push(...xlrRow(-w * 0.38, w * 0.38, y + u / 2, 8, Math.min(u * 0.3, s * 0.03)));
  }
  return out;
};
const recRig: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // laptop aperto con interfaccia multitraccia e disco esterno
  return [
    R(-w / 2, -d * 0.5, w * 0.64, d * 0.1, 'strong', s * 0.03, TH),
    R(-w / 2, -d * 0.4, w * 0.64, d * 0.52, 'soft', s * 0.03),
    R(-w * 0.44, -d * 0.36, w * 0.52, d * 0.3, 'bg', s * 0.01, TH * 0.5),
    ...[0, 1, 2, 3, 4].map((i) =>
      L(
        -w * 0.4,
        -d * 0.32 + i * d * 0.055,
        -w * 0.4 + w * (0.2 + ((i * 7) % 5) * 0.06),
        -d * 0.32 + i * d * 0.055,
        1.4,
      ),
    ),
    R(-w * 0.5, d * 0.2, w * 0.76, d * 0.3, 'mid', s * 0.03, TH),
    ...xlrRow(-w * 0.48, w * 0.24, d * 0.35, 8, s * 0.03),
    RC(w * 0.39, -d * 0.1, w * 0.18, d * 0.3, 'strong', s * 0.03, 0),
    C(w * 0.39, -d * 0.18, s * 0.02, 'solid', 0),
    cable(qbez(w * 0.3, -d * 0.1, w * 0.26, d * 0.1, w * 0.2, d * 0.2), TH),
  ];
};
const streamEncoder: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // unità encoder con schermo, ingressi video tondi (BNC) e antenne cellulari
  return [
    R(-w / 2, -d * 0.36, w, d * 0.72, 'soft', s * 0.06),
    RC(-w * 0.14, -d * 0.08, w * 0.5, d * 0.32, 'strong', s * 0.02, TH),
    P([-w * 0.2, -d * 0.16, -w * 0.2, d * 0.0, -w * 0.06, -d * 0.08], 'bg', true, 0),
    ...[0, 1].map((i) => C(w * 0.22 + i * w * 0.14, -d * 0.08, s * 0.05, 'bg', TH)),
    ...[0, 1, 2].map((i) => C(-w * 0.3 + i * w * 0.08, d * 0.24, s * 0.025, i === 0 ? 'solid' : 'mid', 0)),
    ...whip(-w * 0.36, -d * 0.36, -w * 0.44, -d * 0.5, s * 0.03),
    ...whip(w * 0.36, -d * 0.36, w * 0.44, -d * 0.5, s * 0.03),
    ...waves(w * 0.1, d * 0.3, s * 0.1),
  ];
};
const commsBase: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // stazione base: tasti parla/ascolta per canale, altoparlante, mic a collo d'oca
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06), R(-w / 2, d * 0.1, w, d * 0.4, 'mid', s * 0.04, TH)];
  for (let i = 0; i < 4; i++) {
    const x = -w * 0.36 + i * w * 0.14;
    out.push(RC(x, d * 0.22, w * 0.09, d * 0.12, 'strong', s * 0.02, 0), knob(x, d * 0.4, s * 0.04));
  }
  out.push(...slotsX(w * 0.3, d * 0.3, w * 0.2, d * 0.3, 5));
  out.push(
    ...goose(qbez(w * 0.02, -d * 0.1, w * 0.2, -d * 0.3, w * 0.0, -d * 0.44)),
    C(0, -d * 0.44, s * 0.05, 'mid', TH),
  );
  out.push(...port(-w * 0.32, -d * 0.24, s * 0.07));
  return out;
};
const commsBeltpack: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // beltpack: grande manopola, tasto parla, attacco cuffia
  return [
    RC(0, 0, w * 0.9, d * 0.86, 'soft', s * 0.14),
    C(-w * 0.18, -d * 0.04, s * 0.26, 'mid', TH),
    C(-w * 0.18, -d * 0.04, s * 0.08, 'strong', 0),
    RC(w * 0.26, -d * 0.04, w * 0.2, d * 0.42, 'solid', s * 0.04, 0),
    ...port(0, d * 0.4, s * 0.1),
    RC(0, -d * 0.44, w * 0.3, d * 0.08, 'strong', s * 0.02, 0),
  ];
};
const ups: GlyphFn = (w, d) => {
  const s = mn(w, d);
  // torre UPS: display, pulsante, batterie (celle) e prese sul retro
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.06)];
  out.push(RC(0, d * 0.36, w * 0.5, d * 0.1, 'strong', s * 0.02, TH), C(w * 0.36, d * 0.36, s * 0.05, 'solid', 0));
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      out.push(RC(-w * 0.18 + i * w * 0.36, -d * 0.18 + j * d * 0.3, w * 0.3, d * 0.24, 'mid', s * 0.02, TH));
      out.push(RC(-w * 0.18 + i * w * 0.36, -d * 0.18 + j * d * 0.3 - d * 0.13, w * 0.08, d * 0.03, 'strong', 0, 0));
    }
  for (let i = 0; i < 3; i++) out.push(C(-w * 0.26 + i * w * 0.26, -d * 0.44, s * 0.04, 'bg', TH * 0.6));
  return out;
};

// ================================================================== registro
export const GLYPHS: Record<string, GlyphFn> = {
  // microfoni a mano
  ...Object.fromEntries(Object.entries(HANDHELD).map(([k, p]) => [k, handheld(p)])),
  ...Object.fromEntries(Object.entries(PENCILS).map(([k, p]) => [k, pencil(p)])),
  micMd421: md421,
  micMd441: md441,
  micE906: e906,
  micE609: e609,
  micRe20: re20,
  micSm7b: sm7b,
  micC414: c414,
  micC214: c214,
  micU87: u87,
  micTlm103: tlm103,
  micAt4050: at4050,
  micR121: r121,
  micM160: m160,
  micBeta52a: beta52a,
  micD112: d112,
  micD6: d6,
  micE602: e602,
  micBeta91a: beta91a,
  micPcc160: pcc160,
  micE604: e604,
  micE904: e904,
  micDpa4099: dpa4099,
  micBeta98: beta98,
  micE908: e908,
  micAtm350: atm350,
  micBeta56a: beta56a,
  micDpa4061: dpa4061,
  micB6: b6,
  micMke2: mke2,
  micDpa4088: dpa4088,
  micMkh416: mkh416,
  micMx412: mx412,
  micEcm8000: ecm8000,
  wlHandheldMic: wlHandheld,
  wlHeadsetMic: wlHeadset,
  wlLavalierMic: wlLav,
  wlInstrumentTx: wlInstrument,
  micAmbientPair: ambientPair,
  wlReceiverRack: rxRack,
  antennaDistro: antennaDist,
  antennaPaddleLpda: antennaPaddle,
  // aste
  standStraightRound: standRound,
  standBoomTripod: boomStand(0.82, 0.36, true),
  standBoomShort: boomStand(0.55, 0.3, false),
  standBoomTall: boomStand(1, 0.42, true),
  standTripodStraight,
  standDesk,
  standKick: kickStand,
  standRimClip: standClip,
  standStereoBar: stereoBar,
  standSpeakerPole: speakerPole,
  standMeasureMic: measureMic,
  // voci
  voxLeadStand: voxLead,
  voxLeadWireless: voxLeadWl,
  voxBackBoom: voxBack,
  voxTalkback,
  voxSpeechLectern: voxSpeech,
  voxChoirRow: choirRow,
  voxChoirRiser: choirRiser,
  voxBeatbox: beatbox,
  // segnale
  diPassive: diBox('passive'),
  diActive: diBox('active'),
  diStereo: diBox('stereo'),
  diLaptop: diBox('laptop'),
  diRack8: diRack,
  ...Object.fromEntries(
    [8, 12, 16, 24, 32, 48, 64].map((n) => [`stagebox${n}`, stagebox(n, n >= 16 ? (n >= 48 ? 16 : 8) : 4)]),
  ),
  ...Object.fromEntries([4, 8, 12].map((n) => [`subsnake${n}`, subsnake(n)])),
  splitterActive32: splitterActive,
  splitterPassive24: splitterPassive,
  broadcastSplit,
  multicoreReel,
  fanoutTails: fanout,
  patchPanelXlr: patchPanel,
  networkSwitch,
  fibreConverter,
  clickDistro,
  // monitor
  wedgeStage: wedge,
  wedgeLowProfile: wedgeLow,
  wedgePair,
  hotspotMonitor: hotspot,
  drumfillStack: drumfill,
  sidefillLeft: sidefill(-1),
  sidefillRight: sidefill(1),
  iemBodypack: iemPack,
  iemWiredAmp: iemWired,
  iemTransmitter: iemTx,
  iemRack4: iemRack,
  personalMixer,
  shakerTransducer: shaker,
  headphoneAmp,
  monitorConsole,
  monitorWorld,
  // PA
  paPointSource: pointSource,
  paColumn: columnArray,
  paFrontfill: frontfill,
  paOutfill: outfill,
  paDelaySpeaker: delaySpeaker,
  paLineElement: laElement,
  paLineHang8: laHang(8),
  paLineHang12: laHang(12),
  paLineGround: laGround,
  paSub18: subBox(1, false),
  paSub218: subBox(2, false),
  paSubFlown: subBox(1, true),
  paSubCardioid: subCardioid,
  paPointOnPole: pointOnPole,
  paDelayTower: delayTower,
  paAmpRack: ampRack,
  paProcessorRack: processorRack,
  paWing,
  paSpeakerStand: speakerStand,
  paSpeakerLift: speakerLift,
  // FOH
  fohDigitalS: consoleDigital(1, 1),
  fohDigitalM: consoleDigital(2, 2),
  fohDigitalL: consoleDigital(3, 4),
  fohAnalog16: consoleAnalog(16),
  fohAnalog32: consoleAnalog(32),
  fohAnalog48: consoleAnalog(48),
  fohPositionZone: fohPosition,
  fohRiser,
  fohTent,
  fohTable,
  fohOutboardRack: outboardRack,
  fohRecRig: recRig,
  fohStreamEncoder: streamEncoder,
  fohCommsBase: commsBase,
  fohCommsBeltpack: commsBeltpack,
  fohUps: ups,
};

const HH_IDS: Record<string, string> = {
  micSm58: 'mic-sm58',
  micBeta58a: 'mic-beta58a',
  micSm57: 'mic-sm57',
  micBeta57a: 'mic-beta57a',
  micE935: 'mic-e935',
  micE945: 'mic-e945',
  micE835: 'mic-e835',
  micOm7: 'mic-om7',
  micKsm8: 'mic-ksm8',
  micM80: 'mic-m80',
  micMd431: 'mic-md431',
  micM88: 'mic-m88',
  micM201: 'mic-m201',
  micI5: 'mic-i5',
  micSm86: 'mic-sm86',
  micBeta87a: 'mic-beta87a',
  micKsm9: 'mic-ksm9',
  micKms105: 'mic-kms105',
  micE965: 'mic-e965',
  micKm184: 'mic-km184',
  micSm81: 'mic-sm81',
  micC451: 'mic-c451',
  micNt5: 'mic-nt5',
  micKsm137: 'mic-ksm137',
  micE914: 'mic-e914',
  micMd421: 'mic-md421',
  micMd441: 'mic-md441',
  micE906: 'mic-e906',
  micE609: 'mic-e609',
  micRe20: 'mic-re20',
  micSm7b: 'mic-sm7b',
  micC414: 'mic-c414',
  micC214: 'mic-c214',
  micU87: 'mic-u87',
  micTlm103: 'mic-tlm103',
  micAt4050: 'mic-at4050',
  micR121: 'mic-r121',
  micM160: 'mic-m160',
  micBeta52a: 'mic-beta52a',
  micD112: 'mic-d112',
  micD6: 'mic-d6',
  micE602: 'mic-e602',
  micBeta91a: 'mic-beta91a',
  micPcc160: 'mic-pcc160',
  micE604: 'mic-e604',
  micE904: 'mic-e904',
  micDpa4099: 'mic-dpa4099',
  micBeta98: 'mic-beta98',
  micE908: 'mic-e908',
  micAtm350: 'mic-atm350',
  micBeta56a: 'mic-beta56a',
  micDpa4061: 'mic-dpa4061',
  micB6: 'mic-b6',
  micMke2: 'mic-mke2',
  micDpa4088: 'mic-dpa4088',
  micMkh416: 'mic-mkh416',
  micMx412: 'mic-mx412',
  micEcm8000: 'mic-ecm8000',
  wlHandheldMic: 'wl-handheld',
  wlHeadsetMic: 'wl-headset',
  wlLavalierMic: 'wl-lavalier',
  wlInstrumentTx: 'wl-instrument',
  micAmbientPair: 'ambient-pair',
  wlReceiverRack: 'wl-receiver-rack',
  antennaDistro: 'antenna-dist',
  antennaPaddleLpda: 'antenna-paddle',
  standStraightRound: 'stand-straight-round',
  standBoomTripod: 'stand-boom',
  standBoomShort: 'stand-boom-short',
  standBoomTall: 'stand-boom-tall',
  standTripodStraight: 'stand-tripod-straight',
  standDesk: 'stand-desk',
  standKick: 'stand-kick-stand',
  standRimClip: 'stand-clip',
  standStereoBar: 'stand-stereo-bar',
  standSpeakerPole: 'stand-speaker-pole',
  standMeasureMic: 'measure-mic',
  voxLeadStand: 'vox-lead',
  voxLeadWireless: 'vox-lead-wl',
  voxBackBoom: 'vox-back',
  voxTalkback: 'vox-talkback',
  voxSpeechLectern: 'vox-speech',
  voxChoirRow: 'choir-row',
  voxChoirRiser: 'choir-riser',
  voxBeatbox: 'beatbox',
  diPassive: 'di-passive',
  diActive: 'di-active',
  diStereo: 'di-stereo',
  diLaptop: 'di-laptop',
  diRack8: 'di-rack-8',
  stagebox8: 'stagebox-8',
  stagebox12: 'stagebox-12',
  stagebox16: 'stagebox-16',
  stagebox24: 'stagebox-24',
  stagebox32: 'stagebox-32',
  stagebox48: 'stagebox-48',
  stagebox64: 'stagebox-64',
  subsnake4: 'subsnake-4',
  subsnake8: 'subsnake-8',
  subsnake12: 'subsnake-12',
  splitterActive32: 'splitter-32',
  splitterPassive24: 'splitter-passive',
  broadcastSplit: 'broadcast-split',
  multicoreReel: 'multicore-reel',
  fanoutTails: 'fanout',
  patchPanelXlr: 'patch-panel',
  networkSwitch: 'network-switch',
  fibreConverter: 'fibre-converter',
  clickDistro: 'click-distro',
  wedgeLowProfile: 'wedge-12-low',
  wedgePair: 'wedge-pair',
  hotspotMonitor: 'hotspot',
  drumfillStack: 'drumfill',
  sidefillLeft: 'sidefill-l',
  sidefillRight: 'sidefill-r',
  iemBodypack: 'iem-pack',
  iemWiredAmp: 'iem-wired',
  iemTransmitter: 'iem-tx',
  iemRack4: 'iem-rack-4',
  personalMixer: 'personal-mixer',
  shakerTransducer: 'shaker',
  headphoneAmp: 'headphone-amp',
  monitorConsole: 'monitor-console',
  monitorWorld: 'monitor-world',
  paColumn: 'column-array',
  paFrontfill: 'frontfill',
  paOutfill: 'outfill',
  paDelaySpeaker: 'delay-speaker',
  paLineHang8: 'la-hang-8',
  paLineHang12: 'la-hang-12',
  paLineGround: 'la-ground',
  paSub18: 'sub-18',
  paSub218: 'sub-218',
  paSubFlown: 'sub-flown',
  paSubCardioid: 'sub-cardioid',
  paPointOnPole: 'point-on-pole',
  paDelayTower: 'delay-tower',
  paAmpRack: 'amp-rack',
  paProcessorRack: 'processor-rack',
  paWing: 'pa-wing',
  paSpeakerStand: 'speaker-stand',
  paSpeakerLift: 'speaker-lift',
  fohDigitalS: 'foh-digital-s',
  fohDigitalM: 'foh-digital-m',
  fohDigitalL: 'foh-digital-l',
  fohAnalog16: 'foh-analog-16',
  fohAnalog32: 'foh-analog-32',
  fohAnalog48: 'foh-analog-48',
  fohPositionZone: 'foh-position',
  fohRiser: 'foh-riser',
  fohTent: 'foh-tent',
  fohTable: 'foh-table',
  fohOutboardRack: 'outboard-rack',
  fohRecRig: 'rec-rig',
  fohStreamEncoder: 'stream-encoder',
  fohCommsBase: 'comms-base',
  fohCommsBeltpack: 'comms-beltpack',
  fohUps: 'ups',
};

/** gruppi di varianti di misura */
const WEDGES = ['wedge-10', 'wedge-12', 'wedge-15'];
const POINTS = ['point-12', 'point-15'];
const LA_ELEMENTS = ['la-small', 'la-medium', 'la-large'];

export const ITEMS: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(HH_IDS).map(([g, id]) => [g, [id]])),
  wedgeStage: WEDGES,
  paPointSource: POINTS,
  paLineElement: LA_ELEMENTS,
};
export const VARIANTS: string[][] = [WEDGES, POINTS, LA_ELEMENTS];
