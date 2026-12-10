/**
 * Video, corrente, sicurezza e logistica: LED wall a moduli su struttura, schermi
 * di proiezione con cornice, TV su stativo, proiettori, telecamere; quadri elettrici
 * con prese CEE, generatori, passacavi; transenne, estintori, uscite; furgoni, tende.
 */
import type { M } from '../kit/model';
import { flightCase, rackCase } from './generic';
import { tripodBase } from './hardware';
import type { ModelFn } from './types';

export const videoModel: ModelFn = (m, x) => {
  const { w, d, h, id, tint } = x;
  switch (x.glyph) {
    case 'ledwall': {
      // moduli 0,5 m con fughe, struttura posteriore e piedi
      const depth = Math.max(0.08, d * 0.6);
      m.box(w, h, depth, 'blackMetal', [0, h / 2, -depth / 2], 0.004);
      m.box(w - 0.004, h - 0.004, 0.004, m.m('ledwall', '#4f6bff'), [0, h / 2, 0.002], 0);
      if (!m.k.detail && w > 1) {
        for (let xx = -w / 2 + 0.5; xx < w / 2 - 0.01; xx += 0.5)
          m.box(0.004, h, 0.006, 'blackMetal', [xx, h / 2, 0.004], 0);
        for (let yy = 0.5; yy < h - 0.01; yy += 0.5) m.box(w, 0.004, 0.006, 'blackMetal', [0, yy, 0.004], 0);
      }
      if (x.o.z < 0.1 || x.o.z > 0)
        for (const s of [-1, 1]) {
          // stabilizzatori a terra (sotto la quota di appoggio)
          const foot = -x.o.z;
          m.box(0.06, Math.max(0.05, x.o.z), 0.06, 'blackMetal', [(s * w) / 2.5, foot / 2, -depth], 0.006);
          m.box(0.08, 0.03, 1, 'blackMetal', [(s * w) / 2.5, foot + 0.015, -depth - 0.3], 0.006);
        }
      return;
    }
    case 'screen': {
      // schermo di proiezione con cornice nera e piedi
      m.box(w, h, 0.02, m.m('paint', '#f2f2ee'), [0, h / 2, 0], 0.002);
      for (const sy of [0, 1]) m.box(w + 0.1, 0.05, 0.04, 'blackMetal', [0, sy * h, 0], 0.006);
      for (const sx of [-1, 1]) m.box(0.05, h + 0.05, 0.04, 'blackMetal', [(sx * (w + 0.05)) / 2, h / 2, 0], 0.006);
      for (const sx of [-1, 1]) {
        m.box(0.04, x.o.z + 0.02, 0.04, 'blackMetal', [(sx * w) / 2, -x.o.z / 2, -0.02], 0.004);
        m.box(0.06, 0.03, 0.8, 'blackMetal', [(sx * w) / 2, -x.o.z + 0.015, -0.1], 0.004);
      }
      return;
    }
    case 'monitor': {
      if (id === 'confidence' || id === 'teleprompter') {
        const g = m.group([0, 0.05, 0], [-0.5, 0, 0]);
        m.box(w, 0.04, h * 0.9, 'blackMetal', [0, 0, 0], 0.01, [0, 0, 0], g);
        m.box(w * 0.92, 0.004, h * 0.8, m.m('screen', '#4f8cff'), [0, 0.022, 0], 0.002, [0, 0, 0], g);
        if (id === 'teleprompter') {
          m.cyl(0.02, h, 'blackMetal', [0, h / 2, -0.2], [0, 0, 0], 10);
          m.box(w * 0.8, w * 0.6, 0.006, m.m('glass'), [0, h, -0.1], 0.002, [-0.7, 0, 0]);
        }
        return;
      }
      // TV su stativo con piede a T
      m.box(w, h, 0.05, 'blackMetal', [0, h / 2, 0], 0.01);
      m.box(w - 0.03, h - 0.03, 0.004, m.m('screen', tint), [0, h / 2, 0.027], 0.002);
      m.cyl(0.03, x.o.z + h / 2, 'blackMetal', [0, (-x.o.z + h / 2) / 2, -0.06], [0, 0, 0], 12);
      m.box(0.7, 0.03, 0.5, 'blackMetal', [0, -x.o.z + 0.015, -0.06], 0.006);
      return;
    }
    case 'projector': {
      m.box(w, h, d, m.m('plastic', '#e4e6ea'), [0, h / 2, 0], 0.02);
      m.cyl(Math.min(h * 0.35, 0.08), 0.06, 'blackMetal', [w * 0.25, h / 2, d / 2 + 0.03], [Math.PI / 2, 0, 0], 20);
      m.cyl(Math.min(h * 0.3, 0.07), 0.004, 'lens', [w * 0.25, h / 2, d / 2 + 0.062], [Math.PI / 2, 0, 0], 20);
      return;
    }
    case 'camera': {
      if (id === 'cam-ptz') {
        m.box(0.18, 0.08, 0.18, 'plastic', [0, h - 0.04, 0], 0.02);
        m.sphere(0.09, m.m('plastic', '#e4e6ea'), [0, h - 0.15, 0.02], [1, 1, 1]);
        m.cyl(0.035, 0.02, 'lens', [0, h - 0.15, 0.11], [Math.PI / 2, 0, 0], 16);
        return;
      }
      // telecamera broadcast su treppiede (o carrello/jib)
      if (id === 'cam-jib') {
        tripodBase(m, 0.8, 0.6, 0.02);
        m.rod([0, 1.3, 0], [0, h, d * 0.4], 0.04, 'alu');
        m.rod([0, 1.3, 0], [0, 1.2, -d * 0.3], 0.04, 'alu');
        m.box(0.3, 0.3, 0.3, 'blackMetal', [0, 1.2, -d * 0.3], 0.02);
      } else if (id === 'cam-dolly') {
        m.box(0.8, 0.15, 1, 'darkMetal', [0, 0.25, 0], 0.02);
        for (const s of [-1, 1]) m.box(0.06, 0.06, d, 'alu', [s * 0.35, 0.03, 0], 0.01);
        m.cyl(0.05, h - 0.5, 'darkMetal', [0, (h - 0.1) / 2, 0], [0, 0, 0], 12);
      } else if (id === 'cam-handheld') {
        m.cyl(0.02, h - 0.3, 'blackMetal', [0, (h - 0.3) / 2, 0], [0, 0, 0], 8);
      } else {
        tripodBase(m, 0.45, 0.6, 0.015, undefined, 'blackMetal');
        m.cyl(0.035, h - 0.75, 'blackMetal', [0, (h - 0.15) / 2 + 0.2, 0], [0, 0, 0], 12);
      }
      const cy = id === 'cam-jib' ? h : h - 0.12;
      const cz = id === 'cam-jib' ? d * 0.4 : 0;
      m.box(0.16, 0.2, 0.35, 'darkMetal', [0, cy, cz], 0.02);
      m.cyl(0.055, 0.22, 'blackMetal', [0, cy - 0.01, cz + 0.27], [Math.PI / 2, 0, 0], 20);
      m.cyl(0.048, 0.004, 'lens', [0, cy - 0.01, cz + 0.382], [Math.PI / 2, 0, 0], 20);
      m.box(0.12, 0.08, 0.02, m.m('screen', '#4f8cff'), [0.1, cy + 0.08, cz - 0.1], 0.004, [0, 0.6, 0]);
      if (id !== 'cam-jib') m.rod([0, cy - 0.05, cz - 0.15], [0.05, cy - 0.2, cz - 0.6], 0.012, 'blackMetal'); // manico panoramica
      return;
    }
    case 'switcher':
    case 'device':
    case 'table':
      break;
  }
  if (x.glyph === 'rack') return rackCase(m, w, h, d);
  if (h >= 0.9) {
    // regia video: tavolo con mixer e monitor
    m.box(w, 0.04, d, 'woodDark', [0, h - 0.24, 0], 0.006);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.02, h - 0.26, 'blackMetal', [sx * (w / 2 - 0.05), (h - 0.26) / 2, sz * (d / 2 - 0.05)], [0, 0, 0], 8);
    m.box(Math.min(0.7, w * 0.6), 0.08, 0.35, 'console', [0, h - 0.18, -d * 0.1], 0.01);
    m.box(Math.min(0.6, w * 0.5), 0.35, 0.03, 'blackMetal', [0, h + 0.05, d * 0.3], 0.01);
    m.box(Math.min(0.57, w * 0.48), 0.32, 0.004, m.m('screen', '#4f8cff'), [0, h + 0.05, d * 0.3 - 0.016], 0.002);
    return;
  }
  flightCase(m, w, h, d);
};

/** presa industriale CEE sul pannello frontale */
function cee(m: M, x: number, y: number, z: number, color: string, r = 0.035) {
  m.cyl(r, 0.05, m.m('plastic', color), [x, y, z + 0.025], [Math.PI / 2, 0, 0], 16);
  m.cyl(r * 1.05, 0.012, m.m('plastic', color), [x, y + r * 0.6, z + 0.045], [Math.PI / 2 - 0.6, 0, 0], 16);
}

export const powerModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'power': {
      // quadro di distribuzione: cassa in metallo con prese CEE e Schuko, interruttori
      m.box(w, h, d, m.m('paint', '#2d3035'), [0, h / 2, 0], 0.02);
      const n = Math.max(2, Math.round(w / 0.12));
      for (let i = 0; i < n; i++) cee(m, -w / 2 + (w / n) * (i + 0.5), h * 0.35, d / 2, i % 3 ? '#1f5fbf' : '#c92a2a');
      if (!m.k.detail) {
        m.box(w * 0.8, h * 0.22, 0.01, m.m('glass'), [0, h * 0.75, d / 2 + 0.005], 0.004);
        for (let i = 0; i < 8; i++)
          m.box(
            0.018,
            0.04,
            0.01,
            m.m('plastic', '#e9ecef'),
            [-w * 0.32 + i * w * 0.09, h * 0.75, d / 2 + 0.003],
            0.002,
          );
      }
      for (const s of [-1, 1]) m.box(0.03, 0.05, d * 0.6, 'blackMetal', [(s * w) / 2 + s * 0.015, h * 0.8, 0], 0.006);
      return;
    }
    case 'socket': {
      const color = /125|63|32-3|16-3/.test(id) ? '#c92a2a' : /powercon/.test(id) ? '#1f5fbf' : '#1f5fbf';
      m.box(w * 0.8, h, d * 0.8, m.m('plastic', '#3a3d42'), [0, h / 2, 0], 0.01);
      cee(m, 0, h / 2, d * 0.4, color, Math.min(0.04, w * 0.2));
      return;
    }
    case 'generator': {
      // gruppo elettrogeno insonorizzato su skid
      m.box(w, 0.12, d, 'blackMetal', [0, 0.06, 0], 0.01);
      m.box(w, h - 0.12, d, m.m('paint', '#d9a400'), [0, 0.12 + (h - 0.12) / 2, 0], 0.03);
      for (let i = 0; i < 4; i++)
        m.box(0.012, h * 0.5, d * 0.7, 'darkMetal', [-w * 0.4 + i * 0.05, h * 0.55, 0], 0.003);
      m.cyl(0.06, 0.35, 'darkMetal', [w * 0.35, h + 0.17, 0], [0, 0, 0], 14);
      m.box(0.4, 0.3, 0.02, 'blackMetal', [w * 0.2, h * 0.6, d / 2 + 0.01], 0.004);
      return;
    }
    case 'cableramp': {
      // passacavi a canali con coperchio giallo
      m.box(w, h * 0.7, d, 'rubber', [0, h * 0.35, 0], Math.min(0.02, h * 0.3));
      m.box(w * 0.98, 0.006, d * 0.6, m.m('paint', '#f2c200'), [0, h * 0.72, 0], 0.002);
      return;
    }
    case 'ledbar':
      m.box(w, h, d, m.m('plastic', '#1d1f22'), [0, h / 2, 0], 0.006);
      for (let i = 0; i < Math.round(w / 0.07); i++)
        m.box(0.03, 0.006, d * 0.6, 'rubber', [-w / 2 + 0.05 + i * 0.07, h + 0.003, 0], 0.002);
      return;
  }
  if (x.glyph === 'rack' || id.startsWith('ups')) return rackCase(m, w, h, d);
  flightCase(m, w, h, d);
};

export const safetyModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  switch (x.glyph) {
    case 'barrier': {
      if (id.startsWith('crowd')) {
        // transenna antipanico: pedana, montanti inclinati, pannello pieno e corrimano
        m.box(w, 0.03, d, 'alu', [0, 0.015, 0], 0.006);
        for (const s of [-1, 1])
          m.rod([(s * w) / 2 - s * 0.04, 0, d * 0.1], [(s * w) / 2 - s * 0.04, h, -d * 0.35], 0.03, 'alu');
        m.box(w, h * 0.75, 0.01, 'alu', [0, h * 0.5, -d * 0.18], 0.004, [0.35, 0, 0]);
        m.cyl(0.035, w, 'alu', [0, h, -d * 0.38], [0, 0, Math.PI / 2], 14);
        return;
      }
      // transenna/parapetto modulare tubolare
      for (const s of [-1, 1]) m.rod([(s * w) / 2, 0, 0], [(s * w) / 2, h, 0], 0.02, 'steel');
      m.rod([-w / 2, h, 0], [w / 2, h, 0], 0.02, 'steel');
      m.rod([-w / 2, 0.1, 0], [w / 2, 0.1, 0], 0.015, 'steel');
      if (id !== 'handrail')
        for (let i = 1; i < Math.round(w / 0.12); i++)
          m.rod([-w / 2 + i * 0.12, 0.1, 0], [-w / 2 + i * 0.12, h, 0], 0.007, 'steel');
      for (const s of [-1, 1]) m.box(0.06, 0.02, 0.5, 'steel', [(s * w) / 2, 0.01, 0], 0.004);
      return;
    }
    case 'extinguisher': {
      const r = Math.min(w, d) * 0.4;
      m.lathe(
        'ext',
        [
          [0, 0],
          [1, 0],
          [1, 0.85],
          [0.8, 0.95],
          [0.3, 1],
          [0, 1],
        ],
        m.m('lacquer', '#c92a2a'),
        [0, 0, 0],
        [0, 0, 0],
        [r, h * 0.85, r],
        24,
      );
      m.cyl(0.02, 0.06, 'blackMetal', [0, h * 0.88, 0], [0, 0, 0], 10);
      m.box(0.1, 0.02, 0.03, 'blackMetal', [0.03, h * 0.93, 0], 0.004);
      m.rod([0.02, h * 0.86, 0], [r * 1.2, h * 0.3, 0.02], 0.008, 'rubber');
      m.box(r * 1.6, h * 0.2, 0.005, m.m('paint', '#f2f2f2'), [0, h * 0.5, r + 0.001], 0.002);
      return;
    }
    case 'firstaid': {
      m.box(w, h, d, m.m('plastic', id === 'defibrillator' ? '#2f9e44' : '#f2f2f2'), [0, h / 2, 0], 0.02);
      const c = id === 'defibrillator' ? '#ffffff' : '#c92a2a';
      m.box(w * 0.4, h * 0.12, 0.006, m.m('paint', c), [0, h / 2, d / 2 + 0.003], 0.002);
      m.box(w * 0.12, h * 0.4, 0.006, m.m('paint', c), [0, h / 2, d / 2 + 0.003], 0.002);
      return;
    }
    case 'exit': {
      // porta d'uscita con maniglione e segnale luminoso
      for (const s of [-1, 1]) m.box(0.06, h, 0.1, m.m('paint', '#3a3d42'), [(s * w) / 2, h / 2, 0], 0.006);
      m.box(w, 0.08, 0.1, m.m('paint', '#3a3d42'), [0, h, 0], 0.006);
      m.box(w - 0.06, h - 0.04, 0.04, m.m('paint', '#6b7280'), [0, h / 2 - 0.02, 0], 0.004);
      m.box(w * 0.8, 0.04, 0.06, 'steel', [0, 1.0, 0.05], 0.01);
      m.box(0.4, 0.15, 0.04, m.m('led', '#2fd16b'), [0, h + 0.2, 0], 0.01);
      return;
    }
  }
  if (id === 'safety-sign') {
    m.box(w, h, 0.01, m.m('led', '#2fd16b'), [0, h / 2, 0], 0.004);
    return;
  }
  flightCase(m, w, h, d);
};

export const logisticsModel: ModelFn = (m, x) => {
  const { w, d, h, id } = x;
  if (x.glyph === 'vehicle') {
    if (id === 'forklift' || id === 'scissor-lift') {
      m.box(w, 0.6, d * 0.7, m.m('paint', '#f2a900'), [0, 0.5, -d * 0.1], 0.04);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          m.cyl(0.22, 0.2, 'rubber', [sx * (w / 2 - 0.1), 0.22, sz * d * 0.3], [0, 0, Math.PI / 2], 18);
      if (id === 'forklift') {
        for (const s of [-1, 1]) m.box(0.08, h, 0.08, 'darkMetal', [s * 0.3, h / 2, d / 2 - 0.2], 0.01);
        for (const s of [-1, 1]) m.box(0.1, 0.05, 1.1, 'darkMetal', [s * 0.25, 0.1, d / 2 + 0.3], 0.01);
        m.box(w * 0.9, 0.05, d * 0.5, 'darkMetal', [0, h - 0.1, -d * 0.1], 0.01);
      } else {
        for (let i = 0; i < 4; i++) {
          const y = 0.8 + i * ((h - 1.2) / 4);
          m.rod([-w * 0.4, y, -d * 0.3], [w * 0.4, y + (h - 1.2) / 4, d * 0.3], 0.04, 'darkMetal');
        }
        m.box(w, 0.1, d * 0.9, m.m('paint', '#f2a900'), [0, h - 0.4, 0], 0.01);
        for (const s of [-1, 1])
          m.rod([(s * w) / 2, h - 0.35, -d * 0.45], [(s * w) / 2, h - 0.35, d * 0.45], 0.02, 'steel');
      }
      return;
    }
    // furgone o camion: cabina e cassone, ruote
    const cabL = Math.min(2.2, d * 0.28);
    const box = d - cabL;
    const wheelR = Math.min(0.5, h * 0.14);
    m.box(w, h - wheelR, box, m.m('paint', '#e9ecef'), [0, wheelR + (h - wheelR) / 2, -cabL / 2], 0.05);
    m.box(
      w,
      (h - wheelR) * 0.75,
      cabL,
      m.m('paint', '#d0d4da'),
      [0, wheelR + ((h - wheelR) * 0.75) / 2, d / 2 - cabL / 2],
      0.12,
    );
    m.box(
      w * 0.9,
      (h - wheelR) * 0.28,
      0.02,
      m.m('glass'),
      [0, wheelR + (h - wheelR) * 0.55, d / 2 + 0.002],
      0.01,
      [-0.2, 0, 0],
    );
    for (const sx of [-1, 1])
      for (const z of [d / 2 - cabL * 0.6, -d / 2 + 1, ...(d > 8 ? [-d / 2 + 2.2] : [])])
        m.cyl(wheelR, 0.3, 'rubber', [sx * (w / 2 - 0.12), wheelR, z], [0, 0, Math.PI / 2], 20);
    return;
  }
  if (x.glyph === 'tent') {
    // gazebo FOH: 4 gambe e tetto a piramide
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.box(0.05, h - 0.5, 0.05, 'alu', [sx * (w / 2 - 0.03), (h - 0.5) / 2, sz * (d / 2 - 0.03)], 0.006);
    m.cone(0.05, Math.hypot(w, d) / 2, 0.5, m.m('fabric', '#f2f2f2'), [0, h - 0.25, 0], [0, Math.PI / 4, 0], 4);
    m.box(w, 0.25, 0.01, m.m('fabric', '#f2f2f2'), [0, h - 0.62, d / 2], 0.002);
    return;
  }
  if (id === 'pallet') {
    for (let i = 0; i < 5; i++) m.box(w, 0.022, 0.1, 'wood', [0, 0.133, -d / 2 + 0.05 + i * ((d - 0.1) / 4)], 0.003);
    for (const sx of [-1, 0, 1]) m.box(0.1, 0.1, d, 'wood', [sx * (w / 2 - 0.05), 0.06, 0], 0.003);
    return;
  }
  if (id === 'dolly') {
    m.box(w, 0.04, d, 'wood', [0, 0.11, 0], 0.006);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.04, 0.03, 'rubber', [sx * (w / 2 - 0.06), 0.045, sz * (d / 2 - 0.06)], [0, 0, Math.PI / 2], 12);
    return;
  }
  flightCase(m, w, h, d);
};
