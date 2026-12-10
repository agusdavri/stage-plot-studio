import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { buildExampleProject } from '../../src/templates/projects';
import { buildThreeScene, DEFAULT_BUILD, type BuildOptions } from '../../src/three/build';
import { disposeTree } from '../../src/three/offscreen';
import { CATEGORIES, LIBRARY } from '../../src/library/items';
import { install } from '../../src/library/modelsChunk';
import { objectFromItem } from '../../src/model/ops';

function meshCount(o: THREE.Object3D) {
  let n = 0;
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && !c.userData.beam) n++;
  });
  return n;
}

const OPTS: BuildOptions = { ...DEFAULT_BUILD, labels: false, instancing: false };

describe('vista 3D', () => {
  beforeAll(() => install());

  for (const quality of ['draft', 'good', 'presentation'] as const)
    it(`scena d’esempio costruita senza errori (${quality})`, () => {
      const p = buildExampleProject();
      const built = buildThreeScene(p, p.scenes[0], { ...DEFAULT_BUILD, quality });
      expect(built.stats.meshes + built.stats.instanced).toBeGreaterThan(100);
      expect(built.stats.triangles).toBeGreaterThan(10_000);
      expect(built.performers.length).toBeGreaterThan(3);
      disposeTree(built.root);
    });

  it('gerarchia spenta e temi diversi funzionano', () => {
    const p = buildExampleProject();
    for (const theme of ['dark', 'light'] as const)
      for (const hierarchy of [true, false]) {
        const built = buildThreeScene(p, p.scenes[0], { ...DEFAULT_BUILD, theme, hierarchy, mood: true });
        expect(built.root.children.length).toBeGreaterThan(10);
        disposeTree(built.root);
      }
  });

  it('ogni categoria del catalogo è rappresentata', () => {
    const cats = new Set(LIBRARY.map((i) => i.cat));
    for (const c of CATEGORIES) expect(cats.has(c), c).toBe(true);
  });

  it('ogni oggetto del catalogo produce un modello non vuoto', () => {
    const p = buildExampleProject();
    const scene = p.scenes[0];
    const empty: string[] = [];
    for (const item of LIBRARY) {
      const o = objectFromItem(item, 0, 3);
      if (o.kind !== 'item') continue; // cavi e annotazioni non hanno un modello
      const built = buildThreeScene(p, { ...scene, objects: [o] }, OPTS);
      const holder = built.root.children.find((c) => c.userData.id === o.id);
      if (!holder || meshCount(holder) === 0) empty.push(`${item.cat}/${item.id}`);
      disposeTree(built.root);
    }
    expect(empty).toEqual([]);
  });

  it('i modelli dettagliati restano entro dimensioni ragionevoli', () => {
    const p = buildExampleProject();
    const scene = p.scenes[0];
    for (const item of LIBRARY) {
      const o = objectFromItem(item, 0, 3);
      if (o.kind !== 'item') continue;
      const built = buildThreeScene(p, { ...scene, objects: [o] }, { ...OPTS, beams: false });
      const holder = built.root.children.find((c) => c.userData.id === o.id)!;
      const size = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
      // nessun pezzo deve esplodere oltre 4 volte l’ingombro dichiarato (+2 m per fasci e catene)
      expect(size.x, item.id).toBeLessThan(Math.max(o.w, o.d) * 4 + 2);
      expect(size.z, item.id).toBeLessThan(Math.max(o.w, o.d) * 4 + 2);
      disposeTree(built.root);
    }
  });
});
