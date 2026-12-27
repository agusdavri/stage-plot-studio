/**
 * Costruisce la scena Three.js dalla STESSA scena dati usata dal 2D.
 * Assi: x = x pianta, z = y pianta (verso il pubblico), y = altezza.
 * I modelli sono procedurali (src/three/models/), con materiali PBR e geometrie
 * condivisi; un passaggio finale raggruppa i pezzi uguali in InstancedMesh.
 */
import * as THREE from 'three';
import { itemName, objectName, resolveItem, type Lang } from '../library';
import { performerGroups, type PerformerGroup } from '../library/performers';
import { isObjectVisible, pointInPolygon, stageOutline, supportHeight } from '../model/ops';
import type { Project, Scene, SceneObject } from '../model/schema';
import { itemColor, PALETTES, type Theme } from '../render/svg';
import { TIER_ORDER, TIER_STYLE, visualTier, type VisualTier } from '../render/tier';
import { crowd, lightPools } from './show';
import { countStats, instanceize, type SceneStats } from './instancing';
import { material } from './kit/materials';
import { M, type Detail, type Kit } from './kit/model';
import { pickModel, type ModelIn } from './models';
import { figure, musicianPose, type Hold } from './models/people';
import { stageSet } from './models/stage';

export type { SceneStats } from './instancing';

export type Quality = 'draft' | 'good' | 'presentation';

export interface BuildOptions {
  theme: Theme;
  shadows: boolean;
  wireframe: boolean;
  beams: boolean;
  labels: boolean;
  lang: Lang;
  /** gerarchia visiva: contesto e sfondo semitrasparenti */
  hierarchy?: boolean;
  /** qualità: in bozza i modelli sono semplificati */
  quality?: Quality;
  /** luci di scena: ambiente più buio, proiettori e fasci accesi */
  mood?: boolean;
  /** pubblico in sagoma davanti al palco (solo con le luci di scena) */
  crowd?: boolean;
  /** raggruppa i pezzi uguali in InstancedMesh (spento per l'export GLB) */
  instancing?: boolean;
  /** musicisti generati per gli strumenti suonati (solo 3D) */
  musicians?: boolean;
}

export const DEFAULT_BUILD: BuildOptions = {
  theme: 'dark',
  shadows: true,
  wireframe: false,
  beams: true,
  labels: true,
  lang: 'it',
  hierarchy: true,
  quality: 'good',
  mood: false,
  crowd: false,
  instancing: true,
  musicians: true,
};

const fadeCache = new Map<string, THREE.Material>();

/**
 * Materiale attenuato per il piano visivo. In 3D la trasparenza rende i solidi "fantasmi"
 * e confonde la lettura dei volumi: il contesto resta opaco e sfuma verso il colore dello
 * sfondo (prospettiva aerea), solo lo sfondo diventa anche trasparente e non scrive la profondità.
 */
const FADE_TO = { dark: new THREE.Color('#101114'), light: new THREE.Color('#e9ebef') };
// mescola in spazio lineare: valori piccoli bastano per una sfumatura percepibile
const FADE_MIX: Record<VisualTier, number> = { fg: 0, ctx: 0.14, bg: 0.3 };

function fadedMaterial(m: THREE.Material, tier: VisualTier, theme: 'dark' | 'light'): THREE.Material {
  const key = `${m.uuid}|${tier}|${theme}`;
  let f = fadeCache.get(key);
  if (!f) {
    f = m.clone();
    const k = FADE_MIX[tier];
    const c = (f as THREE.MeshStandardMaterial).color;
    if (c) c.lerp(FADE_TO[theme], k);
    const e = (f as THREE.MeshStandardMaterial).emissive;
    if (e) e.multiplyScalar(1 - k);
    if (tier === 'bg') {
      f.transparent = true;
      f.opacity = m.opacity * TIER_STYLE.bg.opacity * 1.5;
      f.depthWrite = false;
    }
    f.userData.shared = true;
    fadeCache.set(key, f);
  }
  return f;
}

/** applica il piano visivo a un oggetto già costruito */
function applyTier(obj: THREE.Object3D, tier: VisualTier, theme: 'dark' | 'light') {
  if (tier === 'fg') return;
  obj.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.material || c instanceof THREE.Sprite) return;
    if (c.userData.beam) return; // i fasci sono già trasparenti
    m.material = Array.isArray(m.material)
      ? m.material.map((x) => fadedMaterial(x, tier, theme))
      : fadedMaterial(m.material, tier, theme);
    c.renderOrder = TIER_ORDER[tier];
    c.userData.tier = tier;
  });
}

function textSprite(text: string, color: string, bg: string, height = 0.2): THREE.Sprite | null {
  const c = document.createElement('canvas');
  const ctx = c.getContext?.('2d');
  if (!ctx) return null;
  const fs = 48;
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 32;
  c.width = w;
  c.height = fs + 24;
  const ctx2 = c.getContext('2d')!;
  ctx2.fillStyle = bg;
  ctx2.globalAlpha = 0.78;
  ctx2.beginPath();
  if (ctx2.roundRect) ctx2.roundRect(0, 0, c.width, c.height, c.height / 2);
  else ctx2.rect(0, 0, c.width, c.height);
  ctx2.fill();
  ctx2.globalAlpha = 1;
  ctx2.font = `600 ${fs}px system-ui, sans-serif`;
  ctx2.fillStyle = color;
  ctx2.textBaseline = 'middle';
  ctx2.fillText(text, 16, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }),
  );
  const aspect = c.width / c.height;
  sp.scale.set(height * aspect, height, 1);
  sp.renderOrder = 10;
  sp.userData.aspect = aspect;
  // dimensione costante sullo schermo (entro limiti): leggibile da lontano, discreta da vicino
  const tmp = new THREE.Vector3();
  sp.onBeforeRender = (_r, _s, cam) => {
    let hh = height;
    if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const dist = cam.getWorldPosition(tmp).distanceTo(sp.getWorldPosition(new THREE.Vector3()));
      hh = Math.min(0.36, Math.max(0.05, dist * 0.017));
    }
    sp.scale.set(hh * aspect, hh, 1);
    // la matrice del mondo è già calcolata per questo fotogramma: aggiornala subito
    sp.updateMatrix();
    if (sp.parent) sp.matrixWorld.multiplyMatrices(sp.parent.matrixWorld, sp.matrix);
    else sp.matrixWorld.copy(sp.matrix);
  };
  return sp;
}

/** colore di famiglia per i materiali: tinte della palette chiara (più profonde, da vernice reale) */
function familyTint(project: Project, o: SceneObject): string {
  const item = resolveItem(o.type, project);
  if (o.color) return o.color;
  return item ? itemColor(item, PALETTES.light, o.layer) : PALETTES.light.layers[o.layer];
}

function zone(o: SceneObject, color: string): THREE.Object3D {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(o.w, o.d),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(o.w, o.d)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }),
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.007;
  const g = new THREE.Group();
  g.add(m, edge);
  g.userData.noShadow = true;
  return g;
}

/** verso del centro palco lungo la z locale dell'oggetto (dopo la sua rotazione) */
function aimSign(scene: Scene, o: SceneObject): 1 | -1 {
  const dx = -o.x;
  const dz = scene.stage.depth / 2 - o.y;
  const a = (o.rotation * Math.PI) / 180;
  // rotazione del contenitore: y = -rotation → z locale = dx·sin(-a)... proiezione sull'asse z locale
  const lz = -dx * Math.sin(a) + dz * Math.cos(a);
  return lz >= 0 ? 1 : -1;
}

function objectModel(
  project: Project,
  scene: Scene,
  o: SceneObject,
  opts: BuildOptions,
  kit: Kit,
  base: number,
  played = false,
): THREE.Object3D | null {
  const pal = PALETTES[opts.theme === 'dark' ? 'dark' : 'light'];
  const item = resolveItem(o.type, project);
  const shape = item?.shape ?? 'box';
  if (shape === 'zone') return zone(o, o.color ?? (item ? itemColor(item, pal, o.layer) : pal.layers[o.layer]));
  const x: ModelIn = {
    o,
    item,
    id: item?.id ?? o.type,
    glyph: item?.family ?? item?.glyph ?? 'box',
    tint: familyTint(project, o),
    w: Math.max(0.02, o.w),
    d: Math.max(0.02, o.d),
    h: Math.max(0.005, o.h),
    base,
    beams: opts.beams,
    aim: aimSign(scene, o),
    played,
  };
  const m = new M(kit);
  pickModel(x)(m, x);
  return m.g;
}

export interface Built {
  root: THREE.Group;
  /** posizioni testa dei musicisti per i preset camera */
  performers: { id: string; name: string; pos: THREE.Vector3; type: string }[];
  stageTop: number;
  /** etichette dei nomi, per nascondere quelle sovrapposte */
  labels: THREE.Sprite[];
  /** numero di mesh e triangoli (per il pannello prestazioni) */
  stats: SceneStats;
}

export function baseElevation(scene: Scene, o: SceneObject, outline = stageOutline(scene)): number {
  const onStage =
    pointInPolygon(o.x, o.y, outline) ||
    (Math.abs(o.x) <= scene.stage.width / 2 + scene.stage.wings && o.y >= 0 && o.y <= scene.stage.depth);
  return (onStage ? scene.stage.height : 0) + supportHeight(scene, o);
}

export function kitFor(opts: BuildOptions): Kit {
  const detail: Detail = opts.quality === 'draft' ? 1 : 0;
  return { theme: opts.theme, wireframe: opts.wireframe, detail };
}

export function buildThreeScene(project: Project, scene: Scene, opts: BuildOptions = DEFAULT_BUILD): Built {
  opts = { ...DEFAULT_BUILD, ...opts };
  const root = new THREE.Group();
  root.name = scene.name;
  const kit = kitFor(opts);
  const s = scene.stage;
  const outline = stageOutline(scene);
  // pavimento, palco, fondale, quinte, scale
  root.add(stageSet(scene, outline, kit, opts.mood));
  const performers: Built['performers'] = [];
  const labels: THREE.Sprite[] = [];
  // musicisti generati: gruppi di strumenti per persona (src/library/performers.ts)
  const groups = opts.musicians ? performerGroups(scene, project).filter((g) => !g.claimedBy) : [];
  const played = new Set(groups.map((g) => g.held?.id).filter(Boolean) as string[]);
  const cableMat = (c: string) => material('cable', kit, c);
  for (const o of scene.objects) {
    if (!isObjectVisible(scene, o)) continue;
    if (o.kind === 'cable' && o.points && o.points.length >= 2) {
      const base = baseElevation(scene, { ...o, x: o.points[0].x, y: o.points[0].y }, outline) + 0.012;
      const pts = o.points.map((p) => new THREE.Vector3(p.x, base, p.y));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.1);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.max(8, pts.length * 12), 0.011, 6),
        cableMat(o.color ?? '#151515'),
      );
      tube.name = objectName(o, opts.lang, project) || 'cable';
      if (opts.hierarchy) applyTier(tube, 'bg', opts.theme);
      root.add(tube);
      continue;
    }
    if (o.kind !== 'item') continue;
    const base = baseElevation(scene, o, outline);
    const obj = objectModel(project, scene, o, opts, kit, base, played.has(o.id));
    if (!obj) continue;
    const tier = visualTier(o, resolveItem(o.type, project));
    if (opts.hierarchy) applyTier(obj, tier, opts.theme);
    const holder = new THREE.Group();
    holder.add(obj);
    holder.position.set(o.x, base + o.z, o.y);
    holder.rotation.y = (-o.rotation * Math.PI) / 180;
    holder.userData = { id: o.id, tier: opts.hierarchy ? tier : 'fg' };
    holder.name = objectName(o, opts.lang, project) || o.type;
    root.add(holder);
    if (o.person) {
      performers.push({
        id: o.id,
        name: objectName(o, opts.lang, project),
        type: o.type,
        pos: new THREE.Vector3(o.x, base + o.z + o.h - 0.1, o.y),
      });
    }
    if (opts.labels && (o.person || o.mixNumber)) {
      const sp = textSprite(
        objectName(o, opts.lang, project),
        opts.theme === 'dark' ? '#f3f4f6' : '#111827',
        opts.theme === 'dark' ? '#111317' : '#ffffff',
      );
      if (sp) {
        sp.position.set(o.x, base + o.z + o.h + 0.32, o.y);
        root.add(sp);
        labels.push(sp);
      }
    }
  }
  for (const g of groups) {
    const fig = musician(project, scene, g, opts, kit, outline);
    root.add(fig.holder);
    performers.push(fig.performer);
    if (opts.labels && g.name) {
      const sp = textSprite(
        g.name,
        opts.theme === 'dark' ? '#f3f4f6' : '#111827',
        opts.theme === 'dark' ? '#111317' : '#ffffff',
      );
      if (sp) {
        sp.position.copy(fig.performer.pos).add(new THREE.Vector3(0, 0.42, 0));
        root.add(sp);
        labels.push(sp);
      }
    }
  }
  // fasci luce: solo quelli dei proiettori appesi, a richiesta
  if (!opts.beams) {
    const drop: THREE.Object3D[] = [];
    root.traverse((c) => c.userData.beam && drop.push(c));
    drop.forEach((c) => c.parent?.remove(c));
  }
  if (opts.mood) {
    if (opts.beams) lightPools(root, s.height, (x, y) => pointInPolygon(x, y, outline));
    if (opts.crowd) root.add(crowd(scene, opts.quality ?? 'good'));
  }
  // ombre: tutto riceve, proietta tutto tranne sfondo, zone e fasci
  root.traverse((c) => {
    if (!(c as THREE.Mesh).isMesh) return;
    let noShadow = !!c.userData.noShadow || c.userData.tier === 'bg';
    for (let p = c.parent; p && !noShadow; p = p.parent) noShadow = !!p.userData.noShadow;
    c.castShadow = opts.shadows && !noShadow;
    c.receiveShadow = opts.shadows && !c.userData.beam;
  });
  addLights(root, scene, opts);
  root.updateMatrixWorld(true);
  const stats = opts.instancing ? instanceize(root) : countStats(root);
  return { root, performers, stageTop: s.height, labels, stats };
}

/** abiti dei musicisti generati: colori da palco sobri, scelti in modo stabile per persona */
const CLOTHES = ['#1d1f24', '#2b3a55', '#4a4f57', '#5b2a2a', '#3d4a35', '#6b5a45', '#33304a', '#7a7d84'];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** figura del musicista di un gruppo di strumenti, già posizionata sul palco */
function musician(
  project: Project,
  scene: Scene,
  g: PerformerGroup,
  opts: BuildOptions,
  kit: Kit,
  outline: { x: number; y: number }[],
): { holder: THREE.Group; performer: Built['performers'][number] } {
  const heldItem = g.held ? resolveItem(g.held.type, project) : undefined;
  const glyph = heldItem?.family ?? heldItem?.glyph ?? '';
  let hold: Hold | undefined;
  if (g.held && heldItem) {
    const tint = familyTint(project, g.held);
    if (g.kind === 'guitar' || g.kind === 'bass') hold = { type: 'sling', glyph, id: heldItem.id, tint };
    else if (g.kind === 'violin') hold = { type: 'violin', glyph, id: heldItem.id, tint };
    else if (g.kind === 'wind') hold = { type: 'wind', glyph, id: heldItem.id };
  }
  const pose = musicianPose(g.kind, glyph, heldItem?.id);
  const m = new M(kit);
  figure(m, {
    H: 1.75,
    pose,
    shirt: CLOTHES[hash(g.key) % CLOTHES.length],
    seatH: g.seat?.h,
    seat: g.seat?.draw ?? undefined,
    hold,
  });
  const base = baseElevation(scene, { ...g.primary, x: g.x, y: g.y }, outline);
  const holder = new THREE.Group();
  holder.add(m.g);
  holder.position.set(g.x, base, g.y);
  holder.rotation.y = (-g.rotation * Math.PI) / 180;
  // un clic sul musicista seleziona il suo strumento principale
  holder.userData = { id: g.primary.id, tier: 'fg', musician: g.key };
  const label = g.name || itemName(resolveItem(g.primary.type, project), opts.lang);
  holder.name = `${opts.lang === 'it' ? 'Musicista' : 'Musician'}: ${label}`;
  const headY = base + (pose.seated ? (g.seat?.h ?? 0.55) + 0.75 : 1.62);
  return {
    holder,
    performer: {
      id: 'mus:' + g.primary.id,
      name: label,
      type: g.primary.type,
      pos: new THREE.Vector3(g.x, headY, g.y),
    },
  };
}

/** luci: cielo/terra morbido, luce chiave con ombre, controluce; luci di scena a richiesta */
function addLights(root: THREE.Group, scene: Scene, opts: BuildOptions) {
  const s = scene.stage;
  const dark = opts.theme === 'dark';
  const mood = !!opts.mood;
  const hemi = new THREE.HemisphereLight(0xdfe6f0, dark ? 0x1a1714 : 0x8a8178, mood ? 0.32 : dark ? 0.45 : 0.75);
  root.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1de, mood ? 0.55 : dark ? 1.7 : 2.1);
  key.position.set(-7, 14, s.depth + 12);
  key.target.position.set(0, s.height, s.depth / 2);
  key.castShadow = opts.shadows;
  const q = opts.quality ?? 'good';
  const size = q === 'presentation' ? 4096 : q === 'good' ? 2048 : 1024;
  key.shadow.mapSize.set(size, size);
  const ext = Math.max(s.width + 2 * s.wings, s.depth) / 2 + 4;
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 2, far: 50 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = q === 'draft' ? 1 : 4;
  key.shadow.blurSamples = 12;
  root.add(key, key.target);
  // controluce freddo dal fondo: stacca le sagome dal fondale
  const rim = new THREE.DirectionalLight(0xb8ccff, mood ? 0.5 : dark ? 0.9 : 0.7);
  rim.position.set(6, 9, -8);
  rim.target.position.set(0, s.height, s.depth / 2);
  root.add(rim, rim.target);
  if (!mood) return;
  // luci di scena: piazzato caldo dal fronte e due controluce colorati
  const spot = (
    color: number,
    intensity: number,
    from: [number, number, number],
    to: [number, number, number],
    angle: number,
    shadow: boolean,
  ) => {
    const l = new THREE.SpotLight(color, intensity, 40, angle, 0.5, 1.2);
    l.position.set(...from);
    l.target.position.set(...to);
    l.castShadow = shadow && opts.shadows;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 4;
    root.add(l, l.target);
  };
  const top = s.height;
  spot(0xffe2b8, 150, [0, top + 8, s.depth + 7], [0, top + 1, s.depth * 0.5], 0.5, true);
  spot(0x4f6bff, 150, [-s.width / 3, top + 7, 0.5], [-s.width / 6, top, s.depth * 0.55], 0.6, false);
  spot(0xff3f9a, 130, [s.width / 3, top + 7, 0.5], [s.width / 6, top, s.depth * 0.55], 0.6, false);
  // luce che esce verso la platea: stacca le teste del pubblico dal buio
  spot(0x8a6bff, 34, [0, top + 7, 1], [0, 0, s.depth + 9], 0.75, false);
}

export type PresetId = 'audience' | 'foh' | 'top' | 'left' | 'right' | 'back' | 'drummer' | string;

export function presetCamera(
  scene: Scene,
  built: Built,
  preset: PresetId,
): { pos: THREE.Vector3; target: THREE.Vector3; fov?: number } {
  const s = scene.stage;
  const cz = s.depth / 2;
  const top = s.height;
  const span = Math.max(s.width + 2 * s.wings, s.depth);
  switch (preset) {
    case 'audience':
      return {
        pos: new THREE.Vector3(0, 1.7, s.depth + Math.max(6, span * 0.8)),
        target: new THREE.Vector3(0, top + 1.2, cz),
      };
    case 'foh':
      return {
        pos: new THREE.Vector3(0, 3.2, s.depth + Math.max(8, s.fohDistance)),
        target: new THREE.Vector3(0, top + 1.2, cz),
      };
    case 'top':
      return { pos: new THREE.Vector3(0, span * 1.6 + 6, cz + 0.01), target: new THREE.Vector3(0, top, cz) };
    case 'left':
      return {
        pos: new THREE.Vector3(-(s.width / 2 + span * 0.9), top + 2.5, cz + 1),
        target: new THREE.Vector3(0, top + 1, cz),
      };
    case 'right':
      return {
        pos: new THREE.Vector3(s.width / 2 + span * 0.9, top + 2.5, cz + 1),
        target: new THREE.Vector3(0, top + 1, cz),
      };
    case 'back':
      return { pos: new THREE.Vector3(0, top + 3, -span * 0.9), target: new THREE.Vector3(0, top + 1, cz) };
    case 'drummer': {
      // il palco visto dalla batteria: dietro e sopra lo sgabello, verso il pubblico
      const d = built.performers.find((p) => /drum/.test(p.type));
      const at = d ? d.pos.clone() : new THREE.Vector3(0, top + 1.3, Math.min(1.5, s.depth * 0.25));
      return {
        pos: at.clone().add(new THREE.Vector3(0.35, 0.45, -1.1)),
        target: new THREE.Vector3(at.x * 0.3, top + 0.9, s.depth + 1),
        fov: 62,
      };
    }
    default: {
      if (preset.startsWith('p:')) {
        const p = built.performers.find((x) => x.id === preset.slice(2));
        if (p)
          return {
            pos: p.pos.clone().add(new THREE.Vector3(0, 0, 0.15)),
            target: new THREE.Vector3(p.pos.x, p.pos.y - 0.3, p.pos.z + 6),
            fov: 75,
          };
      }
      return {
        pos: new THREE.Vector3(span * 0.7, top + span * 0.6, s.depth + span * 0.9),
        target: new THREE.Vector3(0, top, cz),
      };
    }
  }
}
