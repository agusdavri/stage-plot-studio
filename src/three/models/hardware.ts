/**
 * Hardware condiviso: basi a treppiede, aste dritte e a giraffa, morsetti.
 * Convenzione: l'oggetto guarda verso +z (pubblico); chi lo usa sta a -z.
 */
import type * as THREE from 'three';
import type { M } from '../kit/model';

type V3 = [number, number, number];

/** base a treppiede pieghevole: tre gambe dal collare al pavimento con piedini in gomma */
export function tripodBase(
  m: M,
  spread = 0.3,
  hub = 0.26,
  r = 0.0075,
  parent?: THREE.Object3D,
  mat = 'blackMetal' as const,
) {
  m.cyl(0.018, 0.06, mat, [0, hub, 0], [0, 0, 0], 16, parent);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const foot: V3 = [Math.cos(a) * spread, 0.012, Math.sin(a) * spread];
    m.rod([Math.cos(a) * 0.016, hub, Math.sin(a) * 0.016], foot, r, mat, parent);
    // controventi dal tubo al centro della gamba
    if (!m.k.detail)
      m.rod(
        [0, hub * 0.55, 0],
        [Math.cos(a) * spread * 0.5, hub * 0.5, Math.sin(a) * spread * 0.5],
        r * 0.6,
        mat,
        parent,
      );
    m.sphere(r * 1.9, 'rubber', foot, [1, 0.7, 1], parent, 10);
  }
}

/** base tonda in ghisa (aste dritte da voce) */
export function roundBase(m: M, r = 0.15, parent?: THREE.Object3D) {
  m.lathe(
    'roundbase',
    [
      [0, 0],
      [0.95, 0],
      [1, 0.04],
      [0.85, 0.09],
      [0.2, 0.14],
      [0.1, 0.2],
      [0, 0.2],
    ],
    'blackMetal',
    [0, 0.002, 0],
    [0, 0, 0],
    [r, r * 0.6, r],
    40,
    parent,
  );
}

export interface StandOut {
  /** punto finale (dove va il microfono) */
  tip: V3;
  /** direzione del braccio, normalizzata */
  dir: V3;
}

/**
 * Asta microfonica. `boom` = lunghezza del braccio a giraffa (0 = asta dritta);
 * il braccio punta verso -z e sale di `angle` radianti.
 */
export function micStand(
  m: M,
  h: number,
  o: { boom?: number; angle?: number; round?: boolean; parent?: THREE.Object3D; mat?: 'blackMetal' | 'chrome' } = {},
): StandOut {
  const p = o.parent;
  const mat = o.mat ?? 'blackMetal';
  const boom = o.boom ?? 0;
  const ang = o.angle ?? 0.35;
  // con il braccio la verticale è più bassa: la punta arriva all'altezza h
  const vertical = boom ? Math.max(0.3, h - Math.sin(ang) * boom * 0.75) : h - 0.02;
  if (o.round) roundBase(m, 0.15, p);
  else
    tripodBase(
      m,
      vertical < 0.5 ? 0.2 : 0.3,
      Math.min(0.26, vertical * 0.4),
      0.0075,
      p,
      mat === 'chrome' ? 'blackMetal' : mat,
    );
  const split = vertical * 0.56;
  m.cyl(0.0105, split, mat, [0, split / 2, 0], [0, 0, 0], 12, p);
  m.cyl(0.016, 0.045, mat, [0, split, 0], [0, 0, 0], 12, p); // frizione
  m.cyl(
    0.0075,
    vertical - split,
    mat === 'blackMetal' ? 'chrome' : mat,
    [0, (vertical + split) / 2, 0],
    [0, 0, 0],
    12,
    p,
  );
  if (!boom) return { tip: [0, vertical + 0.02, 0], dir: [0, 1, 0] };
  // snodo e braccio con contrappeso
  m.cyl(0.02, 0.03, mat, [0, vertical, 0], [Math.PI / 2, 0, 0], 14, p);
  m.cyl(0.006, 0.05, 'chrome', [0.03, vertical, 0], [0, 0, Math.PI / 2], 8, p); // pomello
  const dir: V3 = [0, Math.sin(ang), -Math.cos(ang)];
  const back = boom * 0.32;
  const tail: V3 = [0, vertical - dir[1] * back, -dir[2] * back];
  const tip: V3 = [0, vertical + dir[1] * boom, dir[2] * boom];
  m.rod(tail, tip, 0.0068, mat, p);
  m.sphere(0.028, 'blackMetal', tail, [1, 1.25, 1], p, 12);
  return { tip, dir };
}

/** morsetto a pinza per microfono (filettatura 5/8) */
export function micClip(m: M, at: V3, parent?: THREE.Object3D) {
  m.cyl(0.009, 0.03, 'plastic', at, [0, 0, 0], 10, parent);
}

/** supporto a X per tastiere: due telai incernierati */
export function xStand(m: M, w: number, h: number, depth = 0.45, parent?: THREE.Object3D) {
  for (const side of [-1, 1]) {
    const x = (side * w) / 3;
    const legs = Math.max(0.3, h - 0.02);
    const a: V3 = [x, 0.02, -depth / 2];
    const b: V3 = [x, legs, depth / 2];
    const c: V3 = [x, 0.02, depth / 2];
    const d: V3 = [x, legs, -depth / 2];
    m.rod(a, b, 0.016, 'blackMetal', parent);
    m.rod(c, d, 0.016, 'blackMetal', parent);
    for (const z of [-depth / 2, depth / 2]) m.cyl(0.02, 0.06, 'rubber', [x, 0.02, z], [0, 0, Math.PI / 2], 10, parent);
    // braccetti di appoggio con imbottitura
    for (const z of [-depth / 2, depth / 2])
      m.box(0.05, 0.03, 0.12, 'rubber', [x, legs + 0.015, z * 0.85], 0.006, [0, 0, 0], parent);
    m.cyl(0.03, 0.03, 'chrome', [x, legs / 2, 0], [0, 0, Math.PI / 2], 14, parent); // perno
  }
}
