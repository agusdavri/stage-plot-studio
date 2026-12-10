/**
 * Mattoncini per i modelli procedurali: geometrie condivise in cache (primitive
 * unitarie scalate, così i pezzi uguali si possono istanziare) e un piccolo
 * costruttore che aggiunge pezzi a un gruppo con posizione, rotazione e scala.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { material, type MatCtx, type MatName } from './materials';

/** livello di dettaglio: 0 = completo, 1 = semplificato (bozza, oggetti piccoli) */
export type Detail = 0 | 1;

export interface Kit extends MatCtx {
  detail: Detail;
}

const geoCache = new Map<string, THREE.BufferGeometry>();

/** geometria condivisa: creata una volta, mai liberata con la scena */
export function sharedGeo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    g.userData.shared = true;
    g.name = key;
    geoCache.set(key, g);
  }
  return g;
}

export function disposeGeometries() {
  for (const g of geoCache.values()) g.dispose();
  geoCache.clear();
}

const q = (n: number) => Math.round(n * 1000);

const seg = (k: Kit, full: number) => (k.detail ? Math.max(6, Math.round(full / 2.5)) : full);

export const G = {
  box: () => sharedGeo('box', () => new THREE.BoxGeometry(1, 1, 1)),
  rbox(w: number, h: number, d: number, r: number, k: Kit) {
    const rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    if (rr <= 0.0015 || k.detail) return null;
    return sharedGeo(`rbox|${q(w)}|${q(h)}|${q(d)}|${q(rr)}`, () => new RoundedBoxGeometry(w, h, d, 2, rr));
  },
  cyl: (k: Kit, s = 24, open = false) =>
    sharedGeo(`cyl|${seg(k, s)}|${open}`, () => new THREE.CylinderGeometry(1, 1, 1, seg(k, s), 1, open)),
  cone: (k: Kit, ratio: number, s = 24, open = false) =>
    sharedGeo(
      `cone|${Math.round(ratio * 100)}|${seg(k, s)}|${open}`,
      () => new THREE.CylinderGeometry(ratio, 1, 1, seg(k, s), 1, open),
    ),
  sphere: (k: Kit, s = 20) =>
    sharedGeo(`sph|${seg(k, s)}`, () => new THREE.SphereGeometry(1, seg(k, s), Math.max(4, seg(k, s) * 0.6) | 0)),
  hemi: (k: Kit, s = 20) =>
    sharedGeo(
      `hemi|${seg(k, s)}`,
      () => new THREE.SphereGeometry(1, seg(k, s), Math.max(3, seg(k, s) * 0.3) | 0, 0, Math.PI * 2, 0, Math.PI / 2),
    ),
  torus: (k: Kit, tube: number, s = 28) =>
    sharedGeo(`torus|${Math.round(tube * 1000)}|${seg(k, s)}`, () => new THREE.TorusGeometry(1, tube, 6, seg(k, s))),
  capsule: (k: Kit, lenRatio: number) =>
    sharedGeo(
      `caps|${Math.round(lenRatio * 100)}|${k.detail}`,
      () => new THREE.CapsuleGeometry(1, lenRatio, k.detail ? 3 : 6, k.detail ? 8 : 16),
    ),
  disc: (k: Kit, s = 24) => sharedGeo(`disc|${seg(k, s)}`, () => new THREE.CircleGeometry(1, seg(k, s))),
  plane: () => sharedGeo('plane', () => new THREE.PlaneGeometry(1, 1)),
};

type V3 = [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);

/** costruttore di un modello: tutti i metodi aggiungono un pezzo e lo restituiscono */
export class M {
  readonly g = new THREE.Group();
  constructor(readonly k: Kit) {}

  m(name: MatName, tint?: string): THREE.Material {
    return material(name, this.k, tint);
  }

  /** aggiunge una mesh; `mat` può essere un nome di materiale */
  part(
    geo: THREE.BufferGeometry,
    mat: THREE.Material | MatName,
    pos: V3 = [0, 0, 0],
    rot: V3 = [0, 0, 0],
    scale: V3 = [1, 1, 1],
    parent: THREE.Object3D = this.g,
  ): THREE.Mesh {
    const me = new THREE.Mesh(geo, typeof mat === 'string' ? this.m(mat) : mat);
    me.position.set(...pos);
    me.rotation.set(...rot);
    me.scale.set(...scale);
    parent.add(me);
    return me;
  }

  /** parallelepipedo con spigoli smussati, centrato in `pos` */
  box(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material | MatName,
    pos: V3,
    bevel = -1,
    rot: V3 = [0, 0, 0],
    parent?: THREE.Object3D,
  ) {
    const r = bevel < 0 ? Math.min(0.012, Math.min(w, h, d) * 0.12) : bevel;
    const rg = G.rbox(w, h, d, r, this.k);
    if (rg) return this.part(rg, mat, pos, rot, [1, 1, 1], parent);
    return this.part(G.box(), mat, pos, rot, [Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3)], parent);
  }

  /** cilindro verticale di raggio r e altezza h, centrato in `pos` */
  cyl(
    r: number,
    h: number,
    mat: THREE.Material | MatName,
    pos: V3,
    rot: V3 = [0, 0, 0],
    s = 24,
    parent?: THREE.Object3D,
  ) {
    return this.part(G.cyl(this.k, s), mat, pos, rot, [r, Math.max(h, 1e-3), r], parent);
  }

  /** tronco di cono (rTop/rBot), centrato in `pos` */
  cone(
    rTop: number,
    rBot: number,
    h: number,
    mat: THREE.Material | MatName,
    pos: V3,
    rot: V3 = [0, 0, 0],
    s = 24,
    open = false,
    parent?: THREE.Object3D,
  ) {
    return this.part(G.cone(this.k, rTop / rBot, s, open), mat, pos, rot, [rBot, h, rBot], parent);
  }

  sphere(r: number, mat: THREE.Material | MatName, pos: V3, scale: V3 = [1, 1, 1], parent?: THREE.Object3D, s = 20) {
    return this.part(G.sphere(this.k, s), mat, pos, [0, 0, 0], [r * scale[0], r * scale[1], r * scale[2]], parent);
  }

  /** anello: raggio R, spessore relativo `tube` (rispetto a R), sul piano XZ salvo rotazione */
  ring(
    R: number,
    tube: number,
    mat: THREE.Material | MatName,
    pos: V3,
    rot: V3 = [Math.PI / 2, 0, 0],
    parent?: THREE.Object3D,
  ) {
    return this.part(G.torus(this.k, tube / R), mat, pos, rot, [R, R, R], parent);
  }

  /** asta cilindrica tra due punti */
  rod(a: V3, b: V3, r: number, mat: THREE.Material | MatName, parent?: THREE.Object3D, s = 10) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length() || 1e-3;
    const me = this.part(G.cyl(this.k, s), mat, [0, 0, 0], [0, 0, 0], [r, len, r], parent);
    me.position.copy(va.add(vb).multiplyScalar(0.5));
    me.quaternion.setFromUnitVectors(UP, dir.normalize());
    return me;
  }

  /** solido di rotazione da un profilo (x = raggio, y = altezza), in cache per chiave */
  lathe(
    key: string,
    pts: [number, number][],
    mat: THREE.Material | MatName,
    pos: V3,
    rot: V3 = [0, 0, 0],
    scale: V3 = [1, 1, 1],
    s = 32,
    parent?: THREE.Object3D,
  ) {
    const n = this.k.detail ? Math.max(8, s / 3) | 0 : s;
    const geo = sharedGeo(
      `lathe|${key}|${n}`,
      () =>
        new THREE.LatheGeometry(
          pts.map(([x, y]) => new THREE.Vector2(x, y)),
          n,
        ),
    );
    return this.part(geo, mat, pos, rot, scale, parent);
  }

  /** estrusione di un profilo 2D (in cache per chiave), profondità lungo z */
  extrude(
    key: string,
    shape: () => THREE.Shape,
    depth: number,
    mat: THREE.Material | MatName,
    pos: V3,
    rot: V3 = [0, 0, 0],
    bevel = 0.004,
    parent?: THREE.Object3D,
  ) {
    const geo = sharedGeo(`ext|${key}|${q(depth)}|${q(bevel)}|${this.k.detail}`, () => {
      const g = new THREE.ExtrudeGeometry(shape(), {
        depth,
        bevelEnabled: bevel > 0 && !this.k.detail,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: this.k.detail ? 6 : 16,
      });
      g.translate(0, 0, -depth / 2);
      return g;
    });
    return this.part(geo, mat, pos, rot, [1, 1, 1], parent);
  }

  /** sottogruppo posizionato (per articolazioni e pezzi ripetuti) */
  group(pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], parent: THREE.Object3D = this.g): THREE.Group {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.set(...rot);
    parent.add(g);
    return g;
  }
}

/** rettangolo arrotondato come THREE.Shape (centrato) */
export function roundRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
