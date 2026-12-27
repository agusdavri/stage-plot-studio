import * as THREE from 'three';
import { beamTex } from './textures';

/** fascio di luce finto: cono aperto additivo con gradiente, dal proiettore verso il basso */
export function fakeBeam(len: number, spread: number, color: string): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.06, Math.max(0.12, len * spread), len, 32, 1, true);
  geo.translate(0, -len / 2, 0);
  const mat = new THREE.MeshBasicMaterial({
    color,
    map: beamTex(),
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const me = new THREE.Mesh(geo, mat);
  me.userData.beam = true;
  me.userData.spread = spread;
  me.userData.noShadow = true;
  me.userData.ownMaterial = true;
  return me;
}
