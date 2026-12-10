/**
 * Rigging e luci: americane a traliccio con correnti, diagonali e giunti, torri,
 * motori a catena; proiettori PAR, PAR LED, fresnel, sagomatori, teste mobili,
 * barre LED, blinder, strobo, palla a specchi; macchine del fumo, mixer luci.
 * I proiettori appesi pendono dal punto più alto del loro ingombro (y = h).
 */
import * as THREE from 'three';
import { fakeBeam } from '../kit/beam';
import type { M } from '../kit/model';
import { flightCase, rackCase } from './generic';
import { tripodBase } from './hardware';
import type { ModelFn, ModelIn } from './types';

type V3 = [number, number, number];

/** traliccio lungo +x di lunghezza L: 3 o 4 correnti, diagonali, piastre ai giunti ogni 2 m */
export function trussRun(m: M, L: number, sec: number, tri: boolean, parent: THREE.Object3D) {
  const r = 0.024;
  const h = sec / 2 - r;
  const chords: [number, number][] = tri
    ? [
        [0, h],
        [-h, -h * 0.75],
        [h, -h * 0.75],
      ]
    : [
        [-h, -h],
        [h, -h],
        [h, h],
        [-h, h],
      ];
  for (const [y, z] of chords) m.cyl(r, L, 'alu', [0, y, z], [0, 0, Math.PI / 2], 12, parent);
  const n = Math.max(1, Math.round(L / (m.k.detail ? 1 : 0.5)));
  const step = L / n;
  const faces = chords.length;
  for (let i = 0; i < n; i++) {
    const x0 = -L / 2 + i * step;
    for (let f = 0; f < faces; f++) {
      const [ya, za] = chords[f];
      const [yb, zb] = chords[(f + 1) % faces];
      // diagonale alternata su ogni faccia
      const flip = (i + f) % 2 === 0;
      m.rod([x0 + (flip ? 0 : step), ya, za], [x0 + (flip ? step : 0), yb, zb], r * 0.45, 'alu', parent, 6);
    }
  }
  // piastre/giunti a coda di rondine ogni 2 m e alle estremità
  if (!m.k.detail)
    for (let x = -L / 2; x <= L / 2 + 1e-6; x += Math.min(2, L)) {
      for (const [y, z] of chords) m.cyl(r * 1.45, 0.07, 'steel', [x, y, z], [0, 0, Math.PI / 2], 12, parent);
      if (!tri) m.box(0.008, sec * 0.9, sec * 0.9, 'alu', [x, 0, 0], 0.003, [0, 0, 0], parent);
    }
}

export const trussModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  const tri = id.includes('tri');
  if (id === 'truss-corner' || (w <= 0.6 && d <= 0.6 && h <= 0.6)) {
    // blocco d'angolo con tronchetti
    m.box(w, h, d, 'alu', [0, h / 2, 0], 0.02);
    return;
  }
  if (id === 'goalpost') {
    // porta: due torri e una traversa
    const sec = d;
    for (const s of [-1, 1]) {
      const t = m.group([(s * (w - sec)) / 2, h / 2, 0], [0, 0, Math.PI / 2]);
      trussRun(m, h, sec, false, t);
      m.box(0.8, 0.02, 0.8, 'steel', [(s * (w - sec)) / 2, 0.01, 0], 0.004);
    }
    trussRun(m, w, sec, false, m.group([0, h - sec / 2, 0]));
    return;
  }
  if (h > Math.max(w, d)) {
    // torre verticale con piastra di base
    const sec = Math.min(w, d);
    trussRun(m, h, Math.min(0.4, sec), tri, m.group([0, h / 2, 0], [0, 0, Math.PI / 2]));
    m.box(Math.max(0.8, sec * 2), 0.02, Math.max(0.8, sec * 2), 'steel', [0, 0.01, 0], 0.004);
    if (id === 'delay-tower') {
      // torre delay con diffusori in cima
      for (let i = 0; i < 3; i++)
        m.box(0.8, 0.3, 0.5, m.m('plastic', '#18191b'), [0, h - 0.2 - i * 0.32, 0.35], 0.01, [-0.05 * i, 0, 0]);
    }
    return;
  }
  // campata orizzontale lungo x o z
  const alongZ = d > w;
  const L = alongZ ? d : w;
  const sec = Math.min(h, alongZ ? w : d);
  const g = m.group([0, sec / 2, 0], [0, alongZ ? Math.PI / 2 : 0, 0]);
  trussRun(m, L, sec, tri, g);
};

/** motore a catena: corpo, catena verso l'alto, gancio e sacco catena */
export const motorModel: ModelFn = (m, x) => {
  const { h, id } = x;
  if (id === 'rigging-point') {
    m.box(0.3, 0.04, 0.3, 'steel', [0, h - 0.02, 0], 0.006);
    m.ring(0.04, 0.008, 'steel', [0, h - 0.08, 0], [0, 0, 0]);
    return;
  }
  if (id === 'truss-base') {
    m.box(x.w, 0.02, x.d, 'steel', [0, 0.01, 0], 0.004);
    return;
  }
  const y = h * 0.55;
  m.box(0.2, 0.26, 0.18, m.m('paint', '#1d1f22'), [0, y, 0], 0.03);
  m.cyl(0.07, 0.24, m.m('paint', '#1d1f22'), [0.12, y, 0], [0, 0, Math.PI / 2], 16);
  m.box(0.08, 0.12, 0.1, 'blackMetal', [-0.13, y, 0], 0.01);
  m.cyl(0.006, h - y + 1.2, 'steel', [0, (h + y + 1.2) / 2, 0], [0, 0, 0], 6); // catena
  m.cyl(0.1, 0.2, 'fabric', [0, y - 0.25, 0.03], [0, 0, 0], 14); // sacco catena
  m.ring(0.035, 0.008, 'steel', [0, y - 0.16, 0], [0, 0, 0]);
};

const BEAM = ['#ffdcae', '#9ec5ff', '#ff8fc8', '#b6a1ff', '#ffe9c9', '#8ff0d8'];
function beamColor(x: ModelIn): string {
  let h = 0;
  for (const c of x.o.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return /par64|fresnel|profile|pc|follow|house|work/.test(x.id) ? '#ffe2b8' : BEAM[h % BEAM.length];
}

/** forcella con morsetto a gancio sul tubo */
function clamp(m: M, y: number, parent?: THREE.Object3D) {
  m.box(0.05, 0.07, 0.04, 'blackMetal', [0, y + 0.035, 0], 0.01, [0, 0, 0], parent);
  m.ring(0.03, 0.007, 'blackMetal', [0, y + 0.1, 0], [0, Math.PI / 2, 0], parent);
}

function yoke(m: M, w: number, y: number, len: number, parent?: THREE.Object3D) {
  m.box(w + 0.04, 0.015, 0.04, 'blackMetal', [0, y, 0], 0.004, [0, 0, 0], parent);
  for (const s of [-1, 1])
    m.box(0.015, len, 0.04, 'blackMetal', [(s * (w + 0.04)) / 2, y - len / 2, 0], 0.004, [0, 0, 0], parent);
}

export const lightModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  const flown = x.o.z > 1;
  const col = beamColor(x);
  const lens = m.m('lens', col);
  // puntamento verso il centro del palco: appesi verso il basso, a terra verso l'alto
  const rx = flown ? Math.PI - 0.32 * x.aim : 0.6 * x.aim;
  const head = m.group([0, flown ? h * 0.55 : h * 0.4, 0]);
  let lensAt: V3;
  let spread: number;
  if (flown) clamp(m, h - 0.1);
  switch (x.glyph) {
    case 'par':
    case 'parled': {
      const led = x.glyph === 'parled';
      const r = Math.min(w, d) * 0.42;
      const len = led ? h * 0.45 : h * 0.75;
      if (flown) yoke(m, r * 2, h - 0.12, h * 0.45);
      const can = m.group([0, 0, 0], [rx, 0, 0], head);
      m.cyl(r, len, 'blackMetal', [0, len / 2, 0], [0, 0, 0], 20, can);
      m.cyl(r * 1.08, 0.025, 'blackMetal', [0, len, 0], [0, 0, 0], 20, can);
      m.cyl(r * 0.92, 0.006, lens, [0, len + 0.012, 0], [0, 0, 0], 20, can);
      if (led && !m.k.detail)
        for (let i = 0; i < 7; i++) {
          const a = (i / 6) * Math.PI * 2;
          const rr = i === 6 ? 0 : r * 0.55;
          m.sphere(r * 0.16, lens, [Math.cos(a) * rr, len + 0.014, Math.sin(a) * rr], [1, 0.4, 1], can, 8);
        }
      lensAt = [0, len, 0];
      head.updateMatrix();
      spread = led ? 0.22 : 0.14;
      addBeam(m, x, head, can, lensAt, spread, col, flown);
      return;
    }
    case 'fresnel':
    case 'profile': {
      const prof = x.glyph === 'profile';
      if (id === 'light-followspot') {
        // seguipersone su treppiede
        tripodBase(m, 0.5, 0.5, 0.015);
        m.cyl(0.03, 1.1, 'blackMetal', [0, 0.6, 0], [0, 0, 0], 10);
        const g = m.group([0, 1.25, 0], [-Math.PI / 2 + 0.15, 0, 0]);
        m.cyl(0.16, 1.1, 'blackMetal', [0, 0, 0], [0, 0, 0], 24, g);
        m.cone(0.12, 0.16, 0.25, 'blackMetal', [0, 0.65, 0], [0, 0, 0], 24, false, g);
        m.cyl(0.11, 0.008, lens, [0, 0.78, 0], [0, 0, 0], 24, g);
        return;
      }
      if (id === 'light-laser') {
        m.box(w, h * 0.6, d, 'blackMetal', [0, h * 0.5, 0], 0.01);
        m.cyl(0.02, 0.01, lens, [0, h * 0.5, d / 2 + 0.006], [Math.PI / 2, 0, 0], 12);
        return;
      }
      const len = prof ? Math.max(d, 0.6) : Math.max(0.3, d * 0.8);
      const r = Math.min(w * 0.45, 0.16);
      if (flown) yoke(m, r * 2, h - 0.12, h * 0.5);
      const body = m.group([0, 0, 0], [rx, 0, 0], head);
      if (prof) {
        // sagomatore: corpo lampada, porta-coltelli, tubo lenti
        m.box(r * 2, len * 0.35, r * 2.2, 'blackMetal', [0, -len * 0.05, 0], 0.03, [0, 0, 0], body);
        m.box(r * 2.2, 0.06, r * 2.2, 'darkMetal', [0, len * 0.16, 0], 0.01, [0, 0, 0], body);
        m.cyl(r * 0.8, len * 0.45, 'blackMetal', [0, len * 0.42, 0], [0, 0, 0], 20, body);
        m.cyl(r * 0.85, 0.03, 'blackMetal', [0, len * 0.65, 0], [0, 0, 0], 20, body);
        m.cyl(r * 0.72, 0.006, lens, [0, len * 0.665, 0], [0, 0, 0], 20, body);
        if (!m.k.detail)
          for (let i = 0; i < 4; i++)
            m.box(
              0.012,
              0.03,
              0.05,
              'chrome',
              [Math.cos((i * Math.PI) / 2) * r * 1.15, len * 0.16, Math.sin((i * Math.PI) / 2) * r * 1.15],
              0.003,
              [0, (i * Math.PI) / 2, 0],
              body,
            );
        lensAt = [0, len * 0.67, 0];
        spread = 0.1;
      } else {
        // fresnel con alette (barndoors)
        m.box(r * 2, len, r * 2, 'blackMetal', [0, len / 2 - 0.05, 0], 0.03, [0, 0, 0], body);
        m.cyl(r * 0.8, 0.008, lens, [0, len - 0.045, 0], [0, 0, 0], 24, body);
        if (!m.k.detail)
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            const fl = m.group([Math.cos(a) * r, len - 0.05, Math.sin(a) * r], [0, -a, 0], body);
            m.box(0.004, 0.14, r * 1.8, 'blackMetal', [0.06, 0.06, 0], 0.001, [0, 0, -0.5], fl);
          }
        lensAt = [0, len - 0.04, 0];
        spread = 0.26;
      }
      addBeam(m, x, head, body, lensAt, spread, col, flown);
      return;
    }
    case 'movinghead': {
      // base, forcella rotante e testa con lente frontale
      const bw = w;
      const baseH = h * 0.3;
      const by = flown ? h - baseH : 0;
      m.box(bw, baseH, d, 'plasticGloss', [0, by + baseH / 2, 0], 0.03);
      if (!m.k.detail)
        m.box(bw * 0.35, baseH * 0.45, 0.004, m.m('screen', '#6ea8ff'), [0, by + baseH / 2, d / 2 + 0.002], 0.002);
      const yokeLen = h * 0.42;
      const yy = flown ? by : by + baseH;
      const yk = m.group([0, yy, 0], [flown ? Math.PI : 0, 0, 0]);
      m.cyl(bw * 0.32, 0.04, 'plasticGloss', [0, 0.02, 0], [0, 0, 0], 20, yk);
      for (const s of [-1, 1])
        m.box(0.05, yokeLen, bw * 0.4, 'plasticGloss', [(s * bw) / 2.6, yokeLen / 2 + 0.02, 0], 0.02, [0, 0, 0], yk);
      const hr = Math.min(bw * 0.32, yokeLen * 0.55);
      const hd = m.group([0, yokeLen * 0.62, 0], [flown ? -0.35 * x.aim : 0.5 * x.aim, 0, 0], yk);
      const wash = /wash/.test(id);
      m.sphere(hr, 'plasticGloss', [0, 0, 0], [1, 1.15, 1], hd, 20);
      m.cyl(hr * 0.95, hr * 0.6, 'plasticGloss', [0, hr * 0.75, 0], [0, 0, 0], 20, hd);
      m.cyl(hr * 0.86, 0.008, lens, [0, hr * 1.06, 0], [0, 0, 0], 24, hd);
      if (wash && !m.k.detail)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          m.sphere(hr * 0.12, lens, [Math.cos(a) * hr * 0.55, hr * 1.07, Math.sin(a) * hr * 0.55], [1, 0.4, 1], hd, 8);
        }
      addBeam(m, x, yk, hd, [0, hr * 1.07, 0], /beam/.test(id) ? 0.035 : wash ? 0.24 : 0.12, col, flown);
      return;
    }
    case 'ledbar': {
      const n = Math.max(4, Math.round(w / 0.08));
      const g = m.group([0, h / 2, 0], [flown ? 0.5 * x.aim : -0.5, 0, 0]);
      m.box(w, h * 0.7, d, 'blackMetal', [0, 0, 0], 0.01, [0, 0, 0], g);
      for (let i = 0; i < n; i++)
        m.box(
          (w / n) * 0.8,
          h * 0.4,
          0.006,
          lens,
          [-w / 2 + (w / n) * (i + 0.5), 0, d / 2 + 0.003],
          0.002,
          [0, 0, 0],
          g,
        );
      return;
    }
    case 'blinder': {
      const cells = id.endsWith('8') ? 8 : id.endsWith('4') ? 4 : id.endsWith('2') ? 2 : 4;
      const cols = cells >= 4 ? cells / 2 : 2;
      const rows = cells >= 4 ? 2 : 1;
      const g = m.group([0, h / 2, 0], [flown ? 0.25 * x.aim : 0, 0, 0]);
      m.box(w, h, d * 0.7, 'blackMetal', [0, 0, 0], 0.02, [0, 0, 0], g);
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const cx = -w / 2 + (w / cols) * (i + 0.5);
          const cy = -h / 2 + (h / rows) * (j + 0.5);
          const r = Math.min(w / cols, h / rows) * 0.42;
          m.cone(r * 0.5, r, 0.04, 'chrome', [cx, cy, d * 0.35], [-Math.PI / 2, 0, 0], 20, true, g);
          m.cyl(r * 0.5, 0.01, lens, [cx, cy, d * 0.33], [Math.PI / 2, 0, 0], 16, g);
        }
      return;
    }
    case 'strobe': {
      const g = m.group([0, h / 2, 0], [flown ? 0.25 * x.aim : 0, 0, 0]);
      m.box(w, h, d, 'blackMetal', [0, 0, 0], 0.02, [0, 0, 0], g);
      m.box(w * 0.85, h * 0.45, 0.006, m.m('lens', '#ffffff'), [0, 0, d / 2 + 0.003], 0.004, [0, 0, 0], g);
      return;
    }
    case 'mirrorball': {
      const r = Math.min(w, h) / 2;
      m.sphere(r, 'chrome', [0, h / 2, 0], [1, 1, 1], undefined, m.k.detail ? 10 : 14);
      m.cyl(0.004, 0.5, 'steel', [0, h + 0.25, 0], [0, 0, 0], 6);
      m.box(0.1, 0.08, 0.1, 'blackMetal', [0, h + 0.04, 0], 0.01);
      return;
    }
  }
  // luce di sala / lavoro
  m.box(w, h * 0.6, d, 'blackMetal', [0, h * 0.4, 0], 0.02);
  m.box(w * 0.8, 0.006, d * 0.8, m.m('lens', '#fff3d6'), [0, h * 0.1, 0], 0.003);
};

/** fascio di luce dal punto della lente, lungo l'asse della testa */
function addBeam(
  m: M,
  x: ModelIn,
  _pivot: THREE.Object3D,
  head: THREE.Object3D,
  at: V3,
  spread: number,
  color: string,
  flown: boolean,
) {
  if (!x.beams || !flown || m.k.wireframe) return;
  const len = Math.max(1, x.o.z + 0.2);
  const beam = fakeBeam(len, spread, color);
  // la geometria del fascio si estende verso -y: la testa punta verso +y, quindi va girata
  beam.position.set(...at);
  beam.rotation.x = Math.PI;
  head.add(beam);
}

/** macchine del fumo, mixer luci, rack dimmer, stativi */
export const lightingGearModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'haze': {
      m.box(w, h * 0.8, d, m.m('paint', '#202226'), [0, h * 0.4, 0], 0.02);
      m.cyl(0.03, 0.08, 'steel', [0, h * 0.45, d / 2 + 0.04], [Math.PI / 2, 0, 0], 12);
      m.box(0.15, 0.04, 0.12, 'rubber', [0, h * 0.82, 0], 0.01);
      m.cyl(0.06, 0.22, m.m('plastic', '#e9ecef'), [-w * 0.3, 0.11, -d * 0.2], [0, 0, 0], 16); // tanica liquido
      if (id === 'low-fog') m.box(w * 0.9, h * 0.3, 0.1, 'darkMetal', [0, h * 0.2, d / 2 + 0.05], 0.01);
      return;
    }
    case 'fan': {
      m.cyl(Math.min(w, h) * 0.45, 0.12, 'blackMetal', [0, h / 2, 0], [Math.PI / 2, 0, 0], 28);
      m.box(w * 0.6, 0.05, 0.3, 'blackMetal', [0, 0.025, 0], 0.01);
      return;
    }
    case 'lightdesk': {
      const top = 0.78;
      m.box(w, 0.05, d, 'blackMetal', [0, top - 0.025, 0], 0.008);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          m.cyl(
            0.02,
            top - 0.05,
            'blackMetal',
            [sx * (w / 2 - 0.06), (top - 0.05) / 2, sz * (d / 2 - 0.08)],
            [0, 0, 0],
            8,
          );
      m.box(w * 0.9, 0.1, d * 0.6, 'console', [0, top + 0.05, -d * 0.1], 0.01, [0.1, 0, 0]);
      const n = w > 0.8 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const sx = n === 1 ? 0 : (i ? 1 : -1) * w * 0.22;
        m.box(0.38, 0.26, 0.03, 'blackMetal', [sx, top + 0.28, d * 0.3], 0.008, [-0.25, 0, 0]);
        m.box(0.35, 0.22, 0.004, m.m('screen', '#5aa7ff'), [sx, top + 0.28, d * 0.3 - 0.018], 0.002, [-0.25, 0, 0]);
      }
      return;
    }
    case 'stand':
    case 'tbar': {
      // stativo luci con barra a T
      tripodBase(m, Math.min(0.7, w / 2), 0.5, 0.015);
      m.cyl(0.024, h * 0.6, 'blackMetal', [0, h * 0.3, 0], [0, 0, 0], 12);
      m.cyl(0.018, h * 0.42, 'alu', [0, h * 0.79, 0], [0, 0, 0], 12);
      if (x.glyph === 'tbar' || w > 0.8) m.cyl(0.02, Math.min(w, 1.2), 'alu', [0, h, 0], [0, 0, Math.PI / 2], 12);
      return;
    }
    case 'rack':
      return rackCase(m, w, h, d);
  }
  flightCase(m, w, h, d);
};
