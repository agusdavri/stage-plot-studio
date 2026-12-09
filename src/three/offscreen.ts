/** Render 3D fuori schermo (PNG per PDF/ZIP) ed export glTF binario. */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Lang } from '../library';
import type { Project, Scene } from '../model/schema';
import { buildThreeScene, presetCamera, DEFAULT_BUILD } from './build';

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
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const three = new THREE.Scene();
    three.background = new THREE.Color('#f4f5f7');
    const built = buildThreeScene(project, scene, {
      ...DEFAULT_BUILD,
      theme: 'light',
      lang,
      beams: false,
      labels: true,
    });
    three.add(built.root);
    const cam = new THREE.PerspectiveCamera(45, w / h, 0.05, 500);
    const out: string[] = [];
    for (const p of presets) {
      const c = presetCamera(scene, built, p);
      cam.fov = c.fov ?? 45;
      cam.position.copy(c.pos);
      cam.lookAt(c.target);
      cam.updateProjectionMatrix();
      renderer.render(three, cam);
      out.push(canvas.toDataURL('image/png'));
    }
    disposeTree(built.root);
    return out;
  } finally {
    renderer.dispose();
    renderer.forceContextLoss?.();
  }
}

export async function exportSceneGlb(project: Project, scene: Scene): Promise<Uint8Array> {
  const built = buildThreeScene(project, scene, {
    ...DEFAULT_BUILD,
    theme: 'light',
    shadows: false,
    beams: false,
    labels: false,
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

export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose?.();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    // i materiali in cache sono condivisi: si liberano solo le texture degli sprite
    if (o instanceof THREE.Sprite) {
      (o.material as THREE.SpriteMaterial).map?.dispose();
      (o.material as THREE.Material).dispose();
    } else if (mat && !Array.isArray(mat) && (mat as THREE.MeshBasicMaterial).transparent && o.type === 'Mesh') {
      // materiali creati ad hoc (zone, coni) non in cache
    }
  });
}
