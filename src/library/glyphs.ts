/**
 * Simboli vettoriali minimal (vista dall'alto), generati in metri reali
 * centrati sull'origine dell'oggetto. +y = verso il pubblico (proscenio).
 * Un solo set di primitive usato da editor, SVG/PNG/PDF e DXF.
 */
export type Fill = 'none' | 'soft' | 'solid' | 'bg';
export type Prim =
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; f?: Fill; dash?: boolean }
  | { t: 'circle'; cx: number; cy: number; r: number; f?: Fill; dash?: boolean }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number; f?: Fill }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; dash?: boolean }
  | { t: 'poly'; pts: number[]; closed?: boolean; f?: Fill }
  | { t: 'text'; x: number; y: number; s: string; size: number };

export type GlyphFn = (w: number, d: number) => Prim[];

const R = (x: number, y: number, w: number, h: number, f: Fill = 'soft', rx = 0): Prim => ({
  t: 'rect',
  x,
  y,
  w,
  h,
  f,
  rx,
});
const C = (cx: number, cy: number, r: number, f: Fill = 'soft'): Prim => ({ t: 'circle', cx, cy, r, f });
const L = (x1: number, y1: number, x2: number, y2: number, dash = false): Prim => ({ t: 'line', x1, y1, x2, y2, dash });
const P = (pts: number[], f: Fill = 'soft', closed = true): Prim => ({ t: 'poly', pts, f, closed });
const T = (x: number, y: number, s: string, size: number): Prim => ({ t: 'text', x, y, s, size });

const box: GlyphFn = (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', Math.min(w, d) * 0.06)];
const labelBox =
  (s: string): GlyphFn =>
  (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', Math.min(w, d) * 0.08), T(0, 0, s, Math.min(w * 0.4, d * 0.55))];

function grilleFront(w: number, d: number, n = 3): Prim[] {
  const out: Prim[] = [];
  for (let i = 1; i <= n; i++) {
    const y = d / 2 - (d * 0.18 * i) / n;
    out.push(L(-w / 2 + w * 0.08, y, w / 2 - w * 0.08, y));
  }
  return out;
}

function circlesGrid(w: number, d: number, cols: number, rows: number, scale = 0.42): Prim[] {
  const out: Prim[] = [];
  const cw = w / cols;
  const ch = d / rows;
  const r = Math.min(cw, ch) * scale;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) out.push(C(-w / 2 + cw * (i + 0.5), -d / 2 + ch * (j + 0.5), r, 'none'));
  return out;
}

export const GLYPHS: Record<string, GlyphFn> = {
  box,
  amp: (w, d) => [R(-w / 2, -d / 2, w, d), ...grilleFront(w, d)],
  head: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    ...[-0.3, -0.1, 0.1, 0.3].map((k) => C(w * k, d * 0.3, Math.min(w, d) * 0.07, 'solid')),
  ],
  cab: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    L(-w / 2, d / 2 - d * 0.12, w / 2, d / 2 - d * 0.12),
    ...grilleFront(w, d, 2),
  ],
  combo: (w, d) => [R(-w / 2, -d / 2, w, d), R(-w * 0.4, d * 0.25, w * 0.8, d * 0.15, 'none')],
  speaker: (w, d) => [R(-w / 2, -d / 2, w, d), P([-w * 0.35, d / 2, 0, d * 0.05, w * 0.35, d / 2], 'none', false)],
  sub: (w, d) => [R(-w / 2, -d / 2, w, d), L(-w / 2, -d / 2, w / 2, d / 2), L(w / 2, -d / 2, -w / 2, d / 2)],
  linearray: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    L(-w * 0.45, d * 0.32, w * 0.45, d * 0.32),
    P([-w * 0.3, d / 2, 0, d * 0.1, w * 0.3, d / 2], 'none', false),
  ],
  wedge: (w, d) => [
    P([-w / 2, d / 2, w / 2, d / 2, w * 0.42, -d / 2, -w * 0.42, -d / 2]),
    L(-w * 0.38, -d * 0.3, w * 0.38, -d * 0.3),
  ],
  iem: (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', w * 0.1), L(w * 0.3, -d / 2, w * 0.3, -d / 2 - d * 0.5)],
  mic: (w, d) => [C(0, 0, Math.min(w, d) * 0.22, 'solid'), L(0, 0, 0, d * 0.5)],
  micstand: (w, d) => {
    const r = Math.min(w, d) * 0.12;
    return [
      C(0, 0, r, 'solid'),
      L(0, 0, -w * 0.4, -d * 0.35),
      L(0, 0, w * 0.4, -d * 0.35),
      L(0, 0, 0, d * 0.45),
      C(0, d * 0.45, r * 0.8, 'none'),
    ];
  },
  boom: (w, d) => {
    const r = Math.min(w, d) * 0.1;
    return [
      C(-w * 0.3, -d * 0.3, r, 'solid'),
      L(-w * 0.3, -d * 0.3, w * 0.4, d * 0.4),
      C(w * 0.4, d * 0.4, r * 0.9, 'solid'),
    ];
  },
  di: labelBox('DI'),
  stagebox: (w, d) => [R(-w / 2, -d / 2, w, d), ...circlesGrid(w * 0.8, d * 0.5, 8, 2, 0.3)],
  rack: (w, d) => [R(-w / 2, -d / 2, w, d), ...[-0.25, 0, 0.25].map((k) => L(-w * 0.42, d * k, w * 0.42, d * k))],
  console: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d)];
    const n = Math.max(4, Math.min(24, Math.round(w / 0.06)));
    for (let i = 0; i < n; i++) {
      const x = -w * 0.45 + (w * 0.9 * (i + 0.5)) / n;
      out.push(L(x, d * 0.05, x, d * 0.4));
    }
    out.push(L(-w * 0.45, -d * 0.1, w * 0.45, -d * 0.1));
    return out;
  },
  laptop: (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', 0.01), R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.45, 'none')],
  dj: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    C(-w * 0.3, 0, Math.min(w * 0.17, d * 0.4), 'none'),
    C(w * 0.3, 0, Math.min(w * 0.17, d * 0.4), 'none'),
    R(-w * 0.08, -d * 0.35, w * 0.16, d * 0.7, 'none'),
  ],
  drumkit: (w, d) => {
    const s = Math.min(w, d);
    return [
      C(0, d * 0.18, s * 0.2), // kick
      C(-w * 0.18, -d * 0.02, s * 0.12), // snare
      C(-w * 0.36, -d * 0.08, s * 0.1, 'none'), // hh
      L(-w * 0.43, -d * 0.08, -w * 0.29, -d * 0.08),
      C(-w * 0.08, d * 0.02, s * 0.09), // tom1
      C(w * 0.1, d * 0.02, s * 0.1), // tom2
      C(w * 0.25, -d * 0.12, s * 0.13), // floor
      C(-w * 0.32, d * 0.3, s * 0.15, 'none'), // crash
      C(w * 0.34, d * 0.24, s * 0.16, 'none'), // ride
      C(0, -d * 0.3, s * 0.1, 'solid'), // throne
    ];
  },
  drum: (w, d) => [C(0, 0, Math.min(w, d) / 2), C(0, 0, Math.min(w, d) * 0.4, 'none')],
  cymbal: (w, d) => [C(0, 0, Math.min(w, d) / 2, 'none'), C(0, 0, Math.min(w, d) * 0.06, 'solid')],
  hihat: (w, d) => [C(0, 0, Math.min(w, d) / 2, 'none'), L(-w / 2, 0, w / 2, 0), L(0, -d / 2, 0, d / 2)],
  gong: (w, d) => [R(-w / 2, -d / 2, w, d, 'none'), C(0, 0, Math.min(w, d) * 0.15, 'solid')],
  keyboard: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d)];
    const n = Math.max(6, Math.min(30, Math.round(w / 0.05)));
    for (let i = 1; i < n; i++) {
      const x = -w / 2 + (w * i) / n;
      out.push(L(x, -d * 0.1, x, d / 2));
    }
    out.push(L(-w / 2, -d * 0.1, w / 2, -d * 0.1));
    return out;
  },
  grandpiano: (w, d) => [
    P([
      -w / 2,
      d / 2,
      w / 2,
      d / 2,
      w / 2,
      d * 0.1,
      w * 0.3,
      -d * 0.2,
      w * 0.05,
      -d * 0.4,
      -w * 0.25,
      -d / 2,
      -w / 2,
      -d * 0.45,
    ]),
    L(-w / 2, d * 0.32, w / 2, d * 0.32),
  ],
  guitar: (w, d) => [
    { t: 'ellipse', cx: 0, cy: d * 0.2, rx: w * 0.45, ry: d * 0.28, f: 'soft' },
    C(0, d * 0.12, Math.min(w, d) * 0.1, 'none'),
    R(-w * 0.07, -d / 2, w * 0.14, d * 0.45, 'soft'),
  ],
  violin: (w, d) => [
    { t: 'ellipse', cx: 0, cy: d * 0.12, rx: w * 0.42, ry: d * 0.35, f: 'soft' },
    R(-w * 0.06, -d / 2, w * 0.12, d * 0.25, 'soft'),
  ],
  brass: (w, d) => [C(0, d * 0.2, Math.min(w, d) * 0.3), L(0, -d / 2, 0, d * 0.2)],
  harp: (w, d) => [P([-w / 2, d / 2, w / 2, d / 2, -w * 0.3, -d / 2]), L(-w * 0.3, -d / 2, -w * 0.3, d / 2)],
  person: (w, d) => [
    { t: 'ellipse', cx: 0, cy: 0, rx: w / 2, ry: d * 0.32, f: 'soft' },
    C(0, d * 0.02, Math.min(w, d) * 0.22, 'bg'),
    P([-w * 0.12, d * 0.26, 0, d * 0.48, w * 0.12, d * 0.26], 'solid'),
  ],
  chair: (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', w * 0.15), L(-w / 2, -d * 0.32, w / 2, -d * 0.32)],
  stool: (w, d) => [C(0, 0, Math.min(w, d) / 2), C(0, 0, Math.min(w, d) * 0.15, 'none')],
  stand: (w, d) => [
    C(0, 0, Math.min(w, d) * 0.15, 'solid'),
    L(-w / 2, -d / 2, w / 2, d / 2),
    L(w / 2, -d / 2, -w / 2, d / 2),
  ],
  musicstand: (w, d) => [R(-w / 2, -d * 0.15, w, d * 0.3), C(0, 0, Math.min(w, d) * 0.08, 'solid')],
  pedalboard: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    ...circlesGrid(w * 0.9, d * 0.6, Math.max(2, Math.round(w / 0.12)), 1, 0.25),
  ],
  riser: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    L(-w / 2, -d / 2, w / 2, d / 2, true),
    L(w / 2, -d / 2, -w / 2, d / 2, true),
  ],
  truss: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none')];
    const n = Math.max(2, Math.round(Math.max(w, d) / Math.min(w, d)));
    const horiz = w >= d;
    for (let i = 0; i < n; i++) {
      if (horiz) {
        const x0 = -w / 2 + (w * i) / n;
        const x1 = -w / 2 + (w * (i + 1)) / n;
        out.push(L(x0, -d / 2, x1, d / 2), L(x0, d / 2, x1, -d / 2));
      } else {
        const y0 = -d / 2 + (d * i) / n;
        const y1 = -d / 2 + (d * (i + 1)) / n;
        out.push(L(-w / 2, y0, w / 2, y1), L(w / 2, y0, -w / 2, y1));
      }
    }
    return out;
  },
  movinghead: (w, d) => [R(-w / 2, -d / 2, w, d, 'none', w * 0.1), C(0, 0, Math.min(w, d) * 0.32), L(0, 0, 0, d * 0.5)],
  par: (w, d) => [C(0, 0, Math.min(w, d) * 0.4), P([-w * 0.3, d * 0.3, 0, d / 2, w * 0.3, d * 0.3], 'none', false)],
  profile: (w, d) => [
    R(-w * 0.25, -d / 2, w * 0.5, d * 0.75),
    P([-w / 2, d / 2, w / 2, d / 2, w * 0.25, d * 0.25, -w * 0.25, d * 0.25], 'none'),
  ],
  ledbar: (w, d) => [R(-w / 2, -d / 2, w, d), ...circlesGrid(w, d, Math.max(3, Math.round(w / 0.1)), 1, 0.3)],
  blinder: (w, d) => [R(-w / 2, -d / 2, w, d), ...circlesGrid(w, d, Math.max(1, Math.round(w / d)), 1, 0.35)],
  strobe: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    P([-w * 0.1, -d * 0.35, w * 0.08, -d * 0.02, -w * 0.08, d * 0.02, w * 0.1, d * 0.35], 'none', false),
  ],
  motor: (w, d) => [C(0, 0, Math.min(w, d) / 2), L(-w * 0.35, 0, w * 0.35, 0), L(0, -d * 0.35, 0, d * 0.35)],
  haze: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    C(w * 0.2, d * 0.2, Math.min(w, d) * 0.12, 'none'),
    C(-w * 0.1, d * 0.3, Math.min(w, d) * 0.08, 'none'),
  ],
  ledwall: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'solid')];
    return out;
  },
  screen: (w, d) => [R(-w / 2, -d / 2, w, d, 'none'), L(-w / 2, d / 2, w / 2, d / 2)],
  projector: (w, d) => [R(-w / 2, -d / 2, w, d), P([-w * 0.15, d / 2, 0, d * 0.25, w * 0.15, d / 2], 'solid')],
  camera: (w, d) => [
    R(-w * 0.35, -d / 2, w * 0.7, d * 0.7),
    P([-w * 0.25, d * 0.2, -w / 2, d / 2, w / 2, d / 2, w * 0.25, d * 0.2], 'none'),
  ],
  monitor: (w, d) => [R(-w / 2, -d / 2, w, d, 'none'), R(-w * 0.45, d * 0.1, w * 0.9, d * 0.3, 'solid')],
  power: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    P([w * 0.06, -d * 0.38, -w * 0.12, d * 0.04, w * 0.08, d * 0.0, -w * 0.06, d * 0.38], 'none', false),
  ],
  socket: (w, d) => [
    C(0, 0, Math.min(w, d) / 2),
    C(-w * 0.15, 0, Math.min(w, d) * 0.07, 'solid'),
    C(w * 0.15, 0, Math.min(w, d) * 0.07, 'solid'),
  ],
  ramp: (w, d) => [R(-w / 2, -d / 2, w, d), ...[-0.25, 0, 0.25].map((k) => L(w * k, -d / 2, w * k, d / 2))],
  stairs: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d)];
    const n = Math.max(2, Math.round(d / 0.3));
    for (let i = 1; i < n; i++) out.push(L(-w / 2, -d / 2 + (d * i) / n, w / 2, -d / 2 + (d * i) / n));
    return out;
  },
  exit: (w, d) => [
    R(-w / 2, -d / 2, w, d, 'soft'),
    P([-w * 0.3, 0, w * 0.25, 0], 'none', false),
    P([w * 0.05, -d * 0.25, w * 0.3, 0, w * 0.05, d * 0.25], 'none', false),
  ],
  barrier: (w, d) => {
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none')];
    const n = Math.max(2, Math.round(w / Math.max(d, 0.2)));
    for (let i = 0; i < n; i++) out.push(L(-w / 2 + (w * i) / n, d / 2, -w / 2 + (w * (i + 1)) / n, -d / 2));
    return out;
  },
  extinguisher: (w, d) => [C(0, 0, Math.min(w, d) / 2, 'soft'), T(0, 0, 'E', Math.min(w, d) * 0.6)],
  firstaid: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    R(-w * 0.1, -d * 0.32, w * 0.2, d * 0.64, 'solid'),
    R(-w * 0.32, -d * 0.1, w * 0.64, d * 0.2, 'solid'),
  ],
  zone: (w, d) => [{ t: 'rect', x: -w / 2, y: -d / 2, w, h: d, f: 'soft', dash: true }],
  table: (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', 0.02)],
  case: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    L(-w / 2, -d / 2, -w * 0.4, -d * 0.4),
    L(w / 2, -d / 2, w * 0.4, -d * 0.4),
    L(-w / 2, d / 2, -w * 0.4, d * 0.4),
    L(w / 2, d / 2, w * 0.4, d * 0.4),
  ],
  conga: (w, d) => circlesGrid(w, d, Math.max(1, Math.round(w / d)), 1, 0.46).map((p) => ({ ...p, f: 'soft' as Fill })),
  mallets: (w, d) => {
    const out: Prim[] = [P([-w / 2, -d * 0.2, w / 2, -d * 0.4, w / 2, d * 0.4, -w / 2, d * 0.2])];
    const n = Math.max(6, Math.round(w / 0.08));
    for (let i = 1; i < n; i++) out.push(L(-w / 2 + (w * i) / n, -d * 0.25, -w / 2 + (w * i) / n, d * 0.25));
    return out;
  },
  timpani: (w, d) => [C(0, 0, Math.min(w, d) / 2), C(0, 0, Math.min(w, d) * 0.08, 'solid')],
  antenna: (w, d) => [R(-w / 2, -d / 2, w, d), L(-w * 0.3, -d / 2, -w * 0.45, -d), L(w * 0.3, -d / 2, w * 0.45, -d)],
  fan: (w, d) => [
    C(0, 0, Math.min(w, d) / 2, 'none'),
    L(-w * 0.35, 0, w * 0.35, 0),
    L(0, -d * 0.35, 0, d * 0.35),
    C(0, 0, Math.min(w, d) * 0.1, 'solid'),
  ],
  vehicle: (w, d) => [R(-w / 2, -d / 2, w, d, 'soft', 0.1), R(-w / 2, d * 0.25, w, d * 0.25, 'none')],
  tent: (w, d) => [
    R(-w / 2, -d / 2, w, d, 'soft'),
    L(-w / 2, -d / 2, 0, 0),
    L(w / 2, -d / 2, 0, 0),
    L(-w / 2, d / 2, 0, 0),
    L(w / 2, d / 2, 0, 0),
  ],
  mixer: (w, d) => [R(-w / 2, -d / 2, w, d), ...[-0.3, -0.1, 0.1, 0.3].map((k) => L(w * k, -d * 0.1, w * k, d * 0.35))],
  shaker: labelBox('SH'),
  cable: (w, d) => [L(-w / 2, 0, w / 2, 0), C(-w / 2, 0, d * 0.3, 'solid'), C(w / 2, 0, d * 0.3, 'solid')],
  splitter: labelBox('SPL'),
  wireless: (w, d) => [
    R(-w / 2, -d / 2, w, d),
    L(-w * 0.35, -d / 2, -w * 0.35, -d / 2 - d * 0.6),
    L(w * 0.35, -d / 2, w * 0.35, -d / 2 - d * 0.6),
  ],
  mirrorball: (w, d) => [
    C(0, 0, Math.min(w, d) / 2),
    L(-w / 2, 0, w / 2, 0),
    L(0, -d / 2, 0, d / 2),
    C(0, 0, Math.min(w, d) * 0.25, 'none'),
  ],
};

export const GLYPH_NAMES = Object.keys(GLYPHS);

export function glyphPrims(glyph: string, w: number, d: number): Prim[] {
  return (GLYPHS[glyph] ?? box)(w, d);
}
