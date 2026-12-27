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
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Quality } from './build';
import { sky } from './show';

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

/** sfondo, nebbia e intensità dell'environment in base a tema e luci di scena (`plain`: tinta unita per il PDF) */
export function dressScene(
  sc: THREE.Scene,
  r: THREE.WebGLRenderer,
  theme: 'light' | 'dark',
  mood: boolean,
  plain = false,
) {
  const bg = mood ? '#14121f' : theme === 'dark' ? '#101114' : '#e9ebef';
  sc.background = (plain ? null : sky(mood ? 'show' : theme)) ?? new THREE.Color(bg);
  sc.fog = mood ? new THREE.Fog(bg, 24, 80) : new THREE.Fog(bg, 45, 150);
  sc.environment = environmentFor(r);
  sc.environmentIntensity = mood ? 0.22 : theme === 'dark' ? 0.55 : 0.85;
}

/** catena di resa: diretta, oppure con GTAO e/o bagliore delle luci e uscita tone-mapped */
export class Pipeline {
  private composer: EffectComposer | null = null;
  private ao: GTAOPass | null = null;
  private want = { ao: false, bloom: false };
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

  setAO(on: boolean, camera: THREE.Camera, bloom = false) {
    const changed = this.want.ao !== on || this.want.bloom !== bloom;
    this.want = { ao: on, bloom };
    if (!on && !bloom) {
      this.disposeComposer();
      return;
    }
    if (this.composer && (changed || this.cam !== camera)) this.disposeComposer();
    if (!this.composer) {
      this.cam = camera;
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      const c = new EffectComposer(this.renderer, rt);
      c.addPass(new RenderPass(this.scene, camera));
      if (on) c.addPass(this.makeAO(camera));
      // bagliore a mezza risoluzione: solo ciò che emette luce supera la soglia
      if (bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(this.w / 2, this.h / 2), 0.22, 0.5, 1.05));
      c.addPass(new OutputPass());
      c.setPixelRatio(this.renderer.getPixelRatio());
      c.setSize(this.w, this.h);
      this.composer = c;
    }
  }

  private makeAO(camera: THREE.Camera): GTAOPass {
    const ao = new GTAOPass(this.scene, camera, this.w, this.h);
    ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.5, scale: 1, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    ao.blendIntensity = 0.75;
    this.ao = ao;
    return ao;
  }

  get aoActive() {
    return !!this.composer;
  }

  render(camera: THREE.Camera) {
    // la catena con AO è legata a una camera: se cambia (prospettica/ortografica) si ricrea
    if (this.composer && this.cam !== camera) this.setAO(this.want.ao, camera, this.want.bloom);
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
