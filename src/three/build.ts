/**
 * Costruisce la scena Three.js dalla STESSA scena dati usata dal 2D.
 * Assi: x = x pianta, z = y pianta (verso il pubblico), y = altezza.
 */
import * as THREE from 'three';
import { objectName, resolveItem, type Lang } from '../library';
import { isObjectVisible, pointInPolygon, stageOutline, supportHeight } from '../model/ops';
import type { Project, Scene, SceneObject } from '../model/schema';
import { itemColor, PALETTES, type Theme } from '../render/svg';
import { TIER_ORDER, TIER_STYLE, visualTier, type VisualTier } from '../render/tier';

export interface BuildOptions {
  theme: Theme;
  shadows: boolean;
  wireframe: boolean;
  beams: boolean;
  labels: boolean;
  lang: Lang;
  /** gerarchia visiva: contesto e sfondo semitrasparenti */
  hierarchy?: boolean;
}

export const DEFAULT_BUILD: BuildOptions = {
  theme: 'dark',
  shadows: true,
  wireframe: false,
  beams: true,
  labels: true,
  lang: 'it',
  hierarchy: true,
};

const fadeCache = new Map<string, THREE.Material>();

/** materiale attenuato per il piano visivo (contesto/sfondo); lo sfondo non scrive la profondità */
function fadedMaterial(m: THREE.Material, tier: VisualTier): THREE.Material {
  const key = `${m.uuid}|${tier}`;
  let f = fadeCache.get(key);
  if (!f) {
    f = m.clone();
    f.transparent = true;
    f.opacity = m.opacity * TIER_STYLE[tier].opacity;
    f.depthWrite = tier !== 'bg';
    fadeCache.set(key, f);
  }
  return f;
}

/** applica il piano visivo a un oggetto già costruito */
function applyTier(obj: THREE.Object3D, tier: VisualTier) {
  if (tier === 'fg') return;
  obj.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.material || c instanceof THREE.Sprite) return;
    m.material = Array.isArray(m.material)
      ? m.material.map((x) => fadedMaterial(x, tier))
      : fadedMaterial(m.material, tier);
    c.renderOrder = TIER_ORDER[tier];
    if (tier === 'bg') c.castShadow = false;
  });
}

const matCache = new Map<string, THREE.Material>();

function mat(
  color: string,
  o: BuildOptions,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.Material {
  const key = `${color}|${o.wireframe}|${JSON.stringify(extra)}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.05, wireframe: o.wireframe, ...extra });
    matCache.set(key, m);
  }
  return m;
}

function mesh(
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  o: BuildOptions,
  edges = true,
  edgeColor = '#000000',
): THREE.Object3D {
  const me = new THREE.Mesh(geo, m);
  me.castShadow = o.shadows;
  me.receiveShadow = o.shadows;
  if (!edges || o.wireframe) return me;
  const g = new THREE.Group();
  g.add(me);
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, 25),
    new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.35 }),
  );
  g.add(e);
  return g;
}

function box(w: number, h: number, d: number, color: string, o: BuildOptions, edges = true, edgeColor?: string) {
  const obj = mesh(
    new THREE.BoxGeometry(Math.max(w, 0.005), Math.max(h, 0.005), Math.max(d, 0.005)),
    mat(color, o),
    o,
    edges,
    edgeColor,
  );
  obj.position.y = h / 2;
  return obj;
}

function cyl(r: number, h: number, color: string, o: BuildOptions, seg = 20) {
  const obj = mesh(new THREE.CylinderGeometry(r, r, Math.max(h, 0.005), seg), mat(color, o), o, false);
  obj.position.y = h / 2;
  return obj;
}

function textSprite(text: string, color: string, bg: string, height = 0.22): THREE.Sprite {
  const c = document.createElement('canvas');
  const fs = 48;
  const ctx = c.getContext('2d')!;
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 28;
  c.width = w;
  c.height = fs + 22;
  const ctx2 = c.getContext('2d')!;
  ctx2.fillStyle = bg;
  ctx2.globalAlpha = 0.82;
  ctx2.beginPath();
  ctx2.roundRect?.(0, 0, c.width, c.height, 12);
  if (!ctx2.roundRect) ctx2.rect(0, 0, c.width, c.height);
  ctx2.fill();
  ctx2.globalAlpha = 1;
  ctx2.font = `600 ${fs}px system-ui, sans-serif`;
  ctx2.fillStyle = color;
  ctx2.textBaseline = 'middle';
  ctx2.fillText(text, 14, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set((height * c.width) / c.height, height, 1);
  sp.renderOrder = 10;
  return sp;
}

function person(o: SceneObject, color: string, opts: BuildOptions): THREE.Object3D {
  const g = new THREE.Group();
  const h = Math.max(1, o.h);
  const r = Math.min(o.w, o.d) * 0.4;
  const bodyLen = Math.max(0.2, h * 0.52 - 2 * r);
  const body = mesh(new THREE.CapsuleGeometry(r, bodyLen, 6, 12), mat(color, opts), opts, false);
  body.position.y = h * 0.47 + bodyLen / 2 - 0.05;
  const legs = mesh(
    new THREE.CylinderGeometry(r * 0.75, r * 0.6, h * 0.47, 12),
    mat(color, opts, { roughness: 0.9 }),
    opts,
    false,
  );
  legs.position.y = h * 0.235;
  const head = mesh(new THREE.SphereGeometry(0.11, 16, 12), mat('#d6c2a8', opts), opts, false);
  head.position.y = h - 0.11;
  // naso → direzione dello sguardo (verso il pubblico)
  const nose = mesh(new THREE.ConeGeometry(0.03, 0.08, 8), mat('#d6c2a8', opts), opts, false);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, h - 0.11, 0.12);
  g.add(body, legs, head, nose);
  return g;
}

function tripod(h: number, color: string, opts: BuildOptions): THREE.Group {
  const g = new THREE.Group();
  const pole = cyl(0.012, h, color, opts, 8);
  g.add(pole);
  for (let i = 0; i < 3; i++) {
    const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), mat(color, opts), opts, false);
    const a = (i / 3) * Math.PI * 2;
    leg.position.set(Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13);
    leg.rotation.z = Math.cos(a) * 0.8;
    leg.rotation.x = -Math.sin(a) * 0.8;
    g.add(leg);
  }
  return g;
}

function truss(o: SceneObject, color: string, opts: BuildOptions): THREE.Group {
  const g = new THREE.Group();
  const vertical = o.h > Math.max(o.w, o.d);
  const len = vertical ? o.h : Math.max(o.w, o.d);
  const sec = vertical ? Math.min(o.w, o.d) : Math.min(o.h, Math.min(o.w, o.d));
  const r = 0.025;
  const m = mat(color, opts, { metalness: 0.6, roughness: 0.4 });
  const chord = new THREE.CylinderGeometry(r, r, len, 6);
  const half = sec / 2 - r;
  const corners = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  const inner = new THREE.Group();
  for (const [a, b] of corners) {
    const c = new THREE.Mesh(chord, m);
    c.castShadow = opts.shadows;
    c.position.set(a, 0, b);
    inner.add(c);
  }
  const n = Math.max(1, Math.round(len / 0.5));
  const brace = new THREE.CylinderGeometry(r * 0.5, r * 0.5, Math.hypot(sec, len / n), 4);
  for (let i = 0; i < n; i++) {
    const y = -len / 2 + (len * (i + 0.5)) / n;
    for (const [side, rot] of [
      [0, 0],
      [1, Math.PI / 2],
    ] as const) {
      const b = new THREE.Mesh(brace, m);
      b.position.set(side ? 0 : -half, y, side ? -half : 0);
      const ang = Math.atan2(sec, len / n) * (i % 2 ? 1 : -1);
      if (side) b.rotation.set(0, 0, ang);
      else b.rotation.set(ang, 0, 0);
      void rot;
      inner.add(b);
    }
  }
  if (vertical) inner.position.y = len / 2;
  else {
    inner.rotation.z = Math.PI / 2;
    if (o.d > o.w) inner.rotation.set(Math.PI / 2, 0, 0);
    inner.position.y = sec / 2;
  }
  g.add(inner);
  return g;
}

function drumkit(o: SceneObject, color: string, opts: BuildOptions): THREE.Group {
  const g = new THREE.Group();
  const s = Math.min(o.w, o.d);
  const shell = mat(color, opts);
  const head = mat('#e5e7eb', opts);
  const brass = mat('#c8a24a', opts, { metalness: 0.7, roughness: 0.35 });
  const drum = (x: number, z: number, r: number, h: number, y: number, tilt = 0) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), [shell, head, head]);
    d.castShadow = opts.shadows;
    d.position.set(x, y, z);
    d.rotation.x = tilt;
    g.add(d);
  };
  // cassa orizzontale
  const kick = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.2, s * 0.2, 0.45, 28), [shell, head, head]);
  kick.rotation.x = Math.PI / 2;
  kick.position.set(0, s * 0.2, o.d * 0.18);
  kick.castShadow = opts.shadows;
  g.add(kick);
  drum(-o.w * 0.18, -o.d * 0.02, s * 0.12, 0.14, 0.62);
  drum(-o.w * 0.08, o.d * 0.05, s * 0.09, 0.2, 0.75, -0.35);
  drum(o.w * 0.1, o.d * 0.05, s * 0.1, 0.22, 0.75, -0.35);
  drum(o.w * 0.25, -o.d * 0.12, s * 0.13, 0.4, 0.3);
  const cym = (x: number, z: number, r: number, y: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.01, 28), brass);
    c.position.set(x, y, z);
    c.rotation.x = -0.15;
    g.add(c);
    const st = cyl(0.01, y, '#555555', opts, 6);
    st.position.set(x, 0, z);
    g.add(st);
  };
  cym(-o.w * 0.36, -o.d * 0.08, s * 0.1, 0.9);
  cym(-o.w * 0.32, o.d * 0.3, s * 0.15, 1.25);
  cym(o.w * 0.34, o.d * 0.24, s * 0.16, 1.15);
  const throne = cyl(0.17, 0.5, '#333333', opts);
  throne.position.set(0, 0, -o.d * 0.3);
  g.add(throne);
  return g;
}

function wedge(o: SceneObject, color: string, opts: BuildOptions): THREE.Object3D {
  const shape = new THREE.Shape();
  // profilo laterale (z,y): retro alto verso il pubblico, fronte inclinato verso il musicista (-z)
  shape.moveTo(-o.d / 2, 0);
  shape.lineTo(o.d / 2, 0);
  shape.lineTo(o.d / 2, o.h);
  shape.lineTo(o.d * 0.1, o.h);
  shape.lineTo(-o.d / 2, o.h * 0.25);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: o.w, bevelEnabled: false });
  geo.translate(0, 0, -o.w / 2);
  geo.rotateY(-Math.PI / 2);
  return mesh(geo, mat(color, opts), opts, true);
}

function grandPiano(o: SceneObject, color: string, opts: BuildOptions): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = o.w;
  const d = o.d;
  const pts = [
    [-w / 2, d / 2],
    [w / 2, d / 2],
    [w / 2, d * 0.1],
    [w * 0.3, -d * 0.2],
    [w * 0.05, -d * 0.4],
    [-w * 0.25, -d / 2],
    [-w / 2, -d * 0.45],
  ];
  s.moveTo(pts[0][0], -pts[0][1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, -y);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const body = mesh(geo, mat('#111111', opts, { roughness: 0.3 }), opts, true, '#666666');
  body.position.y = 0.65;
  g.add(body);
  const keys = box(w * 0.95, 0.05, 0.2, '#f3f4f6', opts, false);
  keys.position.set(0, 0.72, d / 2 + 0.05);
  g.add(keys);
  for (const [x, z] of [
    [-w * 0.4, d * 0.4],
    [w * 0.4, d * 0.4],
    [-w * 0.2, -d * 0.4],
  ]) {
    const leg = cyl(0.04, 0.65, '#111111', opts, 8);
    leg.position.set(x, 0, z);
    g.add(leg);
  }
  void color;
  return g;
}

function lightFixture(o: SceneObject, color: string, opts: BuildOptions, base: number): THREE.Group {
  const g = new THREE.Group();
  const flown = o.z > 1;
  const b = box(o.w, Math.min(o.h, 0.5), o.d, '#2b2b2b', opts, true, color);
  if (flown) b.position.y = -Math.min(o.h, 0.5) / 2 + Math.min(o.h, 0.5) / 2;
  g.add(b);
  const lens = mesh(
    new THREE.CircleGeometry(Math.min(o.w, o.d) * 0.32, 20),
    new THREE.MeshBasicMaterial({ color }),
    opts,
    false,
  );
  lens.rotation.x = flown ? Math.PI / 2 : -Math.PI / 2;
  lens.position.y = flown ? -0.01 : Math.min(o.h, 0.5) + 0.01;
  g.add(lens);
  if (opts.beams && flown) {
    const len = Math.max(1, base + o.z - 0.2);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(len * 0.22, len, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    cone.position.y = -len / 2;
    g.add(cone);
  }
  return g;
}

function zone(o: SceneObject, color: string): THREE.Object3D {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(o.w, o.d),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(o.w, o.d)),
    new THREE.LineBasicMaterial({ color }),
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.007;
  const g = new THREE.Group();
  g.add(m, edge);
  return g;
}

function objectMesh(
  project: Project,
  _scene: Scene,
  o: SceneObject,
  opts: BuildOptions,
  base: number,
): THREE.Object3D | null {
  const pal = PALETTES[opts.theme === 'dark' ? 'dark' : 'light'];
  const item = resolveItem(o.type, project);
  const color = o.color ?? (item ? itemColor(item, pal, o.layer) : pal.layers[o.layer]);
  const shape = item?.shape ?? 'box';
  switch (shape) {
    case 'person':
      return person(o, o.type.startsWith('tech') ? '#64748b' : color, opts);
    case 'truss':
      return truss(o, '#9ca3af', opts);
    case 'drumkit':
      return drumkit(o, color, opts);
    case 'wedge':
      return wedge(o, '#2f3237', opts);
    case 'grandpiano':
      return grandPiano(o, color, opts);
    case 'light':
      return lightFixture(o, color, opts, base);
    case 'zone':
      return zone(o, color);
    case 'cyl':
      return cyl(Math.min(o.w, o.d) / 2, o.h, color, opts);
    case 'cymbal': {
      const g = new THREE.Group();
      const c = cyl(Math.min(o.w, o.d) / 2, 0.01, '#c8a24a', opts);
      c.position.y = o.h;
      g.add(c, cyl(0.012, o.h, '#555555', opts, 6));
      return g;
    }
    case 'mic': {
      const g = tripod(o.h, '#555b63', opts);
      const capsule = mesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), mat('#1f2937', opts), opts, false);
      capsule.position.set(0, o.h, 0.08);
      capsule.rotation.x = Math.PI / 2.4;
      g.add(capsule);
      return g;
    }
    case 'tripod':
    case 'stand': {
      const g = tripod(o.h, '#555b63', opts);
      if (o.w > 0.7) {
        const top = box(Math.min(o.w, 1.2), 0.04, 0.1, '#555b63', opts, false);
        top.position.y = o.h;
        g.add(top);
      }
      return g;
    }
    case 'screen': {
      const isLed = o.type.startsWith('led') || o.type.startsWith('tv') || o.type.startsWith('led-panel');
      const g = new THREE.Group();
      const panel = mesh(
        new THREE.BoxGeometry(o.w, o.h, Math.max(o.d, 0.02)),
        isLed
          ? mat('#0b1220', opts, { emissive: new THREE.Color(color), emissiveIntensity: 0.25 })
          : mat(o.type.startsWith('screen') ? '#f3f4f6' : color, opts),
        opts,
        true,
      );
      panel.position.y = o.h / 2;
      g.add(panel);
      return g;
    }
    case 'riser': {
      const g = box(o.w, o.h, o.d, opts.theme === 'dark' ? '#3a3f47' : '#9ca3af', opts, true, '#111111');
      return g;
    }
    case 'keyboard': {
      const g = new THREE.Group();
      const top = box(o.w, 0.08, o.d, '#1f2937', opts, true, '#9ca3af');
      top.position.y = 0.88;
      const keys = box(o.w * 0.92, 0.015, o.d * 0.45, '#f3f4f6', opts, false);
      keys.position.set(0, 0.96, o.d * 0.2);
      g.add(top, keys);
      for (const s of [-1, 1]) {
        const leg = box(0.04, 0.88, o.d * 0.9, '#4b5563', opts, false);
        leg.position.x = (s * o.w) / 3;
        leg.rotation.z = s * 0.25;
        g.add(leg);
      }
      return g;
    }
    case 'guitar': {
      const g = tripod(0.6, '#555b63', opts);
      const body = mesh(
        new THREE.CylinderGeometry(Math.min(o.w, 0.2), Math.min(o.w, 0.2), 0.08, 18),
        mat(color, opts),
        opts,
        false,
      );
      body.rotation.x = Math.PI / 2 - 0.2;
      body.position.y = 0.45;
      const neck = box(0.05, 0.6, 0.03, '#3b2f2f', opts, false);
      neck.position.y = 0.75;
      g.add(body, neck);
      return g;
    }
    case 'chair': {
      const g = new THREE.Group();
      const seatH = Math.min(o.h, 0.75) * 0.6;
      const seat = box(o.w, 0.05, o.d, color, opts);
      seat.position.y = seatH;
      g.add(seat);
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const leg = cyl(0.015, seatH, '#555555', opts, 6);
        leg.position.set((x * o.w) / 2.4, 0, (z * o.d) / 2.4);
        g.add(leg);
      }
      if (o.h > 0.8) {
        const back = box(o.w, o.h - seatH, 0.04, color, opts);
        back.position.set(0, seatH, -o.d / 2);
        g.add(back);
      }
      return g;
    }
    default: {
      const g = box(o.w, Math.max(o.h, 0.01), o.d, color, opts, true, '#000000');
      return g;
    }
  }
}

export interface Built {
  root: THREE.Group;
  /** posizioni testa dei musicisti per i preset camera */
  performers: { id: string; name: string; pos: THREE.Vector3 }[];
  stageTop: number;
}

export function baseElevation(scene: Scene, o: SceneObject, outline = stageOutline(scene)): number {
  const onStage =
    pointInPolygon(o.x, o.y, outline) ||
    (Math.abs(o.x) <= scene.stage.width / 2 + scene.stage.wings && o.y >= 0 && o.y <= scene.stage.depth);
  return (onStage ? scene.stage.height : 0) + supportHeight(scene, o);
}

export function buildThreeScene(project: Project, scene: Scene, opts: BuildOptions = DEFAULT_BUILD): Built {
  const root = new THREE.Group();
  root.name = scene.name;
  const pal = PALETTES[opts.theme];
  const s = scene.stage;
  const outline = stageOutline(scene);
  // pavimento
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: opts.theme === 'dark' ? '#16181c' : '#e9ebee', roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = opts.shadows;
  floor.name = 'floor';
  root.add(floor);
  const grid = new THREE.GridHelper(
    80,
    80,
    opts.theme === 'dark' ? 0x2c3038 : 0xc7ccd3,
    opts.theme === 'dark' ? 0x20242a : 0xd9dde2,
  );
  grid.position.y = 0.002;
  grid.position.z = s.depth / 2;
  root.add(grid);
  // palco
  if (s.height > 0.005) {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, p.y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: s.height, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, s.height, 0);
    const stage = mesh(
      geo,
      mat(s.color || (opts.theme === 'dark' ? '#2a2e35' : '#4b5563'), opts),
      opts,
      true,
      '#000000',
    );
    stage.name = 'stage';
    root.add(stage);
  } else {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, p.y)));
    const m = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshStandardMaterial({ color: s.color || pal.stage, side: THREE.DoubleSide }),
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = 0.004;
    m.receiveShadow = opts.shadows;
    root.add(m);
  }
  // fondale e quinte
  if (s.backdrop) {
    const bd = box(s.width + 2 * s.wings, 6, 0.05, opts.theme === 'dark' ? '#0d0e10' : '#1f2937', opts, false);
    bd.position.set(0, s.height, -0.05);
    root.add(bd);
  }
  if (s.wings > 0)
    for (const side of [-1, 1]) {
      const w = box(0.04, 5, 1.2, opts.theme === 'dark' ? '#0d0e10' : '#1f2937', opts, false);
      w.position.set(side * (s.width / 2 + 0.05), s.height, s.depth * 0.3);
      root.add(w);
    }
  // scale
  if (s.height > 0.15 && s.stairs !== 'none') {
    const sides = s.stairs === 'both' ? [-1, 1] : s.stairs === 'left' ? [-1] : [1];
    const stepH = 0.2;
    const n = Math.max(1, Math.round(s.height / stepH));
    for (const side of sides)
      for (let i = 0; i < n; i++) {
        const h = (s.height * (i + 1)) / n;
        const st = box(1, h, 0.3, opts.theme === 'dark' ? '#33373e' : '#6b7280', opts, true);
        st.position.set(side * (s.width / 2 - 0.7), 0, s.depth + 0.3 * (n - i) - 0.15);
        root.add(st);
      }
  }
  const performers: Built['performers'] = [];
  for (const o of scene.objects) {
    if (!isObjectVisible(scene, o)) continue;
    if (o.kind === 'cable' && o.points && o.points.length >= 2) {
      const base = baseElevation(scene, { ...o, x: o.points[0].x, y: o.points[0].y }, outline) + 0.02;
      const pts = o.points.map((p) => new THREE.Vector3(p.x, base, p.y));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.1);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.max(8, pts.length * 12), 0.02, 6),
        mat(o.color ?? pal.layers[o.layer], opts),
      );
      if (opts.hierarchy) applyTier(tube, 'bg');
      root.add(tube);
      continue;
    }
    if (o.kind !== 'item') continue;
    const base = baseElevation(scene, o, outline);
    const obj = objectMesh(project, scene, o, opts, base);
    if (!obj) continue;
    if (opts.hierarchy) applyTier(obj, visualTier(o, resolveItem(o.type, project)));
    const holder = new THREE.Group();
    holder.add(obj);
    holder.position.set(o.x, base + o.z, o.y);
    holder.rotation.y = (-o.rotation * Math.PI) / 180;
    holder.userData = { id: o.id };
    holder.name = objectName(o, opts.lang, project) || o.type;
    root.add(holder);
    if (o.person) {
      performers.push({
        id: o.id,
        name: objectName(o, opts.lang, project),
        pos: new THREE.Vector3(o.x, base + o.z + o.h - 0.1, o.y),
      });
    }
    if (opts.labels && (o.person || o.mixNumber)) {
      const sp = textSprite(
        objectName(o, opts.lang, project),
        opts.theme === 'dark' ? '#f3f4f6' : '#111827',
        opts.theme === 'dark' ? '#111317' : '#ffffff',
      );
      sp.position.set(o.x, base + o.z + o.h + 0.3, o.y);
      root.add(sp);
    }
  }
  // luci ambiente
  const hemi = new THREE.HemisphereLight(
    0xffffff,
    opts.theme === 'dark' ? 0x222222 : 0x888888,
    opts.theme === 'dark' ? 1.1 : 1.6,
  );
  root.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-8, 16, 14);
  sun.target.position.set(0, 0, s.depth / 2);
  sun.castShadow = opts.shadows;
  sun.shadow.mapSize.set(2048, 2048);
  const ext = Math.max(s.width, s.depth) + 8;
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 60 });
  sun.shadow.bias = -0.0005;
  root.add(sun, sun.target);
  return { root, performers, stageTop: s.height };
}

export type PresetId = 'audience' | 'foh' | 'top' | 'left' | 'right' | 'back' | string;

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
