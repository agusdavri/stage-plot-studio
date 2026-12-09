/**
 * Simboli della pianta: famiglia "stage" (palco, arredi, rigging, luci, video, corrente, cavi,
 * sicurezza, logistica, annotazioni). Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 */
import { C, E, L, P, PL, R, RC, TH, arc, port, qbez } from '../glyphKit';
import type { Fill, GlyphFn, Prim } from '../glyphKit';

export const GLYPHS: Record<string, GlyphFn> = {};
export const ITEMS: Record<string, string[]> = {};
export const VARIANTS: string[][] = [];

/** rettangolo pieno w×d centrato */
const fr = (w: number, d: number, f: Fill = 'soft', rx = 0, sw?: number): Prim => R(-w / 2, -d / 2, w, d, f, rx, sw);
/** n numeri equidistanti da a a b (estremi inclusi) */
const lin = (a: number, b: number, n: number): number[] =>
  n <= 1 ? [(a + b) / 2] : Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
/** n centri di celle uguali che dividono [a,b] */
const cells = (a: number, b: number, n: number): number[] =>
  Array.from({ length: Math.max(1, n) }, (_, i) => a + ((b - a) * (i + 0.5)) / Math.max(1, n));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** registra un simbolo e gli elementi che lo usano */
function def(name: string, ids: string[], fn: GlyphFn, variants = false) {
  GLYPHS[name] = fn;
  ITEMS[name] = ids;
  if (variants && ids.length > 1) VARIANTS.push(ids);
}
const sizes = (prefix: string, dims: string[], hs: number[]) =>
  dims.flatMap((dm) => hs.map((h) => `${prefix}${dm}-${h}`));

// =================================================================== PALCO
def(
  'stageRiser',
  sizes('riser-', ['1x1', '1x2', '2x1', '2x2', '2x3', '3x2'], [20, 40, 60, 80, 100]),
  (w, d) => {
    const s = Math.min(w, d);
    const c = Math.min(0.11, s * 0.11);
    const sk = Math.min(0.035, s * 0.04);
    const horiz = w >= d;
    const out: Prim[] = [fr(w, d, 'mid'), R(-w / 2 + sk, -d / 2 + sk, w - sk * 2, d - sk * 2, 'soft', 0, TH)];
    // moduli da 1×2 m: giunti ogni 1 m sul lato lungo e ogni 2 m sull'altro
    const stepX = horiz ? 1 : 2;
    const stepY = horiz ? 2 : 1;
    for (let x = stepX; x < w - 0.3; x += stepX) {
      out.push(
        L(-w / 2 + x, -d / 2 + sk, -w / 2 + x, d / 2 - sk, TH),
        RC(-w / 2 + x, -d / 2 + sk / 2, c * 0.45, sk, 'strong', 0, 0),
      );
      out.push(RC(-w / 2 + x, d / 2 - sk / 2, c * 0.45, sk, 'strong', 0, 0));
    }
    for (let y = stepY; y < d - 0.3; y += stepY) {
      out.push(
        L(-w / 2 + sk, -d / 2 + y, w / 2 - sk, -d / 2 + y, TH),
        RC(-w / 2 + sk / 2, -d / 2 + y, sk, c * 0.45, 'strong', 0, 0),
      );
      out.push(RC(w / 2 - sk / 2, -d / 2 + y, sk, c * 0.45, 'strong', 0, 0));
    }
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - c / 2), sy * (d / 2 - c / 2), c, c, 'strong', c * 0.2, TH));
    return out;
  },
  true,
);

/** pedana su ruote: ruote orientabili sporgenti ai bordi, freno e bordo anteriore */
function rolling(kind: 'drum' | 'keys'): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const wl = s * 0.075;
    const sk = s * 0.03;
    const out: Prim[] = [fr(w, d, 'mid'), R(-w / 2 + sk, -d / 2 + sk, w - sk * 2, d - sk * 2, 'soft', 0, TH)];
    const caster = (x: number, y: number, sx: number) => {
      out.push(
        RC(x - sx * wl * 0.2, y, wl * 0.5, wl * 1.6, 'solid', wl * 0.15, TH),
        C(x + sx * wl * 0.55, y, wl * 0.5, 'bg', TH),
      );
    };
    const px = w / 2 - wl * 1.35;
    const py = d / 2 - wl * 1.35;
    if (kind === 'drum') {
      out.push(C(0, 0, s * 0.36, 'none', TH), PL(arc(0, 0, s * 0.25, s * 0.25, 0, Math.PI * 2, 24), TH * 0.7, true));
      // rampetta di accesso sul fronte
      out.push(
        P(
          [
            -w * 0.3,
            d / 2 - sk,
            w * 0.3,
            d / 2 - sk,
            w * 0.36,
            d / 2 - sk - d * 0.07,
            -w * 0.36,
            d / 2 - sk - d * 0.07,
          ],
          'strong',
          true,
          TH,
        ),
      );
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) caster(sx * px, sy * py, sx);
    } else {
      out.push(R(-w / 2 + sk, -d / 2 + sk, w - sk * 2, d * 0.1, 'mid', 0, TH));
      out.push(L(-w / 2 + sk, d / 2 - sk - d * 0.08, w / 2 - sk, d / 2 - sk - d * 0.08, TH));
      for (const x of [-1, -0.34, 0.34, 1]) caster(x * px, (x === -1 || x === 1 ? -1 : 1) * py * 0.92, x < 0 ? -1 : 1);
      for (const x of [-1, 1]) caster(x * px, py, x);
    }
    return out;
  };
}
def('rollingRiserDrum', ['riser-drum-rolling'], rolling('drum'));
def('rollingRiserKeys', ['riser-keys-rolling'], rolling('keys'));

def('stageStairs', ['stairs'], (w, d) => {
  const rail = Math.min(0.05, w * 0.07);
  const out: Prim[] = [fr(w, d, 'soft')];
  const n = clamp(Math.round(d / 0.26), 3, 8);
  for (let i = 0; i < n; i++) {
    const y0 = -d / 2 + (d * i) / n;
    out.push(R(-w / 2 + rail * 2, y0, w - rail * 4, d / n, i % 2 ? 'soft' : 'bg', 0, TH));
    out.push(R(-w / 2 + rail * 2, y0 + (d / n) * 0.8, w - rail * 4, (d / n) * 0.2, 'mid', 0, 0));
  }
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - rail);
    out.push(L(x, -d / 2, x, d / 2, 2.2));
    for (const y of [-d / 2 + rail, 0, d / 2 - rail]) out.push(C(x, y, rail * 0.8, 'solid', 0));
  }
  return out;
});
def('stepsBlock', ['stairs-riser'], (w, d) => {
  const out: Prim[] = [];
  const n = 3;
  const tones: Fill[] = ['mid', 'soft', 'bg'];
  for (let i = 0; i < n; i++) {
    const inset = i * w * 0.0;
    out.push(R(-w / 2 + inset, -d / 2 + (d * i) / n, w, d / n + 0.0001, tones[i], 0, TH));
  }
  for (const sx of [-1, 1]) out.push(R(sx * (w / 2 - w * 0.04) - w * 0.04, -d / 2, w * 0.08, d, 'strong', 0, 0));
  return out;
});
def('ladderRungs', ['ladder'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  const rw = s * 0.09;
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - rw / 2), 0, rw, d, 'mid', rw * 0.3));
  const n = Math.max(3, Math.round(d / 0.3));
  for (const y of cells(-d / 2 + 0.05, d / 2 - 0.05, n))
    out.push(RC(0, y, w - rw * 2, Math.min(0.035, d * 0.025), 'soft', 0, TH));
  for (const sx of [-1, 1])
    for (const y of [-1, 1])
      out.push(RC(sx * (w / 2 - rw / 2), y * (d / 2 - rw * 0.4), rw * 1.4, rw * 0.8, 'solid', 0, 0));
  return out;
});
def('loadRamp', ['ramp'], (w, d) => {
  const rail = w * 0.07;
  const out: Prim[] = [fr(w, d, 'soft'), R(-w / 2 + rail, -d / 2, w - rail * 2, d * 0.05, 'strong', 0, 0)];
  for (const sx of [-1, 1]) out.push(R(sx * (w / 2 - rail / 2) - rail / 2, -d / 2, rail, d, 'mid', 0, TH));
  // zigrinatura a spina di pesce
  const n = Math.max(4, Math.round(d / 0.22));
  for (const y of lin(-d / 2 + d * 0.1, d / 2 - d * 0.03, n))
    out.push(PL([-w / 2 + rail * 1.4, y + w * 0.08, 0, y - w * 0.06, w / 2 - rail * 1.4, y + w * 0.08], TH));
  out.push(
    P([-w * 0.3, d / 2, w * 0.3, d / 2, w * 0.22, d / 2 - d * 0.03, -w * 0.22, d / 2 - d * 0.03], 'mid', true, TH),
  );
  return out;
});
def('backdropDrape', ['backdrop'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, TH)];
  const pts: number[] = [];
  const n = Math.max(8, Math.round(w / 0.16));
  for (let i = 0; i <= n; i++) pts.push(-w / 2 + (w * i) / n, Math.sin((i / n) * Math.PI * 2 * (w / 1.2)) * d * 0.32);
  out.push(PL(pts, 1.1));
  for (const x of lin(-w / 2 + 0.2, w / 2 - 0.2, Math.max(4, Math.round(w / 0.8))))
    out.push(C(x, -d * 0.36, d * 0.07, 'solid', 0));
  out.push(R(-w / 2, -d / 2, d * 0.7, d, 'strong', 0, 0), R(w / 2 - d * 0.7, -d / 2, d * 0.7, d, 'strong', 0, 0));
  return out;
});
def('maskingDrape', ['masking-black'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'strong', 0, TH)];
  const n = Math.max(10, Math.round(w / 0.1));
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) pts.push(-w / 2 + (w * i) / n, i % 2 ? d * 0.42 : -d * 0.42);
  out.push(P([-w / 2, -d / 2, ...pts.slice(0, 0), w / 2, -d / 2, w / 2, d / 2, -w / 2, d / 2], 'strong', true, 0));
  out.push(PL(pts, 0.8));
  out.push(R(-w / 2, d / 2 - d * 0.18, w, d * 0.18, 'solid', 0, 0));
  return out;
});
def('wingFlat', ['wing-flat'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, TH)];
  out.push(L(-w / 2, -d / 2, w / 2, d / 2, TH), L(w / 2, -d / 2, -w / 2, d / 2, TH));
  const n = Math.max(2, Math.round(d / 0.5));
  for (const y of lin(-d / 2, d / 2, n + 1)) out.push(L(-w / 2, y, w / 2, y, TH));
  out.push(fr(w, d * 0.08, 'strong', 0, 0), RC(0, d / 2 - d * 0.04, w, d * 0.08, 'strong', 0, 0));
  out.push(RC(0, -d / 2 + d * 0.04, w, d * 0.08, 'strong', 0, 0));
  return out;
});
def('danceFloor', ['dancefloor'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'mid', 0, TH)];
  const sk = Math.min(w, d) * 0.03;
  out.push(R(-w / 2 + sk, -d / 2 + sk, w - sk * 2, d - sk * 2, 'bg', 0, TH));
  const nx = Math.max(1, Math.round(w / 1));
  const ny = Math.max(1, Math.round(d / 1));
  for (let i = 1; i < nx; i++) out.push(L(-w / 2 + (w * i) / nx, -d / 2 + sk, -w / 2 + (w * i) / nx, d / 2 - sk, 1));
  for (let j = 1; j < ny; j++) out.push(L(-w / 2 + sk, -d / 2 + (d * j) / ny, w / 2 - sk, -d / 2 + (d * j) / ny, 1));
  // incastri a coda di rondine ai giunti
  for (let i = 1; i < nx; i++)
    for (let j = 0; j < ny; j++)
      out.push(RC(-w / 2 + (w * i) / nx, -d / 2 + (d * (j + 0.5)) / ny, sk * 1.8, sk * 1.8, 'solid', 0, 0));
  return out;
});
def('drumRug', ['drum-carpet'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.02, TH)];
  const b = s * 0.07;
  out.push(R(-w / 2 + b, -d / 2 + b, w - b * 2, d - b * 2, 'bg', 0, TH));
  out.push(R(-w / 2 + b * 1.7, -d / 2 + b * 1.7, w - b * 3.4, d - b * 3.4, 'none', 0, TH * 0.7));
  out.push(
    E(0, 0, w * 0.32, d * 0.32, 'mid', TH),
    E(0, 0, w * 0.2, d * 0.2, 'none', TH),
    C(0, 0, s * 0.05, 'strong', 0),
  );
  const n = Math.max(6, Math.round(w / 0.07));
  for (const x of lin(-w / 2 + b, w / 2 - b, n))
    out.push(
      L(x, -d / 2, x, -d / 2 - 0.0, 0.0),
      L(x, d / 2 - b * 0.35, x, d / 2, TH * 0.7),
      L(x, -d / 2, x, -d / 2 + b * 0.35, TH * 0.7),
    );
  return out;
});
def('pitCover', ['orchestra-pit-cover'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', 0, TH)];
  const nx = Math.max(2, Math.round(w / 1));
  for (let i = 1; i < nx; i++) out.push(L(-w / 2 + (w * i) / nx, -d / 2, -w / 2 + (w * i) / nx, d / 2, TH));
  out.push(L(-w / 2, 0, w / 2, 0, TH));
  for (let i = 0; i < nx; i++)
    for (const sy of [-1, 1])
      out.push(RC(-w / 2 + (w * (i + 0.5)) / nx, sy * d * 0.25, 0.12, 0.05, 'strong', 0.02, TH));
  out.push(
    R(-w / 2, d / 2 - d * 0.1, w, d * 0.1, 'mid', 0, TH),
    L(-w / 2, -d / 2, w / 2, d / 2, TH * 0.7, true),
    L(w / 2, -d / 2, -w / 2, d / 2, TH * 0.7, true),
  );
  return out;
});

// =================================================================== ARREDI
function chairGlyph(arms: boolean): GlyphFn {
  return (w, d) => {
    const out: Prim[] = [];
    const bk = d * 0.2;
    out.push(RC(0, -d / 2 + bk / 2, w * 0.92, bk, 'mid', bk * 0.4));
    out.push(R(-w * 0.4, -d / 2 + bk * 0.9, w * 0.8, d * 0.72, 'soft', w * 0.08));
    out.push(R(-w * 0.3, -d / 2 + bk * 1.4, w * 0.6, d * 0.52, 'bg', w * 0.05, TH));
    if (arms)
      for (const sx of [-1, 1])
        out.push(R(sx * w * 0.44 - w * 0.06, -d * 0.18, w * 0.12, d * 0.5, 'strong', w * 0.04, TH));
    else for (const sx of [-1, 1]) out.push(C(sx * w * 0.38, d * 0.4, w * 0.04, 'solid', 0));
    return out;
  };
}
def('chairArms', ['chair'], chairGlyph(true));
def('chairPlain', ['chair-no-arms'], chairGlyph(false));
def('stoolHigh', ['stool-bar'], (w, d) => {
  const r = Math.min(w, d) / 2;
  const out: Prim[] = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    out.push(
      L(0, 0, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 1.6),
      C(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.07, 'solid', 0),
    );
  }
  out.push(
    C(0, 0, r * 0.72, 'none', TH),
    C(0, 0, r * 0.55, 'soft'),
    C(0, 0, r * 0.3, 'bg', TH),
    C(0, 0, r * 0.08, 'solid', 0),
  );
  return out;
});
def('stoolLow', ['stool-low'], (w, d) => {
  const r = Math.min(w, d) / 2;
  return [
    C(0, 0, r, 'soft'),
    C(0, 0, r * 0.82, 'bg', TH),
    PL(arc(0, 0, r * 0.5, r * 0.5, 0.3, 2.8, 10), TH),
    C(0, 0, r * 0.12, 'mid', TH),
  ];
});
def('musicStandBasic', ['music-stand'], (w, d) => {
  const out: Prim[] = [
    RC(0, -d * 0.2, w * 0.9, d * 0.5, 'soft', d * 0.04),
    L(-w * 0.45, -d * 0.2, w * 0.45, -d * 0.2, TH),
  ];
  out.push(RC(0, -d * 0.43, w * 0.9, d * 0.06, 'strong', 0, 0), C(0, 0.0, d * 0.05, 'solid', 0));
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3 + 0.0;
    const b = a + Math.PI;
    out.push(L(0, 0, Math.cos(b) * d * 0.46, Math.sin(b) * d * 0.46 + d * 0.0, 1.2));
  }
  return out;
});
def('musicStandLit', ['music-stand-light'], (w, d) => {
  const out: Prim[] = [
    RC(0, -d * 0.2, w * 0.9, d * 0.5, 'soft', d * 0.04),
    L(-w * 0.45, -d * 0.2, w * 0.45, -d * 0.2, TH),
  ];
  out.push(RC(0, -d * 0.43, w * 0.9, d * 0.06, 'strong', 0, 0), C(0, 0, d * 0.05, 'solid', 0));
  // lampada a clip con braccio e cono di luce
  out.push(PL([w * 0.3, -d * 0.43, w * 0.46, -d * 0.1, w * 0.3, d * 0.04], 1.6));
  out.push(
    P([w * 0.3, d * 0.04, w * 0.14, d * 0.2, w * 0.46, d * 0.2], 'mid', true, TH),
    C(w * 0.3, d * 0.04, d * 0.045, 'solid', 0),
  );
  for (let i = 0; i < 3; i++) {
    const b = Math.PI / 2 + (i * Math.PI * 2) / 3;
    out.push(L(0, 0, Math.cos(b) * d * 0.46, Math.sin(b) * d * 0.46, 1.2));
  }
  return out;
});
def('podiumConductor', ['conductor-podium'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    fr(w, d, 'mid'),
    R(-w / 2 + s * 0.04, -d / 2 + s * 0.04, w - s * 0.08, d - s * 0.08, 'soft', 0, TH),
  ];
  // corrimano a U sui tre lati chiusi
  out.push(
    PL(
      [
        -w / 2 + s * 0.08,
        d / 2 - s * 0.3,
        -w / 2 + s * 0.08,
        -d / 2 + s * 0.08,
        w / 2 - s * 0.08,
        -d / 2 + s * 0.08,
        w / 2 - s * 0.08,
        d / 2 - s * 0.3,
      ],
      2.2,
    ),
  );
  out.push(RC(0, -d * 0.18, w * 0.4, d * 0.2, 'bg', 0, TH), L(-w * 0.2, -d * 0.18, w * 0.2, -d * 0.18, TH));
  out.push(
    R(-w * 0.4, d / 2 - s * 0.16, w * 0.8, s * 0.12, 'mid', 0, TH),
    L(-w * 0.4, d / 2 - s * 0.1, w * 0.4, d / 2 - s * 0.1, TH),
  );
  return out;
});
def('tableSmall', ['table-small'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.5)];
  out.push(R(-w * 0.38, -d * 0.38, w * 0.76, d * 0.76, 'bg', s * 0.4, TH), C(0, 0, s * 0.06, 'solid', 0));
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4])
    out.push(C(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, s * 0.04, 'strong', 0));
  return out;
});
def(
  'tableLegged',
  ['table-120', 'table-180'],
  (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      fr(w, d, 'soft', 0.01),
      R(-w / 2 + s * 0.05, -d / 2 + s * 0.05, w - s * 0.1, d - s * 0.1, 'bg', 0, TH),
    ];
    const lg = s * 0.07;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - lg * 1.1), sy * (d / 2 - lg * 1.1), lg, lg, 'strong', 0, TH));
    for (const sx of [-1, 1])
      out.push(
        L(sx * (w / 2 - lg * 1.1), -d / 2 + lg * 1.1, sx * (w / 2 - lg * 1.1), d / 2 - lg * 1.1, TH * 0.8, true),
      );
    return out;
  },
  true,
);
def('sofaThree', ['sofa'], (w, d) => {
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', d * 0.12)];
  out.push(R(-w / 2 + w * 0.02, -d / 2 + d * 0.02, w * 0.96, d * 0.26, 'mid', d * 0.1, TH));
  for (const sx of [-1, 1])
    out.push(R(sx * (w / 2 - w * 0.055) - w * 0.055, -d / 2 + d * 0.24, w * 0.11, d * 0.74, 'mid', d * 0.08, TH));
  const sw0 = w * 0.78;
  for (let i = 0; i < 3; i++)
    out.push(R(-sw0 / 2 + (sw0 * i) / 3 + w * 0.006, -d * 0.18, sw0 / 3 - w * 0.012, d * 0.62, 'bg', d * 0.06, TH));
  return out;
});
def('waterStation', ['water-towels'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.06)];
  const r = Math.min(w * 0.06, d * 0.1);
  for (const x of lin(-w * 0.42, -w * 0.12, 3))
    out.push(C(x, -d * 0.12, r, 'bg', TH), C(x, -d * 0.12, r * 0.45, 'mid', 0));
  for (let i = 0; i < 3; i++)
    out.push(
      R(w * 0.04 + i * w * 0.02, -d * 0.4 + i * d * 0.03, w * 0.34, d * 0.5, i === 2 ? 'bg' : 'mid', d * 0.05, TH),
    );
  out.push(C(-w * 0.28, d * 0.28, r * 1.3, 'mid', TH), C(-w * 0.28, d * 0.28, r * 0.5, 'solid', 0));
  return out;
});
def('setlistSheet', ['setlist'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, TH)];
  const n = 7;
  for (const y of cells(-d * 0.3, d * 0.42, n))
    out.push(L(-w * 0.36, y, w * 0.36 - (y < 0 ? 0 : w * 0.1), y, TH * 0.8));
  out.push(RC(0, -d * 0.42, w * 0.5, d * 0.06, 'strong', 0, 0));
  out.push(P([w / 2, d / 2 - d * 0.2, w / 2, d / 2, w / 2 - w * 0.2, d / 2], 'mid', true, TH));
  out.push(RC(0, -d / 2, w * 0.26, d * 0.1, 'mid', 0, TH * 0.7));
  return out;
});
def('lecternSpeaker', ['lectern'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', 0.02), R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.7, 'bg', 0.01, TH)];
  out.push(L(-w * 0.44, d * 0.16, w * 0.44, d * 0.16, 1.6), R(-w * 0.44, d * 0.24, w * 0.88, d * 0.2, 'mid', 0, TH));
  out.push(
    PL(qbez(w * 0.25, d * 0.2, w * 0.05, -d * 0.05, w * 0.0, d * 0.02, 8), 1.4),
    C(0, d * 0.02, Math.min(w, d) * 0.05, 'solid', 0),
  );
  out.push(C(w * 0.25, d * 0.2, Math.min(w, d) * 0.04, 'strong', 0));
  return out;
});
def('mirrorPanel', ['mirror'], (w, d) => {
  const out: Prim[] = [
    fr(w, d, 'mid', 0, TH),
    R(-w / 2 + d * 0.8, -d / 2 + d * 0.15, w - d * 1.6, d * 0.7, 'bg', 0, TH * 0.6),
  ];
  for (const x of lin(-w * 0.3, w * 0.3, 3)) out.push(L(x - d * 1.2, d * 0.3, x + d * 1.2, -d * 0.3, 0.5));
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - d * 0.4), 0, d * 0.8, d, 'strong', 0, 0));
  return out;
});

// =================================================================== RIGGING
/** americana: corde e diagonali; ruoli: 4 corde (quadra) o 3 (triangolare) */
function trussGlyph(kind: 'sq' | 'tri', joints: boolean): GlyphFn {
  return (w, d) => {
    const horiz = w >= d;
    const len = horiz ? w : d;
    const th = horiz ? d : w;
    const out: Prim[] = [];
    // coordinate (a lungo l'asse, b trasversale) -> x,y
    const pt = (a: number, b: number): [number, number] => (horiz ? [a, b] : [b, a]);
    const box = (a0: number, b0: number, a1: number, b1: number, f: Fill, sw?: number) => {
      const [x0, y0] = pt(a0, b0);
      const [x1, y1] = pt(a1, b1);
      return R(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), f, 0, sw);
    };
    const pl = (list: [number, number][], sw: number) => {
      const flat: number[] = [];
      for (const [a, b] of list) flat.push(...pt(a, b));
      return PL(flat, sw);
    };
    const ln = (a0: number, b0: number, a1: number, b1: number, sw: number) => {
      const [x0, y0] = pt(a0, b0);
      const [x1, y1] = pt(a1, b1);
      return L(x0, y0, x1, y1, sw);
    };
    out.push(box(-len / 2, -th / 2, len, th / 2, 'bg', TH));
    const rail = th * 0.16;
    const nSeg = Math.max(2, Math.round(len / (th * 1.5)));
    const seg = len / nSeg;
    if (kind === 'sq') {
      for (const sb of [-1, 1])
        out.push(
          box(-len / 2, sb * (th / 2 - rail / 2) - rail / 2, len / 2, sb * (th / 2 - rail / 2) + rail / 2, 'mid', TH),
        );
      const z: [number, number][] = [];
      for (let i = 0; i <= nSeg; i++) z.push([-len / 2 + seg * i, i % 2 ? th / 2 - rail : -th / 2 + rail]);
      out.push(pl(z, TH));
      for (let i = 0; i <= nSeg; i++)
        out.push(ln(-len / 2 + seg * i, -th / 2 + rail, -len / 2 + seg * i, th / 2 - rail, TH * 0.7));
      out.push(ln(-len / 2, 0, len / 2, 0, 0)); // asse neutro (senza tratto)
    } else {
      out.push(ln(-len / 2, 0, len / 2, 0, 2.4));
      for (const sb of [-1, 1])
        out.push(ln(-len / 2, sb * (th / 2 - rail * 0.4), len / 2, sb * (th / 2 - rail * 0.4), 1));
      const nT = nSeg * 2;
      const sg = len / nT;
      const z: [number, number][] = [];
      for (let i = 0; i <= nT; i++) z.push([-len / 2 + sg * i, (i % 2 ? 1 : -1) * (th / 2 - rail * 0.4)]);
      out.push(pl(z, TH));
      for (let i = 0; i < nT; i++)
        out.push(
          ln(
            -len / 2 + sg * (i + 0.5),
            0,
            -len / 2 + sg * (i + (i % 2 ? 0 : 1)),
            (i % 2 ? -1 : 1) * (th / 2 - rail * 0.4) * 0,
            0,
          ),
        );
    }
    // piastre di giunzione alle estremità e ai giunti di sezione
    const cap = th * 0.14;
    out.push(
      box(-len / 2, -th / 2, -len / 2 + cap, th / 2, 'strong', 0),
      box(len / 2 - cap, -th / 2, len / 2, th / 2, 'strong', 0),
    );
    if (joints) {
      const m = Math.max(2, Math.round(len / 3));
      for (let i = 1; i < m; i++) {
        const a = -len / 2 + (len * i) / m;
        out.push(box(a - cap * 0.7, -th / 2, a + cap * 0.7, th / 2, 'strong', 0));
        for (const sb of [-1, 1])
          out.push(
            ...[
              C(...pt(a - cap * 1.4, sb * th * 0.28), th * 0.05, 'solid', 0),
              C(...pt(a + cap * 1.4, sb * th * 0.28), th * 0.05, 'solid', 0),
            ],
          );
      }
    }
    return out;
  };
}
def('trussSquare', ['truss-sq-1m', 'truss-sq-2m', 'truss-sq-3m', 'truss-sq-4m'], trussGlyph('sq', false), true);
def('trussTriangular', ['truss-tri-1m', 'truss-tri-2m', 'truss-tri-3m'], trussGlyph('tri', false), true);
def(
  'trussRun',
  ['truss-run-6m', 'truss-run-8m', 'truss-run-10m', 'truss-run-12m', 'truss-run-14m'],
  trussGlyph('sq', true),
  true,
);
def('trussCorner', ['truss-corner'], (w, d) => {
  const t = Math.min(w, d) * 0.46;
  const out: Prim[] = [
    P(
      [-w / 2, -d / 2, w / 2, -d / 2, w / 2, -d / 2 + t, -w / 2 + t, -d / 2 + t, -w / 2 + t, d / 2, -w / 2, d / 2],
      'bg',
      true,
      TH,
    ),
  ];
  // diagonali a zig-zag lungo i due bracci e raccordo a 45 gradi
  const nA = 3;
  const za: number[] = [];
  for (let i = 0; i <= nA * 2; i++)
    za.push(-w / 2 + t + ((w - t) * i) / (nA * 2), i % 2 ? -d / 2 + t * 0.85 : -d / 2 + t * 0.15);
  out.push(PL(za, TH));
  const zb: number[] = [];
  for (let i = 0; i <= nA * 2; i++)
    zb.push(i % 2 ? -w / 2 + t * 0.85 : -w / 2 + t * 0.15, -d / 2 + t + ((d - t) * i) / (nA * 2));
  out.push(PL(zb, TH));
  out.push(L(-w / 2, -d / 2, -w / 2 + t, -d / 2 + t, 1.2), L(-w / 2 + t, -d / 2, -w / 2, -d / 2 + t, 1.2));
  out.push(
    R(w / 2 - t * 0.14, -d / 2, t * 0.14, t, 'strong', 0, 0),
    R(-w / 2, d / 2 - t * 0.14, t, t * 0.14, 'strong', 0, 0),
  );
  out.push(R(-w / 2, -d / 2, t, t, 'mid', 0, TH));
  return out;
});
def('groundTower', ['truss-tower'], (w, d) => {
  const s = Math.min(w, d);
  const o = s * 0.1;
  const out: Prim[] = [fr(w, d, 'bg', 0, TH), R(-w / 2 + o, -d / 2 + o, w - o * 2, d - o * 2, 'soft', 0, TH)];
  out.push(L(-w / 2 + o, -d / 2 + o, w / 2 - o, d / 2 - o, TH), L(w / 2 - o, -d / 2 + o, -w / 2 + o, d / 2 - o, TH));
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - o), sy * (d / 2 - o), o * 1.6, o * 1.6, 'strong', 0, TH));
  out.push(C(0, 0, s * 0.1, 'mid', TH), C(0, 0, s * 0.04, 'solid', 0));
  return out;
});
def('trussBase', ['truss-base'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', 0, TH)];
  out.push(L(-w / 2, -d / 2, w / 2, d / 2, TH), L(w / 2, -d / 2, -w / 2, d / 2, TH));
  out.push(R(-w * 0.2, -d * 0.2, w * 0.4, d * 0.4, 'bg', 0, 1), R(-w * 0.2, -d * 0.2, w * 0.4, d * 0.4, 'none', 0, 1));
  out.push(L(-w * 0.2, -d * 0.2, w * 0.2, d * 0.2, TH), L(w * 0.2, -d * 0.2, -w * 0.2, d * 0.2, TH));
  out.push(RC(0, 0, w * 0.1, d * 0.1, 'strong', 0, 0));
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      out.push(
        C(sx * (w / 2 - s * 0.11), sy * (d / 2 - s * 0.11), s * 0.09, 'mid', TH),
        C(sx * (w / 2 - s * 0.11), sy * (d / 2 - s * 0.11), s * 0.035, 'solid', 0),
      );
  return out;
});
def('goalPost', ['goalpost'], (w, d) => {
  const out: Prim[] = [];
  const t = d;
  const span = w - t * 2;
  out.push(R(-span / 2, -d / 2, span, d, 'bg', 0, TH));
  const n = Math.max(6, Math.round(span / (d * 1.4)) * 2);
  const z: number[] = [];
  for (let i = 0; i <= n; i++) z.push(-span / 2 + (span * i) / n, i % 2 ? d * 0.34 : -d * 0.34);
  out.push(
    PL(z, TH),
    L(-span / 2, -d * 0.34, span / 2, -d * 0.34, 1.2),
    L(-span / 2, d * 0.34, span / 2, d * 0.34, 1.2),
  );
  for (const sx of [-1, 1]) {
    const cx = sx * (w / 2 - t / 2);
    out.push(
      RC(cx, 0, t, t, 'soft', 0, 1),
      L(cx - t / 2, -t / 2, cx + t / 2, t / 2, TH),
      L(cx + t / 2, -t / 2, cx - t / 2, t / 2, TH),
      RC(cx, 0, t * 0.4, t * 0.4, 'strong', 0, 0),
    );
  }
  return out;
});
def(
  'chainHoist',
  ['motor-05t', 'motor-1t', 'motor-2t'],
  (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w * 0.38, -d / 2, w * 0.76, d * 0.62, 'soft', s * 0.08)];
    out.push(
      R(-w * 0.28, -d * 0.4, w * 0.56, d * 0.2, 'mid', s * 0.03, TH),
      C(-w * 0.12, -d * 0.1, s * 0.09, 'bg', TH),
      C(w * 0.12, -d * 0.1, s * 0.09, 'bg', TH),
    );
    out.push(C(0, -d * 0.1, s * 0.05, 'strong', 0));
    out.push(R(-w * 0.28, d * 0.15, w * 0.56, d * 0.3, 'mid', s * 0.04, TH));
    for (const x of cells(-w * 0.24, w * 0.24, 4)) out.push(L(x, d * 0.18, x, d * 0.42, TH * 0.8));
    out.push(PL(arc(0, d * 0.4, s * 0.1, s * 0.1, 0, Math.PI * 1.9, 12), 1.5), C(0, d * 0.42, s * 0.03, 'solid', 0));
    return out;
  },
  true,
);
def('riggingPoint', ['rigging-point'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(0, 0, s * 0.48, 'bg', TH), C(0, 0, s * 0.3, 'mid', TH), C(0, 0, s * 0.14, 'bg', 1.6)];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    out.push(
      L(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48, 1.2),
      C(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.04, 'solid', 0),
    );
  }
  out.push(L(-s * 0.2, 0, s * 0.2, 0, TH), L(0, -s * 0.2, 0, s * 0.2, TH));
  return out;
});
def('spansetLoops', ['spansets'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', d * 0.05, TH)];
  const rx = w * 0.19;
  out.push(E(-w * 0.26, -d * 0.1, rx, d * 0.3, 'none', 2.4), E(-w * 0.26, -d * 0.1, rx * 0.66, d * 0.2, 'none', TH));
  out.push(E(w * 0.04, -d * 0.1, rx, d * 0.3, 'none', 2.4), E(w * 0.04, -d * 0.1, rx * 0.66, d * 0.2, 'none', TH));
  out.push(PL(arc(0, d * 0.28, w * 0.34, d * 0.1, 0, Math.PI * 2, 18), 2));
  const sh = w * 0.065;
  out.push(
    C(w * 0.34, -d * 0.18, sh, 'mid', TH),
    C(w * 0.34, -d * 0.18, sh * 0.4, 'solid', 0),
    C(w * 0.34, d * 0.1, sh, 'mid', TH),
    C(w * 0.34, d * 0.1, sh * 0.4, 'solid', 0),
  );
  out.push(R(-w * 0.1, d * 0.38, w * 0.2, d * 0.06, 'strong', 0, 0));
  return out;
});
def('motorController', ['motor-controller'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', Math.min(w, d) * 0.05)];
  const rows = 2;
  const cols = 4;
  const ys = cells(-d * 0.38, d * 0.04, rows);
  const xs = cells(-w * 0.44, w * 0.44, cols);
  for (const y of ys)
    for (const x of xs)
      out.push(
        RC(x, y, w * 0.16, d * 0.12, 'bg', 0.01, TH),
        C(x, y - d * 0.015, d * 0.025, 'strong', 0),
        L(x - w * 0.05, y + d * 0.04, x + w * 0.05, y + d * 0.04, 1.2),
      );
  out.push(
    R(-w * 0.44, d * 0.1, w * 0.88, d * 0.1, 'mid', 0, TH),
    ...xs.map((x) => C(x, d * 0.15, d * 0.025, 'solid', 0)),
  );
  out.push(
    C(-w * 0.28, d * 0.34, d * 0.07, 'strong', TH),
    C(w * 0.28, d * 0.34, d * 0.07, 'strong', TH),
    RC(0, d * 0.34, w * 0.3, d * 0.08, 'bg', 0, TH),
  );
  out.push(
    RC(-w * 0.28, -d / 2, w * 0.14, d * 0.03, 'mid', 0, 0),
    RC(w * 0.28, -d / 2, w * 0.14, d * 0.03, 'mid', 0, 0),
  );
  return out;
});
def('tBarStand', ['tbar'], (w, d) => {
  const out: Prim[] = [];
  const bar = d * 0.1;
  out.push(RC(0, -d / 2 + bar / 2, w, bar, 'soft', 0, TH));
  for (const x of lin(-w * 0.44, w * 0.44, 4)) out.push(C(x, -d / 2 + bar / 2, bar * 0.28, 'solid', 0));
  out.push(RC(0, -d * 0.1, w * 0.05, d * 0.8 - bar, 'mid', 0, TH));
  out.push(
    RC(0, d * 0.25, w * 0.5, bar * 0.9, 'strong', 0, 0),
    L(-w * 0.25, d * 0.25, -w * 0.4, d / 2 - bar * 0.4, 1.4),
    L(w * 0.25, d * 0.25, w * 0.4, d / 2 - bar * 0.4, 1.4),
    L(0, d * 0.25, 0, d / 2 - bar * 0.4, 1.4),
  );
  for (const x of [-0.4, 0, 0.4]) out.push(C(x * w, d / 2 - bar * 0.4, bar * 0.5, 'solid', 0));
  return out;
});
def('lightStandTripod', ['light-stand'], (w, d) => {
  const r = Math.min(w, d) / 2;
  const out: Prim[] = [];
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * r * 0.9;
    const y = Math.sin(a) * r * 0.9;
    out.push(L(0, 0, x, y, 1.8), C(x, y, r * 0.07, 'solid', 0), L(0, 0, x * 0.5, y * 0.5, 0));
  }
  out.push(C(0, 0, r * 0.2, 'soft'), C(0, 0, r * 0.11, 'bg', TH));
  out.push(
    RC(0, -r * 0.18, r * 0.8, r * 0.08, 'strong', 0, 0),
    L(-r * 0.4, -r * 0.18, -r * 0.4, -r * 0.4, TH),
    L(r * 0.4, -r * 0.18, r * 0.4, -r * 0.4, TH),
  );
  return out;
});
def('boomLight', ['boom-light'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  out.push(
    RC(-w * 0.22, d * 0.36, w * 0.5, d * 0.2, 'strong', 0, TH),
    RC(-w * 0.22, d * 0.36, w * 0.14, d * 0.2, 'mid', 0, TH),
  );
  for (const sx of [-1, 1]) out.push(C(-w * 0.22 + sx * w * 0.2, d * 0.36, s * 0.05, 'solid', 0));
  out.push(C(-w * 0.22, d * 0.36, s * 0.1, 'mid', TH), L(-w * 0.22, d * 0.36, -w * 0.22, -d * 0.4, 2.4));
  out.push(L(-w * 0.22, -d * 0.4, w * 0.4, -d * 0.4, 2.4));
  for (const x of lin(w * 0.0, w * 0.4, 3))
    out.push(
      C(x, -d * 0.4, s * 0.12, 'mid', TH),
      C(x, -d * 0.4, s * 0.07, 'bg', 0),
      L(x - s * 0.1, -d * 0.22, x + s * 0.1, -d * 0.22, 0),
    );
  out.push(C(-w * 0.22, -d * 0.4, s * 0.05, 'solid', 0));
  return out;
});

// =================================================================== LUCI
def('par64Can', ['light-par64'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  out.push(PL([-s * 0.46, -s * 0.05, -s * 0.46, s * 0.3, s * 0.46, s * 0.3, s * 0.46, -s * 0.05], 2));
  out.push(C(0, 0, s * 0.38, 'mid'), C(0, 0, s * 0.3, 'bg', TH));
  for (const y of lin(-s * 0.2, s * 0.2, 5))
    out.push(
      L(
        -Math.sqrt(Math.max(0, 0.3 * 0.3 - (y / s) * (y / s))) * s,
        y,
        Math.sqrt(Math.max(0, 0.3 * 0.3 - (y / s) * (y / s))) * s,
        y,
        TH * 0.8,
      ),
    );
  out.push(C(0, 0, s * 0.07, 'strong', 0), RC(0, -s * 0.46, s * 0.2, s * 0.08, 'strong', 0, 0));
  return out;
});
def('parLedArray', ['light-par-led'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(0, 0, s * 0.48, 'soft'), C(0, 0, s * 0.4, 'bg', TH)];
  const r = s * 0.075;
  out.push(C(0, 0, r, 'mid', TH));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    out.push(C(Math.cos(a) * s * 0.17, Math.sin(a) * s * 0.17, r, 'mid', TH));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + Math.PI / 12;
    out.push(C(Math.cos(a) * s * 0.31, Math.sin(a) * s * 0.31, r * 0.8, 'mid', TH));
  }
  out.push(RC(0, -s * 0.5, s * 0.3, s * 0.05, 'strong', 0, 0));
  return out;
});
def('parLedOutdoor', ['light-par-led-outdoor'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.88, 'soft', s * 0.14),
    R(-w * 0.36, -d * 0.36, w * 0.72, d * 0.72, 'bg', s * 0.1, TH),
  ];
  for (const x of cells(-w * 0.3, w * 0.3, 3))
    for (const y of cells(-d * 0.3, d * 0.3, 3)) out.push(C(x, y, s * 0.065, 'mid', TH));
  out.push(P([-w * 0.44, -d * 0.44, w * 0.44, -d * 0.44, w * 0.36, -d * 0.3, -w * 0.36, -d * 0.3], 'strong', true, 0));
  out.push(RC(0, d * 0.47, s * 0.12, s * 0.08, 'solid', 0, 0), L(0, d * 0.44, 0, d * 0.5, 1.4));
  for (const sx of [-1, 1]) out.push(C(sx * w * 0.4, d * 0.4, s * 0.03, 'solid', 0));
  return out;
});
def('floorCanLight', ['light-floor-can'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  out.push(
    P([-s * 0.46, s * 0.46, 0, s * 0.1, s * 0.46, s * 0.46], 'strong', true, TH),
    L(-s * 0.46, s * 0.46, s * 0.46, s * 0.46, 1.6),
  );
  out.push(
    R(-s * 0.4, -s * 0.46, s * 0.8, s * 0.7, 'mid', s * 0.2),
    C(0, -s * 0.1, s * 0.26, 'soft'),
    C(0, -s * 0.1, s * 0.18, 'bg', TH),
  );
  out.push(
    PL(arc(0, -s * 0.1, s * 0.32, s * 0.32, Math.PI * 0.9, Math.PI * 2.1, 10), 1.6),
    C(0, -s * 0.1, s * 0.05, 'strong', 0),
  );
  return out;
});
function fresnelGlyph(rings: number, led: boolean, pc = false): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [R(-w / 2, -d / 2, w, d * 0.64, 'soft', s * 0.08)];
    out.push(R(-w * 0.3, -d / 2 - 0, w * 0.6, d * 0.12, 'mid', 0, TH));
    for (const sx of [-1, 1]) out.push(L(sx * w * 0.52, -d * 0.05, sx * w * 0.52, d * 0.3, 0));
    // lente
    out.push(R(-w * 0.46, d * 0.1, w * 0.92, d * 0.4, 'mid', s * 0.06, TH));
    const cx = 0;
    const cy = d * 0.3;
    const rr = Math.min(w * 0.42, d * 0.2) * 1.0;
    if (pc) out.push(E(cx, cy, w * 0.4, d * 0.17, 'bg', 1.4), E(cx, cy, w * 0.26, d * 0.1, 'none', TH));
    else
      for (let i = 0; i < rings; i++)
        out.push(E(cx, cy, w * 0.42 * (1 - i / rings), d * 0.18 * (1 - i / rings), i % 2 ? 'bg' : 'soft', TH * 0.7));
    void rr;
    // portello / bandiere
    out.push(PL([-w / 2, d * 0.5, -w * 0.62, d * 0.5], 0));
    if (led)
      out.push(
        ...[-1, 1].map((sx) => R(sx * w * 0.3 - w * 0.06, -d * 0.42, w * 0.12, d * 0.3, 'bg', 0, TH)),
        L(-w * 0.2, -d * 0.12, w * 0.2, -d * 0.12, TH),
      );
    else out.push(C(0, -d * 0.2, s * 0.09, 'strong', 0), L(-w * 0.1, -d * 0.2, w * 0.1, -d * 0.2, TH));
    out.push(PL([-w / 2, d * 0.64, -w * 0.5, d / 2, -w * 0.5, d * 0.4], 0));
    out.push(L(-w / 2, d * 0.62, -w / 2 - 0, d * 0.62, 0));
    out.push(R(-w * 0.5, d * 0.5, w * 0.12, d * 0.0001, 'none', 0, 0));
    return out;
  };
}
def('fresnelLamp', ['light-fresnel-1k', 'light-fresnel-2k'], fresnelGlyph(4, false), true);
def('fresnelLedLamp', ['light-fresnel-led'], fresnelGlyph(3, true));
def('pcLamp', ['light-pc-1k'], fresnelGlyph(0, false, true));
function profileGlyph(led: boolean, long: boolean): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [];
    const bw = w * 0.84;
    out.push(R(-bw / 2, -d / 2, bw, d * 0.5, 'soft', s * 0.08));
    if (led) {
      for (const x of cells(-bw * 0.4, bw * 0.4, 6)) out.push(L(x, -d * 0.48, x, -d * 0.1, TH));
    } else {
      out.push(RC(0, -d * 0.4, bw * 0.4, d * 0.12, 'bg', 0, TH), C(0, -d * 0.18, s * 0.08, 'strong', 0));
    }
    out.push(R(-bw * 0.42, -d * 0.0, bw * 0.84, d * 0.18, 'mid', s * 0.04, TH));
    // coltelli (shutter) laterali
    for (const sx of [-1, 1]) out.push(RC(sx * (bw / 2 + w * 0.04), d * 0.08, w * 0.06, d * 0.04, 'strong', 0, 0));
    for (const y of [0.04, 0.12]) out.push(L(-bw * 0.5, y * d, bw * 0.5, y * d, TH));
    // barilotto con lenti
    out.push(R(-bw * 0.3, d * 0.18, bw * 0.6, d * 0.32, 'mid', s * 0.06, TH));
    out.push(
      C(0, d * 0.34, Math.min(bw * 0.26, d * 0.15), 'bg', 1),
      C(0, d * 0.34, Math.min(bw * 0.15, d * 0.09), 'none', TH),
    );
    void long;
    return out;
  };
}
def('profileSpot', ['light-profile-750'], profileGlyph(false, true));
def('profileLed', ['light-profile-led'], profileGlyph(true, true));
def('followSpotLong', ['light-followspot'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  // treppiede dietro, corpo lungo avanti
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3 - (Math.PI / 3) * 0;
    const x = Math.cos(a + (Math.PI / 6) * 0) * w * 0.48;
    out.push(L(0, -d * 0.12, x * (i === 0 ? 0 : 1), -d * 0.12 + (i === 0 ? d * 0.34 : -d * 0.34 * 0.0), 1.6));
  }
  out.push(
    L(0, -d * 0.12, -w * 0.46, d * 0.4, 1.6),
    L(0, -d * 0.12, w * 0.46, d * 0.4, 1.6),
    L(0, -d * 0.12, 0, -d * 0.46, 1.6),
  );
  for (const [x, y] of [
    [-0.46, 0.4],
    [0.46, 0.4],
    [0, -0.46],
  ])
    out.push(C(x * w, y * d, s * 0.05, 'solid', 0));
  out.push(R(-w * 0.2, -d * 0.4, w * 0.4, d * 0.78, 'soft', w * 0.1));
  out.push(R(-w * 0.14, -d * 0.4, w * 0.28, d * 0.12, 'mid', 0, TH));
  out.push(
    C(0, d * 0.28, w * 0.15, 'bg', 1.2),
    C(0, d * 0.28, w * 0.08, 'mid', TH),
    RC(0, d * 0.04, w * 0.4, d * 0.04, 'strong', 0, 0),
  );
  out.push(L(w * 0.2, d * 0.04, w * 0.4, d * 0.18, 2));
  out.push(C(w * 0.4, d * 0.18, s * 0.05, 'strong', 0));
  return out;
});
def('laserHead', ['light-laser'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [R(-w / 2, -d / 2, w, d * 0.62, 'soft', s * 0.08)];
  out.push(R(-w * 0.35, d * 0.12, w * 0.7, d * 0.2, 'strong', 0, TH));
  out.push(RC(0, d * 0.22, w * 0.36, d * 0.07, 'bg', 0, 0));
  for (const a of [-0.55, -0.27, 0, 0.27, 0.55])
    out.push(L(0, d * 0.22, Math.sin(a) * d * 0.7, d * 0.22 + Math.cos(a) * d * 0.26, TH));
  out.push(
    C(-w * 0.25, -d * 0.25, s * 0.05, 'strong', 0),
    C(w * 0.2, -d * 0.25, s * 0.1, 'bg', TH),
    C(w * 0.2, -d * 0.25, s * 0.04, 'strong', 0),
  );
  return out;
});
/** testa mobile: lira a U con braccia, testa con lente diversa per tipo */
function mhGlyph(kind: 'spot' | 'wash' | 'beam' | 'hybrid' | 'profile' | 'small'): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [
      R(-w / 2, d * 0.2, w, d * 0.3, 'soft', s * 0.1),
      R(-w * 0.28, d * 0.28, w * 0.56, d * 0.12, 'mid', 0, TH),
    ];
    out.push(C(-w * 0.3, d * 0.36, s * 0.04, 'solid', 0), C(w * 0.3, d * 0.36, s * 0.04, 'solid', 0));
    // lira
    out.push(PL([-w * 0.44, d * 0.2, -w * 0.44, -d * 0.4, w * 0.44, -d * 0.4, w * 0.44, d * 0.2], 0));
    for (const sx of [-1, 1]) out.push(R(sx * w * 0.44 - w * 0.06, -d * 0.4, w * 0.12, d * 0.6, 'mid', w * 0.04, TH));
    // testa
    const hr = kind === 'small' ? 0.28 : kind === 'beam' ? 0.25 : 0.32;
    const hx = w * (kind === 'beam' ? 0.3 : 0.34);
    const hy = d * (kind === 'profile' || kind === 'spot' ? 0.34 : 0.3);
    out.push(RC(0, -d * 0.1, hx * 1.9, hy * 1.6, 'soft', s * 0.12));
    out.push(L(-hx * 0.9, -d * 0.1, hx * 0.9, -d * 0.1, 0));
    const r = Math.min(hx, hy) * 0.95 * (hr / 0.3);
    if (kind === 'wash') {
      out.push(C(0, -d * 0.1, r, 'bg', 1));
      for (let i = 0; i < 6; i++)
        out.push(
          C(
            Math.cos((i * Math.PI) / 3) * r * 0.55,
            -d * 0.1 + Math.sin((i * Math.PI) / 3) * r * 0.55,
            r * 0.26,
            'mid',
            TH,
          ),
        );
      out.push(C(0, -d * 0.1, r * 0.24, 'mid', TH));
    } else if (kind === 'beam') {
      out.push(
        C(0, -d * 0.1, r * 0.75, 'mid', 1),
        C(0, -d * 0.1, r * 0.4, 'bg', TH),
        C(0, -d * 0.1, r * 0.14, 'solid', 0),
      );
    } else if (kind === 'spot') {
      out.push(C(0, -d * 0.1, r, 'bg', 1), C(0, -d * 0.1, r * 0.62, 'mid', TH), C(0, -d * 0.1, r * 0.25, 'solid', 0));
      out.push(PL(arc(0, -d * 0.1, r * 0.8, r * 0.8, 0.2, 2.9, 8), TH));
    } else if (kind === 'hybrid') {
      out.push(
        C(0, -d * 0.1, r, 'bg', 1),
        C(0, -d * 0.1, r * 0.66, 'none', TH),
        C(0, -d * 0.1, r * 0.34, 'mid', TH),
        L(-r, -d * 0.1, r, -d * 0.1, TH),
        L(0, -d * 0.1 - r, 0, -d * 0.1 + r, TH),
      );
    } else if (kind === 'profile') {
      out.push(C(0, -d * 0.1, r, 'bg', 1), C(0, -d * 0.1, r * 0.6, 'mid', TH));
      for (const sx of [-1, 1]) out.push(RC(sx * (hx * 1.0), -d * 0.1, w * 0.06, d * 0.05, 'strong', 0, 0));
      out.push(RC(0, -d * 0.1 - r * 1.15, r, d * 0.04, 'strong', 0, 0));
    } else {
      out.push(C(0, -d * 0.1, r * 0.9, 'bg', 1), C(0, -d * 0.1, r * 0.5, 'mid', TH));
      for (let i = 0; i < 3; i++)
        out.push(
          C(
            Math.cos((i * Math.PI * 2) / 3) * r * 0.62,
            -d * 0.1 + Math.sin((i * Math.PI * 2) / 3) * r * 0.62,
            r * 0.12,
            'solid',
            0,
          ),
        );
    }
    return out;
  };
}
def('mhSpot', ['light-mh-spot'], mhGlyph('spot'));
def('mhWash', ['light-mh-wash'], mhGlyph('wash'));
def('mhBeam', ['light-mh-beam'], mhGlyph('beam'));
def('mhHybrid', ['light-mh-hybrid'], mhGlyph('hybrid'));
def('mhProfile', ['light-mh-profile'], mhGlyph('profile'));
def('mhSmall', ['light-mh-led-small'], mhGlyph('small'));
def('cycLight', ['light-cyc-led'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1)];
  out.push(P([-w * 0.46, -d * 0.1, w * 0.46, -d * 0.1, w * 0.4, d * 0.46, -w * 0.4, d * 0.46], 'bg', true, TH));
  out.push(R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.26, 'strong', 0, 0));
  for (const x of lin(-w * 0.34, w * 0.34, 4)) out.push(L(x, -d * 0.1, x * 0.88, d * 0.46, TH * 0.8));
  out.push(L(-w * 0.4, d * 0.2, w * 0.4, d * 0.2, TH));
  return out;
});
function blinderGlyph(n: number): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [fr(w, d, 'soft', s * 0.12)];
    const xs = cells(-w / 2, w / 2, n);
    const r = Math.min((w / n) * 0.4, d * 0.4);
    for (const x of xs)
      out.push(
        C(x, 0, r, 'mid', TH),
        C(x, 0, r * 0.72, 'bg', TH),
        C(x, 0, r * 0.4, 'soft', TH),
        C(x, 0, r * 0.12, 'solid', 0),
      );
    return out;
  };
}
def('blinder2', ['light-blinder-2'], blinderGlyph(2));
def('blinder4', ['light-blinder-4'], blinderGlyph(4));
def('blinder8', ['light-blinder-8'], blinderGlyph(8));
def('strobeXenon', ['light-strobe'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1), R(-w * 0.44, -d * 0.36, w * 0.88, d * 0.72, 'bg', d * 0.08, TH)];
  out.push(RC(0, 0, w * 0.74, d * 0.14, 'strong', d * 0.07, 0), RC(0, 0, w * 0.74, d * 0.05, 'bg', d * 0.02, 0));
  for (const x of lin(-w * 0.4, w * 0.4, 11)) out.push(L(x, -d * 0.34, x, d * 0.34, TH * 0.7));
  return out;
});
def('strobeLedCells', ['light-strobe-led'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1)];
  const n = 10;
  for (const x of cells(-w * 0.46, w * 0.46, n))
    for (const y of [-d * 0.2, d * 0.2]) out.push(RC(x, y, ((w * 0.92) / n) * 0.78, d * 0.3, 'bg', 0.004, TH));
  return out;
});
function barGlyph(kind: 'led' | 'pixel' | 'uv'): GlyphFn {
  return (w, d) => {
    const out: Prim[] = [fr(w, d, kind === 'uv' ? 'strong' : 'soft', d * 0.2)];
    const ends = d * 1.3;
    out.push(
      R(-w / 2, -d / 2, ends * 0.5, d, 'mid', 0, TH),
      R(w / 2 - ends * 0.5, -d / 2, ends * 0.5, d, 'mid', 0, TH),
    );
    const x0 = -w / 2 + ends * 0.5;
    const x1 = w / 2 - ends * 0.5;
    const iw = x1 - x0;
    if (kind === 'led') {
      const n = Math.max(3, Math.round(iw / (d * 1.9)));
      for (const x of cells(x0, x1, n))
        out.push(
          C(x, 0, Math.min((iw / n) * 0.36, d * 0.34), 'bg', TH),
          C(x, 0, Math.min((iw / n) * 0.16, d * 0.15), 'solid', 0),
        );
    } else if (kind === 'pixel') {
      out.push(RC((x0 + x1) / 2, 0, iw, d * 0.5, 'bg', d * 0.25, TH));
      const n = Math.max(8, Math.round(iw / (d * 0.7)));
      for (const x of cells(x0, x1, n)) out.push(C(x, 0, d * 0.1, 'solid', 0));
    } else {
      for (const y of [-d * 0.17, d * 0.17]) out.push(RC((x0 + x1) / 2, y, iw, d * 0.2, 'bg', d * 0.1, TH));
      out.push(L(x0, 0, x1, 0, 0));
    }
    return out;
  };
}
def('ledBarLong', ['light-ledbar-1m', 'light-ledbar-05'], barGlyph('led'), true);
def('pixelBar', ['light-pixelbar'], barGlyph('pixel'));
def('uvBar', ['light-uv-bar'], barGlyph('uv'));
def('mirrorBall', ['light-mirrorball'], (w, d) => {
  const s = Math.min(w, d);
  const r = s / 2;
  const out: Prim[] = [C(0, 0, r, 'soft'), C(0, 0, r * 0.4, 'none', TH * 0.8)];
  for (const f of [0.34, 0.68]) out.push(PL(arc(0, 0, r * f, r * f, 0, Math.PI * 2, 18), TH * 0.7));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    out.push(L(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, Math.cos(a) * r, Math.sin(a) * r, TH * 0.6));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    out.push(
      C(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.04, 'bg', 0),
      C(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.04, 'bg', 0),
    );
  }
  out.push(C(0, 0, r * 0.1, 'solid', 0));
  return out;
});
def('workLight', ['light-worklight'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d * 0.66, 'soft', s * 0.08),
    R(-w * 0.42, -d * 0.4, w * 0.84, d * 0.5, 'bg', s * 0.05, TH),
  ];
  for (const x of lin(-w * 0.34, w * 0.34, 5)) out.push(L(x, -d * 0.4, x, d * 0.1, 0.9));
  out.push(L(-w * 0.42, -d * 0.15, w * 0.42, -d * 0.15, 0.9), RC(0, -d * 0.15, w * 0.22, d * 0.1, 'solid', 0, 0));
  out.push(
    PL([-w * 0.3, d * 0.16, -w * 0.3, d * 0.4, w * 0.3, d * 0.4, w * 0.3, d * 0.16], 1.6),
    C(0, d * 0.4, s * 0.06, 'strong', 0),
  );
  return out;
});
def('houseLight', ['light-houselight'], (w, d) => {
  const r = Math.min(w, d) / 2;
  const out: Prim[] = [
    C(0, 0, r, 'soft'),
    C(0, 0, r * 0.86, 'none', TH),
    C(0, 0, r * 0.62, 'bg', TH),
    C(0, 0, r * 0.22, 'mid', TH),
    C(0, 0, r * 0.08, 'solid', 0),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    out.push(C(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, r * 0.045, 'strong', 0));
  }
  return out;
});
def('courtesyLight', ['light-courtesy'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.3), R(-w * 0.34, -d * 0.3, w * 0.68, d * 0.6, 'bg', d * 0.2, TH)];
  out.push(P([-w * 0.14, d * 0.18, w * 0.14, d * 0.18, 0, -d * 0.18], 'mid', true, TH * 0.8));
  out.push(C(-w * 0.43, 0, d * 0.07, 'solid', 0), C(w * 0.43, 0, d * 0.07, 'solid', 0));
  return out;
});
def('blueLight', ['light-bluelight'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    fr(w, d, 'strong', s * 0.3),
    E(-w * 0.12, 0, w * 0.26, d * 0.34, 'bg', TH),
    E(-w * 0.12, 0, w * 0.14, d * 0.2, 'mid', TH),
  ];
  out.push(
    PL([w * 0.18, -d * 0.28, w * 0.42, -d * 0.1], 1.2),
    PL([w * 0.18, 0, w * 0.44, 0], 1.2),
    PL([w * 0.18, d * 0.28, w * 0.42, d * 0.1], 1.2),
  );
  return out;
});
def('hazeMachine', ['hazer'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.1)];
  out.push(
    R(-w * 0.44, -d * 0.4, w * 0.5, d * 0.8, 'bg', s * 0.06, TH),
    C(-w * 0.19, 0, s * 0.18, 'mid', TH),
    C(-w * 0.19, 0, s * 0.07, 'solid', 0),
  );
  out.push(R(w * 0.1, -d * 0.34, w * 0.18, d * 0.68, 'mid', 0, TH));
  for (const y of cells(-d * 0.3, d * 0.3, 5)) out.push(L(w * 0.12, y, w * 0.26, y, TH * 0.8));
  out.push(RC(w / 2, 0, w * 0.06, d * 0.3, 'strong', 0, 0));
  return out;
});
def('fogMachine', ['fog'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.1)];
  out.push(
    R(-w * 0.46, -d * 0.4, w * 0.42, d * 0.8, 'mid', s * 0.08, TH),
    C(-w * 0.25, 0, s * 0.2, 'bg', TH),
    C(-w * 0.25, 0, s * 0.1, 'strong', 0),
  );
  out.push(R(w * 0.02, -d * 0.3, w * 0.28, d * 0.6, 'bg', 0, TH));
  for (const x of cells(w * 0.04, w * 0.28, 4)) out.push(L(x, -d * 0.28, x, d * 0.28, TH * 0.8));
  out.push(
    P([w * 0.3, -d * 0.12, w / 2, -d * 0.24, w / 2, d * 0.24, w * 0.3, d * 0.12], 'strong', true, TH),
    C(w * 0.18, d * 0.4, s * 0.04, 'solid', 0),
  );
  return out;
});
def('lowFogChiller', ['low-fog'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.06)];
  out.push(R(-w * 0.46, -d * 0.44, w * 0.52, d * 0.88, 'mid', s * 0.04, TH));
  for (const y of cells(-d * 0.4, d * 0.4, 6)) out.push(L(-w * 0.42, y, w * 0.02, y, TH));
  out.push(
    C(w * 0.2, 0, s * 0.27, 'bg', TH),
    PL(arc(w * 0.2, 0, s * 0.18, s * 0.18, 0, Math.PI * 2, 14), TH),
    C(w * 0.2, 0, s * 0.06, 'strong', 0),
  );
  out.push(R(w * 0.42, -d * 0.3, w * 0.08, d * 0.6, 'strong', 0, 0), L(w * 0.46, -d * 0.1, w * 0.36, -d * 0.1, 0));
  for (let i = 0; i < 4; i++) out.push(L(w * 0.46, -d * 0.3 + i * d * 0.2, w * 0.5, -d * 0.34 + i * d * 0.22, TH));
  return out;
});
def('effectFan', ['fan'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    RC(0, d * 0.34, w * 0.5, d * 0.24, 'strong', s * 0.1),
    RC(0, d * 0.1, w * 0.1, d * 0.3, 'mid', 0, TH),
  ];
  out.push(E(0, -d * 0.1, w * 0.46, d * 0.36, 'bg', 1.2));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4;
    out.push(
      P(
        [
          0,
          -d * 0.1,
          Math.cos(a - 0.5) * w * 0.36,
          -d * 0.1 + Math.sin(a - 0.5) * d * 0.28,
          Math.cos(a + 0.2) * w * 0.4,
          -d * 0.1 + Math.sin(a + 0.2) * d * 0.32,
        ],
        'mid',
        true,
        TH,
      ),
    );
  }
  out.push(C(0, -d * 0.1, s * 0.07, 'solid', 0), E(0, -d * 0.1, w * 0.46, d * 0.36, 'none', 1.2));
  return out;
});
function lightConsole(big: boolean): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [fr(w, d, 'soft', s * 0.05)];
    const nf = big ? 10 : 6;
    out.push(
      R(-w * 0.48, -d * 0.46, w * 0.96, d * 0.22, 'strong', s * 0.03, TH),
      ...(big
        ? [
            R(-w * 0.45, -d * 0.44, w * 0.2, d * 0.18, 'bg', 0, TH),
            R(-w * 0.2, -d * 0.44, w * 0.2, d * 0.18, 'bg', 0, TH),
          ]
        : [R(-w * 0.44, -d * 0.44, w * 0.5, d * 0.18, 'bg', 0, TH)]),
    );
    for (const x of cells(-w * 0.44, w * 0.2, nf)) {
      out.push(
        RC(x, d * 0.1, w * 0.012, d * 0.34, 'strong', 0, 0),
        RC(x, d * 0.02 + ((x * 7) % 0.1) * 0, w * 0.035, d * 0.07, 'mid', 0, TH),
      );
    }
    if (big) for (const y of cells(-d * 0.2, d * 0.4, 4)) out.push(C(w * 0.34, y, s * 0.04, 'bg', TH));
    out.push(
      C(w * 0.38, -d * 0.05 + (big ? d * 0.1 : 0), s * (big ? 0.13 : 0.1), 'mid', TH),
      C(w * 0.38, -d * 0.05 + (big ? d * 0.1 : 0), s * 0.04, 'solid', 0),
    );
    for (const x of cells(w * 0.24, w * 0.46, 4)) out.push(RC(x, d * 0.36, w * 0.04, d * 0.08, 'bg', 0, TH));
    return out;
  };
}
def('lightConsoleBig', ['light-console'], lightConsole(true));
def('lightConsoleCompact', ['light-console-s'], lightConsole(false));
def('dimmerRack12', ['dimmer-rack'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', Math.min(w, d) * 0.04)];
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - w * 0.03), 0, w * 0.06, d * 0.7, 'strong', 0, 0));
  const cols = 6;
  for (const x of cells(-w * 0.4, w * 0.4, cols))
    for (const y of [-d * 0.26, d * 0.0])
      out.push(RC(x, y, ((w * 0.8) / cols) * 0.8, d * 0.2, 'bg', 0.004, TH), L(x - w * 0.02, y, x + w * 0.02, y, 1.1));
  for (const x of cells(-w * 0.4, w * 0.4, cols)) out.push(port(x, d * 0.3, Math.min(w * 0.04, d * 0.04))[0]);
  out.push(R(-w * 0.4, d * 0.38, w * 0.8, d * 0.06, 'mid', 0, TH));
  return out;
});
def('dmxSplitter', ['dmx-splitter'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1)];
  out.push(...port(-w * 0.4, d * 0.12, d * 0.13), L(-w * 0.28, d * 0.12, -w * 0.2, d * 0.12, 1.2));
  for (const x of cells(-w * 0.14, w * 0.42, 4))
    out.push(...port(x, d * 0.12, d * 0.12), C(x, -d * 0.28, d * 0.045, 'bg', TH));
  out.push(C(-w * 0.4, -d * 0.28, d * 0.045, 'strong', 0));
  return out;
});
def('artnetNode', ['dmx-node'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1)];
  out.push(
    RC(-w * 0.28, d * 0.08, w * 0.24, d * 0.3, 'bg', 0, TH),
    RC(-w * 0.28, d * 0.18, w * 0.16, d * 0.08, 'strong', 0, 0),
  );
  out.push(...port(w * 0.1, d * 0.1, d * 0.14), ...port(w * 0.36, d * 0.1, d * 0.14));
  out.push(
    RC(w * 0.12, -d * 0.28, w * 0.34, d * 0.2, 'bg', 0, TH),
    C(-w * 0.34, -d * 0.28, d * 0.045, 'solid', 0),
    C(-w * 0.22, -d * 0.28, d * 0.045, 'mid', TH),
  );
  return out;
});

// =================================================================== VIDEO
def(
  'ledWallGrid',
  ['ledwall-2x1.5', 'ledwall-3x2', 'ledwall-4x2.5', 'ledwall-5x3', 'ledwall-6x3.5', 'ledwall-8x4.5', 'ledwall-10x5.5'],
  (w, d) => {
    const out: Prim[] = [fr(w, d, 'strong', 0, TH)];
    const n = Math.max(2, Math.round(w / 0.5));
    out.push(R(-w / 2 + d * 0.15, -d / 2 + d * 0.5, w - d * 0.3, d * 0.4, 'bg', 0, 0));
    for (let i = 1; i < n; i++)
      out.push(L(-w / 2 + (w * i) / n, -d / 2 + d * 0.5, -w / 2 + (w * i) / n, d / 2 - d * 0.1, TH * 0.8));
    out.push(R(-w / 2, -d / 2, w, d * 0.32, 'mid', 0, 0));
    for (const x of lin(-w / 2 + 0.15, w / 2 - 0.15, Math.max(2, Math.round(w / 1))))
      out.push(C(x, -d / 2 + d * 0.16, d * 0.1, 'bg', 0));
    for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - d * 0.25), 0, d * 0.5, d, 'solid', 0, 0));
    return out;
  },
  true,
);
def(
  'ledPanelCabinet',
  ['led-panel', 'led-panel-1x05'],
  (w, d) => {
    const out: Prim[] = [fr(w, d, 'soft', 0.004)];
    const n = Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + (w * (i + 0.5)) / n;
      out.push(RC(cx, d * 0.18, (w / n) * 0.84, d * 0.5, 'bg', 0, TH));
      for (const sx of [-1, 1]) out.push(C(cx + sx * (w / n) * 0.34, -d * 0.28, d * 0.1, 'strong', 0));
      if (i > 0) out.push(L(-w / 2 + (w * i) / n, -d / 2, -w / 2 + (w * i) / n, d / 2, 1.4));
    }
    return out;
  },
  true,
);
def('ledProcessor', ['led-processor'], (w, d) => {
  const out: Prim[] = [
    fr(w, d, 'soft', d * 0.06),
    R(-w * 0.44, -d * 0.4, w * 0.34, d * 0.24, 'bg', 0, TH),
    L(-w * 0.4, -d * 0.28, -w * 0.16, -d * 0.28, TH),
  ];
  for (const x of cells(-w * 0.04, w * 0.44, 4)) out.push(RC(x, -d * 0.28, w * 0.08, d * 0.12, 'bg', 0, TH));
  for (const x of cells(-w * 0.42, w * 0.44, 7))
    out.push(RC(x, d * 0.2, w * 0.08, d * 0.2, 'mid', 0, TH), C(x, d * 0.2, d * 0.04, 'solid', 0));
  out.push(C(-w * 0.34, 0, d * 0.05, 'mid', TH));
  return out;
});
function screenGlyph(rear: boolean): GlyphFn {
  return (w, d) => {
    const out: Prim[] = [];
    if (rear) {
      out.push(fr(w, d, 'strong', 0, TH), R(-w / 2 + d * 0.15, -d / 2 + d * 0.25, w - d * 0.3, d * 0.5, 'bg', 0, TH));
      out.push(R(-w / 2 + d * 0.15, -d / 2 + d * 0.25, w - d * 0.3, d * 0.5, 'none', 0, TH));
      for (const x of lin(-w * 0.36, w * 0.36, 4)) out.push(L(x - d * 0.4, -d * 0.2, x + d * 0.4, d * 0.2, 0.6));
      for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - d * 0.5), 0, d, d, 'solid', 0, 0));
    } else {
      out.push(fr(w, d, 'soft', 0, TH), R(-w / 2 + d * 0.1, -d / 2 + d * 0.2, w - d * 0.2, d * 0.6, 'bg', 0, 0.5));
      for (const sx of [-1, 1]) {
        out.push(
          RC(sx * (w / 2 - d * 0.5), 0, d * 1.1, d, 'strong', 0, TH),
          L(sx * (w / 2 - d * 0.5), -d / 2, sx * (w / 2 - d * 0.5), d / 2, 0),
        );
      }
      out.push(L(-w / 2 + d * 1.1, 0, w / 2 - d * 1.1, 0, 0.5));
    }
    return out;
  };
}
def('projScreen', ['screen-3m', 'screen-4m', 'screen-5m', 'screen-6m'], screenGlyph(false), true);
def('rearProjScreen', ['screen-rear'], screenGlyph(true));
def(
  'tvPanel',
  ['tv-55', 'tv-65', 'tv-75'],
  (w, d) => {
    const out: Prim[] = [
      fr(w, d, 'strong', 0, TH),
      R(-w / 2 + d * 0.1, -d / 2 + d * 0.5, w - d * 0.2, d * 0.4, 'bg', 0, 0),
    ];
    out.push(RC(0, 0, w * 0.2, d * 1.0, 'mid', 0, TH), L(-w * 0.1, d / 2, w * 0.1, d / 2, 0));
    out.push(P([-w * 0.12, d / 2, w * 0.12, d / 2, w * 0.06, d * 0.2, -w * 0.06, d * 0.2], 'solid', true, 0));
    return out;
  },
  true,
);
def('confidenceWedge', ['confidence'], (w, d) => {
  const out: Prim[] = [P([-w / 2, -d / 2, w / 2, -d / 2, w * 0.42, d / 2, -w * 0.42, d / 2], 'soft', true)];
  out.push(P([-w * 0.43, -d * 0.4, w * 0.43, -d * 0.4, w * 0.36, d * 0.12, -w * 0.36, d * 0.12], 'bg', true, TH));
  out.push(P([-w * 0.3, -d * 0.1, w * 0.3, -d * 0.1, w * 0.24, d * 0.06, -w * 0.24, d * 0.06], 'mid', true, 0));
  out.push(
    RC(0, d * 0.34, w * 0.2, d * 0.1, 'strong', 0, 0),
    C(-w * 0.34, d * 0.34, d * 0.04, 'solid', 0),
    C(w * 0.34, d * 0.34, d * 0.04, 'solid', 0),
  );
  return out;
});
def('teleprompterGlass', ['teleprompter'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.05)];
  out.push(P([-w * 0.44, d * 0.4, w * 0.44, d * 0.4, w * 0.44, -d * 0.36, -w * 0.44, -d * 0.36], 'bg', true, TH));
  out.push(L(-w * 0.44, d * 0.4, w * 0.44, -d * 0.36, 1.6), L(-w * 0.44, -d * 0.36, w * 0.44, d * 0.4, 0));
  out.push(R(-w * 0.44, -d * 0.46, w * 0.88, d * 0.1, 'strong', 0, 0));
  out.push(
    PL([-w * 0.3, d * 0.12, -w * 0.15, d * 0.24, -w * 0.15, d * 0.0, -w * 0.3, d * 0.12], 0.7),
    C(0, d * 0.46, s * 0.07, 'solid', 0),
  );
  out.push(P([-w * 0.14, d * 0.46, w * 0.14, d * 0.46, w * 0.1, d * 0.34, -w * 0.1, d * 0.34], 'mid', true, TH));
  return out;
});
def('projectorCompact', ['projector-s'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.1), R(-w * 0.4, -d * 0.4, w * 0.5, d * 0.34, 'bg', 0, TH)];
  for (const y of cells(-d * 0.38, -d * 0.08, 4)) out.push(L(-w * 0.38, y, w * 0.08, y, TH * 0.8));
  out.push(
    C(w * 0.1, d * 0.18, s * 0.26, 'mid', 1),
    C(w * 0.1, d * 0.18, s * 0.16, 'bg', TH),
    C(w * 0.1, d * 0.18, s * 0.06, 'solid', 0),
  );
  out.push(C(-w * 0.34, d * 0.34, s * 0.04, 'solid', 0), C(-w * 0.2, d * 0.34, s * 0.04, 'solid', 0));
  return out;
});
def('projectorLarge', ['projector-l'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.05)];
  out.push(R(-w * 0.44, -d * 0.46, w * 0.88, d * 0.36, 'bg', 0, TH));
  for (const x of cells(-w * 0.4, w * 0.4, 8)) out.push(L(x, -d * 0.44, x, -d * 0.12, TH * 0.8));
  out.push(RC(0, d * 0.0, w * 0.88, d * 0.04, 'strong', 0, 0));
  out.push(
    R(-w * 0.28, d * 0.08, w * 0.56, d * 0.42, 'mid', s * 0.06, TH),
    C(0, d * 0.3, s * 0.18, 'bg', 1.4),
    C(0, d * 0.3, s * 0.11, 'mid', TH),
    C(0, d * 0.3, s * 0.04, 'solid', 0),
  );
  for (const sx of [-1, 1])
    out.push(
      RC(sx * w * 0.44, d * 0.3, w * 0.1, d * 0.3, 'strong', 0, 0),
      C(sx * w * 0.44, -d * 0.4, s * 0.05, 'solid', 0),
    );
  return out;
});
def('camTripod', ['cam-tripod'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * s * 0.46;
    const y = Math.sin(a) * s * 0.46;
    out.push(L(0, 0, x, y, 1.5), C(x, y, s * 0.045, 'solid', 0));
  }
  out.push(C(0, 0, s * 0.14, 'mid', TH));
  out.push(
    R(-s * 0.13, -s * 0.2, s * 0.26, s * 0.5, 'soft', s * 0.04),
    R(-s * 0.09, s * 0.28, s * 0.18, s * 0.15, 'strong', 0, TH),
    C(0, s * 0.43, s * 0.075, 'bg', 1),
  );
  out.push(R(-s * 0.1, -s * 0.28, s * 0.2, s * 0.1, 'bg', 0, TH), L(s * 0.13, -s * 0.2, s * 0.34, -s * 0.3, 1.3));
  return out;
});
def('camPtz', ['cam-ptz'], (w, d) => {
  const r = Math.min(w, d) / 2;
  const out: Prim[] = [
    R(-w / 2, -d / 2, w, d, 'soft', r * 0.3),
    C(0, 0, r * 0.74, 'mid', TH),
    C(0, 0, r * 0.52, 'bg', TH),
  ];
  out.push(
    PL(arc(0, 0, r * 0.74, r * 0.74, 0.3, 2.8, 10), 1.6),
    C(0, r * 0.1, r * 0.3, 'solid', 0),
    C(-r * 0.06, r * 0.04, r * 0.08, 'bg', 0),
  );
  out.push(RC(0, -r * 0.88, r * 0.5, r * 0.12, 'strong', 0, 0));
  return out;
});
def('camShoulder', ['cam-handheld'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [R(-w * 0.34, -d * 0.4, w * 0.68, d * 0.5, 'soft', s * 0.1)];
  out.push(
    R(-w * 0.28, -d * 0.5, w * 0.56, d * 0.16, 'mid', s * 0.08, TH),
    R(-w * 0.2, d * 0.1, w * 0.4, d * 0.4, 'strong', s * 0.04, TH),
  );
  out.push(C(0, d * 0.4, w * 0.15, 'bg', 1.2), C(0, d * 0.4, w * 0.08, 'mid', TH), C(0, d * 0.4, w * 0.03, 'solid', 0));
  out.push(
    R(w * 0.22, -d * 0.16, w * 0.18, d * 0.3, 'bg', 0, TH),
    L(-w * 0.34, -d * 0.1, -w * 0.5, d * 0.12, 1.6),
    C(-w * 0.5, d * 0.12, s * 0.05, 'mid', TH),
  );
  out.push(RC(0, -d * 0.18, w * 0.36, d * 0.18, 'bg', s * 0.04, TH));
  return out;
});
def('camJib', ['cam-jib'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  const base = s * 0.7;
  out.push(RC(0, -d * 0.05, base * 0.5, base * 0.6, 'mid', 0.03, TH));
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    out.push(C(x * base * 0.34, -d * 0.05 + y * base * 0.4, s * 0.1, 'solid', 0));
  out.push(R(-w * 0.07, -d * 0.45, w * 0.14, d * 0.83, 'soft', 0, 1.2));
  out.push(L(0, -d * 0.45, 0, d * 0.4, TH));
  out.push(R(-w * 0.18, -d * 0.48, w * 0.36, d * 0.12, 'strong', 0.02, TH));
  out.push(C(0, -d * 0.05, s * 0.14, 'bg', 1.4), C(0, -d * 0.05, s * 0.05, 'solid', 0));
  out.push(RC(0, d * 0.43, w * 0.26, d * 0.1, 'mid', 0.02, TH), C(0, d * 0.43, s * 0.06, 'bg', TH));
  return out;
});
def('camDolly', ['cam-dolly'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [];
  for (const sx of [-1, 1]) out.push(RC(sx * w * 0.38, 0, w * 0.06, d, 'mid', 0, TH));
  const n = Math.round(d / 0.45);
  for (const y of cells(-d / 2, d / 2, n)) out.push(RC(0, y, w * 0.8, d * 0.012, 'soft', 0, TH * 0.7));
  const py = d * 0.2;
  out.push(RC(0, py, w * 0.86, w * 0.7, 'soft', 0.03));
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) out.push(RC(sx * w * 0.38, py + sy * w * 0.28, w * 0.1, w * 0.16, 'solid', 0, 0));
  out.push(
    C(0, py, s * 0.1, 'mid', TH),
    R(-w * 0.12, py - w * 0.12, w * 0.24, w * 0.34, 'strong', 0.02, TH),
    C(0, py + w * 0.25, w * 0.07, 'bg', 1),
  );
  out.push(
    L(w * 0.3, py - w * 0.3, w * 0.3, py - w * 0.6, 1.6),
    L(-w * 0.3, py - w * 0.3, -w * 0.3, py - w * 0.6, 1.6),
    L(-w * 0.3, py - w * 0.6, w * 0.3, py - w * 0.6, 1.6),
  );
  return out;
});
def('videoSwitcher', ['video-switcher'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', Math.min(w, d) * 0.05)];
  out.push(
    R(-w * 0.46, -d * 0.44, w * 0.38, d * 0.3, 'bg', 0, TH),
    R(-w * 0.04, -d * 0.44, w * 0.5, d * 0.14, 'strong', 0, 0),
  );
  for (const y of [-d * 0.04, d * 0.18])
    for (const x of cells(-w * 0.46, w * 0.12, 8)) out.push(RC(x, y, w * 0.05, d * 0.14, 'mid', 0, TH));
  out.push(
    RC(w * 0.34, d * 0.1, w * 0.12, d * 0.58, 'bg', 0, TH),
    RC(w * 0.34, d * 0.28, w * 0.16, d * 0.12, 'solid', 0, 0),
  );
  out.push(C(-w * 0.34, d * 0.38, d * 0.06, 'bg', TH));
  return out;
});
def('mediaServerRack', ['media-server'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', Math.min(w, d) * 0.04)];
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - w * 0.04), 0, w * 0.08, d * 0.8, 'strong', 0, 0));
  out.push(R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.5, 'bg', 0, TH));
  for (const x of cells(-w * 0.4, w * 0.4, 6))
    out.push(
      L(x - w * 0.067, -d * 0.4, x - w * 0.067, d * 0.1, 0.5),
      RC(x, -d * 0.3, w * 0.09, d * 0.08, 'mid', 0, TH),
    );
  out.push(R(-w * 0.4, d * 0.16, w * 0.8, d * 0.26, 'mid', 0, TH));
  for (const x of cells(-w * 0.4, w * 0.4, 10)) out.push(L(x, d * 0.18, x, d * 0.4, 0.5));
  out.push(C(w * 0.34, d * 0.46, d * 0.035, 'solid', 0));
  return out;
});
def('videoDesk', ['video-desk'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', 0.02), R(-w * 0.47, -d * 0.45, w * 0.94, d * 0.9, 'bg', 0, TH)];
  for (const x of cells(-w * 0.44, w * 0.44, 4))
    out.push(RC(x, -d * 0.32, ((w * 0.88) / 4) * 0.8, d * 0.1, 'strong', 0, 0), L(x, -d * 0.27, x, -d * 0.12, TH));
  out.push(
    R(-w * 0.26, -d * 0.02, w * 0.28, d * 0.34, 'mid', 0.01, TH),
    ...padGridLite(-w * 0.25, 0, w * 0.26, d * 0.3),
  );
  out.push(
    R(w * 0.08, d * 0.04, w * 0.16, d * 0.22, 'bg', 0, TH),
    R(w * 0.28, d * 0.04, w * 0.16, d * 0.22, 'bg', 0, TH),
  );
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - 0.05), d * 0.38, 0.05, 0.05, 'strong', 0, 0));
  for (const x of lin(-w * 0.36, w * 0.36, 3)) out.push(RC(x, d * 0.46, 0.35, 0.06, 'solid', 0.02, 0));
  return out;
});
function padGridLite(x: number, y: number, w: number, h: number): Prim[] {
  const out: Prim[] = [];
  for (const cx of cells(x, x + w, 6))
    for (const cy of cells(y, y + h, 2)) out.push(RC(cx, cy, (w / 6) * 0.7, (h / 2) * 0.6, 'soft', 0, TH));
  return out;
}
def('videoRecorder', ['video-recorder'], (w, d) => {
  const out: Prim[] = [
    fr(w, d, 'soft', d * 0.08),
    R(-w * 0.44, -d * 0.4, w * 0.4, d * 0.34, 'bg', 0, TH),
    C(-w * 0.24, -d * 0.23, d * 0.1, 'mid', TH),
  ];
  out.push(
    C(w * 0.26, -d * 0.22, d * 0.12, 'strong', TH),
    C(w * 0.26, -d * 0.22, d * 0.05, 'solid', 0),
    RC(w * 0.04, -d * 0.22, w * 0.2, d * 0.12, 'bg', 0, TH),
  );
  for (const x of cells(-w * 0.44, w * 0.44, 5)) out.push(RC(x, d * 0.24, w * 0.12, d * 0.18, 'mid', 0.004, TH));
  return out;
});
def('videoConverter', ['video-converter'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.12)];
  out.push(
    C(-w * 0.3, 0, d * 0.22, 'bg', TH),
    C(-w * 0.3, 0, d * 0.09, 'solid', 0),
    C(-w * 0.02, 0, d * 0.22, 'bg', TH),
    C(-w * 0.02, 0, d * 0.09, 'solid', 0),
  );
  out.push(
    P([w * 0.18, -d * 0.2, w * 0.46, -d * 0.2, w * 0.42, d * 0.2, w * 0.22, d * 0.2], 'bg', true, TH),
    L(w * 0.04, d * 0.36, w * 0.12, d * 0.36, 1.4),
  );
  out.push(L(-w * 0.16, 0, w * 0.1, 0, 0));
  return out;
});

// =================================================================== CORRENTE
const ceeSockets = (r: number, pins: number, big: boolean, tone: Fill): Prim[] => {
  const out: Prim[] = [
    C(0, 0, r, tone, 1.2),
    C(0, 0, r * 0.82, 'bg', TH),
    PL(arc(0, 0, r * 0.9, r * 0.9, -0.35, 0.35, 4), 2),
  ];
  void big;
  out.push(RC(0, -r * 0.8, r * 0.18, r * 0.2, 'strong', 0, 0));
  // pin su circonferenza: 3 (L N PE) o 5 (L1 L2 L3 N PE)
  const rr = r * 0.46;
  const positions: [number, number][] = [];
  const nCirc = pins - 1;
  for (let i = 0; i < nCirc; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / nCirc + (pins === 3 ? Math.PI / 6 : 0);
    positions.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  for (const [x, y] of positions) out.push(C(x, y, r * 0.11, 'solid', 0));
  out.push(C(0, -rr * 0.2, r * 0.13, 'strong', 0));
  return out;
};
function ceeGlyph(rating: number, pins: number): GlyphFn {
  return (w, d) => {
    const r = Math.min(w, d) * (0.34 + (rating >= 125 ? 0.14 : rating >= 63 ? 0.11 : rating >= 32 ? 0.07 : 0.02));
    const out: Prim[] = [fr(w, d, 'soft', Math.min(w, d) * 0.12, TH)];
    out.push(...ceeSockets(r, pins, rating >= 63, pins === 3 ? 'mid' : 'strong'));
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(C(sx * w * 0.44, sy * d * 0.44, Math.min(w, d) * 0.035, 'solid', 0));
    return out;
  };
}
def('ceeMono16', ['socket-cee-16-1'], ceeGlyph(16, 3));
def('ceeMono32', ['socket-cee-32-1'], ceeGlyph(32, 3));
def('ceeTri16', ['socket-cee-16-3'], ceeGlyph(16, 5));
def('ceeTri32', ['socket-cee-32-3'], ceeGlyph(32, 5));
def('ceeTri63', ['socket-cee-63-3'], ceeGlyph(63, 5));
def('ceeTri125', ['socket-cee-125-3'], ceeGlyph(125, 5));
def('schukoSocket', ['socket-schuko'], (w, d) => {
  const s = Math.min(w, d);
  return [
    fr(w, d, 'soft', s * 0.12, TH),
    C(0, 0, s * 0.4, 'bg', 1),
    C(-s * 0.15, 0, s * 0.055, 'solid', 0),
    C(s * 0.15, 0, s * 0.055, 'solid', 0),
    RC(0, -s * 0.37, s * 0.1, s * 0.09, 'strong', 0, 0),
    RC(0, s * 0.37, s * 0.1, s * 0.09, 'strong', 0, 0),
    C(0, 0, s * 0.45, 'none', TH * 0.7),
  ];
});
def('powerconSocket', ['socket-powercon'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.12, TH), C(0, 0, s * 0.4, 'mid', 1.2), C(0, 0, s * 0.3, 'bg', TH)];
  out.push(PL(arc(0, 0, s * 0.35, s * 0.35, 0.3, 2.4, 8), 2.4), RC(0, -s * 0.2, s * 0.18, s * 0.08, 'strong', 0, 0));
  for (const [x, y] of [
    [-0.1, 0.07],
    [0.1, 0.07],
    [0, -0.06],
  ])
    out.push(C(x * s, y * s, s * 0.05, 'solid', 0));
  out.push(RC(s * 0.0, s * 0.37, s * 0.16, s * 0.07, 'solid', 0, 0));
  return out;
});
def('powerconTrue1', ['socket-powercon-true1'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [
    fr(w, d, 'soft', s * 0.12, TH),
    C(0, 0, s * 0.42, 'strong', 1.4),
    C(0, 0, s * 0.33, 'bg', TH),
    C(0, 0, s * 0.27, 'none', TH * 0.7),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    out.push(C(Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38, s * 0.02, 'solid', 0));
  }
  for (const [x, y] of [
    [-0.12, 0.06],
    [0.12, 0.06],
    [0, -0.1],
  ])
    out.push(RC(x * s, y * s, s * 0.07, s * 0.1, 'solid', 0, 0));
  out.push(P([-s * 0.06, -s * 0.4, s * 0.06, -s * 0.4, 0, -s * 0.31], 'solid', true, 0));
  return out;
});
def('powerDrop', ['power-drop'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'mid', s * 0.08), R(-w * 0.42, -d * 0.42, w * 0.84, d * 0.84, 'soft', s * 0.05, TH)];
  out.push(R(-w * 0.34, -d * 0.34, w * 0.68, d * 0.4, 'bg', 0, TH), L(-w * 0.34, -d * 0.14, w * 0.34, -d * 0.14, 0.5));
  for (const x of [-0.18, 0.18])
    out.push(C(x * w, -d * 0.16, s * 0.1, 'mid', TH), C(x * w, -d * 0.16, s * 0.04, 'solid', 0));
  out.push(
    R(-w * 0.12, d * 0.12, w * 0.24, d * 0.3, 'strong', 0, 0),
    PL(arc(0, d * 0.12, w * 0.16, d * 0.16, Math.PI, Math.PI * 2, 8), 1.4),
  );
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.38, sy * d * 0.38, s * 0.03, 'solid', 0));
  return out;
});
def('earthRod', ['earth-rod'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(0, 0, s * 0.5, 'bg', TH), C(0, 0, s * 0.3, 'mid', TH), C(0, 0, s * 0.12, 'strong', 0)];
  out.push(L(0, -s * 0.12, 0, -s * 0.42, 1.6));
  for (const [y, k] of [
    [-0.42, 0.14],
    [-0.5, 0.09],
  ])
    out.push(L(-s * k, y * s, s * k, y * s, 1.6));
  out.push(RC(s * 0.2, s * 0.08, s * 0.16, s * 0.1, 'solid', 0, 0), L(s * 0.14, s * 0.08, s * 0.4, s * 0.3, 1.2));
  return out;
});
function stripGlyph(n: number): GlyphFn {
  return (w, d) => {
    const out: Prim[] = [fr(w, d, 'soft', d * 0.2)];
    for (const x of cells(-w * 0.34, w * 0.5, n))
      out.push(
        RC(x, 0, Math.min(((w * 0.84) / n) * 0.8, d * 0.9), d * 0.68, 'bg', d * 0.1, TH),
        C(x - d * 0.12, 0, d * 0.045, 'solid', 0),
        C(x + d * 0.12, 0, d * 0.045, 'solid', 0),
      );
    out.push(RC(-w * 0.43, 0, w * 0.08, d * 0.55, 'strong', 0, 0), C(-w * 0.43, 0, d * 0.1, 'bg', 0));
    return out;
  };
}
def('powerStrip3', ['power-strip-3'], stripGlyph(3));
def('powerStrip6', ['power-strip-6'], stripGlyph(6));
function distroGlyph(big: number, small: number, pins: number): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [fr(w, d, 'soft', s * 0.05), R(-w * 0.46, -d * 0.46, w * 0.92, d * 0.92, 'bg', s * 0.03, TH)];
    out.push(R(-w * 0.42, -d * 0.42, w * 0.84, d * 0.14, 'strong', 0, 0));
    for (const x of cells(-w * 0.4, w * 0.4, 3)) out.push(C(x, -d * 0.35, d * 0.04, 'bg', 0));
    const rowsDef: [number, boolean][] = [];
    if (big > 0) rowsDef.push([big, true]);
    const perSmall = small > 4 ? Math.ceil(small / (small > 6 ? 2 : 1)) : small;
    for (let n = small; n > 0; n -= perSmall) rowsDef.push([Math.min(n, perSmall), false]);
    const y0 = -d * 0.26;
    const y1 = d * 0.42;
    const ys = cells(y0, y1, rowsDef.length);
    rowsDef.forEach(([n, isBig], r) => {
      const cw = (w * 0.84) / Math.max(n, isBig ? 3 : perSmall);
      const rr = Math.min(cw * 0.42, ((y1 - y0) / rowsDef.length) * 0.42);
      const xs = cells(-(n * cw) / 2, (n * cw) / 2, n);
      for (const x of xs) {
        out.push(
          C(x, ys[r], rr, isBig ? 'mid' : 'soft', TH),
          C(x, ys[r], rr * 0.58, 'bg', 0),
          C(x, ys[r] - rr * 0.18, rr * 0.16, 'solid', 0),
        );
        out.push(
          C(x - rr * 0.22, ys[r] + rr * 0.16, rr * 0.13, 'solid', 0),
          C(x + rr * 0.22, ys[r] + rr * 0.16, rr * 0.13, 'solid', 0),
        );
        if (pins === 5) out.push(C(x, ys[r] + rr * 0.34, rr * 0.13, 'strong', 0));
      }
    });
    return out;
  };
}
def('distro125', ['distro-125'], distroGlyph(3, 3, 5));
def('distro63', ['distro-63'], distroGlyph(2, 5, 5));
def('distro32', ['distro-32'], distroGlyph(1, 6, 5));
def('distro16', ['distro-16'], distroGlyph(0, 8, 3));
def('distroAudio', ['distro-audio'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.05), R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.3, 'strong', 0, 0)];
  out.push(
    C(-w * 0.2, -d * 0.29, d * 0.08, 'bg', TH),
    C(-w * 0.2, -d * 0.29, d * 0.03, 'mid', 0),
    C(w * 0.04, -d * 0.29, d * 0.08, 'bg', TH),
    C(w * 0.04, -d * 0.29, d * 0.03, 'mid', 0),
    RC(w * 0.28, -d * 0.29, w * 0.2, d * 0.1, 'bg', 0, TH),
  );
  for (const x of cells(-w * 0.4, w * 0.4, 6))
    for (const y of [d * 0.04, d * 0.3])
      out.push(
        C(x, y, d * 0.1, 'mid', TH),
        PL(arc(x, y, d * 0.075, d * 0.075, 0.4, 2.7, 5), 1.6),
        RC(x, y - d * 0.04, d * 0.04, d * 0.03, 'solid', 0, 0),
      );
  return out;
});
def('distroLights', ['distro-lights'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.05), R(-w * 0.44, -d * 0.44, w * 0.88, d * 0.2, 'strong', 0, 0)];
  for (const x of cells(-w * 0.4, w * 0.4, 8)) out.push(RC(x, -d * 0.34, w * 0.07, d * 0.1, 'bg', 0, TH));
  for (const x of cells(-w * 0.4, w * 0.4, 6))
    for (const y of [-d * 0.1, d * 0.1, d * 0.3])
      out.push(RC(x, y, w * 0.11, d * 0.1, 'bg', 0.004, TH), L(x - w * 0.025, y, x + w * 0.025, y, 1.1));
  out.push(...port(w * 0.38, d * 0.42, d * 0.05));
  return out;
});
def(
  'generatorSet',
  ['generator-60', 'generator-100'],
  (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [fr(w, d, 'soft', s * 0.03)];
    out.push(R(-w * 0.47, -d * 0.44, w * 0.3, d * 0.88, 'mid', s * 0.02, TH));
    for (const y of cells(-d * 0.4, d * 0.4, 8)) out.push(L(-w * 0.44, y, -w * 0.2, y, TH));
    out.push(
      C(-w * 0.1, 0, d * 0.3, 'bg', TH),
      PL(arc(-w * 0.1, 0, d * 0.2, d * 0.2, 0, Math.PI * 2, 14), TH),
      C(-w * 0.1, 0, d * 0.06, 'strong', 0),
    );
    out.push(
      R(w * 0.14, -d * 0.4, w * 0.3, d * 0.8, 'bg', 0, TH),
      R(w * 0.17, -d * 0.34, w * 0.24, d * 0.3, 'mid', 0, TH),
    );
    for (const x of cells(w * 0.18, w * 0.4, 4)) out.push(C(x, d * 0.14, d * 0.07, 'soft', TH));
    out.push(
      R(w * 0.44, -d * 0.1, w * 0.05, d * 0.2, 'strong', 0, 0),
      C(w * 0.26, d * 0.34, d * 0.04, 'solid', 0),
      C(-w * 0.3, d * 0.5 - d * 0.04, d * 0.03, 'solid', 0),
    );
    return out;
  },
  true,
);
def('upsTower', ['ups-stage'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.08), R(-w * 0.4, -d * 0.44, w * 0.8, d * 0.26, 'bg', 0, TH)];
  for (let i = 0; i < 5; i++)
    out.push(RC(-w * 0.28 + i * w * 0.14, -d * 0.31, w * 0.1, d * 0.14, i < 4 ? 'mid' : 'none', 0, TH));
  out.push(R(-w * 0.4, -d * 0.1, w * 0.8, d * 0.52, 'mid', 0, TH));
  for (const x of cells(-w * 0.4, w * 0.4, 3)) out.push(L(x - w * 0.133, -d * 0.1, x - w * 0.133, d * 0.42, 0.6));
  out.push(
    RC(0, d * 0.16, w * 0.12, d * 0.2, 'strong', 0, 0),
    P([-w * 0.025, d * 0.24, w * 0.04, d * 0.14, 0, d * 0.14, w * 0.025, d * 0.08], 'bg', true, 0),
  );
  return out;
});
def('voltageRegulator', ['voltage-reg'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.06)];
  out.push(
    C(0, -d * 0.05, s * 0.34, 'mid', TH),
    C(0, -d * 0.05, s * 0.22, 'bg', TH),
    C(0, -d * 0.05, s * 0.07, 'strong', 0),
    L(0, -d * 0.05, s * 0.14, -d * 0.05 - s * 0.1, 1.4),
  );
  for (const a of lin(Math.PI * 1.1, Math.PI * 1.9, 5))
    out.push(C(Math.cos(a) * s * 0.3, -d * 0.05 + Math.sin(a) * s * 0.3 - s * 0.0, s * 0.015, 'solid', 0));
  for (const x of cells(-w * 0.42, w * 0.42, 3))
    out.push(C(x, d * 0.36, s * 0.07, 'bg', TH), C(x, d * 0.36, s * 0.025, 'solid', 0));
  return out;
});
def('cableRampOne', ['cable-ramp'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'mid', s * 0.06)];
  out.push(R(-w * 0.5 + s * 0.12, -d * 0.12, w - s * 0.24, d * 0.24, 'bg', 0, TH));
  for (const x of lin(-w * 0.4, w * 0.4, 5)) out.push(L(x, -d * 0.12, x, d * 0.12, 0.5));
  out.push(
    P([-w / 2, -d / 2, w / 2, -d / 2, w / 2 - s * 0.12, -d * 0.12, -w / 2 + s * 0.12, -d * 0.12], 'soft', true, TH),
    P([-w / 2, d / 2, w / 2, d / 2, w / 2 - s * 0.12, d * 0.12, -w / 2 + s * 0.12, d * 0.12], 'soft', true, TH),
  );
  out.push(RC(0, -d * 0.12, w * 0.4, d * 0.03, 'strong', 0, 0));
  return out;
});
def('cableRampFive', ['cable-ramp-5ch'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'mid', s * 0.05)];
  const ys = cells(-d * 0.38, d * 0.38, 5);
  for (const y of ys) out.push(RC(0, y, w * 0.84, d * 0.1, 'bg', 0, TH), L(-w * 0.36, y, w * 0.36, y, 0.5));
  out.push(R(-w / 2, -d / 2, w * 0.06, d, 'strong', 0, 0), R(w / 2 - w * 0.06, -d / 2, w * 0.06, d, 'strong', 0, 0));
  for (const x of lin(-w * 0.3, w * 0.3, 4)) out.push(L(x, -d * 0.44, x, d * 0.44, TH * 0.8));
  return out;
});
def('cableTrayChannel', ['cable-tray'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1), R(-w * 0.49, -d * 0.35, w * 0.98, d * 0.7, 'bg', 0, TH)];
  for (const x of lin(-w * 0.45, w * 0.45, Math.max(5, Math.round(w / 0.25))))
    out.push(L(x, -d * 0.35, x, d * 0.35, TH));
  out.push(
    L(-w * 0.49, 0, w * 0.49, 0, TH * 0.6),
    R(-w / 2, -d / 2, w * 0.03, d, 'strong', 0, 0),
    R(w / 2 - w * 0.03, -d / 2, w * 0.03, d, 'strong', 0, 0),
  );
  return out;
});

// =================================================================== CAVI
type EndFn = (x: number, dir: number, h: number, len: number) => Prim[];
const endXlr: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.5, 0, len, h * 0.62, 'mid', h * 0.12, TH),
  RC(x + dir * len * 0.8, 0, len * 0.3, h * 0.92, 'strong', 0, 0),
  C(x + dir * len * 0.3, -h * 0.4, h * 0.08, 'solid', 0),
];
const endJack: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.4, 0, len * 0.8, h * 0.42, 'mid', h * 0.06, TH),
  RC(x + dir * len * 0.92, 0, len * 0.5, h * 0.62, 'strong', h * 0.2, 0),
  L(x + dir * len * 0.2, -h * 0.21, x + dir * len * 0.2, h * 0.21, 1.4),
  L(x + dir * len * 0.34, -h * 0.21, x + dir * len * 0.34, h * 0.21, 1.4),
];
const endSpeakon: EndFn = (x, dir, h, len) => [
  P(
    [
      x,
      -h * 0.3,
      x + dir * len * 0.2,
      -h * 0.5,
      x + dir * len,
      -h * 0.5,
      x + dir * len,
      h * 0.5,
      x + dir * len * 0.2,
      h * 0.5,
      x,
      h * 0.3,
    ],
    'mid',
    true,
    1,
  ),
  RC(x + dir * len * 0.62, 0, len * 0.2, h * 0.5, 'bg', 0, TH),
  C(x + dir * len * 0.35, 0, h * 0.1, 'solid', 0),
];
const endRj45: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.4, 0, len * 0.8, h * 0.82, 'bg', h * 0.05, 1),
  RC(x + dir * len * 0.5, -h * 0.5, len * 0.4, h * 0.14, 'mid', 0, TH),
  RC(x + dir * len * 0.9, 0, len * 0.3, h * 0.46, 'strong', 0, 0),
  ...[-2, -1, 0, 1, 2].map((i) => L(x + dir * len * 0.1, i * h * 0.1, x + dir * len * 0.35, i * h * 0.1, 0.5)),
];
const endLc: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.4, -h * 0.17, len * 0.8, h * 0.28, 'bg', h * 0.04, TH),
  RC(x + dir * len * 0.4, h * 0.17, len * 0.8, h * 0.28, 'bg', h * 0.04, TH),
  RC(x + dir * len * 0.9, 0, len * 0.3, h * 0.62, 'mid', 0, TH),
];
const endBnc: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.3, 0, len * 0.6, h * 0.46, 'mid', 0, TH),
  C(x + dir * len * 0.78, 0, h * 0.4, 'bg', TH),
  C(x + dir * len * 0.78, 0, h * 0.2, 'strong', 0),
  L(x + dir * len * 0.78, -h * 0.4, x + dir * len * 0.78, -h * 0.5, 1.6),
  L(x + dir * len * 0.78, h * 0.4, x + dir * len * 0.78, h * 0.5, 1.6),
];
const endHdmi: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.2, 0, len * 0.4, h * 0.5, 'mid', 0, TH),
  P(
    [
      x + dir * len * 0.4,
      -h * 0.46,
      x + dir * len,
      -h * 0.46,
      x + dir * len,
      h * 0.1,
      x + dir * len * 0.92,
      h * 0.46,
      x + dir * len * 0.4,
      h * 0.46,
    ],
    'bg',
    true,
    1,
  ),
  L(x + dir * len * 0.5, 0, x + dir * len * 0.9, 0, 0.5),
];
const endDin: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.2, 0, len * 0.4, h * 0.46, 'mid', 0, TH),
  C(x + dir * len * 0.68, 0, h * 0.46, 'bg', 1.2),
  ...[-2, -1, 0, 1, 2].map((i) =>
    C(x + dir * len * 0.68 + dir * Math.cos(i * 0.5) * h * 0.2, Math.sin(i * 0.5) * h * 0.26, h * 0.04, 'solid', 0),
  ),
];
const endPowercon: EndFn = (x, dir, h, len) => [
  RC(x + dir * len * 0.18, 0, len * 0.36, h * 0.46, 'mid', 0, TH),
  RC(x + dir * len * 0.68, 0, len * 0.64, h * 0.78, 'bg', h * 0.18, 1.2),
  ...[0.45, 0.6, 0.75, 0.9].map((k) => L(x + dir * len * k, -h * 0.39, x + dir * len * k, h * 0.39, 0.7)),
];
const endCee =
  (scale: number, pins: number): EndFn =>
  (x, dir, h, len) => [
    RC(x + dir * len * 0.2, 0, len * 0.4, h * 0.4 * scale, 'mid', 0, TH),
    RC(x + dir * len * 0.62, 0, len * 0.5, h * 0.9 * scale, 'strong', h * 0.1, 1),
    RC(x + dir * len * 0.9, 0, len * 0.2, h * 0.7 * scale, 'bg', 0, TH),
    ...Array.from({ length: pins }, (_, i) =>
      C(x + dir * len * 0.9, (i - (pins - 1) / 2) * h * 0.15 * scale, h * 0.04 * scale, 'solid', 0),
    ),
  ];
const endFan: EndFn = (x, dir, h, len) => [
  P([x, -h * 0.18, x + dir * len * 0.5, -h * 0.5, x + dir * len * 0.5, h * 0.5, x, h * 0.18], 'mid', true, 1),
  ...[-0.36, -0.12, 0.12, 0.36].map((y) => RC(x + dir * len * 0.78, y * h, len * 0.44, h * 0.18, 'bg', 0, TH)),
];
function cableGlyph(a: EndFn, b: EndFn, thick: number, style: 'solid' | 'dash' | 'twin' | 'ribbed' = 'solid'): GlyphFn {
  return (w, d) => {
    const len = clamp(d * 1.5, 0.05, w * 0.18);
    const th = d * thick;
    const out: Prim[] = [];
    const x0 = -w / 2;
    const x1 = w / 2;
    if (style === 'twin') {
      out.push(
        RC(0, -th * 0.6, w - len * 1.6, th * 0.9, 'mid', th * 0.2, TH),
        RC(0, th * 0.6, w - len * 1.6, th * 0.9, 'mid', th * 0.2, TH),
      );
    } else {
      out.push(RC(0, 0, w - len * 1.6, th, thick > 0.5 ? 'mid' : 'soft', th * 0.3, TH));
      if (style === 'dash') out.push(L(x0 + len * 1.4, 0, x1 - len * 1.4, 0, TH, true));
      if (style === 'ribbed')
        for (const x of lin(x0 + len * 1.7, x1 - len * 1.7, Math.max(8, Math.round(w / 0.1))))
          out.push(L(x, -th / 2, x, th / 2, TH * 0.8));
    }
    out.push(...a(x0, 1, d, len), ...b(x1, -1, d, len));
    return out;
  };
}
def('cableXlr', ['cable-xlr'], cableGlyph(endXlr, endXlr, 0.22));
def('cableJack', ['cable-jack'], cableGlyph(endJack, endJack, 0.14));
def('cableSpeakon', ['cable-speakon'], cableGlyph(endSpeakon, endSpeakon, 0.4));
def('cableCat', ['cable-cat'], cableGlyph(endRj45, endRj45, 0.16, 'dash'));
def('cableFibre', ['cable-fibre'], cableGlyph(endLc, endLc, 0.07));
def('cableMulticore', ['cable-multicore'], cableGlyph(endFan, endFan, 0.7, 'ribbed'));
def('cablePower16', ['cable-power16'], cableGlyph(endCee(0.7, 3), endCee(0.7, 3), 0.3));
def('cablePower32', ['cable-power32'], cableGlyph(endCee(0.85, 5), endCee(0.85, 5), 0.42));
def('cablePower63', ['cable-power63'], cableGlyph(endCee(1, 5), endCee(1, 5), 0.6, 'ribbed'));
def('cablePowercon', ['cable-powercon'], cableGlyph(endPowercon, endPowercon, 0.3));
def('cableDmx', ['cable-dmx'], cableGlyph(endXlr, endXlr, 0.15, 'dash'));
def('cableSdi', ['cable-sdi'], cableGlyph(endBnc, endBnc, 0.12));
def('cableHdmi', ['cable-hdmi'], cableGlyph(endHdmi, endHdmi, 0.18, 'twin'));
def('cableMidi', ['cable-midi'], cableGlyph(endDin, endDin, 0.14));

// =================================================================== SICUREZZA
def('exitDoor', ['exit'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', 0), R(-w * 0.38, -d / 2, w * 0.76, d, 'bg', 0, TH)];
  out.push(RC(-w / 2 + w * 0.06, 0, w * 0.12, d, 'strong', 0, 0), RC(w / 2 - w * 0.06, 0, w * 0.12, d, 'strong', 0, 0));
  // anta aperta con arco di rotazione
  out.push(L(-w * 0.38, -d / 2, -w * 0.38, d / 2, 2.2));
  out.push(
    P(
      [
        -w * 0.1,
        -d * 0.14,
        w * 0.1,
        -d * 0.14,
        w * 0.1,
        -d * 0.3,
        w * 0.3,
        0,
        w * 0.1,
        d * 0.3,
        w * 0.1,
        d * 0.14,
        -w * 0.1,
        d * 0.14,
      ],
      'solid',
      true,
      0,
    ),
  );
  return out;
});
def('escapeRoute', ['escape-route'], (w, d) => {
  const out: Prim[] = [{ t: 'rect', x: -w / 2, y: -d / 2, w, h: d, f: 'bg', dash: true, sw: 1 }];
  const n = Math.max(2, Math.round(d / 0.7));
  for (const y of cells(-d / 2, d / 2, n))
    out.push(
      P(
        [
          -w * 0.28,
          y - (d / n) * 0.22,
          0,
          y + (d / n) * 0.2,
          w * 0.28,
          y - (d / n) * 0.22,
          w * 0.28,
          y - (d / n) * 0.04,
          0,
          y + (d / n) * 0.38,
          -w * 0.28,
          y - (d / n) * 0.04,
        ].slice(0, 12),
        'mid',
        true,
        0,
      ),
    );
  out.push(L(-w / 2, -d / 2, w / 2, -d / 2, 2.4), L(-w / 2, d / 2, w / 2, d / 2, 2.4));
  return out;
});
def('assemblyPoint', ['assembly-point'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(0, 0, s * 0.5, 'bg', 1.2), C(0, 0, s * 0.38, 'none', TH), C(0, 0, s * 0.14, 'solid', 0)];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    out.push(
      P(
        [
          c * s * 0.22 - sn * s * 0.0,
          sn * s * 0.22,
          c * s * 0.36 - sn * s * 0.07,
          sn * s * 0.36 + c * s * 0.07,
          c * s * 0.36 + sn * s * 0.07,
          sn * s * 0.36 - c * s * 0.07,
        ],
        'mid',
        true,
        TH,
      ),
    );
  }
  return out;
});
def('extinguisherCo2', ['extinguisher-co2'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(-s * 0.1, s * 0.1, s * 0.3, 'soft'), C(-s * 0.1, s * 0.1, s * 0.2, 'bg', TH)];
  out.push(PL([-s * 0.1, s * 0.1, -s * 0.1, -s * 0.2], 0));
  out.push(
    R(-s * 0.2, -s * 0.28, s * 0.3, s * 0.1, 'strong', s * 0.03, TH),
    C(-s * 0.05, s * 0.1, s * 0.08, 'mid', TH),
  );
  out.push(P([s * 0.05, -s * 0.2, s * 0.22, -s * 0.46, s * 0.46, -s * 0.34, s * 0.3, -s * 0.1], 'mid', true, TH));
  out.push(PL([s * 0.1, -s * 0.2, s * 0.26, -s * 0.2], 1.4), L(-s * 0.3, -s * 0.28, -s * 0.46, -s * 0.12, 1.6));
  return out;
});
def('extinguisherPowder', ['extinguisher-powder'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(-s * 0.04, s * 0.06, s * 0.34, 'soft'), C(-s * 0.04, s * 0.06, s * 0.24, 'bg', TH)];
  out.push(
    C(-s * 0.04, s * 0.06, s * 0.08, 'mid', TH),
    R(-s * 0.2, -s * 0.34, s * 0.26, s * 0.12, 'strong', s * 0.03, TH),
  );
  out.push(
    C(s * 0.3, -s * 0.1, s * 0.14, 'bg', 1.2),
    L(s * 0.3, -s * 0.1, s * 0.37, -s * 0.18, 1.2),
    C(s * 0.3, -s * 0.1, s * 0.03, 'solid', 0),
  );
  out.push(
    PL(qbez(-s * 0.02, -s * 0.28, s * 0.3, -s * 0.5, s * 0.46, s * 0.1, 10), 1.8),
    C(s * 0.46, s * 0.1, s * 0.04, 'strong', 0),
  );
  return out;
});
def('fireBlanket', ['fire-blanket'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.1), R(-w * 0.44, -d * 0.36, w * 0.88, d * 0.72, 'bg', d * 0.06, TH)];
  out.push(P([-w * 0.12, d * 0.36, w * 0.12, d * 0.36, w * 0.08, d * 0.5, -w * 0.08, d * 0.5], 'strong', true, 0));
  for (const sx of [-1, 1]) out.push(C(sx * w * 0.3, 0, d * 0.16, 'mid', TH), C(sx * w * 0.3, 0, d * 0.05, 'solid', 0));
  out.push(L(-w * 0.18, 0, w * 0.18, 0, TH, true));
  return out;
});
function crossBox(strong: boolean): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const out: Prim[] = [fr(w, d, 'soft', s * 0.1)];
    out.push(RC(0, -d / 2, w * 0.3, d * 0.06, 'strong', s * 0.02, 0));
    if (!strong) {
      out.push(RC(0, 0, s * 0.62, s * 0.2, 'solid', 0, 0), RC(0, 0, s * 0.2, s * 0.62, 'solid', 0, 0));
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.42, 0, w * 0.04, d * 0.16, 'strong', 0, 0));
    } else {
      out.push(R(-w * 0.44, -d * 0.36, w * 0.88, d * 0.72, 'bg', s * 0.06, TH));
      out.push(
        C(-w * 0.2, 0, d * 0.22, 'mid', TH),
        P(
          [
            -w * 0.16,
            -d * 0.12,
            -w * 0.28,
            d * 0.04,
            -w * 0.2,
            d * 0.02,
            -w * 0.24,
            d * 0.14,
            -w * 0.12,
            -d * 0.04,
            -w * 0.2,
            -d * 0.02,
          ],
          'solid',
          true,
          0,
        ),
      );
      for (const sx of [0, 1])
        out.push(
          RC(w * 0.16 + sx * w * 0.2, 0, w * 0.15, d * 0.4, 'strong', s * 0.03, TH),
          C(w * 0.16 + sx * w * 0.2, 0, d * 0.06, 'bg', 0),
        );
      out.push(PL(qbez(w * 0.12, d * 0.2, w * 0.28, d * 0.46, w * 0.4, d * 0.2, 8), 1.2));
    }
    return out;
  };
}
def('firstAidBox', ['first-aid'], crossBox(false));
def('aedCase', ['defibrillator'], crossBox(true));
def(
  'barrierPanel',
  ['barrier-1m', 'barrier-2m'],
  (w, d) => {
    const out: Prim[] = [];
    out.push(R(-w / 2, -d * 0.12, w, d * 0.24, 'bg', 0, 1.4));
    const n = Math.max(2, Math.round(w / 0.1));
    for (const x of lin(-w / 2 + d * 0.5, w / 2 - d * 0.5, n)) out.push(L(x, -d * 0.12, x, d * 0.12, 0.6));
    for (const sx of [-1, 1]) {
      out.push(RC(sx * (w / 2 - d * 0.5), 0, d * 0.5, d, 'strong', 0, TH));
      out.push(
        R(sx * (w / 2 - d * 0.5) - d * 0.25, -d / 2, d * 0.5, d * 0.14, 'solid', 0, 0),
        R(sx * (w / 2 - d * 0.5) - d * 0.25, d / 2 - d * 0.14, d * 0.5, d * 0.14, 'solid', 0, 0),
      );
    }
    out.push(L(-w / 2 + d, 0, w / 2 - d, 0, TH));
    return out;
  },
  true,
);
def('antiPanicBarrier', ['crowd-barrier'], (w, d) => {
  const out: Prim[] = [R(-w / 2, -d / 2, w, d * 0.1, 'mid', 0, 1.4)];
  out.push(L(-w / 2, -d / 2 + d * 0.05, w / 2, -d / 2 + d * 0.05, 0));
  for (const x of lin(-w * 0.45, w * 0.45, 9)) out.push(L(x, -d / 2, x, -d / 2 + d * 0.1, 0.6));
  for (const sx of [-1, 1]) {
    out.push(
      L(sx * w * 0.45, -d / 2 + d * 0.05, sx * w * 0.3, d / 2 - d * 0.08, 2),
      R(sx * w * 0.3 - w * 0.12, d / 2 - d * 0.1, w * 0.24, d * 0.1, 'strong', 0, TH),
    );
    out.push(RC(sx * w * 0.45, -d / 2 + d * 0.05, w * 0.1, d * 0.12, 'strong', 0, 0));
  }
  out.push(
    L(-w * 0.3, d / 2 - d * 0.05, w * 0.3, d / 2 - d * 0.05, 1.2),
    L(-w * 0.38, -d * 0.2, w * 0.38, -d * 0.2, TH, true),
  );
  return out;
});
def('antiPanicCorner', ['crowd-barrier-corner'], (w, d) => {
  const t = Math.min(w, d) * 0.1;
  const out: Prim[] = [
    P(
      [-w / 2, -d / 2, w / 2, -d / 2, w / 2, -d / 2 + t, -w / 2 + t, -d / 2 + t, -w / 2 + t, d / 2, -w / 2, d / 2],
      'bg',
      true,
      1.4,
    ),
  ];
  for (const x of lin(-w * 0.3, w * 0.45, 8)) out.push(L(x, -d / 2, x, -d / 2 + t, 0.6));
  for (const y of lin(-d * 0.3, d * 0.45, 8)) out.push(L(-w / 2, y, -w / 2 + t, y, 0.6));
  out.push(RC(-w / 2 + t / 2, -d / 2 + t / 2, t * 2, t * 2, 'strong', 0, 0));
  out.push(
    L(-w / 2 + t, -d / 2 + t, w * 0.2, d * 0.2, 1.8),
    L(w * 0.2, d * 0.2, w * 0.2, d * 0.46, 1.8),
    RC(w * 0.2, d * 0.46, w * 0.25, t, 'strong', 0, 0),
    RC(w / 2 - t, -d / 2 + t / 2, t * 1.4, t * 2, 'strong', 0, 0),
  );
  out.push(RC(-w / 2 + t * 0.5, d / 2 - t, t * 2, t * 1.4, 'strong', 0, 0));
  return out;
});
def('handrailPost', ['handrail'], (w, d) => {
  const out: Prim[] = [L(-w / 2, 0, w / 2, 0, 2.6), RC(0, 0, w, d * 0.5, 'bg', 0, TH)];
  const n = Math.max(3, Math.round(w / 0.5) + 1);
  for (const x of lin(-w / 2 + d * 0.5, w / 2 - d * 0.5, n)) out.push(RC(x, 0, d * 0.8, d, 'strong', 0, TH));
  return out;
});
def('signPost', ['safety-sign'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, TH)];
  out.push(
    R(-w / 2, -d / 2, w, d * 0.4, 'strong', 0, 0),
    P([-w * 0.12, d * 0.0, w * 0.0, -d * 0.34, w * 0.12, d * 0.0], 'solid', true, 0),
  );
  for (const sx of [-1, 1]) out.push(C(sx * w * 0.4, 0, d * 0.22, 'solid', 0));
  return out;
});
def('pitZone', ['pit-zone'], (w, d) => {
  const out: Prim[] = [{ t: 'rect', x: -w / 2, y: -d / 2, w, h: d, f: 'soft', dash: true, sw: 1 }];
  out.push(R(-w / 2, d / 2 - d * 0.1, w, d * 0.1, 'mid', 0, 1.2));
  for (const x of lin(-w / 2 + 0.15, w / 2 - 0.15, Math.max(6, Math.round(w / 0.5))))
    out.push(L(x, d / 2 - d * 0.1, x, d / 2, 0.8));
  const n = Math.max(6, Math.round(w / 0.6));
  for (const x of cells(-w / 2, w / 2, n)) out.push(PL([x - 0.12, -d * 0.2, x, -d * 0.02, x + 0.12, -d * 0.2], TH));
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - 0.04), d / 2 - d * 0.05, 0.08, d * 0.1, 'solid', 0, 0));
  return out;
});
def('hazardArea', ['hazard-zone'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'bg', 0, 1.6)];
  const n = Math.max(6, Math.round((w + d) / 0.25));
  for (let i = 1; i < n; i++) {
    const t = (i / n) * (w + d) - d / 2 - w / 2 + 0;
    const x0 = -w / 2 + (i / n) * (w + d);
    const clipLine = (ax: number, ay: number, bx: number, by: number) => out.push(L(ax, ay, bx, by, 1.2));
    const a = { x: Math.min(x0, w / 2), y: x0 > w / 2 ? -d / 2 + (x0 - w / 2) : -d / 2 };
    const bxx = x0 - d;
    const b = { x: Math.max(bxx, -w / 2), y: bxx < -w / 2 ? d / 2 - (-w / 2 - bxx) : d / 2 };
    if (a.y <= d / 2 && b.y >= -d / 2) clipLine(a.x, a.y, b.x, b.y);
    void t;
  }
  const b = s * 0.08;
  out.push(
    R(-w / 2 + b, -d / 2 + b, w - b * 2, d - b * 2, 'none', 0, 2),
    P([0, -s * 0.2, s * 0.17, s * 0.12, -s * 0.17, s * 0.12], 'bg', true, 1.4),
    L(0, -s * 0.08, 0, s * 0.02, 2),
    C(0, s * 0.07, s * 0.012, 'solid', 0),
  );
  return out;
});
def('edgeStripes', ['edge-marking'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, TH)];
  const n = Math.max(8, Math.round(w / (d * 3)));
  const sg = w / n;
  for (let i = 0; i < n; i += 2)
    out.push(
      P(
        [
          -w / 2 + sg * i,
          -d / 2,
          -w / 2 + sg * (i + 1),
          -d / 2,
          -w / 2 + sg * i + sg * 0.5,
          d / 2,
          -w / 2 + sg * (i - 0.5),
          d / 2,
        ],
        'solid',
        true,
        0,
      ),
    );
  return out;
});
def('emergencyLamp', ['emergency-light'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', d * 0.2)];
  for (const sx of [-1, 1])
    out.push(
      C(sx * w * 0.28, 0, d * 0.34, 'bg', 1),
      C(sx * w * 0.28, 0, d * 0.18, 'mid', TH),
      L(sx * w * 0.28, -d * 0.4, sx * w * 0.28 + sx * d * 0.2, -d * 0.5, 0),
    );
  out.push(RC(0, 0, w * 0.1, d * 0.6, 'strong', 0, 0), C(0, 0, d * 0.05, 'solid', 0));
  return out;
});

// =================================================================== LOGISTICA
function wheelsSide(w: number, ys: number[], wl: number, wd: number): Prim[] {
  const out: Prim[] = [];
  for (const y of ys) for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - wl * 0.2), y, wl, wd, 'solid', wl * 0.2, 0));
  return out;
}
def('semiTrailer', ['truck-18'], (w, d) => {
  const out: Prim[] = [];
  const cabL = d * 0.2;
  const trL = d - cabL - d * 0.02;
  out.push(R(-w / 2 + w * 0.02, -d / 2, w * 0.96, trL, 'soft', w * 0.03));
  for (const y of lin(-d / 2 + 0.4, -d / 2 + trL - 0.4, Math.round(trL / 0.8)))
    out.push(L(-w / 2 + w * 0.08, y, w / 2 - w * 0.08, y, TH * 0.7));
  out.push(L(0, -d / 2 + 0.2, 0, -d / 2 + trL - 0.2, TH * 0.5));
  out.push(RC(0, -d / 2 + 0.06, w * 0.7, 0.1, 'strong', 0, 0));
  out.push(
    RC(0, -d / 2 + trL + d * 0.01, w * 0.3, d * 0.04, 'mid', 0, TH),
    C(0, -d / 2 + trL - 0.4, w * 0.14, 'mid', TH),
  );
  const cy = d / 2 - cabL;
  out.push(
    R(-w * 0.45, cy, w * 0.9, cabL, 'mid', w * 0.12),
    R(-w * 0.36, cy + cabL * 0.62, w * 0.72, cabL * 0.2, 'bg', 0, TH),
    L(-w * 0.36, cy + cabL * 0.82, w * 0.36, cy + cabL * 0.82, 0),
  );
  out.push(R(-w * 0.4, cy + cabL * 0.12, w * 0.8, cabL * 0.34, 'soft', 0, TH));
  for (const sx of [-1, 1]) out.push(RC(sx * w * 0.5, cy + cabL * 0.5, w * 0.06, cabL * 0.2, 'strong', 0, TH));
  out.push(...wheelsSide(w, [cy + cabL * 0.78, cy + cabL * 0.18], w * 0.1, d * 0.032));
  out.push(...wheelsSide(w, [-d / 2 + trL - 0.5, -d / 2 + trL - 1.3, -d / 2 + trL - 2.1], w * 0.1, d * 0.032));
  return out;
});
def('boxTruck', ['truck-75'], (w, d) => {
  const out: Prim[] = [];
  const cabL = d * 0.22;
  const boxL = d - cabL - d * 0.01;
  out.push(R(-w / 2, -d / 2, w, boxL, 'soft', w * 0.03));
  out.push(R(-w * 0.4, -d / 2 + 0.2, w * 0.8, boxL - 0.4, 'none', 0, TH * 0.8));
  out.push(
    PL([-w * 0.4, -d / 2 + 0.2, w * 0.4, -d / 2 + boxL - 0.2], 0),
    L(-w * 0.4, -d / 2 + boxL * 0.5, w * 0.4, -d / 2 + boxL * 0.5, TH * 0.6),
  );
  out.push(RC(0, -d / 2 + 0.07, w * 0.84, 0.1, 'strong', 0, 0));
  out.push(P([-w * 0.1, -d / 2 + boxL - 0.1, w * 0.1, -d / 2 + boxL - 0.1, 0, -d / 2 + boxL - 0.3], 'mid', true, TH));
  const cy = d / 2 - cabL;
  out.push(
    P(
      [
        -w * 0.45,
        cy,
        w * 0.45,
        cy,
        w * 0.42,
        d / 2 - cabL * 0.15,
        w * 0.3,
        d / 2,
        -w * 0.3,
        d / 2,
        -w * 0.42,
        d / 2 - cabL * 0.15,
      ],
      'mid',
      true,
    ),
  );
  out.push(
    P(
      [-w * 0.36, cy + cabL * 0.55, w * 0.36, cy + cabL * 0.55, w * 0.3, cy + cabL * 0.8, -w * 0.3, cy + cabL * 0.8],
      'bg',
      true,
      TH,
    ),
  );
  out.push(R(-w * 0.34, cy + cabL * 0.08, w * 0.68, cabL * 0.3, 'soft', 0, TH));
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 + 0), cy + cabL * 0.4, w * 0.08, cabL * 0.18, 'strong', 0, TH));
  out.push(...wheelsSide(w, [d / 2 - cabL * 0.35, -d / 2 + boxL - 0.9], w * 0.1, d * 0.05));
  return out;
});
def('vanPanel', ['van'], (w, d) => {
  const out: Prim[] = [];
  const cabL = d * 0.34;
  const cy = d / 2 - cabL;
  out.push(R(-w / 2, -d / 2, w, d - cabL * 0.1, 'soft', w * 0.14));
  out.push(
    L(-w * 0.3, -d / 2 + 0.2, w * 0.3, -d / 2 + 0.2, TH * 0.7),
    RC(0, -d / 2 + 0.05, w * 0.6, 0.08, 'strong', 0, 0),
  );
  out.push(R(-w * 0.38, -d / 2 + 0.3, w * 0.76, cy + d / 2 - 0.5, 'mid', w * 0.06, TH));
  out.push(
    P(
      [-w * 0.4, cy + cabL * 0.2, w * 0.4, cy + cabL * 0.2, w * 0.34, cy + cabL * 0.62, -w * 0.34, cy + cabL * 0.62],
      'bg',
      true,
      TH,
    ),
  );
  out.push(L(0, cy + cabL * 0.2, 0, cy + cabL * 0.62, TH));
  out.push(
    P(
      [
        -w * 0.4,
        cy + cabL * 0.7,
        w * 0.4,
        cy + cabL * 0.7,
        w * 0.32,
        d / 2 - cabL * 0.1,
        -w * 0.32,
        d / 2 - cabL * 0.1,
      ],
      'soft',
      true,
      TH,
    ),
  );
  for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 + 0), cy + cabL * 0.25, w * 0.1, cabL * 0.16, 'strong', 0, TH));
  out.push(...wheelsSide(w, [d / 2 - cabL * 0.35, -d / 2 + d * 0.15], w * 0.12, d * 0.09));
  return out;
});
def('forkliftTruck', ['forklift'], (w, d) => {
  const out: Prim[] = [];
  const fy = d / 2 - d * 0.36;
  for (const sx of [-1, 1])
    out.push(
      RC(sx * w * 0.3, fy + d * 0.18, w * 0.1, d * 0.36, 'mid', 0, 1.4),
      RC(sx * w * 0.3, fy - d * 0.0, w * 0.1, d * 0.03, 'strong', 0, 0),
    );
  out.push(
    R(-w * 0.45, fy - d * 0.06, w * 0.9, d * 0.06, 'strong', 0, TH),
    R(-w * 0.1, fy - d * 0.06, w * 0.2, d * 0.1, 'mid', 0, TH),
  );
  out.push(R(-w * 0.4, -d / 2 + d * 0.02, w * 0.8, fy - d * 0.1 + d / 2 - d * 0.04, 'soft', w * 0.2));
  out.push(PL([-w * 0.38, fy - d * 0.12, -w * 0.38, -d * 0.05, w * 0.38, -d * 0.05, w * 0.38, fy - d * 0.12], 1.6));
  out.push(RC(0, 0, w * 0.5, d * 0.14, 'bg', w * 0.08, TH), L(-w * 0.18, -d * 0.1, w * 0.18, -d * 0.1, 0));
  out.push(C(0, -d / 2 + d * 0.14, w * 0.3, 'mid', TH), C(0, -d / 2 + d * 0.14, w * 0.12, 'bg', TH));
  out.push(C(w * 0.2, fy - d * 0.14, w * 0.07, 'strong', 0), L(w * 0.2, fy - d * 0.14, w * 0.2, fy - d * 0.04, 1.4));
  out.push(...wheelsSide(w, [fy - d * 0.14, -d / 2 + d * 0.14], w * 0.2, d * 0.1));
  return out;
});
def('scissorLiftPlatform', ['scissor-lift'], (w, d) => {
  const out: Prim[] = [];
  out.push(R(-w * 0.46, -d / 2, w * 0.92, d * 0.78, 'soft', 0.02));
  out.push(R(-w * 0.4, -d / 2 + w * 0.06, w * 0.8, d * 0.78 - w * 0.12, 'bg', 0, TH));
  out.push(PL([-w * 0.46, -d / 2 + d * 0.78, -w * 0.46, -d / 2, w * 0.46, -d / 2, w * 0.46, -d / 2 + d * 0.78], 2.2));
  out.push(
    R(-w * 0.4, -d / 2 + d * 0.78 - 0.0, w * 0.8, d * 0.22, 'mid', 0, TH),
    L(-w * 0.4, -d / 2 + d * 0.78, -w * 0.4, d / 2, 0),
  );
  for (const x of lin(-w * 0.4, w * 0.4, 4))
    out.push(L(x, -d / 2 + d * 0.78, x + (x < 0 ? w * 0.06 : -w * 0.06), d / 2, 1));
  for (const x of lin(-w * 0.3, w * 0.3, 5)) out.push(L(x, -d / 2 + w * 0.06, x, -d / 2 + d * 0.74, 0.5));
  out.push(RC(w * 0.28, -d / 2 + d * 0.78 - w * 0.1, w * 0.2, w * 0.14, 'strong', 0, TH));
  out.push(...wheelsSide(w, [-d * 0.3, d * 0.4], w * 0.12, d * 0.1));
  return out;
});
def(
  'flightCase',
  ['flightcase-s', 'flightcase-m', 'flightcase-l'],
  (w, d) => {
    const s = Math.min(w, d);
    const k = s * 0.1;
    const out: Prim[] = [
      fr(w, d, 'soft', k * 0.4),
      R(-w / 2 + k * 0.9, -d / 2 + k * 0.9, w - k * 1.8, d - k * 1.8, 'bg', 0, TH),
    ];
    out.push(L(-w / 2, 0, w / 2, 0, TH * 0.7));
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) out.push(RC(sx * (w / 2 - k * 0.5), sy * (d / 2 - k * 0.5), k, k, 'strong', 0, TH));
    for (const x of lin(-w * 0.28, w * 0.28, w > d * 1.4 ? 3 : 2))
      out.push(RC(x, 0, k * 0.9, k * 1.4, 'mid', 0, TH), C(x, 0, k * 0.2, 'solid', 0));
    out.push(
      RC(0, -d / 2 + k * 0.5, Math.min(w * 0.3, k * 5), k * 0.5, 'mid', k * 0.2, TH),
      RC(0, d / 2 - k * 0.5, Math.min(w * 0.3, k * 5), k * 0.5, 'mid', k * 0.2, TH),
    );
    return out;
  },
  true,
);
def('casterDolly', ['dolly'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [fr(w, d, 'soft', s * 0.05), R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.8, 'bg', 0, TH)];
  for (let i = 0; i < 4; i++)
    for (const k of [-1, 1])
      out.push(L(k * w * 0.4, -d * 0.4 + (d * 0.8 * (i + 0.5)) / 4, 0, -d * 0.4 + (d * 0.8 * (i + 0.5)) / 4, 0));
  out.push(L(-w * 0.4, -d * 0.4, w * 0.4, d * 0.4, TH * 0.6), L(w * 0.4, -d * 0.4, -w * 0.4, d * 0.4, TH * 0.6));
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      out.push(
        C(sx * (w / 2 - s * 0.1), sy * (d / 2 - s * 0.1), s * 0.09, 'mid', TH),
        C(sx * (w / 2 - s * 0.1), sy * (d / 2 - s * 0.1), s * 0.03, 'solid', 0),
      );
  out.push(PL([-w * 0.44, -d / 2, -w * 0.44, -d / 2 - 0, w * 0.44, -d / 2], 2.2));
  return out;
});
def('euroPallet', ['pallet'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'soft', 0, TH)];
  const n = 5;
  const bh = (d * 0.8) / n;
  for (let i = 0; i < n; i++)
    out.push(
      RC(
        0,
        -d * 0.4 + bh * (i + 0.5) + (i * d * 0.2) / (n - 1) - ((i * d * 0.2) / (n - 1)) * 0,
        w,
        bh * 0.9,
        'bg',
        0,
        TH,
      ),
    );
  for (const sx of [-1, 0, 1]) out.push(RC(sx * w * 0.42, 0, w * 0.1, d, 'none', 0, TH * 0.7));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push(C(sx * w * 0.42, sy * d * 0.43, d * 0.025, 'solid', 0));
  return out;
});

// ---- zone: area tratteggiata con simbolo fisico di ciò che contiene
function zoneBase(w: number, d: number): Prim[] {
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
}
const zoneDef = (id: string, name: string, icon: (w: number, d: number, s: number) => Prim[]) =>
  def(name, [id], (w, d) => [...zoneBase(w, d), ...icon(w, d, Math.min(w, d))]);
const tbl = (x: number, y: number, r: number): Prim[] => [
  C(x, y, r, 'bg', TH),
  ...[0, 1, 2, 3].map((i) =>
    C(x + Math.cos((i * Math.PI) / 2) * r * 1.45, y + Math.sin((i * Math.PI) / 2) * r * 1.45, r * 0.4, 'mid', TH),
  ),
];
zoneDef('zone-dressing-room', 'zoneDressingRoom', (w, d, s) => [
  L(-w * 0.34, -d * 0.3, w * 0.34, -d * 0.3, 2),
  ...lin(-w * 0.3, w * 0.3, 7).map((x) =>
    PL([x, -d * 0.3, x - s * 0.04, -d * 0.18, x + s * 0.04, -d * 0.18, x, -d * 0.3], TH),
  ),
  R(-w * 0.36, d * 0.12, w * 0.72, d * 0.08, 'bg', 0, TH),
  ...lin(-w * 0.28, w * 0.28, 4).map((x) => C(x, d * 0.16, s * 0.025, 'solid', 0)),
  RC(-w * 0.28, d * 0.34, s * 0.18, s * 0.18, 'mid', s * 0.04, TH),
  RC(w * 0.28, d * 0.34, s * 0.18, s * 0.18, 'mid', s * 0.04, TH),
]);
zoneDef('zone-load-in', 'zoneLoadIn', (w, d, s) => [
  ...lin(-w * 0.34, w * 0.34, 3).map((x) => R(x - w * 0.1, -d * 0.42, w * 0.2, d * 0.06, 'strong', 0, 0)),
  P(
    [
      -s * 0.08,
      -d * 0.25,
      s * 0.08,
      -d * 0.25,
      s * 0.08,
      d * 0.1,
      s * 0.2,
      d * 0.1,
      0,
      d * 0.32,
      -s * 0.2,
      d * 0.1,
      -s * 0.08,
      d * 0.1,
    ],
    'mid',
    true,
    TH,
  ),
  ...lin(-w * 0.34, w * 0.34, 3).map((x) => RC(x, d * 0.4, w * 0.16, d * 0.05, 'none', 0, TH)),
]);
zoneDef('zone-foh-zone', 'zoneFohArea', (w, d, s) => [
  R(-w * 0.34, -d * 0.12, w * 0.68, d * 0.34, 'mid', s * 0.03, TH),
  ...cells(-w * 0.3, w * 0.3, 10).map((x) => L(x, -d * 0.06, x, d * 0.16, TH)),
  RC(-w * 0.2, d * 0.36, s * 0.14, s * 0.14, 'bg', s * 0.04, TH),
  RC(w * 0.2, d * 0.36, s * 0.14, s * 0.14, 'bg', s * 0.04, TH),
  R(-w * 0.34, -d * 0.4, w * 0.68, d * 0.12, 'bg', 0, TH),
  ...[0.8, 1.6].map((k) => L(-w * 0.34 * k * 0.5, -d * 0.28, -w * 0.34 * k * 0.5, -d * 0.4, 0)),
]);
zoneDef('zone-catering', 'zoneCatering', (w, d, s) => [
  ...[
    [-0.26, -0.16],
    [0.26, -0.16],
    [-0.26, 0.2],
    [0.26, 0.2],
    [0, 0.02],
  ]
    .map(([x, y]) => tbl(x * w, y * d, s * 0.075))
    .flat(),
]);
zoneDef('zone-production-office', 'zoneProductionOffice', (w, d, s) => [
  R(-w * 0.34, -d * 0.34, w * 0.5, d * 0.22, 'mid', 0, TH),
  R(-w * 0.2, -d * 0.3, w * 0.2, d * 0.12, 'bg', 0, TH),
  C(-w * 0.1, d * 0.0, s * 0.09, 'bg', TH),
  R(w * 0.22, -d * 0.4, w * 0.14, d * 0.7, 'soft', 0, TH),
  ...cells(-d * 0.38, d * 0.26, 4).map((y) => L(w * 0.22, y, w * 0.36, y, TH)),
  RC(0, d * 0.3, w * 0.5, d * 0.1, 'mid', 0, TH),
]);
zoneDef('zone-backstage', 'zoneBackstage', (w, d, s) => [
  ...lin(-w * 0.36, w * 0.36, 9).map((x, i) =>
    P([x - w * 0.04, -d * 0.44, x + w * 0.04, -d * 0.44, x, -d * 0.36].slice(0, 6), i % 2 ? 'strong' : 'mid', true, 0),
  ),
  RC(-w * 0.2, d * 0.1, w * 0.3, d * 0.16, 'mid', s * 0.04, TH),
  RC(w * 0.2, d * 0.12, w * 0.1, d * 0.34, 'bg', 0, TH),
  RC(w * 0.2, -d * 0.2, s * 0.14, s * 0.14, 'mid', s * 0.04, TH),
]);
zoneDef('zone-storage', 'zoneStorage', (w, d, s) => [
  ...[
    [-0.24, -0.2, 0.34, 0.26],
    [0.2, -0.2, 0.3, 0.26],
    [-0.2, 0.1, 0.26, 0.2],
    [0.14, 0.1, 0.3, 0.2],
    [0.34, 0.3, 0.2, 0.14],
  ].flatMap(([x, y, a, b]) => [
    RC(x * w, y * d, a * w, b * d, 'bg', 0, TH),
    L(x * w - a * w * 0.5, y * d, x * w + a * w * 0.5, y * d, TH * 0.6),
    RC(x * w - a * w * 0.5 + s * 0.03, y * d - b * d * 0.5 + s * 0.03, s * 0.04, s * 0.04, 'strong', 0, 0),
  ]),
]);
zoneDef('zone-merch', 'zoneMerch', (w, d, s) => [
  R(-w * 0.4, d * 0.04, w * 0.8, d * 0.2, 'mid', 0, TH),
  ...cells(-w * 0.36, w * 0.36, 6).map((x) => R(x - w * 0.04, d * 0.08, w * 0.08, d * 0.1, 'bg', 0, TH)),
  R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.1, 'strong', 0, 0),
  ...cells(-w * 0.36, w * 0.36, 7).map((x) =>
    PL([x, -d * 0.3, x - w * 0.03, -d * 0.12, x + w * 0.03, -d * 0.12, x, -d * 0.3], TH),
  ),
  C(0, d * 0.36, s * 0.07, 'bg', TH),
]);
zoneDef('zone-bar', 'zoneBar', (w, d, s) => [
  R(-w * 0.4, -d * 0.36, w * 0.8, d * 0.2, 'mid', s * 0.04, TH),
  R(-w * 0.4, -d * 0.44, w * 0.8, d * 0.06, 'strong', 0, 0),
  ...cells(-w * 0.34, w * 0.34, 6).map((x) => C(x, d * 0.04, s * 0.07, 'bg', TH)),
  ...cells(-w * 0.34, w * 0.34, 6).map((x) => C(x, d * 0.04, s * 0.025, 'solid', 0)),
  ...[-0.2, 0.2].map((x) => tbl(x * w, d * 0.3, s * 0.06)).flat(),
]);
zoneDef('zone-toilets', 'zoneToilets', (w, d, s) => [
  ...cells(-w * 0.44, w * 0.44, 4).flatMap((x) => [
    R(x - (w * 0.88) / 8 + 0.02, -d * 0.42, (w * 0.88) / 4 - 0.04, d * 0.84, 'bg', 0, TH),
    RC(x, -d * 0.1, s * 0.12, s * 0.16, 'mid', s * 0.05, TH),
    L(x - (w * 0.88) / 8 + 0.02, d * 0.34, x + (w * 0.88) / 8 - 0.04, d * 0.2, TH),
  ]),
]);
zoneDef('zone-parking', 'zoneParking', (w, d, s) => [
  ...lin(-w * 0.44, w * 0.44, 5).map((x) => L(x, -d * 0.1, x, d * 0.44, 1.4)),
  L(-w * 0.44, -d * 0.1, w * 0.44, -d * 0.1, 1.4),
  ...cells(-w * 0.44, w * 0.44, 4)
    .slice(0, 2)
    .map((x) => RC(x, d * 0.18, s * 0.1, s * 0.22, 'mid', s * 0.03, TH)),
  P([w * 0.2, -d * 0.34, w * 0.4, -d * 0.34, w * 0.3, -d * 0.2], 'mid', true, TH),
]);
zoneDef('zone-press', 'zonePress', (w, d, s) => [
  R(-w * 0.2, -d * 0.4, w * 0.4, d * 0.14, 'mid', 0, TH),
  ...cells(-w * 0.38, w * 0.38, 5).flatMap((x) => [
    RC(x, d * 0.0, s * 0.11, s * 0.11, 'bg', s * 0.03, TH),
    RC(x, d * 0.22, s * 0.11, s * 0.11, 'bg', s * 0.03, TH),
  ]),
  RC(w * 0.34, -d * 0.34, s * 0.12, s * 0.12, 'strong', 0, TH),
  C(w * 0.34, -d * 0.34, s * 0.04, 'bg', 0),
]);
zoneDef('zone-guest', 'zoneGuest', (w, d, s) => [
  R(-w * 0.3, -d * 0.4, w * 0.6, d * 0.2, 'mid', d * 0.05, TH),
  R(-w * 0.3, -d * 0.32, w * 0.6, d * 0.12, 'bg', d * 0.03, TH),
  RC(0, d * 0.06, w * 0.24, d * 0.16, 'bg', 0, TH),
  RC(-w * 0.3, d * 0.06, s * 0.14, s * 0.14, 'mid', s * 0.04, TH),
  RC(w * 0.3, d * 0.06, s * 0.14, s * 0.14, 'mid', s * 0.04, TH),
  RC(0, d * 0.36, w * 0.5, d * 0.08, 'mid', s * 0.02, TH),
]);
zoneDef('zone-quick-change', 'zoneQuickChange', (w, d, s) => [
  ...cells(-w * 0.4, w * 0.4, 6).map((x, i) =>
    PL([x - w * 0.06, -d * 0.4, x, -d * 0.3, x + w * 0.06, -d * 0.4], i % 2 ? 1 : TH),
  ),
  R(-w * 0.4, -d * 0.4, w * 0.8, d * 0.06, 'strong', 0, 0),
  R(-w * 0.4, d * 0.28, w * 0.8, d * 0.06, 'bg', 0, TH),
  L(-w * 0.36, d * 0.04, w * 0.36, d * 0.04, 1.6),
  ...lin(-w * 0.3, w * 0.3, 5).map((x) =>
    PL([x, d * 0.04, x - s * 0.04, d * 0.16, x + s * 0.04, d * 0.16, x, d * 0.04], TH),
  ),
]);
zoneDef('zone-ticket', 'zoneTicket', (w, d, s) => [
  R(-w * 0.4, -d * 0.36, w * 0.8, d * 0.6, 'mid', 0, TH),
  R(-w * 0.34, -d * 0.18, w * 0.68, d * 0.14, 'bg', 0, TH),
  ...cells(-w * 0.34, w * 0.34, 4).map((x) => C(x, d * 0.0 + d * 0.12, s * 0.05, 'strong', 0)),
  ...lin(-w * 0.2, w * 0.2, 3).map((x) => C(x, d * 0.38, s * 0.04, 'mid', TH)),
]);

// =================================================================== ANNOTAZIONI
def('areaHighlight', ['note-zone'], (w, d) => {
  const out = zoneBase(w, d);
  const n = Math.max(4, Math.round(w / 0.5));
  for (const x of cells(-w / 2, w / 2, n)) out.push(L(x - d * 0.15, d * 0.35, x + d * 0.15, -d * 0.35, TH * 0.6));
  return out;
});
def('noteText', ['note-text'], (w, d) => {
  const out: Prim[] = [{ t: 'rect', x: -w / 2, y: -d / 2, w, h: d, f: 'bg', dash: false, sw: TH }];
  for (const y of cells(-d * 0.3, d * 0.3, 3))
    out.push(RC(-w * (y > d * 0.2 ? 0.1 : 0), y, w * (y > d * 0.2 ? 0.5 : 0.84), d * 0.07, 'mid', d * 0.035, 0));
  out.push(C(-w / 2 + d * 0.12, -d / 2 + d * 0.12, d * 0.05, 'solid', 0));
  return out;
});
def('noteArrow', ['note-arrow'], (w, d) => [
  P(
    [
      -w / 2,
      -d * 0.18,
      w / 2 - d * 1.1,
      -d * 0.18,
      w / 2 - d * 1.1,
      -d / 2,
      w / 2,
      0,
      w / 2 - d * 1.1,
      d / 2,
      w / 2 - d * 1.1,
      d * 0.18,
      -w / 2,
      d * 0.18,
    ],
    'mid',
    true,
    1,
  ),
  L(-w / 2 + d * 0.3, 0, w / 2 - d * 1.2, 0, TH),
]);
def('noteCallout', ['note-callout'], (w, d) => {
  const out: Prim[] = [
    P(
      [
        -w / 2,
        -d / 2,
        w / 2,
        -d / 2,
        w / 2,
        d * 0.14,
        -w * 0.1,
        d * 0.14,
        -w * 0.3,
        d / 2,
        -w * 0.3,
        d * 0.14,
        -w / 2,
        d * 0.14,
      ],
      'bg',
      true,
      1,
    ),
  ];
  for (const y of cells(-d * 0.38, d * 0.04, 3)) out.push(RC(0, y, w * 0.8, d * 0.06, 'mid', d * 0.03, 0));
  return out;
});
def('noteDimension', ['note-dimension'], (w, d) => [
  L(-w / 2, 0, w / 2, 0, 1.2),
  L(-w / 2, -d / 2, -w / 2, d / 2, 1.2),
  L(w / 2, -d / 2, w / 2, d / 2, 1.2),
  P([-w / 2, 0, -w / 2 + d * 0.7, -d * 0.22, -w / 2 + d * 0.7, d * 0.22], 'solid', true, 0),
  P([w / 2, 0, w / 2 - d * 0.7, -d * 0.22, w / 2 - d * 0.7, d * 0.22], 'solid', true, 0),
  RC(0, 0, w * 0.2, d * 0.5, 'bg', 0, TH),
]);
def('noteLegend', ['note-legend'], (w, d) => {
  const out: Prim[] = [fr(w, d, 'bg', 0, 1), R(-w / 2, -d / 2, w, d * 0.16, 'mid', 0, TH)];
  for (const y of cells(-d * 0.26, d * 0.44, 5))
    out.push(
      RC(-w * 0.34, y, w * 0.1, d * 0.09, 'mid', 0, TH),
      RC(w * 0.06, y, w * 0.5, d * 0.05, 'soft', d * 0.025, 0),
    );
  return out;
});
def('noteAudience', ['note-audience'], (w, d) => {
  const out: Prim[] = [
    P(
      [
        -w / 2,
        -d * 0.2,
        w * 0.25 - 0,
        -d * 0.2,
        w * 0.25,
        -d / 2,
        w / 2,
        0,
        w * 0.25,
        d / 2,
        w * 0.25,
        d * 0.2,
        -w / 2,
        d * 0.2,
      ],
      'bg',
      true,
      1,
    ),
  ];
  for (const x of cells(-w * 0.44, w * 0.2, 7)) out.push(C(x, 0, d * 0.09, 'mid', TH));
  return out;
});
def('noteNorth', ['note-north'], (w, d) => {
  const s = Math.min(w, d);
  const out: Prim[] = [C(0, 0, s * 0.48, 'bg', 1), C(0, 0, s * 0.4, 'none', TH)];
  out.push(
    P([0, -s * 0.44, s * 0.14, 0, -s * 0.14, 0], 'solid', true, 0),
    P([0, s * 0.44, s * 0.14, 0, -s * 0.14, 0], 'bg', true, TH),
  );
  out.push(L(-s * 0.3, 0, s * 0.3, 0, TH));
  return out;
});
