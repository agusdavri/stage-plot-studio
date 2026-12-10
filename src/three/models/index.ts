/**
 * Scelta del modello 3D per un oggetto: simbolo della pianta (più specifico),
 * poi categoria, poi forma 3D del catalogo. Nessun campo nuovo nel modello dati.
 */
import type * as THREE from 'three';
import type { M } from '../kit/model';
import { consoleModel, monitorModel, paModel, signalModel } from './audio';
import { ampModel, electronicModel, fxModel, keysModel } from './backline';
import { drumkitModel, drumPartModel, percussionModel } from './drums';
import { flightCase, genericModel, rackCase } from './generic';
import { guitar, guitarModel, windModel } from './instruments';
import { micModel, standModel } from './mics';
import { personModel } from './people';
import { lightingGearModel, lightModel, motorModel, trussModel } from './rigging';
import { furnitureModel, riserModel, stairsModel } from './stage';
import type { ModelFn, ModelIn } from './types';
import { logisticsModel, powerModel, safetyModel, videoModel } from './venue';

const caseModel: ModelFn = (m, x) => flightCase(m, x.w, x.h, x.d);
const rackModel: ModelFn = (m, x) => rackCase(m, x.w, x.h, x.d);

function guitarFor(m: M, g: THREE.Object3D, tint: string) {
  guitar(m, { glyph: 'egtr', id: 'gtr-electric', tint }, g);
}

/** rastrelliera con chitarre appoggiate */
const guitarRackModel: ModelFn = (m, x) => {
  m.box(x.w, 0.05, x.d, 'blackMetal', [0, 0.025, 0], 0.006);
  m.box(x.w, 0.04, 0.06, 'blackMetal', [0, x.h * 0.8, -x.d * 0.35], 0.006);
  for (const s of [-1, 1]) m.box(0.04, x.h * 0.8, 0.04, 'blackMetal', [(s * x.w) / 2, x.h * 0.4, -x.d * 0.35], 0.006);
  const tints = [x.tint, '#1b1c1f', '#d7b07a', '#8a1c1c', '#e9e5da'];
  tints.forEach((tint, i) => {
    const g = m.group([-x.w / 2 + (x.w / tints.length) * (i + 0.5), 0.05, 0.02], [-0.25, Math.PI / 2, 0]);
    guitarFor(m, g, tint);
  });
};

const BY_GLYPH: Record<string, ModelFn> = {
  // persone
  person: personModel,
  tech: personModel,
  // batteria e percussioni
  drumkit: drumkitModel,
  edrum: drumkitModel,
  kick: drumPartModel,
  snare: drumPartModel,
  cymbal: drumPartModel,
  hihat: drumPartModel,
  gong: drumPartModel,
  conga: percussionModel,
  timpani: percussionModel,
  mallets: percussionModel,
  percset: percussionModel,
  cajon: percussionModel,
  // backline
  combo: ampModel,
  head: ampModel,
  cab: ampModel,
  leslie: ampModel,
  ampstand: ampModel,
  pedalboard: fxModel,
  floorfx: fxModel,
  grandpiano: keysModel,
  upright: keysModel,
  organ: keysModel,
  kbd2: keysModel,
  kbdstand: keysModel,
  keyboard: keysModel,
  accordion: keysModel,
  dj: electronicModel,
  turntable: electronicModel,
  laptop: electronicModel,
  pads: electronicModel,
  modular: electronicModel,
  // strumenti
  steel: guitarModel,
  gtrstand: guitarModel,
  banjo: guitarModel,
  violin: guitarModel,
  sitar: guitarModel,
  lute: guitarModel,
  sax: windModel,
  trumpet: windModel,
  trombone: windModel,
  horn: windModel,
  woodwind: windModel,
  harmonica: windModel,
  harp: windModel,
  bagpipe: windModel,
  // audio
  wedge: monitorModel,
  wedgeCoax: monitorModel,
  wedgeDual: monitorModel,
  fill: monitorModel,
  shaker: monitorModel,
  mixer: monitorModel,
  speaker: paModel,
  sub: paModel,
  linearray: paModel,
  console: consoleModel,
  di: signalModel,
  stagebox: signalModel,
  splitter: signalModel,
  bodypack: signalModel,
  iem: signalModel,
  rxHalf: signalModel,
  rxDual: signalModel,
  rxQuad: signalModel,
  iemTx: signalModel,
  iemTx2: signalModel,
  antDist: signalModel,
  combiner: signalModel,
  antenna: signalModel,
  antPaddle: signalModel,
  antFin: signalModel,
  antHelical: signalModel,
  antOmni: signalModel,
  wireless: signalModel,
  // luci e rigging
  truss: trussModel,
  motor: motorModel,
  par: lightModel,
  parled: lightModel,
  fresnel: lightModel,
  profile: lightModel,
  movinghead: lightModel,
  ledbar: lightModel,
  blinder: lightModel,
  strobe: lightModel,
  mirrorball: lightModel,
  haze: lightingGearModel,
  fan: lightingGearModel,
  lightdesk: lightingGearModel,
  tbar: lightingGearModel,
  // video
  ledwall: videoModel,
  monitor: videoModel,
  projector: videoModel,
  camera: videoModel,
  switcher: videoModel,
  // corrente, sicurezza, logistica
  power: powerModel,
  socket: powerModel,
  generator: powerModel,
  cableramp: powerModel,
  barrier: safetyModel,
  extinguisher: safetyModel,
  firstaid: safetyModel,
  exit: safetyModel,
  vehicle: logisticsModel,
  tent: logisticsModel,
  case: caseModel,
  rack: rackModel,
  // palco e arredi
  riser: riserModel,
  stairs: stairsModel,
  ramp: stairsModel,
  chair: furnitureModel,
  stool: furnitureModel,
  bench: furnitureModel,
  musicstand: furnitureModel,
  lectern: furnitureModel,
  sofa: furnitureModel,
  table: furnitureModel,
};

/** casi in cui la forma o la categoria vincono sul simbolo (stessa icona, oggetti diversi) */
function special(x: ModelIn): ModelFn | null {
  const shape = x.item?.shape;
  const cat = x.item?.cat;
  if (shape === 'mic') return micModel;
  if (shape === 'riser' && x.glyph !== 'stairs') return riserModel;
  if (shape === 'light') return lightModel;
  if (shape === 'truss') return trussModel;
  if (shape === 'guitar') return guitarModel;
  if (x.glyph === 'stool' && cat === 'drums') return drumPartModel;
  if (x.glyph === 'truss') return x.id === 'gtr-rack-5' ? guitarRackModel : caseModel;
  if (cat === 'stands') return standModel;
  if (x.glyph === 'ledbar') return cat === 'power' ? powerModel : safetyModel;
  if (x.glyph === 'stand') return cat === 'pa' ? paModel : lightingGearModel;
  if (x.glyph === 'device' && cat === 'lights') return caseModel;
  if (x.glyph === 'rack' && cat === 'pa') return paModel;
  if (x.glyph === 'screen' && cat === 'furniture') return furnitureModel;
  if (x.glyph === 'screen' && cat !== 'stage' && cat !== 'video') return videoModel;
  if (x.glyph === 'keyboard' && cat === 'guitars') return guitarModel;
  return null;
}

export function pickModel(x: ModelIn): ModelFn {
  const first = special(x);
  if (first) return first;
  const byGlyph = BY_GLYPH[x.glyph];
  if (byGlyph) return byGlyph;
  switch (x.item?.cat) {
    case 'drums':
      return drumPartModel;
    case 'percussion':
      return percussionModel;
    case 'furniture':
      return furnitureModel;
    case 'video':
    case 'stage':
      return x.item?.shape === 'screen' ? videoModel : genericModel;
    case 'power':
      return powerModel;
    case 'safety':
      return safetyModel;
    case 'logistics':
      return logisticsModel;
    case 'monitors':
      return monitorModel;
    case 'pa':
      return paModel;
    case 'signal':
    case 'wireless':
    case 'foh':
      return signalModel;
    case 'lights':
      return lightingGearModel;
  }
  return genericModel;
}

export type { ModelIn, ModelFn } from './types';
