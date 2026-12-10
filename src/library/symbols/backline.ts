/**
 * Simboli della pianta: famiglia "backline" (amplificazione, casse, pedaliere, rack,
 * supporti, bauli) ed "electronic" (DJ, campionatori, controller, modulari, computer).
 * Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 *
 * Convenzioni: vista dall'alto, +y verso il pubblico. Casse e combo hanno il
 * fronte (griglia) verso +y: dall'alto si vede il coperchio, la griglia è solo
 * il bordo anteriore. Negli apparecchi da tavolo il musicista sta dietro (-y):
 * comandi e display sono disposti come li vede lui. Niente tratti sottili sotto 1:
 * i dettagli piccoli sono forme piene.
 */
import { C, E, L, P, PL, R, RC, lobes, padGrid, qbez, type Fill, type GlyphFn, type Prim } from '../glyphKit';

export const GLYPHS: Record<string, GlyphFn> = {};
export const ITEMS: Record<string, string[]> = {};
export const VARIANTS: string[][] = [];

// ================================================================== aiuti
const mn = (w: number, d: number) => Math.min(w, d);
/** n centri di celle uguali che dividono [a,b] */
const cells = (a: number, b: number, n: number): number[] =>
  Array.from({ length: Math.max(1, n) }, (_, i) => a + ((b - a) * (i + 0.5)) / Math.max(1, n));
/** registra un simbolo e gli elementi che lo usano */
function def(name: string, ids: string[], fn: GlyphFn, variants = false) {
  GLYPHS[name] = fn;
  ITEMS[name] = ids;
  if (variants && ids.length > 1) VARIANTS.push(ids);
}
/** sposta un gruppo di primitive */
function tr(ps: Prim[], dx: number, dy: number): Prim[] {
  return ps.map((p) => {
    switch (p.t) {
      case 'rect':
      case 'text':
        return { ...p, x: p.x + dx, y: p.y + dy };
      case 'circle':
      case 'ellipse':
        return { ...p, cx: p.cx + dx, cy: p.cy + dy };
      case 'line':
        return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy };
      case 'poly':
        return { ...p, pts: p.pts.map((v, i) => v + (i % 2 ? dy : dx)) };
    }
  });
}
/** disegna fn(w,d) centrato in (cx,cy) */
const at = (fn: GlyphFn, cx: number, cy: number, w: number, d: number): Prim[] => tr(fn(w, d), cx, cy);
/** scambia x e y di una lista di punti (sagome disegnate lungo y, posate lungo x) */
const swapXY = (pts: number[]) => pts.map((_, i) => pts[i % 2 ? i - 1 : i + 1]);
/** corpo rettangolare centrato */
const box = (w: number, d: number, f: Fill = 'soft', rx = 0, sw?: number) => R(-w / 2, -d / 2, w, d, f, rx, sw);
/** paraspigoli metallici ai 4 angoli */
function corners(w: number, d: number, c: number, back = true): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1])
    for (const sy of back ? [-1, 1] : [1]) {
      const x = sx * (w / 2 - c / 2);
      const y = sy * (d / 2 - c / 2);
      out.push(RC(x, y, c, c, 'solid', c * 0.25, 0));
    }
  return out;
}
/** angoli a sfera dei flight case */
function balls(w: number, d: number, r: number): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * (w / 2 - r), sy * (d / 2 - r), r, 'solid', 0));
  return out;
}
/** maniglia a cinghia sul coperchio */
const strap = (cx: number, cy: number, len: number, th: number): Prim[] => [
  RC(cx, cy, len, th, 'strong', th / 2, 0),
  RC(cx - len / 2, cy, th * 1.5, th * 1.7, 'solid', th * 0.3, 0),
  RC(cx + len / 2, cy, th * 1.5, th * 1.7, 'solid', th * 0.3, 0),
];
/** maniglie a coppa incassate sui fianchi */
function sideCups(w: number, cy: number, len: number, th: number): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - th * 0.75);
    out.push(RC(x, cy, th * 1.5, len, 'strong', th * 0.4, 0), RC(x, cy, th * 0.5, len * 0.7, 'bg', th * 0.2, 0));
  }
  return out;
}
/** fila di manopole */
function knobs(x0: number, x1: number, y: number, n: number, r: number, f: Fill = 'strong'): Prim[] {
  return cells(x0, x1, n).map((x) => C(x, y, r, f, 0));
}
/** coppette per impilare (sul coperchio delle casse basso) */
function cups(w: number, d: number, cy: number, r: number): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      out.push(
        C(sx * w * 0.34, cy + sy * d * 0.18, r, 'bg', 1),
        C(sx * w * 0.34, cy + sy * d * 0.18, r * 0.45, 'solid', 0),
      );
  return out;
}

// ================================================================== casse e combo (dall'alto)
interface Cab {
  /** colonne di coni visibili come rigonfiamento della griglia */
  cols: number;
  /** spessore della fascia griglia (frazione di d) */
  band: number;
  corners?: 'metal' | 'front' | 'round';
  handle?: 'strap' | 'cups' | 'strap+cups' | 'bar';
  /** coppette per impilare */
  stack?: boolean;
  /** porte bass reflex sul fronte */
  port?: 'slot' | 'round';
  /** 4×12 angolata: fronte superiore inclinato */
  slant?: boolean;
  /** pannello comandi sul coperchio (n manopole), per i combo */
  panel?: number;
  /** pannello diviso in due canali */
  panel2?: boolean;
  /** retro aperto */
  openBack?: boolean;
  /** tweeter nella griglia */
  tweeter?: boolean;
  /** piping chiaro attorno al coperchio */
  piping?: boolean;
  /** ruote sul retro */
  wheels?: boolean;
}
const cab =
  (o: Cab): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const rx = o.corners === 'round' ? s * 0.12 : s * 0.03;
    const bh = d * (o.slant ? 0.34 : o.band);
    const fy = d / 2 - bh;
    const out: Prim[] = [box(w, d, 'soft', rx)];
    // fronte: griglia vista di taglio
    if (o.slant) {
      out.push(P([-w / 2, fy, w / 2, fy, w / 2, d / 2, -w / 2, d / 2], 'mid', true, 0));
      for (const x of cells(-w / 2, w / 2, 9))
        out.push(L(x - bh * 0.3, fy + bh * 0.08, x + bh * 0.3, d / 2 - bh * 0.08, 1));
      out.push(L(-w / 2, fy, w / 2, fy, 1.6));
    } else {
      out.push(R(-w / 2 + s * 0.02, fy, w - s * 0.04, bh - s * 0.01, 'mid', s * 0.01, 0));
    }
    const cw = (w * 0.9) / o.cols;
    const ce = cells(-w * 0.45, w * 0.45, o.cols);
    for (const x of ce)
      out.push(
        E(x, d / 2 - bh * 0.45, cw * 0.38, bh * 0.3, 'bg', 1),
        E(x, d / 2 - bh * 0.45, cw * 0.14, bh * 0.13, 'strong', 0),
      );
    const odd = o.cols % 2 === 1;
    if (o.tweeter) out.push(C(odd ? -w * 0.4 : 0, d / 2 - bh * 0.5, bh * 0.22, 'solid', 0));
    if (o.port === 'slot')
      out.push(RC(odd ? w * 0.4 : 0, d / 2 - bh * 0.5, odd ? w * 0.09 : w * 0.12, bh * 0.36, 'solid', bh * 0.1, 0));
    if (o.port === 'round')
      for (const sx of [-1, 1]) out.push(C(sx * w * 0.42, d / 2 - bh * 0.5, bh * 0.28, 'solid', 0));
    // coperchio
    const top0 = -d / 2;
    const tcy = (top0 + fy) / 2;
    const th = s * 0.06;
    if (o.piping)
      out.push(R(-w / 2 + s * 0.05, top0 + s * 0.05, w - s * 0.1, fy - top0 - s * 0.08, 'none', rx * 0.6, 1));
    if (o.openBack) out.push(R(-w / 2 + s * 0.05, top0, w - s * 0.1, d * 0.07, 'strong', 0, 0));
    if (o.panel) {
      const py = top0 + d * (o.openBack ? 0.16 : 0.12);
      const pw = w * 0.84;
      out.push(RC(0, py, pw, d * 0.15, 'mid', s * 0.01, 1));
      if (o.panel2) {
        out.push(...knobs(-pw / 2, -pw * 0.04, py, Math.ceil(o.panel / 2), d * 0.035, 'solid'));
        out.push(...knobs(pw * 0.04, pw / 2, py, Math.floor(o.panel / 2), d * 0.035, 'solid'));
        out.push(L(0, py - d * 0.05, 0, py + d * 0.05, 1.2));
      } else out.push(...knobs(-pw / 2, pw / 2, py, o.panel, d * 0.035, 'solid'));
    }
    const hy = o.panel ? (top0 + d * 0.2 + fy) / 2 : tcy;
    if (o.handle === 'strap' || o.handle === 'strap+cups') out.push(...strap(0, hy, w * 0.28, th));
    if (o.handle === 'cups' || o.handle === 'strap+cups') out.push(...sideCups(w, tcy, (fy - top0) * 0.5, th));
    if (o.handle === 'bar') {
      const by = top0 + th * 0.9;
      out.push(RC(0, by, w * 0.7, th * 0.7, 'strong', th * 0.35, 0));
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.35, by, th * 1.2, th * 1.6, 'solid', th * 0.3, 0));
      out.push(...sideCups(w, tcy + d * 0.05, (fy - top0) * 0.35, th));
    }
    if (o.stack) out.push(...cups(w, d, tcy, s * 0.035));
    if (o.wheels)
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.3, top0 + s * 0.03, w * 0.14, s * 0.06, 'solid', s * 0.02, 0));
    if (o.corners === 'metal') out.push(...corners(w, d, s * 0.11));
    if (o.corners === 'front') out.push(...corners(w, d, s * 0.08, false));
    return out;
  };

// ================================================================== testate
interface Head {
  knobs: number;
  /** due canali (gruppi di manopole) */
  two?: boolean;
  /** feritoie di ventilazione sopra le valvole */
  vents: number;
}
const head =
  (o: Head): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const ph = d * 0.26;
    const py = d / 2 - ph / 2;
    const out: Prim[] = [box(w, d, 'soft', s * 0.06), RC(0, py, w - s * 0.08, ph, 'mid', s * 0.02, 0)];
    const kr = Math.min(ph * 0.24, (w * 0.8) / o.knobs / 3);
    if (o.two) {
      out.push(...knobs(-w * 0.4, -w * 0.03, py, Math.ceil(o.knobs / 2), kr));
      out.push(...knobs(w * 0.03, w * 0.4, py, Math.floor(o.knobs / 2), kr));
    } else out.push(...knobs(-w * 0.38, w * 0.38, py, o.knobs, kr));
    // feritoie sulle valvole, verso il retro
    const vy = -d / 2 + d * 0.24;
    for (const x of cells(-w * 0.3, w * 0.3, o.vents))
      out.push(RC(x, vy, ((w * 0.6) / o.vents) * 0.45, d * 0.2, 'strong', s * 0.015, 0));
    out.push(...strap(0, (vy + d * 0.1 + py - ph / 2) / 2, w * 0.3, s * 0.07));
    out.push(...corners(w, d, s * 0.12));
    return out;
  };
/** testata basso moderna: guscio con orecchie rack, maniglie frontali, alette di dissipazione */
const bassHeadTop: GlyphFn = (w, d) => {
  const s = mn(w, d);
  const ph = d * 0.14;
  const fy = d / 2 - ph;
  const out: Prim[] = [
    R(-w * 0.44, -d / 2, w * 0.88, fy + d / 2, 'soft', s * 0.03),
    R(-w / 2, fy, w, ph, 'mid', s * 0.01, 1),
  ];
  for (const x of cells(-w * 0.36, w * 0.36, 9)) out.push(RC(x, -d * 0.08, w * 0.035, d * 0.56, 'strong', w * 0.01, 0));
  for (const sx of [-1, 1]) {
    out.push(C(sx * w * 0.47, fy + ph / 2, ph * 0.2, 'solid', 0));
    out.push(
      PL([sx * w * 0.36, fy + ph, sx * w * 0.36, d / 2 + 0.0001, sx * w * 0.28, d / 2, sx * w * 0.28, fy + ph], 1.8),
    );
  }
  out.push(...knobs(-w * 0.2, w * 0.2, fy + ph / 2, 6, ph * 0.22, 'solid'));
  return out;
};

// ------------------------------------------------------------------ chitarra
def('blGtrHead50', ['gtr-head-50'], head({ knobs: 6, vents: 2 }));
def('blGtrHead100', ['gtr-head-100'], head({ knobs: 10, two: true, vents: 4 }));
def('blBassHead', ['bass-head'], bassHeadTop);
def('blGtrCab412', ['gtr-cab-412'], cab({ cols: 2, band: 0.18, corners: 'metal', handle: 'cups', piping: true }));
def('blGtrCab212', ['gtr-cab-212'], cab({ cols: 2, band: 0.18, corners: 'front', handle: 'strap', piping: true }));
def('blGtrCab112', ['gtr-cab-112'], cab({ cols: 1, band: 0.19, corners: 'round', handle: 'strap', openBack: true }));
def('blGtrStack', ['gtr-stack'], (w, d) => {
  const s = mn(w, d);
  const hd = d * 0.6;
  const hw = w * 0.92;
  return [
    ...cab({ cols: 2, band: 0.18, slant: true, corners: 'metal', handle: 'cups' })(w, d),
    R(-hw / 2 - s * 0.01, -d / 2 + s * 0.02, hw + s * 0.02, hd + s * 0.01, 'strong', s * 0.04, 0),
    ...at(head({ knobs: 8, vents: 3 }), 0, -d / 2 + s * 0.02 + hd / 2, hw, hd),
  ];
});
def(
  'blGtrCombo112',
  ['gtr-combo-112'],
  cab({ cols: 1, band: 0.2, corners: 'round', handle: 'strap', panel: 5, openBack: true }),
);
def(
  'blGtrCombo212',
  ['gtr-combo-212'],
  cab({ cols: 2, band: 0.19, corners: 'front', handle: 'strap', panel: 8, piping: true }),
);
def(
  'blGtrCombo410',
  ['gtr-combo-410'],
  cab({ cols: 4, band: 0.19, corners: 'round', handle: 'strap', panel: 10, piping: true, openBack: true }),
);
def(
  'blGtrComboStereo',
  ['gtr-combo-stereo'],
  cab({ cols: 2, band: 0.19, corners: 'metal', handle: 'cups', panel: 10, panel2: true }),
);
// ------------------------------------------------------------------ basso
def('blBassCab810', ['bass-cab-810'], cab({ cols: 2, band: 0.15, corners: 'metal', handle: 'bar', wheels: true }));
def(
  'blBassCab410',
  ['bass-cab-410'],
  cab({ cols: 2, band: 0.16, corners: 'metal', handle: 'cups', stack: true, port: 'slot', tweeter: true }),
);
def(
  'blBassCab210',
  ['bass-cab-210'],
  cab({ cols: 2, band: 0.16, corners: 'front', handle: 'strap', stack: true, port: 'round' }),
);
def(
  'blBassCab115',
  ['bass-cab-115'],
  cab({ cols: 1, band: 0.16, corners: 'metal', handle: 'cups', stack: true, port: 'round', piping: true }),
);
def(
  'blBassCab215',
  ['bass-cab-215'],
  cab({ cols: 1, band: 0.16, corners: 'front', handle: 'strap+cups', port: 'slot' }),
);
def('blBassStack', ['bass-stack'], (w, d) => {
  const s = mn(w, d);
  const hd = d * 0.5;
  const hw = w * 0.86;
  return [
    ...cab({ cols: 2, band: 0.16, corners: 'metal', handle: 'cups', port: 'slot' })(w, d),
    R(-hw / 2 - s * 0.01, -d / 2 + s * 0.04, hw + s * 0.02, hd + s * 0.02, 'strong', s * 0.03, 0),
    ...at(bassHeadTop, 0, -d / 2 + s * 0.05 + hd / 2, hw, hd),
  ];
});
def(
  'blBassCombo',
  ['bass-combo'],
  cab({ cols: 1, band: 0.17, corners: 'metal', handle: 'strap+cups', panel: 7, port: 'slot', tweeter: true }),
);
// ------------------------------------------------------------------ tastiere, acustico, Leslie
/** ampli tastiere: mobile a cuneo (si inclina come monitor), pannello a canali */
def('blKbdAmp', ['kbd-amp'], (w, d) => {
  const s = mn(w, d);
  const fy = d * 0.12;
  const out: Prim[] = [
    box(w, d, 'soft', s * 0.04),
    P(
      [
        -w / 2 + s * 0.02,
        fy,
        w / 2 - s * 0.02,
        fy,
        w / 2 - s * 0.02,
        d / 2 - s * 0.02,
        -w / 2 + s * 0.02,
        d / 2 - s * 0.02,
      ],
      'mid',
      true,
      0,
    ),
    L(-w / 2, fy, w / 2, fy, 1.6),
    E(-w * 0.14, (fy + d / 2) / 2, w * 0.24, (d / 2 - fy) * 0.32, 'strong', 0),
    RC(w * 0.28, (fy + d / 2) / 2, w * 0.18, (d / 2 - fy) * 0.32, 'solid', s * 0.02, 0),
  ];
  // pannello a 4 canali, colonne di manopole
  const py = -d / 2 + d * 0.06;
  const ph = d * 0.32;
  out.push(R(-w * 0.44, py, w * 0.88, ph, 'bg', s * 0.01, 1));
  for (const x of cells(-w * 0.44, w * 0.44, 4)) {
    for (const y of cells(py, py + ph, 3)) out.push(C(x, y, ph * 0.1, 'strong', 0));
  }
  for (const x of cells(-w * 0.44, w * 0.44, 4).slice(1)) out.push(L(x - w * 0.11, py, x - w * 0.11, py + ph, 1));
  out.push(...sideCups(w, (py + ph + fy) / 2, d * 0.14, s * 0.06));
  return out;
});
/** ampli acustico: mobile in legno a spigoli tondi, cono + tweeter, maniglia */
def('blAcousticAmp', ['acoustic-amp'], (w, d) => {
  const s = mn(w, d);
  const fy = d * 0.2;
  const out: Prim[] = [
    P(
      [
        ...qbez(-w / 2, fy, -w / 2, -d / 2, -w * 0.2, -d / 2),
        ...qbez(w * 0.2, -d / 2, w / 2, -d / 2, w / 2, fy),
        w / 2,
        d / 2,
        -w / 2,
        d / 2,
      ],
      'soft',
      true,
    ),
    R(-w / 2 + s * 0.03, fy, w - s * 0.06, d / 2 - fy - s * 0.02, 'mid', s * 0.02, 0),
    E(-w * 0.1, (fy + d / 2) / 2, w * 0.25, (d / 2 - fy) * 0.32, 'strong', 0),
    C(w * 0.3, (fy + d / 2) / 2, (d / 2 - fy) * 0.24, 'bg', 0),
    // pannello a 2 canali
    RC(0, -d * 0.06, w * 0.62, d * 0.14, 'bg', s * 0.02, 1),
    ...knobs(-w * 0.28, -w * 0.03, -d * 0.06, 3, d * 0.035),
    ...knobs(w * 0.03, w * 0.28, -d * 0.06, 3, d * 0.035),
    ...strap(0, -d * 0.3, w * 0.3, s * 0.06),
  ];
  return out;
});
/** Leslie: mobile in legno, tamburo rotante e tromba doppia, persiane sul fronte */
def('blLeslie', ['leslie'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [
    box(w, d, 'soft', s * 0.05),
    R(-w / 2 + s * 0.05, -d / 2 + s * 0.05, w - s * 0.1, d - s * 0.1, 'none', s * 0.03, 1),
  ];
  // persiane
  const ly = d / 2 - d * 0.1;
  out.push(RC(0, ly, w * 0.8, d * 0.1, 'mid', 0, 0));
  for (const x of cells(-w * 0.4, w * 0.4, 8)) out.push(L(x, ly - d * 0.045, x, ly + d * 0.045, 1.4));
  // tamburo (tratteggio) e tromba rotante
  out.push(C(0, -d * 0.04, s * 0.36, 'none', 1.2));
  out.push(
    P(
      [
        -s * 0.34,
        -d * 0.04 - s * 0.12,
        -s * 0.06,
        -d * 0.04 - s * 0.03,
        -s * 0.06,
        -d * 0.04 + s * 0.03,
        -s * 0.34,
        -d * 0.04 + s * 0.12,
      ],
      'mid',
      true,
    ),
  );
  out.push(
    P(
      [
        s * 0.34,
        -d * 0.04 - s * 0.1,
        s * 0.06,
        -d * 0.04 - s * 0.03,
        s * 0.06,
        -d * 0.04 + s * 0.03,
        s * 0.34,
        -d * 0.04 + s * 0.1,
      ],
      'strong',
      true,
      0,
    ),
  );
  out.push(C(0, -d * 0.04, s * 0.09, 'solid', 0));
  return out;
});

// ================================================================== pedaliere, modeler, accordatore
/** un pedale: corpo, footswitch, manopole */
function pedal(cx: number, cy: number, pw: number, ph: number, k: number, f: Fill = 'soft'): Prim[] {
  const out: Prim[] = [RC(cx, cy, pw, ph, f, pw * 0.12, 1), C(cx, cy + ph * 0.22, Math.min(pw, ph) * 0.17, 'solid', 0)];
  out.push(...knobs(cx - pw * 0.42, cx + pw * 0.42, cy - ph * 0.24, k, Math.min(pw * 0.1, ph * 0.08), 'strong'));
  return out;
}
interface Board {
  /** pedali per fila, dal fondo al fronte */
  rows: number[];
  /** pedale d'espressione a destra */
  expr?: boolean;
}
const board =
  (o: Board): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [box(w, d, 'mid', s * 0.04)];
    const iw = w - s * 0.1;
    const exw = o.expr ? iw * 0.13 : 0;
    const x0 = -iw / 2;
    const x1 = iw / 2 - exw - (o.expr ? s * 0.03 : 0);
    const n = o.rows.length;
    const rh = (d - s * 0.1) / n;
    // listelli della pedaliera
    for (let j = 0; j < n; j++) {
      const ry = -d / 2 + s * 0.05 + rh * j;
      out.push(R(-w / 2 + s * 0.03, ry + rh * 0.08, w - s * 0.06, rh * 0.84, 'strong', 0, 0));
      const np = o.rows[j];
      const pw = ((x1 - x0) / np) * 0.8;
      for (const [i, x] of cells(x0, x1, np).entries())
        out.push(...pedal(x, ry + rh / 2, pw, rh * 0.8, 1 + ((i + j) % 3), (i + j) % 2 ? 'soft' : 'bg'));
    }
    if (o.expr) {
      const ex = iw / 2 - exw / 2;
      out.push(RC(ex, 0, exw, d * 0.82, 'soft', exw * 0.15, 1));
      for (const y of cells(-d * 0.3, d * 0.3, 5)) out.push(RC(ex, y, exw * 0.6, d * 0.035, 'strong', 0, 0));
    }
    return out;
  };
def('blPedalboardS', ['pedalboard-s'], board({ rows: [4] }));
def('blPedalboardM', ['pedalboard-m'], board({ rows: [3, 4] }));
def('blPedalboardL', ['pedalboard-l'], board({ rows: [5, 6], expr: true }));
/** modeler da pavimento: telaio, schermo, due file di footswitch ad anello, pedale d'espressione */
def('blModeler', ['modeler'], (w, d) => {
  const s = mn(w, d);
  const ew = w * 0.16;
  const mw = w - ew - s * 0.04;
  const mx = -w / 2 + mw / 2;
  const out: Prim[] = [RC(mx, 0, mw, d, 'mid', s * 0.06), RC(mx, -d * 0.28, mw * 0.4, d * 0.24, 'strong', s * 0.02, 0)];
  for (const x of cells(mx - mw * 0.4, mx + mw * 0.4, 5))
    for (const y of [d * 0.06, d * 0.32]) out.push(C(x, y, s * 0.08, 'bg', 1.2), C(x, y, s * 0.045, 'solid', 0));
  out.push(
    ...knobs(mx - mw * 0.44, mx - mw * 0.24, -d * 0.28, 2, s * 0.04, 'solid'),
    ...knobs(mx + mw * 0.24, mx + mw * 0.44, -d * 0.28, 2, s * 0.04, 'solid'),
  );
  const ex = w / 2 - ew / 2;
  out.push(RC(ex, d * 0.04, ew, d * 0.9, 'soft', ew * 0.2, 1));
  for (const y of cells(-d * 0.3, d * 0.35, 4)) out.push(RC(ex, y, ew * 0.6, d * 0.05, 'strong', 0, 0));
  return out;
});
/** accordatore a pedale: display grande, footswitch, jack sui fianchi */
def('blTuner', ['tuner'], (w, d) => {
  const s = mn(w, d);
  return [
    RC(-w * 0.47, -d * 0.1, w * 0.06, d * 0.16, 'mid', 0, 0),
    RC(w * 0.47, -d * 0.1, w * 0.06, d * 0.16, 'mid', 0, 0),
    RC(0, 0, w * 0.88, d, 'soft', s * 0.12),
    RC(0, -d * 0.2, w * 0.66, d * 0.34, 'strong', s * 0.05, 0),
    RC(-w * 0.12, -d * 0.2, w * 0.1, d * 0.18, 'bg', 0, 0),
    C(0, d * 0.24, s * 0.17, 'solid', 0),
  ];
});
/** radio chitarra: ricevitore mezzo rack con due antenne + trasmettitore da cintura */
def('blWirelessGtr', ['wireless-gtr'], (w, d) => {
  const s = mn(w, d);
  const rw = w * 0.6;
  const rx = -w / 2 + rw / 2;
  const out: Prim[] = [
    R(-w / 2, -d * 0.2, rw, d * 0.7, 'soft', s * 0.03),
    R(-w / 2, d * 0.38, rw, d * 0.12, 'mid', s * 0.01, 1),
    RC(rx - rw * 0.15, d * 0.44, rw * 0.3, d * 0.07, 'strong', 0, 0),
    ...knobs(rx + rw * 0.12, rx + rw * 0.42, d * 0.44, 2, d * 0.03, 'solid'),
  ];
  for (const sx of [-1, 1]) {
    const ax = rx + sx * rw * 0.38;
    out.push(L(ax, -d * 0.2, ax + sx * rw * 0.1, -d * 0.48, 2.2), C(ax, -d * 0.2, s * 0.04, 'solid', 0));
  }
  // trasmettitore
  const bx = w / 2 - w * 0.15;
  out.push(
    RC(bx, d * 0.12, w * 0.2, d * 0.42, 'mid', s * 0.04, 1),
    RC(bx, d * 0.06, w * 0.12, d * 0.12, 'strong', 0, 0),
  );
  out.push(L(bx + w * 0.06, -d * 0.09, bx + w * 0.06, -d * 0.4, 2), C(bx - w * 0.04, -d * 0.04, s * 0.03, 'solid', 0));
  return out;
});

// ================================================================== rack, supporti, bauli
/** rack: flight case chiuso, coperchi fronte/retro, angoli a sfera, chiusure a farfalla */
def(
  'blRackCase',
  [2, 4, 6, 8, 12, 16].map((u) => `rack-${u}u`),
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [box(w, d, 'soft', s * 0.03), R(-w * 0.38, -d / 2, w * 0.76, d, 'mid', 0, 0)];
    // coperchi e profili
    for (const sy of [-1, 1]) out.push(L(-w / 2, sy * d * 0.36, w / 2, sy * d * 0.36, 1.4));
    // binari rack ai lati
    for (const sx of [-1, 1]) out.push(RC(sx * w * 0.41, 0, w * 0.06, d * 0.72, 'strong', 0, 0));
    // chiusure a farfalla
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        out.push(RC(sx * w * 0.22, sy * (d / 2 - s * 0.03), s * 0.1, s * 0.06, 'solid', s * 0.01, 0));
    out.push(...balls(w, d, s * 0.06));
    return out;
  },
  true,
);
/** supporto inclinato per ampli: telaio tubolare, battuta frontale, piedini */
def('blAmpStand', ['amp-stand'], (w, d) => {
  const s = mn(w, d);
  const t = s * 0.07;
  const out: Prim[] = [RC(0, -d * 0.05, w * 0.8, d * 0.6, 'soft', 0, 0)];
  for (const sx of [-1, 1]) {
    out.push(RC(sx * w * 0.42, 0, t, d * 0.94, 'mid', t / 2, 1));
    out.push(L(sx * w * 0.42, -d * 0.35, sx * w * 0.3, -d * 0.47, 2.4));
    for (const sy of [-1, 1]) out.push(C(sx * w * 0.42, sy * d * 0.47, t * 0.75, 'solid', 0));
  }
  out.push(RC(0, d * 0.32, w * 0.84, t, 'mid', t / 2, 1), RC(0, d * 0.42, w * 0.84, t * 0.8, 'strong', t / 3, 0));
  out.push(RC(0, -d * 0.36, w * 0.84, t * 0.8, 'mid', t / 2, 1));
  return out;
});
/** forcella con imbottitura (vista dall'alto) */
const cradle = (cx: number, cy: number, r: number): Prim[] => [
  PL([cx - r, cy - r * 0.6, cx - r, cy + r * 0.3, cx + r, cy + r * 0.3, cx + r, cy - r * 0.6], 2.2),
  C(cx - r, cy - r * 0.6, r * 0.28, 'solid', 0),
  C(cx + r, cy - r * 0.6, r * 0.28, 'solid', 0),
];
/** supporto chitarra singolo: treppiede, culla anteriore, forcella del manico */
def('blGtrStand', ['gtr-stand'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [];
  for (const a of [Math.PI * 0.25, Math.PI * 0.75, -Math.PI / 2]) {
    const x = Math.cos(a) * s * 0.46;
    const y = Math.sin(a) * s * 0.46;
    out.push(L(0, -s * 0.05, x, y, 2), C(x, y, s * 0.05, 'solid', 0));
  }
  // culla del corpo, verso il pubblico
  out.push(P([-s * 0.32, s * 0.12, s * 0.32, s * 0.12, s * 0.28, s * 0.2, -s * 0.28, s * 0.2], 'mid', true, 1));
  for (const sx of [-1, 1]) out.push(RC(sx * s * 0.3, s * 0.16, s * 0.08, s * 0.14, 'strong', s * 0.02, 0));
  out.push(C(0, -s * 0.05, s * 0.06, 'mid', 1));
  out.push(...cradle(0, -s * 0.2, s * 0.1));
  return out;
});
/** supporto triplo: telaio tubolare aperto, tre culle davanti e tre forcelle dietro */
def('blGtrStand3', ['gtr-stand-3'], (w, d) => {
  const s = mn(w, d);
  const t = s * 0.06;
  const out: Prim[] = [];
  for (const sx of [-1, 1]) {
    out.push(RC(sx * w * 0.46, 0, t, d * 0.96, 'mid', t / 2, 1));
    for (const sy of [-1, 1]) out.push(C(sx * w * 0.46, sy * d * 0.46, t * 0.8, 'solid', 0));
  }
  out.push(RC(0, d * 0.2, w * 0.92, t, 'mid', t / 2, 1), RC(0, -d * 0.22, w * 0.92, t * 0.8, 'mid', t / 2, 1));
  for (const x of cells(-w * 0.42, w * 0.42, 3)) {
    out.push(RC(x, d * 0.2, w * 0.18, t * 2.2, 'strong', t, 0));
    out.push(...cradle(x, -d * 0.24, s * 0.08));
  }
  return out;
});
/** rastrelliera chitarre: cornice chiusa, pettine imbottito dietro, culla a tacche davanti */
def('blGtrRack5', ['gtr-rack-5'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'soft', s * 0.03), R(-w * 0.46, -d * 0.42, w * 0.92, d * 0.84, 'bg', 0, 1)];
  // pettine posteriore (6 denti = 5 posti)
  out.push(RC(0, -d * 0.34, w * 0.92, d * 0.08, 'mid', 0, 0));
  for (const x of cells(-w * 0.46, w * 0.46, 6).map((x, i, a) =>
    i === 0 ? -w * 0.45 : i === a.length - 1 ? w * 0.45 : x,
  ))
    out.push(RC(x, -d * 0.24, s * 0.05, d * 0.16, 'strong', s * 0.02, 0));
  // culla anteriore a tacche
  out.push(RC(0, d * 0.3, w * 0.92, d * 0.12, 'mid', 0, 0));
  for (const x of cells(-w * 0.46, w * 0.46, 5)) out.push(E(x, d * 0.27, w * 0.05, d * 0.05, 'strong', 0));
  // fianchi
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - s * 0.03), 0, s * 0.06, d, 'mid', 0, 0));
  return out;
});
/** baule backline: pattini, angoli a sfera, maniglie a coppa sui lati corti, chiusure davanti */
def('blBacklineCase', ['backline-case'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [
    box(w, d, 'soft', s * 0.03),
    R(-w / 2 + s * 0.06, -d / 2 + s * 0.06, w - s * 0.12, d - s * 0.12, 'none', 0, 1.2),
  ];
  for (const sy of [-1, 1]) out.push(RC(0, sy * d * 0.2, w * 0.8, d * 0.08, 'mid', d * 0.02, 0));
  for (const sx of [-1, 1])
    out.push(
      RC(sx * (w / 2 - s * 0.05), 0, s * 0.1, d * 0.28, 'strong', s * 0.03, 0),
      RC(sx * (w / 2 - s * 0.05), 0, s * 0.03, d * 0.2, 'bg', 0, 0),
    );
  for (const x of [-w * 0.3, w * 0.3]) out.push(RC(x, d / 2 - s * 0.03, s * 0.12, s * 0.06, 'solid', 0, 0));
  out.push(...balls(w, d, s * 0.06));
  return out;
});
/** baule officina: coperchio a due ante, cerniera, maniglie, morsa sull'angolo */
def('blWorkbox', ['workbox'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'soft', s * 0.03)];
  out.push(R(-w / 2, -d / 2, w, d * 0.1, 'strong', 0, 0));
  out.push(L(0, -d * 0.4, 0, d / 2, 1.6));
  for (const sx of [-1, 1]) {
    out.push(...strap(sx * w * 0.25, d * 0.05, w * 0.18, s * 0.05));
    out.push(RC(sx * w * 0.07, d / 2 - s * 0.03, s * 0.08, s * 0.06, 'solid', 0, 0));
  }
  // morsa
  const vx = w / 2 - s * 0.16;
  const vy = d / 2 - s * 0.18;
  out.push(
    RC(vx, vy, s * 0.2, s * 0.14, 'mid', 0, 1),
    RC(vx, vy - s * 0.08, s * 0.22, s * 0.04, 'solid', 0, 0),
    L(vx, vy + s * 0.07, vx, vy + s * 0.15, 2),
  );
  out.push(...balls(w, d, s * 0.05));
  return out;
});
/** chitarra elettrica distesa lungo x (paletta verso +x) */
function lyingGuitar(cx: number, cy: number, len: number, wid: number): Prim[] {
  const bl = len * 0.42;
  const body = swapXY(
    lobes([
      { cy: -bl * 0.22, rx: wid * 0.42, ry: bl * 0.3 },
      { cy: bl * 0.18, rx: wid * 0.5, ry: bl * 0.34 },
    ]),
  ).map((v, i) => (i % 2 ? v + cy : -v + cx - len / 2 + bl / 2));
  const nx0 = cx - len / 2 + bl * 0.9;
  return [
    P(body, 'mid', true),
    RC((nx0 + cx + len / 2 - len * 0.1) / 2, cy, cx + len / 2 - len * 0.1 - nx0, wid * 0.11, 'strong', 0, 0),
    RC(cx + len / 2 - len * 0.06, cy, len * 0.12, wid * 0.2, 'solid', wid * 0.04, 0),
    RC(cx - len / 2 + bl * 0.45, cy, bl * 0.12, wid * 0.32, 'strong', 0, 0),
  ];
}
/** postazione backliner: banco con tappetino, chitarra distesa, poggiamanico, due chitarre in piedi, lampada */
def('blGtrTechStation', ['gtr-tech-station'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'soft', s * 0.02), R(-w * 0.46, -d * 0.1, w * 0.66, d * 0.52, 'bg', s * 0.03, 1)];
  out.push(...lyingGuitar(-w * 0.12, d * 0.16, w * 0.6, d * 0.36));
  out.push(RC(w * 0.13, d * 0.16, w * 0.04, d * 0.16, 'strong', 0, 0));
  // due chitarre in piedi sul fondo (corpi visti di taglio)
  for (const x of [-w * 0.32, -w * 0.12])
    out.push(E(x, -d * 0.32, w * 0.08, d * 0.06, 'mid'), RC(x, -d * 0.32, w * 0.018, d * 0.1, 'strong', 0, 0));
  // vassoio attrezzi e lampada
  out.push(R(w * 0.27, -d * 0.1, w * 0.19, d * 0.5, 'mid', s * 0.02, 1));
  for (const y of cells(-d * 0.06, d * 0.36, 3)) out.push(RC(w * 0.365, y, w * 0.12, d * 0.04, 'strong', 0, 0));
  out.push(C(w * 0.36, -d * 0.3, s * 0.09, 'bg', 1.2), C(w * 0.36, -d * 0.3, s * 0.04, 'solid', 0));
  return out;
});

// ================================================================== elettronica
/** lettore DJ (CDJ): jog grande, schermo dietro, play/cue davanti a sinistra, pitch a destra */
const cdj: GlyphFn = (w, d) => {
  const s = mn(w, d);
  const jr = Math.min(w * 0.34, d * 0.3);
  const jy = d * 0.08;
  return [
    box(w, d, 'soft', s * 0.05),
    RC(-w * 0.04, -d * 0.34, w * 0.6, d * 0.18, 'strong', s * 0.02, 0),
    C(-w * 0.04, jy, jr, 'mid'),
    C(-w * 0.04, jy, jr * 0.6, 'bg', 1),
    C(-w * 0.04, jy, jr * 0.18, 'strong', 0),
    C(-w * 0.36, d * 0.38, s * 0.06, 'solid', 0),
    C(-w * 0.36, d * 0.24, s * 0.06, 'strong', 0),
    RC(w * 0.4, d * 0.16, w * 0.05, d * 0.44, 'strong', 0, 0),
    RC(w * 0.4, d * 0.12, w * 0.12, d * 0.05, 'bg', 0, 1),
  ];
};
/** mixer DJ: colonne di manopole, fader di canale, crossfader */
const djMixer =
  (ch: number): GlyphFn =>
  (w, d) => {
    const s = mn(w, d);
    const out: Prim[] = [box(w, d, 'soft', s * 0.04)];
    const xs = cells(-w * 0.42, w * 0.42, ch);
    const cw = (w * 0.84) / ch;
    for (const x of xs) {
      for (const y of cells(-d * 0.42, -d * 0.02, 4)) out.push(C(x, y, Math.min(cw * 0.26, d * 0.04), 'strong', 0));
      out.push(RC(x, d * 0.2, cw * 0.14, d * 0.2, 'strong', 0, 0), RC(x, d * 0.16, cw * 0.4, d * 0.04, 'bg', 0, 1));
    }
    out.push(RC(0, d * 0.4, w * 0.4, d * 0.03, 'strong', 0, 0), RC(0, d * 0.4, w * 0.06, d * 0.08, 'bg', 0, 1));
    return out;
  };
/** giradischi: piatto con disco, braccio, pitch */
const turntable: GlyphFn = (w, d) => {
  const s = mn(w, d);
  const pr = Math.min(w * 0.4, d * 0.44);
  const px = -w * 0.08;
  return [
    box(w, d, 'soft', s * 0.03),
    C(px, 0, pr, 'strong', 0),
    C(px, 0, pr * 0.93, 'mid', 0),
    C(px, 0, pr * 0.7, 'none', 1),
    C(px, 0, pr * 0.32, 'bg', 0),
    C(px, 0, pr * 0.05, 'solid', 0),
    C(w * 0.38, -d * 0.32, s * 0.08, 'mid', 1),
    PL([w * 0.38, -d * 0.32, w * 0.36, d * 0.1, w * 0.26, d * 0.2], 2.4),
    RC(w * 0.25, d * 0.22, s * 0.05, s * 0.07, 'solid', 0, 0),
    RC(w * 0.42, d * 0.24, w * 0.04, d * 0.34, 'strong', 0, 0),
    RC(-w * 0.42, d * 0.4, s * 0.1, s * 0.08, 'solid', 0, 0),
  ];
};
/** piano del tavolo sotto un set */
const tableTop = (w: number, d: number): Prim[] => [box(w, d, 'none', mn(w, d) * 0.02, 1.2)];

def('elDjSet2', ['dj-set'], (w, d) => {
  const pw = w * 0.3;
  const mw = w * 0.26;
  const gd = d * 0.82;
  return [
    ...tableTop(w, d),
    ...at(cdj, -w / 2 + w * 0.03 + pw / 2, 0, pw, gd),
    ...at(djMixer(2), 0, 0, mw, gd),
    ...at(cdj, w / 2 - w * 0.03 - pw / 2, 0, pw, gd),
  ];
});
def('elDjSet4', ['dj-set-4'], (w, d) => {
  const pw = w * 0.2;
  const mw = w * 0.16;
  const gd = d * 0.82;
  const xs = [-w * 0.39, -w * 0.19, w * 0.19, w * 0.39];
  return [...tableTop(w, d), ...xs.flatMap((x) => at(cdj, x, 0, pw * 0.96, gd)), ...at(djMixer(4), 0, 0, mw, gd)];
});
def('elTurntables', ['turntables'], (w, d) => {
  const tw = w * 0.38;
  const mw = w * 0.17;
  const gd = d * 0.86;
  return [
    ...tableTop(w, d),
    ...at(turntable, -w / 2 + w * 0.02 + tw / 2, 0, tw, gd),
    ...at(djMixer(2), 0, 0, mw, gd * 0.9),
    ...at(turntable, w / 2 - w * 0.02 - tw / 2, 0, tw, gd),
  ];
});
/** consolle DJ: frontale curvo verso il pubblico, set al centro, monitor da booth ai lati */
def('elDjBooth', ['dj-booth'], (w, d) => {
  const s = mn(w, d);
  const fy = d * 0.24;
  const out: Prim[] = [
    P([-w / 2, -d / 2, w / 2, -d / 2, w / 2, fy, ...qbez(w / 2, fy, 0, d / 2 + d * 0.2, -w / 2, fy, 16)], 'soft', true),
    PL([w / 2, fy, ...qbez(w / 2, fy, 0, d / 2 + d * 0.2, -w / 2, fy, 16)], 2.4),
  ];
  const gd = d * 0.58;
  const gy = -d * 0.12;
  out.push(
    ...at(cdj, -w * 0.15, gy, w * 0.14, gd),
    ...at(djMixer(4), 0, gy, w * 0.13, gd),
    ...at(cdj, w * 0.15, gy, w * 0.14, gd),
  );
  // monitor da booth rivolti al DJ (fronte verso -y)
  for (const sx of [-1, 1]) {
    const mx = sx * w * 0.4;
    out.push(RC(mx, -d * 0.1, w * 0.12, d * 0.5, 'mid', s * 0.02), E(mx, -d * 0.32, w * 0.04, d * 0.04, 'strong', 0));
    out.push(R(mx - w * 0.06, -d * 0.35, w * 0.12, d * 0.06, 'strong', 0, 0));
  }
  return out;
});
/** laptop aperto: schermo di taglio sul fondo, tastiera, trackpad */
const laptopTop: GlyphFn = (w, d) => {
  const s = mn(w, d);
  return [
    R(-w / 2, -d * 0.36, w, d * 0.86, 'soft', s * 0.04),
    R(-w / 2 + s * 0.02, -d / 2, w - s * 0.04, d * 0.12, 'strong', s * 0.02, 0),
    ...padGrid(-w * 0.42, -d * 0.28, w * 0.84, d * 0.38, 10, 4, 'mid'),
    RC(0, d * 0.3, w * 0.34, d * 0.24, 'bg', s * 0.02, 1),
  ];
};
def('elLaptop', ['laptop'], laptopTop);
/** playback ridondante: case rack con due laptop sopra e switcher davanti */
def('elPlaybackRig', ['playback-rig'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'mid', s * 0.03), ...balls(w, d, s * 0.05)];
  out.push(
    ...at(laptopTop, -w * 0.23, -d * 0.12, w * 0.42, d * 0.48),
    ...at(laptopTop, w * 0.23, -d * 0.12, w * 0.42, d * 0.48),
  );
  out.push(RC(0, d * 0.3, w * 0.7, d * 0.16, 'soft', s * 0.02, 1));
  out.push(
    ...knobs(-w * 0.3, -w * 0.05, d * 0.3, 2, s * 0.03, 'solid'),
    ...knobs(w * 0.05, w * 0.3, d * 0.3, 2, s * 0.03, 'bg'),
  );
  out.push(RC(0, d * 0.3, w * 0.08, d * 0.08, 'strong', 0, 0));
  return out;
});
/** campionatore (stile MPC): 4×4 pad, schermo, ruota dati */
def('elSampler', ['sampler'], (w, d) => {
  const s = mn(w, d);
  return [
    box(w, d, 'soft', s * 0.05),
    RC(-w * 0.1, -d * 0.3, w * 0.56, d * 0.26, 'strong', s * 0.02, 0),
    ...padGrid(-w * 0.44, -d * 0.1, w * 0.6, d * 0.56, 4, 4, 'mid'),
    C(w * 0.3, d * 0.12, s * 0.12, 'mid'),
    C(w * 0.34, d * 0.07, s * 0.025, 'solid', 0),
    ...knobs(w * 0.22, w * 0.44, -d * 0.36, 2, s * 0.04),
    ...knobs(w * 0.22, w * 0.44, -d * 0.22, 2, s * 0.04),
    ...knobs(w * 0.22, w * 0.44, d * 0.36, 3, s * 0.025, 'solid'),
  ];
});
/** drum machine (stile TR): file di manopole per strumento, 16 tasti step a gruppi di 4 */
def('elDrumMachine', ['drum-machine'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [
    box(w, d, 'soft', s * 0.03),
    RC(-w * 0.34, -d * 0.36, w * 0.22, d * 0.14, 'strong', 0, 0),
    C(-w * 0.08, -d * 0.36, s * 0.07, 'mid', 1),
  ];
  for (const y of [-d * 0.12, d * 0.08]) out.push(...knobs(-w * 0.46, w * 0.46, y, 10, s * 0.03));
  out.push(...knobs(w * 0.1, w * 0.44, -d * 0.36, 4, s * 0.03, 'solid'));
  const tones: Fill[] = ['solid', 'mid', 'bg', 'strong'];
  const xs = cells(-w * 0.46, w * 0.46, 16);
  const bw = ((w * 0.92) / 16) * 0.72;
  xs.forEach((x, i) => out.push(RC(x, d * 0.32, bw, d * 0.18, tones[Math.floor(i / 4)], bw * 0.1, 1)));
  return out;
});
/** pad elettronico (stile SPD): 9 pad grandi in gomma, striscia comandi sul fondo */
def('elSpdPad', ['spd-pad'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'mid', s * 0.08), R(-w * 0.46, -d * 0.46, w * 0.92, d * 0.2, 'strong', s * 0.04, 0)];
  out.push(
    RC(-w * 0.18, -d * 0.36, w * 0.2, d * 0.1, 'bg', 0, 0),
    ...knobs(w * 0.06, w * 0.4, -d * 0.36, 3, s * 0.03, 'bg'),
  );
  const xs = cells(-w * 0.45, w * 0.45, 3);
  const ys = cells(-d * 0.22, d * 0.46, 3);
  for (const x of xs) for (const y of ys) out.push(RC(x, y, w * 0.27, d * 0.19, 'soft', s * 0.05, 1));
  return out;
});
/** controller MIDI: tastiera davanti, ruote pitch/mod, pad e manopole dietro */
def('elMidiController', ['midi-controller'], (w, d) => {
  const s = mn(w, d);
  const ky = d * 0.02;
  const out: Prim[] = [box(w, d, 'soft', s * 0.04), R(-w * 0.3, ky, w * 0.76, d * 0.44, 'bg', 0, 1)];
  const n = 15;
  const kw = (w * 0.76) / n;
  for (let i = 1; i < n; i++) out.push(L(-w * 0.3 + kw * i, ky, -w * 0.3 + kw * i, d * 0.46, 1));
  for (let i = 0; i < n - 1; i++)
    if (i % 7 !== 2 && i % 7 !== 6) out.push(R(-w * 0.3 + kw * (i + 0.66), ky, kw * 0.68, d * 0.26, 'solid', 0, 0));
  for (const x of [-w * 0.42, -w * 0.36]) out.push(RC(x, d * 0.24, w * 0.04, d * 0.34, 'strong', s * 0.01, 0));
  out.push(...padGrid(-w * 0.46, -d * 0.44, w * 0.4, d * 0.38, 4, 2, 'mid'));
  out.push(...knobs(0, w * 0.46, -d * 0.34, 4, s * 0.04), ...knobs(0, w * 0.46, -d * 0.16, 4, s * 0.04));
  return out;
});
/** groovebox: banco di fader, display, fila di 16 step */
def('elGroovebox', ['groovebox'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'soft', s * 0.05), RC(-w * 0.26, -d * 0.3, w * 0.36, d * 0.22, 'strong', s * 0.02, 0)];
  for (const x of cells(0, w * 0.46, 6))
    out.push(
      RC(x, -d * 0.18, s * 0.025, d * 0.42, 'strong', 0, 0),
      RC(x, -d * 0.24 + ((x * 7) % (d * 0.2)), s * 0.07, d * 0.07, 'bg', 0, 1),
    );
  out.push(...knobs(-w * 0.44, -w * 0.06, -d * 0.04, 4, s * 0.035, 'mid'));
  const xs = cells(-w * 0.46, w * 0.46, 16);
  const bw = ((w * 0.92) / 16) * 0.7;
  for (const [i, x] of xs.entries())
    out.push(RC(x, d * 0.22 + (i % 2) * 0, bw, bw, i % 4 === 0 ? 'solid' : 'mid', bw * 0.2, 0));
  out.push(...knobs(-w * 0.4, w * 0.4, d * 0.38, 8, s * 0.022, 'strong'));
  return out;
});
/** synth modulare: valigia con due file di moduli, jack, manopole, cavi patch */
def('elModular', ['modular'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'strong', s * 0.04)];
  const rows = [-d * 0.22, d * 0.22];
  const widths = [3, 2, 4, 2, 3, 1, 4, 2, 3];
  const tot = widths.reduce((a, b) => a + b, 0);
  const iw = w - s * 0.12;
  for (const [ri, ry] of rows.entries()) {
    out.push(RC(0, ry, iw, d * 0.4, 'soft', 0, 0));
    let x = -iw / 2;
    for (let k = 0; k < widths.length; k++) {
      const mw = (iw * widths[(k + ri * 3) % widths.length]) / tot;
      const mx = x + mw / 2;
      out.push(RC(mx, ry, mw * 0.94, d * 0.36, (k + ri) % 3 === 0 ? 'mid' : 'bg', 0, 1));
      out.push(C(mx, ry - d * 0.08, Math.min(mw * 0.3, d * 0.05), 'strong', 0));
      out.push(C(mx, ry + d * 0.11, Math.min(mw * 0.18, d * 0.025), 'solid', 0));
      x += mw;
    }
  }
  // cavi patch
  out.push(PL(qbez(-w * 0.3, -d * 0.11, -w * 0.15, d * 0.2, w * 0.05, d * 0.33), 2.2));
  out.push(PL(qbez(w * 0.1, -d * 0.11, w * 0.25, d * 0.15, w * 0.35, -d * 0.11), 2.2));
  return out;
});
/** looper da pavimento: tre tracce con anello LED attorno al footswitch, display al centro */
def('elLooper', ['looper'], (w, d) => {
  const s = mn(w, d);
  const out: Prim[] = [box(w, d, 'mid', s * 0.08), RC(0, -d * 0.32, w * 0.36, d * 0.2, 'strong', s * 0.02, 0)];
  for (const x of cells(-w * 0.45, w * 0.45, 3)) {
    out.push(
      C(x, d * 0.1, s * 0.22, 'none', 2.2),
      C(x, d * 0.1, s * 0.15, 'soft', 1),
      C(x, d * 0.1, s * 0.07, 'solid', 0),
    );
    out.push(RC(x, d * 0.42, w * 0.1, d * 0.06, 'strong', 0, 0));
  }
  out.push(
    ...knobs(-w * 0.44, -w * 0.24, -d * 0.32, 2, s * 0.05, 'soft'),
    ...knobs(w * 0.24, w * 0.44, -d * 0.32, 2, s * 0.05, 'soft'),
  );
  return out;
});
/** interfaccia audio da tavolo: manopola volume grande, ingressi combo sul fronte, meter */
def('elAudioInterface', ['audio-interface'], (w, d) => {
  const s = mn(w, d);
  return [
    box(w, d, 'soft', s * 0.1),
    C(w * 0.16, -d * 0.04, s * 0.3, 'mid'),
    C(w * 0.16, -d * 0.04, s * 0.2, 'strong', 0),
    C(w * 0.16 + s * 0.12, -d * 0.12, s * 0.035, 'bg', 0),
    ...knobs(-w * 0.34, -w * 0.06, -d * 0.2, 2, s * 0.08),
    RC(-w * 0.2, d * 0.08, w * 0.3, d * 0.06, 'solid', 0, 0),
    ...[-w * 0.3, -w * 0.1].flatMap((x) => [C(x, d * 0.36, s * 0.1, 'bg', 1.2), C(x, d * 0.36, s * 0.04, 'solid', 0)]),
  ];
});
