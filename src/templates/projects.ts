/**
 * Progetto d'esempio e template. Tutti i nomi, luoghi e contatti sono fittizi.
 */
import { getItem } from '../library/items';
import { createOutput, createProject, createScene, createStagebox, defaultStage } from '../model/factory';
import { addItem, autoPatch } from '../model/ops';
import type { Output, Project, Scene, SceneObject } from '../model/schema';

type PlaceOpts = {
  rot?: number;
  label?: string;
  name?: string;
  instrument?: string;
  gen?: boolean;
  z?: number;
  owned?: 'own' | 'rental' | 'venue';
  w?: number;
  d?: number;
  text?: string;
};

function place(s: Scene, id: string, x: number, y: number, o: PlaceOpts = {}): SceneObject {
  const item = getItem(id);
  if (!item) throw new Error('Elemento di libreria mancante: ' + id);
  const r = addItem(s, item, x, y, o.gen !== false);
  const obj = r.object;
  if (o.rot) obj.rotation = o.rot;
  if (o.label) obj.label = o.label;
  if (o.z !== undefined) obj.z = o.z;
  if (o.owned) obj.owned = o.owned;
  if (o.w) obj.w = o.w;
  if (o.d) obj.d = o.d;
  if (o.text !== undefined) obj.text = o.text;
  if (obj.person && (o.name || o.instrument)) {
    obj.person.name = o.name ?? '';
    if (o.instrument) obj.person.instrument = o.instrument;
  }
  if (obj.points && (o.w || o.rot)) {
    // ricalcola punti di frecce/quote/cavi in base a larghezza e rotazione
    const len = o.w ?? item.w;
    const a = ((o.rot ?? 0) * Math.PI) / 180;
    obj.points = [
      { x: x - (Math.cos(a) * len) / 2, y: y - (Math.sin(a) * len) / 2 },
      { x: x + (Math.cos(a) * len) / 2, y: y + (Math.sin(a) * len) / 2 },
    ];
    obj.rotation = 0;
  }
  return obj;
}

function outputOf(s: Scene, obj: SceneObject): Output | undefined {
  return s.outputs.find((o) => o.objectIds.includes(obj.id));
}

function chIds(s: Scene, names: string[]): string[] {
  return names.map((n) => s.channels.find((c) => c.name === n)?.id).filter(Boolean) as string[];
}

function mix(
  s: Scene,
  wedge: SceneObject,
  listener: SceneObject,
  name: string,
  std: string[],
  content: [string, '+' | '++' | '+++' | '-' | 'ref'][],
  requests = '',
) {
  const out = outputOf(s, wedge);
  if (!out) return;
  out.name = name;
  wedge.mixNumber = /\d+/.exec(name)?.[0] ?? name;
  out.listenerId = listener.id;
  out.standardRequests = std;
  out.requests = requests;
  out.content = content.flatMap(([n, level]) => chIds(s, [n]).map((channelId) => ({ channelId, level })));
  for (const cid of out.content.map((c) => c.channelId)) {
    const ch = s.channels.find((c) => c.id === cid)!;
    if (!ch.monitorMixes.includes(out.id)) ch.monitorMixes.push(out.id);
  }
}

function addStagebox(s: Scene, x: number, y: number, inputs = 32, outputs = 16, name = 'Stagebox 1'): void {
  const id = inputs <= 8 ? 'stagebox-8' : inputs <= 16 ? 'stagebox-16' : inputs <= 32 ? 'stagebox-32' : 'stagebox-48';
  const o = place(s, id, x, y, { label: name });
  s.stageboxes.push(createStagebox(name, inputs, outputs, { objectId: o.id, location: 'Palco' }));
}

function patchOutputs(s: Scene) {
  // ordina le uscite per numero di mix ("Mix 3 · …"), le altre in coda
  const num = (n: string) => Number(/^Mix (\d+)/.exec(n)?.[1] ?? 999);
  s.outputs.sort((a, b) => num(a.name) - num(b.name));
  const box = s.stageboxes[0];
  if (!box) return;
  let p = 1;
  for (const o of s.outputs) {
    if (p > box.outputs) break;
    o.patch = { stageboxId: box.id, port: p };
    o.consoleOut = `Mix ${p}`;
    p += o.stereo ? 2 : 1;
  }
}

function baseMeta(p: Project, title: string, artist: string) {
  p.meta.title = title;
  p.meta.artist = artist;
  p.meta.event = 'Concerto (esempio)';
  p.meta.date = '2027-06-21';
  p.meta.venue = 'Teatro Esempio';
  p.meta.city = 'Città Esempio';
  p.meta.organizer = 'Associazione Esempio';
  p.meta.contacts = [
    { role: 'Tour manager', name: 'Nome Cognome', phone: '+39 000 000 0000', email: 'tour@example.com' },
    { role: 'Fonico FOH', name: 'Nome Cognome', phone: '+39 000 000 0001', email: 'foh@example.com' },
    { role: 'Tecnico monitor', name: 'Nome Cognome', phone: '+39 000 000 0002', email: 'monitor@example.com' },
  ];
  p.meta.schedule = {
    getIn: '14:00',
    soundcheck: '17:00',
    doors: '20:30',
    show: '21:30',
    curfew: '23:30',
    getOut: '00:30',
  };
  p.meta.revisions = [{ version: '1.0', date: '2027-05-01', author: 'Produzione', note: 'Prima emissione' }];
}

function stdChecklists(p: Project) {
  p.checklists.load = [
    'Flight case backline numerati',
    'Rack monitor e IEM',
    'Multicore e sub-snake',
    'Cavi XLR (vedi lista cavi)',
    'Aste e microfoni',
    'Ricambi: corde, bacchette, pile 9V/AA',
    'Gaffer e nastro colorato',
  ].map((text) => ({ text, done: false }));
  p.checklists.setup = [
    'Verifica corrente e terra sul palco',
    'Posizionamento pedane',
    'Backline in posizione (vedi pianta)',
    'Stagebox e patch secondo input list',
    'Spie e IEM collegati ai mix',
    'Line check ingresso per ingresso',
    'Controllo frequenze wireless',
  ].map((text) => ({ text, done: false }));
  p.checklists.soundcheck = [
    'Line check completo',
    'Gain e HPF per canale',
    'Mix monitor per musicista',
    'Feedback check spie',
    'Canzone completa con la band',
    'Salvare la scena della console',
    'Registrazione di prova',
  ].map((text) => ({ text, done: false }));
}

function rider(p: Project, kind: 'band' | 'small' | 'dj' | 'classical' | 'festival') {
  const r = p.rider;
  r.pa =
    kind === 'small' || kind === 'classical'
      ? 'Impianto di qualità professionale adeguato alla sala, in grado di erogare 100 dB(A) al FOH senza distorsione. Front fill se le prime file sono sotto la linea di copertura.'
      : 'Line array professionale (marchi primari) con sub, in grado di erogare 105 dB(A) costanti al FOH, copertura uniforme ±3 dB. Front fill e out fill dove necessario. Delay per sale/aree profonde.';
  r.foh =
    'Console digitale con almeno 48 ingressi (preferite: serie professionali correnti), posizionata al centro, a 2/3 della profondità della sala, non sotto balconate.';
  r.monitors =
    kind === 'dj'
      ? 'Due monitor da booth (12") alimentati, con controllo di volume in consolle.'
      : 'Console monitor dedicata (oppure mix dal FOH per formazioni ridotte). Spie 12"/15" coassiali come da pianta, side-fill stereo e drum fill. IEM come da output list.';
  r.lights =
    'Disegno luci di base con wash frontali caldi, controluce colorati, almeno 8 teste mobili wash, hazer. Operatore luci locale.';
  r.video =
    kind === 'festival' || kind === 'dj'
      ? 'LED wall di fondale (passo ≤ 3,9 mm) con processore, ingresso HDMI/SDI dalla regia.'
      : 'Non richiesto.';
  r.backline = 'Vedi distinta materiali: backline proprio salvo diversa indicazione.';
  r.power = 'Linea dedicata audio separata dalle luci, con terra comune. Quadro CEE trifase al palco.';
  r.hospitality = 'Camerino riscaldato con specchio, acqua naturale, asciugamani puliti per ciascun musicista.';
  r.safety = 'Palco con parapetti sui lati non utilizzati, scale illuminate, estintori in vista, vie di fuga libere.';
  r.crew =
    kind === 'dj'
      ? '1 tecnico locale'
      : '1 fonico FOH locale, 1 tecnico palco, 1 tecnico luci, 2 facchini per carico/scarico';
  r.setupMinutes = kind === 'festival' ? 30 : kind === 'dj' ? 30 : 90;
  r.soundcheckMinutes = kind === 'festival' ? 20 : 60;
  r.teardownMinutes = kind === 'festival' ? 20 : 45;
}

// ------------------------------------------------------------------ ROCK BAND

function buildRock(s: Scene, full: boolean) {
  s.stage = defaultStage({ width: 12, depth: 7, height: 1.2, wings: 2, stairs: 'both', proscenium: 0.6 });
  // batteria
  place(s, 'riser-drum-rolling', 0, 1.8, { gen: false });
  const kit = place(s, 'drumkit-5', 0, 1.8);
  const drummer = place(s, 'person-drummer', 0, 1.05, { name: 'Batteria', instrument: 'Batteria' });
  const dfill = place(s, 'drumfill', 1.65, 1.1);
  place(s, 'drum-carpet', 0, 1.8, { gen: false });
  // basso (SR = sinistra della pianta)
  place(s, 'bass-stack', -3.2, 1.5);
  const bass = place(s, 'person-bassist', -3.2, 3.9, { name: 'Basso', instrument: 'Basso el.' });
  place(s, 'vox-back', -3.2, 4.6);
  const wBass = place(s, 'wedge-12', -3.2, 5.7);
  // chitarra (SL)
  place(s, 'gtr-stack', 3.2, 1.5);
  const gtr = place(s, 'person-guitarist', 3.2, 3.9, { name: 'Chitarra', instrument: 'Chitarra el.' });
  place(s, 'vox-back', 3.2, 4.6);
  place(s, 'pedalboard-m', 3.2, 4.35, { gen: false });
  const wGtr = place(s, 'wedge-12', 3.2, 5.7);
  // tastiere (SL fondo)
  place(s, 'riser-2x2-40', 4.6, 2.2, { gen: false });
  place(s, 'kbd-setup-2', 4.6, 2.5, { rot: -20 });
  const keys = place(s, 'person-keyboardist', 4.6, 1.75, { name: 'Tastiere', instrument: 'Tastiere' });
  const iemKeys = place(s, 'iem-pack', 5.4, 1.6);
  // voce
  const singer = place(s, 'person-singer', 0, 4.6, { name: 'Voce', instrument: 'Voce' });
  place(s, 'vox-lead', 0, 5.1);
  const wVox = place(s, 'wedge-pair', 0, 6.3);
  // side fill
  const sfl = place(s, 'sidefill-l', -6.6, 4.2);
  place(s, 'sidefill-r', 6.6, 4.2, { gen: false });
  const sfOut = outputOf(s, sfl)!;
  sfOut.name = 'Side fill L/R';
  sfOut.stereo = true;
  sfl.mixNumber = 'Side fill L/R';
  sfOut.objectIds.push(s.objects[s.objects.length - 1].id);
  s.objects[s.objects.length - 1].mixNumber = 'Side fill L/R';
  // stagebox, corrente, servizi
  addStagebox(s, -5.4, 0.7, 32, 16);
  place(s, 'distro-63', 6.2, 0.5, { gen: false });
  place(s, 'distro-audio', -6.4, 0.5, { gen: false });
  place(s, 'water-towels', -1.8, 0.6, { gen: false });
  place(s, 'gtr-tech-station', 6.4, 2.4, { gen: false, rot: 90 });
  place(s, 'monitor-world', -7.6, 2.4, { gen: false });
  place(s, 'monitor-console', -7.6, 2.4, { rot: 90, gen: false });
  // mix
  mix(
    s,
    wVox,
    singer,
    'Mix 1 · Voce',
    ['own_voice', 'guitars', 'keys'],
    [
      ['Lead Vx', '+++'],
      ['Gtr', '+'],
      ['Keys1 L', '+'],
      ['Keys1 R', '+'],
    ],
    'Molto pulito, poca batteria.',
  );
  mix(
    s,
    wGtr,
    gtr,
    'Mix 2 · Chitarra',
    ['own_voice', 'kick', 'snare', 'lead_vox'],
    [
      ['Gtr', '++'],
      ['Lead Vx', '++'],
      ['Kick In', '+'],
      ['Snare T', '+'],
      ['BV', '++'],
    ],
  );
  mix(
    s,
    wBass,
    bass,
    'Mix 3 · Basso',
    ['own_voice', 'kick', 'lead_vox'],
    [
      ['Kick In', '++'],
      ['Bass DI', '++'],
      ['Lead Vx', '+'],
      ['BV', '++'],
    ],
  );
  mix(
    s,
    dfill,
    drummer,
    'Mix 4 · Drum fill',
    ['kick', 'bass', 'click'],
    [
      ['Kick In', '+++'],
      ['Snare T', '+'],
      ['Bass DI', '++'],
      ['Lead Vx', '+'],
    ],
  );
  mix(
    s,
    iemKeys,
    keys,
    'IEM 1 · Tastiere',
    ['own_voice', 'click', 'little_of_all'],
    [
      ['Keys1 L', '++'],
      ['Keys1 R', '++'],
      ['Keys2 L', '++'],
      ['Keys2 R', '++'],
      ['Lead Vx', '+'],
      ['Kick In', '+'],
    ],
  );
  mix(
    s,
    sfl,
    singer,
    'Side fill L/R',
    ['little_of_all'],
    [
      ['Lead Vx', '+'],
      ['Gtr', '+'],
      ['Kick In', '+'],
    ],
  );
  void kit;
  if (full) {
    place(s, 'playback-rig', -1.9, 1.2);
    place(s, 'ambient-pair', 0, 6.85);
    // PA, luci, video, annotazioni
    place(s, 'la-hang-8', -7.4, 6.5, { label: 'PA L', gen: false });
    place(s, 'la-hang-8', 7.4, 6.5, { label: 'PA R', gen: false });
    place(s, 'sub-218', -2.2, 7.7, { gen: false });
    place(s, 'sub-218', 2.2, 7.7, { gen: false });
    place(s, 'frontfill', -1, 7.25, { gen: false });
    place(s, 'frontfill', 1, 7.25, { gen: false });
    place(s, 'truss-run-12m', 0, 0.6, { gen: false, z: 7 });
    place(s, 'truss-run-12m', 0, 5.2, { gen: false, z: 7 });
    for (const x of [-4.5, -1.5, 1.5, 4.5]) place(s, 'light-mh-wash', x, 0.6, { gen: false, z: 6.5 });
    for (const x of [-5, -2.5, 0, 2.5, 5]) place(s, 'light-mh-spot', x, 5.2, { gen: false, z: 6.5 });
    place(s, 'ledwall-6x3.5', 0, 0.25, { gen: false, z: 1.5 });
    place(s, 'hazer', -6.2, 1.4, { gen: false });
    place(s, 'note-callout', -8.6, 5.9, { gen: false, text: 'Pedana batteria\n2,4×2,4 h40 su ruote', w: 3.2, d: 0.9 });
    const callout = s.objects[s.objects.length - 1];
    callout.x = -3.4;
    callout.y = 0.25;
    callout.points = [{ x: -1.1, y: 1.0 }];
    place(s, 'cable-power32', 0, 0, { gen: false });
    const cable = s.objects[s.objects.length - 1];
    cable.points = [
      { x: 6.2, y: 0.5 },
      { x: 6.2, y: 2.2 },
      { x: 4.6, y: 2.2 },
    ];
    cable.label = 'Corrente tastiere';
    place(s, 'note-legend', 10.6, 2.6, { gen: false, w: 5.2, d: 4 });
  }
  autoPatch(s);
  patchOutputs(s);
}

// ------------------------------------------------------------------ altri template

function buildJazz(s: Scene) {
  s.stage = defaultStage({ width: 8, depth: 5, height: 0.6, wings: 1, stairs: 'left' });
  const pno = place(s, 'grand-baby', -2.4, 2.2, { rot: -15 });
  pno.owned = 'venue';
  const pianist = place(s, 'person-keyboardist', -2.1, 3.4, { name: 'Pianoforte', instrument: 'Pianoforte' });
  place(s, 'piano-bench', -2.1, 3.15, { gen: false });
  place(s, 'double-bass', 0, 2.2);
  const bassist = place(s, 'person-bassist', 0, 2.7, { name: 'Contrabbasso', instrument: 'Contrabbasso' });
  place(s, 'bass-combo', 0.6, 1.3, { gen: false });
  place(s, 'drumkit-jazz', 2.5, 2);
  const drummer = place(s, 'person-drummer', 2.5, 1.35, { name: 'Batteria', instrument: 'Batteria' });
  place(s, 'vox-talkback', -0.9, 4.2, { label: 'Annunci' });
  const w1 = place(s, 'wedge-12-low', -2, 4.4);
  const w2 = place(s, 'wedge-12-low', 0, 3.7);
  const w3 = place(s, 'wedge-10', 3.3, 2.9, { rot: -30 });
  addStagebox(s, -3.5, 0.5, 16, 8);
  place(s, 'distro-16', 3.6, 0.4, { gen: false });
  mix(
    s,
    w1,
    pianist,
    'Mix 1 · Piano',
    ['bass', 'little_of_all'],
    [
      ['DBass Mic', '++'],
      ['Snare T', '+'],
    ],
  );
  mix(
    s,
    w2,
    bassist,
    'Mix 2 · Contrabbasso',
    ['own_voice', 'keys'],
    [
      ['Pno Lo', '++'],
      ['Pno Hi', '++'],
    ],
  );
  mix(
    s,
    w3,
    drummer,
    'Mix 3 · Batteria',
    ['bass', 'keys'],
    [
      ['DBass Mic', '++'],
      ['Pno Hi', '+'],
    ],
  );
  autoPatch(s);
  patchOutputs(s);
}

function buildSongwriter(s: Scene) {
  s.stage = defaultStage({ width: 6, depth: 4, height: 0.4, wings: 0.5, stairs: 'right' });
  const singer = place(s, 'person-singer', 0, 2.2, { name: 'Cantautore', instrument: 'Voce, chitarra' });
  place(s, 'stool-bar', 0, 2.1, { gen: false });
  place(s, 'gtr-acoustic', 0.5, 2.5);
  place(s, 'vox-lead', 0, 2.75);
  place(s, 'harmonica', -0.4, 2.8);
  place(s, 'gtr-stand', 0.9, 1.7, { gen: false });
  place(s, 'stage-piano', -1.8, 1.6, { rot: 0 });
  place(s, 'vox-back', -1.8, 2.2, { label: 'Vx Piano' });
  const w1 = place(s, 'wedge-12', 0, 3.55);
  place(s, 'water-towels', 1.4, 2, { gen: false });
  place(s, 'setlist', 0, 3.2, { gen: false });
  addStagebox(s, -2.6, 0.4, 16, 4);
  mix(
    s,
    w1,
    singer,
    'Mix 1',
    ['own_voice', 'guitars'],
    [
      ['Lead Vx', '+++'],
      ['Ac Gtr', '++'],
      ['StPno L', '+'],
    ],
    'Chitarra ben presente, niente basse.',
  );
  autoPatch(s);
  patchOutputs(s);
}

function buildDj(s: Scene) {
  s.stage = defaultStage({ width: 8, depth: 5, height: 1, wings: 1, stairs: 'left' });
  place(s, 'riser-2x2-40', -1, 2, { gen: false });
  place(s, 'riser-2x2-40', 1, 2, { gen: false });
  place(s, 'dj-booth', 0, 2.2, { gen: false });
  place(s, 'dj-set', 0, 2.2);
  const dj = place(s, 'person-dj', 0, 1.6, { name: 'DJ', instrument: 'DJ set' });
  place(s, 'mic-sm58', 0.85, 2.3, { label: 'DJ Mic' });
  const w1 = place(s, 'wedge-12', -1.4, 1.6, { rot: 120, label: 'Booth L' });
  const w2 = place(s, 'wedge-12', 1.4, 1.6, { rot: -120, label: 'Booth R' });
  const out = outputOf(s, w1)!;
  out.name = 'Booth L/R';
  out.stereo = true;
  out.objectIds.push(w2.id);
  w2.mixNumber = 'Booth L/R';
  s.outputs = s.outputs.filter((o) => o.objectIds[0] !== w2.id);
  mix(
    s,
    w1,
    dj,
    'Booth L/R',
    ['own_voice'],
    [
      ['DJ L', '+++'],
      ['DJ R', '+++'],
    ],
    'Volume controllato dal DJ',
  );
  w2.mixNumber = 'Booth L/R';
  place(s, 'ledwall-5x3', 0, 0.3, { gen: false, z: 1 });
  place(s, 'truss-run-8m', 0, 4.4, { gen: false, z: 5 });
  for (const x of [-3, -1, 1, 3]) place(s, 'light-mh-beam', x, 4.4, { gen: false, z: 4.6 });
  for (const x of [-3.5, 3.5]) place(s, 'light-strobe-led', x, 0.6, { gen: false });
  place(s, 'hazer', -3.4, 1.4, { gen: false });
  place(s, 'point-on-pole', -4.8, 5.2, { label: 'PA L', gen: false });
  place(s, 'point-on-pole', 4.8, 5.2, { label: 'PA R', gen: false });
  place(s, 'wl-handheld', 2.5, 3.4, { label: 'MC' });
  addStagebox(s, 3.3, 0.5, 8, 4);
  place(s, 'distro-32', -3.5, 0.4, { gen: false });
  autoPatch(s);
  patchOutputs(s);
}

function buildQuartet(s: Scene) {
  s.stage = defaultStage({ width: 8, depth: 5, height: 0.8, wings: 1, stairs: 'both' });
  const seats: [number, number, number, string, string, string][] = [
    [-1.8, 2.6, 25, 'violin', 'Violino I', 'Violino'],
    [-0.65, 2.1, 8, 'violin', 'Violino II', 'Violino'],
    [0.65, 2.1, -8, 'viola', 'Viola', 'Viola'],
    [1.8, 2.6, -25, 'cello', 'Violoncello', 'Violoncello'],
  ];
  for (const [x, y, rot, instr, name, inst] of seats) {
    place(s, 'chair-no-arms', x, y, { gen: false, rot });
    place(s, 'person-string-player', x, y + 0.05, { name, instrument: inst, rot });
    place(s, instr, x + 0.25, y + 0.35, { rot });
    place(s, 'music-stand-light', x + Math.sin((rot * Math.PI) / 180) * -0.1, y + 0.75, { gen: false, rot });
  }
  place(s, 'ambient-pair', 0, 3.9);
  place(s, 'vox-speech', 2.9, 3.8, { label: 'Presentazione' });
  const w = place(s, 'wedge-10', 0, 4.6, { label: 'Spia di cortesia' });
  const player = s.objects.find((o) => o.person?.name === 'Violino I')!;
  mix(s, w, player, 'Mix 1 · Quartetto', ['little_of_all'], [], 'Solo un aiuto, volume molto basso.');
  addStagebox(s, -3.4, 0.5, 16, 4);
  autoPatch(s);
  patchOutputs(s);
}

// ------------------------------------------------------------------ export

export interface TemplateInfo {
  id: string;
  it: string;
  en: string;
  descIt: string;
  descEn: string;
  build: () => Project;
}

function base(title: string, artist: string, kind: Parameters<typeof rider>[1]): Project {
  const p = createProject(title);
  baseMeta(p, title, artist);
  rider(p, kind);
  stdChecklists(p);
  return p;
}

export function buildExampleProject(): Project {
  const p = base('Tour estivo · scheda tecnica', 'Band di esempio', 'band');
  p.meta.notes =
    'Progetto d’esempio: tutti i dati sono fittizi. Modifica liberamente o crea un nuovo progetto dai template.';
  p.settings.consoleModel = 'ql';
  const s = p.scenes[0];
  s.name = 'Palco principale';
  buildRock(s, true);
  s.views.push({ id: 'v1', name: 'FOH', position: [0, 3.2, 26], target: [0, 1.6, 3], fov: 40, ortho: false });
  return p;
}

export const TEMPLATES: TemplateInfo[] = [
  {
    id: 'jazz',
    it: 'Trio jazz',
    en: 'Jazz trio',
    descIt: 'Pianoforte a coda, contrabbasso, batteria jazz, 3 spie.',
    descEn: 'Grand piano, double bass, jazz kit, 3 wedges.',
    build: () => {
      const p = base('Trio jazz', 'Trio di esempio', 'small');
      buildJazz(p.scenes[0]);
      return p;
    },
  },
  {
    id: 'rock',
    it: 'Rock band 5 elementi',
    en: 'Rock band (5-piece)',
    descIt: 'Batteria su pedana, basso, chitarra, tastiere, voce, side-fill e drum fill.',
    descEn: 'Drums on riser, bass, guitar, keys, vocals, side-fills and drum fill.',
    build: () => {
      const p = base('Rock band', 'Band di esempio', 'band');
      buildRock(p.scenes[0], false);
      return p;
    },
  },
  {
    id: 'songwriter',
    it: 'Cantautore',
    en: 'Singer-songwriter',
    descIt: 'Voce, chitarra acustica, armonica e stage piano.',
    descEn: 'Vocals, acoustic guitar, harmonica and stage piano.',
    build: () => {
      const p = base('Cantautore', 'Artista di esempio', 'small');
      buildSongwriter(p.scenes[0]);
      return p;
    },
  },
  {
    id: 'dj',
    it: 'DJ set',
    en: 'DJ set',
    descIt: 'Consolle su pedane, booth monitor, LED wall, luci beam e strobo.',
    descEn: 'Booth on risers, booth monitors, LED wall, beams and strobes.',
    build: () => {
      const p = base('DJ set', 'DJ di esempio', 'dj');
      buildDj(p.scenes[0]);
      return p;
    },
  },
  {
    id: 'quartet',
    it: 'Quartetto d’archi',
    en: 'String quartet',
    descIt: 'Quattro posti a semicerchio con microfoni a clip e coppia ambientale.',
    descEn: 'Four seats in an arc with clip mics and an ambient pair.',
    build: () => {
      const p = base('Quartetto d’archi', 'Quartetto di esempio', 'classical');
      buildQuartet(p.scenes[0]);
      return p;
    },
  },
  {
    id: 'festival',
    it: 'Festival con più palchi',
    en: 'Multi-stage festival',
    descIt: 'Palco principale, palco secondo, FOH e area backline in un unico progetto.',
    descEn: 'Main stage, second stage, FOH and backline area in one project.',
    build: () => {
      const p = base('Festival (esempio)', 'Vari artisti', 'festival');
      p.meta.event = 'Festival estivo (esempio)';
      const main = p.scenes[0];
      main.name = 'Palco principale';
      buildRock(main, true);
      main.stage.width = 14;
      main.stage.depth = 9;
      main.stage.height = 1.6;
      const second = createScene('Palco secondo', { kind: 'second' });
      buildSongwriter(second);
      const foh = createScene('Regia FOH', { kind: 'foh' });
      foh.stage = defaultStage({
        width: 5,
        depth: 4,
        height: 0.4,
        wings: 0,
        backdrop: false,
        stairs: 'right',
        fohDistance: 0,
      });
      place(foh, 'foh-tent', 0, 2, { gen: false });
      place(foh, 'foh-digital-l', -0.8, 2.6, { gen: false });
      place(foh, 'light-console', 1.3, 2.6, { gen: false });
      place(foh, 'outboard-rack', -2, 1.2, { gen: false });
      place(foh, 'rec-rig', 0.3, 1.2, { gen: false });
      place(foh, 'ups', 2.2, 1.1, { gen: false });
      place(foh, 'tech-foh-eng', -0.8, 3.3, { gen: false });
      place(foh, 'tech-ld', 1.3, 3.3, { gen: false });
      foh.stageboxes.push(createStagebox('Console FOH', 64, 32, { kind: 'console', location: 'FOH' }));
      const back = createScene('Area backline', { kind: 'backline' });
      back.stage = defaultStage({ width: 10, depth: 6, height: 0.01, wings: 0, backdrop: false, stairs: 'none' });
      for (let i = 0; i < 4; i++)
        place(back, 'riser-drum-rolling', -3.6 + i * 2.6, 1.6, { gen: false, label: `Drum riser ${i + 1}` });
      for (let i = 0; i < 3; i++) place(back, 'flightcase-l', -3.6 + i * 1.5, 4.2, { gen: false });
      place(back, 'zone-quick-change', 3.5, 4.5, { gen: false });
      place(back, 'gtr-rack-5', 1.2, 4.5, { gen: false });
      p.scenes.push(second, foh, back);
      return p;
    },
  },
];

export function buildTemplate(id: string): Project | null {
  const t = TEMPLATES.find((x) => x.id === id);
  return t ? t.build() : null;
}

// per i test: genera una scena con molti oggetti
export function buildStressScene(n = 160): Project {
  const p = createProject('Stress');
  const s = p.scenes[0];
  s.stage.width = 20;
  s.stage.depth = 12;
  const ids = [
    'wedge-12',
    'vox-lead',
    'gtr-combo-112',
    'light-par-led',
    'mic-sm57',
    'keyboard-61',
    'person-musician',
    'di-active',
  ];
  for (let i = 0; i < n; i++) {
    const item = getItem(ids[i % ids.length])!;
    addItem(s, item, -9 + (i % 16) * 1.2, 0.6 + Math.floor(i / 16) * 1.1, true);
  }
  s.outputs.push(createOutput('paL', { name: 'PA L' }));
  return p;
}
