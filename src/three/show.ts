/**
 * Atmosfera da concerto della vista 3D (interruttore «Luci di scena»): macchie di luce sul
 * palco, pubblico in sagoma, cielo sfumato. Solo a schermo e nel PNG della vista: il PDF e
 * il GLB restano puliti. Tutto istanziato o additivo, senza luci vere in più.
 */
import * as THREE from 'three';
import type { Scene } from '../model/schema';
import type { Quality } from './build';
import { poolTex, skyTex } from './kit/textures';

const UP = new THREE.Vector3(0, 1, 0);

/** macchia colorata dove ogni fascio incontra il palco (o il pavimento) */
export function lightPools(root: THREE.Group, stageTop: number, onStage: (x: number, z: number) => boolean) {
  root.updateMatrixWorld(true);
  const beams: THREE.Mesh[] = [];
  root.traverse((c) => c.userData.beam && beams.push(c as THREE.Mesh));
  const o = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const geo = new THREE.PlaneGeometry(1, 1);
  for (const b of beams) {
    b.matrixWorld.decompose(o, q, s);
    dir.set(0, -1, 0).applyQuaternion(q);
    if (dir.y > -0.2) continue;
    let y = stageTop;
    let t = (y - o.y) / dir.y;
    if (t <= 0) continue;
    if (!onStage(o.x + dir.x * t, o.z + dir.z * t)) {
      y = 0;
      t = -o.y / dir.y;
    }
    const spread = (b.userData.spread as number) ?? 0.15;
    const r = Math.max(0.35, t * spread * 1.35);
    const color = (b.material as THREE.MeshBasicMaterial).color;
    const me = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color,
        map: poolTex(),
        transparent: true,
        opacity: Math.min(0.75, 0.42 / Math.sqrt(r)),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    // la mappa è condivisa in cache: segnala che non va liberata con la scena
    me.userData.beam = true;
    me.userData.noShadow = true;
    me.position.set(o.x + dir.x * t, y + 0.012, o.z + dir.z * t);
    me.rotation.set(-Math.PI / 2, 0, Math.atan2(dir.x, dir.z));
    me.scale.set(2 * r, (2 * r) / Math.max(0.4, -dir.y), 1);
    me.renderOrder = 3;
    root.add(me);
  }
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
}

/** pubblico in sagoma davanti al palco: tre pezzi istanziati, nessuna ombra */
export function crowd(scene: Scene, quality: Quality): THREE.Group {
  const g = new THREE.Group();
  g.name = 'crowd';
  g.userData.noShadow = true;
  const s = scene.stage;
  const z0 = s.depth + 3.2;
  const rows = quality === 'draft' ? 6 : 9;
  const half = s.width / 2 + 2.5;
  const step = quality === 'draft' ? 0.95 : 0.68;
  const busy = scene.objects.filter((o) => o.kind === 'item' && !o.hidden && o.y > s.depth + 1);
  const r = rng(20261227);
  const spots: { x: number; z: number; h: number; a: number; up: boolean }[] = [];
  for (let j = 0; j < rows; j++)
    for (let x = -half; x <= half; x += step) {
      const px = x + (r() - 0.5) * 0.38 + (j % 2 ? step / 2 : 0);
      const pz = z0 + j * 0.78 + (r() - 0.5) * 0.3;
      const h = 1.55 + r() * 0.3;
      const up = r() > 0.86;
      const a = (r() - 0.5) * 0.6;
      // corridoio centrale libero: dal pubblico e dalla regia il palco resta in vista
      if (Math.abs(px) < 0.75 || r() < 0.12) continue;
      if (busy.some((o) => Math.hypot(o.x - px, o.y - pz) < Math.max(o.w, o.d) / 2 + 0.5)) continue;
      spots.push({ x: px, z: pz, h, a, up });
    }
  const mat = new THREE.MeshStandardMaterial({ color: '#2a2b37', roughness: 0.9 });
  // sagoma tornita: piedi, gambe, fianchi, spalle, collo (altezza 1, larghezza in metri)
  const body = new THREE.LatheGeometry(
    [
      [0.1, 0],
      [0.13, 0.03],
      [0.14, 0.3],
      [0.17, 0.52],
      [0.155, 0.68],
      [0.21, 0.9],
      [0.17, 0.97],
      [0.05, 1.02],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    9,
  );
  const head = new THREE.SphereGeometry(0.115, 10, 8);
  const arm = new THREE.CapsuleGeometry(0.04, 0.5, 2, 6);
  const arms = spots.filter((p) => p.up);
  const bodies = new THREE.InstancedMesh(body, mat, spots.length);
  const heads = new THREE.InstancedMesh(head, mat, spots.length);
  const hands = new THREE.InstancedMesh(arm, mat, arms.length * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  spots.forEach((c, i) => {
    q.setFromAxisAngle(UP, c.a);
    const bh = c.h - 0.24;
    m.compose(p.set(c.x, 0, c.z), q, sc.set(1.1, bh, 0.66));
    bodies.setMatrixAt(i, m);
    m.compose(p.set(c.x, c.h - 0.12, c.z), q, one);
    heads.setMatrixAt(i, m);
  });
  arms.forEach((c, i) => {
    for (const k of [0, 1]) {
      tilt.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (k ? -1 : 1) * -0.22);
      m.compose(p.set(c.x + (k ? 0.27 : -0.27), c.h + 0.02, c.z - 0.05), tilt, one);
      hands.setMatrixAt(i * 2 + k, m);
    }
  });
  g.add(bodies, heads, hands);
  return g;
}

/** sfondo sfumato: notte blu-viola in scena, studio neutro altrimenti */
export const sky = (kind: 'show' | 'dark' | 'light') => skyTex(kind);

const v = new THREE.Vector3();

/**
 * Nomi leggibili: quando due etichette si coprono sullo schermo resta la più vicina.
 * Chiamata a ogni fotogramma disegnato: una ventina di proiezioni, costo trascurabile.
 */
export function declutter(labels: THREE.Sprite[], camera: THREE.Camera, aspect: number) {
  if (!labels.length) return;
  camera.updateMatrixWorld();
  const persp = (camera as THREE.PerspectiveCamera).isPerspectiveCamera;
  const boxes: { l: number; r: number; t: number; b: number }[] = [];
  const near = labels
    .map((sp) => ({ sp, d: v.setFromMatrixPosition(sp.matrixWorld).distanceTo(camera.position) }))
    .sort((a, b) => a.d - b.d);
  const fy = camera.projectionMatrix.elements[5];
  for (const { sp, d } of near) {
    v.setFromMatrixPosition(sp.matrixWorld).project(camera);
    const hh = persp ? (Math.min(0.36, Math.max(0.05, d * 0.017)) * fy) / Math.max(0.1, d) : 0.2 * fy;
    const hw = (hh * ((sp.userData.aspect as number) ?? 3)) / aspect;
    const b = { l: v.x - hw / 2, r: v.x + hw / 2, t: v.y + hh / 2, b: v.y - hh / 2 };
    const hit = boxes.some((o) => b.l < o.r && b.r > o.l && b.b < o.t && b.t > o.b);
    sp.visible = !hit && v.z < 1;
    if (sp.visible) boxes.push(b);
  }
}
