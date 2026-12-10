import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { getItem } from '../../src/library/items';
import { install } from '../../src/library/modelsChunk';
import { NO_PERFORMER, performerGroups, playKind } from '../../src/library/performers';
import { createProject } from '../../src/model/factory';
import { objectFromItem } from '../../src/model/ops';
import type { Project, Scene, SceneObject } from '../../src/model/schema';
import { buildExampleProject } from '../../src/templates/projects';
import { buildThreeScene, DEFAULT_BUILD } from '../../src/three/build';
import { disposeTree } from '../../src/three/offscreen';

function band(): {
  p: Project;
  s: Scene;
  put: (id: string, x: number, y: number, o?: Partial<SceneObject>) => SceneObject;
} {
  const p = createProject();
  const s = p.scenes[0];
  s.objects = [];
  const put = (id: string, x: number, y: number, o: Partial<SceneObject> = {}) => {
    const obj = { ...objectFromItem(getItem(id)!, x, y), ...o };
    s.objects.push(obj);
    return obj;
  };
  return { p, s, put };
}

const kinds = (p: Project, s: Scene) =>
  performerGroups(s, p)
    .map((g) => `${g.kind}:${g.members.map((m) => m.type).join('+')}${g.claimedBy ? '@' + g.claimedBy.type : ''}`)
    .sort();

describe('musicisti della vista 3D', () => {
  beforeAll(() => install());

  it('riconosce gli strumenti suonati e ignora il resto', () => {
    const k = (id: string) => playKind(getItem(id));
    expect(k('drumkit-5')).toBe('drums');
    expect(k('keyboard-76')).toBe('keys');
    expect(k('grand-baby')).toBe('piano');
    expect(k('gtr-electric')).toBe('guitar');
    expect(k('m-gibson-les-paul')).toBe('guitar');
    expect(k('bass-4')).toBe('bass');
    expect(k('m-fender-precision-bass')).toBe('bass');
    expect(k('sax-alto')).toBe('wind');
    expect(k('violin')).toBe('violin');
    expect(k('cello')).toBe('cello');
    expect(k('vox-lead')).toBe('vocal');
    expect(k('dj-set')).toBe('dj');
    for (const id of [
      'kbd-stand-1',
      'piano-bench',
      'snare-14',
      'gtr-stack',
      'sm58',
      'person-guitarist',
      'string-section',
    ])
      expect(k(id), id).toBeNull();
  });

  it('due tastiere vicine e più chitarre sugli stand = una persona sola', () => {
    const { p, s, put } = band();
    put('keyboard-76', 4, 2);
    put('synth-49', 4.9, 2.3, { rotation: -60 });
    put('gtr-electric', -3, 2);
    put('gtr-acoustic', -2.6, 2);
    put('bass-4', -5.5, 2);
    expect(kinds(p, s)).toEqual(['bass:bass-4', 'guitar:gtr-electric+gtr-acoustic', 'keys:keyboard-76+synth-49']);
  });

  it('strumenti lontani o di famiglie diverse restano persone diverse', () => {
    const { p, s, put } = band();
    put('keyboard-76', 4, 2);
    put('keyboard-61', 0, 2);
    put('gtr-electric', 1.2, 2);
    expect(performerGroups(s, p)).toHaveLength(3);
  });

  it('il microfono voce vicino va al musicista, quello lontano è un cantante', () => {
    const { p, s, put } = band();
    put('gtr-electric', 3, 2);
    put('vox-back', 3, 3.3);
    put('trumpet', -1, 4.4);
    put('vox-lead', 0, 5.1);
    const g = performerGroups(s, p);
    const gtr = g.find((x) => x.kind === 'guitar')!;
    expect(gtr.mic?.type).toBe('vox-back');
    // chi canta sta dietro al microfono (verso il fondo palco)
    expect(gtr.y).toBeLessThan(3.3);
    expect(gtr.held?.type).toBe('gtr-electric');
    // il trombettista non prende il microfono della voce principale
    expect(g.find((x) => x.kind === 'wind')!.mic).toBeUndefined();
    expect(g.find((x) => x.kind === 'vocal')!.primary.type).toBe('vox-lead');
  });

  it('il campo musicista unisce strumenti lontani e "-" esclude uno strumento', () => {
    const { p, s, put } = band();
    put('keyboard-76', 4, 2, { performer: 'Anna' });
    put('keyboard-61', -4, 2, { performer: 'anna ' });
    put('gtr-electric', 0, 2, { performer: NO_PERFORMER });
    const g = performerGroups(s, p);
    expect(g).toHaveLength(1);
    expect(g[0].name).toBe('Anna');
    expect(g[0].members).toHaveLength(2);
  });

  it('una persona già in pianta fa da musicista', () => {
    const { p, s, put } = band();
    put('drumkit-5', 0, 1.8);
    put('person-drummer', 0, 1.05);
    put('keyboard-76', 4, 2);
    const g = performerGroups(s, p);
    expect(g.find((x) => x.kind === 'drums')!.claimedBy?.type).toBe('person-drummer');
    expect(g.find((x) => x.kind === 'keys')!.claimedBy).toBeUndefined();
  });

  it('nell’esempio le persone disegnate coprono tutti gli strumenti', () => {
    const p = buildExampleProject();
    for (const s of p.scenes) for (const g of performerGroups(s, p)) expect(g.claimedBy, g.primary.type).toBeDefined();
  });

  it('la scena 3D aggiunge i musicisti, l’interruttore li toglie', () => {
    const { p, s, put } = band();
    put('drumkit-5', 0, 1.8);
    put('gtr-electric', 3, 2);
    put('sax-alto', -2, 3);
    const opts = { ...DEFAULT_BUILD, labels: false, instancing: false };
    const on = buildThreeScene(p, s, opts);
    const off = buildThreeScene(p, s, { ...opts, musicians: false });
    const mus = (r: THREE.Object3D) => r.children.filter((c) => c.userData.musician);
    expect(mus(on.root)).toHaveLength(3);
    expect(mus(off.root)).toHaveLength(0);
    expect(on.performers.map((x) => x.type).sort()).toEqual(['drumkit-5', 'gtr-electric', 'sax-alto']);
    // la chitarra imbracciata non resta anche sul supporto: il supporto ha meno pezzi
    const count = (r: THREE.Object3D, id: string) => {
      let n = 0;
      r.children
        .find((c) => c.userData.id === id && !c.userData.musician)!
        .traverse((c) => ((c as THREE.Mesh).isMesh ? n++ : 0));
      return n;
    };
    const gid = s.objects.find((o) => o.type === 'gtr-electric')!.id;
    expect(count(on.root, gid)).toBeLessThan(count(off.root, gid));
    disposeTree(on.root);
    disposeTree(off.root);
  });
});
