/**
 * Simboli dei modelli di marca, caricati a richiesta insieme al catalogo dei
 * modelli (vedi loadModels.ts) per non pesare sul primo caricamento.
 */
import { arc, C, E, knob, L, P, PL, port, qbez, R, RC, TH, type Fill, type GlyphFn, type Prim } from './glyphKit';

/** gruppi di modelli che sono lo stesso oggetto in misure diverse (vedi symbols/) */
export const MODEL_VARIANTS: string[][] = [];

/**
 * Simbolo 2D di ogni modello (sagoma propria). Il campo glyph in models.ts resta il
 * simbolo di famiglia, usato dalla vista 3D per scegliere il modello.
 */
export const MODEL_SYMBOLS: Record<string, string> = {
  'm-adamson-m15': 'mdlAdamsonM15',
  'm-ampeg-pf-115he': 'mdlPF115HE',
  'm-ampeg-svt-810e': 'mdlSVT810E',
  'm-ampeg-svt-cl': 'mdlSVTCL',
  'm-audio-technica-3000-atw-r3210': 'mdlATWR3210',
  'm-clair-brothers-12am': 'mdlClair12AM',
  'm-d-b-m2': 'mdlDbM2',
  'm-d-b-m4': 'mdlDbM4',
  'm-d-b-m4-b22-sub': 'mdlM4B22',
  'm-d-b-m6': 'mdlDbM6',
  'm-d-b-max2': 'mdlDbMAX2',
  'm-d-b-v8-2-v-sub': 'mdlV8VSub',
  'm-darkglass-microtubes-900': 'mdlMicrotubes900',
  'm-fender-bassman-59': 'mdlBassman59',
  'm-fender-deluxe-reverb': 'mdlDeluxeReverb',
  'm-fender-hot-rod-deluxe': 'mdlHotRodDeluxe',
  'm-fender-jaguar': 'gtrJaguar',
  'm-fender-jazz-bass': 'bassJ',
  'm-fender-jazzmaster': 'gtrOffset',
  'm-fender-precision-bass': 'bassP',
  'm-fender-stratocaster': 'gtrStrat',
  'm-fender-telecaster': 'gtrTele',
  'm-fender-twin-reverb': 'mdlTwinReverb',
  'm-fractal-audio-fm9': 'mdlFM9',
  'm-gibson-es-335': 'gtrES335',
  'm-gibson-explorer': 'gtrExplorer',
  'm-gibson-flying-v': 'gtrFlyingV',
  'm-gibson-j-200': 'gtrJumbo',
  'm-gibson-j-45': 'gtrGibsonJ45',
  'm-gibson-les-paul': 'gtrLesPaul',
  'm-gibson-sg': 'gtrSG',
  'm-gretsch-6120': 'gtrGretsch6120',
  'm-h-fner-500-1': 'bassViolin',
  'm-ibanez-rg': 'gtrIbanezRG',
  'm-kemper-profiler-stage': 'mdlKemperStage',
  'm-l-acoustics-115xt-hiq': 'mdl115XTHiQ',
  'm-l-acoustics-a15-ks21': 'mdlA15KS21',
  'm-l-acoustics-arcs-wide-ks28': 'mdlArcsKS28',
  'm-l-acoustics-x12': 'mdlX12',
  'm-l-acoustics-x12-ks21': 'mdlX12KS21',
  'm-l-acoustics-x15-hiq': 'mdlX15HiQ',
  'm-l-acoustics-x15-hiq-sb18': 'mdlX15SB18',
  'm-lectrosonics-ssm': 'mdlLectroSSM',
  'm-lectrosonics-venue-2': 'mdlVenue2',
  'm-line-6-helix-floor': 'mdlHelixFloor',
  'm-marshall-1960a': 'mdl1960A',
  'm-marshall-jcm800-2203': 'mdlJCM800',
  'm-marshall-jvm410h': 'mdlJVM410H',
  'm-martin-audio-le200': 'mdlLE200',
  'm-martin-d-28': 'gtrDread',
  'm-mesa-boogie-dual-rectifier': 'mdlDualRectifier',
  'm-mesa-boogie-rectifier-4-12': 'mdlRect412',
  'm-meyer-sound-mica-700-hp': 'mdlMicaHP700',
  'm-meyer-sound-mjf-210': 'mdlMJF210',
  'm-meyer-sound-mjf-212a': 'mdlMJF212A',
  'm-music-man-stingray': 'bassStingray',
  'm-neural-dsp-quad-cortex': 'mdlQuadCortex',
  'm-orange-ppc412': 'mdlPPC412',
  'm-orange-rockerverb-50': 'mdlRockerverb',
  'm-prs-custom-24': 'gtrPRS24',
  'm-rcf-tt25-cxa': 'mdlRcfTT25',
  'm-rf-venue-diversity-fin': 'mdlDiversityFin',
  'm-rickenbacker-4003': 'bassRick',
  'm-roland-jc-120': 'mdlJC120',
  'm-sennheiser-a-2003': 'antPaddle',
  'm-sennheiser-a-5000-cp': 'mdlA5000CP',
  'm-sennheiser-ac-3200-ii': 'mdlAC3200',
  'm-sennheiser-ad-3700': 'mdlAD3700',
  'm-sennheiser-asa-214': 'mdlASA214',
  'm-sennheiser-ek-2050-iem': 'mdlEK2050',
  'm-sennheiser-ek-iem-g4': 'mdlEKIEMG4',
  'm-sennheiser-em-300-500-g4': 'mdlEM300G4',
  'm-sennheiser-em-6000': 'mdlEM6000',
  'm-sennheiser-em-9046': 'mdlEM9046',
  'm-sennheiser-ew-d-em': 'mdlEWDEM',
  'm-sennheiser-ew-dx-asa-1': 'mdlEWDXASA1',
  'm-sennheiser-ew-dx-em-2': 'mdlEWDXEM2',
  'm-sennheiser-ew-dx-em-4-dante': 'mdlEWDXEM4',
  'm-sennheiser-ew-dx-sk': 'mdlEWDXSK',
  'm-sennheiser-ew-dx-skm-mmd-935': 'mdlEWDXSKM935',
  'm-sennheiser-sk-500-g4': 'mdlSK500G4',
  'm-sennheiser-sk-6000': 'mdlSK6000',
  'm-sennheiser-skm-500-g4-e965': 'mdlSKM500e965',
  'm-sennheiser-skm-6000-md-9235': 'mdlSKM6000MD9235',
  'm-sennheiser-skm-6000-mmk-965': 'mdlSKM6000MMK965',
  'm-sennheiser-sr-2050-iem': 'mdlSR2050',
  'm-sennheiser-sr-iem-g4': 'mdlSRIEMG4',
  'm-shure-ad2-ksm8': 'mdlAD2KSM8',
  'm-shure-axient-ad1': 'mdlAD1',
  'm-shure-axient-ad4d': 'mdlAD4D',
  'm-shure-axient-ad4q': 'mdlAD4Q',
  'm-shure-axient-axt630': 'mdlAXT630',
  'm-shure-ha-8089': 'mdlHA8089',
  'm-shure-pa821b': 'mdlPA821B',
  'm-shure-psm-1000-p10r': 'mdlP10R',
  'm-shure-psm-1000-p10t': 'mdlP10T',
  'm-shure-psm-300-p3t': 'mdlP3T',
  'm-shure-psm-900-p9ra': 'mdlP9RA',
  'm-shure-psm-900-p9t': 'mdlP9T',
  'm-shure-qlxd2-sm58': 'mdlQLXD2SM58',
  'm-shure-qlxd4': 'mdlQLXD4',
  'm-shure-slxd2-beta-58a': 'mdlSLXD2Beta58',
  'm-shure-slxd4': 'mdlSLXD4',
  'm-shure-slxd4d': 'mdlSLXD4D',
  'm-shure-ua845': 'mdlUA845',
  'm-shure-ua860swb': 'antOmni',
  'm-shure-ua874': 'antFin',
  'm-shure-ulxd1': 'mdlULXD1',
  'm-shure-ulxd2-beta-58a': 'mdlULXD2Beta58',
  'm-shure-ulxd2-ksm9': 'mdlULXD2KSM9',
  'm-shure-ulxd2-sm58': 'mdlULXD2SM58',
  'm-shure-ulxd4': 'mdlULXD4',
  'm-shure-ulxd4d': 'mdlULXD4D',
  'm-shure-ulxd4q': 'mdlULXD4Q',
  'm-taylor-814ce': 'gtrTaylorGA',
  'm-vox-ac30': 'mdlAC30',
  'm-wisycom-mrk980': 'mdlMRK980',
  'm-wisycom-mtk982': 'mdlMTK982',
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

const JAGUAR = [
  0.14, 0.1, 0.28, 0.12, 0.42, 0.06, 0.58, 0.07, 0.74, 0.16, 0.7, 0.27, 0.94, 0.4, 0.86, 0.49, 0.4, 0.51, -0.3, 0.49,
  -0.9, 0.44, -0.96, 0.32, -0.8, 0.22, -0.86, 0.08, -0.7, 0.0, -0.48, 0.02, -0.3, 0.12, -0.14, 0.1,
];
const GRETSCH = [
  0.12, 0.1, 0.36, 0.03, 0.66, 0.03, 0.88, 0.13, 0.84, 0.27, 1.0, 0.4, 0.92, 0.5, 0.5, 0.545, 0, 0.55, -0.5, 0.545,
  -0.92, 0.5, -1.0, 0.4, -0.86, 0.27, -0.9, 0.16, -0.66, 0.1, -0.38, 0.0, -0.3, 0.06, -0.14, 0.1,
];
const PRS = [
  0.14, 0.1, 0.3, 0.12, 0.48, 0.02, 0.64, 0.03, 0.74, 0.14, 0.7, 0.26, 0.94, 0.38, 0.86, 0.48, 0.5, 0.52, 0, 0.525,
  -0.5, 0.52, -0.86, 0.48, -0.94, 0.38, -0.74, 0.24, -0.8, 0.1, -0.66, -0.03, -0.5, -0.02, -0.3, 0.1, -0.14, 0.1,
];
const RG = [
  0.14, 0.1, 0.3, 0.12, 0.46, -0.02, 0.58, -0.08, 0.64, 0.04, 0.6, 0.18, 0.88, 0.34, 0.82, 0.47, 0.46, 0.51, 0, 0.515,
  -0.46, 0.51, -0.84, 0.47, -0.92, 0.34, -0.72, 0.2, -0.86, 0.0, -0.82, -0.15, -0.62, -0.06, -0.36, 0.08, -0.14, 0.1,
];
const TAYLORGA = [
  0.12, 0.02, 0.5, 0.03, 0.74, 0.1, 0.8, 0.2, 0.62, 0.28, 0.92, 0.38, 0.96, 0.46, 0.72, 0.53, 0, 0.54, -0.72, 0.53,
  -0.96, 0.46, -0.92, 0.38, -0.62, 0.28, -0.76, 0.2, -0.66, 0.15, -0.42, 0.1, -0.3, 0.02, -0.12, 0.02,
];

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

  // chitarre che prima condividevano la sagoma
  gtrJaguar: gtrModel(
    JAGUAR,
    (w, d, s) => [
      // piastre cromate dei circuiti sulle due corna
      RC(-w * 0.28, d * 0.12, w * 0.2, d * 0.05, 'mid', s * 0.02, 1),
      C(-w * 0.34, d * 0.12, s * 0.035, 'solid', 0),
      C(-w * 0.22, d * 0.12, s * 0.035, 'solid', 0),
      RC(w * 0.28, d * 0.39, w * 0.18, d * 0.045, 'mid', s * 0.02, 1),
      RC(w * 0.24, d * 0.39, w * 0.035, d * 0.025, 'solid', 0, 0),
      RC(w * 0.32, d * 0.39, w * 0.035, d * 0.025, 'solid', 0, 0),
      // single coil stretti con artigli ai lati
      RC(0, d * 0.2, w * 0.3, d * 0.022, 'strong', 0, 0),
      RC(-w * 0.17, d * 0.2, w * 0.04, d * 0.04, 'strong', 0, 0),
      RC(w * 0.17, d * 0.2, w * 0.04, d * 0.04, 'strong', 0, 0),
      RC(0, d * 0.3, w * 0.3, d * 0.022, 'strong', 0, 0),
      RC(-w * 0.17, d * 0.3, w * 0.04, d * 0.04, 'strong', 0, 0),
      RC(w * 0.17, d * 0.3, w * 0.04, d * 0.04, 'strong', 0, 0),
      RC(0, d * 0.37, w * 0.24, d * 0.02, 'mid', 0, 1),
      // tremolo con leva
      RC(-w * 0.02, d * 0.44, w * 0.26, d * 0.035, 'mid', s * 0.02, 1),
      L(w * 0.1, d * 0.44, w * 0.2, d * 0.32, 1.6),
      knob(w * 0.22, d * 0.46, s * 0.04),
      knob(w * 0.32, d * 0.45, s * 0.04),
    ],
    'inline6',
  ),
  gtrGretsch6120: gtrModel(
    GRETSCH,
    (w, d, s) => [
      fHole(-w * 0.36, d * 0.24, d * 0.14, -1),
      fHole(w * 0.36, d * 0.24, d * 0.14, 1),
      // due humbucker a lamelle
      RC(0, d * 0.17, w * 0.26, d * 0.045, 'strong', d * 0.01, 0),
      L(-w * 0.1, d * 0.17, w * 0.1, d * 0.17, 1),
      RC(0, d * 0.28, w * 0.26, d * 0.045, 'strong', d * 0.01, 0),
      L(-w * 0.1, d * 0.28, w * 0.1, d * 0.28, 1),
      // ponte a barra e Bigsby con leva
      RC(0, d * 0.35, w * 0.2, d * 0.018, 'solid', 0, 0),
      RC(0, d * 0.45, w * 0.42, d * 0.05, 'mid', s * 0.04, 1),
      C(0, d * 0.45, s * 0.05, 'strong', 0),
      PL([w * 0.18, d * 0.44, w * 0.34, d * 0.38, w * 0.42, d * 0.3], 2),
      C(w * 0.42, d * 0.3, s * 0.03, 'solid', 0),
      knob(-w * 0.3, d * 0.4, s * 0.04),
      knob(-w * 0.36, d * 0.46, s * 0.04),
      knob(w * 0.36, d * 0.18, s * 0.04),
      knob(-w * 0.24, d * 0.47, s * 0.04),
    ],
    '3x3',
    false,
    0.08,
    0.11,
  ),
  gtrPRS24: gtrModel(
    PRS,
    (w, d, s) => [
      humbucker(0, d * 0.21, w * 0.28, d * 0.045),
      humbucker(0, d * 0.32, w * 0.28, d * 0.045),
      RC(0, d * 0.4, w * 0.28, d * 0.03, 'mid', s * 0.01, 1),
      // intarsi a uccello sulla tastiera
      ...[-0.26, -0.18, -0.1, -0.02, 0.06].map((k) => C(0, d * k, s * 0.03, 'bg', 0)),
      knob(w * 0.26, d * 0.34, s * 0.05),
      knob(w * 0.32, d * 0.41, s * 0.05),
      RC(w * 0.16, d * 0.44, w * 0.03, d * 0.05, 'solid', 0, 0),
    ],
    '3x3',
  ),
  gtrIbanezRG: gtrModel(
    RG,
    (w, d, s) => [
      humbucker(0, d * 0.19, w * 0.28, d * 0.045),
      single(0, d * 0.26, w * 0.26, d * 0.025),
      humbucker(0, d * 0.33, w * 0.28, d * 0.045),
      // ponte flottante con micro-accordatori e capotasto bloccante
      RC(0, d * 0.41, w * 0.32, d * 0.045, 'mid', s * 0.02, 1),
      ...[-0.12, -0.07, -0.02, 0.03, 0.08, 0.13].map((k) => C(w * k, d * 0.445, s * 0.018, 'solid', 0)),
      RC(0, -d * 0.32, w * 0.16, d * 0.02, 'solid', 0, 0),
      L(w * 0.12, d * 0.4, w * 0.4, d * 0.32, 1.6),
      knob(w * 0.26, d * 0.38, s * 0.04),
      knob(w * 0.3, d * 0.44, s * 0.04),
      RC(w * 0.32, d * 0.3, w * 0.03, d * 0.05, 'solid', 0, 0),
    ],
    'inline6',
    true,
  ),
  gtrTaylorGA: gtrModel(
    TAYLORGA,
    (w, d, s) => [
      C(0, d * 0.14, s * 0.14, 'strong', TH),
      C(0, d * 0.14, s * 0.18, 'none', 1),
      // battipenna stretto e affusolato
      P(smoothBody([0.3, 0.1, 0.48, 0.16, 0.5, 0.3, 0.4, 0.26, 0.32, 0.18], w, d), 'mid', true, TH),
      // ponte senza pin
      RC(0, d * 0.38, w * 0.4, d * 0.04, 'strong', d * 0.02, 0),
      RC(0, d * 0.38, w * 0.26, d * 0.01, 'bg', 0, 0),
      // smusso del poggiabraccio sulla fascia bassa
      PL(qbez(-w * 0.42, d * 0.32, -w * 0.38, d * 0.46, -w * 0.16, d * 0.5, 8), 1.4),
    ],
    '3x3',
    false,
    0.02,
    0.11,
  ),
  gtrGibsonJ45: gtrModel(
    ROUNDSH,
    (w, d, s) => [
      C(0, d * 0.16, s * 0.15, 'strong', TH),
      C(0, d * 0.16, s * 0.19, 'none', TH * 0.6),
      // battipenna a lacrima
      P(smoothBody([0.36, 0.06, 0.56, 0.16, 0.66, 0.32, 0.54, 0.42, 0.38, 0.32, 0.3, 0.16], w, d), 'strong', true, 0),
      // ponte a pancia
      E(0, d * 0.405, w * 0.12, d * 0.03, 'strong', 0),
      RC(0, d * 0.39, w * 0.44, d * 0.035, 'strong', d * 0.01, 0),
      RC(0, d * 0.385, w * 0.28, d * 0.008, 'bg', 0, 0),
    ],
    '3x3',
    false,
    0.02,
    0.11,
  ),

  // ------------------------------------------------ radio e in-ear in rack (frontale verso +y)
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
};

// ================================================================== aiuti comuni dei modelli
/** n centri di celle uguali che dividono [a,b] */
function xs(a: number, b: number, n: number): number[] {
  return Array.from({ length: Math.max(1, n) }, (_, i) => a + ((b - a) * (i + 0.5)) / Math.max(1, n));
}
/** fila di cerchi pieni (manopole viste dall'alto) */
function dots(x0: number, x1: number, y: number, n: number, r: number, f: Fill = 'solid'): Prim[] {
  return xs(x0, x1, n).map((x) => C(x, y, r, f, 0));
}
/** tratteggio diagonale in un rettangolo (tweed, lamiera) */
function hatch(x: number, y: number, w: number, h: number, step: number, sw = 1, both = false): Prim[] {
  const out: Prim[] = [];
  const n = Math.max(2, Math.floor((w + h) / step));
  for (let i = 1; i < n; i++) {
    const t = i * step;
    // segmento della retta x' + y' = t ritagliato nel rettangolo
    const ax = Math.min(t, w);
    const ay = t - ax;
    const by = Math.min(t, h);
    const bx = t - by;
    if (ay > h || bx > w) continue;
    out.push(L(x + ax, y + ay, x + bx, y + by, sw));
    if (both) out.push(L(x + w - ax, y + ay, x + w - bx, y + by, sw));
  }
  return out;
}
/** maniglia a cinghia sul coperchio */
function strapH(cx: number, cy: number, len: number, th: number, caps = 1.6): Prim[] {
  return [
    RC(cx, cy, len, th, 'strong', th / 2, 0),
    RC(cx - len / 2, cy, th * caps, th * 1.8, 'solid', th * 0.3, 0),
    RC(cx + len / 2, cy, th * caps, th * 1.8, 'solid', th * 0.3, 0),
  ];
}
/** maniglie incassate sui fianchi */
function sideCupsM(w: number, cy: number, len: number, th: number): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - th * 0.8);
    out.push(RC(x, cy, th * 1.5, len, 'strong', th * 0.4, 0), RC(x, cy, th * 0.5, len * 0.7, 'bg', th * 0.2, 0));
  }
  return out;
}
/** paraspigoli */
function cornersM(w: number, d: number, c: number, rows: number[] = [-1, 1]): Prim[] {
  const out: Prim[] = [];
  for (const sx of [-1, 1])
    for (const sy of rows) out.push(RC(sx * (w / 2 - c / 2), sy * (d / 2 - c / 2), c, c, 'solid', c * 0.25, 0));
  return out;
}

// ================================================================== combo (fronte/griglia verso +y)
interface ComboM {
  band: number;
  cones: number;
  grille?: 'cloth' | 'diamond' | 'frame';
  /** pannello comandi frontale in alto (Fender blackface): n manopole, due canali */
  front?: number;
  two?: boolean;
  /** pannello cromato sul coperchio, verso il retro */
  top?: number;
  handle: 'strap' | 'leather' | 'vox' | 'side';
  tilt?: boolean;
  tweed?: boolean;
  corners?: 'metal' | 'round' | 'none';
}
function comboM(o: ComboM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const rx = o.corners === 'round' ? s * 0.16 : s * 0.04;
    const bh = d * o.band;
    const fy = d / 2 - bh;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', rx)];
    if (o.tweed) out.push(...hatch(-w / 2 + s * 0.05, -d / 2 + s * 0.05, w - s * 0.1, fy + d / 2 - s * 0.08, s * 0.09));
    // griglia
    out.push(R(-w / 2 + s * 0.02, fy, w - s * 0.04, bh - s * 0.02, 'mid', rx * 0.5, o.grille === 'frame' ? 2 : 0));
    const ce = xs(-w * 0.42, w * 0.42, o.cones);
    const cw = Math.min((w * 0.84) / o.cones, w * 0.36);
    for (const x of ce)
      out.push(
        E(x, d / 2 - bh * 0.5, cw * 0.36, bh * 0.28, 'bg', 1),
        E(x, d / 2 - bh * 0.5, cw * 0.13, bh * 0.12, 'strong', 0),
      );
    if (o.grille === 'diamond') {
      const pts: number[] = [];
      const n = 14;
      for (let i = 0; i <= n; i++) pts.push(-w * 0.46 + (w * 0.92 * i) / n, i % 2 ? fy + bh * 0.12 : fy + bh * 0.3);
      out.push(PL(pts, 1.2));
    }
    // pannello comandi
    if (o.front) {
      const py = fy - d * 0.07;
      out.push(RC(0, py, w - s * 0.08, d * 0.1, 'strong', 0, 0));
      if (o.two) {
        out.push(...dots(-w * 0.44, -w * 0.03, py, Math.ceil(o.front / 2), d * 0.028, 'bg'));
        out.push(...dots(w * 0.03, w * 0.44, py, Math.floor(o.front / 2), d * 0.028, 'bg'));
      } else out.push(...dots(-w * 0.42, w * 0.42, py, o.front, d * 0.028, 'bg'));
    }
    if (o.top) {
      const py = -d / 2 + d * 0.12;
      out.push(RC(0, py, w * 0.8, d * 0.14, 'bg', s * 0.02, 1));
      out.push(...dots(-w * 0.36, w * 0.36, py, o.top, d * 0.035, 'strong'));
    }
    // maniglia
    const hy = o.top
      ? (-d / 2 + d * 0.2 + (o.front ? fy - d * 0.12 : fy)) / 2
      : (-d / 2 + (o.front ? fy - d * 0.12 : fy)) / 2;
    const th = s * 0.07;
    if (o.handle === 'strap') out.push(...strapH(0, hy, w * 0.26, th));
    if (o.handle === 'leather') out.push(...strapH(0, hy, w * 0.22, th * 1.3, 1.2));
    if (o.handle === 'vox') {
      out.push(...strapH(0, hy, w * 0.3, th));
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.18, hy, th * 2.4, th * 2.4, 'solid', th * 0.4, 0));
    }
    if (o.handle === 'side') out.push(...sideCupsM(w, (-d / 2 + fy) / 2, (fy + d / 2) * 0.5, th));
    if (o.tilt)
      for (const sx of [-1, 1])
        out.push(RC(sx * (w / 2 - s * 0.03), -d * 0.12, s * 0.05, d * 0.5, 'solid', s * 0.02, 0));
    if (o.corners === 'metal') out.push(...cornersM(w, d, s * 0.11));
    return out;
  };
}

// ================================================================== testate (fronte verso +y)
interface HeadM {
  /** fascia del pannello frontale */
  panel: number;
  pf: Fill;
  knobs: number;
  two?: boolean;
  /** pulsanti dei canali con led */
  buttons?: number;
  /** ingressi jack sul pannello a sinistra */
  inputs?: number;
  piping?: boolean;
  grille?: 'diamond' | 'vent';
  handle?: 'strap' | 'none';
  /** maniglie cromate sul fronte */
  frontHandles?: boolean;
  /** feritoie di ventilazione sul coperchio */
  vents?: number;
  fins?: number;
  corners?: 'metal' | 'front' | 'none';
  frame?: boolean;
  rx?: number;
}
function headM(o: HeadM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const ph = d * o.panel;
    const py = d / 2 - ph / 2;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * (o.rx ?? 0.06))];
    if (o.frame) out.push(R(-w / 2 + s * 0.06, -d / 2 + s * 0.06, w - s * 0.12, d - s * 0.12, 'none', s * 0.06, 1.4));
    const pw = o.frame ? w * 0.8 : w - s * 0.08;
    out.push(RC(0, py, pw, ph, o.pf, s * 0.02, 0));
    if (o.piping) out.push(L(-w / 2 + s * 0.04, d / 2 - ph - s * 0.03, w / 2 - s * 0.04, d / 2 - ph - s * 0.03, 1.4));
    const ktone: Fill = o.pf === 'bg' ? 'strong' : 'bg';
    const kx0 = -pw / 2 + pw * (o.inputs ? 0.16 : 0.06);
    const kx1 = pw / 2 - pw * (o.buttons ? 0.2 : 0.06);
    const kr = Math.min(ph * 0.24, (kx1 - kx0) / o.knobs / 2.6);
    if (o.two) {
      const mid = (kx0 + kx1) / 2;
      out.push(...dots(kx0, mid - pw * 0.02, py, Math.ceil(o.knobs / 2), kr, ktone));
      out.push(...dots(mid + pw * 0.02, kx1, py, Math.floor(o.knobs / 2), kr, ktone));
    } else out.push(...dots(kx0, kx1, py, o.knobs, kr, ktone));
    if (o.inputs)
      for (const x of xs(-pw / 2 + pw * 0.02, -pw / 2 + pw * 0.13, o.inputs)) out.push(...port(x, py, kr * 0.9));
    if (o.buttons)
      for (const x of xs(pw / 2 - pw * 0.19, pw / 2 - pw * 0.03, o.buttons))
        out.push(RC(x, py, kr * 1.4, kr * 1.4, ktone, kr * 0.2, 0));
    const top0 = -d / 2;
    const ty1 = d / 2 - ph - s * 0.04;
    if (o.grille === 'diamond') {
      out.push(R(-w / 2 + s * 0.04, ty1 - d * 0.22, w - s * 0.08, d * 0.2, 'mid', 0, 1));
      out.push(...hatch(-w / 2 + s * 0.04, ty1 - d * 0.22, w - s * 0.08, d * 0.2, d * 0.07, 1, true));
    }
    if (o.vents)
      for (const x of xs(-w * 0.32, w * 0.32, o.vents))
        out.push(RC(x, top0 + d * 0.16, ((w * 0.64) / o.vents) * 0.5, d * 0.14, 'strong', s * 0.015, 0));
    if (o.grille === 'vent') {
      const gy0 = top0 + d * 0.08;
      out.push(R(-w * 0.3, gy0, w * 0.6, d * 0.26, 'strong', s * 0.02, 0));
      for (const x of xs(-w * 0.28, w * 0.28, 12))
        for (const y of xs(gy0, gy0 + d * 0.26, 3)) out.push(C(x, y, d * 0.022, 'bg', 0));
    }
    if (o.fins)
      for (const x of xs(-w * 0.42, w * 0.42, o.fins))
        out.push(RC(x, (top0 + ty1) / 2, ((w * 0.84) / o.fins) * 0.45, ty1 - top0 - s * 0.08, 'mid', 0, 0));
    if ((o.handle ?? 'strap') === 'strap') {
      const hy =
        o.grille === 'diamond'
          ? top0 + d * 0.12
          : (top0 + (o.vents ? d * 0.26 : 0) + ty1) / 2 + (o.vents ? 0 : -d * 0.05);
      out.push(...strapH(0, o.grille === 'vent' ? top0 + d * 0.43 : hy, w * 0.28, s * 0.07));
    }
    if (o.frontHandles)
      for (const sx of [-1, 1]) {
        const x = sx * w * 0.44;
        out.push(
          PL(
            [
              x - s * 0.05,
              d / 2 - ph,
              x - s * 0.05,
              d / 2 - ph - d * 0.16,
              x + s * 0.05,
              d / 2 - ph - d * 0.16,
              x + s * 0.05,
              d / 2 - ph,
            ],
            2.4,
          ),
        );
      }
    if (o.corners === 'metal') out.push(...cornersM(w, d, s * 0.12));
    if (o.corners === 'front') out.push(...cornersM(w, d, s * 0.12, [1]));
    return out;
  };
}

// ================================================================== casse (griglia verso +y)
interface CabM {
  band: number;
  cones: number;
  /** cono grande singolo con tromba e porta */
  big?: boolean;
  slant?: boolean;
  grille?: 'cloth' | 'diamond' | 'frame';
  handle: 'cups' | 'chrome' | 'cups+bar' | 'none';
  stack?: boolean;
  piping?: boolean;
  corners?: 'metal' | 'round';
  wheels?: boolean;
  frame?: boolean;
}
function cabM(o: CabM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const rx = o.corners === 'round' ? s * 0.1 : s * 0.03;
    const bh = d * o.band;
    const fy = d / 2 - bh;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', rx)];
    if (o.slant) {
      out.push(P([-w / 2, fy, w / 2, fy, w / 2, d / 2, -w / 2, d / 2], 'mid', true, 0));
      for (const x of xs(-w / 2, w / 2, 9))
        out.push(L(x - bh * 0.3, fy + bh * 0.08, x + bh * 0.3, d / 2 - bh * 0.08, 1));
      out.push(L(-w / 2, fy, w / 2, fy, 1.6));
    } else
      out.push(R(-w / 2 + s * 0.02, fy, w - s * 0.04, bh - s * 0.01, 'mid', rx * 0.5, o.grille === 'frame' ? 2 : 0));
    if (o.grille === 'diamond')
      out.push(...hatch(-w / 2 + s * 0.03, fy, w - s * 0.06, bh - s * 0.02, bh * 0.35, 1, true));
    const cw = (w * 0.9) / o.cones;
    if (o.big) {
      out.push(
        E(0, d / 2 - bh * 0.45, w * 0.3, bh * 0.32, 'bg', 1),
        E(0, d / 2 - bh * 0.45, w * 0.11, bh * 0.14, 'strong', 0),
      );
      out.push(RC(-w * 0.4, d / 2 - bh * 0.5, w * 0.1, bh * 0.3, 'solid', s * 0.01, 0));
      out.push(RC(w * 0.4, d / 2 - bh * 0.5, w * 0.1, bh * 0.22, 'solid', bh * 0.1, 0));
    } else
      for (const x of xs(-w * 0.45, w * 0.45, o.cones))
        out.push(
          E(x, d / 2 - bh * 0.45, cw * 0.38, bh * 0.3, 'bg', 1),
          E(x, d / 2 - bh * 0.45, cw * 0.14, bh * 0.13, 'strong', 0),
        );
    const top0 = -d / 2;
    const tcy = (top0 + fy) / 2;
    const th = s * 0.06;
    if (o.piping)
      out.push(R(-w / 2 + s * 0.05, top0 + s * 0.05, w - s * 0.1, fy - top0 - s * 0.08, 'none', rx * 0.6, 1));
    if (o.frame)
      out.push(R(-w / 2 + s * 0.07, top0 + s * 0.07, w - s * 0.14, fy - top0 - s * 0.12, 'none', s * 0.06, 2));
    if (o.handle === 'cups' || o.handle === 'cups+bar') out.push(...sideCupsM(w, tcy, (fy - top0) * 0.45, th));
    if (o.handle === 'chrome')
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - th * 0.6);
        out.push(RC(x, tcy, th * 0.9, (fy - top0) * 0.5, 'solid', th * 0.3, 0));
        out.push(RC(x, tcy - (fy - top0) * 0.25, th * 1.6, th * 1.2, 'strong', th * 0.2, 0));
        out.push(RC(x, tcy + (fy - top0) * 0.25, th * 1.6, th * 1.2, 'strong', th * 0.2, 0));
      }
    if (o.handle === 'cups+bar') {
      const by = top0 + th * 0.9;
      out.push(RC(0, by, w * 0.6, th * 0.8, 'strong', th * 0.35, 0));
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.3, by, th * 1.2, th * 1.7, 'solid', th * 0.3, 0));
    }
    if (o.stack)
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          out.push(
            C(sx * w * 0.32, tcy + sy * (fy - top0) * 0.25, s * 0.04, 'bg', 1),
            C(sx * w * 0.32, tcy + sy * (fy - top0) * 0.25, s * 0.018, 'solid', 0),
          );
    if (o.wheels)
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.32, top0 + s * 0.035, w * 0.14, s * 0.07, 'solid', s * 0.02, 0));
    if (o.corners === 'metal') out.push(...cornersM(w, d, s * 0.11));
    return out;
  };
}

// ================================================================== multieffetti da pavimento (schermo verso -y)
interface FxM {
  rows: number[];
  /** posizione e larghezza dello schermo (frazioni di w) */
  dx: number;
  dw: number;
  dh: number;
  knobs: number;
  /** manopole a destra o a sinistra dello schermo */
  kside: 'both' | 'right' | 'below';
  expr?: boolean;
  /** strisce di nomi sopra i footswitch */
  strips?: boolean;
  /** footswitch a manopola (anello largo) */
  knobSwitch?: boolean;
  /** pannello superiore inclinato */
  slope?: boolean;
  rx?: number;
}
function fxM(o: FxM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const ew = o.expr ? w * 0.17 : 0;
    const mw = w - ew - (o.expr ? s * 0.03 : 0);
    const mx = -w / 2 + mw / 2;
    const out: Prim[] = [RC(mx, 0, mw, d, 'soft', s * (o.rx ?? 0.08))];
    const topH = d * 0.36;
    const ty = -d / 2 + topH / 2;
    if (o.slope) out.push(RC(mx, ty, mw - s * 0.04, topH - s * 0.02, 'mid', s * 0.04, 1));
    out.push(RC(mx + mw * o.dx, ty, mw * o.dw, topH * o.dh, 'strong', s * 0.02, 0));
    const kr = s * 0.035;
    if (o.kside === 'both') {
      out.push(...dots(mx - mw * 0.46, mx + mw * (o.dx - o.dw / 2) - mw * 0.03, ty, Math.ceil(o.knobs / 2), kr, 'bg'));
      out.push(...dots(mx + mw * (o.dx + o.dw / 2) + mw * 0.03, mx + mw * 0.46, ty, Math.floor(o.knobs / 2), kr, 'bg'));
    } else if (o.kside === 'right')
      out.push(...dots(mx + mw * (o.dx + o.dw / 2) + mw * 0.03, mx + mw * 0.46, ty, o.knobs, kr, 'bg'));
    else out.push(...dots(mx - mw * o.dw * 0.5, mx + mw * o.dw * 0.5, ty + topH * 0.4, o.knobs, kr * 0.8, 'bg'));
    const n = o.rows.length;
    const y0 = -d / 2 + topH;
    const rh = (d / 2 - y0) / n;
    o.rows.forEach((k, j) => {
      const cy = y0 + rh * (j + 0.55);
      const r = Math.min(rh * 0.3, (mw / k) * 0.26);
      for (const x of xs(mx - mw * 0.44, mx + mw * 0.44, k)) {
        if (o.strips) out.push(RC(x, cy - r * 1.75, r * 2.2, r * 0.6, 'strong', 0, 0));
        if (o.knobSwitch) out.push(C(x, cy, r * 1.15, 'mid', 1), C(x, cy, r * 0.55, 'solid', 0));
        else out.push(C(x, cy, r, 'bg', 1.2), C(x, cy, r * 0.55, 'solid', 0));
      }
    });
    if (o.expr) {
      const ex = w / 2 - ew / 2;
      out.push(RC(ex, d * 0.02, ew, d * 0.94, 'mid', ew * 0.2, 1));
      for (const y of xs(-d * 0.34, d * 0.38, 5)) out.push(RC(ex, y, ew * 0.6, d * 0.04, 'strong', 0, 0));
    }
    return out;
  };
}

Object.assign(MODEL_GLYPHS, {
  mdlTwinReverb: comboM({ band: 0.3, cones: 2, front: 13, two: true, handle: 'strap', tilt: true }),
  mdlDeluxeReverb: comboM({ band: 0.3, cones: 1, front: 9, two: true, handle: 'strap' }),
  mdlHotRodDeluxe: comboM({ band: 0.3, cones: 1, top: 9, handle: 'strap', corners: 'metal' }),
  mdlBassman59: comboM({ band: 0.28, cones: 4, top: 10, handle: 'leather', tweed: true, corners: 'round' }),
  mdlAC30: comboM({ band: 0.3, cones: 2, grille: 'diamond', top: 8, handle: 'vox', corners: 'metal' }),
  mdlJC120: comboM({ band: 0.3, cones: 2, grille: 'frame', front: 14, two: true, handle: 'side' }),
  mdlJCM800: headM({ panel: 0.24, pf: 'bg', knobs: 6, inputs: 4, piping: true, vents: 3, corners: 'metal' }),
  mdlJVM410H: headM({
    panel: 0.24,
    pf: 'bg',
    knobs: 17,
    two: true,
    buttons: 4,
    inputs: 1,
    piping: true,
    vents: 5,
    corners: 'metal',
  }),
  mdlDualRectifier: headM({
    panel: 0.22,
    pf: 'strong',
    knobs: 14,
    two: true,
    inputs: 1,
    grille: 'diamond',
    corners: 'metal',
  }),
  mdlRockerverb: headM({ panel: 0.26, pf: 'bg', knobs: 8, inputs: 1, frame: true, corners: 'front', rx: 0.1 }),
  mdlSVTCL: headM({
    panel: 0.22,
    pf: 'strong',
    knobs: 10,
    inputs: 2,
    frontHandles: true,
    grille: 'vent',
    corners: 'none',
  }),
  mdlMicrotubes900: headM({ panel: 0.2, pf: 'strong', knobs: 4, inputs: 1, fins: 9, handle: 'none', rx: 0.12 }),
  mdl1960A: cabM({ band: 0.34, cones: 2, slant: true, handle: 'cups', piping: true, corners: 'metal' }),
  mdlRect412: cabM({ band: 0.2, cones: 2, grille: 'diamond', handle: 'chrome', corners: 'metal' }),
  mdlPPC412: cabM({ band: 0.2, cones: 2, grille: 'frame', handle: 'cups', frame: true, corners: 'round' }),
  mdlSVT810E: cabM({ band: 0.16, cones: 2, handle: 'cups+bar', wheels: true, stack: true }),
  mdlPF115HE: cabM({ band: 0.2, cones: 1, big: true, handle: 'cups', stack: true, corners: 'round' }),
  mdlKemperStage: fxM({ rows: [5, 5], dx: 0, dw: 0.3, dh: 0.5, knobs: 8, kside: 'both', slope: true }),
  mdlQuadCortex: fxM({ rows: [4, 4], dx: 0, dw: 0.62, dh: 0.78, knobs: 0, kside: 'right', knobSwitch: true, rx: 0.12 }),
  mdlHelixFloor: fxM({ rows: [6, 6], dx: 0, dw: 0.3, dh: 0.55, knobs: 6, kside: 'below', expr: true, strips: true }),
  mdlFM9: fxM({ rows: [6, 6], dx: -0.28, dw: 0.34, dh: 0.62, knobs: 5, kside: 'right', slope: true }),
} satisfies Record<string, GlyphFn>);

// ================================================================== radio e in-ear in rack (frontale verso +y)
interface RackM {
  /** canali (gruppi di comandi sul frontale) */
  ch: number;
  disp: 'lcd' | 'color' | 'oled' | 'wide' | 'none';
  /** display a sinistra del gruppo o centrato */
  dispAt?: 'left' | 'center';
  enc?: 'big' | 'small';
  btn?: number;
  /** barre led dei livelli per canale */
  meters?: boolean;
  /** connettori d'antenna: sul frontale, sul retro, nessuno */
  bnc: 'front' | 'rear' | 'rear1' | 'none';
  /** stili montati sui connettori */
  ant?: boolean;
  /** maniglie frontali da rack */
  handles?: boolean;
  vents: 'slots' | 'holes' | 'side' | 'grid' | 'none';
  power?: 'left' | 'right';
  phones?: boolean;
  fan?: boolean;
  /** moduli a cassetto (mainframe) */
  modules?: boolean;
  /** fila di BNC sul retro (distributori, combiner) */
  rearPorts?: number;
  /** BNC sul frontale */
  frontPorts?: number;
  /** led di stato sul frontale */
  leds?: number;
}
function rackM(o: RackM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const full = w > 0.4;
    const fh = Math.min(d * 0.32, 0.075);
    const fy = d / 2 - fh;
    const fc = (fy + d / 2) / 2;
    const out: Prim[] = [R(-w / 2, -d / 2, w, d, 'soft', s * 0.03), R(-w / 2, fy, w, fh, 'mid', s * 0.02, 1)];
    if (full) for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - w * 0.02), fc, w * 0.035, fh * 0.9, 'strong', 0, 0));
    // lato sinistro del frontale: accensione; destro: cuffia
    const x0 = -w / 2 + w * (full ? 0.1 : 0.06);
    const x1 = w / 2 - w * (full ? 0.1 : 0.06);
    let a = x0;
    let b = x1;
    const pr = fh * 0.16;
    if (o.power === 'left') {
      out.push(RC(a + pr, fc, pr * 1.6, pr * 2.4, 'solid', pr * 0.3, 0));
      a += pr * 3.4;
    }
    if (o.power === 'right') {
      out.push(RC(b - pr, fc, pr * 1.6, pr * 2.4, 'solid', pr * 0.3, 0));
      b -= pr * 3.4;
    }
    if (o.phones) {
      const px = o.power === 'right' ? a + pr * 1.3 : b - pr * 1.3;
      out.push(...port(px, fc, pr * 1.1));
      if (o.power === 'right') a += pr * 3;
      else b -= pr * 3;
    }
    if (o.frontPorts) {
      const pw = Math.min((b - a) * 0.3, o.frontPorts * pr * 3.2);
      for (const x of xs(b - pw, b, o.frontPorts)) out.push(...port(x, fc, pr * 1.2));
      b -= pw + pr;
    }
    if (o.leds) {
      const lw = Math.min((b - a) * 0.5, o.leds * pr * 2.4);
      out.push(...dots(a, a + lw, fc, o.leds, pr * 0.6, 'bg'));
      a += lw + pr;
    }
    // canali
    if (o.ch > 0) {
      const cw = (b - a) / o.ch;
      for (let i = 0; i < o.ch; i++) {
        const c0 = a + cw * i;
        const cx = c0 + cw / 2;
        if (o.modules) {
          out.push(RC(cx, fc, cw * 0.86, fh * 0.84, 'soft', fh * 0.06, 1));
          out.push(RC(cx, fc - fh * 0.18, cw * 0.56, fh * 0.2, 'strong', 0, 0));
          out.push(C(cx, fc + fh * 0.2, Math.min(cw * 0.14, fh * 0.12), 'bg', 0));
          continue;
        }
        const dh = { lcd: 0.5, color: 0.62, oled: 0.3, wide: 0.38, none: 0 }[o.disp] * fh;
        const dw = { lcd: 0.42, color: 0.4, oled: 0.26, wide: 0.6, none: 0 }[o.disp] * cw;
        const dx = o.dispAt === 'center' ? cx : c0 + cw * 0.06 + dw / 2;
        if (o.disp !== 'none')
          out.push(RC(dx, fc, dw, dh, o.disp === 'color' ? 'bg' : 'strong', fh * 0.04, o.disp === 'color' ? 1 : 0));
        let k = o.dispAt === 'center' ? cx + dw / 2 + cw * 0.04 : dx + dw / 2 + cw * 0.04;
        const kEnd = c0 + cw * 0.94;
        if (o.meters) {
          out.push(RC(k + cw * 0.02, fc, cw * 0.035, fh * 0.6, 'solid', 0, 0));
          out.push(RC(k + cw * 0.07, fc, cw * 0.035, fh * 0.6, 'solid', 0, 0));
          k += cw * 0.11;
        }
        if (o.btn) {
          const bw = Math.min(cw * 0.06, fh * 0.22);
          const span = o.btn * bw * 1.7;
          for (const x of xs(k, k + span, o.btn))
            out.push(RC(x, fc + (o.dispAt === 'center' ? 0 : fh * 0.12), bw, bw * 0.8, 'bg', 0, 0));
          k += span + cw * 0.02;
        }
        if (o.enc) {
          const r = Math.min(o.enc === 'big' ? fh * 0.3 : fh * 0.18, (kEnd - k) * 0.5);
          if (r > 0)
            out.push(
              C(Math.min(kEnd - r, k + r * 1.4), fc, r, 'bg', 1),
              C(Math.min(kEnd - r, k + r * 1.4), fc, r * 0.4, 'strong', 0),
            );
        }
        if (o.dispAt === 'center' && o.ch > 1 && i > 0) out.push(L(c0, fy + fh * 0.15, c0, d / 2 - fh * 0.15, 1));
      }
    }
    // coperchio: ventilazione
    const ly0 = -d / 2 + d * 0.12;
    const ly1 = fy - d * 0.1;
    if (o.vents === 'slots')
      for (const x of xs(-w * 0.3, w * 0.3, 9))
        out.push(RC(x, (ly0 + ly1) / 2, w * 0.018, (ly1 - ly0) * 0.7, 'strong', 0, 0));
    if (o.vents === 'holes')
      for (const x of xs(-w * 0.32, w * 0.32, 11))
        for (const y of xs(ly0, ly1, 4)) out.push(C(x, y, s * 0.012, 'strong', 0));
    if (o.vents === 'side')
      for (const sx of [-1, 1])
        for (const y of xs(ly0, ly1, 6)) out.push(RC(sx * w * 0.38, y, w * 0.12, (ly1 - ly0) * 0.06, 'strong', 0, 0));
    if (o.vents === 'grid') {
      out.push(R(-w * 0.28, ly0, w * 0.56, ly1 - ly0, 'strong', s * 0.02, 0));
      for (const x of xs(-w * 0.26, w * 0.26, 8)) out.push(L(x, ly0, x, ly1, 1));
    }
    if (o.fan) {
      const r = Math.min(w * 0.08, (ly1 - ly0) * 0.4);
      const fx = w * 0.37;
      out.push(C(fx, (ly0 + ly1) / 2, r, 'bg', 1), C(fx, (ly0 + ly1) / 2, r * 0.3, 'strong', 0));
      out.push(L(fx - r, (ly0 + ly1) / 2, fx + r, (ly0 + ly1) / 2, 1));
      out.push(L(fx, (ly0 + ly1) / 2 - r, fx, (ly0 + ly1) / 2 + r, 1));
    }
    if (o.handles)
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - w * 0.055);
        out.push(RC(x, fy - d * 0.01, w * 0.022, d * 0.14, 'solid', w * 0.01, 0));
      }
    if (o.rearPorts)
      for (const x of xs(-w * 0.4, w * 0.4, o.rearPorts)) out.push(...port(x, -d / 2 + s * 0.06, s * 0.035));
    // connettori d'antenna
    if (o.bnc !== 'none') {
      const ay = o.bnc === 'front' ? fc : -d / 2 + s * 0.06;
      const ends = o.bnc === 'rear1' ? [w * 0.36] : [-w * 0.43, w * 0.43];
      for (const ax of ends) {
        out.push(C(ax, ay, s * 0.04, 'solid', 0));
        if (o.ant) {
          const sx = ax > 0 ? 1 : -1;
          const ty = o.bnc === 'front' ? ay - fh * 1.6 : ay + d * 0.22;
          out.push(L(ax, ay, ax + sx * w * 0.04, ty, 1.6), C(ax + sx * w * 0.04, ty, s * 0.025, 'solid', 0));
        }
      }
    }
    return out;
  };
}

Object.assign(MODEL_GLYPHS, {
  // ricevitori a mezzo rack
  mdlULXD4: rackM({ ch: 1, disp: 'lcd', enc: 'big', btn: 2, bnc: 'rear', ant: true, vents: 'slots', power: 'left' }),
  mdlQLXD4: rackM({
    ch: 1,
    disp: 'lcd',
    dispAt: 'center',
    enc: 'small',
    btn: 3,
    bnc: 'rear',
    vents: 'holes',
    power: 'left',
  }),
  mdlSLXD4: rackM({ ch: 1, disp: 'oled', btn: 2, bnc: 'rear', ant: true, vents: 'none', power: 'right' }),
  mdlEM300G4: rackM({ ch: 1, disp: 'wide', btn: 4, bnc: 'rear', vents: 'side', power: 'left', phones: true }),
  mdlEWDEM: rackM({
    ch: 1,
    disp: 'oled',
    dispAt: 'center',
    enc: 'small',
    btn: 1,
    bnc: 'front',
    ant: true,
    vents: 'grid',
    power: 'left',
  }),
  mdlATWR3210: rackM({ ch: 1, disp: 'lcd', meters: true, btn: 4, bnc: 'rear', vents: 'holes', power: 'right' }),
  // ricevitori a rack intero
  mdlULXD4D: rackM({ ch: 2, disp: 'lcd', enc: 'big', btn: 2, bnc: 'front', ant: true, vents: 'slots', power: 'left' }),
  mdlAD4D: rackM({
    ch: 2,
    disp: 'color',
    enc: 'big',
    btn: 3,
    bnc: 'front',
    handles: true,
    vents: 'grid',
    power: 'left',
    phones: true,
  }),
  mdlSLXD4D: rackM({ ch: 2, disp: 'oled', btn: 2, bnc: 'front', ant: true, vents: 'none', power: 'left' }),
  mdlEWDXEM2: rackM({
    ch: 2,
    disp: 'oled',
    dispAt: 'center',
    enc: 'small',
    meters: true,
    bnc: 'front',
    ant: true,
    vents: 'side',
    power: 'left',
    phones: true,
  }),
  mdlEM6000: rackM({
    ch: 2,
    disp: 'color',
    dispAt: 'center',
    enc: 'big',
    bnc: 'rear',
    handles: true,
    vents: 'none',
    fan: true,
    power: 'left',
    phones: true,
  }),
  mdlMRK980: rackM({ ch: 2, disp: 'wide', meters: true, btn: 3, bnc: 'rear', vents: 'holes', power: 'right' }),
  mdlULXD4Q: rackM({ ch: 4, disp: 'lcd', enc: 'small', bnc: 'front', ant: true, vents: 'slots', power: 'left' }),
  mdlAD4Q: rackM({
    ch: 4,
    disp: 'color',
    enc: 'small',
    bnc: 'front',
    handles: true,
    vents: 'grid',
    power: 'left',
    phones: true,
  }),
  mdlEWDXEM4: rackM({
    ch: 4,
    disp: 'oled',
    dispAt: 'center',
    meters: true,
    bnc: 'front',
    ant: true,
    vents: 'side',
    power: 'left',
    phones: true,
  }),
  mdlEM9046: rackM({
    ch: 8,
    disp: 'none',
    modules: true,
    bnc: 'rear',
    handles: true,
    vents: 'grid',
    fan: true,
    power: 'left',
  }),
  mdlVenue2: rackM({ ch: 6, disp: 'none', modules: true, bnc: 'rear', vents: 'holes', power: 'right', leds: 2 }),
  // trasmettitori in-ear
  mdlP9T: rackM({
    ch: 1,
    disp: 'lcd',
    enc: 'big',
    btn: 2,
    bnc: 'rear1',
    ant: true,
    vents: 'slots',
    power: 'left',
    phones: true,
  }),
  mdlP3T: rackM({
    ch: 1,
    disp: 'oled',
    enc: 'small',
    btn: 2,
    bnc: 'rear1',
    ant: true,
    vents: 'none',
    power: 'right',
    phones: true,
  }),
  mdlSRIEMG4: rackM({ ch: 1, disp: 'wide', btn: 4, bnc: 'rear1', vents: 'side', power: 'left', phones: true }),
  mdlP10T: rackM({
    ch: 2,
    disp: 'lcd',
    enc: 'big',
    meters: true,
    bnc: 'rear',
    ant: true,
    vents: 'slots',
    fan: true,
    power: 'left',
    phones: true,
  }),
  mdlSR2050: rackM({
    ch: 2,
    disp: 'wide',
    btn: 4,
    meters: true,
    bnc: 'rear',
    vents: 'side',
    power: 'left',
    phones: true,
  }),
  mdlMTK982: rackM({
    ch: 2,
    disp: 'lcd',
    meters: true,
    btn: 2,
    bnc: 'rear',
    vents: 'holes',
    power: 'right',
    phones: true,
  }),
  // distributori e combiner
  mdlUA845: rackM({
    ch: 0,
    disp: 'none',
    bnc: 'rear',
    ant: true,
    vents: 'slots',
    power: 'left',
    leds: 4,
    rearPorts: 10,
  }),
  mdlAXT630: rackM({
    ch: 1,
    disp: 'lcd',
    dispAt: 'center',
    bnc: 'rear',
    handles: true,
    vents: 'grid',
    power: 'left',
    leds: 6,
    rearPorts: 12,
  }),
  mdlASA214: rackM({
    ch: 0,
    disp: 'none',
    bnc: 'front',
    ant: true,
    vents: 'side',
    power: 'right',
    leds: 4,
    rearPorts: 8,
  }),
  mdlEWDXASA1: rackM({
    ch: 1,
    disp: 'oled',
    dispAt: 'center',
    bnc: 'rear',
    vents: 'none',
    power: 'right',
    leds: 2,
    rearPorts: 8,
  }),
  mdlPA821B: rackM({
    ch: 0,
    disp: 'none',
    bnc: 'none',
    vents: 'holes',
    power: 'left',
    leds: 8,
    frontPorts: 1,
    rearPorts: 8,
  }),
  mdlAC3200: rackM({
    ch: 0,
    disp: 'none',
    bnc: 'none',
    vents: 'side',
    power: 'right',
    leds: 8,
    frontPorts: 1,
    rearPorts: 9,
  }),
} satisfies Record<string, GlyphFn>);

// ================================================================== antenne
Object.assign(MODEL_GLYPHS, {
  /** antenna elicoidale su piano di massa quadrato */
  mdlHA8089: (w: number, d: number) => {
    const s = Math.min(w, d);
    const pts: number[] = [];
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2 * 3.5;
      const r = s * (0.05 + (0.28 * i) / 80);
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    return [
      RC(0, 0, s * 0.96, s * 0.96, 'soft', s * 0.03),
      ...cornersM(s, s, s * 0.08),
      C(0, 0, s * 0.36, 'mid', 1),
      PL(pts, 1.4),
      C(0, 0, s * 0.05, 'solid', 0),
      RC(0, s * 0.44, s * 0.16, s * 0.08, 'strong', s * 0.02, 0),
    ];
  },
  /** antenna a polarizzazione circolare: guscio tondo piatto, dipoli incrociati */
  mdlA5000CP: (w: number, d: number) => {
    const s = Math.min(w, d);
    const k = s * 0.3;
    return [
      C(0, 0, s * 0.48, 'soft'),
      C(0, 0, s * 0.42, 'none', 1),
      P([-k, -k * 0.2, -k, k * 0.2, k, k * 0.2, k, -k * 0.2], 'mid', true, 1),
      P([-k * 0.2, -k, k * 0.2, -k, k * 0.2, k, -k * 0.2, k], 'mid', true, 1),
      C(0, 0, s * 0.08, 'strong', 0),
      RC(0, s * 0.46, s * 0.14, s * 0.08, 'strong', s * 0.02, 0),
    ];
  },
  /** direttiva attiva a scudo arrotondato con modulo amplificatore alla base */
  mdlAD3700: (w: number, d: number) => {
    const s = Math.min(w, d);
    return [
      P(
        smoothBody(
          [0, -0.48, 0.6, -0.4, 0.86, -0.1, 0.8, 0.22, 0.4, 0.32, -0.4, 0.32, -0.8, 0.22, -0.86, -0.1, -0.6, -0.4],
          w,
          d,
        ),
        'soft',
      ),
      RC(0, -d * 0.06, w * 0.06, d * 0.6, 'strong', 0, 0),
      ...[-0.26, -0.12, 0.02, 0.16].map((k, i) => RC(0, d * k, w * (0.6 - i * 0.08), d * 0.035, 'mid', 0, 0)),
      RC(0, d * 0.4, w * 0.36, d * 0.16, 'mid', s * 0.03, 1),
      C(w * 0.1, d * 0.4, s * 0.03, 'solid', 0),
    ];
  },
  /** pinna diversity: due dipoli incrociati in un pannello */
  mdlDiversityFin: (w: number, d: number) => {
    const s = Math.min(w, d);
    return [
      P(smoothBody([0, -0.48, 0.42, -0.3, 0.8, 0.1, 0.9, 0.36, -0.9, 0.36, -0.8, 0.1, -0.42, -0.3], w, d), 'soft'),
      L(-w * 0.3, d * 0.28, w * 0.24, -d * 0.24, 2),
      L(w * 0.3, d * 0.28, -w * 0.24, -d * 0.24, 2),
      C(0, d * 0.03, s * 0.05, 'solid', 0),
      RC(-w * 0.22, d * 0.44, w * 0.14, d * 0.1, 'strong', s * 0.02, 0),
      RC(w * 0.22, d * 0.44, w * 0.14, d * 0.1, 'strong', s * 0.02, 0),
    ];
  },
} satisfies Record<string, GlyphFn>);

// ================================================================== palmari radio (capsula verso -y)
interface HandM {
  grille: 'ball' | 'beta' | 'slim' | 'dual' | 'senn' | 'cyl' | 'flat';
  /** lunghezza del corpo (frazione di d) e semilarghezze in alto/in basso (frazioni di s) */
  len: number;
  top: number;
  bot: number;
  disp?: boolean;
  /** anello colorato alla base (Sennheiser) */
  ring?: boolean;
  /** fondello/antenna: squadrato, tondo, a cono */
  base: 'square' | 'round' | 'cone';
  sw?: boolean;
}
function handM(o: HandM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const gy = -d * 0.28;
    const by0 = -d * 0.1;
    const by1 = by0 + d * o.len;
    const out: Prim[] = [P([-s * o.top, by0, s * o.top, by0, s * o.bot, by1, -s * o.bot, by1], 'soft')];
    // capsula
    if (o.grille === 'ball' || o.grille === 'beta' || o.grille === 'dual') {
      out.push(C(0, gy, s * 0.2, 'mid'));
      if (o.grille === 'ball') out.push(L(-s * 0.14, gy, s * 0.14, gy, 1), L(0, gy - s * 0.14, 0, gy + s * 0.14, 1));
      if (o.grille === 'beta') out.push(C(0, gy, s * 0.12, 'none', 1.2));
      if (o.grille === 'dual') out.push(C(0, gy, s * 0.1, 'strong', 0), C(0, gy, s * 0.16, 'none', 1));
      out.push(RC(0, gy + s * 0.22, s * 0.24, s * 0.05, o.grille === 'ball' ? 'mid' : 'solid', 0, 0));
    }
    if (o.grille === 'slim')
      out.push(
        C(0, gy + s * 0.02, s * 0.16, 'mid'),
        RC(0, gy + s * 0.18, s * 0.26, s * 0.07, 'solid', s * 0.02, 0),
        C(0, gy + s * 0.02, s * 0.06, 'strong', 0),
      );
    if (o.grille === 'senn')
      out.push(
        E(0, gy, s * 0.18, s * 0.21, 'mid'),
        RC(0, gy + s * 0.22, s * 0.26, s * 0.05, 'strong', 0, 0),
        E(0, gy, s * 0.1, s * 0.12, 'none', 1),
      );
    if (o.grille === 'cyl')
      out.push(
        RC(0, gy, s * 0.36, s * 0.42, 'mid', s * 0.12),
        L(-s * 0.18, gy, s * 0.18, gy, 1),
        RC(0, gy + s * 0.23, s * 0.28, s * 0.05, 'solid', 0, 0),
      );
    if (o.grille === 'flat')
      out.push(
        RC(0, gy, s * 0.38, s * 0.36, 'mid', s * 0.16),
        C(0, gy - s * 0.02, s * 0.1, 'strong', 0),
        RC(0, gy + s * 0.2, s * 0.26, s * 0.05, 'bg', 0, 1),
      );
    if (o.disp) out.push(RC(0, by0 + d * o.len * 0.35, s * o.top * 1.1, d * 0.07, 'strong', s * 0.01, 0));
    if (o.sw) out.push(RC(0, by0 + d * o.len * (o.disp ? 0.62 : 0.4), s * 0.07, d * 0.05, 'solid', 0, 0));
    const bw = s * o.bot * 2;
    if (o.ring) out.push(RC(0, by1 - d * 0.03, bw * 1.1, d * 0.03, 'bg', 0, 1));
    if (o.base === 'square') out.push(RC(0, by1 + d * 0.04, bw * 0.9, d * 0.08, 'strong', s * 0.01, 0));
    if (o.base === 'round') out.push(RC(0, by1 + d * 0.04, bw * 0.9, d * 0.08, 'strong', bw * 0.4, 0));
    if (o.base === 'cone')
      out.push(
        P([-bw * 0.5, by1, bw * 0.5, by1, bw * 0.2, by1 + d * 0.1, -bw * 0.2, by1 + d * 0.1], 'strong', true, 0),
      );
    return out;
  };
}

// ================================================================== bodypack e ricevitori in-ear da tasca
interface PackM {
  /** larghezza relativa del guscio, raggio degli angoli */
  bw: number;
  rx: number;
  ant: 'whipL' | 'whipR' | 'whipC' | 'stubR' | 'helix';
  disp: 'lcd' | 'color' | 'oled' | 'wide' | 'none';
  btn: number;
  /** manopola del volume sul lato superiore (ricevitori in-ear) */
  vol?: 'L' | 'R' | 'C';
  led?: boolean;
  /** ingresso microfono / cuffia sul lato superiore */
  jack?: 'L' | 'R' | 'C';
  /** separazione del vano batteria */
  door?: boolean;
}
function packM(o: PackM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const bw = w * o.bw;
    const top = -d * 0.3;
    const bot = d * 0.48;
    const out: Prim[] = [];
    const side = (k: 'L' | 'R' | 'C') => (k === 'L' ? -bw * 0.3 : k === 'R' ? bw * 0.3 : 0);
    // antenna
    const ax = o.ant === 'whipL' ? -bw * 0.32 : o.ant === 'whipC' ? 0 : bw * 0.32;
    if (o.ant.startsWith('whip')) {
      const tx = ax === 0 ? bw * 0.06 : ax * 1.1;
      out.push(L(ax, top, tx, -d * 0.48, 1.6), C(tx, -d * 0.48, s * 0.04, 'solid', 0));
    }
    if (o.ant === 'stubR') out.push(RC(ax, top - d * 0.07, s * 0.08, d * 0.14, 'solid', s * 0.03, 0));
    if (o.ant === 'helix') {
      out.push(RC(ax, top - d * 0.09, s * 0.12, d * 0.18, 'mid', s * 0.04, 1));
      for (const y of xs(top - d * 0.17, top - d * 0.01, 4))
        out.push(L(ax - s * 0.06, y, ax + s * 0.06, y + d * 0.02, 1));
    }
    if (o.vol)
      out.push(
        RC(side(o.vol), top - d * 0.04, s * 0.24, d * 0.08, 'mid', s * 0.04, 1),
        L(side(o.vol), top - d * 0.08, side(o.vol), top, 1),
      );
    if (o.jack) out.push(RC(side(o.jack), top - d * 0.03, s * 0.12, d * 0.06, 'strong', s * 0.02, 0));
    out.push(R(-bw / 2, top, bw, bot - top, 'soft', s * o.rx));
    const dh = { lcd: 0.2, color: 0.26, oled: 0.12, wide: 0.16, none: 0 }[o.disp] * d;
    const dw = { lcd: 0.56, color: 0.62, oled: 0.44, wide: 0.72, none: 0 }[o.disp] * bw;
    const dy = top + d * 0.08 + dh / 2;
    if (o.disp !== 'none')
      out.push(RC(0, dy, dw, dh, o.disp === 'color' ? 'bg' : 'strong', s * 0.02, o.disp === 'color' ? 1 : 0));
    const by = top + d * 0.14 + dh + d * 0.06;
    if (o.btn)
      for (const x of xs(-bw * 0.32, bw * 0.32, o.btn))
        out.push(RC(x, by, (bw * 0.5) / o.btn, d * 0.06, 'mid', s * 0.02, 1));
    if (o.led) out.push(C(bw * 0.3, top + d * 0.06, s * 0.035, 'solid', 0));
    if (o.door) out.push(L(-bw * 0.42, d * 0.3, bw * 0.42, d * 0.3, 1.2));
    return out;
  };
}

Object.assign(MODEL_GLYPHS, {
  mdlULXD2SM58: handM({ grille: 'ball', len: 0.5, top: 0.11, bot: 0.07, base: 'square' }),
  mdlULXD2Beta58: handM({ grille: 'beta', len: 0.5, top: 0.11, bot: 0.07, base: 'square' }),
  mdlULXD2KSM9: handM({ grille: 'slim', len: 0.5, top: 0.11, bot: 0.07, base: 'square' }),
  mdlAD2KSM8: handM({ grille: 'dual', len: 0.54, top: 0.11, bot: 0.075, base: 'round', disp: true }),
  mdlQLXD2SM58: handM({ grille: 'ball', len: 0.48, top: 0.1, bot: 0.075, base: 'round', disp: true }),
  mdlSLXD2Beta58: handM({ grille: 'beta', len: 0.44, top: 0.1, bot: 0.08, base: 'round', disp: true, sw: true }),
  mdlEWDXSKM935: handM({ grille: 'senn', len: 0.5, top: 0.12, bot: 0.08, base: 'cone', disp: true, ring: true }),
  mdlSKM500e965: handM({ grille: 'cyl', len: 0.5, top: 0.12, bot: 0.08, base: 'cone', disp: true, sw: true }),
  mdlSKM6000MD9235: handM({ grille: 'flat', len: 0.56, top: 0.1, bot: 0.065, base: 'cone', ring: true }),
  mdlSKM6000MMK965: handM({ grille: 'cyl', len: 0.56, top: 0.1, bot: 0.065, base: 'cone', ring: true }),
  mdlULXD1: packM({ bw: 0.9, rx: 0.12, ant: 'whipR', disp: 'lcd', btn: 2, jack: 'L', led: true }),
  mdlAD1: packM({ bw: 0.92, rx: 0.1, ant: 'stubR', disp: 'color', btn: 3, jack: 'L', door: true }),
  mdlSK6000: packM({ bw: 0.86, rx: 0.16, ant: 'helix', disp: 'oled', btn: 2, jack: 'L', door: true }),
  mdlEWDXSK: packM({ bw: 0.88, rx: 0.18, ant: 'whipL', disp: 'oled', btn: 2, jack: 'R', led: true }),
  mdlSK500G4: packM({ bw: 0.9, rx: 0.12, ant: 'whipL', disp: 'wide', btn: 4, jack: 'R', door: true }),
  mdlLectroSSM: packM({ bw: 0.8, rx: 0.3, ant: 'whipC', disp: 'none', btn: 2, jack: 'R', led: true }),
  mdlP10R: packM({ bw: 0.86, rx: 0.06, ant: 'whipL', disp: 'lcd', btn: 2, vol: 'R', led: true }),
  mdlP9RA: packM({ bw: 0.9, rx: 0.14, ant: 'whipL', disp: 'lcd', btn: 3, vol: 'R', door: true }),
  mdlEK2050: packM({ bw: 0.88, rx: 0.1, ant: 'helix', disp: 'oled', btn: 2, vol: 'C', jack: 'L' }),
  mdlEKIEMG4: packM({ bw: 0.9, rx: 0.12, ant: 'whipR', disp: 'wide', btn: 4, vol: 'L', door: true }),
} satisfies Record<string, GlyphFn>);

// ================================================================== spie (pannello frontale inclinato verso -y)
interface WedgeM {
  /** profondità del pannello inclinato (frazione di d) */
  face: number;
  /** semilarghezza del retro (frazione di w) */
  rear: number;
  /** smusso degli spigoli anteriori (frazione di s) */
  chamfer?: number;
  /** contorno arrotondato */
  round?: boolean;
  driver: 'coax' | 'dual' | 'coneHorn';
  /** dimensione del cono (frazione della larghezza) */
  cone: number;
  handles: 'side' | 'top2' | 'top1' | 'recess' | 'none';
  ports?: 'slots' | 'round';
  back?: 'amp' | 'plate';
  /** griglia metallica su tutto il pannello */
  mesh?: boolean;
  /** secondo angolo di lavoro (spia simmetrica) */
  split?: boolean;
}
function wedgeM(o: WedgeM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const c = s * (o.chamfer ?? 0);
    const fy = -d / 2 + d * o.face;
    const rw = w * o.rear;
    const r = s * 0.16;
    const outline = o.round
      ? [
          ...qbez(-w / 2, -d / 2 + r, -w / 2, -d / 2, -w / 2 + r, -d / 2, 4),
          ...qbez(w / 2 - r, -d / 2, w / 2, -d / 2, w / 2, -d / 2 + r, 4),
          ...qbez(w / 2 - (w / 2 - rw) * 0.8, d / 2 - r * 0.6, rw + r * 0.2, d / 2, rw - r * 0.4, d / 2, 4),
          ...qbez(-rw + r * 0.4, d / 2, -rw - r * 0.2, d / 2, -w / 2 + (w / 2 - rw) * 0.8, d / 2 - r * 0.6, 4),
        ]
      : [-w / 2 + c, -d / 2, w / 2 - c, -d / 2, w / 2, -d / 2 + c, rw, d / 2, -rw, d / 2, -w / 2, -d / 2 + c];
    const out: Prim[] = [P(outline, 'soft')];
    // pannello frontale
    const fw = w / 2 - (w / 2 - rw) * o.face - s * 0.01;
    out.push(
      P(
        [-w / 2 + c + s * 0.01, -d / 2 + s * 0.01, w / 2 - c - s * 0.01, -d / 2 + s * 0.01, fw, fy, -fw, fy],
        'mid',
        true,
        1,
      ),
    );
    if (o.mesh) out.push(...hatch(-fw * 0.9, -d / 2 + s * 0.03, fw * 1.8, d * o.face - s * 0.05, s * 0.06, 1, true));
    const cy = -d / 2 + (d * o.face) / 2;
    const fh = d * o.face;
    if (o.split) out.push(L(-fw, cy + fh * 0.18, fw, cy + fh * 0.18, 1.4));
    if (o.driver === 'coax') {
      out.push(
        E(0, cy, w * o.cone, fh * 0.4, 'bg', 1),
        E(0, cy, w * o.cone * 0.5, fh * 0.21, 'strong', 0),
        E(0, cy, w * o.cone * 0.16, fh * 0.07, 'bg', 0),
      );
    }
    if (o.driver === 'dual') {
      for (const sx of [-1, 1])
        out.push(
          E(sx * w * 0.26, cy, w * o.cone, fh * 0.36, 'bg', 1),
          E(sx * w * 0.26, cy, w * o.cone * 0.42, fh * 0.15, 'strong', 0),
        );
      out.push(RC(0, cy, w * 0.12, fh * 0.56, 'strong', s * 0.02, 0));
    }
    if (o.driver === 'coneHorn') {
      out.push(
        E(-w * 0.14, cy, w * o.cone, fh * 0.38, 'bg', 1),
        E(-w * 0.14, cy, w * o.cone * 0.42, fh * 0.16, 'strong', 0),
      );
      out.push(
        P(
          [w * 0.16, cy - fh * 0.3, w * 0.38, cy - fh * 0.3, w * 0.33, cy + fh * 0.3, w * 0.21, cy + fh * 0.3],
          'strong',
          true,
          0,
        ),
      );
    }
    if (o.ports === 'slots')
      for (const sx of [-1, 1]) out.push(RC(sx * fw * 0.84, cy, w * 0.04, fh * 0.6, 'solid', w * 0.01, 0));
    if (o.ports === 'round')
      for (const sx of [-1, 1]) out.push(C(sx * fw * 0.82, cy + fh * 0.22, s * 0.04, 'solid', 0));
    // dorso
    const by = (fy + d / 2) / 2;
    const bw = (rw + fw) / 2;
    if (o.handles === 'side')
      for (const sx of [-1, 1])
        out.push(RC(sx * (bw - s * 0.05), by, s * 0.05, (d / 2 - fy) * 0.5, 'strong', s * 0.02, 0));
    if (o.handles === 'recess')
      for (const sx of [-1, 1])
        out.push(
          RC(sx * (bw - s * 0.07), by, s * 0.07, (d / 2 - fy) * 0.42, 'strong', s * 0.035, 0),
          RC(sx * (bw - s * 0.07), by, s * 0.025, (d / 2 - fy) * 0.3, 'bg', 0, 0),
        );
    if (o.handles === 'top2')
      for (const sx of [-1, 1])
        out.push(RC(sx * bw * 0.42, fy + (d / 2 - fy) * 0.3, bw * 0.34, s * 0.05, 'strong', s * 0.025, 0));
    if (o.handles === 'top1') out.push(RC(0, fy + (d / 2 - fy) * 0.32, bw * 0.5, s * 0.06, 'bg', s * 0.03, 1));
    if (o.back === 'amp') {
      out.push(RC(0, d / 2 - (d / 2 - fy) * 0.3, rw * 1.3, (d / 2 - fy) * 0.42, 'strong', s * 0.02, 0));
      for (const x of xs(-rw * 0.55, rw * 0.55, 7))
        out.push(RC(x, d / 2 - (d / 2 - fy) * 0.3, rw * 0.06, (d / 2 - fy) * 0.32, 'mid', 0, 0));
    }
    if (o.back === 'plate') {
      out.push(RC(0, d / 2 - (d / 2 - fy) * 0.22, rw * 0.9, (d / 2 - fy) * 0.26, 'mid', s * 0.01, 1));
      out.push(
        ...port(-rw * 0.2, d / 2 - (d / 2 - fy) * 0.22, s * 0.03),
        ...port(rw * 0.2, d / 2 - (d / 2 - fy) * 0.22, s * 0.03),
      );
    }
    return out;
  };
}

// ================================================================== side fill e drum fill: top sopra al sub (fronte verso +y)
type TopKind = 'arc' | 'trap' | 'line' | 'wedge' | 'wedgeCh';
interface FillM {
  /** sub: coni sul fronte, porte, retro cardioide */
  cones: number;
  big?: boolean;
  ports?: 'slots' | 'round' | 'side';
  cardioid?: boolean;
  /** top appoggiato sopra */
  top: TopKind;
  /** misura del top (frazioni di w, d) */
  tw: number;
  td: number;
  rig?: boolean;
  /** due elementi di line array impilati */
  two?: boolean;
}
function fillM(o: FillM): GlyphFn {
  return (w, d) => {
    const s = Math.min(w, d);
    const bh = d * 0.18;
    const fy = d / 2 - bh;
    const out: Prim[] = [
      R(-w / 2, -d / 2, w, d, 'soft', s * 0.03),
      R(-w / 2 + s * 0.01, fy, w - s * 0.02, bh - s * 0.01, 'mid', s * 0.02, 0),
    ];
    const n = o.cones;
    const cw = (w * 0.84) / n;
    for (const x of xs(-w * 0.42, w * 0.42, n))
      out.push(
        E(x, d / 2 - bh / 2, cw * (o.big ? 0.42 : 0.36), bh * 0.34, 'bg', 1),
        E(x, d / 2 - bh / 2, cw * 0.14, bh * 0.14, 'strong', 0),
      );
    if (o.ports === 'slots')
      for (const sx of [-1, 1]) out.push(RC(sx * w * 0.46, d / 2 - bh / 2, w * 0.04, bh * 0.6, 'solid', w * 0.01, 0));
    if (o.ports === 'round') out.push(C(0, d / 2 - bh / 2, bh * 0.22, 'solid', 0));
    if (o.ports === 'side')
      for (const sx of [-1, 1]) out.push(RC(sx * (w / 2 - s * 0.03), 0, s * 0.04, d * 0.3, 'solid', s * 0.01, 0));
    if (o.cardioid) {
      out.push(R(-w / 2 + s * 0.01, -d / 2 + s * 0.01, w - s * 0.02, d * 0.1, 'mid', s * 0.02, 0));
      out.push(E(0, -d / 2 + d * 0.06, w * 0.16, d * 0.03, 'bg', 1));
    }
    // top
    const tw = w * o.tw;
    const td = d * o.td;
    const ty = -d * 0.04;
    const t0 = ty - td / 2;
    const t1 = ty + td / 2;
    let tf = 0;
    if (o.top === 'arc') {
      const pts = [...arc(0, t1 + td * 1.4, tw * 0.75, td * 2.4, -Math.PI * 0.78, -Math.PI * 0.22, 14)];
      const inner = arc(0, t1 + td * 1.4, tw * 0.62, td * 1.4, -Math.PI * 0.22, -Math.PI * 0.78, 14);
      out.push(P([...pts, ...inner], 'mid', true, 1.2));
      for (const a of [-0.6, -0.5, -0.4])
        out.push(
          L(
            Math.cos(Math.PI * a) * tw * 0.62,
            t1 + td * 1.4 + Math.sin(Math.PI * a) * td * 1.4,
            Math.cos(Math.PI * a) * tw * 0.75,
            t1 + td * 1.4 + Math.sin(Math.PI * a) * td * 2.4,
            1,
          ),
        );
      return out;
    }
    if (o.top === 'trap' || o.top === 'line') {
      const back = o.top === 'line' ? 0.62 : 0.72;
      out.push(P([-tw / 2, t1, tw / 2, t1, (tw / 2) * back, t0, (-tw / 2) * back, t0], 'mid', true, 1.2));
      tf = td * 0.28;
      out.push(R(-tw / 2 + s * 0.02, t1 - tf, tw - s * 0.04, tf - s * 0.01, 'strong', 0, 0));
      if (o.top === 'line') out.push(RC(0, t1 - tf / 2, tw * 0.5, tf * 0.4, 'bg', 0, 0));
      else out.push(...[-0.24, 0.24].map((k) => E(tw * k, t1 - tf / 2, tw * 0.16, tf * 0.32, 'bg', 0)));
      if (o.rig)
        for (const sx of [-1, 1]) out.push(RC(sx * tw * 0.38, (t0 + t1) / 2, s * 0.04, td * 0.5, 'solid', 0, 0));
      if (o.two) out.push(L((-tw / 2) * 0.86, (t0 + t1) / 2 - td * 0.1, (tw / 2) * 0.86, (t0 + t1) / 2 - td * 0.1, 1));
      return out;
    }
    // spia appoggiata in piedi sul sub
    const c = o.top === 'wedgeCh' ? tw * 0.12 : 0;
    out.push(
      P(
        [-tw / 2 + c, t1, tw / 2 - c, t1, tw / 2, t1 - c, (tw / 2) * 0.82, t0, (-tw / 2) * 0.82, t0, -tw / 2, t1 - c],
        'mid',
        true,
        1.2,
      ),
    );
    tf = td * 0.3;
    out.push(R(-tw / 2 + s * 0.03, t1 - tf, tw - s * 0.06, tf - s * 0.01, 'strong', 0, 0));
    out.push(E(0, t1 - tf / 2, tw * 0.22, tf * 0.32, 'bg', 0));
    out.push(RC(0, t0 + td * 0.3, tw * 0.3, s * 0.03, 'solid', 0, 0));
    return out;
  };
}

Object.assign(MODEL_GLYPHS, {
  mdlDbM4: wedgeM({ face: 0.66, rear: 0.44, driver: 'coax', cone: 0.36, handles: 'side', back: 'plate' }),
  mdlDbMAX2: wedgeM({ face: 0.7, rear: 0.42, driver: 'coax', cone: 0.34, handles: 'top1', split: true, chamfer: 0.06 }),
  mdlDbM6: wedgeM({ face: 0.62, rear: 0.4, driver: 'coax', cone: 0.32, handles: 'top1', ports: 'round' }),
  mdlX15HiQ: wedgeM({
    face: 0.66,
    rear: 0.4,
    chamfer: 0.14,
    driver: 'coax',
    cone: 0.32,
    handles: 'top2',
    back: 'plate',
  }),
  mdlX12: wedgeM({ face: 0.64, rear: 0.36, chamfer: 0.18, driver: 'coax', cone: 0.28, handles: 'top1' }),
  mdl115XTHiQ: wedgeM({ face: 0.62, rear: 0.48, driver: 'coax', cone: 0.34, handles: 'side', mesh: true }),
  mdlClair12AM: wedgeM({ face: 0.6, rear: 0.46, driver: 'coax', cone: 0.3, handles: 'recess', back: 'amp' }),
  mdlAdamsonM15: wedgeM({
    face: 0.64,
    rear: 0.4,
    round: true,
    driver: 'coax',
    cone: 0.34,
    handles: 'recess',
    ports: 'slots',
  }),
  mdlRcfTT25: wedgeM({
    face: 0.62,
    rear: 0.42,
    chamfer: 0.08,
    driver: 'coax',
    cone: 0.3,
    handles: 'top2',
    back: 'amp',
    ports: 'slots',
  }),
  mdlLE200: wedgeM({ face: 0.62, rear: 0.44, driver: 'coneHorn', cone: 0.24, handles: 'side', ports: 'round' }),
  mdlDbM2: wedgeM({ face: 0.6, rear: 0.42, driver: 'dual', cone: 0.17, handles: 'side', back: 'plate' }),
  mdlMJF212A: wedgeM({ face: 0.6, rear: 0.44, driver: 'dual', cone: 0.19, handles: 'top2', back: 'amp' }),
  mdlMJF210: wedgeM({
    face: 0.6,
    rear: 0.4,
    chamfer: 0.08,
    driver: 'dual',
    cone: 0.16,
    handles: 'recess',
    back: 'amp',
  }),
  mdlArcsKS28: fillM({ cones: 2, big: true, ports: 'slots', top: 'arc', tw: 0.9, td: 0.24 }),
  mdlA15KS21: fillM({ cones: 1, big: true, ports: 'slots', top: 'trap', tw: 0.8, td: 0.45 }),
  mdlV8VSub: fillM({ cones: 2, cardioid: true, top: 'line', tw: 0.86, td: 0.42, rig: true, two: true }),
  mdlMicaHP700: fillM({ cones: 2, big: true, ports: 'side', top: 'line', tw: 0.7, td: 0.5, rig: true }),
  mdlM4B22: fillM({ cones: 1, big: true, ports: 'round', top: 'wedge', tw: 0.8, td: 0.6 }),
  mdlX15SB18: fillM({ cones: 1, ports: 'slots', top: 'wedgeCh', tw: 0.8, td: 0.56 }),
  mdlX12KS21: fillM({ cones: 1, big: true, ports: 'side', top: 'wedgeCh', tw: 0.82, td: 0.5 }),
} satisfies Record<string, GlyphFn>);
