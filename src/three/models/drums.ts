/**
 * Batteria e percussioni con misure reali (pollici → metri) e hardware completo:
 * fusti con cerchi, tiranti e pelli, rullante con cordiera, hi-hat su asta,
 * piatti su aste a giraffa con conicità e campana, sgabello, pedali.
 * Il batterista siede a -z e guarda verso +z (pubblico); la sua destra è -x.
 */
import type * as THREE from 'three';
import { shade } from '../kit/materials';
import type { M } from '../kit/model';
import { tripodBase } from './hardware';
import type { ModelFn } from './types';

type V3 = [number, number, number];
const IN = 0.0254;

/** fusto lungo +y centrato in `g`: pelle battente in alto, risonante in basso */
function shell(
  m: M,
  g: THREE.Object3D,
  r: number,
  depth: number,
  finish: string,
  o: { resoBlack?: boolean; lugs?: number; snare?: boolean } = {},
) {
  m.cyl(r, depth * 0.94, m.m('lacquer', finish), [0, 0, 0], [0, 0, 0], 32, g);
  // pelli leggermente rientrate rispetto ai cerchi
  m.cyl(r * 0.985, 0.003, 'head', [0, depth / 2 - 0.004, 0], [0, 0, 0], 32, g);
  m.cyl(r * 0.985, 0.003, o.resoBlack ? 'headBlack' : 'head', [0, -depth / 2 + 0.004, 0], [0, 0, 0], 32, g);
  // cerchi (hoops) cromati
  for (const s of [1, -1]) m.ring(r * 1.01, 0.006, 'chrome', [0, s * (depth / 2 - 0.002), 0], [Math.PI / 2, 0, 0], g);
  if (m.k.detail) return;
  // blocchetti e tiranti
  const n = o.lugs ?? (r > 0.2 ? 10 : r > 0.15 ? 8 : 6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * (r + 0.008);
    const z = Math.sin(a) * (r + 0.008);
    m.box(0.016, Math.min(0.06, depth * 0.35), 0.014, 'chrome', [x, 0, z], 0.005, [0, -a, 0], g);
    for (const s of [1, -1])
      m.cyl(
        0.0032,
        Math.max(0.02, depth / 2 - 0.035),
        'chrome',
        [x * 1.005, s * (depth / 4 + 0.006), z * 1.005],
        [0, 0, 0],
        6,
        g,
      );
  }
  if (o.snare) {
    // cordiera sotto la pelle risonante
    for (let i = -6; i <= 6; i++)
      m.box(0.0018, 0.0018, r * 1.5, 'steel', [i * 0.009, -depth / 2 - 0.002, 0], 0, [0, 0, 0], g);
    m.box(0.03, 0.025, 0.02, 'chrome', [r + 0.012, depth * 0.15, 0], 0.004, [0, 0, 0], g); // leva
  }
}

/** profilo dei piatti: campana e conicità (r normalizzato, y in metri) */
const CYM = (china = false): [number, number][] =>
  china
    ? [
        [0.0, 0.034],
        [0.1, 0.033],
        [0.18, 0.022],
        [0.22, 0.012],
        [0.7, 0.002],
        [0.86, 0.0],
        [1.0, 0.012],
      ]
    : [
        [0.0, 0.03],
        [0.1, 0.029],
        [0.17, 0.02],
        [0.22, 0.011],
        [0.5, 0.006],
        [0.8, 0.002],
        [1.0, 0.0],
      ];

export function cymbal(m: M, at: V3, r: number, tilt: V3 = [0, 0, 0], china = false, parent?: THREE.Object3D) {
  m.lathe(china ? 'china' : 'cymbal', CYM(china), 'cymbal', at, tilt, [r, 1, r], 48, parent);
  m.cyl(0.012, 0.012, 'fabric', [at[0], at[1] + 0.036, at[2]], tilt, 10, parent); // feltrino
}

/** asta a giraffa per piatti: treppiede, tubo, braccio inclinato verso la posizione */
export function cymbalStand(m: M, base: V3, top: V3, r: number, china = false) {
  const g = m.group(base);
  tripodBase(m, 0.3, 0.24, 0.008, g);
  const local: V3 = [top[0] - base[0], top[1], top[2] - base[2]];
  const knee = Math.max(0.5, top[1] - 0.32);
  m.cyl(0.0115, knee * 0.55, 'chrome', [0, (knee * 0.55) / 2, 0], [0, 0, 0], 12, g);
  m.cyl(0.0085, knee * 0.45, 'chrome', [0, knee * 0.775, 0], [0, 0, 0], 12, g);
  m.cyl(0.016, 0.04, 'chrome', [0, knee * 0.55, 0], [0, 0, 0], 12, g);
  m.sphere(0.018, 'blackMetal', [0, knee, 0], [1, 1, 1], g, 12);
  m.rod([0, knee, 0], [local[0], local[1] - 0.02, local[2]], 0.007, 'chrome', g);
  // il piatto guarda il batterista (-z) con una leggera inclinazione
  const lean = Math.atan2(-local[2] - 0.8, 3) * 0.25 - 0.12;
  cymbal(m, [local[0], local[1], local[2]], r, [lean, 0, -local[0] * 0.12], china, g);
}

function hihat(m: M, at: V3, h = 0.95, r = 14 * IN * 0.5) {
  const g = m.group(at);
  tripodBase(m, 0.24, 0.2, 0.008, g);
  m.cyl(0.013, h - 0.08, 'chrome', [0, (h - 0.08) / 2, 0], [0, 0, 0], 12, g);
  m.cyl(0.004, 0.25, 'chrome', [0, h + 0.05, 0], [0, 0, 0], 6, g); // tirante
  cymbal(m, [0, h - 0.02, 0], r, [0, 0, 0], false, g);
  m.lathe('cymbal', CYM(), 'cymbal', [0, h + 0.035, 0], [Math.PI, 0, 0], [r, 1, r], 48, g);
  m.cyl(0.02, 0.03, 'chrome', [0, h + 0.06, 0], [0, 0, 0], 10, g); // frizione
  // pedale
  m.box(0.09, 0.012, 0.28, 'darkMetal', [0, 0.04, -0.2], 0.004, [0.18, 0, 0], g);
  m.box(0.1, 0.01, 0.06, 'blackMetal', [0, 0.008, -0.05], 0.003, [0, 0, 0], g);
}

function kickPedal(m: M, at: V3) {
  const g = m.group(at);
  m.box(0.11, 0.008, 0.3, 'darkMetal', [0, 0.012, 0], 0.003, [0, 0, 0], g); // base
  m.box(0.085, 0.012, 0.25, 'steel', [0, 0.05, -0.02], 0.004, [0.22, 0, 0], g); // pedana
  for (const s of [-1, 1]) m.rod([s * 0.06, 0.01, 0.12], [s * 0.06, 0.2, 0.12], 0.007, 'chrome', g);
  m.cyl(0.006, 0.14, 'chrome', [0, 0.2, 0.12], [0, 0, Math.PI / 2], 8, g); // asse
  m.rod([0, 0.2, 0.12], [0, 0.36, 0.17], 0.0035, 'chrome', g); // battente
  m.sphere(0.026, 'fabric', [0, 0.37, 0.175], [1, 1, 0.7], g, 12);
}

function throne(m: M, at: V3, seatH = 0.55) {
  const g = m.group(at);
  tripodBase(m, 0.28, 0.18, 0.011, g);
  m.cyl(0.02, seatH - 0.08, 'chrome', [0, (seatH - 0.08) / 2 + 0.03, 0], [0, 0, 0], 12, g);
  m.lathe(
    'throne',
    [
      [0, 0],
      [0.95, 0],
      [1, 0.03],
      [0.97, 0.07],
      [0.8, 0.095],
      [0, 0.1],
    ],
    'fabric',
    [0, seatH - 0.07, 0],
    [0, 0, 0],
    [0.19, 1, 0.19],
    32,
    g,
  );
}

function drumOn(
  m: M,
  at: V3,
  r: number,
  depth: number,
  finish: string,
  tilt: V3 = [0, 0, 0],
  o: Parameters<typeof shell>[5] = {},
  parent: THREE.Object3D = m.g,
) {
  const g = m.group(at, tilt, parent);
  shell(m, g, r, depth, finish, o);
  return g;
}

function snareWithStand(m: M, at: V3, finish: string, r = 7 * IN) {
  const g = m.group([at[0], 0, at[2]]);
  tripodBase(m, 0.26, 0.2, 0.008, g);
  m.cyl(0.011, at[1] - 0.09, 'chrome', [0, (at[1] - 0.09) / 2, 0], [0, 0, 0], 10, g);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    m.rod([0, at[1] - 0.09, 0], [Math.cos(a) * r * 0.85, at[1] - 0.06, Math.sin(a) * r * 0.85], 0.005, 'chrome', g);
  }
  drumOn(m, [0, at[1], 0], r, 0.14, finish, [-0.08, 0, 0.04], { snare: true, lugs: 10 }, g);
}

function floorTom(m: M, at: V3, r: number, finish: string) {
  const depth = r * 2 * 0.9;
  const g = drumOn(m, at, r, depth, finish);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const x = Math.cos(a) * (r + 0.03);
    const z = Math.sin(a) * (r + 0.03);
    m.rod([x, depth * 0.25, z], [x * 1.2, -at[1] + 0.01, z * 1.2], 0.0065, 'chrome', g);
    m.sphere(0.014, 'rubber', [x * 1.2, -at[1] + 0.012, z * 1.2], [1, 0.7, 1], g, 8);
  }
}

function kick(m: M, at: V3, r: number, finish: string, depth = 0.45) {
  // fusto orizzontale lungo z, pelle risonante nera verso il pubblico (+z)
  const g = drumOn(m, at, r, depth, finish, [-Math.PI / 2, 0, 0], { resoBlack: true });
  if (!m.k.detail) m.cyl(r * 0.22, 0.004, 'rubber', [r * 0.35, -depth / 2 - 0.004, -r * 0.3], [0, 0, 0], 20, g); // foro sulla risonante
  // speroni
  for (const s of [-1, 1])
    m.rod([s * r * 0.95, -0.12, -r * 0.4], [s * (r + 0.12), -0.24, -at[1] + 0.01], 0.007, 'chrome', g);
  return g;
}

interface KitSpec {
  kick: number;
  toms: number[];
  floors: number[];
  crashes: number;
  china?: boolean;
}

const KITS: Record<string, KitSpec> = {
  'drumkit-4': { kick: 22, toms: [12], floors: [16], crashes: 1 },
  'drumkit-5': { kick: 22, toms: [10, 12], floors: [16], crashes: 2 },
  'drumkit-6ch': { kick: 22, toms: [10, 12], floors: [16], crashes: 2 },
  'drumkit-6': { kick: 22, toms: [10, 12], floors: [14, 16], crashes: 2, china: true },
  'drumkit-jazz': { kick: 18, toms: [12], floors: [14], crashes: 1 },
};

function eDrums(m: M, finish: string) {
  // telaio a rack con pad in gomma e modulo
  const bar = (a: V3, b: V3) => m.rod(a, b, 0.019, 'blackMetal');
  for (const x of [-0.45, 0.45]) {
    bar([x, 0, 0.05], [x, 0.75, 0.05]);
    m.box(0.08, 0.03, 0.4, 'blackMetal', [x, 0.015, 0.05], 0.006);
  }
  bar([-0.45, 0.72, 0.05], [0.45, 0.72, 0.05]);
  const pad = (at: V3, r: number, tilt = -0.35) => {
    const g = m.group(at, [tilt, 0, 0]);
    m.cyl(r, 0.05, 'blackMetal', [0, 0, 0], [0, 0, 0], 24, g);
    m.cyl(r * 0.94, 0.004, 'rubber', [0, 0.026, 0], [0, 0, 0], 24, g);
    m.ring(r, 0.004, m.m('paint', finish), [0, 0.027, 0], [Math.PI / 2, 0, 0], g);
  };
  pad([-0.15, 0.82, 0.0], 0.13);
  pad([0.15, 0.82, 0.0], 0.13);
  pad([0.3, 0.68, -0.32], 0.15, -0.15); // rullante
  pad([-0.42, 0.62, -0.25], 0.16, -0.1);
  m.box(0.3, 0.04, 0.2, 'blackMetal', [0, 0.32, 0.12], 0.01); // torre cassa
  m.box(0.22, 0.34, 0.06, 'rubber', [0, 0.18, 0.12], 0.01);
  m.box(0.28, 0.1, 0.18, 'panel', [-0.5, 0.95, -0.15], 0.01, [-0.6, 0.4, 0]); // modulo
  for (const [x, z, y, r] of [
    [0.55, 0.05, 1.15, 0.17],
    [-0.5, 0.15, 1.1, 0.19],
  ] as const) {
    m.rod([x * 0.82, 0.75, z], [x, y, z], 0.01, 'blackMetal');
    const g = m.group([x, y, z], [-0.25, 0, 0]);
    m.cyl(r, 0.012, 'rubber', [0, 0, 0], [0, 0, 0], 28, g);
  }
  hihat(m, [0.5, 0, -0.35], 0.9);
  kickPedal(m, [0, 0, -0.1]);
  throne(m, [0, 0, -0.7]);
}

export const drumkitModel: ModelFn = (m, x) => {
  const finish = shade(x.tint, -0.25);
  if (x.glyph === 'edrum' || x.id.includes('electronic')) return eDrums(m, x.tint);
  const spec = KITS[x.id] ?? KITS['drumkit-5'];
  const kr = (spec.kick * IN) / 2;
  const kz = 0.05;
  kick(m, [0, kr + 0.02, kz], kr, finish, spec.kick <= 18 ? 0.36 : 0.45);
  kickPedal(m, [0, 0, kz - 0.38]);
  // tom sopra la cassa, su supporto a L
  const n = spec.toms.length;
  spec.toms.forEach((size, i) => {
    const r = (size * IN) / 2;
    const xo = n === 1 ? 0.05 : (i ? -1 : 1) * 0.15;
    const at: V3 = [xo, kr * 2 + 0.2 + r * 0.2, kz - 0.06];
    drumOn(m, at, r, r * 1.6, finish, [-0.42, 0, -xo * 0.8]);
    m.rod([xo * 0.5, kr * 2 + 0.02, kz], [xo * 0.8, at[1] - 0.06, at[2] + 0.03], 0.0095, 'chrome');
  });
  m.cyl(0.02, 0.05, 'chrome', [0, kr * 2 + 0.02, kz], [0, 0, 0], 12); // supporto tom sulla cassa
  spec.floors.forEach((size, i) => {
    const r = (size * IN) / 2;
    floorTom(m, [-0.48 - i * 0.12, 0.42 + r * 0.25, -0.32 + i * 0.35], r, finish);
  });
  snareWithStand(m, [0.27, 0.64, -0.36], finish);
  hihat(m, [0.56, 0, -0.32]);
  // piatti: crash a sinistra (+x), ride a destra (-x), secondo crash e china
  cymbalStand(m, [0.75, 0, 0.12], [0.55, 1.38, 0.02], 0.23);
  cymbalStand(m, [-0.82, 0, 0.2], [-0.55, 1.18, 0.02], 0.27);
  if (spec.crashes > 1) cymbalStand(m, [-0.3, 0, 0.62], [-0.2, 1.5, 0.22], 0.22);
  if (spec.china) cymbalStand(m, [-0.95, 0, -0.35], [-0.78, 1.3, -0.18], 0.2, true);
  throne(m, [0, 0, -0.72]);
};

/** fusti singoli, piatti e accessori della categoria batteria */
export const drumPartModel: ModelFn = (m, x) => {
  const finish = shade(x.tint, -0.25);
  const r = Math.min(x.w, x.d) / 2;
  switch (x.glyph) {
    case 'kick': {
      const kr = x.h / 2;
      kick(m, [0, kr + 0.02, 0], kr, finish, 0.42);
      kickPedal(m, [0, 0, -0.38]);
      return;
    }
    case 'snare':
      return snareWithStand(m, [0, Math.min(x.h, 0.7), 0], finish, r * 0.98);
    case 'cymbal':
      return cymbalStand(m, [0, 0, 0.2], [0, x.h, 0], r, x.id.includes('china'));
    case 'hihat':
      return hihat(m, [0, 0, 0], x.h, r);
    case 'stool':
      return throne(m, [0, 0, 0], x.h);
    case 'gong': {
      // gong su telaio
      const hh = x.h;
      for (const s of [-1, 1]) {
        m.box(0.05, hh, 0.05, 'blackMetal', [(s * x.w) / 2, hh / 2, 0], 0.008);
        m.box(0.08, 0.04, x.d, 'blackMetal', [(s * x.w) / 2, 0.02, 0], 0.008);
      }
      m.box(x.w + 0.05, 0.05, 0.05, 'blackMetal', [0, hh, 0], 0.008);
      const gr = Math.min(x.w * 0.42, hh * 0.42);
      m.lathe(
        'gong',
        [
          [0, 0.012],
          [0.85, 0.01],
          [0.95, 0.03],
          [1, 0.05],
        ],
        'cymbal',
        [0, hh - gr - 0.1, 0],
        [Math.PI / 2, 0, 0],
        [gr, 1, gr],
        48,
      );
      return;
    }
  }
  if (x.glyph === 'drum' || x.id.startsWith('tom') || x.id.startsWith('floor')) {
    if (x.id.startsWith('floor')) return floorTom(m, [0, x.h - r * 0.9, 0], r, finish);
    if (x.id.startsWith('tom')) {
      // tom su asta da rullante
      const g = m.group([0, 0, 0]);
      tripodBase(m, 0.26, 0.2, 0.008, g);
      m.cyl(0.011, x.h - 0.15, 'chrome', [0, (x.h - 0.15) / 2, 0], [0, 0, 0], 10, g);
      drumOn(m, [0, x.h - r * 0.5, 0], r, r * 1.6, finish, [-0.35, 0, 0]);
      return;
    }
  }
  percussionModel(m, x);
};

/** percussioni: conga, bongo, timbales, djembe, cajon, timpani, tastiere a percussione */
export const percussionModel: ModelFn = (m, x) => {
  const finish = shade(x.tint, -0.3);
  const id = x.id;
  const r = Math.min(x.w, x.d) / 2;
  if (x.glyph === 'conga' || id === 'tabla') {
    const n = id === 'congas-3' ? 3 : id === 'tabla' ? 2 : 2;
    const bongo = id === 'bongos';
    const timb = id === 'timbales';
    const sizes = bongo ? [0.09, 0.11] : timb ? [0.17, 0.19] : id === 'tabla' ? [0.08, 0.12] : [0.14, 0.15, 0.16];
    for (let i = 0; i < n; i++) {
      const xr = (i - (n - 1) / 2) * (x.w / n);
      const r = sizes[i] ?? 0.15;
      if (timb || bongo) {
        const top = Math.min(x.h, timb ? 0.95 : 0.8);
        if (i === 0) {
          tripodBase(m, 0.3, 0.22, 0.008);
          m.cyl(0.012, top - 0.15, 'chrome', [0, (top - 0.15) / 2, 0], [0, 0, 0], 10);
          m.rod([-x.w / 3, top - 0.12, 0], [x.w / 3, top - 0.12, 0], 0.01, 'chrome');
        }
        const g = m.group([xr, top - (bongo ? 0.06 : 0.1), 0], [-0.15, 0, 0]);
        m.cyl(r, bongo ? 0.13 : 0.18, timb ? 'steel' : m.m('lacquer', finish), [0, 0, 0], [0, 0, 0], 28, g);
        m.cyl(r * 0.98, 0.003, 'head', [0, bongo ? 0.066 : 0.09, 0], [0, 0, 0], 28, g);
        m.ring(r * 1.02, 0.006, 'chrome', [0, bongo ? 0.064 : 0.09, 0], [Math.PI / 2, 0, 0], g);
        continue;
      }
      if (id === 'tabla') {
        m.lathe(
          'tabla' + i,
          [
            [0, 0],
            [0.9, 0.05],
            [1, 0.6],
            [0.85, 1],
            [0, 1],
          ],
          i ? 'brass' : m.m('wood', finish),
          [xr, 0.002, 0],
          [0, 0, 0],
          [r, x.h * (i ? 0.85 : 1), r],
          28,
        );
        m.cyl(r * 0.85, 0.004, 'head', [xr, x.h * (i ? 0.85 : 1) + 0.002, 0], [0, 0, 0], 24);
        continue;
      }
      // conga: barile alto su base, pelle con cerchio e tiranti
      const H = x.h * 0.92;
      m.lathe(
        'conga',
        [
          [0, 0],
          [0.62, 0],
          [0.78, 0.12],
          [1, 0.5],
          [0.95, 0.85],
          [0.86, 1],
          [0, 1],
        ],
        m.m('lacquer', finish),
        [xr, 0.05, (i % 2) * -0.06],
        [0, 0, 0],
        [r * 1.25, H - 0.05, r * 1.25],
        32,
      );
      m.cyl(r * 1.08, 0.004, 'head', [xr, H + 0.002, (i % 2) * -0.06], [0, 0, 0], 28);
      m.ring(r * 1.1, 0.01, 'chrome', [xr, H - 0.008, (i % 2) * -0.06], [Math.PI / 2, 0, 0]);
      m.cyl(r * 0.9, 0.05, 'blackMetal', [xr, 0.025, (i % 2) * -0.06], [0, 0, 0], 16);
    }
    return;
  }
  if (id === 'djembe' || id === 'steel-pan' || id === 'tambourine' || id === 'bass-drum-orch' || x.glyph === 'drum') {
    if (id === 'steel-pan') {
      tripodBase(m, 0.28, 0.25, 0.008);
      m.cyl(0.012, x.h - 0.2, 'chrome', [0, (x.h - 0.2) / 2, 0], [0, 0, 0], 10);
      m.lathe(
        'pan',
        [
          [0, 0.02],
          [0.6, 0.05],
          [0.98, 0.12],
          [1, 0.2],
          [0.98, 0.2],
        ],
        'chrome',
        [0, x.h - 0.2, 0],
        [-0.3, 0, 0],
        [x.w / 2, 1, x.w / 2],
        40,
      );
      return;
    }
    if (id === 'bass-drum-orch') {
      for (const s of [-1, 1]) m.box(0.04, x.h * 0.6, 0.04, 'woodDark', [s * x.w * 0.35, x.h * 0.3, 0], 0.008);
      const g = m.group([0, x.h * 0.55, 0], [0, 0, Math.PI / 2]);
      shell(m, g, x.h * 0.42, x.d * 0.6, finish);
      return;
    }
    if (id === 'tambourine') {
      tripodBase(m, 0.24, 0.2, 0.007);
      m.cyl(0.01, x.h - 0.1, 'chrome', [0, (x.h - 0.1) / 2, 0], [0, 0, 0], 10);
      const g = m.group([0, x.h, 0], [-1.1, 0, 0]);
      m.cyl(0.12, 0.05, m.m('wood', finish), [0, 0, 0], [0, 0, 0], 28, g);
      m.cyl(0.118, 0.003, 'head', [0, 0.026, 0], [0, 0, 0], 28, g);
      if (!m.k.detail)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          m.cyl(0.022, 0.006, 'brass', [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [0, 0, Math.PI / 2], 12, g);
        }
      return;
    }
    // djembe: calice
    const H = x.h;
    m.lathe(
      'djembe',
      [
        [0, 0],
        [0.55, 0],
        [0.48, 0.1],
        [0.32, 0.38],
        [0.36, 0.52],
        [0.85, 0.82],
        [1, 0.97],
        [0, 1],
      ],
      m.m('wood', finish),
      [0, 0, 0],
      [0, 0, 0],
      [r, H, r],
      32,
    );
    m.cyl(r * 0.98, 0.004, 'head', [0, H + 0.002, 0], [0, 0, 0], 28);
    m.ring(r, 0.008, 'rubber', [0, H - 0.01, 0], [Math.PI / 2, 0, 0]);
    return;
  }
  if (id === 'cajon') {
    m.box(x.w, x.h, x.d, m.m('wood', '#b98a55'), [0, x.h / 2, 0], 0.006);
    m.box(x.w * 0.96, x.h * 0.96, 0.006, 'woodDark', [0, x.h / 2, -x.d / 2 - 0.002], 0.002);
    m.cyl(0.055, 0.01, 'rubber', [0, x.h * 0.55, x.d / 2 + 0.001], [Math.PI / 2, 0, 0], 20);
    return;
  }
  if (x.glyph === 'timpani') {
    const r = x.w / 2;
    const H = x.h;
    m.lathe(
      'timp',
      [
        [0, 0.05],
        [0.55, 0.12],
        [0.88, 0.4],
        [1, 0.75],
        [1, 1],
      ],
      m.m('brass', undefined),
      [0, 0, 0],
      [0, 0, 0],
      [r, H, r],
      40,
    );
    m.cyl(r * 0.99, 0.004, 'head', [0, H + 0.004, 0], [0, 0, 0], 32);
    m.ring(r * 1.02, 0.012, 'chrome', [0, H, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      m.rod(
        [Math.cos(a) * r * 0.5, H * 0.4, Math.sin(a) * r * 0.5],
        [Math.cos(a) * r * 0.75, 0.02, Math.sin(a) * r * 0.75],
        0.014,
        'chrome',
      );
    }
    m.box(0.14, 0.03, 0.25, 'darkMetal', [0, 0.02, -r - 0.05], 0.005, [0.2, 0, 0]); // pedale
    return;
  }
  if (x.glyph === 'mallets') {
    // tastiera a barre su telaio con risuonatori
    const H = x.id === 'tubular-bells' ? 0.9 : x.h;
    if (x.id === 'tubular-bells') {
      for (const s of [-1, 1]) m.box(0.05, x.h, 0.05, 'blackMetal', [(s * x.w) / 2, x.h / 2, 0], 0.01);
      m.box(x.w, 0.05, 0.06, 'blackMetal', [0, x.h - 0.03, 0], 0.01);
      const n = m.k.detail ? 9 : 18;
      for (let i = 0; i < n; i++) {
        const L = 1.5 - (i / n) * 0.5;
        m.cyl(
          0.019,
          L,
          'brass',
          [-x.w * 0.45 + (i / (n - 1)) * x.w * 0.9, x.h - 0.08 - L / 2, (i % 2) * 0.05],
          [0, 0, 0],
          12,
        );
      }
      return;
    }
    for (const s of [-1, 1]) {
      m.box(0.06, H - 0.08, 0.06, 'blackMetal', [(s * x.w) / 2.2, (H - 0.08) / 2, 0], 0.01);
      m.cyl(0.04, 0.04, 'rubber', [(s * x.w) / 2.2, 0.03, x.d / 3], [0, 0, Math.PI / 2], 12);
      m.cyl(0.04, 0.04, 'rubber', [(s * x.w) / 2.2, 0.03, -x.d / 3], [0, 0, Math.PI / 2], 12);
    }
    const n = m.k.detail ? 12 : Math.round(x.w / 0.045);
    const bw = (x.w * 0.92) / n;
    const vib = x.id === 'vibraphone' || x.id === 'glockenspiel';
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < n; i++) {
        if (row && [2, 6].includes(i % 7)) continue;
        const L = x.d * (0.42 - (i / n) * 0.18);
        const xx = -x.w * 0.46 + (i + 0.5) * bw + (row ? bw / 2 : 0);
        m.box(
          bw * 0.82,
          0.022,
          L,
          vib ? 'alu' : 'woodDark',
          [xx, H + row * 0.03, row ? x.d * 0.18 : -x.d * 0.18],
          0.003,
        );
        if (!m.k.detail && i % 2 === 0)
          m.cyl(
            bw * 0.3,
            H * 0.6 * (1 - i / n) + 0.1,
            vib ? 'alu' : 'darkMetal',
            [xx, H - 0.05 - (H * 0.6 * (1 - i / n) + 0.1) / 2, row ? x.d * 0.18 : -x.d * 0.18],
            [0, 0, 0],
            10,
          );
      }
    return;
  }
  if (x.glyph === 'percset') {
    tripodBase(m, 0.26, 0.22, 0.008);
    m.cyl(0.012, x.h - 0.1, 'chrome', [0, (x.h - 0.1) / 2, 0], [0, 0, 0], 10);
    m.rod([-0.18, x.h - 0.1, 0], [0.18, x.h - 0.1, 0], 0.008, 'chrome');
    for (const [i, s] of [-0.14, 0, 0.14].entries())
      m.box(0.07 - i * 0.01, 0.12 - i * 0.02, 0.05, 'blackMetal', [s, x.h - 0.04, 0], 0.01, [0.3, 0, 0]);
    return;
  }
  // tavolo percussioni con piccoli strumenti
  m.box(x.w, 0.03, x.d, 'fabric', [0, x.h - 0.015, 0], 0.005);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      m.cyl(0.015, x.h - 0.03, 'blackMetal', [(s * x.w) / 2.3, (x.h - 0.03) / 2, (t * x.d) / 2.3], [0, 0, 0], 8);
  m.cyl(0.05, 0.03, 'brass', [-x.w * 0.25, x.h + 0.015, 0], [0, 0, Math.PI / 2], 14);
  m.box(0.18, 0.05, 0.08, 'woodDark', [0.1, x.h + 0.025, 0.05], 0.01);
  m.cyl(0.02, 0.16, m.m('plasticGloss', x.tint), [x.w * 0.3, x.h + 0.02, -0.05], [0, 0.4, Math.PI / 2], 12);
};
