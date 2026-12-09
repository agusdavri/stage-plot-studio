/**
 * Simboli della pianta: famiglia "people" (ruoli sul palco e tecnici). Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 *
 * Stessa figura per tutti (spalle, testa, naso verso il pubblico, +y); cambia la
 * posa delle braccia e l'attributo. Mano destra della persona verso -x, sinistra verso +x.
 * I tecnici portano cuffia con microfono (o casco, auricolare) per distinguerli dai musicisti.
 */
import { C, E, L, P, PL, R, RC, TH, arc, qbez, tube, type Fill, type GlyphFn, type Prim } from '../glyphKit';

const TAU = Math.PI * 2;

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
/** ellisse ruotata */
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
/** superellisse (spalle) */
function shoulders(cx: number, cy: number, a: number, b: number, n = 2.8): number[] {
  const pts: number[] = [];
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * TAU;
    const c = Math.cos(t);
    const s = Math.sin(t);
    // petto leggermente più pieno davanti
    const bb = s > 0 ? b * 1.08 : b;
    pts.push(
      cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n),
      cy + bb * Math.sign(s) * Math.pow(Math.abs(s), 2 / n),
    );
  }
  return pts;
}

type XY = [number, number];
interface Pose {
  /** braccio sinistro (+x): gomito, mano in frazioni di w, d */
  l: [XY, XY];
  /** braccio destro (-x) */
  r: [XY, XY];
  /** disegnato sotto le braccia (strumenti, oggetti tenuti) */
  under?: (w: number, d: number, s: number) => Prim[];
  /** disegnato sopra tutto (cuffie, casco, oggetti sul viso) */
  over?: (w: number, d: number, s: number, hx: number, hy: number, hr: number) => Prim[];
  /** disegnato sotto il corpo (sgabello, gambe, mantello) */
  base?: (w: number, d: number, s: number) => Prim[];
  /** niente mani (mani nascoste) */
  hands?: boolean;
}
/** figura dall'alto: spalle, braccia a due segmenti, mani, testa con capelli e naso */
function figure(p: Pose): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const sy = -d * 0.08;
    const sh = w * 0.33;
    const hr = Math.min(s * 0.2, w * 0.16);
    const hy = -d * 0.04;
    const out: Prim[] = [];
    if (p.base) out.push(...p.base(w, d, s));
    // braccia sotto le spalle: curva morbida che passa per il gomito
    const arm = (sx: number, [[ex, ey], [hx2, hy2]]: [XY, XY]) => {
      const x0 = sx * sh * 0.9;
      const y0 = sy + d * 0.04;
      const ax = ex * w;
      const ay = ey * d;
      const bx = hx2 * w;
      const by = hy2 * d;
      const lerp = (p: number, q: number, t: number) => p + (q - p) * t;
      const pts = [x0, y0, lerp(x0, ax, 0.75), lerp(y0, ay, 0.75), lerp(ax, bx, 0.2), lerp(ay, by, 0.2), bx, by];
      return P(tube(pts, s * 0.075, s * 0.058), 'soft', true, 1);
    };
    out.push(arm(1, p.l), arm(-1, p.r));
    out.push(P(shoulders(0, sy, sh, d * 0.2), 'soft'));
    // scollo e scapole
    out.push(PL(arc(0, sy, sh * 0.62, d * 0.13, Math.PI * 1.15, Math.PI * 1.85, 10), TH * 0.5));
    if (p.under) out.push(...p.under(w, d, s));
    if (p.hands !== false) for (const [, [x, y]] of [p.l, p.r]) out.push(C(x * w, y * d, s * 0.062, 'mid', 1));
    // testa
    out.push(E(0, hy, hr * 0.92, hr, 'mid'));
    out.push(E(0, hy - hr * 0.22, hr * 0.8, hr * 0.74, 'strong', 0));
    out.push(P([-hr * 0.22, hy + hr * 0.9, 0, hy + hr * 1.32, hr * 0.22, hy + hr * 0.9], 'solid', true, 0));
    if (p.over) out.push(...p.over(w, d, s, 0, hy, hr));
    return out;
  };
}

const relaxed = (sx: number): [XY, XY] => [
  [sx * 0.4, 0.04],
  [sx * 0.39, 0.16],
];

// ------------------------------------------------------------------ attributi
/** cuffia da intercom: un padiglione, archetto, asta del microfono verso la bocca */
const headset = (_w: number, _d: number, s: number, hx: number, hy: number, hr: number): Prim[] => [
  PL(arc(hx, hy, hr * 1.02, hr * 0.5, Math.PI, Math.PI * 2, 10), 1.4),
  RC(hx + hr * 1.02, hy, hr * 0.34, hr * 0.62, 'solid', hr * 0.12, 0),
  PL(qbez(hx + hr * 1.08, hy + hr * 0.2, hx + hr * 0.9, hy + hr * 1.2, hx + hr * 0.25, hy + hr * 1.3, 6), 1.3),
  C(hx + hr * 0.22, hy + hr * 1.3, s * 0.022, 'solid', 0),
];
/** cuffie grandi a due padiglioni */
const headphones = (_w: number, _d: number, _s: number, hx: number, hy: number, hr: number): Prim[] => [
  PL(arc(hx, hy, hr * 1.04, hr * 0.62, Math.PI, Math.PI * 2, 10), 2),
  RC(hx - hr * 1.06, hy, hr * 0.42, hr * 0.74, 'solid', hr * 0.16, 0),
  RC(hx + hr * 1.06, hy, hr * 0.42, hr * 0.74, 'solid', hr * 0.16, 0),
];
/** microfono a mano: impugnatura e griglia */
const handMic = (x0: number, y0: number, x1: number, y1: number, s: number): Prim[] => [
  P(tube([x0, y0, x1, y1], s * 0.022, s * 0.032), 'strong', true, 0),
  C(x1, y1, s * 0.05, 'strong', TH),
  C(x1, y1, s * 0.025, 'bg', 0),
];
/** chitarra a tracolla: cassa al fianco destro, manico verso la mano sinistra */
function slungGuitar(w: number, d: number, s: number, bass: boolean): Prim[] {
  const bx = -w * 0.16;
  const by = d * 0.34;
  const nx = bass ? w * 0.5 : w * 0.44;
  const ny = bass ? d * 0.02 : d * 0.08;
  const a = Math.atan2(ny - by, nx - bx);
  const out: Prim[] = [];
  out.push(PL(qbez(nx - w * 0.06, ny + d * 0.02, w * 0.0, -d * 0.36, -w * 0.3, by - d * 0.02, 8), TH));
  out.push(P(tube([bx, by, nx, ny], s * 0.022, s * 0.022), 'mid', true, TH));
  if (bass) {
    out.push(rell(bx - s * 0.02, by + s * 0.02, s * 0.2, s * 0.13, a + 0.15, 'soft', 1));
    out.push(rbox(bx + s * 0.03, by, s * 0.05, s * 0.1, a, 'strong', 0));
    for (let i = 0; i < 4; i++) {
      const t = 0.94 + i * 0.02;
      out.push(C(bx + (nx - bx) * t, by + (ny - by) * t - s * 0.03, s * 0.014, 'solid', 0));
    }
    out.push(rbox(nx, ny, s * 0.12, s * 0.05, a, 'mid', TH));
  } else {
    out.push(rell(bx - s * 0.02, by + s * 0.01, s * 0.17, s * 0.14, a + 0.1, 'soft', 1));
    out.push(C(bx + s * 0.04, by - s * 0.01, s * 0.045, 'strong', 0));
    out.push(rbox(nx, ny, s * 0.08, s * 0.05, a, 'mid', TH));
  }
  return out;
}

// ------------------------------------------------------------------ simboli
export const GLYPHS: Record<string, GlyphFn> = {
  personMusician: figure({ l: relaxed(1), r: relaxed(-1) }),
  personSinger: figure({
    l: relaxed(1),
    r: [
      [-0.34, 0.22],
      [-0.1, 0.34],
    ],
    over: (w, d, s) => handMic(-w * 0.1, d * 0.34, -w * 0.02, d * 0.2, s),
  }),
  personGuitarist: figure({
    l: [
      [0.44, 0.12],
      [0.36, 0.14],
    ],
    r: [
      [-0.42, 0.1],
      [-0.12, 0.3],
    ],
    under: (w, d, s) => slungGuitar(w, d, s, false),
  }),
  personBassist: figure({
    l: [
      [0.46, 0.0],
      [0.42, 0.06],
    ],
    r: [
      [-0.42, 0.12],
      [-0.06, 0.3],
    ],
    under: (w, d, s) => slungGuitar(w, d, s, true),
  }),
  personDrummer: figure({
    l: [
      [0.4, 0.14],
      [0.22, 0.32],
    ],
    r: [
      [-0.4, 0.14],
      [-0.22, 0.32],
    ],
    base: (w, d) => [
      ...[-1, 1].map((sx) => R(sx * w * 0.16 - w * 0.07, d * 0.02, w * 0.14, d * 0.42, 'soft', w * 0.06, 1)),
    ],
    over: (w, d, s) => [
      L(-w * 0.22, d * 0.32, -w * 0.04, d * 0.5, 1.4),
      L(w * 0.22, d * 0.32, w * 0.06, d * 0.5, 1.4),
      C(-w * 0.04, d * 0.5, s * 0.015, 'solid', 0),
      C(w * 0.06, d * 0.5, s * 0.015, 'solid', 0),
    ],
  }),
  personKeyboardist: figure({
    l: [
      [0.42, 0.16],
      [0.26, 0.36],
    ],
    r: [
      [-0.42, 0.16],
      [-0.22, 0.36],
    ],
    under: (w, d, s) => {
      const out: Prim[] = [R(-w * 0.5, d * 0.3, w, d * 0.2, 'bg', s * 0.01, 1)];
      for (let i = 1; i < 16; i++)
        out.push(L(-w * 0.5 + (w * i) / 16, d * 0.3, -w * 0.5 + (w * i) / 16, d * 0.5, TH * 0.4));
      for (let i = 0; i < 15; i++)
        if (i % 7 !== 2 && i % 7 !== 6)
          out.push(R(-w * 0.5 + (w * (i + 0.7)) / 16, d * 0.38, (w / 16) * 0.6, d * 0.12, 'solid', 0, 0));
      return out;
    },
  }),
  personPercussionist: figure({
    l: [
      [0.44, 0.18],
      [0.24, 0.32],
    ],
    r: [
      [-0.44, 0.18],
      [-0.24, 0.32],
    ],
    under: (w, d, s) =>
      [-1, 1].flatMap((sx) => [
        C(sx * w * 0.24, d * 0.32, s * 0.17, 'strong', 1),
        C(sx * w * 0.24, d * 0.32, s * 0.14, 'bg', TH),
      ]),
  }),
  personDj: figure({
    l: [
      [0.44, 0.16],
      [0.26, 0.36],
    ],
    r: [
      [-0.48, 0.04],
      [-0.2, -0.06],
    ],
    under: (w, d, s) => [
      C(w * 0.26, d * 0.4, s * 0.2, 'mid', 1),
      C(w * 0.26, d * 0.4, s * 0.15, 'strong', TH),
      C(w * 0.26, d * 0.4, s * 0.02, 'bg', 0),
    ],
    over: headphones,
  }),
  personMc: figure({
    l: [
      [0.5, 0.12],
      [0.46, 0.34],
    ],
    r: [
      [-0.36, 0.24],
      [-0.14, 0.3],
    ],
    over: (w, d, s) => [
      ...handMic(-w * 0.14, d * 0.3, -w * 0.06, d * 0.18, s),
      rbox(w * 0.42, d * 0.42, s * 0.18, s * 0.12, 0.3, 'bg', 1),
    ],
  }),
  personDancer: figure({
    l: [
      [0.44, -0.24],
      [0.5, -0.44],
    ],
    r: [
      [-0.44, 0.2],
      [-0.5, 0.42],
    ],
    base: (w, d, s) => [
      rell(w * 0.14, d * 0.32, s * 0.08, s * 0.24, -0.35, 'soft', 1),
      E(w * 0.22, d * 0.48, s * 0.05, s * 0.04, 'mid', 0),
    ],
  }),
  personConductor: figure({
    l: [
      [0.46, 0.14],
      [0.32, 0.32],
    ],
    r: [
      [-0.46, 0.14],
      [-0.32, 0.32],
    ],
    base: (w, d, s) => [
      R(-w * 0.5, -d * 0.5, w, d, 'bg', s * 0.04, TH),
      R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.88, 'none', s * 0.03, TH * 0.5),
    ],
    over: (w, d, s) => [L(-w * 0.32, d * 0.32, -w * 0.02, d * 0.5, 1.6), C(-w * 0.02, d * 0.5, s * 0.02, 'solid', 0)],
  }),
  personChoir: figure({
    l: [
      [0.4, 0.16],
      [0.2, 0.36],
    ],
    r: [
      [-0.4, 0.16],
      [-0.2, 0.36],
    ],
    under: (w, d, s) => [
      rbox(-w * 0.1, d * 0.36, w * 0.2, d * 0.26, 0.12, 'strong', 1),
      rbox(w * 0.1, d * 0.36, w * 0.2, d * 0.26, -0.12, 'strong', 1),
      rbox(-w * 0.1, d * 0.36, w * 0.15, d * 0.18, 0.12, 'bg', 0),
      rbox(w * 0.1, d * 0.36, w * 0.15, d * 0.18, -0.12, 'bg', 0),
      L(0, d * 0.24, 0, d * 0.48, 1),
      C(0, d * 0.24, s * 0.01, 'solid', 0),
    ],
  }),
  personHorn: figure({
    l: [
      [0.34, 0.18],
      [0.1, 0.3],
    ],
    r: [
      [-0.34, 0.18],
      [-0.08, 0.24],
    ],
    over: (w, d, s) => [
      P(tube([0, d * 0.12, 0, d * 0.36], s * 0.02, s * 0.03), 'mid', true, TH),
      P([-s * 0.04, d * 0.36, s * 0.04, d * 0.36, s * 0.13, d * 0.5, -s * 0.13, d * 0.5], 'mid', true, 1),
      E(0, d * 0.495, s * 0.13, d * 0.015, 'strong', 0),
      ...[0.2, 0.26, 0.32].map((k) => C(w * 0.06, d * k, s * 0.03, 'strong', 0)),
    ],
  }),
  personStrings: figure({
    l: [
      [0.46, 0.2],
      [0.34, 0.42],
    ],
    r: [
      [-0.46, 0.06],
      [-0.36, 0.28],
    ],
    under: (w, d, s) => [
      rell(w * 0.18, d * 0.2, s * 0.09, s * 0.2, -0.55, 'mid', 1),
      rbox(w * 0.28, d * 0.36, s * 0.24, s * 0.035, 0.95, 'strong', 0),
      C(w * 0.34, d * 0.44, s * 0.03, 'strong', 0),
    ],
    over: (w, d) => [L(-w * 0.48, d * 0.34, w * 0.26, d * 0.1, 1.2)],
  }),
  personActor: figure({
    l: [
      [0.32, 0.18],
      [0.12, 0.2],
    ],
    r: [
      [-0.5, 0.2],
      [-0.42, 0.46],
    ],
    base: (w, d) => [
      P(
        [
          ...arc(0, -d * 0.1, w * 0.48, d * 0.38, Math.PI * 0.95, Math.PI * 2.05, 16),
          w * 0.36,
          d * 0.06,
          -w * 0.36,
          d * 0.06,
        ],
        'mid',
        true,
        1,
      ),
    ],
  }),
  personSpeaker: figure({
    l: [
      [0.42, 0.16],
      [0.3, 0.32],
    ],
    r: [
      [-0.42, 0.16],
      [-0.3, 0.32],
    ],
    under: (w, d, s) => [
      P([-w * 0.36, d * 0.3, w * 0.36, d * 0.3, w * 0.3, d * 0.5, -w * 0.3, d * 0.5], 'mid', true, 1),
      R(-w * 0.18, d * 0.33, w * 0.36, d * 0.12, 'bg', 0, TH),
      PL(qbez(w * 0.14, d * 0.46, w * 0.12, d * 0.3, w * 0.04, d * 0.2, 6), 1.2),
      C(w * 0.04, d * 0.2, s * 0.025, 'strong', 0),
    ],
  }),

  // ---------------------------------------------------------------- tecnici
  techBackliner: figure({
    l: [
      [0.4, 0.18],
      [0.26, 0.34],
    ],
    r: [
      [-0.4, 0.18],
      [-0.2, 0.34],
    ],
    under: (w, d, s) => [
      P(tube([-w * 0.1, d * 0.38, w * 0.5, d * 0.36], s * 0.022, s * 0.022), 'mid', true, TH),
      rell(-w * 0.28, d * 0.4, s * 0.17, s * 0.11, 0, 'soft', 1),
      C(-w * 0.2, d * 0.4, s * 0.035, 'strong', 0),
    ],
    over: headset,
  }),
  techStageManager: figure({
    l: [
      [0.42, 0.18],
      [0.22, 0.34],
    ],
    r: [
      [-0.42, 0.14],
      [-0.16, 0.34],
    ],
    under: (w, d, s) => [
      rbox(w * 0.16, d * 0.36, s * 0.26, s * 0.32, 0.12, 'bg', 1),
      rbox(w * 0.15, d * 0.22, s * 0.12, s * 0.04, 0.12, 'solid', 0),
      ...[0.34, 0.4, 0.46].map((k) => rbox(w * 0.16, d * k, s * 0.16, s * 0.008, 0.12, 'mid', 0)),
    ],
    over: (w, d, s, hx, hy, hr) => [...headset(w, d, s, hx, hy, hr), L(-w * 0.16, d * 0.34, -w * 0.06, d * 0.44, 1.4)],
  }),
  techMonitor: figure({
    l: [
      [0.42, 0.16],
      [0.24, 0.36],
    ],
    r: [
      [-0.42, 0.16],
      [-0.2, 0.36],
    ],
    under: (w, d, s) => {
      const out: Prim[] = [R(-w * 0.48, d * 0.3, w * 0.96, d * 0.2, 'strong', s * 0.01, 1)];
      for (let i = 0; i < 8; i++) {
        const x = -w * 0.42 + (i * w * 0.84) / 7;
        out.push(
          L(x, d * 0.33, x, d * 0.47, TH * 0.6),
          RC(x, d * (0.36 + ((i * 3) % 5) * 0.02), w * 0.04, d * 0.03, 'bg', 0, 0),
        );
      }
      return out;
    },
    over: headphones,
  }),
  techFoh: figure({
    l: [
      [0.4, 0.18],
      [0.22, 0.36],
    ],
    r: [
      [-0.4, 0.18],
      [-0.22, 0.36],
    ],
    under: (w, d, s) => {
      const out: Prim[] = [
        R(-w * 0.24, d * 0.24, w * 0.48, d * 0.26, 'strong', s * 0.02, 1),
        R(-w * 0.2, d * 0.27, w * 0.4, d * 0.2, 'bg', 0, 0),
      ];
      for (let i = 0; i < 5; i++)
        out.push(
          L(-w * 0.15 + i * w * 0.075, d * 0.3, -w * 0.15 + i * w * 0.075, d * 0.44, TH * 0.5),
          RC(-w * 0.15 + i * w * 0.075, d * (0.33 + (i % 3) * 0.04), w * 0.04, d * 0.02, 'solid', 0, 0),
        );
      return out;
    },
    over: headset,
  }),
  techLd: figure({
    l: [
      [0.42, 0.16],
      [0.26, 0.36],
    ],
    r: [
      [-0.42, 0.16],
      [-0.22, 0.36],
    ],
    under: (w, d, s) => [
      R(-w * 0.48, d * 0.3, w * 0.96, d * 0.2, 'mid', s * 0.01, 1),
      R(-w * 0.1, d * 0.32, w * 0.2, d * 0.11, 'strong', 0, 0),
      ...[-0.36, 0.36].map((k) => C(w * k, d * 0.4, s * 0.06, 'bg', 1)),
      ...[-0.18, 0.18].map((k) => C(w * k, d * 0.42, s * 0.035, 'strong', 0)),
    ],
    over: headset,
  }),
  techVideo: figure({
    l: [
      [0.4, 0.2],
      [0.18, 0.38],
    ],
    r: [
      [-0.4, 0.16],
      [-0.2, 0.3],
    ],
    under: (w, d, s) => [
      R(-w * 0.3, d * 0.28, w * 0.6, d * 0.22, 'strong', s * 0.02, 1),
      C(w * 0.16, d * 0.39, s * 0.08, 'mid', 1),
      C(w * 0.16, d * 0.39, s * 0.03, 'solid', 0),
      ...[-0.22, -0.14, -0.06].map((k) => RC(w * k, d * 0.42, w * 0.05, d * 0.05, 'bg', 0, 0)),
    ],
    over: headset,
  }),
  techRigger: figure({
    l: relaxed(1),
    r: [
      [-0.42, 0.12],
      [-0.3, 0.3],
    ],
    under: (w, d, s) => [
      // imbracatura e matassa di corda sulla spalla
      L(-w * 0.2, -d * 0.24, w * 0.2, d * 0.08, 1.2),
      L(w * 0.2, -d * 0.24, -w * 0.2, d * 0.08, 1.2),
      C(w * 0.28, -d * 0.1, s * 0.13, 'none', 1.6),
      C(w * 0.28, -d * 0.1, s * 0.09, 'none', 1.2),
      RC(-w * 0.3, d * 0.36, s * 0.08, s * 0.12, 'strong', s * 0.04, 0),
    ],
    over: (_w, _d, s, hx, hy, hr) => [
      E(hx, hy, hr * 1.22, hr * 1.28, 'mid', 1),
      E(hx, hy - hr * 0.05, hr * 0.9, hr * 0.96, 'soft', TH),
      L(hx, hy - hr * 0.95, hx, hy + hr * 0.85, 1.4),
      C(hx, hy + hr * 0.6, s * 0.025, 'solid', 0),
    ],
  }),
  techRunner: figure({
    l: [
      [0.42, -0.16],
      [0.34, -0.34],
    ],
    r: [
      [-0.4, 0.2],
      [-0.22, 0.42],
    ],
    base: (w, d, s) => [rbox(w * 0.44, d * 0.06, s * 0.14, s * 0.24, 0.2, 'mid', 1)],
    under: (w, d) => [L(-w * 0.26, -d * 0.24, w * 0.4, d * 0.02, 1.4)],
    over: (w, d, s) => [
      RC(-w * 0.22, d * 0.4, s * 0.09, s * 0.14, 'strong', s * 0.02, 0),
      L(-w * 0.24, d * 0.47, -w * 0.25, d * 0.52, 1.6),
      RC(-w * 0.22, d * 0.37, s * 0.05, s * 0.04, 'bg', 0, 0),
    ],
  }),
  techSecurity: figure({
    // braccia conserte, auricolare a spirale
    l: [
      [0.4, 0.2],
      [-0.2, 0.22],
    ],
    r: [
      [-0.4, 0.2],
      [0.2, 0.26],
    ],
    over: (_w, d, s, hx, hy, hr) => {
      const pts: number[] = [];
      for (let i = 0; i <= 12; i++)
        pts.push(hx + hr * 0.95 + (i % 2 ? s * 0.025 : -s * 0.01), hy + hr * 0.1 - (i * d * 0.2) / 12);
      return [C(hx + hr * 0.95, hy + hr * 0.1, s * 0.035, 'solid', 0), PL(pts, 1)];
    },
  }),
  techCamera: figure({
    l: [
      [0.36, 0.26],
      [-0.12, 0.36],
    ],
    r: [
      [-0.48, 0.06],
      [-0.3, 0.24],
    ],
    over: (w, d, s, hx, hy, hr) => [
      ...headset(w, d, s, hx, hy, hr),
      R(-w * 0.36, -d * 0.36, w * 0.16, d * 0.72, 'strong', s * 0.02, 1),
      RC(-w * 0.28, d * 0.4, w * 0.2, d * 0.12, 'mid', s * 0.02, 1),
      E(-w * 0.28, d * 0.46, w * 0.09, d * 0.03, 'bg', TH),
      RC(-w * 0.18, d * 0.0, w * 0.06, d * 0.1, 'mid', s * 0.01, TH),
      RC(-w * 0.28, -d * 0.4, w * 0.1, d * 0.06, 'solid', 0, 0),
    ],
  }),
};

export const ITEMS: Record<string, string[]> = {
  personMusician: ['person-musician'],
  personSinger: ['person-singer'],
  personGuitarist: ['person-guitarist'],
  personBassist: ['person-bassist'],
  personDrummer: ['person-drummer'],
  personKeyboardist: ['person-keyboardist'],
  personPercussionist: ['person-percussionist'],
  personDj: ['person-dj'],
  personMc: ['person-mc'],
  personDancer: ['person-dancer'],
  personConductor: ['person-conductor'],
  personChoir: ['person-choir-member'],
  personHorn: ['person-horn-player'],
  personStrings: ['person-string-player'],
  personActor: ['person-actor'],
  personSpeaker: ['person-speaker'],
  techBackliner: ['tech-backliner'],
  techStageManager: ['tech-stage-manager'],
  techMonitor: ['tech-monitor-eng'],
  techFoh: ['tech-foh-eng'],
  techLd: ['tech-ld'],
  techVideo: ['tech-video-op'],
  techRigger: ['tech-rigger'],
  techRunner: ['tech-runner'],
  techSecurity: ['tech-security'],
  techCamera: ['tech-camera-op'],
};

export const VARIANTS: string[][] = [];
