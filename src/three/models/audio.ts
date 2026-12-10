/**
 * Audio: spie a cuneo con griglia, side e drum fill, diffusori, sub, line array a
 * moduli con curvatura a J, colonne, mixer FOH, DI, stagebox, splitter, radio,
 * antenne e in-ear. Spie e fill guardano -z (il musicista), la PA guarda +z.
 */
import * as THREE from 'three';
import type { M } from '../kit/model';
import { flightCase, rackCase, rackUnit } from './generic';
import { aimed, bodypack, micHead, tallStand } from './mics';
import { micStand, tripodBase } from './hardware';
import type { ModelFn } from './types';

type V3 = [number, number, number];

/** cassa: mobile con griglia forata sul fronte (+z), maniglie e piedini */
function speakerBox(
  m: M,
  w: number,
  h: number,
  d: number,
  at: V3,
  o: { horn?: boolean; cones?: number; face?: 1 | -1; rot?: V3; parent?: THREE.Object3D } = {},
) {
  const g = m.group(at, o.rot ?? [0, o.face === -1 ? Math.PI : 0, 0], o.parent);
  m.box(w, h, d, m.m('plastic', '#18191b'), [0, h / 2, 0], Math.min(0.015, w * 0.05), [0, 0, 0], g);
  m.box(w - 0.02, h - 0.02, 0.008, 'grilleMetal', [0, h / 2, d / 2 + 0.003], 0.004, [0, 0, 0], g);
  if (!m.k.detail) {
    const cones = o.cones ?? 1;
    // tromba (alta frequenza) e anelli dei coni appena visibili sotto la griglia
    if (o.horn)
      m.box(w * 0.55, Math.min(0.1, h * 0.18), 0.006, 'plastic', [0, h * 0.82, d / 2 + 0.008], 0.01, [0, 0, 0], g);
    for (let i = 0; i < cones; i++) {
      const r = Math.min(w * 0.38, (h * (o.horn ? 0.65 : 0.9)) / cones / 2.1);
      const cy = (o.horn ? h * 0.34 : h / 2) + (i - (cones - 1) / 2) * r * 2.15;
      m.ring(r, 0.006, 'darkMetal', [0, cy, d / 2 + 0.008], [0, 0, 0], g);
    }
    for (const s of [-1, 1])
      m.box(0.01, 0.04, 0.12, 'blackMetal', [(s * w) / 2 + s * 0.004, h * 0.75, 0], 0.003, [0, 0, 0], g);
  }
  return g;
}

/** spia a cuneo: profilo laterale estruso, griglia sul piano inclinato verso -z */
function wedge(m: M, w: number, d: number, h: number, x0: number, kind: 'std' | 'coax' | 'dual', ry = 0) {
  const root = m.group([x0, 0, 0], [0, ry, 0]);
  const shape = () => {
    const s = new THREE.Shape();
    s.moveTo(-d / 2, 0);
    s.lineTo(d / 2, 0);
    s.lineTo(d / 2, h);
    s.lineTo(d * 0.08, h);
    s.lineTo(-d / 2, h * 0.24);
    s.closePath();
    return s;
  };
  // profilo laterale estruso lungo x: con questa rotazione lo shape x diventa la z del mondo
  // e il piano inclinato guarda -z (il musicista)
  m.extrude(
    `wedge|${Math.round(w * 1000)}|${Math.round(d * 1000)}|${Math.round(h * 1000)}`,
    shape,
    w,
    m.m('plastic', '#18191b'),
    [0, 0, 0],
    [0, -Math.PI / 2, 0],
    0.008,
    root,
  );
  const dz = d * 0.58;
  const dy = h * 0.76;
  const phi = Math.atan2(dy, dz);
  const len = Math.hypot(dz, dy);
  const cz = -d / 2 + dz / 2 - Math.sin(phi) * 0.005;
  const cy = h * 0.24 + dy / 2 + Math.cos(phi) * 0.005;
  const g = m.group([0, cy, cz], [-phi, 0, 0], root);
  m.box(w - 0.03, 0.008, len - 0.02, 'grilleMetal', [0, 0, 0], 0.003, [0, 0, 0], g);
  if (m.k.detail) return;
  const r = Math.min(w * 0.3, len * 0.36);
  if (kind === 'dual')
    for (const s of [-1, 1]) m.ring(r * 0.85, 0.006, 'darkMetal', [s * w * 0.24, 0.006, 0], [Math.PI / 2, 0, 0], g);
  else {
    m.ring(r, 0.006, 'darkMetal', [0, 0.006, 0], [Math.PI / 2, 0, 0], g);
    if (kind === 'coax') m.ring(r * 0.35, 0.005, 'darkMetal', [0, 0.006, 0], [Math.PI / 2, 0, 0], g);
    else m.box(w * 0.35, 0.004, 0.06, 'plastic', [0, 0.006, len * 0.32], 0.005, [0, 0, 0], g);
  }
  // maniglie laterali e piedini
  for (const s of [-1, 1])
    m.box(0.012, 0.035, 0.12, 'blackMetal', [(s * w) / 2 + s * 0.006, h * 0.6, d * 0.2], 0.004, [0, 0, 0], root);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      m.cyl(0.02, 0.012, 'rubber', [sx * (w / 2 - 0.05), 0.003, sz * (d / 2 - 0.05)], [0, 0, 0], 10, root);
}

export const monitorModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'wedge':
    case 'wedgeCoax':
    case 'wedgeDual': {
      const kind = x.glyph === 'wedgeCoax' ? 'coax' : x.glyph === 'wedgeDual' ? 'dual' : 'std';
      if (id === 'wedge-pair') {
        // coppia di spie affiancate e leggermente divaricate
        for (const s of [-1, 1]) wedge(m, w / 2 - 0.04, d, h, (s * w) / 4, kind, -s * 0.12);
        return;
      }
      if (id === 'hotspot') {
        micStand(m, 0.9, { round: true });
        speakerBox(m, w, h, d, [0, 0.9, 0], { face: -1 });
        return;
      }
      return wedge(m, w, d, h, 0, kind);
    }
    case 'fill':
    case 'speaker': {
      if (id === 'point-on-pole') {
        const sub = 0.6;
        speakerBox(m, w, sub, d, [0, 0, 0], { cones: 1, face: -1 });
        m.cyl(0.018, 0.9, 'blackMetal', [0, sub + 0.45, 0], [0, 0, 0], 12);
        speakerBox(m, w * 0.7, 0.6, d * 0.6, [0, h - 0.6, 0], { horn: true, cones: 1, face: -1 });
        return;
      }
      if (id === 'column-array') {
        m.box(0.4, 0.04, 0.45, 'plastic', [0, 0.02, 0], 0.01);
        speakerBox(m, w * 0.7, h - 0.05, d * 0.5, [0, 0.05, 0], { cones: 6, face: x.item?.cat === 'pa' ? 1 : -1 });
        return;
      }
      const face = x.item?.cat === 'pa' ? 1 : -1;
      // stack sub + satellite (side/drum fill) oppure diffusore singolo
      if (h > 1.0) {
        const sub = Math.min(0.65, h * 0.42);
        speakerBox(m, w, sub, d, [0, 0, 0], { cones: 1, face });
        const top = h - sub;
        speakerBox(m, w * 0.85, Math.min(top, 0.75), d * 0.8, [0, sub, 0], {
          horn: true,
          cones: top > 0.7 ? 2 : 1,
          face,
        });
        return;
      }
      speakerBox(m, w, h, d, [0, 0, 0], { horn: true, cones: 1, face });
      return;
    }
    case 'iem':
      return bodypack(m, Math.min(1.05, h), true);
    case 'mixer': {
      micStand(m, h - 0.1, { round: true });
      const g = m.group([0, h - 0.05, -0.02], [-0.6, 0, 0]);
      m.box(0.26, 0.06, 0.18, 'darkMetal', [0, 0, 0], 0.01, [0, 0, 0], g);
      for (let i = 0; i < 8; i++) m.cyl(0.009, 0.012, 'plastic', [-0.1 + i * 0.028, 0.035, 0.03], [0, 0, 0], 10, g);
      return;
    }
    case 'shaker':
      m.cyl(0.13, 0.08, 'darkMetal', [0, 0.04, 0], [0, 0, 0], 24);
      return;
  }
  return signalModel(m, x);
};

/** line array: moduli trapezoidali con curvatura a J, telaio di sospensione e cavi */
function lineArray(m: M, n: number, w: number, depth: number, totalH: number, ground = false) {
  const mh = totalH / n;
  let y = ground ? 0.6 : totalH;
  let ang = ground ? -0.08 : 0;
  let z = 0;
  if (ground) speakerBox(m, w * 1.05, 0.6, depth * 1.1, [0, 0, 0], { cones: 2 });
  if (!ground) {
    // telaio di sospensione e catene verso il punto di aggancio
    m.box(w * 1.05, 0.06, depth * 1.1, 'blackMetal', [0, totalH + 0.03, 0], 0.006);
    for (const s of [-1, 1]) m.rod([s * w * 0.35, totalH + 0.06, 0], [s * w * 0.1, totalH + 1.4, 0], 0.006, 'steel');
  }
  for (let i = 0; i < n; i++) {
    const g = m.group([0, y, z], [ang, 0, 0]);
    const yy = ground ? 0 : -mh;
    m.box(w, mh - 0.008, depth, m.m('plastic', '#18191b'), [0, yy + mh / 2, 0], 0.008, [0, 0, 0], g);
    m.box(w - 0.02, mh - 0.03, 0.006, 'grilleMetal', [0, yy + mh / 2, depth / 2 + 0.003], 0.002, [0, 0, 0], g);
    if (!m.k.detail) {
      m.box(w * 0.18, mh - 0.04, 0.008, 'plastic', [0, yy + mh / 2, depth / 2 + 0.006], 0.002, [0, 0, 0], g); // guida d'onda
      for (const s of [-1, 1])
        m.box(
          0.02,
          mh - 0.02,
          0.06,
          'blackMetal',
          [(s * w) / 2 + s * 0.01, yy + mh / 2, -depth / 2 + 0.05],
          0.003,
          [0, 0, 0],
          g,
        );
    }
    // curvatura: la parte bassa si inclina verso il pubblico (sotto) di più
    const step = ground ? -0.06 : -(0.012 + (i / n) ** 2 * 0.12);
    const dy = ground ? mh : -mh;
    y += Math.cos(ang) * dy;
    z += -Math.sin(ang) * dy;
    ang += step;
  }
}

export const paModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'linearray': {
      if (id === 'la-hang-8' || id === 'la-hang-12') return lineArray(m, id.endsWith('12') ? 12 : 8, w, d, h);
      if (id === 'la-ground') return lineArray(m, 4, w, d, h - 0.6, true);
      // modulo singolo o delay: cassa sospesa con staffe
      speakerBox(m, w, h, d, [0, 0, 0], { horn: true, cones: 2, rot: [-0.15, 0, 0] });
      m.rod([0, h, 0], [0, h + 1, 0], 0.006, 'steel');
      return;
    }
    case 'sub': {
      if (id === 'sub-cardioid') {
        // tre sub in fila, quello posteriore girato
        const n = 3;
        for (let i = 0; i < n; i++)
          speakerBox(m, w, h, d / n - 0.02, [0, 0, -d / 2 + (d / n) * (i + 0.5)], { cones: 1, face: i === 0 ? -1 : 1 });
        return;
      }
      const cones = id === 'sub-218' ? 2 : 1;
      if (cones === 2) {
        speakerBox(m, w / 2 - 0.005, h, d, [-w / 4, 0, 0], { cones: 1 });
        speakerBox(m, w / 2 - 0.005, h, d, [w / 4, 0, 0], { cones: 1 });
      } else speakerBox(m, w, h, d, [0, 0, 0], { cones: 1 });
      if (id === 'sub-flown') m.rod([0, h, 0], [0, h + 1, 0], 0.006, 'steel');
      return;
    }
    case 'speaker':
    case 'fill':
      return monitorModel(m, { ...x, item: x.item ? { ...x.item, cat: 'pa' } : x.item });
    case 'stand': {
      if (id === 'speaker-lift') {
        // torre a manovella
        tripodBase(m, 0.6, 0.3, 0.02);
        m.box(0.12, h * 0.8, 0.12, 'alu', [0, h * 0.4, 0], 0.01);
        m.box(0.09, h * 0.25, 0.09, 'alu', [0, h * 0.85, 0], 0.01);
        m.box(0.6, 0.05, 0.3, 'alu', [0, h, 0], 0.006);
        m.cyl(0.07, 0.04, 'blackMetal', [0.1, h * 0.3, 0], [0, 0, Math.PI / 2], 16);
        return;
      }
      tripodBase(m, 0.42, 0.45, 0.012);
      m.cyl(0.018, h * 0.6, 'blackMetal', [0, h * 0.3, 0], [0, 0, 0], 12);
      m.cyl(0.0175, h * 0.42, 'alu', [0, h * 0.79, 0], [0, 0, 0], 12);
      return;
    }
    case 'rack':
      return rackCase(m, w, h, d);
  }
  return signalModel(m, x);
};

/** mixer da FOH o palco: superficie inclinata con fader e meter, su gambe */
export const consoleModel: ModelFn = (m, x) => {
  const { w, d } = x;
  const top = 0.78;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      m.cyl(0.02, top - 0.05, 'blackMetal', [sx * (w / 2 - 0.06), (top - 0.05) / 2, sz * (d / 2 - 0.08)], [0, 0, 0], 8);
  m.box(w, 0.05, d, 'blackMetal', [0, top - 0.025, 0], 0.008);
  // superficie dei fader verso il fonico (-z) e ponte con schermi
  const g = m.group([0, top, 0], [0.12, 0, 0]);
  m.box(w, 0.08, d * 0.75, 'darkMetal', [0, 0.04, -d * 0.1], 0.012, [0, 0, 0], g);
  m.box(w - 0.04, 0.004, d * 0.7, 'console', [0, 0.082, -d * 0.1], 0.001, [0, 0, 0], g);
  m.box(w, 0.14, 0.06, 'darkMetal', [0, 0.1, d * 0.3], 0.01, [-0.4, 0, 0], g);
  const screens = Math.max(1, Math.round(w / 0.6));
  for (let i = 0; i < screens; i++)
    m.box(
      Math.min(0.4, w / screens - 0.06),
      0.1,
      0.004,
      m.m('screen', '#4f8cff'),
      [-w / 2 + (w / screens) * (i + 0.5), 0.12, d * 0.33],
      0.002,
      [-0.4, 0, 0],
      g,
    );
  if (x.id.includes('monitor') || x.id.includes('foh')) {
    // talkback e lampada a collo d'oca
    const gg = aimed(m, [w / 2 - 0.08, top + 0.12, d * 0.25], [0, 0.4, -1]);
    micHead(m, 'pencil', gg);
  }
};

/** connettori XLR in griglia su un pannello verso +z */
function xlrPanel(m: M, cols: number, rows: number, w: number, h: number, at: V3) {
  if (m.k.detail) return;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      m.cyl(
        0.0105,
        0.012,
        'steel',
        [at[0] - w / 2 + (w / cols) * (i + 0.5), at[1] - h / 2 + (h / rows) * (j + 0.5), at[2] + 0.004],
        [Math.PI / 2, 0, 0],
        10,
      );
}

export const signalModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'di': {
      // scatola in acciaio con connettori e interruttori
      const color = id.includes('active')
        ? '#2f6fd6'
        : id.includes('laptop') || id.includes('stereo')
          ? '#d4a017'
          : '#4a4d52';
      m.box(w, h, d, m.m('paint', color), [0, h / 2, 0], 0.006);
      m.cyl(0.011, 0.014, 'steel', [0, h / 2, d / 2 + 0.006], [Math.PI / 2, 0, 0], 12);
      m.cyl(0.008, 0.014, 'steel', [0, h / 2, -d / 2 - 0.006], [Math.PI / 2, 0, 0], 12);
      m.box(0.008, 0.008, 0.012, 'chrome', [w * 0.3, h + 0.004, d * 0.2], 0.002);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          m.cyl(0.006, 0.004, 'rubber', [sx * (w / 2 - 0.015), 0.002, sz * (d / 2 - 0.015)], [0, 0, 0], 8);
      return;
    }
    case 'stagebox': {
      const ch = +(id.match(/\d+/)?.[0] ?? 16);
      if (id === 'patch-panel') {
        m.box(w, h, d, 'darkMetal', [0, h / 2, 0], 0.004);
        xlrPanel(m, 12, 2, w - 0.04, h - 0.02, [0, h / 2, d / 2]);
        return;
      }
      // cassetta da palco con maniglie e pannello XLR inclinato
      m.box(w, h, d, 'darkMetal', [0, h / 2, 0], 0.01);
      const cols = Math.min(8, Math.max(4, Math.ceil(ch / 4)));
      const rows = Math.min(6, Math.max(1, Math.ceil(ch / cols)));
      m.box(w - 0.04, h * 0.75, 0.006, 'blackMetal', [0, h * 0.5, d / 2 + 0.003], 0.002);
      xlrPanel(m, cols, rows, w - 0.06, h * 0.7, [0, h * 0.5, d / 2]);
      for (const s of [-1, 1])
        m.rod([(s * w) / 2 + s * 0.02, h * 0.3, -d / 4], [(s * w) / 2 + s * 0.02, h * 0.3, d / 4], 0.008, 'chrome');
      if (/subsnake|fanout/.test(id)) m.cyl(0.02, 0.4, 'cable', [0, h / 2, -d / 2 - 0.2], [Math.PI / 2, 0, 0], 10);
      return;
    }
    case 'splitter':
      return rackCase(m, w, h, d);
    case 'drum': {
      // bobina del multicavo
      const r = h / 2;
      for (const s of [-1, 1]) m.cyl(r, 0.02, 'blackMetal', [(s * w) / 2.4, r, 0], [0, 0, Math.PI / 2], 28);
      m.cyl(r * 0.8, w * 0.8, 'cable', [0, r, 0], [0, 0, Math.PI / 2], 28);
      m.box(w, 0.04, 0.06, 'blackMetal', [0, 0.02, 0], 0.006);
      return;
    }
    case 'rxHalf':
    case 'rxDual':
    case 'rxQuad':
    case 'iemTx':
    case 'iemTx2':
    case 'antDist':
    case 'combiner':
    case 'wireless': {
      // unità radio in rack (o mezza): display, manopole, antenne a stilo
      const U = Math.max(0.044, Math.min(h, 0.13));
      const y0 = h > 0.2 ? h - U : 0;
      if (h > 0.2) rackCase(m, Math.max(w, 0.55), h, Math.max(d, 0.4));
      rackUnit(m, Math.min(w, 0.483), U, d * 0.9, [0, y0, 0], { display: true, knobs: 2, tint: '#7ab8ff' });
      const ants =
        x.glyph === 'rxQuad' || x.glyph === 'rxDual' || x.glyph === 'rxHalf'
          ? 2
          : x.glyph === 'iemTx' || x.glyph === 'iemTx2'
            ? x.glyph === 'iemTx2'
              ? 2
              : 1
            : 0;
      for (let i = 0; i < ants; i++) {
        const ax = (i ? 1 : -1) * Math.min(w, 0.483) * 0.42;
        m.cyl(0.004, 0.2, 'rubber', [ax, y0 + U + 0.1, d * 0.3], [0, 0, (i ? -1 : 1) * 0.35], 6);
        m.cyl(0.007, 0.02, 'steel', [ax, y0 + U + 0.01, d * 0.3], [0, 0, 0], 8);
      }
      return;
    }
    case 'bodypack':
      return bodypack(m, Math.min(1.05, h));
    case 'iem':
      return bodypack(m, Math.min(1.05, h), true);
    case 'antenna':
    case 'antPaddle':
    case 'antFin':
    case 'antHelical':
    case 'antOmni': {
      if (h < 0.2) {
        rackUnit(m, Math.min(w, 0.483), 0.044, d, [0, 0, 0], { display: false, knobs: 0 });
        return;
      }
      const top = h - 0.35;
      tallStand(m, top);
      const g = m.group([0, top, 0]);
      if (x.glyph === 'antHelical') {
        m.box(0.3, 0.3, 0.02, 'blackMetal', [0, 0.25, 0.05], 0.006, [0, 0, 0], g);
        m.cone(0.04, 0.12, 0.35, m.m('plastic', '#d9d9d9'), [0, 0.25, 0.22], [Math.PI / 2, 0, 0], 24, false, g);
      } else if (x.glyph === 'antOmni') {
        m.cyl(0.006, 0.4, 'rubber', [0, 0.2, 0], [0, 0, 0], 8, g);
      } else {
        // paletta log-periodica / pinna attiva: lamina triangolare con elementi
        const fin = x.glyph === 'antFin';
        const shape = () => {
          const s = new THREE.Shape();
          s.moveTo(-0.03, 0);
          s.lineTo(0.03, 0);
          s.lineTo(fin ? 0.13 : 0.17, 0.38);
          s.lineTo(fin ? -0.13 : -0.17, 0.38);
          s.closePath();
          return s;
        };
        m.extrude(
          fin ? 'antfin' : 'antpaddle',
          shape,
          0.012,
          m.m('plastic', fin ? '#2a2b2e' : '#e3e3e0'),
          [0, 0.04, 0],
          [0, 0, 0],
          0.004,
          g,
        );
      }
      m.cyl(0.012, 0.06, 'blackMetal', [0, 0.02, 0], [0, 0, 0], 10, g);
      return;
    }
    case 'console':
      return consoleModel(m, x);
    case 'rack':
      return rackCase(m, w, h, d);
  }
  if (h < 0.06) return rackUnit(m, w, h, d, [0, 0, 0], { display: true, knobs: 2, tint: x.tint });
  flightCase(m, w, h, d);
};
