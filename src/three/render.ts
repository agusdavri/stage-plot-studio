/**
 * Resa: tone mapping ACES, uscita sRGB, ombre PCF morbide, environment map PBR
 * (RoomEnvironment filtrata con PMREMGenerator) e occlusione ambientale GTAO
 * facoltativa. Condiviso tra la vista 3D e le immagini del PDF.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import type { Quality } from './build';

export interface QualitySpec {
  /** limite del rapporto pixel */
  pixelRatio: number;
  /** occlusione ambientale di default */
  ao: boolean;
}

export const QUALITY: Record<Quality, QualitySpec> = {
  draft: { pixelRatio: 1, ao: false },
  good: { pixelRatio: 1.5, ao: false },
  presentation: { pixelRatio: 2, ao: true },
};

export function configureRenderer(r: THREE.WebGLRenderer) {
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  // PCF con raggio (shadow.radius): ombre morbide; PCFSoftShadowMap è stato rimosso in three r18x
  r.shadowMap.type = THREE.PCFShadowMap;
}

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

/** riflessi credibili su metalli e vernici: stanza neutra filtrata per PBR */
export function environmentFor(r: THREE.WebGLRenderer): THREE.Texture {
  let t = envCache.get(r);
  if (!t) {
    const pm = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    t = pm.fromScene(room, 0.04).texture;
    room.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    pm.dispose();
    envCache.set(r, t);
  }
  return t;
}

export function disposeEnvironment(r: THREE.WebGLRenderer) {
  envCache.get(r)?.dispose();
  envCache.delete(r);
}

/** sfondo, nebbia e intensità dell'environment in base a tema e luci di scena */
export function dressScene(sc: THREE.Scene, r: THREE.WebGLRenderer, theme: 'light' | 'dark', mood: boolean) {
  const bg = mood ? '#07080a' : theme === 'dark' ? '#101114' : '#e9ebef';
  sc.background = new THREE.Color(bg);
  sc.fog = new THREE.Fog(bg, 45, 150);
  sc.environment = environmentFor(r);
  sc.environmentIntensity = mood ? 0.12 : theme === 'dark' ? 0.55 : 0.85;
}

/** catena di resa: diretta, oppure con GTAO e uscita tone-mapped */
export class Pipeline {
  private composer: EffectComposer | null = null;
  private ao: GTAOPass | null = null;
  private cam: THREE.Camera | null = null;
  private w = 1;
  private h = 1;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
  ) {}

  setSize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.composer?.setSize(w, h);
  }

  setAO(on: boolean, camera: THREE.Camera) {
    if (!on) {
      this.disposeComposer();
      return;
    }
    if (this.composer && this.cam !== camera) this.disposeComposer();
    if (!this.composer) {
      this.cam = camera;
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      const c = new EffectComposer(this.renderer, rt);
      c.addPass(new RenderPass(this.scene, camera));
      const ao = new GTAOPass(this.scene, camera, this.w, this.h);
      ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.5, scale: 1, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      ao.blendIntensity = 0.75;
      c.addPass(ao);
      c.addPass(new OutputPass());
      c.setPixelRatio(this.renderer.getPixelRatio());
      c.setSize(this.w, this.h);
      this.composer = c;
      this.ao = ao;
    }
  }

  get aoActive() {
    return !!this.composer;
  }

  render(camera: THREE.Camera) {
    // la catena con AO è legata a una camera: se cambia (prospettica/ortografica) si ricrea
    if (this.composer && this.cam !== camera) this.setAO(true, camera);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, camera);
  }

  private disposeComposer() {
    if (!this.composer) return;
    this.ao?.dispose();
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
    this.composer.passes.forEach((p) => p.dispose());
    this.composer = null;
    this.ao = null;
  }

  dispose() {
    this.disposeComposer();
  }
}
