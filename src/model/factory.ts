import {
  FORMAT_ID,
  LAYER_IDS,
  SCHEMA_VERSION,
  type Channel,
  type LayerId,
  type Output,
  type OutputKind,
  type Project,
  type Scene,
  type SceneObject,
  type Stage,
  type Stagebox,
} from './schema';

let counter = 0;
/** id brevi, unici nella sessione e praticamente unici tra sessioni */
export function uid(prefix = ''): string {
  counter = (counter + 1) % 1679616;
  const rnd = Math.floor(Math.random() * 1679616)
    .toString(36)
    .padStart(4, '0');
  return prefix + Date.now().toString(36).slice(-5) + counter.toString(36).padStart(2, '0') + rnd;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function defaultStage(partial: Partial<Stage> = {}): Stage {
  return {
    shape: 'rect',
    width: 10,
    depth: 6,
    height: 1,
    wings: 1.5,
    backdrop: true,
    proscenium: 0,
    pit: 0,
    stairs: 'left',
    ramp: false,
    cutWidth: 3,
    cutDepth: 3,
    cutSide: 'right',
    thrustWidth: 2,
    thrustLength: 4,
    moduleW: 2,
    moduleD: 1,
    fohDistance: 20,
    color: '',
    ...partial,
  };
}

export function createScene(name: string, partial: Partial<Scene> = {}): Scene {
  return {
    id: uid('s'),
    name,
    kind: 'main',
    stage: defaultStage(),
    grid: { size: 0.5, snap: true, visible: true, guides: true },
    layers: LAYER_IDS.map((id: LayerId) => ({ id, visible: true, locked: false })),
    objects: [],
    channels: [],
    outputs: [],
    stageboxes: [],
    views: [],
    notes: '',
    ...partial,
  };
}

export function createProject(title = 'Nuovo progetto'): Project {
  const scene = createScene('Palco principale');
  const t = nowIso();
  return {
    format: FORMAT_ID,
    schemaVersion: SCHEMA_VERSION,
    id: uid('p'),
    createdAt: t,
    updatedAt: t,
    meta: {
      title,
      artist: '',
      event: '',
      date: '',
      venue: '',
      city: '',
      organizer: '',
      contacts: [],
      schedule: { getIn: '', soundcheck: '', doors: '', show: '', curfew: '', getOut: '' },
      docVersion: '1.0',
      revisions: [],
      notes: '',
    },
    settings: {
      labels: { show: true, scale: 1, box: false, font: 'sans', layout: 'below' },
      scribbleMax: 8,
      consoleModel: 'generic',
      temperatureC: 20,
      units: 'm',
    },
    scenes: [scene],
    activeSceneId: scene.id,
    rider: {
      pa: '',
      foh: '',
      monitors: '',
      lights: '',
      video: '',
      backline: '',
      power: '',
      hospitality: '',
      safety: '',
      setupMinutes: 60,
      teardownMinutes: 45,
      soundcheckMinutes: 45,
      voltage: 230,
      powerFactor: 0.9,
      crew: '',
    },
    customItems: [],
    checklists: { load: [], setup: [], soundcheck: [] },
  };
}

export function createChannel(partial: Partial<Channel> = {}): Channel {
  return {
    id: uid('c'),
    name: '',
    source: '',
    mic: '',
    stand: '',
    phantom: false,
    pad: false,
    hpf: 0,
    polarity: false,
    gain: '',
    insert: '',
    group: '',
    monitorMixes: [],
    patch: { stageboxId: '', port: 0 },
    consoleInput: 0,
    color: '',
    notes: '',
    stereoLink: false,
    wireless: false,
    ...partial,
  };
}

export function createOutput(kind: OutputKind, partial: Partial<Output> = {}): Output {
  return {
    id: uid('o'),
    kind,
    name: '',
    destination: '',
    stereo: kind === 'iem' || kind === 'rec' || kind === 'stream',
    patch: { stageboxId: '', port: 0 },
    consoleOut: '',
    objectIds: [],
    requests: '',
    standardRequests: [],
    content: [],
    notes: '',
    ...partial,
  };
}

export function createStagebox(name: string, inputs = 16, outputs = 8, partial: Partial<Stagebox> = {}): Stagebox {
  return { id: uid('b'), name, inputs, outputs, location: '', kind: 'stagebox', ...partial };
}

export function createObject(partial: Partial<SceneObject> & Pick<SceneObject, 'type'>): SceneObject {
  return {
    id: uid('e'),
    kind: 'item',
    label: '',
    x: 0,
    y: 0,
    z: 0,
    w: 0.5,
    d: 0.5,
    h: 0.5,
    rotation: 0,
    layer: 'backline',
    locked: false,
    hidden: false,
    ...partial,
  };
}
