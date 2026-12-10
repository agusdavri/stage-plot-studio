/**
 * Backline: amplificatori (combo, testate, casse, stack) con tolex, tela, pannello
 * comandi e manopole; pedaliere e multieffetto; tastiere su supporto a X, organi,
 * pianoforti a coda e verticali; postazioni elettroniche e DJ.
 * Il fronte di ampli e casse guarda +z; le tastiere hanno i tasti verso -z (musicista).
 */
import * as THREE from 'three';
import { shade } from '../kit/materials';
import { sharedGeo, type M } from '../kit/model';
import { flightCase, rackCase, rackUnit } from './generic';
import { xStand } from './hardware';
import type { ModelFn } from './types';

type V3 = [number, number, number];

/** maniglia in pelle/plastica sul tetto */
function handle(m: M, y: number, z = 0, w = 0.22, parent?: THREE.Object3D) {
  m.box(w, 0.025, 0.04, 'rubber', [0, y + 0.03, z], 0.012, [0, 0, 0], parent);
  for (const s of [-1, 1]) m.box(0.035, 0.03, 0.05, 'chrome', [(s * w) / 2, y + 0.012, z], 0.006, [0, 0, 0], parent);
}

/** angolari in metallo sugli 8 vertici */
function corners(m: M, w: number, h: number, d: number, y0 = 0, mat: 'chrome' | 'blackMetal' = 'chrome') {
  if (m.k.detail) return;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const sy of [0, 1]) m.sphere(0.03, mat, [(sx * w) / 2, y0 + sy * h, (sz * d) / 2], [1, 1, 1], undefined, 10);
}

/** riga di manopole su un pannello verticale verso +z */
function knobs(
  m: M,
  n: number,
  x0: number,
  x1: number,
  y: number,
  z: number,
  mat: 'chrome' | 'plastic' | 'ivory' = 'plastic',
  r = 0.012,
) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
    m.cyl(r, 0.02, mat, [x, y, z + 0.01], [Math.PI / 2, 0, 0], 14);
    if (!m.k.detail) m.cyl(r * 0.35, 0.004, 'chrome', [x, y, z + 0.021], [Math.PI / 2, 0, 0], 8);
  }
}

/** frontale in tela con bordo (piping) */
function grilleFront(m: M, w: number, h: number, z: number, y: number, cloth?: string, piping = true) {
  m.box(w, h, 0.01, m.m('grille', cloth), [0, y, z], 0.003);
  if (piping && !m.k.detail) {
    for (const sy of [-1, 1]) m.box(w + 0.01, 0.008, 0.012, 'ivory', [0, y + (sy * h) / 2, z + 0.002], 0.003);
    for (const sx of [-1, 1]) m.box(0.008, h, 0.012, 'ivory', [(sx * w) / 2, y, z + 0.002], 0.003);
  }
}

/** coni visibili dietro la tela (solo in pieno dettaglio, appena accennati) */
function speakerCones(m: M, cols: number, rows: number, w: number, h: number, y: number, z: number, r: number) {
  if (m.k.detail) return;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + (w / cols) * (i + 0.5);
      const yy = y - h / 2 + (h / rows) * (j + 0.5);
      m.cone(r * 0.25, r, 0.04, 'cone', [x, yy, z - 0.03], [-Math.PI / 2, 0, 0], 20, true);
    }
}

export function combo(m: M, w: number, h: number, d: number, id: string) {
  const tweed = /bassman/.test(id);
  const topControls = /ac30/.test(id);
  const wide = /jc-120|stereo/.test(id);
  const body = tweed ? m.m('lacquer', '#b8935c') : m.m('tolex');
  m.box(w, h, d, body, [0, h / 2, 0], 0.02);
  const panelH = topControls ? 0 : Math.min(0.11, h * 0.22);
  const grilleH = h - panelH - 0.05;
  const cloth = tweed ? '#5a4a3a' : /ac30/.test(id) ? '#6b4a3a' : wide ? '#262626' : '#3d3d40';
  grilleFront(m, w - 0.05, grilleH, d / 2 + 0.002, 0.025 + grilleH / 2, cloth, !tweed && !wide);
  const n = /212|twin|ac30|jc-120|stereo|410/.test(id) ? 2 : 1;
  speakerCones(
    m,
    n,
    /410/.test(id) ? 2 : 1,
    w - 0.05,
    grilleH,
    0.025 + grilleH / 2,
    d / 2,
    Math.min(0.15, grilleH * 0.4),
  );
  if (panelH) {
    // pannello comandi frontale (stile anni '60): metallo e manopole
    const py = h - 0.025 - panelH / 2;
    m.box(w - 0.06, panelH, 0.008, tweed ? 'brass' : wide ? 'darkMetal' : 'steel', [0, py, d / 2 + 0.002], 0.002);
    knobs(
      m,
      Math.max(4, Math.round(w / 0.06)),
      -w / 2 + 0.08,
      w / 2 - 0.12,
      py,
      d / 2 + 0.004,
      tweed ? 'plastic' : 'plastic',
    );
    m.cyl(0.008, 0.008, m.m('led', '#ff3b30'), [w / 2 - 0.06, py, d / 2 + 0.008], [Math.PI / 2, 0, 0], 10);
  } else {
    // comandi sul tetto, verso il retro
    m.box(w * 0.7, 0.012, 0.09, 'brass', [0, h + 0.004, -d * 0.18], 0.003);
    for (let i = 0; i < 8; i++)
      m.cyl(0.011, 0.018, 'plastic', [-w * 0.3 + i * w * 0.085, h + 0.018, -d * 0.18], [0, 0, 0], 12);
  }
  handle(m, h, topControls ? d * 0.12 : 0, Math.min(0.28, w * 0.4));
  corners(m, w, h, d, 0, 'blackMetal');
}

export function head(m: M, w: number, h: number, d: number, y0: number, id: string) {
  const gold = /jcm|jvm|marshall/.test(id);
  const orange = /orange/.test(id);
  const body = orange ? m.m('lacquer', '#d9661f') : m.m('tolex');
  m.box(w, h, d, body, [0, y0 + h / 2, 0], 0.012);
  // frontale: metà superiore tela/griglia, metà inferiore pannello comandi
  const ph = h * 0.42;
  m.box(
    w - 0.04,
    ph,
    0.008,
    gold ? 'brass' : orange ? 'ivory' : 'steel',
    [0, y0 + 0.025 + ph / 2, d / 2 + 0.002],
    0.002,
  );
  knobs(
    m,
    Math.max(5, Math.round(w / 0.065)),
    -w / 2 + 0.1,
    w / 2 - 0.12,
    y0 + 0.025 + ph / 2,
    d / 2 + 0.004,
    gold ? 'plastic' : 'chrome',
    0.011,
  );
  m.box(
    w - 0.04,
    h - ph - 0.05,
    0.008,
    m.m('grille', orange ? '#2a2a2a' : '#2e2e30'),
    [0, y0 + 0.025 + ph + (h - ph - 0.05) / 2, d / 2 + 0.002],
    0.002,
  );
  m.box(0.02, 0.012, 0.01, m.m('led', '#ff9f1c'), [w / 2 - 0.05, y0 + 0.025 + ph / 2, d / 2 + 0.008], 0.002);
  handle(m, y0 + h, 0, Math.min(0.24, w * 0.38));
  corners(m, w, h, d, y0, 'blackMetal');
}

export function cab(m: M, w: number, h: number, d: number, y0: number, id: string) {
  const slant = /1960a|rectifier|ppc|gtr-cab-412|gtr-stack/.test(id) && h > 0.6 && !/bass/.test(id);
  const bass = /bass|ampeg|svt/.test(id);
  const orange = /orange/.test(id);
  const body = orange ? m.m('lacquer', '#d9661f') : m.m('tolex');
  if (slant) {
    // 4×12 con la metà superiore inclinata
    const lower = h * 0.55;
    m.box(w, lower, d, body, [0, y0 + lower / 2, 0], 0.015);
    m.box(w, h - lower, d * 0.88, body, [0, y0 + lower + (h - lower) / 2, -d * 0.06], 0.015);
    const g = m.group([0, y0 + lower, d / 2 - 0.01], [-0.12, 0, 0]);
    m.box(
      w - 0.06,
      h - lower - 0.04,
      0.01,
      m.m('grille', '#3a3a3c'),
      [0, (h - lower - 0.04) / 2, 0],
      0.003,
      [0, 0, 0],
      g,
    );
    grilleFront(m, w - 0.06, lower - 0.04, d / 2 + 0.002, y0 + lower / 2 + 0.01, '#3a3a3c', true);
  } else {
    m.box(w, h, d, body, [0, y0 + h / 2, 0], 0.015);
    if (bass && !/pf-115/.test(id)) {
      // griglia metallica forata (cassa da basso)
      m.box(w - 0.04, h - 0.04, 0.012, 'grilleMetal', [0, y0 + h / 2, d / 2 + 0.003], 0.004);
      if (h > 1) m.box(w - 0.04, 0.03, 0.016, 'tolex', [0, y0 + h / 2, d / 2 + 0.006], 0.004);
    } else grilleFront(m, w - 0.05, h - 0.05, d / 2 + 0.002, y0 + h / 2, orange ? '#2a2a2a' : '#3a3a3c', !orange);
  }
  // maniglie laterali incassate e ruote
  if (!m.k.detail)
    for (const s of [-1, 1]) m.box(0.012, 0.05, 0.14, 'blackMetal', [(s * w) / 2 + s * 0.003, y0 + h * 0.6, 0], 0.004);
  if (y0 === 0 && h > 0.55 && !m.k.detail)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.03, 0.03, 'rubber', [sx * (w / 2 - 0.06), -0.0, sz * (d / 2 - 0.06)], [0, 0, Math.PI / 2], 12);
  corners(m, w, h, d, y0, 'chrome');
}

export const ampModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'combo':
      return combo(m, w, h, d, id);
    case 'head':
      // testata appoggiata su un case o direttamente a terra
      if (h < 0.4) return head(m, w, h, d, 0, id);
      return head(m, w, 0.28, d, h - 0.28, id);
    case 'cab': {
      if (id === 'gtr-stack') {
        cab(m, w, 0.76, d, 0, 'gtr-cab-412');
        head(m, w, 0.28, d * 0.75, 0.76, 'gtr-head-100');
        return;
      }
      if (id === 'bass-stack') {
        cab(m, w, 0.58, d, 0, 'bass-cab-115');
        cab(m, w, 0.58, d, 0.58, 'bass-cab-410');
        head(m, w * 0.9, 0.2, d * 0.8, 1.16, 'bass-head');
        return;
      }
      return cab(m, w, h, d, 0, id);
    }
    case 'leslie': {
      // cabinet rotante in legno con feritoie
      m.box(w, h, d, m.m('wood', '#6b3f22'), [0, h / 2, 0], 0.015);
      for (const y of [h * 0.78, h * 0.3]) {
        for (let i = 0; i < 6; i++)
          m.box(w * 0.7, 0.012, 0.012, 'woodDark', [0, y - 0.07 + i * 0.028, d / 2 + 0.006], 0.003);
      }
      m.box(w + 0.02, 0.03, d + 0.02, m.m('wood', '#6b3f22'), [0, h + 0.015, 0], 0.01);
      return;
    }
    case 'ampstand': {
      // supporto inclinato per combo
      for (const s of [-1, 1]) {
        m.rod([s * w * 0.4, 0, -d / 2], [s * w * 0.4, h, d / 2], 0.012, 'blackMetal');
        m.rod([s * w * 0.4, 0, d / 2], [s * w * 0.4, h * 0.5, -d / 2], 0.012, 'blackMetal');
      }
      m.rod([-w * 0.4, h, d / 2], [w * 0.4, h, d / 2], 0.012, 'blackMetal');
      return;
    }
  }
  flightCase(m, w, h, d);
};

/** pedale singolo: scatola colorata con manopole e interruttore a pedale */
function pedal(m: M, at: V3, w: number, d: number, color: string, parent?: THREE.Object3D) {
  m.box(w, 0.05, d, m.m('paint', color), [at[0], at[1] + 0.025, at[2]], 0.006, [0, 0, 0], parent);
  for (let i = 0; i < 3; i++)
    m.cyl(
      0.007,
      0.012,
      'plastic',
      [at[0] - w / 3 + (i * w) / 3, at[1] + 0.056, at[2] - d * 0.25],
      [0, 0, 0],
      10,
      parent,
    );
  m.cyl(0.006, 0.014, 'chrome', [at[0], at[1] + 0.058, at[2] + d * 0.22], [0, 0, 0], 10, parent);
  if (!m.k.detail)
    m.cyl(0.0025, 0.004, m.m('led', '#ff3b30'), [at[0] + w * 0.3, at[1] + 0.052, at[2]], [0, 0, 0], 6, parent);
}

const PEDAL_COLORS = ['#1f5fbf', '#e2b100', '#2f9e44', '#e8590c', '#c92a2a', '#adb5bd', '#7048e8', '#f2f2f2'];

export const fxModel: ModelFn = (m, x) => {
  const { w, d, h } = x;
  if (x.glyph === 'pedalboard') {
    // tavola inclinata con velcro e pedali in fila, verso il musicista (-z)
    const g = m.group([0, 0, 0], [0.12, 0, 0]);
    m.box(w, 0.035, d, 'darkMetal', [0, 0.03, 0], 0.006, [0, 0, 0], g);
    m.box(w - 0.02, 0.003, d - 0.02, 'fabric', [0, 0.049, 0], 0, [0, 0, 0], g);
    const n = Math.max(3, Math.round(w / 0.085));
    for (let i = 0; i < n; i++) {
      const pw = 0.072;
      pedal(m, [-w / 2 + (w / n) * (i + 0.5), 0.05, d * 0.12], pw, 0.12, PEDAL_COLORS[i % PEDAL_COLORS.length], g);
    }
    if (d > 0.3) m.box(w * 0.4, 0.06, 0.09, 'darkMetal', [w * 0.2, 0.08, -d * 0.3], 0.006, [0, 0, 0], g); // alimentatore/tuner
    return;
  }
  if (x.glyph === 'floorfx') {
    // multieffetto da pavimento: schermo e interruttori
    const H = Math.max(0.06, h);
    m.box(w, H * 0.6, d, 'darkMetal', [0, H * 0.3, 0], 0.01);
    const g = m.group([0, H * 0.6, 0], [0.1, 0, 0]);
    m.box(w, 0.012, d, 'blackMetal', [0, 0, 0], 0.004, [0, 0, 0], g);
    m.box(w * 0.4, 0.004, d * 0.22, m.m('screen', '#5aa7ff'), [0, 0.008, d * 0.25], 0.002, [0, 0, 0], g);
    const cols = Math.max(4, Math.round(w / 0.08));
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < cols; i++)
        m.cyl(
          0.011,
          0.012,
          'chrome',
          [-w / 2 + (w / cols) * (i + 0.5), 0.012, -d * 0.05 - r * d * 0.3],
          [0, 0, 0],
          12,
          g,
        );
    if (!m.k.detail)
      for (let i = 0; i < 6; i++)
        m.cyl(0.008, 0.012, 'plastic', [-w * 0.32 + i * w * 0.13, 0.012, d * 0.42], [0, 0, 0], 10, g);
    return;
  }
  flightCase(m, w, h, d);
};

/** piano tastiera con tasti (texture per ottava, UV ripetuto) */
function keybed(m: M, octaves: number, w: number, depth: number, at: V3, parent?: THREE.Object3D) {
  const n = Math.max(1, Math.round(octaves * 4) / 4);
  const geo = sharedGeo(`keybed|${n}`, () => {
    const g = new THREE.PlaneGeometry(1, 1);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const keysMat = m.m('keys');
  const mapped = keysMat as THREE.MeshStandardMaterial;
  if (mapped.map) mapped.map.wrapS = THREE.RepeatWrapping;
  // i tasti si leggono dal lato del musicista: il fronte (v = 0) verso -z
  return m.part(geo, keysMat, at, [0, Math.PI, 0], [w, 1, depth], parent);
}

/** tastiera (stage piano, synth, organo combo): corpo, tasti, pannello, rotelle */
export function keyboard(
  m: M,
  w: number,
  d: number,
  y: number,
  tint: string,
  kind: 'stage' | 'synth' | 'organ' | 'ep' = 'stage',
  parent?: THREE.Object3D,
) {
  const body =
    kind === 'organ'
      ? m.m('lacquer', shade(tint, -0.1))
      : kind === 'synth'
        ? m.m('plasticGloss', '#1b1c1f')
        : m.m('plasticGloss', '#141416');
  const D = Math.max(0.25, d);
  m.box(w, 0.1, D, body, [0, y + 0.05, 0], 0.012, [0, 0, 0], parent);
  const keyW = w - 0.12;
  const oct = keyW / 0.165;
  // tasti: il musicista sta a -z
  m.box(keyW + 0.01, 0.02, 0.16, 'rubber', [0.03, y + 0.09, -D / 2 + 0.085], 0.003, [0, 0, 0], parent);
  keybed(m, oct, keyW, 0.15, [0.03, y + 0.101, -D / 2 + 0.085], parent);
  // pannello comandi dietro ai tasti
  const py = y + 0.101;
  m.box(w - 0.04, 0.004, D - 0.2, 'panel', [0, py, D / 2 - (D - 0.2) / 2 - 0.02], 0.001, [0, 0, 0], parent);
  if (!m.k.detail) {
    const n = Math.max(4, Math.round(w / 0.07));
    for (let i = 0; i < n; i++)
      m.cyl(
        0.009,
        0.014,
        'plastic',
        [-w / 2 + 0.08 + (i * (w - 0.16)) / (n - 1), py + 0.007, D / 2 - 0.06],
        [0, 0, 0],
        10,
        parent,
      );
    m.box(0.12, 0.004, 0.04, m.m('screen', '#5aa7ff'), [0, py + 0.003, D / 2 - 0.11], 0.001, [0, 0, 0], parent);
    // rotelle pitch/mod a sinistra del musicista (+x)
    for (const k of [0, 1])
      m.cyl(
        0.022,
        0.012,
        'rubber',
        [w / 2 - 0.035 - k * 0.025, y + 0.1, -D / 2 + 0.09],
        [0, 0, Math.PI / 2],
        16,
        parent,
      );
    // drawbar per l'organo
    if (kind === 'organ')
      for (let i = 0; i < 9; i++)
        m.box(
          0.012,
          0.03,
          0.012,
          i % 3 ? 'ivory' : 'ebony',
          [-0.15 + i * 0.025, py + 0.015, D / 2 - 0.05],
          0.002,
          [0, 0, 0],
          parent,
        );
  }
  // fianchi in legno per stage piano ed EP
  if (kind === 'ep' || kind === 'stage')
    for (const s of [-1, 1])
      m.box(
        0.03,
        0.12,
        D,
        kind === 'ep' ? 'woodDark' : m.m('lacquer', shade(tint, -0.35)),
        [(s * (w - 0.03)) / 2, y + 0.06, 0],
        0.008,
        [0, 0, 0],
        parent,
      );
}

export const keysModel: ModelFn = (m, x) => {
  const { w, d, h, id, tint } = x;
  switch (x.glyph) {
    case 'grandpiano':
      return grandPiano(m, w, d);
    case 'upright': {
      m.box(w, h, d * 0.55, 'ebony', [0, h / 2, -d * 0.2], 0.02);
      m.box(w, 0.06, d * 0.45, 'ebony', [0, 0.72, d * 0.08], 0.01);
      keybed(m, 7.3, w - 0.15, 0.15, [0, 0.755, d * 0.2]);
      // per un verticale il pianista sta davanti ai tasti, verso +z
      for (const s of [-1, 1]) m.box(0.05, 0.7, 0.06, 'ebony', [(s * (w - 0.05)) / 2, 0.35, d * 0.25], 0.01);
      m.box(w * 0.5, 0.25, 0.02, 'ebony', [0, 0.95, d * 0.02], 0.005, [-0.15, 0, 0]);
      return;
    }
    case 'organ': {
      if (id === 'organ-tonewheel') {
        // consolle in legno con due manuali, gambe e pedaliera
        const top = 0.95;
        m.box(w, 0.55, d, m.m('wood', '#5a3420'), [0, top - 0.05, 0], 0.012);
        for (const s of [-1, 1])
          m.box(0.05, top - 0.3, d * 0.9, m.m('wood', '#5a3420'), [(s * (w - 0.05)) / 2, (top - 0.3) / 2, 0], 0.01);
        for (const k of [0, 1]) {
          m.box(w - 0.14, 0.03, 0.17, 'woodDark', [0, top + 0.01 + k * 0.08, -d / 2 + 0.06 + k * 0.1], 0.004);
          keybed(m, 5, w - 0.2, 0.15, [0, top + 0.027 + k * 0.08, -d / 2 + 0.06 + k * 0.1]);
        }
        for (let i = 0; i < 9; i++)
          m.box(0.012, 0.04, 0.012, i % 3 ? 'ivory' : 'ebony', [-0.2 + i * 0.03, top + 0.2, -d / 2 + 0.3], 0.002);
        m.box(w * 0.7, 0.05, 0.4, 'woodDark', [0, 0.03, -d / 2 - 0.15], 0.008, [0.05, 0, 0]);
        return;
      }
      if (h < 0.5) {
        // armonium da pavimento
        m.box(w, h * 0.8, d, m.m('wood', '#7a4a2a'), [0, h * 0.4, 0], 0.01);
        keybed(m, 3, w - 0.08, 0.12, [0, h * 0.8 + 0.001, -d / 2 + 0.08]);
        return;
      }
      xStand(m, w, h - 0.02, 0.45);
      return keyboard(m, w, d, h - 0.01, tint, 'organ');
    }
    case 'kbd2': {
      // supporto a due piani con due tastiere
      for (const s of [-1, 1]) {
        m.rod([s * w * 0.35, 0, -d * 0.45], [s * w * 0.35, h + 0.1, d * 0.3], 0.02, 'blackMetal');
        m.box(0.06, 0.03, d * 0.9, 'blackMetal', [s * w * 0.35, 0.015, 0], 0.006);
        m.rod([s * w * 0.35, 0.8, -d * 0.2], [s * w * 0.35, 0.8, d * 0.2], 0.015, 'blackMetal');
      }
      keyboard(m, w * 0.95, 0.35, 0.8, tint, 'stage');
      keyboard(m, w * 0.75, 0.32, h - 0.05, tint, 'synth', m.group([0, 0, d * 0.25]));
      return;
    }
    case 'kbdstand':
      xStand(m, w, h, d * 0.8);
      return;
    case 'accordion': {
      const y = h - 0.3;
      m.cyl(0.01, y, 'blackMetal', [0, y / 2, 0], [0, 0, 0], 8);
      m.box(0.15, 0.36, 0.3, m.m('lacquer', tint), [0.13, y + 0.18, 0], 0.01);
      for (let i = 0; i < 8; i++)
        m.box(0.012, 0.34, 0.3, i % 2 ? 'fabric' : 'ebony', [0.04 - i * 0.012, y + 0.18, 0], 0.002);
      m.box(0.12, 0.36, 0.3, m.m('lacquer', tint), [-0.1, y + 0.18, 0], 0.01);
      m.box(0.04, 0.34, 0.06, 'ivory', [0.22, y + 0.18, -0.08], 0.004);
      return;
    }
  }
  // tastiere su supporto a X (stage piano, synth, EP)
  const kind = /electric-piano/.test(id) ? 'ep' : /synth|clav/.test(id) ? 'synth' : 'stage';
  if (kind === 'ep') {
    // piano elettrico su gambe cromate
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.018, h - 0.1, 'chrome', [sx * (w / 2 - 0.08), (h - 0.1) / 2, sz * (d / 2 - 0.08)], [0, 0, 0], 10);
    keyboard(m, w, d, h - 0.12, tint, 'ep');
    m.box(w, 0.08, d * 0.55, 'tolex', [0, h + 0.02, d * 0.2], 0.03);
    return;
  }
  if (/steel/.test(x.glyph)) return;
  xStand(m, w, h - 0.02, 0.45);
  keyboard(m, w, Math.max(d, 0.3), h - 0.01, tint, kind);
};

/** pianoforte a coda: cassa sagomata, coperchio aperto sul puntello, gambe, leggio, lira */
export function grandPiano(m: M, w: number, d: number) {
  const top = 1.0;
  const H = 0.3;
  const shapeFn = () => {
    // sagoma vista dall'alto: tastiera verso +z (y negativo dello shape = +z del mondo dopo la rotazione)
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -d / 2);
    s.lineTo(w / 2, -d / 2);
    s.lineTo(w / 2, -d * 0.12);
    s.bezierCurveTo(w / 2, d * 0.15, w * 0.12, d * 0.18, w * 0.02, d * 0.4);
    s.bezierCurveTo(-w * 0.08, d * 0.55, -w * 0.4, d * 0.52, -w / 2, d * 0.42);
    s.closePath();
    return s;
  };
  const key = `piano|${Math.round(w * 100)}|${Math.round(d * 100)}`;
  m.extrude(key, shapeFn, H, 'ebony', [0, top - H / 2, 0], [-Math.PI / 2, 0, 0], 0.01);
  // tastiera e leggio (verso +z: dopo la rotazione lo shape y→ -z, quindi il fronte è -d/2 dello shape = +z)
  m.box(w, 0.12, 0.3, 'ebony', [0, top - 0.24, d / 2 + 0.1], 0.01);
  keybed(m, 7.3, w - 0.16, 0.15, [0, top - 0.175, d / 2 + 0.17], undefined);
  m.box(w * 0.55, 0.22, 0.02, 'ebony', [0, top + 0.1, d / 2 - 0.12], 0.004, [-0.2, 0, 0]);
  // coperchio aperto a ~35°, incernierato sul lato lungo (-x)
  const lid = m.group([-w / 2, top + 0.01, 0], [0, 0, 0.55]);
  m.extrude(key + 'lid', shapeFn, 0.02, 'ebony', [w / 2, 0, 0], [-Math.PI / 2, 0, 0], 0.004, lid);
  m.rod(
    [w * 0.35, top, -d * 0.05],
    [w * 0.35 - 0.02, top + w * 0.85 * Math.tan(0.55) * 0.95, -d * 0.05],
    0.008,
    'ebony',
  );
  // gambe con ruote
  for (const [x, z] of [
    [-w * 0.42, d * 0.35],
    [w * 0.42, d * 0.35],
    [-w * 0.15, -d * 0.35],
  ]) {
    m.box(0.09, top - H - 0.06, 0.09, 'ebony', [x, (top - H - 0.06) / 2 + 0.06, z], 0.012);
    m.sphere(0.035, 'brass', [x, 0.035, z], [1, 1, 1], undefined, 10);
  }
  // lira dei pedali
  m.box(0.1, top - H - 0.1, 0.03, 'ebony', [0, (top - H) / 2 + 0.05, d * 0.32], 0.006);
  for (let i = -1; i <= 1; i++) m.box(0.025, 0.012, 0.08, 'brass', [i * 0.04, 0.06, d * 0.36], 0.003);
}

/** postazioni elettroniche: DJ, giradischi, laptop, pad, modulare */
export const electronicModel: ModelFn = (m, x) => {
  const { w, d, h, tint } = x;
  const tableTop = h >= 0.85 ? h - 0.06 : 0;
  if (tableTop) {
    // tavolo con tovaglia nera
    m.box(w, 0.04, d, 'woodDark', [0, tableTop - 0.02, 0], 0.006);
    m.box(w, tableTop - 0.06, 0.008, 'fabric', [0, (tableTop - 0.04) / 2, d / 2 + 0.004], 0.002);
    for (const sx of [-1, 1])
      m.box(0.008, tableTop - 0.06, d, 'fabric', [(sx * w) / 2, (tableTop - 0.04) / 2, 0], 0.002);
  }
  const y = tableTop;
  switch (x.glyph) {
    case 'dj': {
      const n = x.id.endsWith('4') ? 4 : 2;
      const unit = Math.min(0.33, (w - 0.4) / n);
      for (let i = 0; i < n; i++) {
        const xx = -w / 2 + 0.2 + unit * (i + 0.5) + (i >= n / 2 ? 0.4 : 0) - (n === 4 ? 0.2 : 0);
        m.box(unit - 0.02, 0.07, 0.4, 'darkMetal', [xx, y + 0.035, 0], 0.01);
        m.cyl(0.1, 0.01, 'plastic', [xx, y + 0.075, -0.02], [0, 0, 0], 32);
        m.cyl(0.02, 0.006, 'chrome', [xx, y + 0.082, -0.02], [0, 0, 0], 12);
      }
      m.box(0.35, 0.1, 0.4, 'console', [0, y + 0.05, 0], 0.01); // mixer centrale
      return;
    }
    case 'turntable':
      for (const s of [-1, 1]) {
        m.box(0.45, 0.15, 0.35, 'steel', [s * 0.45, y + 0.075, 0], 0.01);
        m.cyl(0.15, 0.012, 'rubber', [s * 0.45 - 0.03, y + 0.156, 0], [0, 0, 0], 32);
        m.rod([s * 0.45 + 0.17, y + 0.17, -0.12], [s * 0.45 + 0.05, y + 0.17, 0.08], 0.004, 'chrome');
      }
      m.box(0.3, 0.1, 0.35, 'console', [0, y + 0.05, 0], 0.01);
      return;
    case 'laptop': {
      m.box(0.33, 0.018, 0.23, 'alu', [0, y + 0.009, 0.02], 0.004);
      const g = m.group([0, y + 0.018, 0.13], [-1.85, 0, 0]);
      m.box(0.33, 0.012, 0.22, 'alu', [0, 0, -0.11], 0.004, [0, 0, 0], g);
      m.box(0.31, 0.002, 0.2, m.m('screen', '#3b82f6'), [0, -0.007, -0.11], 0.001, [0, 0, 0], g);
      if (w > 0.4) rackUnit(m, 0.48, 0.088, 0.3, [0, y, -0.12], { display: true });
      return;
    }
    case 'pads': {
      m.box(Math.min(w, 0.45), 0.04, Math.min(d, 0.3), 'darkMetal', [0, y + 0.02, 0], 0.008);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          m.box(
            0.05,
            0.012,
            0.05,
            m.m('paint', i === 0 && j === 0 ? tint : '#2c2d31'),
            [-0.11 + i * 0.065, y + 0.046, -0.08 + j * 0.06],
            0.004,
          );
      return;
    }
    case 'modular': {
      m.box(w, 0.45, 0.14, 'woodDark', [0, y + 0.22, 0], 0.01, [-0.25, 0, 0]);
      if (!m.k.detail)
        for (let i = 0; i < 12; i++)
          for (let j = 0; j < 3; j++)
            m.cyl(
              0.008,
              0.01,
              'plastic',
              [-w / 2 + 0.06 + i * ((w - 0.12) / 11), y + 0.1 + j * 0.12, 0.08 - j * 0.03],
              [Math.PI / 2 - 0.25, 0, 0],
              8,
            );
      return;
    }
  }
  if (x.glyph === 'rack') return rackCase(m, w, h, d);
  flightCase(m, w, h, d);
};
