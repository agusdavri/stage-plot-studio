/**
 * Libreria di materiali PBR condivisi. Ogni materiale è creato una volta per
 * combinazione (nome, tinta, tema, fil di ferro) e riusato da tutti i modelli:
 * meno cambi di stato, istanziamento possibile e nessuna perdita di memoria al
 * cambio scena (la cache non viene liberata con la scena).
 */
import * as THREE from 'three';
import {
  brushedRough,
  carpetTex,
  concreteTex,
  cymbalRough,
  deckTex,
  drapeTex,
  faderTex,
  grilleClothTex,
  keysTex,
  ledShowTex,
  perforatedTex,
  tolexBump,
  woodTex,
} from './textures';

export type MatName =
  | 'chrome'
  | 'steel'
  | 'alu'
  | 'blackMetal'
  | 'darkMetal'
  | 'brass'
  | 'cymbal'
  | 'tolex'
  | 'grille'
  | 'grilleMetal'
  | 'lacquer'
  | 'paint'
  | 'plastic'
  | 'plasticGloss'
  | 'rubber'
  | 'head'
  | 'headBlack'
  | 'wood'
  | 'woodDark'
  | 'maple'
  | 'ebony'
  | 'ivory'
  | 'keys'
  | 'velvet'
  | 'fabric'
  | 'mannequin'
  | 'cloth'
  | 'lens'
  | 'led'
  | 'screen'
  | 'ledwall'
  | 'deck'
  | 'deckEdge'
  | 'carpet'
  | 'floor'
  | 'floorShow'
  | 'deckShow'
  | 'panel'
  | 'cone'
  | 'foam'
  | 'cable'
  | 'glass'
  | 'console'
  | 'decal';

export interface MatCtx {
  theme: 'light' | 'dark';
  wireframe: boolean;
}

const cache = new Map<string, THREE.Material>();

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

function make(name: MatName, tint: string | undefined, c: MatCtx): THREE.Material {
  const dark = c.theme === 'dark';
  const t = new THREE.Color(tint ?? '#888888');
  switch (name) {
    case 'chrome':
      return std({ color: '#e8eaee', metalness: 1, roughness: 0.12 });
    case 'steel':
      return std({ color: '#b9bcc2', metalness: 1, roughness: 0.38, roughnessMap: brushedRough() });
    case 'alu':
      // americane e strutture: alluminio satinato
      return std({ color: '#c9ccd1', metalness: 0.95, roughness: 0.42, roughnessMap: brushedRough() });
    case 'blackMetal':
      // aste e supporti verniciati a polvere
      return std({ color: '#1d1e21', metalness: 0.6, roughness: 0.48 });
    case 'darkMetal':
      return std({ color: '#3a3c41', metalness: 0.85, roughness: 0.4 });
    case 'brass':
      return std({ color: '#c9a04a', metalness: 1, roughness: 0.28 });
    case 'cymbal':
      return std({
        color: '#c8a052',
        metalness: 1,
        roughness: 0.42,
        roughnessMap: cymbalRough(),
        side: THREE.DoubleSide,
      });
    case 'tolex':
      return std({ color: '#141416', roughness: 0.82, metalness: 0, bumpMap: tolexBump(), bumpScale: 0.6 });
    case 'grille':
      return std({ color: tint ? t : '#3a3a3c', roughness: 0.95, map: grilleClothTex() });
    case 'grilleMetal':
      return std({ color: '#2a2b2e', roughness: 0.55, metalness: 0.7, map: perforatedTex() });
    case 'lacquer':
      // finiture laccate (fusti, corpi delle chitarre): trasparente lucido sopra il colore
      return phys({ color: t, roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    case 'paint':
      return std({ color: t, roughness: 0.55, metalness: 0.1 });
    case 'plastic':
      return std({ color: tint ? t : '#1c1d20', roughness: 0.62, metalness: 0 });
    case 'plasticGloss':
      return phys({ color: tint ? t : '#151618', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    case 'rubber':
      return std({ color: '#0e0e0f', roughness: 0.95 });
    case 'head':
      // pelle sabbiata (coated)
      return std({ color: '#ebe6d8', roughness: 0.8 });
    case 'headBlack':
      return std({ color: '#121212', roughness: 0.55 });
    case 'wood':
      return std({ color: tint ? t : '#9a6a3e', roughness: 0.55, map: woodTex() });
    case 'woodDark':
      return std({ color: '#4a2e1c', roughness: 0.5, map: woodTex() });
    case 'maple':
      return std({ color: '#e2c48f', roughness: 0.45, map: woodTex() });
    case 'ebony':
      return phys({ color: '#0b0b0c', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    case 'ivory':
      return std({ color: '#f3f1ea', roughness: 0.35 });
    case 'keys':
      return std({ color: '#ffffff', roughness: 0.35, map: keysTex() });
    case 'velvet':
      return phys({
        color: dark ? '#0b0b0d' : '#16161a',
        roughness: 1,
        sheen: 1,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color(dark ? '#2a2a33' : '#44444f'),
        map: drapeTex(),
      });
    case 'fabric':
      return std({ color: tint ? t : '#202124', roughness: 1 });
    case 'mannequin':
      // manichino neutro satinato, leggermente più chiaro sul tema scuro
      return phys({
        color: dark ? '#c9c5bd' : '#bdb8af',
        roughness: 0.55,
        sheen: 0.3,
        sheenColor: new THREE.Color('#ffffff'),
      });
    case 'cloth':
      return phys({
        color: t,
        roughness: 0.9,
        sheen: 0.6,
        sheenRoughness: 0.8,
        sheenColor: t.clone().lerp(new THREE.Color('#fff'), 0.4),
      });
    case 'lens':
      return phys({
        color: '#111',
        roughness: 0.05,
        metalness: 0,
        clearcoat: 1,
        emissive: tint ? t : new THREE.Color('#fff3d6'),
        emissiveIntensity: 1.6,
      });
    case 'led':
      return std({ color: '#000', emissive: tint ? t : new THREE.Color('#ffffff'), emissiveIntensity: 2 });
    case 'screen':
      return phys({ color: '#07080a', roughness: 0.12, clearcoat: 1, emissive: t, emissiveIntensity: tint ? 0.35 : 0 });
    case 'ledwall':
      return std({
        color: '#050506',
        roughness: 0.4,
        emissive: t,
        emissiveIntensity: 0.55,
        emissiveMap: ledShowTex(),
      });
    case 'deck': {
      const m = std({ color: '#ffffff', roughness: 0.8, map: deckTex(dark) });
      return m;
    }
    case 'deckEdge':
      return std({ color: dark ? '#1a1a1c' : '#2a2a2d', roughness: 0.9 });
    case 'carpet':
      return std({ color: tint ? t : '#3a2f2a', roughness: 1, map: carpetTex() });
    case 'floor':
      return std({ color: dark ? '#2b2c30' : '#d7d8dc', roughness: 0.92, map: concreteTex() });
    case 'floorShow':
      // sala buia: cemento lucidato che raccoglie i riflessi delle luci
      return std({ color: '#1b1c22', roughness: 0.8, metalness: 0, map: concreteTex() });
    case 'deckShow':
      // palco in tappeto da danza nero satinato: i colori delle luci si leggono sul piano
      return std({ color: '#7d7b82', roughness: 0.38, metalness: 0.15, map: deckTex(true) });
    case 'panel':
      // pannelli frontali di rack e strumenti
      return std({ color: '#26282c', roughness: 0.45, metalness: 0.6, map: faderTex() });
    case 'cone':
      return std({ color: '#1a1a1a', roughness: 0.9 });
    case 'foam':
      return std({ color: '#151515', roughness: 1 });
    case 'cable':
      return std({ color: tint ? t : '#111111', roughness: 0.6 });
    case 'glass':
      return phys({ color: '#9fb3c8', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.35 });
    case 'console':
      return std({ color: '#2a2c31', roughness: 0.5, metalness: 0.4, map: faderTex() });
    case 'decal':
      return std({ color: t, roughness: 0.5, emissive: t, emissiveIntensity: 0.15 });
  }
}

/** materiale condiviso */
export function material(name: MatName, c: MatCtx, tint?: string): THREE.Material {
  const key = `${name}|${tint ?? ''}|${c.theme}|${c.wireframe}`;
  let m = cache.get(key);
  if (!m) {
    m = make(name, tint, c);
    m.name = tint ? `${name}-${tint}` : name;
    if (c.wireframe) (m as THREE.MeshStandardMaterial).wireframe = true;
    m.userData.shared = true;
    cache.set(key, m);
  }
  return m;
}

/** schiarisce o scurisce un colore esadecimale (k < 0 scurisce) */
export function shade(hex: string, k: number): string {
  const c = new THREE.Color(hex);
  if (k < 0) c.lerp(new THREE.Color('#000000'), -k);
  else c.lerp(new THREE.Color('#ffffff'), k);
  return '#' + c.getHexString();
}

export function disposeMaterials() {
  for (const m of cache.values()) m.dispose();
  cache.clear();
}
