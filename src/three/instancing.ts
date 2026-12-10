/**
 * Raggruppa i pezzi uguali (stessa geometria condivisa e stesso materiale) in
 * InstancedMesh: una sola chiamata di disegno per tutti i tiranti, le aste, i
 * piedini, i coni... di tutta la scena. Le gerarchie per oggetto restano per
 * nome e id (usate dall'export), ma i pezzi istanziati passano sotto la radice.
 */
import * as THREE from 'three';

export interface SceneStats {
  meshes: number;
  instanced: number;
  triangles: number;
}

export function instanceize(root: THREE.Group): SceneStats {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const groups = new Map<string, THREE.Mesh[]>();
  root.traverse((c) => {
    const me = c as THREE.Mesh;
    if (!me.isMesh || (me as THREE.InstancedMesh).isInstancedMesh) return;
    if (c.userData.beam || Array.isArray(me.material)) return;
    if (!me.geometry.userData.shared || !(me.material as THREE.Material).userData.shared) return;
    const key = `${me.geometry.uuid}|${(me.material as THREE.Material).uuid}|${me.castShadow}|${me.receiveShadow}|${me.renderOrder}`;
    const list = groups.get(key);
    if (list) list.push(me);
    else groups.set(key, [me]);
  });
  const tmp = new THREE.Matrix4();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const first = list[0];
    const im = new THREE.InstancedMesh(first.geometry, first.material, list.length);
    list.forEach((me, i) => {
      tmp.multiplyMatrices(inv, me.matrixWorld);
      im.setMatrixAt(i, tmp);
      me.parent?.remove(me);
    });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = first.castShadow;
    im.receiveShadow = first.receiveShadow;
    im.renderOrder = first.renderOrder;
    im.name = first.geometry.name || 'parts';
    im.userData.tier = first.userData.tier;
    im.computeBoundingSphere();
    im.computeBoundingBox();
    root.add(im);
  }
  return countStats(root);
}

export function countStats(root: THREE.Object3D): SceneStats {
  let meshes = 0;
  let instanced = 0;
  let triangles = 0;
  root.traverse((c) => {
    const me = c as THREE.Mesh;
    if (!me.isMesh) return;
    meshes++;
    const n = (me as THREE.InstancedMesh).isInstancedMesh ? (me as THREE.InstancedMesh).count : 1;
    if (n > 1) instanced += n;
    const g = me.geometry;
    const tri = (g.index ? g.index.count : (g.attributes.position?.count ?? 0)) / 3;
    triangles += tri * n;
  });
  return { meshes, instanced, triangles: Math.round(triangles) };
}
