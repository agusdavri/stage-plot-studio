/** Render 3D fuori schermo (PNG per PDF/ZIP) ed export glTF binario. */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Lang } from '../library';
import type { Project, Scene } from '../model/schema';
import { buildThreeScene, presetCamera, DEFAULT_BUILD } from './build';
import { declutter } from './show';
import { configureRenderer, disposeEnvironment, dressScene, Pipeline } from './render';

export async function renderSceneShots(
  project: Project,
  scene: Scene,
  presets: string[],
  w: number,
  h: number,
  lang: Lang,
): Promise<string[]> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  try {
    configureRenderer(renderer);
    renderer.setSize(w, h, false);
    const three = new THREE.Scene();
    // immagini per il PDF: tema chiaro, modelli completi, ombre fini e occlusione ambientale
    const built = buildThreeScene(project, scene, {
      ...DEFAULT_BUILD,
      theme: 'light',
      lang,
      beams: false,
      labels: true,
      quality: 'presentation',
    });
    three.add(built.root);
    dressScene(three, renderer, 'light', false, true);
    const cam = new THREE.PerspectiveCamera(45, w / h, 0.05, 500);
    const pipe = new Pipeline(renderer, three);
    pipe.setSize(w, h);
    pipe.setAO(true, cam);
    const out: string[] = [];
    for (const p of presets) {
      const c = presetCamera(scene, built, p);
      cam.fov = c.fov ?? 45;
      cam.position.copy(c.pos);
      cam.lookAt(c.target);
      cam.updateProjectionMatrix();
      declutter(built.labels, cam, w / h);
      pipe.render(cam);
      out.push(canvas.toDataURL('image/png'));
    }
    pipe.dispose();
    disposeTree(built.root);
    return out;
  } finally {
    disposeEnvironment(renderer);
    renderer.dispose();
    renderer.forceContextLoss?.();
  }
}

export async function exportSceneGlb(
  project: Project,
  scene: Scene,
  o: { musicians?: boolean } = {},
): Promise<Uint8Array> {
  const built = buildThreeScene(project, scene, {
    ...DEFAULT_BUILD,
    musicians: o.musicians ?? true,
    theme: 'light',
    shadows: false,
    beams: false,
    labels: false,
    quality: 'presentation',
    // pezzi separati e nominati per oggetto: niente InstancedMesh nel GLB
    instancing: false,
    // il modello GLB resta opaco: la gerarchia è solo una scelta di visualizzazione
    hierarchy: false,
  });
  // rimuove elementi non esportabili (luci, griglia, sprite)
  const drop: THREE.Object3D[] = [];
  built.root.traverse((o) => {
    if (o instanceof THREE.Light || o instanceof THREE.GridHelper || o instanceof THREE.Sprite || o.name === 'floor')
      drop.push(o);
  });
  drop.forEach((o) => o.parent?.remove(o));
  const exporter = new GLTFExporter();
  const res = await exporter.parseAsync(built.root, { binary: true, onlyVisible: true });
  disposeTree(built.root);
  return new Uint8Array(res as ArrayBuffer);
}

/** libera geometrie e materiali propri della scena; quelli condivisi in cache restano */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats) {
      if (mat.userData.shared) continue;
      // le texture con nome sono condivise in cache (kit/textures): restano
      const map = (mat as THREE.SpriteMaterial).map;
      if (map && !map.name) map.dispose();
      mat.dispose();
    }
  });
}
