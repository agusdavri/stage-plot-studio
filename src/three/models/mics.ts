/**
 * Microfoni e aste. Ogni microfono è costruito lungo +y in un gruppo che poi viene
 * orientato verso la sorgente (-z, cioè verso il musicista che sta dietro l'asta).
 */
import * as THREE from 'three';
import { sharedGeo, type M } from '../kit/model';
import { micClip, micStand, tripodBase } from './hardware';
import type { ModelFn, ModelIn } from './types';

type V3 = [number, number, number];
export type MicKind =
  'vocal' | 'inst' | 'pencil' | 'ld' | 'kick' | 'clip' | 'shotgun' | 'wl' | 'lav' | 'head' | 'boundary' | 'goose';

const VOCAL = /sm58|beta58|e835|e935|e945|om7|ksm8|m80|ksm9|e965|sm86|beta87|qlxd2|ulxd2|slxd2|skm|ad2|wl-handheld/;

export function micKindOf(x: Pick<ModelIn, 'glyph' | 'id'>): MicKind {
  switch (x.glyph) {
    case 'micCond':
      return /ksm9|e965|sm86|beta87/.test(x.id) ? 'vocal' : 'pencil';
    case 'micLD':
      return 'ld';
    case 'micKick':
      return 'kick';
    case 'micClip':
      return 'clip';
    case 'micShotgun':
      return 'shotgun';
    case 'micWl':
      return 'wl';
    case 'micLav':
      return 'lav';
    case 'micHead':
      return 'head';
    case 'micBoundary':
      return 'boundary';
    case 'micGoose':
      return 'goose';
  }
  return VOCAL.test(x.id) || x.glyph === 'micstand' || x.glyph === 'boom' ? 'vocal' : 'inst';
}

/** testa del microfono, asse lungo +y del gruppo `g`; restituisce la lunghezza */
export function micHead(m: M, kind: MicKind, g: THREE.Object3D, tint?: string): number {
  switch (kind) {
    case 'vocal':
    case 'wl': {
      const L = kind === 'wl' ? 0.25 : 0.18;
      m.cone(
        0.021,
        0.013,
        L * 0.82,
        kind === 'wl' ? 'darkMetal' : 'blackMetal',
        [0, L * 0.41, 0],
        [0, 0, 0],
        20,
        false,
        g,
      );
      m.cyl(0.022, 0.012, 'steel', [0, L * 0.83, 0], [0, 0, 0], 20, g);
      m.sphere(0.026, 'grilleMetal', [0, L * 0.93, 0], [1, 0.92, 1], g, 20);
      m.cyl(0.011, 0.012, 'steel', [0, 0.006, 0], [0, 0, 0], 12, g); // connettore XLR
      if (kind === 'wl') {
        m.cyl(0.0142, 0.012, 'led', [0, L * 0.25, 0], [0, 0, 0], 16, g); // anello colorato del canale
        m.cyl(0.0075, 0.04, 'plastic', [0, -0.018, 0], [0, 0, 0], 10, g); // antenna interna/coda
        void tint;
      }
      return L + 0.02;
    }
    case 'inst': {
      m.cyl(0.016, 0.13, 'blackMetal', [0, 0.065, 0], [0, 0, 0], 18, g);
      m.cone(0.017, 0.016, 0.035, 'grilleMetal', [0, 0.148, 0], [0, 0, 0], 18, false, g);
      m.cyl(0.0172, 0.006, 'steel', [0, 0.132, 0], [0, 0, 0], 18, g);
      return 0.17;
    }
    case 'pencil': {
      m.cyl(0.0105, 0.13, 'steel', [0, 0.065, 0], [0, 0, 0], 16, g);
      m.cyl(0.011, 0.03, 'grilleMetal', [0, 0.145, 0], [0, 0, 0], 16, g);
      m.cyl(0.0108, 0.004, 'darkMetal', [0, 0.128, 0], [0, 0, 0], 16, g);
      return 0.16;
    }
    case 'ld': {
      // corpo, testa a capsula e sospensione elastica
      m.cyl(0.026, 0.13, 'darkMetal', [0, 0.065, 0], [0, 0, 0], 20, g);
      m.part(capsuleGeo(), 'grilleMetal', [0, 0.17, 0], [0, 0, 0], [0.03, 0.045, 0.03], g);
      if (!m.k.detail) {
        m.ring(0.045, 0.004, 'blackMetal', [0, 0.08, 0], [Math.PI / 2, 0, 0], g);
        m.ring(0.045, 0.004, 'blackMetal', [0, 0.02, 0], [Math.PI / 2, 0, 0], g);
        for (const s of [-1, 1]) m.rod([s * 0.045, 0.02, 0], [s * 0.045, 0.08, 0], 0.003, 'blackMetal', g);
      }
      return 0.22;
    }
    case 'kick': {
      m.sphere(0.05, 'darkMetal', [0, 0.06, 0], [1, 1.3, 1], g, 20);
      m.part(G_HALF(m), 'grilleMetal', [0, 0.1, 0], [0, 0, 0], [0.052, 0.05, 0.052], g);
      return 0.16;
    }
    case 'clip': {
      m.cyl(0.009, 0.045, 'blackMetal', [0, 0.022, 0], [0, 0, 0], 12, g);
      m.cyl(0.011, 0.012, 'grilleMetal', [0, 0.05, 0], [0, 0, 0], 12, g);
      m.box(0.02, 0.05, 0.012, 'plastic', [0, -0.02, 0.012], 0.003, [0, 0, 0], g);
      return 0.06;
    }
    case 'shotgun': {
      m.cyl(0.0095, 0.25, 'darkMetal', [0, 0.125, 0], [0, 0, 0], 14, g);
      if (!m.k.detail)
        for (let i = 0; i < 6; i++) m.cyl(0.0098, 0.004, 'blackMetal', [0, 0.14 + i * 0.016, 0], [0, 0, 0], 14, g);
      return 0.26;
    }
    case 'lav':
    case 'head': {
      m.cyl(0.004, 0.012, 'blackMetal', [0, 0.006, 0], [0, 0, 0], 8, g);
      return 0.02;
    }
    case 'boundary':
    case 'goose':
      return 0.02;
  }
}

const capsuleGeo = () => sharedGeo('ldcap', () => new THREE.SphereGeometry(1, 24, 16));
const G_HALF = (m: M) =>
  sharedGeo(
    `kickhalf|${m.k.detail}`,
    () => new THREE.SphereGeometry(1, m.k.detail ? 10 : 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  );

const UP = new THREE.Vector3(0, 1, 0);
/** gruppo orientato con +y lungo `dir` */
export function aimed(m: M, at: V3, dir: V3, parent?: THREE.Object3D): THREE.Group {
  const g = m.group(at, [0, 0, 0], parent);
  g.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize());
  return g;
}

/** cavo XLR che scende dal microfono lungo l'asta (geometria propria, solo in dettaglio pieno) */
export function xlrDrop(m: M, from: V3, foot: V3) {
  if (m.k.detail) return;
  const mid = new THREE.Vector3(
    (from[0] + foot[0]) / 2 + 0.02,
    (from[1] + foot[1]) / 2,
    (from[2] + foot[2]) / 2 + 0.03,
  );
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...from),
    mid,
    new THREE.Vector3(foot[0], 0.05, foot[2]),
    new THREE.Vector3(foot[0] + 0.12, 0.006, foot[2] + 0.2),
  ]);
  m.part(new THREE.TubeGeometry(curve, 24, 0.0032, 5), 'cable');
}

export const micModel: ModelFn = (m, x) => {
  const kind = micKindOf(x);
  const h = x.h;
  if (x.id === 'ambient-pair' || x.glyph === 'micPair') {
    // coppia ORTF/AB su barra stereo in cima a un'asta alta
    const s = micStand(m, h, {});
    m.box(0.3, 0.012, 0.02, 'blackMetal', [0, s.tip[1], 0], 0.003);
    for (const sx of [-1, 1]) {
      const g = aimed(m, [sx * 0.13, s.tip[1] + 0.01, 0], [sx * 0.6, -0.3, 1]);
      micHead(m, 'pencil', g);
    }
    return;
  }
  if (kind === 'boundary') {
    m.box(0.12, 0.012, 0.16, 'darkMetal', [0, 0.006, 0], 0.004);
    m.box(0.1, 0.004, 0.08, 'grilleMetal', [0, 0.014, 0.02], 0.001);
    m.cyl(0.006, 0.03, 'rubber', [0, 0.008, -0.09], [Math.PI / 2, 0, 0], 8);
    return;
  }
  if (kind === 'goose') {
    // leggio da conferenza o base da tavolo con collo d'oca
    const top = Math.max(0.3, h);
    const isLectern = x.id === 'vox-speech';
    if (isLectern) micStand(m, top - 0.35, { round: true });
    else m.box(0.12, 0.03, 0.16, 'darkMetal', [0, top - 0.37, 0], 0.006);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, top - 0.35, 0),
      new THREE.Vector3(0, top - 0.1, -0.02),
      new THREE.Vector3(0, top, -0.12),
    ]);
    if (!m.k.detail) m.part(new THREE.TubeGeometry(curve, 16, 0.005, 6), 'blackMetal');
    else m.rod([0, top - 0.35, 0], [0, top, -0.12], 0.005, 'blackMetal');
    const g = aimed(m, [0, top, -0.12], [0, -0.3, -1]);
    micHead(m, 'pencil', g);
    return;
  }
  if (kind === 'lav' || kind === 'head') {
    // trasmettitore da cintura appoggiato, con cuffietta/lavalier arrotolati
    bodypack(m, Math.min(h, 1.05));
    return;
  }
  if (kind === 'wl' && x.glyph === 'micWl' && x.id !== 'vox-lead-wl') {
    // palmare radio su asta dritta (portamicrofono a pinza)
    const s = micStand(m, Math.min(h, 1.45), { round: true });
    micClip(m, s.tip);
    const g = aimed(m, [0, s.tip[1] + 0.01, -0.01], [0, 0.25, -1]);
    micHead(m, 'wl', g);
    return;
  }
  const straight = x.glyph === 'micstand' || x.glyph === 'micstandRound' || x.id === 'vox-lead-wl';
  if (straight) {
    const s = micStand(m, h, { round: x.glyph === 'micstandRound' || /lead|talkback/.test(x.id) });
    micClip(m, [0, s.tip[1], -0.01]);
    const g = aimed(m, [0, s.tip[1], -0.02], [0, 0.3, -1]);
    const L = micHead(m, kind === 'wl' || x.id === 'vox-lead-wl' ? 'wl' : kind === 'inst' ? 'inst' : 'vocal', g);
    void L;
    xlrDrop(m, [0, s.tip[1] - 0.02, 0.01], [0, 0, 0.02]);
    return;
  }
  // asta a giraffa: microfoni da strumento e cori
  const tipH = kind === 'kick' ? Math.min(h, 0.32) : kind === 'clip' ? Math.min(h, 0.75) : h;
  const boom = kind === 'kick' ? 0.35 : tipH < 0.9 ? 0.45 : 0.75;
  const s = micStand(m, tipH, { boom, angle: kind === 'kick' ? 0.05 : 0.38 });
  micClip(m, s.tip);
  const aim: V3 = kind === 'kick' ? [0, 0, -1] : [0, -0.45, -1];
  const g = aimed(m, [s.tip[0], s.tip[1], s.tip[2] - 0.01], aim);
  micHead(m, kind, g);
  xlrDrop(m, s.tip, [0, 0, 0]);
};

/** solo asta (categoria "Aste") */
export const standModel: ModelFn = (m, x) => {
  switch (x.glyph) {
    case 'stereoBar':
      m.box(Math.max(0.2, x.w * 2), 0.012, 0.02, 'blackMetal', [0, Math.max(0.02, x.h), 0], 0.003);
      m.cyl(0.008, 0.03, 'chrome', [0, Math.max(0.02, x.h) - 0.02, 0], [0, 0, 0], 8);
      return;
    case 'boom':
      micStand(m, x.h, { boom: x.h < 1 ? 0.45 : 0.8 });
      return;
    case 'micstandRound':
      micStand(m, x.h, { round: true });
      return;
    default:
      if (x.id === 'stand-speaker-pole') {
        // asta distanziatrice tra sub e satellite
        m.cyl(0.018, x.h, 'blackMetal', [0, x.h / 2, 0], [0, 0, 0], 16);
        m.cyl(0.024, 0.12, 'blackMetal', [0, 0.06, 0], [0, 0, 0], 16);
        return;
      }
      micStand(m, x.h, {});
  }
};

/** trasmettitore da cintura (radiomicrofoni, in-ear, intercom) all'altezza della cintura */
export function bodypack(m: M, beltH = 1, iem = false) {
  const y = Math.max(0.06, beltH);
  m.box(0.064, 0.09, 0.022, 'darkMetal', [0, y, 0], 0.006);
  m.box(0.05, 0.022, 0.004, 'screen', [0, y + 0.02, 0.012], 0.001);
  m.cyl(0.0032, iem ? 0.05 : 0.07, 'rubber', [0.022, y + 0.07, 0], [0, 0, 0], 6); // antenna
  m.box(0.05, 0.05, 0.004, 'blackMetal', [0, y + 0.005, -0.013], 0.001); // clip da cintura
  if (!m.k.detail) {
    // cavetto e auricolari / capsula
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, y + 0.045, 0),
      new THREE.Vector3(-0.07, y + 0.2, 0.04),
      new THREE.Vector3(-0.02, y + 0.36, 0.02),
      new THREE.Vector3(0.04, y + 0.32, -0.02),
    ]);
    m.part(new THREE.TubeGeometry(curve, 20, 0.0022, 5), 'cable');
    m.sphere(0.009, iem ? 'plasticGloss' : 'blackMetal', [0.04, y + 0.32, -0.02], [1, 1, 1], undefined, 10);
    if (iem) m.sphere(0.009, 'plasticGloss', [-0.02, y + 0.36, 0.02], [1, 1, 1], undefined, 10);
  }
}

/** asta per antenne remote / supporto alto (treppiede alto) */
export function tallStand(m: M, h: number) {
  tripodBase(m, 0.42, 0.45, 0.011);
  const split = h * 0.55;
  m.cyl(0.017, split, 'blackMetal', [0, split / 2, 0], [0, 0, 0], 12);
  m.cyl(0.024, 0.06, 'blackMetal', [0, split, 0], [0, 0, 0], 12);
  m.cyl(0.012, h - split, 'blackMetal', [0, (h + split) / 2, 0], [0, 0, 0], 12);
}
