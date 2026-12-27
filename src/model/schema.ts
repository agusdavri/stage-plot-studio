import { z } from 'zod';

/**
 * Schema del formato di progetto StageIO / Stage Plot Studio.
 * Unità: metri, gradi, watt, chilogrammi.
 * Coordinate pianta: x verso destra (lato palco sinistro→destro visto dal pubblico),
 * y verso il pubblico (0 = fondo palco, depth = bordo palco). z = quota da piano palco.
 */
export const SCHEMA_VERSION = 1;
export const FORMAT_ID = 'spstudio';

export const LayerIdSchema = z.enum([
  'stage',
  'audio',
  'lights',
  'video',
  'backline',
  'safety',
  'power',
  'cables',
  'notes',
]);
export type LayerId = z.infer<typeof LayerIdSchema>;
export const LAYER_IDS: LayerId[] = LayerIdSchema.options;

export const LayerSchema = z.object({
  id: LayerIdSchema,
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
});

export const PersonSchema = z.object({
  name: z.string().default(''),
  role: z.string().default(''),
  instrument: z.string().default(''),
  notes: z.string().default(''),
});

export const ObjectKindSchema = z.enum(['item', 'text', 'arrow', 'dimension', 'callout', 'cable', 'legend']);
export type ObjectKind = z.infer<typeof ObjectKindSchema>;

export const PointSchema = z.object({ x: z.number(), y: z.number() });
export type Point = z.infer<typeof PointSchema>;

export const SceneObjectSchema = z.object({
  id: z.string(),
  kind: ObjectKindSchema.default('item'),
  /** id elemento di libreria (o "custom:<id>") */
  type: z.string(),
  label: z.string().default(''),
  x: z.number(),
  y: z.number(),
  /** quota della base rispetto al piano palco (m) */
  z: z.number().default(0),
  w: z.number().positive(),
  d: z.number().positive(),
  h: z.number().nonnegative(),
  rotation: z.number().default(0),
  layer: LayerIdSchema,
  locked: z.boolean().default(false),
  hidden: z.boolean().default(false),
  groupId: z.string().optional(),
  color: z.string().optional(),
  /** punti relativi (frecce, quote, cavi) in coordinate assolute pianta */
  points: z.array(PointSchema).optional(),
  text: z.string().optional(),
  fontSize: z.number().optional(),
  person: PersonSchema.optional(),
  /** strumenti: chi lo suona (vista 3D). Stesso nome = stessa persona, "-" = nessuno, vuoto = automatico */
  performer: z.string().optional(),
  /** dati tecnici */
  model: z.string().optional(),
  mixNumber: z.string().optional(),
  powerW: z.number().nonnegative().optional(),
  weightKg: z.number().nonnegative().optional(),
  phase: z.enum(['auto', 'L1', 'L2', 'L3']).optional(),
  owned: z.enum(['own', 'rental', 'venue']).optional(),
  notes: z.string().optional(),
  /** per i cavi: tipo */
  cableType: z.string().optional(),
});
export type SceneObject = z.infer<typeof SceneObjectSchema>;

export const PatchRefSchema = z.object({
  stageboxId: z.string().default(''),
  port: z.number().int().nonnegative().default(0),
});

export const ChannelSchema = z.object({
  id: z.string(),
  name: z.string().default(''),
  source: z.string().default(''),
  mic: z.string().default(''),
  stand: z.string().default(''),
  phantom: z.boolean().default(false),
  pad: z.boolean().default(false),
  hpf: z.number().nonnegative().default(0),
  polarity: z.boolean().default(false),
  gain: z.string().default(''),
  insert: z.string().default(''),
  group: z.string().default(''),
  monitorMixes: z.array(z.string()).default([]),
  patch: PatchRefSchema.default({ stageboxId: '', port: 0 }),
  consoleInput: z.number().int().nonnegative().default(0),
  color: z.string().default(''),
  notes: z.string().default(''),
  objectId: z.string().optional(),
  stereoLink: z.boolean().default(false),
  wireless: z.boolean().default(false),
});
export type Channel = z.infer<typeof ChannelSchema>;

export const OutputKindSchema = z.enum([
  'wedge',
  'iem',
  'sidefill',
  'drumfill',
  'aux',
  'matrix',
  'paL',
  'paR',
  'sub',
  'frontfill',
  'outfill',
  'delay',
  'rec',
  'stream',
]);
export type OutputKind = z.infer<typeof OutputKindSchema>;

export const MixContentSchema = z.object({
  channelId: z.string(),
  level: z.enum(['+', '++', '+++', '-', 'ref']).default('+'),
});

export const OutputSchema = z.object({
  id: z.string(),
  kind: OutputKindSchema,
  name: z.string().default(''),
  destination: z.string().default(''),
  stereo: z.boolean().default(false),
  patch: PatchRefSchema.default({ stageboxId: '', port: 0 }),
  consoleOut: z.string().default(''),
  /** musicista (oggetto) che ascolta questo mix */
  listenerId: z.string().optional(),
  /** oggetti (spie/IEM) collegati */
  objectIds: z.array(z.string()).default([]),
  requests: z.string().default(''),
  standardRequests: z.array(z.string()).default([]),
  content: z.array(MixContentSchema).default([]),
  notes: z.string().default(''),
});
export type Output = z.infer<typeof OutputSchema>;

export const StageboxSchema = z.object({
  id: z.string(),
  name: z.string(),
  inputs: z.number().int().nonnegative(),
  outputs: z.number().int().nonnegative(),
  location: z.string().default(''),
  objectId: z.string().optional(),
  kind: z.enum(['stagebox', 'subsnake', 'splitter', 'console', 'multicore']).default('stagebox'),
});
export type Stagebox = z.infer<typeof StageboxSchema>;

export const StageShapeSchema = z.enum(['rect', 'L', 'modular', 'semicircle', 'thrust']);
export type StageShape = z.infer<typeof StageShapeSchema>;

export const StageSchema = z.object({
  shape: StageShapeSchema.default('rect'),
  width: z.number().positive(),
  depth: z.number().positive(),
  height: z.number().nonnegative(),
  /** larghezza quinte per lato */
  wings: z.number().nonnegative().default(0),
  backdrop: z.boolean().default(true),
  proscenium: z.number().nonnegative().default(0),
  pit: z.number().nonnegative().default(0),
  stairs: z.enum(['none', 'left', 'right', 'both']).default('left'),
  ramp: z.boolean().default(false),
  /** L: dimensioni dell'intaglio */
  cutWidth: z.number().nonnegative().default(3),
  cutDepth: z.number().nonnegative().default(3),
  cutSide: z.enum(['left', 'right']).default('right'),
  /** passerella */
  thrustWidth: z.number().nonnegative().default(2),
  thrustLength: z.number().nonnegative().default(4),
  /** pedana modulare */
  moduleW: z.number().positive().default(2),
  moduleD: z.number().positive().default(1),
  /** distanza FOH dal bordo palco (m) */
  fohDistance: z.number().nonnegative().default(20),
  color: z.string().default(''),
});
export type Stage = z.infer<typeof StageSchema>;

export const GridSchema = z.object({
  size: z.number().positive().default(0.5),
  snap: z.boolean().default(true),
  visible: z.boolean().default(true),
  guides: z.boolean().default(true),
});

export const CameraViewSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  target: z.tuple([z.number(), z.number(), z.number()]),
  fov: z.number().default(50),
  ortho: z.boolean().default(false),
});
export type CameraView = z.infer<typeof CameraViewSchema>;

/** esito del line check di un canale o di un'uscita (chiave: id) */
export const LineCheckEntrySchema = z.object({
  status: z.enum(['todo', 'ok', 'problem']).default('todo'),
  note: z.string().default(''),
});
export type LineCheckEntry = z.infer<typeof LineCheckEntrySchema>;

/** planimetria di sfondo: immagine in scala, x/y = centro (m), w = larghezza reale (m) */
export const UnderlaySchema = z.object({
  /** solo immagini incorporate: aprire un file non deve mai scaricare nulla da fuori */
  src: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
  ratio: z.number().positive(),
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  opacity: z.number().min(0).max(1).default(0.5),
  visible: z.boolean().default(true),
});
export type Underlay = z.infer<typeof UnderlaySchema>;

export const SceneKindSchema = z.enum(['main', 'second', 'side', 'foh', 'video', 'backline', 'other']);

export const SceneSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: SceneKindSchema.default('main'),
  stage: StageSchema,
  grid: GridSchema.default({}),
  layers: z.array(LayerSchema),
  objects: z.array(SceneObjectSchema).default([]),
  channels: z.array(ChannelSchema).default([]),
  outputs: z.array(OutputSchema).default([]),
  stageboxes: z.array(StageboxSchema).default([]),
  views: z.array(CameraViewSchema).default([]),
  lineCheck: z.record(z.string(), LineCheckEntrySchema).optional(),
  underlay: UnderlaySchema.optional(),
  notes: z.string().default(''),
});
export type Scene = z.infer<typeof SceneSchema>;

export const ContactSchema = z.object({
  role: z.string().default(''),
  name: z.string().default(''),
  phone: z.string().default(''),
  email: z.string().default(''),
});

export const RevisionSchema = z.object({
  version: z.string(),
  date: z.string(),
  author: z.string().default(''),
  note: z.string().default(''),
});

export const MetaSchema = z.object({
  title: z.string().default(''),
  artist: z.string().default(''),
  event: z.string().default(''),
  date: z.string().default(''),
  venue: z.string().default(''),
  city: z.string().default(''),
  organizer: z.string().default(''),
  contacts: z.array(ContactSchema).default([]),
  schedule: z
    .object({
      getIn: z.string().default(''),
      soundcheck: z.string().default(''),
      doors: z.string().default(''),
      show: z.string().default(''),
      curfew: z.string().default(''),
      getOut: z.string().default(''),
    })
    .default({}),
  docVersion: z.string().default('1.0'),
  revisions: z.array(RevisionSchema).default([]),
  notes: z.string().default(''),
  logo: z.string().optional(),
});
export type Meta = z.infer<typeof MetaSchema>;

export const RiderSchema = z.object({
  pa: z.string().default(''),
  foh: z.string().default(''),
  monitors: z.string().default(''),
  lights: z.string().default(''),
  video: z.string().default(''),
  backline: z.string().default(''),
  power: z.string().default(''),
  hospitality: z.string().default(''),
  safety: z.string().default(''),
  setupMinutes: z.number().nonnegative().default(60),
  teardownMinutes: z.number().nonnegative().default(45),
  soundcheckMinutes: z.number().nonnegative().default(45),
  voltage: z.number().positive().default(230),
  powerFactor: z.number().positive().max(1).default(0.9),
  crew: z.string().default(''),
});
export type Rider = z.infer<typeof RiderSchema>;

export const CustomItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().default('custom'),
  w: z.number().positive(),
  d: z.number().positive(),
  h: z.number().nonnegative(),
  glyph: z.string().default('box'),
  color: z.string().default('#6b7280'),
  layer: LayerIdSchema.default('backline'),
  powerW: z.number().nonnegative().default(0),
  weightKg: z.number().nonnegative().default(0),
  notes: z.string().default(''),
});
export type CustomItem = z.infer<typeof CustomItemSchema>;

/** aspetto delle etichette degli oggetti nella pianta (vale anche per PNG, SVG e PDF) */
export const LabelSettingsSchema = z.object({
  /** mostra le etichette degli oggetti */
  show: z.boolean().default(true),
  /** moltiplicatore della dimensione (0,6–2) */
  scale: z.number().min(0.4).max(3).default(1),
  /** riquadro dietro il testo */
  box: z.boolean().default(false),
  font: z.enum(['sans', 'serif', 'mono']).default('sans'),
  /** sotto il simbolo, a lato, oppure numeri sul disegno con la legenda accanto al palco */
  layout: z.enum(['below', 'side', 'numbers']).default('below'),
});
export type LabelSettings = z.infer<typeof LabelSettingsSchema>;

const BoolMapSchema = z.record(z.string(), z.boolean());

/**
 * ultime opzioni di esportazione scelte per questo progetto: tutte facoltative, così i file
 * vecchi si aprono uguali e le voci mancanti prendono le ultime usate nel browser o i predefiniti
 */
export const ExportSettingsSchema = z.object({
  pdf: z
    .object({
      format: z.enum(['a4', 'a3']).optional(),
      orientation: z.enum(['landscape', 'portrait']).optional(),
      allScenes: z.boolean().optional(),
      sections: BoolMapSchema.optional(),
      layers: BoolMapSchema.optional(),
    })
    .optional(),
  image: z
    .object({
      view: z.enum(['plan', 'front', 'side']).optional(),
      theme: z.enum(['light', 'dark']).optional(),
      scale: z.number().positive().optional(),
      margin: z.number().nonnegative().optional(),
      labels: z.boolean().optional(),
      grid: z.boolean().optional(),
      dimensions: z.boolean().optional(),
      layers: BoolMapSchema.optional(),
    })
    .optional(),
  preset3d: z.string().optional(),
});
export type ExportSettings = z.infer<typeof ExportSettingsSchema>;

export const SettingsSchema = z.object({
  labels: LabelSettingsSchema.default({}),
  export: ExportSettingsSchema.optional(),
  scribbleMax: z.number().int().positive().default(8),
  consoleModel: z.string().default('generic'),
  temperatureC: z.number().default(20),
  units: z.enum(['m', 'ft']).default('m'),
});

export const ProjectSchema = z.object({
  format: z.literal(FORMAT_ID),
  schemaVersion: z.number().int(),
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  meta: MetaSchema,
  settings: SettingsSchema.default({}),
  scenes: z.array(SceneSchema).min(1),
  activeSceneId: z.string(),
  rider: RiderSchema.default({}),
  customItems: z.array(CustomItemSchema).default([]),
  checklists: z
    .object({
      load: z.array(z.object({ text: z.string(), done: z.boolean().default(false) })).default([]),
      setup: z.array(z.object({ text: z.string(), done: z.boolean().default(false) })).default([]),
      soundcheck: z.array(z.object({ text: z.string(), done: z.boolean().default(false) })).default([]),
    })
    .default({}),
});
export type Project = z.infer<typeof ProjectSchema>;
export type ProjectInput = z.input<typeof ProjectSchema>;
export type ChecklistKey = 'load' | 'setup' | 'soundcheck';
