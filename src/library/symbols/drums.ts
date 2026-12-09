/**
 * Simboli della pianta: famiglia "drums" (batteria e percussioni). Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 *
 * Batteria vista dall'alto con il batterista dietro (-y) rivolto al pubblico (+y):
 * mano destra del batterista verso -x (timpano, ride), sinistra verso +x (hi-hat).
 */
import { C, E, L, P, PL, R, RC, TH, arc, qbez, type Fill, type GlyphFn, type Prim } from '../glyphKit';

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ aiuti
/** rettangolo ruotato (centro, lato lungo lungo l'angolo a) */
function rbox(cx: number, cy: number, len: number, wid: number, a: number, f: Fill = 'soft', sw?: number): Prim {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const hx = len / 2;
  const hy = wid / 2;
  const pts = [-hx, -hy, hx, -hy, hx, hy, -hx, hy];
  const out: number[] = [];
  for (let i = 0; i < 8; i += 2) out.push(cx + pts[i] * c - pts[i + 1] * s, cy + pts[i] * s + pts[i + 1] * c);
  return P(out, f, true, sw);
}
/** ellisse ruotata */
function rell(cx: number, cy: number, rx: number, ry: number, a: number, f: Fill = 'soft', sw?: number): Prim {
  const pts: number[] = [];
  const c = Math.cos(a);
  const sn = Math.sin(a);
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * TAU;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push(cx + x * c - y * sn, cy + x * sn + y * c);
  }
  return P(pts, f, true, sw);
}
/** linguetta radiale da r0 a r1 all'angolo a */
const tab = (cx: number, cy: number, a: number, r0: number, r1: number, wid: number, f: Fill = 'strong', sw = 0) =>
  rbox(cx + Math.cos(a) * ((r0 + r1) / 2), cy + Math.sin(a) * ((r0 + r1) / 2), r1 - r0, wid, a, f, sw);
/** punto a raggio r e angolo a */
const at = (cx: number, cy: number, r: number, a: number): [number, number] => [
  cx + Math.cos(a) * r,
  cy + Math.sin(a) * r,
];

// ------------------------------------------------------------------ pezzi della batteria
/** cassa vista dall'alto: fusto, cerchi alle due estremità, tiranti, puntali; pedale opzionale dietro */
function kickTop(cx: number, cy: number, dia: number, depth: number, pedal: boolean): Prim[] {
  const sw = dia * 0.86;
  const hoop = depth * 0.1;
  const out: Prim[] = [];
  // puntali: verso il fronte, divaricati
  for (const sx of [-1, 1]) {
    const x0 = cx + (sx * sw) / 2;
    const y0 = cy + depth * 0.22;
    const x1 = cx + (sx * dia) / 2;
    const y1 = cy + depth * 0.46;
    out.push(L(x0, y0, x1, y1, 1.3), C(x1, y1, dia * 0.025, 'solid', 0));
  }
  out.push(RC(cx, cy, sw, depth, 'soft', dia * 0.02));
  // cerchi (bordi delle pelli)
  out.push(RC(cx, cy - depth / 2 + hoop / 2, sw * 1.04, hoop, 'mid', hoop * 0.3, TH));
  out.push(RC(cx, cy + depth / 2 - hoop / 2, sw * 1.04, hoop, 'mid', hoop * 0.3, TH));
  // tiranti sui due lati e piastra del supporto tom al centro
  for (const sx of [-1, 1])
    for (const k of [-0.32, 0.32])
      out.push(RC(cx + sx * sw * 0.47, cy + depth * k, dia * 0.06, depth * 0.08, 'strong', 0, 0));
  out.push(RC(cx, cy - depth * 0.05, dia * 0.12, depth * 0.16, 'strong', dia * 0.015, 0));
  if (pedal) {
    // pedale: pedana e battente verso il batterista
    const py = cy - depth / 2;
    out.push(
      P(
        [
          cx - dia * 0.09,
          py - depth * 0.08,
          cx + dia * 0.09,
          py - depth * 0.08,
          cx + dia * 0.07,
          py - depth * 0.62,
          cx - dia * 0.07,
          py - depth * 0.62,
        ],
        'mid',
        true,
        TH,
      ),
      RC(cx, py - depth * 0.08, dia * 0.3, depth * 0.06, 'strong', 0, 0),
      C(cx, py - depth * 0.55, dia * 0.025, 'solid', 0),
    );
  }
  return out;
}
/** rullante: pelle, 10 tiranti, cordiera con levetta da un lato e attacco dall'altro */
function snareTop(cx: number, cy: number, r: number): Prim[] {
  const out: Prim[] = [];
  // levetta della cordiera (lato esterno) e attacco opposto
  out.push(tab(cx, cy, 0, r * 0.82, r * 1.12, r * 0.2, 'strong', TH));
  out.push(tab(cx, cy, 0, r * 1.02, r * 1.18, r * 0.08, 'solid', 0));
  out.push(tab(cx, cy, Math.PI, r * 0.86, r * 1.06, r * 0.16, 'mid', TH));
  out.push(C(cx, cy, r * 0.97, 'mid'), C(cx, cy, r * 0.86, 'bg', TH));
  for (let i = 0; i < 10; i++) {
    const [x, y] = at(cx, cy, r * 0.915, (i / 10) * TAU + TAU / 20);
    out.push(C(x, y, r * 0.045, 'solid', 0));
  }
  // cordiera vista attraverso la pelle (segno convenzionale)
  for (const k of [-0.36, -0.12, 0.12, 0.36])
    out.push(L(cx - r * 0.66, cy + r * k, cx + r * 0.66, cy + r * k, TH * 0.7));
  return out;
}
/** tom da rack: pelle, 6 tiranti, staffa con braccio del supporto */
function rackTomTop(cx: number, cy: number, r: number, armA: number | null, lugs = 6): Prim[] {
  const out: Prim[] = [];
  if (armA !== null) {
    const [x1, y1] = at(cx, cy, r * 1.55, armA);
    const [x0, y0] = at(cx, cy, r * 0.9, armA);
    out.push(L(x0, y0, x1, y1, 1.6), C(x1, y1, r * 0.1, 'strong', 0));
    out.push(tab(cx, cy, armA, r * 0.86, r * 1.14, r * 0.3, 'strong', TH));
  }
  out.push(C(cx, cy, r, 'soft'), C(cx, cy, r * 0.84, 'bg', TH));
  for (let i = 0; i < lugs; i++)
    out.push(tab(cx, cy, (i / lugs) * TAU + TAU / (lugs * 2), r * 0.9, r * 1.06, r * 0.1, 'solid'));
  return out;
}
/** timpano da terra: pelle, 8 tiranti, 3 gambe che sporgono */
function floorTomTop(cx: number, cy: number, r: number, rot = 0): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < 3; i++) {
    const a = rot + Math.PI / 2 + (i * TAU) / 3;
    const [x0, y0] = at(cx, cy, r * 0.95, a);
    const [x1, y1] = at(cx, cy, r * 1.22, a);
    out.push(
      L(x0, y0, x1, y1, 1.5),
      C(x1, y1, r * 0.06, 'solid', 0),
      tab(cx, cy, a, r * 0.88, r * 1.06, r * 0.18, 'strong', TH),
    );
  }
  out.push(C(cx, cy, r, 'soft'), C(cx, cy, r * 0.86, 'bg', TH), C(cx, cy, r * 0.5, 'none', TH * 0.4));
  for (let i = 0; i < 8; i++) out.push(tab(cx, cy, (i / 8) * TAU + TAU / 16, r * 0.9, r * 1.04, r * 0.08, 'solid'));
  return out;
}
/** ride: piatto grande, molti solchi, campana larga */
function rideTop(cx: number, cy: number, r: number, rivets = false): Prim[] {
  const out: Prim[] = [C(cx, cy, r, 'soft')];
  for (const k of [0.82, 0.64, 0.46]) out.push(C(cx, cy, r * k, 'none', TH * 0.5));
  out.push(C(cx, cy, r * 0.3, 'mid', TH), C(cx, cy, r * 0.07, 'solid', 0));
  if (rivets)
    for (let i = 0; i < 6; i++) {
      const [x, y] = at(cx, cy, r * 0.9, (i / 6) * TAU);
      out.push(C(x, y, r * 0.035, 'solid', 0));
    }
  return out;
}
/** crash: medio, bordo sottile, campana piccola, feltro */
function crashTop(cx: number, cy: number, r: number): Prim[] {
  return [
    C(cx, cy, r, 'soft'),
    C(cx, cy, r * 0.94, 'none', TH * 0.4),
    C(cx, cy, r * 0.58, 'none', TH * 0.5),
    C(cx, cy, r * 0.2, 'mid', TH),
    C(cx, cy, r * 0.1, 'strong', 0),
  ];
}
/** china: bordo rovesciato (flangia) e campana cilindrica piatta */
function chinaTop(cx: number, cy: number, r: number): Prim[] {
  const n = 16;
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const [x, y] = at(cx, cy, i % 2 ? r * 0.96 : r, (i / (n * 2)) * TAU);
    pts.push(x, y);
  }
  return [
    P(pts, 'mid'),
    C(cx, cy, r * 0.8, 'soft', TH),
    C(cx, cy, r * 0.55, 'none', TH * 0.5),
    RC(cx, cy, r * 0.4, r * 0.4, 'strong', r * 0.06, TH),
    C(cx, cy, r * 0.08, 'bg', 0),
  ];
}
/** splash: piccolo, liscio, campana minima e bordo marcato */
function splashTop(cx: number, cy: number, r: number): Prim[] {
  return [C(cx, cy, r, 'soft', 1.3), C(cx, cy, r * 0.5, 'none', TH * 0.5), C(cx, cy, r * 0.16, 'solid', 0)];
}
/** hi-hat: due piatti sfalsati, frizione, asta con pedale verso il batterista */
function hihatTop(cx: number, cy: number, r: number, stand: boolean): Prim[] {
  const out: Prim[] = [];
  if (stand) {
    // treppiede e pedale (verso -y)
    for (const a of [Math.PI * 0.25, Math.PI * 0.75]) {
      const [x, y] = at(cx, cy, r * 1.05, a);
      out.push(L(cx, cy, x, y, 1.3), C(x, y, r * 0.06, 'solid', 0));
    }
    out.push(
      P(
        [
          cx - r * 0.2,
          cy - r * 0.5,
          cx + r * 0.2,
          cy - r * 0.5,
          cx + r * 0.16,
          cy - r * 1.4,
          cx - r * 0.16,
          cy - r * 1.4,
        ],
        'mid',
        true,
        TH,
      ),
      RC(cx, cy - r * 1.34, r * 0.36, r * 0.1, 'strong', 0, 0),
    );
  }
  out.push(
    C(cx + r * 0.08, cy + r * 0.08, r * 0.92, 'mid', TH),
    C(cx, cy, r * 0.92, 'soft'),
    C(cx, cy, r * 0.62, 'none', TH * 0.5),
    C(cx, cy, r * 0.26, 'mid', TH),
    RC(cx, cy, r * 0.16, r * 0.16, 'strong', 0, 0),
  );
  return out;
}
/** sgabello rotondo con tre piedi */
function throneTop(cx: number, cy: number, r: number, legs = true): Prim[] {
  const out: Prim[] = [];
  if (legs)
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 3;
      const [x, y] = at(cx, cy, r * 1.3, a);
      out.push(L(cx, cy, x, y, 1.5), RC(x, y, r * 0.26, r * 0.26, 'solid', r * 0.08, 0));
    }
  out.push(C(cx, cy, r, 'strong'), C(cx, cy, r * 0.78, 'mid', TH), C(cx, cy, r * 0.12, 'bg', 0));
  return out;
}

// ------------------------------------------------------------------ kit completi
type Piece =
  | ['kick', number, number, number]
  | [
      'snare' | 'tom' | 'floor' | 'hh' | 'ride' | 'sizzle' | 'crash' | 'china' | 'splash' | 'throne',
      number,
      number,
      number,
    ];
/** batteria: pezzi in metri per il tappeto nominale W0×D0, scalati sul rettangolo reale */
function kit(W0: number, D0: number, pieces: Piece[]): GlyphFn {
  return (w, d) => {
    const fx = w / W0;
    const fy = d / D0;
    const fr = Math.min(fx, fy);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', Math.min(w, d) * 0.05, TH * 0.6)];
    const order = ['throne', 'kick', 'floor', 'snare', 'tom', 'hh', 'splash', 'crash', 'sizzle', 'ride', 'china'];
    const sorted = [...pieces].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    for (const [t, x0, y0, r0] of sorted) {
      const x = x0 * fx * 1.06;
      const y = y0 * fy * 1.06;
      const r = r0 * fr * 1.12;
      if (t === 'kick') out.push(...kickTop(x, y, r * 2, r * 1.6, true));
      else if (t === 'snare') out.push(...snareTop(x, y, r));
      else if (t === 'tom') out.push(...rackTomTop(x, y, r, null));
      else if (t === 'floor') out.push(...floorTomTop(x, y, r, x < 0 ? 0.3 : -0.3));
      else if (t === 'hh') out.push(...hihatTop(x, y, r, true));
      else if (t === 'ride') out.push(...rideTop(x, y, r));
      else if (t === 'sizzle') out.push(...rideTop(x, y, r, true));
      else if (t === 'crash') out.push(...crashTop(x, y, r));
      else if (t === 'china') out.push(...chinaTop(x, y, r));
      else if (t === 'splash') out.push(...splashTop(x, y, r));
      else out.push(...throneTop(x, y, r));
    }
    return out;
  };
}

// ------------------------------------------------------------------ percussioni: aiuti
/** fila di barre di una tastiera a percussione (naturali vicino al musicista, -y) */
function barRows(
  x0: number,
  x1: number,
  yNat: number,
  yAcc: number,
  nNat: number,
  lenLow: number,
  lenHigh: number,
  widK: number,
  fNat: Fill,
  fAcc: Fill,
  nodes: boolean,
): Prim[] {
  const out: Prim[] = [];
  const bw = (x1 - x0) / nNat;
  const len = (i: number) => lenLow + ((lenHigh - lenLow) * i) / Math.max(1, nNat - 1);
  for (let i = 0; i < nNat; i++) {
    const x = x0 + bw * (i + 0.5);
    const l = len(i);
    out.push(RC(x, yNat, bw * widK, l, fNat, bw * 0.12, TH * 0.7));
    if (nodes) out.push(C(x, yNat - l * 0.28, bw * 0.08, 'solid', 0), C(x, yNat + l * 0.28, bw * 0.08, 'solid', 0));
    // alterazioni tra i naturali (schema 2-3 come il pianoforte, partendo da do)
    const k = i % 7;
    if (i < nNat - 1 && k !== 2 && k !== 6) {
      const xa = x + bw * 0.5;
      const la = len(i + 0.5) * 0.92;
      out.push(RC(xa, yAcc, bw * widK, la, fAcc, bw * 0.12, TH * 0.7));
      if (nodes)
        out.push(C(xa, yAcc - la * 0.28, bw * 0.08, 'solid', 0), C(xa, yAcc + la * 0.28, bw * 0.08, 'solid', 0));
    }
  }
  return out;
}
/** telaio trapezio delle tastiere a percussione: basso a sinistra (più profondo) */
const malletFrame = (w: number, d: number, kLow: number, kHigh: number, f: Fill = 'none'): Prim =>
  P([-w / 2, -d * kLow, w / 2, -d * kHigh, w / 2, d * kHigh, -w / 2, d * kLow], f, true, TH);

/** set di conghe: n fusti con bordo spesso, ventre più largo della pelle e tiranti laterali */
function congaSet(n: number): GlyphFn {
  return (w, d) => {
    const cw = w / n;
    const out: Prim[] = [];
    const sizes = n === 2 ? [0.94, 1] : [0.88, 0.94, 1];
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + cw * (i + 0.5);
      const cy = n === 3 && i === 1 ? -d * 0.08 : d * 0.04;
      const R0 = Math.min(cw * 0.5, d * 0.46) * sizes[i];
      const r = R0 * 0.82;
      // supporto a cesto
      out.push(C(cx, cy, R0, 'soft', TH * 0.6));
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * TAU + 0.2 * i;
        out.push(
          tab(cx, cy, a, r * 0.92, r * 1.18, r * 0.12, 'strong'),
          C(...at(cx, cy, r * 1.18, a), r * 0.07, 'mid', 0),
        );
      }
      out.push(C(cx, cy, r, 'strong'), C(cx, cy, r * 0.84, 'bg', TH));
    }
    return out;
  };
}
/** fusto visto di lato (grancassa): cerchi alle estremità x e tiranti a T */
function sideShell(cx: number, cy: number, len: number, dia: number): Prim[] {
  const out: Prim[] = [RC(cx, cy, len, dia, 'soft', dia * 0.03)];
  const hoop = len * 0.07;
  for (const sx of [-1, 1]) {
    out.push(RC(cx + sx * (len / 2 - hoop / 2), cy, hoop, dia * 1.04, 'mid', hoop * 0.3, TH));
    for (let i = 0; i < 6; i++) {
      const y = cy - dia * 0.42 + (dia * 0.84 * i) / 5;
      out.push(
        L(cx + sx * (len / 2 - hoop), y, cx + sx * (len / 2 - hoop * 2.6), y, TH),
        C(cx + sx * (len / 2 - hoop * 2.6), y, dia * 0.02, 'solid', 0),
      );
    }
  }
  return out;
}

// ------------------------------------------------------------------ simboli
export const GLYPHS: Record<string, GlyphFn> = {
  drumKit4: kit(2, 1.8, [
    ['throne', 0, -0.58, 0.17],
    ['kick', 0, 0.22, 0.28],
    ['snare', 0.28, -0.16, 0.18],
    ['hh', 0.6, -0.12, 0.18],
    ['tom', 0.1, 0.04, 0.16],
    ['floor', -0.42, -0.14, 0.2],
    ['crash', 0.5, 0.36, 0.23],
    ['ride', -0.5, 0.3, 0.26],
  ]),
  drumKit5: kit(2.2, 2, [
    ['throne', 0, -0.64, 0.17],
    ['kick', 0, 0.26, 0.28],
    ['snare', 0.3, -0.18, 0.18],
    ['hh', 0.64, -0.14, 0.18],
    ['tom', 0.17, 0.06, 0.13],
    ['tom', -0.15, 0.06, 0.15],
    ['floor', -0.46, -0.16, 0.2],
    ['crash', 0.56, 0.4, 0.23],
    ['ride', -0.58, 0.32, 0.26],
  ]),
  drumKit6: kit(2.4, 2.1, [
    ['throne', 0, -0.68, 0.17],
    ['kick', 0, 0.26, 0.28],
    ['snare', 0.3, -0.2, 0.18],
    ['hh', 0.64, -0.18, 0.18],
    ['tom', 0.18, 0.06, 0.13],
    ['tom', -0.14, 0.05, 0.15],
    ['floor', -0.42, -0.22, 0.19],
    ['floor', -0.7, 0.04, 0.21],
    ['crash', 0.55, 0.42, 0.23],
    ['crash', 0.86, 0.16, 0.2],
    ['splash', 0.08, 0.6, 0.13],
    ['ride', -0.5, 0.44, 0.26],
    ['china', -0.86, 0.44, 0.2],
  ]),
  drumKitJazz: kit(1.8, 1.6, [
    ['throne', 0, -0.5, 0.16],
    ['kick', 0, 0.2, 0.23],
    ['snare', 0.25, -0.14, 0.18],
    ['hh', 0.54, -0.1, 0.18],
    ['tom', 0.06, 0.04, 0.15],
    ['floor', -0.38, -0.08, 0.18],
    ['sizzle', 0.44, 0.36, 0.23],
    ['ride', -0.46, 0.32, 0.28],
  ]),
  drumKitCompact: kit(1.9, 1.7, [
    ['throne', 0, -0.52, 0.16],
    ['kick', 0, 0.22, 0.25],
    ['snare', 0.24, -0.14, 0.18],
    ['hh', 0.54, -0.1, 0.18],
    ['floor', -0.36, -0.1, 0.2],
    ['crash', 0.42, 0.34, 0.21],
    ['ride', -0.44, 0.3, 0.25],
  ]),
  drumKitElectronic: (w, d) => {
    const s = Math.min(w, d);
    const mesh = (x: number, y: number, r: number): Prim[] => [
      C(x, y, r, 'strong'),
      C(x, y, r * 0.82, 'mid', TH),
      L(x - r * 0.6, y, x + r * 0.6, y, TH * 0.4),
      L(x, y - r * 0.6, x, y + r * 0.6, TH * 0.4),
    ];
    const cymPad = (x: number, y: number, r: number): Prim[] => [
      P([...arc(x, y, r, r, -Math.PI * 0.9, Math.PI * 0.9, 18), x, y], 'soft'),
      C(x, y, r * 0.22, 'strong', 0),
    ];
    return [
      R(-w / 2, -d / 2, w, d, 'none', s * 0.05, TH * 0.6),
      // telaio a tubi curvo
      PL([-w * 0.4, -d * 0.2, ...qbez(-w * 0.4, d * 0.2, 0, d * 0.42, w * 0.4, d * 0.2, 12), w * 0.4, -d * 0.2], 1.8),
      ...[-0.4, 0.4].map((k) => C(w * k, d * 0.2, s * 0.03, 'solid', 0)),
      // torre della cassa con pedale
      RC(0, d * 0.16, w * 0.12, d * 0.13, 'strong', s * 0.02),
      RC(0, d * 0.16, w * 0.08, d * 0.08, 'mid', s * 0.02, TH),
      RC(0, -d * 0.02, w * 0.05, d * 0.18, 'mid', s * 0.01, TH),
      // pad
      ...mesh(w * 0.17, -d * 0.12, s * 0.1),
      ...mesh(-w * 0.1, d * 0.08, s * 0.08),
      ...mesh(w * 0.1, d * 0.08, s * 0.08),
      ...mesh(-w * 0.26, -d * 0.08, s * 0.11),
      // controller hi-hat con pedale
      ...cymPad(w * 0.34, -d * 0.1, s * 0.1),
      RC(w * 0.34, -d * 0.26, w * 0.05, d * 0.1, 'mid', s * 0.01, TH),
      ...cymPad(w * 0.3, d * 0.34, s * 0.12),
      ...cymPad(-w * 0.32, d * 0.3, s * 0.14),
      // modulo
      RC(-w * 0.38, -d * 0.24, w * 0.14, d * 0.11, 'strong', s * 0.01),
      RC(-w * 0.4, -d * 0.24, w * 0.07, d * 0.06, 'bg', 0, 0),
      C(-w * 0.34, -d * 0.24, s * 0.02, 'bg', 0),
      ...throneTop(0, -d * 0.34, s * 0.1),
    ];
  },
  kickDrum: (w, d) => kickTop(0, 0, w, d, false),
  snareDrum: (w, d) => snareTop(0, 0, Math.min(w, d) * 0.42),
  rackTom: (w, d) => {
    const s = Math.min(w, d);
    return rackTomTop(s * 0.06, s * 0.06, s * 0.38, -Math.PI * 0.75);
  },
  floorTom: (w, d) => floorTomTop(0, 0, Math.min(w, d) * 0.4),
  cymbalRide: (w, d) => rideTop(0, 0, Math.min(w, d) / 2),
  cymbalCrash: (w, d) => crashTop(0, 0, Math.min(w, d) / 2),
  cymbalChina: (w, d) => chinaTop(0, 0, Math.min(w, d) / 2),
  cymbalSplash: (w, d) => splashTop(0, 0, Math.min(w, d) / 2),
  hihatStand: (w, d) => {
    const s = Math.min(w, d);
    return hihatTop(0, s * 0.12, s * 0.36, true);
  },
  gongFrame: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    // telaio: piedi lungo y, montanti, traversa
    for (const sx of [-1, 1]) {
      out.push(RC(sx * w * 0.45, 0, w * 0.06, d * 0.96, 'mid', s * 0.03));
      out.push(RC(sx * w * 0.45, 0, w * 0.08, w * 0.08, 'strong', s * 0.01));
    }
    out.push(RC(0, 0, w * 0.82, d * 0.05, 'strong', 0, 0));
    // gong appeso, inclinato: disco, bordo, umbone
    out.push(E(0, d * 0.02, w * 0.36, d * 0.34, 'soft'), E(0, d * 0.02, w * 0.31, d * 0.28, 'none', TH * 0.8));
    out.push(E(0, d * 0.02, w * 0.1, d * 0.09, 'mid', TH), E(0, d * 0.02, w * 0.035, d * 0.03, 'solid', 0));
    out.push(L(-w * 0.2, 0, -w * 0.24, -d * 0.02, TH), L(w * 0.2, 0, w * 0.24, -d * 0.02, TH));
    // battente appoggiato
    out.push(L(w * 0.18, d * 0.46, w * 0.36, d * 0.36, 1.3), E(w * 0.15, d * 0.47, s * 0.07, s * 0.05, 'strong', 0));
    return out;
  },
  drumRack: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    const post: [number, number][] = [
      [-w * 0.44, -d * 0.42],
      [-w * 0.44, d * 0.02],
      [-w * 0.26, d * 0.4],
      [w * 0.26, d * 0.4],
      [w * 0.44, d * 0.02],
      [w * 0.44, -d * 0.42],
    ];
    // tubi
    const line = post.flatMap((p) => p);
    out.push(PL(line, 2.4), PL(line, TH * 0.5));
    // piedi a T
    for (const [x, y] of [post[0], post[2], post[3], post[5]]) {
      const ang = Math.atan2(y, x);
      out.push(rbox(x, y, s * 0.26, s * 0.035, ang + Math.PI / 2, 'mid', TH));
    }
    // giunti a croce (clamp)
    for (const [x, y] of post) out.push(RC(x, y, s * 0.07, s * 0.07, 'solid', s * 0.01, 0));
    // morsetti per bracci di piatti e tom
    const clamps: [number, number, number][] = [
      [-w * 0.44, -d * 0.2, Math.PI],
      [-w * 0.36, d * 0.21, Math.PI * 0.8],
      [0, d * 0.4, Math.PI / 2],
      [w * 0.36, d * 0.21, Math.PI * 0.2],
      [w * 0.44, -d * 0.2, 0],
    ];
    for (const [x, y, a] of clamps) {
      const [x1, y1] = at(x, y, s * 0.16, a - Math.PI);
      out.push(L(x, y, x1, y1, 1.2), C(x1, y1, s * 0.03, 'bg', TH), RC(x, y, s * 0.05, s * 0.05, 'strong', 0, 0));
    }
    return out;
  },
  drumThrone: (w, d) => throneTop(0, 0, Math.min(w, d) * 0.36),
  drumShield: (w, d) => {
    const s = Math.min(w, d);
    // pannelli incernierati ad arco davanti alla batteria
    const pts: [number, number][] = [
      [-w * 0.48, -d * 0.44],
      [-w * 0.46, d * 0.04],
      [-w * 0.26, d * 0.4],
      [0, d * 0.47],
      [w * 0.26, d * 0.4],
      [w * 0.46, d * 0.04],
      [w * 0.48, -d * 0.44],
    ];
    const out: Prim[] = [];
    const t = s * 0.045;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      out.push(rbox((x0 + x1) / 2, (y0 + y1) / 2, len * 0.96, t, Math.atan2(y1 - y0, x1 - x0), 'bg', 1));
      // riflesso del plexi
      out.push(rbox((x0 + x1) / 2, (y0 + y1) / 2, len * 0.5, t * 0.2, Math.atan2(y1 - y0, x1 - x0), 'mid', 0));
    }
    for (const [x, y] of pts.slice(1, -1)) out.push(C(x, y, s * 0.03, 'solid', 0));
    for (const [x, y] of [pts[0], pts[6]]) out.push(RC(x, y, s * 0.08, s * 0.08, 'strong', s * 0.01, 0));
    out.push(R(-w * 0.4, -d * 0.44, w * 0.8, d * 0.8, 'none', s * 0.06, TH * 0.4));
    return out;
  },
  kickTunnel: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.1),
      R(-w * 0.42, -d * 0.44, w * 0.84, d * 0.86, 'none', s * 0.08, TH * 0.6),
    ];
    // trapuntatura
    for (let i = 1; i < 4; i++)
      out.push(L(-w * 0.42, -d * 0.44 + (d * 0.86 * i) / 4, w * 0.42, -d * 0.44 + (d * 0.86 * i) / 4, TH * 0.4, true));
    out.push(L(0, -d * 0.44, 0, d * 0.42, TH * 0.4, true));
    // apertura verso la cassa e microfono dentro
    out.push(P(arc(0, -d * 0.44, w * 0.3, d * 0.14, 0, Math.PI, 14), 'bg', true, 1));
    out.push(RC(0, -d * 0.18, s * 0.08, s * 0.2, 'strong', s * 0.03, 0), L(0, -d * 0.08, 0, d * 0.2, 1.2));
    return out;
  },

  // ---------------------------------------------------------------- percussioni
  cajonBox: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.04),
      // tapa frontale e viti
      R(-w / 2, d / 2 - d * 0.1, w, d * 0.1, 'mid', s * 0.02, TH),
      ...[-0.4, 0.4].map((k) => C(w * k, d * 0.45, s * 0.02, 'solid', 0)),
      // cuscino di seduta
      R(-w * 0.38, -d * 0.38, w * 0.76, d * 0.62, 'bg', s * 0.08, TH),
      L(-w * 0.3, -d * 0.07, w * 0.3, -d * 0.07, TH * 0.5, true),
      // foro sul retro (tratteggio)
      E(0, -d * 0.48, w * 0.18, d * 0.03, 'strong', 0),
    ];
  },
  congas2: congaSet(2),
  congas3: congaSet(3),
  bongoPair: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [RC(0, 0, w * 0.2, d * 0.36, 'strong', s * 0.04)];
    const drum = (cx: number, r: number) => {
      for (let i = 0; i < 4; i++) out.push(tab(cx, 0, (i / 4) * TAU + TAU / 8, r * 0.86, r * 1.12, r * 0.14, 'solid'));
      out.push(C(cx, 0, r, 'strong'), C(cx, 0, r * 0.82, 'bg', TH));
    };
    drum(-w * 0.25, Math.min(w * 0.21, d * 0.42));
    drum(w * 0.26, Math.min(w * 0.23, d * 0.46));
    return out;
  },
  timbalesSet: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    // campanaccio e asta centrale dietro
    out.push(L(0, 0, 0, -d * 0.36, 1.4));
    out.push(
      P([-w * 0.05, -d * 0.2, w * 0.05, -d * 0.2, w * 0.08, -d * 0.48, -w * 0.08, -d * 0.48], 'strong', true, TH),
    );
    out.push(C(0, d * 0.02, s * 0.06, 'solid', 0));
    const drum = (cx: number, r: number) => {
      for (let i = 0; i < 6; i++) out.push(tab(cx, d * 0.06, (i / 6) * TAU, r * 0.9, r * 1.1, r * 0.08, 'strong'));
      out.push(C(cx, d * 0.06, r, 'mid'), C(cx, d * 0.06, r * 0.93, 'bg', TH), C(cx, d * 0.06, r * 0.08, 'mid', 0));
    };
    drum(-w * 0.25, Math.min(w * 0.22, d * 0.42));
    drum(w * 0.25, Math.min(w * 0.24, d * 0.44));
    return out;
  },
  tablaPair: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    const drum = (cx: number, r: number, spot: number, dy: number, metal: boolean) => {
      out.push(C(cx, 0, r * 1.12, 'soft', TH * 0.6));
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        out.push(L(...at(cx, 0, r * 0.98, a), ...at(cx, 0, r * 1.12, a), TH * 0.5));
      }
      out.push(C(cx, 0, r, metal ? 'mid' : 'strong'), C(cx, 0, r * 0.84, 'bg', TH));
      out.push(C(cx, dy, r * spot, 'solid', 0));
    };
    // dayan (legno, piccolo) a destra del musicista (-x), bayan (metallo) a sinistra
    drum(-w * 0.27, Math.min(w * 0.17, d * 0.34), 0.36, 0, false);
    drum(w * 0.2, Math.min(w * 0.25, d * 0.44), 0.32, -s * 0.07, true);
    return out;
  },
  djembeDrum: (w, d) => {
    const s = Math.min(w, d);
    const r = s * 0.4;
    const out: Prim[] = [C(0, 0, s * 0.49, 'soft', TH * 0.6), C(0, 0, r, 'strong'), C(0, 0, r * 0.86, 'bg', TH)];
    // corda a zig-zag
    const pts: number[] = [];
    const n = 28;
    for (let i = 0; i <= n; i++) pts.push(...at(0, 0, i % 2 ? r * 1.2 : r * 1.0, (i / n) * TAU));
    out.push(PL(pts, TH * 1.2));
    for (let i = 0; i < n; i += 2) out.push(C(...at(0, 0, r * 1.22, (i / n) * TAU + TAU / n), s * 0.012, 'solid', 0));
    return out;
  },
  percTable: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.04)];
    // telo
    out.push(R(-w * 0.44, -d * 0.4, w * 0.88, d * 0.8, 'bg', s * 0.03, TH * 0.6));
    // tamburello, uovo, legnetti, triangolo, campanaccio
    out.push(C(-w * 0.3, 0, s * 0.22, 'mid'), C(-w * 0.3, 0, s * 0.16, 'bg', TH));
    for (let i = 0; i < 5; i++) out.push(C(...at(-w * 0.3, 0, s * 0.19, (i / 5) * TAU), s * 0.03, 'solid', 0));
    out.push(
      E(-w * 0.06, -d * 0.18, s * 0.06, s * 0.08, 'strong', 0),
      E(w * 0.02, -d * 0.2, s * 0.06, s * 0.08, 'strong', 0),
    );
    out.push(
      rbox(-w * 0.02, d * 0.2, s * 0.4, s * 0.05, 0.2, 'mid', TH),
      rbox(-w * 0.02, d * 0.28, s * 0.4, s * 0.05, 0.1, 'mid', TH),
    );
    out.push(PL([w * 0.18, d * 0.25, w * 0.26, -d * 0.2, w * 0.34, d * 0.25, w * 0.2, d * 0.25], 1.2));
    out.push(P([w * 0.36, -d * 0.3, w * 0.44, -d * 0.3, w * 0.46, d * 0.0, w * 0.34, d * 0.0], 'strong', true, TH));
    return out;
  },
  cowbellBar: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [L(-w * 0.48, -d * 0.3, w * 0.48, -d * 0.3, 1.8)];
    // campanacci (apertura verso il pubblico) di misure diverse
    const bells: [number, number, number][] = [
      [-w * 0.34, 0.24, 0.6],
      [-w * 0.1, 0.2, 0.5],
      [w * 0.1, 0.17, 0.42],
    ];
    for (const [x, bw, bl] of bells) {
      out.push(
        P(
          [
            x - w * bw * 0.32,
            -d * 0.3,
            x + w * bw * 0.32,
            -d * 0.3,
            x + w * bw * 0.5,
            -d * 0.3 + d * bl,
            x - w * bw * 0.5,
            -d * 0.3 + d * bl,
          ],
          'mid',
          true,
        ),
      );
      out.push(L(x - w * bw * 0.48, -d * 0.3 + d * bl * 0.95, x + w * bw * 0.48, -d * 0.3 + d * bl * 0.95, 1.4));
      out.push(RC(x, -d * 0.3, s * 0.07, s * 0.07, 'solid', 0, 0));
    }
    // jam block
    out.push(
      RC(w * 0.34, d * 0.02, w * 0.2, d * 0.44, 'strong', s * 0.06),
      RC(w * 0.34, d * 0.02, w * 0.04, d * 0.3, 'bg', s * 0.02, 0),
    );
    out.push(RC(w * 0.34, -d * 0.3, s * 0.07, s * 0.07, 'solid', 0, 0));
    return out;
  },
  shakerTray: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'none', s * 0.1, TH * 0.8)];
    // maracas
    for (const [x, y, a] of [
      [-w * 0.3, -d * 0.12, 0.5],
      [-w * 0.22, d * 0.2, 0.2],
    ] as [number, number, number][]) {
      const [hx, hy] = at(x, y, s * 0.22, a);
      out.push(L(x, y, hx, hy, 1.8), C(x, y, s * 0.11, 'mid'), C(x - s * 0.03, y - s * 0.03, s * 0.03, 'bg', 0));
    }
    // uova
    out.push(
      E(w * 0.04, -d * 0.24, s * 0.06, s * 0.08, 'strong', TH),
      E(w * 0.14, -d * 0.28, s * 0.06, s * 0.08, 'solid', 0),
    );
    // cabasa: cilindro con collana di sfere
    out.push(C(w * 0.3, -d * 0.12, s * 0.12, 'soft'));
    for (let i = 0; i < 10; i++)
      out.push(C(...at(w * 0.3, -d * 0.12, s * 0.12, (i / 10) * TAU), s * 0.022, 'solid', 0));
    // tubo shaker
    out.push(
      RC(w * 0.16, d * 0.28, w * 0.5, s * 0.09, 'mid', s * 0.045),
      L(w * -0.06, d * 0.28, w * 0.38, d * 0.28, TH * 0.4, true),
    );
    return out;
  },
  glockenspielCase: (w, d) => {
    const s = Math.min(w, d);
    return [
      R(-w / 2, -d / 2, w, d, 'strong', s * 0.04),
      R(-w * 0.47, -d * 0.44, w * 0.94, d * 0.88, 'mid', s * 0.03, TH),
      ...barRows(-w * 0.45, w * 0.45, -d * 0.18, d * 0.2, 18, d * 0.38, d * 0.26, 0.82, 'bg', 'bg', true),
      ...[-0.3, 0.3].map((k) => RC(w * k, d * 0.5, w * 0.06, d * 0.04, 'solid', 0, 0)),
    ];
  },
  vibraphone: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [malletFrame(w, d, 0.48, 0.34, 'soft')];
    // asse del motore attraverso i risuonatori con le palette
    for (const y of [-d * 0.18, d * 0.22]) {
      out.push(L(-w * 0.46, y, w * 0.5, y, 1.1));
    }
    out.push(...barRows(-w * 0.44, w * 0.44, -d * 0.18, d * 0.22, 21, d * 0.38, d * 0.24, 0.8, 'bg', 'bg', false));
    // cordone centrale delle barre
    out.push(
      L(-w * 0.44, -d * 0.18, w * 0.44, -d * 0.18, TH * 0.6),
      L(-w * 0.43, d * 0.22, w * 0.43, d * 0.22, TH * 0.6),
    );
    // barra smorzatore (feltro) e pedale
    out.push(RC(0, -d * 0.01, w * 0.86, d * 0.035, 'strong', 0, 0));
    out.push(RC(0, -d * 0.46, w * 0.2, d * 0.06, 'strong', s * 0.01, 0), L(0, -d * 0.43, 0, -d * 0.36, 1.2));
    // motore
    out.push(
      RC(w * 0.47, d * 0.02, w * 0.05, d * 0.22, 'solid', s * 0.01, 0),
      C(w * 0.47, d * 0.02, s * 0.03, 'bg', 0),
    );
    return out;
  },
  marimba: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [malletFrame(w, d, 0.5, 0.3, 'none')];
    // risuonatori lunghi: fascia scura sotto le barre che si stringe verso gli acuti
    out.push(
      P([-w * 0.46, -d * 0.42, w * 0.46, -d * 0.24, w * 0.46, d * 0.24, -w * 0.46, d * 0.42], 'strong', true, 0),
    );
    // testate del telaio con ruote
    for (const sx of [-1, 1]) {
      const k = sx < 0 ? 0.5 : 0.3;
      out.push(RC((sx * w) / 2 - sx * w * 0.015, 0, w * 0.03, d * k * 2, 'mid', 0, TH));
      out.push(C((sx * w) / 2, -d * k, s * 0.04, 'solid', 0), C((sx * w) / 2, d * k, s * 0.04, 'solid', 0));
    }
    out.push(...barRows(-w * 0.45, w * 0.45, -d * 0.2, d * 0.22, 30, d * 0.42, d * 0.22, 0.9, 'mid', 'soft', false));
    return out;
  },
  xylophone: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [malletFrame(w, d, 0.44, 0.36, 'none')];
    out.push(...barRows(-w * 0.45, w * 0.45, -d * 0.2, d * 0.2, 25, d * 0.34, d * 0.24, 0.7, 'soft', 'mid', true));
    // risuonatori a tubo: bocche tonde tra le due file
    for (let i = 0; i < 12; i++)
      out.push(C(-w * 0.42 + (w * 0.84 * i) / 11, d * 0.0, s * 0.03 * (1 - i * 0.03), 'strong', 0));
    out.push(L(-w * 0.46, -d * 0.4, w * 0.46, -d * 0.34, TH), L(-w * 0.46, d * 0.4, w * 0.46, d * 0.34, TH));
    return out;
  },
  tubularBells: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    // telaio: testate laterali con piedi, traversa
    for (const sx of [-1, 1]) out.push(RC(sx * w * 0.46, 0, w * 0.05, d * 0.94, 'mid', s * 0.02));
    out.push(RC(0, -d * 0.02, w * 0.88, d * 0.04, 'strong', 0, 0));
    // smorzatore e pedale
    out.push(
      RC(0, -d * 0.28, w * 0.86, d * 0.05, 'strong', s * 0.01, 0),
      RC(0, -d * 0.44, w * 0.14, d * 0.07, 'solid', s * 0.01, 0),
    );
    // tubi: due file di tappi
    const cap = (x: number, y: number) => [
      C(x, y, s * 0.075, 'soft'),
      C(x, y, s * 0.045, 'bg', TH),
      C(x, y, s * 0.015, 'solid', 0),
    ];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const x = -w * 0.4 + (w * 0.8 * i) / (n - 1);
      out.push(...cap(x, -d * 0.12));
      const k = i % 7;
      if (i < n - 1 && k !== 2 && k !== 6) out.push(...cap(x + (w * 0.4) / (n - 1), d * 0.18));
    }
    return out;
  },
  orchTimpani: (w, d) => {
    const s = Math.min(w, d);
    const r = s * 0.4;
    const out: Prim[] = [];
    // pedale e indicatore d'intonazione verso il timpanista (-y)
    out.push(P([-r * 0.3, -r * 0.8, r * 0.3, -r * 0.8, r * 0.24, -s * 0.5, -r * 0.24, -s * 0.5], 'strong', true, TH));
    out.push(
      C(0, s * 0.42, s * 0.04, 'solid', 0),
      C(-s * 0.36, -s * 0.24, s * 0.04, 'solid', 0),
      C(s * 0.36, -s * 0.24, s * 0.04, 'solid', 0),
    );
    // caldaia di rame
    out.push(C(0, 0, r * 1.08, 'mid'));
    // tiranti a T
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + TAU / 16;
      out.push(
        tab(0, 0, a, r * 0.96, r * 1.2, r * 0.05, 'strong'),
        tab(0, 0, a, r * 1.17, r * 1.21, r * 0.16, 'solid'),
      );
    }
    out.push(C(0, 0, r, 'strong', TH), C(0, 0, r * 0.92, 'bg', TH), C(0, 0, r * 0.06, 'mid', 0));
    out.push(RC(0, -r * 0.82, r * 0.34, r * 0.12, 'solid', r * 0.03, 0));
    return out;
  },
  orchBassDrum: (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    // culla a ruote
    out.push(R(-w * 0.44, -d * 0.46, w * 0.88, d * 0.92, 'none', s * 0.06, 1.2));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.44, sy * d * 0.46, s * 0.04, 'solid', 0));
    out.push(...sideShell(0, 0, w * 0.6, d * 0.84));
    out.push(L(-w * 0.44, 0, -w * 0.3, 0, 1.2), L(w * 0.3, 0, w * 0.44, 0, 1.2));
    return out;
  },
  tambourineFrame: (w, d) => {
    const s = Math.min(w, d);
    const r = s * 0.46;
    const out: Prim[] = [C(0, 0, r, 'mid'), C(0, 0, r * 0.78, 'bg', TH)];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      out.push(tab(0, 0, a, r * 0.76, r * 1.02, r * 0.34, 'bg', TH));
      const [x, y] = at(0, 0, r * 0.89, a);
      const [ox, oy] = [Math.cos(a + Math.PI / 2) * r * 0.08, Math.sin(a + Math.PI / 2) * r * 0.08];
      out.push(C(x - ox, y - oy, r * 0.075, 'strong', 0), C(x + ox, y + oy, r * 0.075, 'strong', 0));
    }
    return out;
  },
  steelPan: (w, d) => {
    const s = Math.min(w, d);
    const r = s * 0.44;
    const out: Prim[] = [];
    // supporto
    out.push(
      L(-r * 1.1, r * 0.6, -r * 0.6, r * 0.2, 1.3),
      L(r * 1.1, r * 0.6, r * 0.6, r * 0.2, 1.3),
      L(0, -r * 1.12, 0, -r * 0.8, 1.3),
    );
    out.push(C(0, 0, r * 1.08, 'strong'), C(0, 0, r, 'soft', TH));
    // note: anello esterno, interno, centro
    const ring = (rr: number, n: number, ln: number, wd: number, off: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + off;
        out.push(rell(...at(0, 0, rr, a), ln / 2, wd / 2, a, 'bg', TH));
      }
    };
    ring(r * 0.78, 12, r * 0.3, r * 0.2, 0);
    ring(r * 0.46, 8, r * 0.24, r * 0.16, TAU / 16);
    out.push(E(-r * 0.08, 0, r * 0.1, r * 0.14, 'bg', TH), E(r * 0.12, 0, r * 0.08, r * 0.12, 'bg', TH));
    return out;
  },
};

export const ITEMS: Record<string, string[]> = {
  drumKit4: ['drumkit-4'],
  drumKit5: ['drumkit-5'],
  drumKit6: ['drumkit-6'],
  drumKitJazz: ['drumkit-jazz'],
  drumKitCompact: ['drumkit-6ch'],
  drumKitElectronic: ['drumkit-electronic'],
  kickDrum: ['kick-18', 'kick-20', 'kick-22', 'kick-24'],
  snareDrum: ['snare-14', 'snare-13'],
  rackTom: ['tom-10', 'tom-12', 'tom-13'],
  floorTom: ['floor-14', 'floor-16', 'floor-18'],
  cymbalRide: ['cym-ride'],
  cymbalCrash: ['cym-crash'],
  cymbalChina: ['cym-china'],
  cymbalSplash: ['cym-splash'],
  hihatStand: ['hihat'],
  gongFrame: ['gong'],
  drumRack: ['drum-rack'],
  drumThrone: ['throne'],
  drumShield: ['drum-shield'],
  kickTunnel: ['kick-tunnel'],
  cajonBox: ['cajon'],
  congas2: ['congas-2'],
  congas3: ['congas-3'],
  bongoPair: ['bongos'],
  timbalesSet: ['timbales'],
  tablaPair: ['tabla'],
  djembeDrum: ['djembe'],
  percTable: ['perc-table'],
  cowbellBar: ['cowbell-set'],
  shakerTray: ['shaker-perc'],
  glockenspielCase: ['glockenspiel'],
  vibraphone: ['vibraphone'],
  marimba: ['marimba'],
  xylophone: ['xylophone'],
  tubularBells: ['tubular-bells'],
  orchTimpani: ['timpani-29', 'timpani-32'],
  orchBassDrum: ['bass-drum-orch'],
  tambourineFrame: ['tambourine'],
  steelPan: ['steel-pan'],
};

export const VARIANTS: string[][] = [
  ['kick-18', 'kick-20', 'kick-22', 'kick-24'],
  ['snare-14', 'snare-13'],
  ['tom-10', 'tom-12', 'tom-13'],
  ['floor-14', 'floor-16', 'floor-18'],
  ['timpani-29', 'timpani-32'],
];
