/**
 * Palco e arredi: piano in pannelli verniciati con fughe, bordo nero, nastro
 * di sicurezza sul proscenio, gonnellino, fondale e quinte in velluto con
 * pieghe, scale con corrimano; pedane con telaio e gambe; sedie, tavoli, leggii.
 */
import * as THREE from 'three';
import type { Scene } from '../../model/schema';
import { material } from '../kit/materials';
import { M, type Kit } from '../kit/model';
import { flightCase } from './generic';
import type { ModelFn } from './types';

type V3 = [number, number, number];
type Pt = { x: number; y: number };

/** tendaggio con pieghe vere (geometria ondulata) */
function drape(width: number, height: number, mat: THREE.Material, folds = 2.2): THREE.Mesh {
  const segX = Math.max(8, Math.round(width * folds * 4));
  const geo = new THREE.PlaneGeometry(width, height, segX, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * Math.PI * 2 * folds) * 0.06);
    uv.setX(i, (x + width / 2) / 4);
  }
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, mat);
  me.position.y = height / 2;
  return me;
}

/** pavimento, palco, fondale, quinte e scale */
export function stageSet(scene: Scene, outline: Pt[], kit: Kit, theme: 'light' | 'dark'): THREE.Group {
  const s = scene.stage;
  const g = new THREE.Group();
  g.name = 'stage-set';
  const m = new M(kit);
  // pavimento della sala
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), material('floor', kit));
  floor.rotation.x = -Math.PI / 2;
  floor.name = 'floor';
  floor.userData.noShadow = true;
  g.add(floor);
  // palco
  const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, p.y)));
  const deckMat = s.color ? material('paint', kit, s.color) : material('deck', kit);
  if (s.height > 0.005) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: s.height, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, s.height, 0);
    const stage = new THREE.Mesh(geo, [deckMat, material('deckEdge', kit)]);
    stage.name = 'stage';
    g.add(stage);
  } else {
    const top = new THREE.Mesh(new THREE.ShapeGeometry(shape), deckMat);
    top.rotation.x = Math.PI / 2;
    top.position.y = 0.004;
    top.name = 'stage';
    g.add(top);
  }
  // nastro bianco sul bordo verso il pubblico e gonnellino in velluto
  const maxY = Math.max(...outline.map((p) => p.y));
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if (Math.abs(a.y - maxY) > 1e-3 || Math.abs(b.y - maxY) > 1e-3) continue;
    const len = Math.abs(b.x - a.x);
    const cx = (a.x + b.x) / 2;
    m.box(len, 0.002, 0.05, m.m('paint', '#e9e9e4'), [cx, s.height + 0.001, maxY - 0.04], 0);
    if (s.height > 0.3) {
      const sk = drape(len, s.height - 0.02, material('velvet', kit), 3);
      sk.position.set(cx, (s.height - 0.02) / 2, maxY + 0.07);
      g.add(sk);
    }
  }
  // fondale con tubo di sostegno e quinte
  const dark = theme === 'dark';
  void dark;
  if (s.backdrop) {
    const W = s.width + 2 * s.wings;
    const H = Math.max(4, Math.min(8, s.width * 0.55));
    const bd = drape(W, H, material('velvet', kit), 1.8);
    bd.position.set(0, s.height + H / 2, -0.12);
    bd.name = 'backdrop';
    g.add(bd);
    m.cyl(0.024, W + 0.4, 'alu', [0, s.height + H + 0.03, -0.12], [0, 0, Math.PI / 2], 12);
  }
  if (s.wings > 0)
    for (const side of [-1, 1])
      for (const z of [s.depth * 0.25, s.depth * 0.6]) {
        const leg = drape(1.4, 5, material('velvet', kit), 2.4);
        leg.rotation.y = Math.PI / 2;
        leg.position.set(side * (s.width / 2 + 0.15), s.height + 2.5, z);
        g.add(leg);
      }
  // scale con corrimano
  if (s.height > 0.15 && s.stairs !== 'none') {
    const sides = s.stairs === 'both' ? [-1, 1] : s.stairs === 'left' ? [-1] : [1];
    const n = Math.max(1, Math.round(s.height / 0.2));
    const rise = s.height / n;
    const run = 0.3;
    for (const side of sides) {
      const x0 = side * (s.width / 2 - 0.7);
      for (let i = 0; i < n; i++) {
        const top = rise * (i + 1);
        const z = s.depth + run * (n - i) - run / 2;
        m.box(1, 0.04, run + 0.02, 'deck', [x0, top - 0.02, z], 0.004);
        m.box(1, 0.004, 0.04, m.m('paint', '#e9e9e4'), [x0, top + 0.002, z + run / 2 - 0.03], 0);
        m.box(0.96, rise - 0.04, 0.02, 'deckEdge', [x0, top - rise / 2 - 0.02, z + run / 2 - 0.01], 0.002);
      }
      for (const sx of [-0.52, 0.52]) {
        const a: V3 = [x0 + sx, 0, s.depth + run * n];
        const b: V3 = [x0 + sx, s.height, s.depth];
        m.box(
          0.04,
          0.2,
          Math.hypot(run * n, s.height) + 0.1,
          'blackMetal',
          [a[0], s.height / 2, (a[2] + b[2]) / 2],
          0.006,
          [Math.atan2(s.height, run * n), 0, 0],
        );
        // corrimano
        m.rod([a[0], 0.95, a[2] - 0.05], [b[0], s.height + 0.95, b[2] + 0.05], 0.019, 'alu');
        m.rod([a[0], 0, a[2] - 0.05], [a[0], 0.95, a[2] - 0.05], 0.019, 'alu');
        m.rod([b[0], s.height, b[2] + 0.05], [b[0], s.height + 0.95, b[2] + 0.05], 0.019, 'alu');
      }
    }
  }
  g.add(m.g);
  return g;
}

/** pedana: piano con bordo, telaio in alluminio, gambe con controventi, gonnellino sul fronte */
export const riserModel: ModelFn = (m, x) => {
  const { w, d, h } = x;
  if (x.glyph === 'stairs' || x.id === 'choir-riser') {
    // gradinata a 3 gradini
    const n = 3;
    for (let i = 0; i < n; i++) {
      const hh = (h * (i + 1)) / n;
      const dd = d / n;
      m.box(w, 0.03, dd, 'deck', [0, hh - 0.015, d / 2 - dd * (i + 0.5)], 0.003);
      m.box(w, hh - 0.03, 0.02, 'deckEdge', [0, (hh - 0.03) / 2, d / 2 - dd * i - 0.01], 0.002);
    }
    return;
  }
  const top = 0.025;
  m.box(w, top, d, 'deck', [0, h - top / 2, 0], 0.004);
  // telaio perimetrale in alluminio
  for (const sz of [-1, 1]) m.box(w, 0.06, 0.03, 'alu', [0, h - top - 0.03, (sz * (d - 0.03)) / 2], 0.004);
  for (const sx of [-1, 1]) m.box(0.03, 0.06, d, 'alu', [(sx * (w - 0.03)) / 2, h - top - 0.03, 0], 0.004);
  const legH = h - top - 0.06;
  if (legH > 0.03) {
    const nx = Math.max(2, Math.round(w / 1) + 1);
    const nz = Math.max(2, Math.round(d / 1) + 1);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
        const px = -w / 2 + 0.06 + (i * (w - 0.12)) / (nx - 1);
        const pz = -d / 2 + 0.06 + (j * (d - 0.12)) / (nz - 1);
        m.cyl(0.024, legH, 'alu', [px, legH / 2, pz], [0, 0, 0], 10);
        m.cyl(0.04, 0.01, 'rubber', [px, 0.005, pz], [0, 0, 0], 12);
      }
    // gonnellino nero sul fronte (verso il pubblico) e sui lati
    if (!m.k.detail && h > 0.15) {
      m.box(w, legH, 0.01, 'velvet', [0, legH / 2, d / 2 + 0.01], 0.002);
      for (const sx of [-1, 1]) m.box(0.01, legH, d, 'velvet', [(sx * (w + 0.02)) / 2, legH / 2, 0], 0.002);
    }
  }
  // ruote per le pedane della batteria
  if (x.id.includes('rolling'))
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.05, 0.04, 'rubber', [sx * (w / 2 - 0.15), 0.05, sz * (d / 2 - 0.15)], [0, 0, Math.PI / 2], 14);
};

/** scala a pioli, rampa, scale mobili */
export const stairsModel: ModelFn = (m, x) => {
  if (x.id === 'ladder') {
    for (const sx of [-1, 1]) m.rod([(sx * x.w) / 2, 0, -x.d / 2], [(sx * x.w) / 3, x.h, 0], 0.025, 'alu');
    for (const sx of [-1, 1]) m.rod([(sx * x.w) / 2, 0, x.d / 2], [(sx * x.w) / 3, x.h, 0], 0.025, 'alu');
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      m.box((x.w / 2) * (2 - t * 0.66), 0.03, 0.06, 'alu', [0, x.h * t, (-x.d / 2) * (1 - t)], 0.004);
    }
    return;
  }
  if (x.id === 'ramp' || x.glyph === 'ramp') {
    const len = Math.hypot(x.d, x.h);
    m.box(x.w, 0.04, len, 'deck', [0, x.h / 2, 0], 0.004, [Math.atan2(x.h, x.d), 0, 0]);
    return;
  }
  const n = Math.max(2, Math.round(x.h / 0.18));
  for (let i = 0; i < n; i++) {
    const hh = (x.h * (i + 1)) / n;
    const dd = x.d / n;
    m.box(x.w, 0.035, dd + 0.02, 'deck', [0, hh - 0.018, x.d / 2 - dd * (i + 0.5)], 0.003);
    m.box(x.w * 0.98, hh - 0.035, 0.02, 'deckEdge', [0, (hh - 0.035) / 2, x.d / 2 - dd * i - 0.01], 0.002);
  }
  for (const sx of [-1, 1])
    m.rod([(sx * x.w) / 2, 0.95, x.d / 2], [(sx * x.w) / 2, x.h + 0.95, -x.d / 2], 0.019, 'alu');
};

/** sedie, sgabelli, panche, tavoli, divani, leggii, specchi */
export const furnitureModel: ModelFn = (m, x) => {
  const { w, d, h } = x;
  switch (x.glyph) {
    case 'chair': {
      // sedia da orchestra: seduta imbottita, schienale, gambe in tubolare
      const seat = 0.46;
      m.box(w * 0.92, 0.05, d * 0.9, 'fabric', [0, seat, 0.01], 0.02);
      m.box(w * 0.9, 0.32, 0.04, 'fabric', [0, seat + 0.26, -d * 0.42], 0.02, [-0.12, 0, 0]);
      for (const sx of [-1, 1]) {
        m.rod([sx * w * 0.42, 0, d * 0.4], [sx * w * 0.42, seat, d * 0.38], 0.011, 'blackMetal');
        m.rod([sx * w * 0.42, 0, -d * 0.4], [sx * w * 0.42, seat + 0.45, -d * 0.47], 0.011, 'blackMetal');
      }
      return;
    }
    case 'stool': {
      const seat = Math.min(h, 0.8);
      m.cyl(0.18, 0.06, 'fabric', [0, seat - 0.03, 0], [0, 0, 0], 24);
      m.cyl(0.02, seat - 0.06, 'chrome', [0, (seat - 0.06) / 2, 0], [0, 0, 0], 10);
      m.ring(0.17, 0.01, 'chrome', [0, seat * 0.35, 0]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        m.rod(
          [Math.cos(a) * 0.04, seat - 0.08, Math.sin(a) * 0.04],
          [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2],
          0.01,
          'chrome',
        );
      }
      return;
    }
    case 'bench': {
      m.box(w, 0.06, d, 'ebony', [0, h - 0.03, 0], 0.01);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          m.box(0.05, h - 0.06, 0.05, 'ebony', [sx * (w / 2 - 0.05), (h - 0.06) / 2, sz * (d / 2 - 0.05)], 0.008);
      return;
    }
    case 'musicstand': {
      // leggio da orchestra con piano inclinato verso il musicista
      m.cyl(0.012, h - 0.25, 'blackMetal', [0, (h - 0.25) / 2, 0], [0, 0, 0], 10);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        m.rod([0, 0.18, 0], [Math.cos(a) * 0.25, 0.01, Math.sin(a) * 0.25], 0.007, 'blackMetal');
      }
      m.box(0.5, 0.36, 0.008, 'blackMetal', [0, h - 0.12, -0.02], 0.003, [-0.35, 0, 0]);
      m.box(0.5, 0.03, 0.05, 'blackMetal', [0, h - 0.29, -0.06], 0.003, [-0.35, 0, 0]);
      if (x.id.includes('light'))
        m.cyl(0.03, 0.12, m.m('led', '#fff2cf'), [0, h + 0.08, -0.06], [0, 0, Math.PI / 2], 10);
      return;
    }
    case 'lectern': {
      m.box(w, h * 0.9, d * 0.6, 'woodDark', [0, h * 0.45, 0], 0.01);
      m.box(w * 1.05, 0.04, d, 'woodDark', [0, h - 0.04, 0], 0.01, [-0.25, 0, 0]);
      return;
    }
    case 'sofa': {
      m.box(w, 0.42, d, 'fabric', [0, 0.21, 0], 0.06);
      m.box(w, 0.42, 0.2, 'fabric', [0, 0.6, -d / 2 + 0.1], 0.06);
      for (const sx of [-1, 1]) m.box(0.18, 0.25, d, 'fabric', [sx * (w / 2 - 0.09), 0.5, 0], 0.06);
      return;
    }
    case 'table': {
      const top = h;
      m.box(w, 0.03, d, x.id.includes('tech') ? 'plastic' : 'woodDark', [0, top - 0.015, 0], 0.006);
      // tovaglia nera da palco sul fronte
      if (!m.k.detail) m.box(w + 0.01, top - 0.08, 0.006, 'fabric', [0, (top - 0.03) / 2 + 0.05, d / 2 + 0.004], 0.002);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          m.cyl(
            0.018,
            top - 0.03,
            'blackMetal',
            [sx * (w / 2 - 0.05), (top - 0.03) / 2, sz * (d / 2 - 0.05)],
            [0, 0, 0],
            8,
          );
      if (x.id === 'water-towels') {
        for (let i = 0; i < 4; i++)
          m.cyl(0.032, 0.22, m.m('glass'), [-0.15 + i * 0.1, top + 0.11, 0.05], [0, 0, 0], 14);
        m.box(0.3, 0.08, 0.2, m.m('fabric', '#e5e5e5'), [0.05, top + 0.04, -0.1], 0.02);
      }
      if (x.id === 'gtr-tech-station') {
        m.box(0.45, 0.25, 0.3, 'tolex', [-0.3, top + 0.125, -0.1], 0.01);
        m.box(0.3, 0.04, 0.2, 'panel', [0.3, top + 0.02, 0], 0.005);
      }
      return;
    }
    case 'screen':
    case 'mirror': {
      m.box(w, h - 0.1, 0.03, x.id === 'mirror' ? 'chrome' : 'plastic', [0, (h + 0.1) / 2, 0], 0.01);
      for (const sx of [-1, 1]) m.box(0.06, 0.03, 0.4, 'blackMetal', [sx * w * 0.4, 0.015, 0], 0.005);
      return;
    }
  }
  flightCase(m, w, h, d);
};
