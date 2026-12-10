/**
 * Persone: manichino neutro stilizzato con proporzioni reali (circa 7,5 teste),
 * articolazioni e pose per ruolo (in piedi, seduto alla batteria o al piano, con
 * chitarra o basso a tracolla, fiati, direttore...). Vestiti nel colore di famiglia,
 * tecnici in grigio. Guarda verso +z.
 */
import type * as THREE from 'three';
import { shade } from '../kit/materials';
import type { M } from '../kit/model';
import { guitar } from './instruments';
import type { ModelFn } from './types';

type V3 = [number, number, number];

interface Pose {
  seated?: boolean;
  /** coscia: flessione (rx, negativo = avanti) e apertura */
  hipL?: V3;
  hipR?: V3;
  kneeL?: number;
  kneeR?: number;
  /** spalle: rx (negativo = avanti), rz (apertura), braccio sx = +x */
  shL?: V3;
  shR?: V3;
  elL?: number;
  elR?: number;
  /** busto e testa: flessione avanti */
  spine?: number;
  head?: number;
  /** strumento a tracolla */
  sling?: 'guitar' | 'bass';
}

const deg = (d: number) => (d * Math.PI) / 180;

function poseFor(id: string, role: string): Pose {
  const s = `${id} ${role}`.toLowerCase();
  if (/drum/.test(s))
    return {
      seated: true,
      hipL: [deg(-78), 0, deg(-12)],
      hipR: [deg(-78), 0, deg(12)],
      kneeL: deg(70),
      kneeR: deg(70),
      shL: [deg(-35), 0, deg(18)],
      shR: [deg(-35), 0, deg(-18)],
      elL: deg(-70),
      elR: deg(-70),
      spine: deg(6),
    };
  if (/string|cello|piano|seated/.test(s))
    return {
      seated: true,
      hipL: [deg(-85), 0, deg(-8)],
      hipR: [deg(-85), 0, deg(8)],
      kneeL: deg(85),
      kneeR: deg(85),
      shL: [deg(-30), 0, deg(12)],
      shR: [deg(-40), 0, deg(-15)],
      elL: deg(-80),
      elR: deg(-60),
      spine: deg(4),
    };
  if (/guitar/.test(s))
    return {
      sling: 'guitar',
      shL: [deg(-45), 0, deg(28)],
      shR: [deg(-12), 0, deg(-14)],
      elL: deg(-75),
      elR: deg(-70),
      hipL: [0, 0, deg(6)],
      hipR: [0, 0, deg(-6)],
      head: deg(6),
    };
  if (/bass/.test(s))
    return {
      sling: 'bass',
      shL: [deg(-45), 0, deg(30)],
      shR: [deg(-10), 0, deg(-14)],
      elL: deg(-70),
      elR: deg(-65),
      hipL: [0, 0, deg(7)],
      hipR: [0, 0, deg(-7)],
      head: deg(4),
    };
  if (/key/.test(s))
    return {
      shL: [deg(-40), 0, deg(14)],
      shR: [deg(-40), 0, deg(-14)],
      elL: deg(-55),
      elR: deg(-55),
      spine: deg(5),
      head: deg(14),
    };
  if (/dj/.test(s))
    return {
      shL: [deg(-30), 0, deg(16)],
      shR: [deg(-150), 0, deg(-30)],
      elL: deg(-60),
      elR: deg(-120),
      spine: deg(10),
      head: deg(18),
    };
  if (/perc/.test(s))
    return { shL: [deg(-30), 0, deg(10)], shR: [deg(-30), 0, deg(-10)], elL: deg(-70), elR: deg(-70), spine: deg(8) };
  if (/horn/.test(s))
    return { shL: [deg(-35), 0, deg(20)], shR: [deg(-35), 0, deg(-20)], elL: deg(-110), elR: deg(-110), head: deg(-4) };
  if (/conductor/.test(s))
    return { shL: [deg(-60), 0, deg(28)], shR: [deg(-110), 0, deg(-25)], elL: deg(-40), elR: deg(-30) };
  if (/dancer/.test(s))
    return {
      shL: [deg(-160), 0, deg(30)],
      shR: [deg(-20), 0, deg(-60)],
      elL: deg(-10),
      elR: deg(-20),
      hipL: [deg(-20), 0, deg(4)],
      kneeL: deg(30),
    };
  if (/singer|mc|speaker|actor|choir/.test(s))
    return { shL: [deg(-8), 0, deg(8)], shR: [deg(-40), 0, deg(-10)], elL: deg(-15), elR: deg(-100), head: deg(-3) };
  return { shL: [deg(-4), 0, deg(7)], shR: [deg(-4), 0, deg(-7)], elL: deg(-10), elR: deg(-10) };
}

/** segmento di arto: giunto sferico all'origine e tronco di cono verso -y */
function limb(m: M, parent: THREE.Object3D, len: number, r0: number, r1: number, mat: THREE.Material) {
  m.sphere(r0, mat, [0, 0, 0], [1, 1, 1], parent, 14);
  m.cone(r1, r0, len, mat, [0, -len / 2, 0], [0, 0, 0], 16, false, parent);
}

export const personModel: ModelFn = (m, x) => {
  const H = Math.max(1.2, Math.min(2.1, x.h));
  const role = x.o.person?.role ?? x.item?.person?.role ?? '';
  const pose = poseFor(x.id, role);
  const tech = x.id.startsWith('tech');
  const skin = m.m('mannequin');
  const shirt = m.m('cloth', tech ? '#3f4650' : shade(x.tint, -0.15));
  const pants = m.m('cloth', tech ? '#1f2328' : '#24262b');
  const shoe = m.m('rubber');
  const u = H / 1.75;
  const shin = 0.43 * u;
  const thigh = 0.44 * u;
  const footH = 0.07 * u;
  const hipY = pose.seated ? 0.6 * u : shin + thigh + footH;
  const torso = 0.52 * u;
  const pelvis = m.group([0, hipY, pose.seated ? 0.02 : 0]);
  // bacino
  m.sphere(0.15 * u, pants, [0, 0.02 * u, 0], [1.05, 0.75, 0.72], pelvis, 18);
  // gambe
  for (const side of [1, -1] as const) {
    const L = side === 1;
    const hip = m.group([side * 0.09 * u, -0.02 * u, 0], (L ? pose.hipL : pose.hipR) ?? [0, 0, 0], pelvis);
    limb(m, hip, thigh, 0.075 * u, 0.055 * u, pants);
    const knee = m.group([0, -thigh, 0], [(L ? pose.kneeL : pose.kneeR) ?? 0, 0, 0], hip);
    limb(m, knee, shin, 0.052 * u, 0.04 * u, pants);
    const ankle = m.group(
      [0, -shin, 0],
      [-((L ? pose.hipL : pose.hipR)?.[0] ?? 0) - ((L ? pose.kneeL : pose.kneeR) ?? 0), 0, 0],
      knee,
    );
    m.box(0.1 * u, footH, 0.26 * u, shoe, [0, -footH / 2, 0.06 * u], 0.03 * u, [0, 0, 0], ankle);
  }
  // busto: torace affusolato (vita stretta, spalle larghe)
  const spine = m.group([0, 0.06 * u, 0], [pose.spine ?? 0, 0, 0], pelvis);
  m.lathe(
    'torso',
    [
      [0, 0],
      [0.62, 0.02],
      [0.7, 0.18],
      [0.62, 0.4],
      [0.78, 0.68],
      [0.86, 0.86],
      [0.6, 0.98],
      [0.2, 1.0],
      [0, 1.0],
    ],
    shirt,
    [0, 0, 0],
    [0, 0, 0],
    [0.2 * u, torso, 0.13 * u],
    24,
    spine,
  );
  // collo e testa
  m.cyl(0.045 * u, 0.1 * u, skin, [0, torso + 0.03 * u, 0], [0, 0, 0], 12, spine);
  const head = m.group([0, torso + 0.08 * u, 0], [pose.head ?? 0, 0, 0], spine);
  m.sphere(0.095 * u, skin, [0, 0.12 * u, 0.008 * u], [0.92, 1.22, 1.02], head, 24);
  // mento e naso appena accennati: danno la direzione dello sguardo senza volto
  m.sphere(0.04 * u, skin, [0, 0.05 * u, 0.06 * u], [1.1, 0.8, 0.9], head, 12);
  m.sphere(0.012 * u, skin, [0, 0.12 * u, 0.098 * u], [0.8, 1.6, 1], head, 8);
  if (tech) {
    // cuffia intercom
    m.ring(0.1 * u, 0.008 * u, 'plastic', [0, 0.14 * u, 0.008 * u], [0, Math.PI / 2, 0], head);
    m.sphere(0.035 * u, 'plastic', [0.095 * u, 0.12 * u, 0.008 * u], [0.6, 1, 1], head, 12);
  }
  // braccia
  for (const side of [1, -1] as const) {
    const L = side === 1;
    const sh = m.group([side * 0.19 * u, torso * 0.86, 0], (L ? pose.shL : pose.shR) ?? [0, 0, 0], spine);
    limb(m, sh, 0.29 * u, 0.05 * u, 0.04 * u, shirt);
    const el = m.group([0, -0.29 * u, 0], [(L ? pose.elL : pose.elR) ?? 0, 0, 0], sh);
    limb(m, el, 0.25 * u, 0.038 * u, 0.03 * u, skin);
    m.sphere(0.045 * u, skin, [0, -0.29 * u, 0.005], [0.7, 1.15, 0.45], el, 12);
  }
  // strumento a tracolla, davanti al bacino, manico verso la mano sinistra (+x)
  if (pose.sling) {
    const g = m.group([0.02, 0.05 * u, 0.15 * u], [0.05, 0, deg(-62)], pelvis);
    const sub = m.group([0, -0.22, 0], [0, 0, 0], g);
    guitar(
      m,
      {
        glyph: pose.sling === 'bass' ? 'bass' : 'egtr',
        id: pose.sling === 'bass' ? 'bass-4' : 'gtr-electric',
        tint: x.tint,
      },
      sub,
    );
    // tracolla
    m.rod([-0.12, 0.05, 0.06], [0.16 * u, torso * 0.95 + 0.06 * u, -0.02], 0.012, 'fabric', spine);
  }
};
