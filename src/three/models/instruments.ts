/**
 * Strumenti: chitarre e bassi con sagoma del corpo per modello (solo forme, nessun
 * marchio), manico, paletta, meccaniche, pickup, ponte e corde; acustiche con buca;
 * archi, fiati, arpa e strumenti etnici, ognuno sul suo supporto.
 * Lo strumento è costruito lungo +y (manico in alto) con il piano frontale verso +z.
 */
import * as THREE from 'three';
import { shade } from '../kit/materials';
import type { M } from '../kit/model';
import { tripodBase } from './hardware';
import type { ModelFn } from './types';

type P = [number, number];
type V3 = [number, number, number];

/** contorno chiuso morbido da punti (spline) o spigoloso (poligono) */
function outline(pts: P[], scale: number, smooth = true): THREE.Shape {
  const v = pts.map(([x, y]) => new THREE.Vector2(x * scale, y * scale));
  const s = new THREE.Shape();
  if (!smooth) {
    s.setFromPoints(v);
    return s;
  }
  const curve = new THREE.SplineCurve([...v, v[0], v[1]]);
  const pts2 = curve.getPoints(v.length * 8).slice(0, -8);
  s.setFromPoints(pts2);
  return s;
}

const mirror = (half: P[]): P[] => [
  ...half,
  ...half
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [-x, y] as P),
];

/** sagome dei corpi normalizzate alla lunghezza del corpo (y = 0 fondo, 1 attacco del manico) */
const BODIES: Record<string, { pts: P[]; smooth?: boolean; len: number; thick: number; acoustic?: boolean }> = {
  strat: {
    pts: [
      [0, 0],
      [0.3, 0.03],
      [0.42, 0.2],
      [0.33, 0.45],
      [0.36, 0.62],
      [0.42, 0.86],
      [0.35, 0.95],
      [0.22, 0.74],
      [0.08, 0.78],
      [-0.06, 0.8],
      [-0.18, 0.76],
      [-0.27, 0.9],
      [-0.34, 0.86],
      [-0.32, 0.6],
      [-0.37, 0.42],
      [-0.42, 0.2],
      [-0.3, 0.03],
    ],
    len: 0.46,
    thick: 0.045,
  },
  tele: {
    pts: [
      [0, 0],
      [0.3, 0.02],
      [0.39, 0.2],
      [0.33, 0.5],
      [0.36, 0.75],
      [0.28, 0.92],
      [0.1, 0.96],
      [-0.04, 0.95],
      [-0.08, 0.8],
      [-0.2, 0.68],
      [-0.33, 0.6],
      [-0.38, 0.38],
      [-0.32, 0.06],
    ],
    len: 0.42,
    thick: 0.045,
  },
  lp: {
    pts: [
      [0, 0],
      [0.32, 0.04],
      [0.41, 0.26],
      [0.33, 0.5],
      [0.35, 0.72],
      [0.23, 0.93],
      [0.06, 0.98],
      [-0.05, 0.92],
      [-0.1, 0.76],
      [-0.21, 0.7],
      [-0.31, 0.62],
      [-0.38, 0.4],
      [-0.32, 0.08],
    ],
    len: 0.44,
    thick: 0.055,
  },
  sg: {
    pts: [
      [0, 0],
      [0.28, 0.03],
      [0.37, 0.25],
      [0.27, 0.5],
      [0.35, 0.76],
      [0.31, 0.96],
      [0.2, 0.82],
      [0.07, 0.82],
      [-0.07, 0.82],
      [-0.17, 0.8],
      [-0.27, 0.96],
      [-0.33, 0.76],
      [-0.27, 0.5],
      [-0.37, 0.25],
      [-0.28, 0.03],
    ],
    len: 0.43,
    thick: 0.038,
  },
  semi: {
    pts: mirror([
      [0, 0],
      [0.3, 0.03],
      [0.43, 0.24],
      [0.36, 0.5],
      [0.4, 0.72],
      [0.33, 0.93],
      [0.22, 0.83],
      [0, 0.86],
    ]),
    len: 0.5,
    thick: 0.045,
  },
  explorer: {
    pts: [
      [-0.12, 0],
      [0.48, 0.06],
      [0.36, 0.38],
      [0.16, 0.52],
      [0.13, 0.9],
      [-0.02, 0.9],
      [-0.1, 0.68],
      [-0.28, 1.02],
      [-0.36, 0.96],
      [-0.3, 0.45],
    ],
    smooth: false,
    len: 0.5,
    thick: 0.045,
  },
  flyingv: {
    pts: [
      [-0.07, 0.86],
      [0.07, 0.86],
      [0.4, -0.02],
      [0.31, -0.06],
      [0.05, 0.36],
      [-0.05, 0.36],
      [-0.31, -0.06],
      [-0.4, -0.02],
    ],
    smooth: false,
    len: 0.55,
    thick: 0.045,
  },
  offset: {
    pts: [
      [0.05, 0],
      [0.34, 0.06],
      [0.42, 0.26],
      [0.34, 0.48],
      [0.38, 0.66],
      [0.45, 0.86],
      [0.36, 0.94],
      [0.22, 0.76],
      [0.06, 0.8],
      [-0.1, 0.8],
      [-0.2, 0.86],
      [-0.3, 0.84],
      [-0.3, 0.6],
      [-0.36, 0.36],
      [-0.38, 0.12],
      [-0.22, 0.0],
    ],
    len: 0.48,
    thick: 0.045,
  },
  rick: {
    pts: [
      [0, 0],
      [0.3, 0.04],
      [0.4, 0.24],
      [0.33, 0.5],
      [0.42, 0.78],
      [0.5, 1.02],
      [0.38, 1.0],
      [0.2, 0.78],
      [0.06, 0.8],
      [-0.1, 0.78],
      [-0.2, 0.84],
      [-0.3, 0.8],
      [-0.34, 0.5],
      [-0.4, 0.24],
      [-0.3, 0.04],
    ],
    len: 0.47,
    thick: 0.045,
  },
  violinbass: {
    pts: mirror([
      [0, 0],
      [0.22, 0.04],
      [0.3, 0.2],
      [0.2, 0.42],
      [0.18, 0.5],
      [0.26, 0.7],
      [0.22, 0.9],
      [0.08, 0.98],
      [0, 1],
    ]),
    len: 0.47,
    thick: 0.07,
  },
  dread: {
    pts: mirror([
      [0, 0],
      [0.32, 0.03],
      [0.44, 0.2],
      [0.42, 0.4],
      [0.34, 0.56],
      [0.37, 0.75],
      [0.3, 0.92],
      [0.12, 1.0],
      [0, 1.0],
    ]),
    len: 0.51,
    thick: 0.11,
    acoustic: true,
  },
  round: {
    pts: mirror([
      [0, 0],
      [0.3, 0.03],
      [0.42, 0.22],
      [0.38, 0.42],
      [0.28, 0.56],
      [0.31, 0.75],
      [0.24, 0.93],
      [0.1, 1.0],
      [0, 1.0],
    ]),
    len: 0.5,
    thick: 0.11,
    acoustic: true,
  },
  jumbo: {
    pts: mirror([
      [0, 0],
      [0.34, 0.04],
      [0.5, 0.24],
      [0.44, 0.44],
      [0.27, 0.58],
      [0.33, 0.78],
      [0.25, 0.94],
      [0.1, 1.0],
      [0, 1.0],
    ]),
    len: 0.53,
    thick: 0.11,
    acoustic: true,
  },
  classical: {
    pts: mirror([
      [0, 0],
      [0.28, 0.03],
      [0.38, 0.22],
      [0.34, 0.42],
      [0.25, 0.56],
      [0.28, 0.75],
      [0.22, 0.93],
      [0.1, 1.0],
      [0, 1.0],
    ]),
    len: 0.49,
    thick: 0.1,
    acoustic: true,
  },
  violin: {
    pts: mirror([
      [0, 0],
      [0.26, 0.03],
      [0.34, 0.2],
      [0.26, 0.38],
      [0.18, 0.45],
      [0.2, 0.53],
      [0.28, 0.66],
      [0.24, 0.88],
      [0.1, 0.98],
      [0, 1.0],
    ]),
    len: 0.36,
    thick: 0.06,
    acoustic: true,
  },
  lute: {
    pts: mirror([
      [0, 0],
      [0.24, 0.06],
      [0.36, 0.3],
      [0.32, 0.6],
      [0.2, 0.86],
      [0, 1.0],
    ]),
    len: 0.4,
    thick: 0.12,
    acoustic: true,
  },
};

function bodyFor(glyph: string, id: string): keyof typeof BODIES {
  switch (glyph) {
    case 'gtrTele':
      return 'tele';
    case 'gtrLesPaul':
      return 'lp';
    case 'gtrSG':
      return 'sg';
    case 'gtrES335':
      return 'semi';
    case 'gtrExplorer':
      return 'explorer';
    case 'gtrFlyingV':
      return 'flyingv';
    case 'gtrOffset':
      return 'offset';
    case 'bassRick':
      return 'rick';
    case 'bassViolin':
      return 'violinbass';
    case 'gtrDread':
      return 'dread';
    case 'gtrRound':
      return 'round';
    case 'gtrJumbo':
      return 'jumbo';
    case 'violin':
      return 'violin';
    case 'lute':
    case 'sitar':
      return 'lute';
    case 'guitar':
      return id.includes('classical') ? 'classical' : 'dread';
    case 'bass':
      return id.includes('acoustic') ? 'jumbo' : 'strat';
  }
  return 'strat';
}

export interface GuitarSpec {
  glyph: string;
  id: string;
  tint: string;
}

/**
 * Chitarra o basso lungo +y, fondo del corpo all'origine, piano verso +z.
 * Restituisce la lunghezza totale.
 */
export function guitar(m: M, spec: GuitarSpec, parent: THREE.Object3D): number {
  const bkey = bodyFor(spec.glyph, spec.id);
  const B = BODIES[bkey];
  const bass = /bass/i.test(spec.glyph) || /bass/.test(spec.id);
  const isViolinFamily = spec.glyph === 'violin';
  const L = B.len * (bass && !B.acoustic ? 1.05 : 1);
  const finish = B.acoustic ? (isViolinFamily ? '#7a3b16' : '#d7b07a') : shade(spec.tint, -0.2);
  const bodyMat = m.m('lacquer', finish);
  const T = B.thick;
  m.extrude(
    `gbody|${bkey}|${Math.round(L * 1000)}`,
    () => outline(B.pts, L, B.smooth !== false),
    T,
    bodyMat,
    [0, 0, 0],
    [0, 0, 0],
    0.004,
    parent,
  );
  // fasce più scure per acustiche e archi
  if (B.acoustic && !m.k.detail)
    m.extrude(
      `gside|${bkey}|${Math.round(L * 1000)}`,
      () => outline(B.pts, L * 1.004, B.smooth !== false),
      T * 0.85,
      m.m('lacquer', isViolinFamily ? '#4a210c' : '#5a3420'),
      [0, 0, -0.004],
      [0, 0, 0],
      0,
      parent,
    );
  // manico, tastiera, paletta
  const scale = isViolinFamily ? 0.33 : bass ? 0.86 : bkey === 'lute' ? (spec.id === 'sitar' ? 0.9 : 0.45) : 0.64;
  const neckLen = scale * (isViolinFamily ? 1 : 0.72);
  const neckW = isViolinFamily ? 0.028 : bass ? 0.045 : B.acoustic ? 0.05 : 0.044;
  const y0 = L * 0.93;
  m.box(
    neckW,
    neckLen,
    0.025,
    B.acoustic ? 'woodDark' : 'maple',
    [0, y0 + neckLen / 2, -0.004],
    0.006,
    [0, 0, 0],
    parent,
  );
  m.box(
    neckW * 0.98,
    neckLen + L * 0.25,
    0.006,
    isViolinFamily ? 'ebony' : /strat|tele/.test(bkey) ? 'maple' : 'woodDark',
    [0, y0 + neckLen / 2 - L * 0.12, T / 2 + 0.003],
    0.002,
    [0, 0, 0],
    parent,
  );
  const hy = y0 + neckLen;
  if (isViolinFamily) {
    // riccio
    m.box(0.03, 0.08, 0.035, bodyMat, [0, hy + 0.04, 0], 0.008, [0, 0, 0], parent);
    m.sphere(0.022, bodyMat, [0, hy + 0.09, 0.005], [1, 1, 1], parent, 12);
  } else {
    const fender = /strat|tele|offset|rick/.test(bkey) || (bass && !B.acoustic);
    const hw = fender ? 0.06 : 0.085;
    const hl = fender ? 0.17 : 0.18;
    m.box(
      hw,
      hl,
      0.016,
      fender ? 'maple' : 'ebony',
      [fender ? 0.012 : 0, hy + hl / 2, fender ? 0 : -0.01],
      0.006,
      [fender ? 0 : -0.25, 0, 0],
      parent,
    );
    // meccaniche
    if (!m.k.detail) {
      const n = bass ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const side = fender ? -1 : i % 2 ? 1 : -1;
        const yy = hy + 0.025 + (fender ? i : Math.floor(i / 2)) * (fender ? hl / n : hl / 3.2);
        m.cyl(
          0.006,
          0.03,
          'chrome',
          [side * (hw / 2 + 0.012) + (fender ? 0.012 : 0), yy, 0.0],
          [0, 0, Math.PI / 2],
          8,
          parent,
        );
      }
    }
  }
  if (!m.k.detail) {
    const front = T / 2 + 0.002;
    if (B.acoustic) {
      // buca con rosetta e ponte (archi: effe e ponticello)
      if (isViolinFamily) {
        for (const s of [-1, 1])
          m.box(0.006, L * 0.22, 0.003, 'ebony', [s * L * 0.11, L * 0.48, front], 0.001, [0, 0, s * 0.15], parent);
        m.box(0.06, 0.03, 0.006, 'maple', [0, L * 0.45, front + 0.012], 0.002, [Math.PI / 2, 0, 0], parent);
        m.box(0.05, L * 0.28, 0.004, 'ebony', [0, L * 0.12, front + 0.002], 0.002, [0, 0, 0], parent); // cordiera
      } else {
        m.cyl(L * 0.09, 0.004, 'ebony', [0, L * 0.66, front], [Math.PI / 2, 0, 0], 28, parent);
        m.ring(L * 0.11, 0.004, 'ivory', [0, L * 0.66, front], [0, 0, 0], parent);
        m.box(0.13, 0.02, 0.008, 'ebony', [0, L * 0.26, front + 0.002], 0.003, [0, 0, 0], parent);
      }
    } else {
      // pickup, ponte, manopole e battipenna
      const pu =
        bkey === 'lp' || bkey === 'sg' || bkey === 'semi' || bkey === 'explorer' || bkey === 'flyingv'
          ? 'hum'
          : 'single';
      const pickups = bass ? [0.45] : pu === 'hum' ? [0.42, 0.66] : [0.36, 0.52, 0.68];
      for (const y of pickups)
        m.box(
          pu === 'hum' ? 0.075 : 0.07,
          pu === 'hum' ? 0.04 : 0.018,
          0.008,
          pu === 'hum' ? 'chrome' : 'ivory',
          [0, L * y, front + 0.002],
          0.003,
          [0, 0, 0],
          parent,
        );
      m.box(0.08, 0.025, 0.01, 'chrome', [0, L * 0.24, front + 0.003], 0.003, [0, 0, 0], parent);
      for (let i = 0; i < 3; i++)
        m.cyl(
          0.01,
          0.012,
          pu === 'hum' ? 'brass' : 'ivory',
          [-L * 0.22 + i * 0.03, L * (0.2 + i * 0.07), front + 0.004],
          [Math.PI / 2, 0, 0],
          12,
          parent,
        );
    }
    // corde
    const n = bass ? 4 : isViolinFamily ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const sx = (i - (n - 1) / 2) * (neckW / (n + 1));
      m.box(0.0012, hy - L * 0.24, 0.0012, 'steel', [sx, (hy + L * 0.24) / 2, T / 2 + 0.008], 0, [0, 0, 0], parent);
    }
  }
  return hy + 0.18;
}

/** supporto da chitarra a treppiede basso con forcella per il manico */
function guitarStand(m: M, neckY: number) {
  const g = m.group();
  for (const s of [-1, 1]) {
    m.rod([0, 0.05, -0.12], [s * 0.16, 0.02, 0.18], 0.009, 'blackMetal', g);
    m.cyl(0.02, 0.05, 'rubber', [s * 0.15, 0.08, 0.17], [0, 0, 0], 10, g);
  }
  m.rod([0, 0.02, -0.15], [0, neckY, -0.06], 0.011, 'blackMetal', g);
  m.box(0.07, 0.03, 0.04, 'rubber', [0, neckY, -0.04], 0.01, [0, 0, 0], g);
  m.rod([-0.16, 0.12, 0.17], [0.16, 0.12, 0.17], 0.009, 'blackMetal', g);
}

export const guitarModel: ModelFn = (m, x) => {
  const id = x.id;
  if (x.glyph === 'steel') {
    // lap steel su supporto, pedal steel su gambe con pedali
    const pedal = id === 'pedal-steel';
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(
          0.015,
          x.h - 0.08,
          'chrome',
          [sx * (x.w / 2 - 0.06), (x.h - 0.08) / 2, sz * (x.d / 2 - 0.06)],
          [0, 0, 0],
          10,
        );
    m.box(x.w, 0.08, x.d * (pedal ? 0.9 : 0.5), m.m('lacquer', shade(x.tint, -0.2)), [0, x.h - 0.04, 0], 0.01);
    for (let i = 0; i < (pedal ? 10 : 6); i++)
      m.box(x.w * 0.85, 0.002, 0.002, 'steel', [0, x.h + 0.002, -x.d * 0.15 + i * 0.012], 0);
    if (pedal) {
      m.rod([-x.w * 0.3, 0.12, -x.d * 0.3], [x.w * 0.3, 0.12, -x.d * 0.3], 0.012, 'chrome');
      for (let i = 0; i < 3; i++)
        m.box(0.05, 0.02, 0.1, 'chrome', [-0.08 + i * 0.08, 0.06, -x.d * 0.35], 0.004, [0.3, 0, 0]);
    }
    return;
  }
  if (x.glyph === 'gtrstand') {
    // supporto multiplo o singolo
    const n = id.endsWith('-3') ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const g = m.group([(i - (n - 1) / 2) * 0.27, 0, 0]);
      const mm = m;
      mm.rod([0, 0.02, -0.15], [0, 0.75, -0.06], 0.011, 'blackMetal', g);
      for (const s of [-1, 1]) mm.rod([0, 0.05, -0.12], [s * 0.16, 0.02, 0.18], 0.009, 'blackMetal', g);
    }
    if (n > 1) m.box(x.w, 0.04, 0.05, 'blackMetal', [0, 0.06, -0.12], 0.006);
    return;
  }
  // banjo: tamburo con pelle e manico
  if (x.glyph === 'banjo') {
    guitarStand(m, 0.62);
    if (x.played) return;
    const g = m.group([0, 0.13, 0.05], [-0.18, 0, 0]);
    m.cyl(0.14, 0.07, 'woodDark', [0, 0.14, 0], [Math.PI / 2, 0, 0], 32, g);
    m.cyl(0.135, 0.004, 'head', [0, 0.14, 0.037], [Math.PI / 2, 0, 0], 32, g);
    m.ring(0.142, 0.006, 'chrome', [0, 0.14, 0.037], [0, 0, 0], g);
    m.box(0.04, 0.62, 0.025, 'woodDark', [0, 0.58, 0.02], 0.006, [0, 0, 0], g);
    return;
  }
  // archi grandi in piedi sul puntale, con supporto; piccoli e chitarre sul supporto
  const big = id === 'cello' || id === 'double-bass';
  if (x.played && !big) {
    // la chitarra è a tracolla del musicista: sul pavimento resta il supporto vuoto
    if (x.glyph === 'violin') {
      tripodBase(m, 0.2, 0.25, 0.007, m.group([0, 0, 0]));
      m.cyl(0.01, 0.55, 'blackMetal', [0, 0.27, 0], [0, 0, 0], 8);
      return;
    }
    const len = guitar(m, { glyph: x.glyph, id, tint: x.tint }, new THREE.Group());
    guitarStand(m, 0.1 + len * 0.62);
    return;
  }
  const g = m.group([0, big ? 0.05 : 0.1, 0.06], [big ? -0.12 : -0.2, 0, 0]);
  const len = guitar(m, { glyph: x.glyph, id, tint: x.tint }, g);
  if (big) {
    const s = id === 'double-bass' ? 2.9 : 1.95;
    g.scale.setScalar(s);
    g.position.y = 0.06 * s;
    m.rod([0, 0, 0.06], [0, 0.07 * s, 0.06], 0.005, 'chrome'); // puntale
    tripodBase(m, 0.25, 0.05, 0.008, m.group([0, 0, -0.25]));
  } else if (x.glyph === 'violin') {
    // violino/viola su supporto basso
    tripodBase(m, 0.2, 0.25, 0.007, m.group([0, 0, 0]));
    m.cyl(0.01, 0.55, 'blackMetal', [0, 0.27, 0], [0, 0, 0], 8);
    g.position.set(0, 0.5, 0.05);
  } else guitarStand(m, 0.1 + len * 0.62);
};

/** fiati: tubo conico, campana, chiavi; su supporto da strumento */
export function bell(
  m: M,
  at: V3,
  r: number,
  len: number,
  rot: V3,
  mat: 'brass' | 'chrome' = 'brass',
  parent?: THREE.Object3D,
) {
  m.lathe(
    'bell',
    [
      [0.12, 0],
      [0.15, 0.5],
      [0.25, 0.78],
      [0.5, 0.92],
      [1, 1],
      [0.98, 1.0],
    ],
    mat,
    at,
    rot,
    [r, len, r],
    32,
    parent,
  );
}

export const windModel: ModelFn = (m, x) => {
  const id = x.id;
  const peg = (h: number) => {
    tripodBase(m, 0.18, 0.12, 0.006);
    m.cyl(0.008, h, 'blackMetal', [0, h / 2, 0], [0, 0, 0], 8);
  };
  if (x.played) {
    // lo strumento è in mano al musicista: resta il supporto
    if (x.glyph === 'sax') {
      tripodBase(m, 0.22, 0.1, 0.007);
      m.cone(0.04, 0.06, 0.12, 'blackMetal', [0, 0.16, 0], [0, 0, 0], 16);
      return;
    }
    if (x.glyph === 'horn') {
      tripodBase(m, 0.25, 0.1, 0.007);
      m.cyl(0.01, 0.3, 'blackMetal', [0, 0.25, 0], [0, 0, 0], 8);
      return;
    }
    if (x.glyph !== 'harp' && x.glyph !== 'harmonica') return peg(x.glyph === 'trombone' ? 0.4 : 0.35);
  }
  switch (x.glyph) {
    case 'sax': {
      const k = id.includes('baritone') ? 1.5 : id.includes('tenor') ? 1.2 : id.includes('soprano') ? 0.8 : 1;
      // supporto a cono, corpo a J, campana in alto, collo e bocchino
      tripodBase(m, 0.22, 0.1, 0.007);
      m.cone(0.04, 0.06, 0.12, 'blackMetal', [0, 0.16, 0], [0, 0, 0], 16);
      if (id.includes('soprano')) {
        m.cone(0.008, 0.03, 0.6, 'brass', [0, 0.52, 0], [0, 0, 0], 16);
        bell(m, [0, 0.2, 0], 0.035, 0.06, [Math.PI, 0, 0]);
        return;
      }
      const g = m.group([0, 0.18, 0]);
      m.cone(0.016 * k, 0.04 * k, 0.48 * k, 'brass', [0, 0.32 * k, 0], [0, 0, 0.06], 20, false, g);
      m.ring(0.05 * k, 0.018 * k, 'brass', [0.02 * k, 0.07 * k, 0], [0, 0, 0], g);
      bell(m, [0.08 * k, 0.07 * k, 0], 0.065 * k, 0.32 * k, [0, 0, -0.15], 'brass', g);
      m.rod([-0.02 * k, 0.55 * k, 0], [0.04 * k, 0.65 * k, -0.04 * k], 0.008 * k, 'brass', g);
      if (!m.k.detail)
        for (let i = 0; i < 6; i++)
          m.cyl(0.008, 0.006, 'ivory', [-0.035 * k, (0.2 + i * 0.05) * k, 0.02], [0, 0, Math.PI / 2], 10, g);
      return;
    }
    case 'trumpet': {
      // tromba sul supporto a piolo, campana in alto
      peg(0.35);
      const g = m.group([0, 0.42, 0], [0, 0, 0]);
      bell(m, [0, 0.0, 0], 0.06, 0.25, [0, 0, 0], 'brass', g);
      m.rod([0, -0.02, 0.02], [0, -0.3, 0.02], 0.007, 'brass', g);
      m.rod([0, -0.02, -0.04], [0, -0.3, -0.04], 0.007, 'brass', g);
      for (let i = 0; i < 3; i++) m.cyl(0.011, 0.07, 'chrome', [0, -0.15, -0.01 + i * 0.0], [Math.PI / 2, 0, 0], 10, g);
      return;
    }
    case 'trombone': {
      peg(0.4);
      const g = m.group([0, 0.45, 0]);
      bell(m, [0, 0.0, 0.05], 0.1, 0.35, [0, 0, 0], 'brass', g);
      m.rod([0, 0.1, -0.06], [0, 0.95, -0.06], 0.007, 'brass', g);
      m.rod([0, 0.1, -0.1], [0, 0.95, -0.1], 0.007, 'brass', g);
      m.rod([0, 0.95, -0.06], [0, 0.95, -0.1], 0.007, 'brass', g);
      return;
    }
    case 'horn': {
      const tuba = id === 'tuba';
      tripodBase(m, 0.25, 0.1, 0.007);
      const R = tuba ? 0.2 : 0.14;
      const y = tuba ? 0.55 : 0.5;
      m.cyl(0.01, y - 0.25, 'blackMetal', [0, (y - 0.25) / 2 + 0.1, 0], [0, 0, 0], 8);
      m.ring(R, tuba ? 0.035 : 0.012, 'brass', [0, y, 0], [0, Math.PI / 2, 0]);
      if (!m.k.detail) m.ring(R * 0.7, 0.01, 'brass', [0, y, 0], [0, Math.PI / 2, 0]);
      bell(m, [0, y + R * 0.3, R * 0.6], tuba ? 0.2 : 0.15, tuba ? 0.4 : 0.25, tuba ? [0, 0, 0] : [-1.9, 0, 0]);
      return;
    }
    case 'woodwind': {
      const flute = id === 'flute' || id === 'piccolo-fl';
      if (flute) {
        peg(0.45);
        m.cyl(0.0095, id === 'flute' ? 0.67 : 0.32, 'chrome', [0, 0.62, 0], [0, 0, 0], 14);
        if (!m.k.detail)
          for (let i = 0; i < 6; i++) m.cyl(0.008, 0.004, 'chrome', [0, 0.45 + i * 0.05, 0.01], [Math.PI / 2, 0, 0], 8);
        return;
      }
      const k = id === 'bassoon' ? 1.4 : id === 'bass-clarinet' ? 1.25 : 1;
      peg(0.2);
      m.cone(
        0.011 * k,
        0.017 * k,
        0.6 * k,
        id === 'bassoon' ? m.m('wood', '#6a3a1a') : 'ebony',
        [0, 0.25 + 0.3 * k, 0],
        [0, 0, 0],
        16,
      );
      bell(m, [0, 0.25, 0], 0.035 * k, 0.07, [Math.PI, 0, 0], id === 'bass-clarinet' ? 'chrome' : 'brass');
      if (!m.k.detail)
        for (let i = 0; i < 7; i++)
          m.cyl(0.006, 0.02, 'chrome', [0, 0.3 + i * 0.07 * k, 0.014], [Math.PI / 2, 0, 0], 8);
      return;
    }
    case 'harmonica': {
      // supporto a collo per armonica su asta tonda
      m.cyl(0.13, 0.03, 'blackMetal', [0, 0.015, 0], [0, 0, 0], 24);
      m.cyl(0.009, x.h, 'chrome', [0, x.h / 2, 0], [0, 0, 0], 10);
      m.box(0.1, 0.025, 0.03, 'chrome', [0, x.h + 0.02, -0.05], 0.004);
      return;
    }
    case 'harp': {
      // arpa: colonna, collo curvo, cassa armonica e corde
      const H = 1.75;
      m.cyl(0.035, H, m.m('lacquer', '#c79a56'), [-0.28, H / 2, 0], [0, 0, 0], 16);
      m.box(0.14, 1.4, 0.18, m.m('lacquer', '#a0703a'), [0.12, 0.75, 0], 0.03, [0, 0, -0.38]);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.28, H, 0),
        new THREE.Vector3(0, H - 0.05, 0),
        new THREE.Vector3(0.25, H - 0.25, 0),
        new THREE.Vector3(0.38, 1.35, 0),
      ]);
      if (!m.k.detail) m.part(new THREE.TubeGeometry(curve, 24, 0.035, 8), m.m('lacquer', '#c79a56'));
      m.box(0.6, 0.1, 0.4, m.m('lacquer', '#c79a56'), [0, 0.05, 0], 0.02);
      if (!m.k.detail)
        for (let i = 0; i < 16; i++) {
          const t = i / 15;
          m.rod([-0.2 + t * 0.55, 0.28 + t * 1.05, 0], [-0.2 + t * 0.48, H - 0.04 - t * 0.2, 0], 0.0012, 'ivory');
        }
      return;
    }
    case 'bagpipe': {
      peg(0.6);
      m.sphere(0.15, m.m('fabric', x.tint), [0, 0.75, 0], [1, 0.8, 0.7]);
      for (let i = 0; i < 3; i++)
        m.rod([-0.05 + i * 0.05, 0.8, 0], [-0.15 + i * 0.12, 1.25 - i * 0.12, -0.05], 0.01, 'ebony');
      return;
    }
  }
  m.box(x.w, x.h, x.d, m.m('paint', x.tint), [0, x.h / 2, 0], 0.01);
};

/**
 * Fiato in mano al musicista, nel riferimento della bocca (origine sulle labbra,
 * +z davanti al viso, +x alla sinistra del musicista). Solo la vista 3D lo usa.
 */
export function heldWind(m: M, glyph: string, id: string, mouth: THREE.Object3D) {
  switch (glyph) {
    case 'trumpet': {
      // canneggio orizzontale, pistoni in alto, campana in avanti
      const g = m.group([0, -0.02, 0], [0.12, 0, 0], mouth);
      m.cyl(0.006, 0.03, 'chrome', [0, 0, 0.015], [Math.PI / 2, 0, 0], 10, g); // bocchino
      m.rod([0, 0, 0.03], [0, 0, 0.3], 0.006, 'brass', g);
      m.rod([0, -0.045, 0.08], [0, -0.045, 0.3], 0.006, 'brass', g);
      for (let i = 0; i < 3; i++) m.cyl(0.009, 0.075, 'chrome', [0, -0.02, 0.13 + i * 0.026], [0, 0, 0], 10, g);
      bell(m, [0, 0, 0.27], id === 'flugelhorn' ? 0.07 : 0.06, 0.24, [Math.PI / 2, 0, 0], 'brass', g);
      return;
    }
    case 'trombone': {
      const g = m.group([0, -0.02, 0], [0.18, 0, 0], mouth);
      m.cyl(0.007, 0.03, 'chrome', [0, 0, 0.015], [Math.PI / 2, 0, 0], 10, g);
      // coulisse in avanti e in basso, campana alla sinistra sopra la spalla
      m.rod([0, 0, 0.03], [0, 0, 0.75], 0.007, 'chrome', g);
      m.rod([0, -0.07, 0.03], [0, -0.07, 0.75], 0.007, 'chrome', g);
      m.rod([0, 0, 0.75], [0, -0.07, 0.75], 0.007, 'chrome', g);
      m.rod([0.07, 0.01, 0.0], [0.07, 0.01, 0.3], 0.007, 'brass', g);
      bell(m, [0.07, 0.01, 0.3], 0.1, 0.32, [Math.PI / 2, 0, 0], 'brass', g);
      return;
    }
    case 'sax': {
      const k = id.includes('baritone') ? 1.4 : id.includes('tenor') ? 1.15 : 1;
      if (id.includes('soprano')) {
        const g = m.group([0, 0, 0], [-0.75, 0, 0], mouth);
        m.cone(0.008, 0.03, 0.6, 'brass', [0, -0.3, 0], [0, 0, 0], 16, false, g);
        bell(m, [0, -0.6, 0], 0.035, 0.06, [Math.PI, 0, 0], 'brass', g);
        return;
      }
      // collo in giù, corpo a J davanti al busto, campana in su alla destra della gamba
      const g = m.group([0, 0, 0], [0, 0.35, 0], mouth);
      m.rod([0, 0, 0.01], [0, -0.06 * k, 0.12], 0.007 * k, 'brass', g);
      const body = m.group([0, -0.08 * k, 0.15], [-0.12, 0, 0.18], g);
      m.cone(0.018 * k, 0.04 * k, 0.48 * k, 'brass', [0, -0.24 * k, 0], [0, 0, 0], 20, false, body);
      m.ring(0.045 * k, 0.018 * k, 'brass', [0.04 * k, -0.5 * k, 0], [0, 0, 0], body);
      bell(m, [0.09 * k, -0.48 * k, 0], 0.06 * k, 0.26 * k, [0, 0, -0.15], 'brass', body);
      if (!m.k.detail)
        for (let i = 0; i < 6; i++)
          m.cyl(0.008, 0.006, 'ivory', [-0.02 * k, (-0.1 - i * 0.05) * k, 0.03], [Math.PI / 2, 0, 0], 10, body);
      return;
    }
    case 'woodwind': {
      if (id === 'flute' || id === 'piccolo-fl') {
        // traverso: verso la destra del musicista, appena inclinato
        const len = id === 'flute' ? 0.67 : 0.32;
        const g = m.group([0.05, -0.005, 0.02], [0, 0.25, -0.12], mouth);
        m.cyl(0.0095, len, 'chrome', [-len / 2 + 0.05, 0, 0], [0, 0, Math.PI / 2], 14, g);
        if (!m.k.detail)
          for (let i = 0; i < 6; i++) m.cyl(0.008, 0.004, 'chrome', [-0.12 - i * 0.06, 0.01, 0], [0, 0, 0], 8, g);
        return;
      }
      const k = id === 'bassoon' ? 1.4 : id === 'bass-clarinet' ? 1.25 : 1;
      // clarinetto, oboe, fagotto: dalla bocca in basso e in avanti
      const g = m.group([0, 0, 0.01], [-2.35, 0, 0], mouth);
      const wood = id === 'bassoon' ? m.m('wood', '#6a3a1a') : m.m('ebony');
      m.cone(0.011 * k, 0.017 * k, 0.6 * k, wood, [0, 0.3 * k, 0], [0, 0, 0], 16, false, g);
      bell(m, [0, 0.6 * k, 0], 0.035 * k, 0.07, [0, 0, 0], id === 'bass-clarinet' ? 'chrome' : 'brass', g);
      if (!m.k.detail)
        for (let i = 0; i < 7; i++)
          m.cyl(0.006, 0.02, 'chrome', [0, (0.1 + i * 0.07) * k, 0.014], [Math.PI / 2, 0, 0], 8, g);
      return;
    }
    case 'horn': {
      // corno e tuba tenuti davanti al petto
      const tuba = id === 'tuba';
      const R = tuba ? 0.2 : 0.14;
      const g = m.group([0.02, tuba ? -0.38 : -0.24, tuba ? 0.22 : 0.18], [0, 0, 0], mouth);
      m.rod([-0.02, tuba ? 0.38 : 0.24, -0.16], [0, R * 0.6, -0.02], 0.006, 'brass', g);
      m.ring(R, tuba ? 0.035 : 0.012, 'brass', [0, 0, 0], [0, Math.PI / 2, 0], g);
      if (!m.k.detail) m.ring(R * 0.7, 0.01, 'brass', [0, 0, 0], [0, Math.PI / 2, 0], g);
      bell(
        m,
        tuba ? [0, R * 0.4, 0.05] : [-0.08, -R * 0.3, 0.06],
        tuba ? 0.2 : 0.15,
        tuba ? 0.42 : 0.25,
        tuba ? [0, 0, 0] : [0, 0, 1.6],
        'brass',
        g,
      );
      return;
    }
    case 'bagpipe': {
      const g = m.group([0.16, -0.32, 0.1], [0, 0, 0], mouth);
      m.rod([-0.16, 0.32, 0], [-0.02, 0.1, 0], 0.008, 'ebony', g);
      m.sphere(0.15, m.m('fabric', '#3b2a5a'), [0, 0, 0], [0.8, 0.9, 0.7], g);
      for (let i = 0; i < 3; i++) m.rod([0, 0.08, -0.02], [0.05 + i * 0.05, 0.55 - i * 0.1, -0.12], 0.01, 'ebony', g);
      m.rod([-0.02, -0.08, 0.05], [-0.1, -0.4, 0.1], 0.01, 'ebony', g); // chanter
      return;
    }
  }
}
