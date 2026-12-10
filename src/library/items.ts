import type { LayerId, ObjectKind } from '../model/schema';
import { FAMILY_BY_ITEM, GLYPH_BY_ITEM } from './glyphMap';

export type Shape3D =
  | 'box'
  | 'cyl'
  | 'person'
  | 'truss'
  | 'wedge'
  | 'stand'
  | 'drumkit'
  | 'grandpiano'
  | 'screen'
  | 'light'
  | 'zone'
  | 'riser'
  | 'mic'
  | 'keyboard'
  | 'guitar'
  | 'chair'
  | 'cymbal'
  | 'tripod';

export interface ChannelTpl {
  name: string;
  src?: string;
  mic?: string;
  stand?: string;
  p48?: boolean;
  hpf?: number;
  pad?: boolean;
  group?: string;
  wl?: boolean;
}

export type CategoryId =
  | 'guitars'
  | 'drums'
  | 'percussion'
  | 'keys'
  | 'orchestra'
  | 'voices'
  | 'electronic'
  | 'backline'
  | 'furniture'
  | 'mics'
  | 'wireless'
  | 'stands'
  | 'signal'
  | 'monitors'
  | 'pa'
  | 'foh'
  | 'lights'
  | 'rigging'
  | 'video'
  | 'power'
  | 'cables'
  | 'safety'
  | 'logistics'
  | 'people'
  | 'stage'
  | 'annotations';

export const CATEGORIES: CategoryId[] = [
  'stage',
  'people',
  'guitars',
  'drums',
  'percussion',
  'keys',
  'orchestra',
  'voices',
  'electronic',
  'backline',
  'furniture',
  'mics',
  'wireless',
  'stands',
  'signal',
  'monitors',
  'pa',
  'foh',
  'lights',
  'rigging',
  'video',
  'power',
  'cables',
  'safety',
  'logistics',
  'annotations',
];

export interface LibraryItem {
  id: string;
  cat: CategoryId;
  it: string;
  en: string;
  w: number;
  d: number;
  h: number;
  /** simbolo della pianta (sagoma propria dell'elemento) */
  glyph: string;
  /** simbolo di famiglia, usato dalla vista 3D per scegliere il modello */
  family?: string;
  layer: LayerId;
  shape: Shape3D;
  z?: number;
  powerW?: number;
  weightKg?: number;
  ch?: ChannelTpl[];
  model?: string;
  tags?: string;
  kind?: ObjectKind;
  person?: { role: string; instrument?: string };
  /** crea automaticamente un'uscita monitor di questo tipo */
  output?: 'wedge' | 'iem' | 'sidefill' | 'drumfill';
  cableType?: string;
  color?: string;
}

const items: LibraryItem[] = [];

type Opt = Partial<Omit<LibraryItem, 'id' | 'cat' | 'it' | 'en' | 'w' | 'd' | 'h' | 'glyph'>>;
function add(
  cat: CategoryId,
  id: string,
  it: string,
  en: string,
  w: number,
  d: number,
  h: number,
  glyph: string,
  o: Opt = {},
) {
  const layerByCat: Record<CategoryId, LayerId> = {
    guitars: 'backline',
    drums: 'backline',
    percussion: 'backline',
    keys: 'backline',
    orchestra: 'backline',
    voices: 'audio',
    electronic: 'backline',
    backline: 'backline',
    furniture: 'backline',
    mics: 'audio',
    wireless: 'audio',
    stands: 'audio',
    signal: 'audio',
    monitors: 'audio',
    pa: 'audio',
    foh: 'audio',
    lights: 'lights',
    rigging: 'lights',
    video: 'video',
    power: 'power',
    cables: 'cables',
    safety: 'safety',
    logistics: 'safety',
    people: 'stage',
    stage: 'stage',
    annotations: 'notes',
  };
  items.push({ id, cat, it, en, w, d, h, glyph, layer: o.layer ?? layerByCat[cat], shape: o.shape ?? 'box', ...o });
}

// ---------------------------------------------------------------- PALCO
for (const [w, d] of [
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
  [2, 3],
  [3, 2],
] as const) {
  for (const h of [0.2, 0.4, 0.6, 0.8, 1.0]) {
    add(
      'stage',
      `riser-${w}x${d}-${h * 100}`,
      `Pedana ${w}×${d} m h${h * 100}`,
      `Riser ${w}×${d} m h${h * 100}`,
      w,
      d,
      h,
      'riser',
      {
        shape: 'riser',
        weightKg: Math.round(w * d * 22),
        tags: 'riser pedana praticabile',
      },
    );
  }
}
add(
  'stage',
  'riser-drum-rolling',
  'Pedana batteria su ruote 2,4×2,4',
  'Rolling drum riser 2.4×2.4',
  2.4,
  2.4,
  0.4,
  'riser',
  { shape: 'riser', weightKg: 180 },
);
add(
  'stage',
  'riser-keys-rolling',
  'Pedana tastiere su ruote 2,4×1,2',
  'Rolling keys riser 2.4×1.2',
  2.4,
  1.2,
  0.4,
  'riser',
  { shape: 'riser', weightKg: 110 },
);
add('stage', 'stairs', 'Scala palco', 'Stage stairs', 1, 1.5, 1, 'stairs', { shape: 'box' });
add('stage', 'stairs-riser', 'Gradini pedana', 'Riser steps', 0.8, 0.6, 0.4, 'stairs');
add('stage', 'ramp', 'Rampa di carico', 'Loading ramp', 1.2, 4, 1, 'ramp');
add('stage', 'backdrop', 'Fondale', 'Backdrop', 8, 0.1, 5, 'screen', { shape: 'screen' });
add('stage', 'wing-flat', 'Quinta (pannello)', 'Wing flat', 0.1, 1.5, 4, 'box', { shape: 'screen' });
add('stage', 'masking-black', 'Mantovana nera', 'Black masking', 6, 0.05, 1.5, 'screen', { shape: 'screen', z: 4 });
add('stage', 'dancefloor', 'Tappeto danza', 'Dance floor', 4, 4, 0.01, 'zone', { shape: 'zone' });
add('stage', 'drum-carpet', 'Tappeto batteria', 'Drum rug', 2, 2, 0.01, 'zone', { shape: 'zone', layer: 'backline' });
add('stage', 'orchestra-pit-cover', 'Copertura buca orchestra', 'Pit cover', 4, 2, 0.05, 'riser', { shape: 'riser' });

// ---------------------------------------------------------------- PERSONE
const people: [string, string, string, string?][] = [
  ['musician', 'Musicista', 'Musician'],
  ['singer', 'Cantante', 'Singer', 'Voce'],
  ['guitarist', 'Chitarrista', 'Guitarist', 'Chitarra'],
  ['bassist', 'Bassista', 'Bassist', 'Basso'],
  ['drummer', 'Batterista', 'Drummer', 'Batteria'],
  ['keyboardist', 'Tastierista', 'Keyboardist', 'Tastiere'],
  ['percussionist', 'Percussionista', 'Percussionist', 'Percussioni'],
  ['dj', 'DJ', 'DJ', 'DJ set'],
  ['mc', 'MC / presentatore', 'MC / host'],
  ['dancer', 'Ballerino/a', 'Dancer'],
  ['conductor', 'Direttore', 'Conductor'],
  ['choir-member', 'Corista', 'Choir singer', 'Voce'],
  ['horn-player', 'Fiati', 'Horn player', 'Fiati'],
  ['string-player', 'Archi', 'String player', 'Archi'],
  ['actor', 'Attore/attrice', 'Actor'],
  ['speaker', 'Relatore', 'Speaker'],
];
for (const [id, it, en, instr] of people)
  add('people', `person-${id}`, it, en, 0.6, 0.45, 1.75, 'person', {
    shape: 'person',
    person: { role: it, instrument: instr },
    tags: 'persona musicista performer',
  });
const techs: [string, string, string][] = [
  ['backliner', 'Backliner', 'Backliner'],
  ['stage-manager', 'Stage manager', 'Stage manager'],
  ['monitor-eng', 'Tecnico monitor', 'Monitor engineer'],
  ['foh-eng', 'Fonico FOH', 'FOH engineer'],
  ['ld', 'Tecnico luci', 'Lighting designer'],
  ['video-op', 'Operatore video', 'Video operator'],
  ['rigger', 'Rigger', 'Rigger'],
  ['runner', 'Runner', 'Runner'],
  ['security', 'Sicurezza', 'Security'],
  ['camera-op', 'Cameraman', 'Camera operator'],
];
for (const [id, it, en] of techs)
  add('people', `tech-${id}`, it, en, 0.55, 0.4, 1.75, 'tech', {
    shape: 'person',
    person: { role: it },
    color: '#64748b',
    tags: 'tecnico crew',
  });

// ---------------------------------------------------------------- CHITARRE / BASSI
const gtrCh = (n: string): ChannelTpl[] => [{ name: n, src: n, mic: 'SM57', stand: 'Corta', hpf: 80 }];
add('guitars', 'gtr-electric', 'Chitarra elettrica', 'Electric guitar', 0.4, 1, 1, 'guitar', {
  shape: 'guitar',
  ch: gtrCh('Gtr El'),
});
add('guitars', 'gtr-acoustic', 'Chitarra acustica', 'Acoustic guitar', 0.45, 1.05, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Ac Gtr', src: 'Chitarra acustica', mic: 'DI attiva', p48: true, hpf: 80 }],
});
add('guitars', 'gtr-classical', 'Chitarra classica', 'Classical guitar', 0.4, 1, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Cl Gtr', src: 'Chitarra classica', mic: 'KM184', stand: 'Corta', p48: true, hpf: 80 }],
});
add('guitars', 'gtr-12', 'Chitarra 12 corde', '12-string guitar', 0.45, 1.05, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: '12str', src: 'Chitarra 12 corde', mic: 'DI attiva', p48: true, hpf: 80 }],
});
add('guitars', 'gtr-baritone', 'Chitarra baritona', 'Baritone guitar', 0.4, 1.1, 1, 'guitar', {
  shape: 'guitar',
  ch: gtrCh('Bari Gtr'),
});
add('guitars', 'lap-steel', 'Lap steel', 'Lap steel', 0.9, 0.3, 0.75, 'keyboard', {
  shape: 'keyboard',
  ch: gtrCh('Lap St'),
});
add('guitars', 'pedal-steel', 'Pedal steel', 'Pedal steel', 1, 0.5, 0.75, 'keyboard', {
  shape: 'keyboard',
  ch: gtrCh('Ped St'),
});
add('guitars', 'banjo', 'Banjo', 'Banjo', 0.4, 0.95, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Banjo', mic: 'KM184', stand: 'Corta', p48: true, hpf: 100 }],
});
add('guitars', 'mandolin', 'Mandolino', 'Mandolin', 0.3, 0.7, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Mando', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 120 }],
});
add('guitars', 'ukulele', 'Ukulele', 'Ukulele', 0.25, 0.6, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Uke', mic: 'DI attiva', p48: true, hpf: 120 }],
});
add('guitars', 'bouzouki', 'Bouzouki', 'Bouzouki', 0.35, 0.95, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Bouzk', mic: 'DI attiva', p48: true, hpf: 100 }],
});
add('guitars', 'bass-4', 'Basso elettrico 4 corde', 'Electric bass 4-string', 0.4, 1.15, 1, 'guitar', {
  shape: 'guitar',
  ch: [
    { name: 'Bass DI', src: 'Basso', mic: 'DI attiva', p48: true, hpf: 30 },
    { name: 'Bass Mic', src: 'Cassa basso', mic: 'Beta52A', stand: 'Corta', hpf: 30 },
  ],
});
add('guitars', 'bass-5', 'Basso elettrico 5 corde', 'Electric bass 5-string', 0.4, 1.15, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Bass DI', src: 'Basso', mic: 'DI attiva', p48: true, hpf: 25 }],
});
add('guitars', 'bass-fretless', 'Basso fretless', 'Fretless bass', 0.4, 1.15, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Fretless', src: 'Basso fretless', mic: 'DI attiva', p48: true, hpf: 30 }],
});
add('guitars', 'bass-acoustic', 'Basso acustico', 'Acoustic bass guitar', 0.45, 1.15, 1, 'guitar', {
  shape: 'guitar',
  ch: [{ name: 'Ac Bass', mic: 'DI attiva', p48: true, hpf: 30 }],
});
add('guitars', 'synth-bass', 'Synth bass', 'Synth bass', 0.8, 0.35, 0.9, 'keyboard', {
  shape: 'keyboard',
  ch: [{ name: 'SynBass', mic: 'DI passiva', hpf: 25 }],
});

// ---------------------------------------------------------------- BATTERIA
const drumCh = (n: number): ChannelTpl[] => {
  const base: ChannelTpl[] = [
    { name: 'Kick In', src: 'Cassa', mic: 'Beta91A', group: 'Drums', p48: true },
    { name: 'Kick Out', src: 'Cassa', mic: 'Beta52A', stand: 'Corta', group: 'Drums' },
    { name: 'Snare T', src: 'Rullante', mic: 'SM57', stand: 'Corta', group: 'Drums', hpf: 80 },
    { name: 'Snare B', src: 'Rullante', mic: 'SM57', stand: 'Corta', group: 'Drums', hpf: 100 },
    { name: 'HiHat', src: 'Hi-hat', mic: 'SM81', stand: 'Corta', group: 'Drums', p48: true, hpf: 200 },
    { name: 'Tom 1', src: 'Tom 1', mic: 'e604', stand: 'Clip', group: 'Drums', hpf: 80 },
    { name: 'Tom 2', src: 'Tom 2', mic: 'e604', stand: 'Clip', group: 'Drums', hpf: 80 },
    { name: 'Floor', src: 'Timpano', mic: 'e604', stand: 'Clip', group: 'Drums', hpf: 60 },
    { name: 'OH L', src: 'Overhead L', mic: 'KM184', stand: 'Giraffa alta', group: 'Drums', p48: true, hpf: 150 },
    { name: 'OH R', src: 'Overhead R', mic: 'KM184', stand: 'Giraffa alta', group: 'Drums', p48: true, hpf: 150 },
    { name: 'Ride', src: 'Ride', mic: 'SM81', stand: 'Giraffa', group: 'Drums', p48: true, hpf: 200 },
    { name: 'Floor 2', src: 'Timpano 2', mic: 'e604', stand: 'Clip', group: 'Drums', hpf: 60 },
  ];
  if (n === 4) return [base[0], base[2], base[8], base[9]];
  if (n === 6) return [base[0], base[2], base[4], base[7], base[8], base[9]];
  if (n === 8) return [base[0], base[2], base[4], base[5], base[6], base[7], base[8], base[9]];
  if (n === 10) return base.slice(0, 10);
  return base;
};
add('drums', 'drumkit-5', 'Batteria 5 pezzi (10 canali)', 'Drum kit 5-piece (10 ch)', 2.2, 2, 1.3, 'drumkit', {
  shape: 'drumkit',
  ch: drumCh(10),
  weightKg: 45,
  tags: 'drum kit set',
});
add('drums', 'drumkit-4', 'Batteria 4 pezzi (8 canali)', 'Drum kit 4-piece (8 ch)', 2, 1.8, 1.3, 'drumkit', {
  shape: 'drumkit',
  ch: drumCh(8),
  weightKg: 38,
});
add('drums', 'drumkit-6', 'Batteria 6 pezzi (12 canali)', 'Drum kit 6-piece (12 ch)', 2.4, 2.1, 1.4, 'drumkit', {
  shape: 'drumkit',
  ch: drumCh(12),
  weightKg: 55,
});
add('drums', 'drumkit-jazz', 'Batteria jazz (4 canali)', 'Jazz kit (4 ch)', 1.8, 1.6, 1.2, 'drumkit', {
  shape: 'drumkit',
  ch: drumCh(4),
  weightKg: 30,
});
add('drums', 'drumkit-6ch', 'Batteria compatta (6 canali)', 'Compact kit (6 ch)', 1.9, 1.7, 1.2, 'drumkit', {
  shape: 'drumkit',
  ch: drumCh(6),
  weightKg: 32,
});
add('drums', 'drumkit-electronic', 'Batteria elettronica', 'Electronic drum kit', 1.6, 1.4, 1.2, 'drumkit', {
  shape: 'drumkit',
  powerW: 50,
  ch: [
    { name: 'eDrum L', mic: 'DI passiva', group: 'Drums' },
    { name: 'eDrum R', mic: 'DI passiva', group: 'Drums' },
  ],
});
for (const sz of [18, 20, 22, 24])
  add('drums', `kick-${sz}`, `Cassa ${sz}"`, `Kick drum ${sz}"`, sz * 0.0254 + 0.05, 0.45, sz * 0.0254, 'drum', {
    shape: 'cyl',
    ch: [{ name: 'Kick', src: `Cassa ${sz}"`, mic: 'Beta52A', stand: 'Corta', group: 'Drums' }],
  });
add('drums', 'snare-14', 'Rullante 14"', 'Snare 14"', 0.36, 0.36, 0.65, 'drum', {
  shape: 'cyl',
  ch: [{ name: 'Snare', mic: 'SM57', stand: 'Corta', hpf: 80, group: 'Drums' }],
});
add('drums', 'snare-13', 'Rullante piccolo 13"', 'Piccolo snare 13"', 0.33, 0.33, 0.65, 'drum', {
  shape: 'cyl',
  ch: [{ name: 'Snare 2', mic: 'SM57', stand: 'Corta', hpf: 100, group: 'Drums' }],
});
add('drums', 'hihat', 'Hi-hat', 'Hi-hat', 0.38, 0.38, 0.95, 'hihat', {
  shape: 'cymbal',
  ch: [{ name: 'HiHat', mic: 'SM81', stand: 'Corta', p48: true, hpf: 200, group: 'Drums' }],
});
for (const sz of [10, 12, 13])
  add('drums', `tom-${sz}`, `Tom ${sz}"`, `Rack tom ${sz}"`, sz * 0.0254 + 0.02, sz * 0.0254 + 0.02, 0.75, 'drum', {
    shape: 'cyl',
    ch: [{ name: `Tom ${sz}`, mic: 'e604', stand: 'Clip', hpf: 80, group: 'Drums' }],
  });
for (const sz of [14, 16, 18])
  add(
    'drums',
    `floor-${sz}`,
    `Timpano ${sz}"`,
    `Floor tom ${sz}"`,
    sz * 0.0254 + 0.05,
    sz * 0.0254 + 0.05,
    0.55,
    'drum',
    {
      shape: 'cyl',
      ch: [{ name: `Floor ${sz}`, mic: 'e604', stand: 'Clip', hpf: 60, group: 'Drums' }],
    },
  );
for (const [id, it, en, sz] of [
  ['ride', 'Ride', 'Ride', 21],
  ['crash', 'Crash', 'Crash', 18],
  ['china', 'China', 'China', 18],
  ['splash', 'Splash', 'Splash', 10],
] as const)
  add('drums', `cym-${id}`, `Piatto ${it} ${sz}"`, `${en} cymbal ${sz}"`, sz * 0.0254, sz * 0.0254, 1.3, 'cymbal', {
    shape: 'cymbal',
  });
add('drums', 'gong', 'Gong', 'Gong', 1, 0.5, 1.6, 'gong', {
  shape: 'screen',
  ch: [{ name: 'Gong', mic: 'C414', stand: 'Giraffa', p48: true }],
});
add('drums', 'drum-rack', 'Rack batteria', 'Drum rack', 1.6, 1.2, 1.1, 'truss', { shape: 'box' });
add('drums', 'throne', 'Sgabello batteria', 'Drum throne', 0.4, 0.4, 0.55, 'stool', {
  shape: 'chair',
  layer: 'backline',
});
add('drums', 'drum-shield', 'Schermo plexiglass batteria', 'Drum shield', 2, 1.5, 1.6, 'box', { shape: 'screen' });
add('drums', 'kick-tunnel', 'Tunnel cassa', 'Kick tunnel', 0.7, 0.9, 0.6, 'box');

// ---------------------------------------------------------------- PERCUSSIONI
const percMic = (n: string, mic = 'SM57', p48 = false): ChannelTpl[] => [
  { name: n, mic, stand: 'Giraffa', p48, hpf: 100, group: 'Perc' },
];
add('percussion', 'cajon', 'Cajón', 'Cajón', 0.32, 0.32, 0.5, 'box', {
  ch: [
    { name: 'Cajon F', mic: 'Beta91A', p48: true, group: 'Perc' },
    { name: 'Cajon B', mic: 'e906', stand: 'Corta', group: 'Perc' },
  ],
});
add('percussion', 'congas-2', 'Congas (2)', 'Congas (2)', 0.8, 0.45, 0.85, 'conga', {
  shape: 'cyl',
  ch: [...percMic('Conga 1'), ...percMic('Conga 2')],
});
add('percussion', 'congas-3', 'Congas (3)', 'Congas (3)', 1.2, 0.45, 0.85, 'conga', {
  shape: 'cyl',
  ch: [...percMic('Conga 1'), ...percMic('Conga 2'), ...percMic('Conga 3')],
});
add('percussion', 'bongos', 'Bongos', 'Bongos', 0.45, 0.3, 0.8, 'conga', { shape: 'cyl', ch: percMic('Bongo') });
add('percussion', 'timbales', 'Timbales', 'Timbales', 0.75, 0.4, 0.95, 'conga', {
  shape: 'cyl',
  ch: percMic('Timbal'),
});
add('percussion', 'djembe', 'Djembe', 'Djembe', 0.4, 0.4, 0.65, 'drum', {
  shape: 'cyl',
  ch: percMic('Djembe', 'Beta91A', true),
});
add('percussion', 'perc-table', 'Tavolo percussioni', 'Percussion table', 1.2, 0.6, 0.9, 'table', {
  ch: percMic('Perc Tbl', 'KM184', true),
});
add('percussion', 'cowbell-set', 'Campanacci / block', 'Cowbells / blocks', 0.5, 0.3, 1, 'box', {
  ch: percMic('Cowbell'),
});
add('percussion', 'glockenspiel', 'Glockenspiel', 'Glockenspiel', 0.8, 0.4, 0.9, 'mallets', {
  ch: percMic('Glock', 'KM184', true),
});
add('percussion', 'vibraphone', 'Vibrafono', 'Vibraphone', 1.4, 0.8, 0.9, 'mallets', {
  powerW: 20,
  ch: [...percMic('Vibe L', 'KM184', true), ...percMic('Vibe R', 'KM184', true)],
});
add('percussion', 'marimba', 'Marimba', 'Marimba', 2.4, 0.9, 0.9, 'mallets', {
  ch: [...percMic('Mrmb L', 'KM184', true), ...percMic('Mrmb R', 'KM184', true)],
});
add('percussion', 'xylophone', 'Xilofono', 'Xylophone', 1.6, 0.7, 0.9, 'mallets', {
  ch: percMic('Xylo', 'KM184', true),
});
add('percussion', 'timpani-29', 'Timpano orchestrale 29"', 'Timpani 29"', 0.85, 0.85, 0.9, 'timpani', {
  shape: 'cyl',
  ch: percMic('Timp 1', 'C414', true),
});
add('percussion', 'timpani-32', 'Timpano orchestrale 32"', 'Timpani 32"', 0.92, 0.92, 0.9, 'timpani', {
  shape: 'cyl',
  ch: percMic('Timp 2', 'C414', true),
});
add('percussion', 'tubular-bells', 'Campane tubolari', 'Tubular bells', 1.4, 0.6, 1.9, 'mallets', {
  ch: percMic('Tub Bell', 'C414', true),
});
add('percussion', 'bass-drum-orch', 'Gran cassa orchestrale', 'Concert bass drum', 0.9, 0.6, 1.1, 'drum', {
  shape: 'cyl',
  ch: percMic('Gr Cassa', 'Beta52A'),
});
add('percussion', 'tambourine', 'Tamburello', 'Tambourine', 0.3, 0.3, 1, 'drum', {
  shape: 'cyl',
  ch: percMic('Tamb', 'SM57'),
});
add('percussion', 'shaker-perc', 'Shaker / piccole percussioni', 'Shakers / small perc', 0.4, 0.3, 1, 'box', {
  ch: percMic('Shaker', 'KM184', true),
});
add('percussion', 'steel-pan', 'Steel pan', 'Steel pan', 0.6, 0.6, 0.9, 'drum', {
  shape: 'cyl',
  ch: percMic('Steel Pan', 'KM184', true),
});
add('percussion', 'tabla', 'Tabla', 'Tabla', 0.5, 0.35, 0.3, 'conga', {
  shape: 'cyl',
  ch: percMic('Tabla', 'KM184', true),
});

// ---------------------------------------------------------------- TASTIERE
const stereoDI = (n: string): ChannelTpl[] => [
  { name: `${n} L`, src: n, mic: 'DI passiva', group: 'Keys' },
  { name: `${n} R`, src: n, mic: 'DI passiva', group: 'Keys' },
];
add('keys', 'grand-concert', 'Gran coda (concerto)', 'Concert grand piano', 1.55, 2.75, 1.0, 'grandpiano', {
  shape: 'grandpiano',
  weightKg: 480,
  ch: [
    { name: 'Pno Lo', src: 'Pianoforte', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
    { name: 'Pno Hi', src: 'Pianoforte', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
  ],
});
add('keys', 'grand-half', 'Mezza coda', 'Grand piano (half)', 1.5, 2.1, 1.0, 'grandpiano', {
  shape: 'grandpiano',
  weightKg: 340,
  ch: [
    { name: 'Pno Lo', mic: 'C414', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
    { name: 'Pno Hi', mic: 'C414', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
  ],
});
add('keys', 'grand-baby', 'Quarto di coda', 'Baby grand piano', 1.45, 1.6, 1.0, 'grandpiano', {
  shape: 'grandpiano',
  weightKg: 260,
  ch: [
    { name: 'Pno Lo', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
    { name: 'Pno Hi', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
  ],
});
add('keys', 'upright-piano', 'Pianoforte verticale', 'Upright piano', 1.5, 0.6, 1.25, 'box', {
  weightKg: 220,
  ch: [
    { name: 'Upr Lo', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
    { name: 'Upr Hi', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 40, group: 'Keys' },
  ],
});
add('keys', 'stage-piano', 'Stage piano 88 tasti', 'Stage piano 88', 1.35, 0.35, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 30,
  ch: stereoDI('StPno'),
});
add('keys', 'keyboard-76', 'Tastiera 76 tasti', 'Keyboard 76', 1.2, 0.35, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 25,
  ch: stereoDI('Keys'),
});
add('keys', 'keyboard-61', 'Tastiera 61 tasti', 'Keyboard 61', 1.0, 0.35, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 25,
  ch: stereoDI('Keys'),
});
add('keys', 'synth-49', 'Synth 49 tasti', 'Synth 49', 0.85, 0.32, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 20,
  ch: stereoDI('Synth'),
});
add('keys', 'synth-37', 'Synth 37 tasti', 'Synth 37', 0.65, 0.3, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 15,
  ch: stereoDI('Synth'),
});
add('keys', 'synth-25', 'Synth / controller 25 tasti', 'Synth/controller 25', 0.45, 0.25, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 10,
  ch: stereoDI('Synth2'),
});
add('keys', 'organ-tonewheel', 'Organo a ruote foniche', 'Tonewheel organ', 1.25, 0.6, 0.95, 'keyboard', {
  shape: 'keyboard',
  weightKg: 140,
  powerW: 150,
  ch: [{ name: 'Organ', mic: 'DI passiva', group: 'Keys' }],
});
add('keys', 'combo-organ', 'Organo combo', 'Combo organ', 1, 0.4, 0.95, 'keyboard', {
  shape: 'keyboard',
  powerW: 40,
  ch: stereoDI('Organ'),
});
add(
  'keys',
  'electric-piano',
  'Piano elettrico (tipo Rhodes)',
  'Electric piano (Rhodes type)',
  1.1,
  0.6,
  0.95,
  'keyboard',
  { shape: 'keyboard', weightKg: 60, powerW: 40, ch: stereoDI('EP') },
);
add('keys', 'clavinet', 'Clavinet', 'Clavinet', 1, 0.45, 0.95, 'keyboard', {
  shape: 'keyboard',
  ch: [{ name: 'Clav', mic: 'DI passiva', group: 'Keys' }],
});
add('keys', 'accordion', 'Fisarmonica', 'Accordion', 0.5, 0.4, 1.1, 'box', {
  ch: [
    { name: 'Accord R', mic: 'DPA 4099', p48: true, hpf: 80 },
    { name: 'Accord L', mic: 'DPA 4099', p48: true, hpf: 80 },
  ],
});
add('keys', 'harmonium', 'Harmonium', 'Harmonium', 0.6, 0.35, 0.3, 'keyboard', {
  shape: 'keyboard',
  ch: [{ name: 'Harmon', mic: 'KM184', stand: 'Corta', p48: true, hpf: 80 }],
});
add('keys', 'kbd-stand-1', 'Supporto tastiera singolo', 'Keyboard stand single', 1.1, 0.5, 0.9, 'stand', {
  shape: 'tripod',
});
add('keys', 'kbd-stand-2', 'Supporto tastiera doppio', 'Keyboard stand double', 1.2, 0.7, 1.2, 'stand', {
  shape: 'tripod',
});
add('keys', 'kbd-setup-2', 'Postazione tastiere 2 piani', 'Two-tier keyboard rig', 1.4, 0.8, 1.2, 'keyboard', {
  shape: 'keyboard',
  powerW: 60,
  ch: [...stereoDI('Keys1'), ...stereoDI('Keys2')],
});
add('keys', 'piano-bench', 'Panca pianoforte', 'Piano bench', 0.6, 0.35, 0.5, 'chair', { shape: 'chair' });

// ---------------------------------------------------------------- ORCHESTRA (fiati e archi)
const wind = (n: string, mic = 'MD421', p48 = false): ChannelTpl[] => [
  { name: n, src: n, mic, stand: 'Giraffa', p48, hpf: 100, group: 'Horns' },
];
const orch: [string, string, string, number, number, string, ChannelTpl[]][] = [
  ['sax-soprano', 'Sax soprano', 'Soprano sax', 0.3, 0.6, 'brass', wind('Sop Sax', 'DPA 4099', true)],
  ['sax-alto', 'Sax contralto', 'Alto sax', 0.35, 0.6, 'brass', wind('Alto Sax')],
  ['sax-tenor', 'Sax tenore', 'Tenor sax', 0.4, 0.7, 'brass', wind('Ten Sax')],
  ['sax-baritone', 'Sax baritono', 'Baritone sax', 0.45, 0.8, 'brass', wind('Bari Sax')],
  ['trumpet', 'Tromba', 'Trumpet', 0.3, 0.6, 'brass', wind('Trumpet', 'M160')],
  ['flugelhorn', 'Flicorno', 'Flugelhorn', 0.3, 0.6, 'brass', wind('Flugel', 'M160')],
  ['trombone', 'Trombone', 'Trombone', 0.35, 0.9, 'brass', wind('Trombone', 'MD421')],
  ['french-horn', 'Corno', 'French horn', 0.45, 0.6, 'brass', wind('Horn', 'C414', true)],
  ['tuba', 'Tuba', 'Tuba', 0.55, 0.6, 'brass', wind('Tuba', 'MD421')],
  ['clarinet', 'Clarinetto', 'Clarinet', 0.3, 0.6, 'brass', wind('Clarinet', 'KM184', true)],
  ['bass-clarinet', 'Clarinetto basso', 'Bass clarinet', 0.35, 0.7, 'brass', wind('B Clar', 'KM184', true)],
  ['flute', 'Flauto traverso', 'Flute', 0.6, 0.3, 'brass', wind('Flute', 'KM184', true)],
  ['piccolo-fl', 'Ottavino', 'Piccolo', 0.4, 0.3, 'brass', wind('Piccolo', 'KM184', true)],
  ['oboe', 'Oboe', 'Oboe', 0.3, 0.6, 'brass', wind('Oboe', 'KM184', true)],
  ['bassoon', 'Fagotto', 'Bassoon', 0.4, 0.7, 'brass', wind('Bassoon', 'KM184', true)],
  [
    'harmonica',
    'Armonica',
    'Harmonica',
    0.3,
    0.3,
    'brass',
    [{ name: 'Harp', mic: 'SM57', stand: 'Giraffa', hpf: 120 }],
  ],
  [
    'violin',
    'Violino',
    'Violin',
    0.3,
    0.6,
    'violin',
    [{ name: 'Violin', mic: 'DPA 4099', p48: true, hpf: 150, group: 'Strings' }],
  ],
  [
    'viola',
    'Viola',
    'Viola',
    0.32,
    0.7,
    'violin',
    [{ name: 'Viola', mic: 'DPA 4099', p48: true, hpf: 120, group: 'Strings' }],
  ],
  [
    'cello',
    'Violoncello',
    'Cello',
    0.5,
    1.0,
    'violin',
    [{ name: 'Cello', mic: 'DPA 4099', p48: true, hpf: 60, group: 'Strings' }],
  ],
  [
    'double-bass',
    'Contrabbasso',
    'Double bass',
    0.7,
    1.3,
    'violin',
    [
      { name: 'DBass Mic', mic: 'DPA 4099', p48: true, hpf: 40, group: 'Strings' },
      { name: 'DBass DI', mic: 'DI attiva', p48: true, hpf: 40, group: 'Strings' },
    ],
  ],
  [
    'harp',
    'Arpa',
    'Harp',
    0.9,
    1,
    'harp',
    [
      { name: 'Harp Lo', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 60 },
      { name: 'Harp Hi', mic: 'KM184', stand: 'Giraffa', p48: true, hpf: 60 },
    ],
  ],
  [
    'sitar',
    'Sitar',
    'Sitar',
    0.5,
    1.2,
    'guitar',
    [{ name: 'Sitar', mic: 'KM184', stand: 'Corta', p48: true, hpf: 80 }],
  ],
  ['oud', 'Oud', 'Oud', 0.45, 0.8, 'guitar', [{ name: 'Oud', mic: 'KM184', stand: 'Corta', p48: true, hpf: 80 }]],
  ['bagpipe', 'Cornamusa', 'Bagpipes', 0.6, 0.6, 'brass', [{ name: 'Pipes', mic: 'SM57', stand: 'Giraffa', hpf: 150 }]],
];
for (const [id, it, en, w, d, g, ch] of orch)
  add('orchestra', id, it, en, w, d, 1.1, g, { shape: g === 'violin' || g === 'guitar' ? 'guitar' : 'stand', ch });
add('orchestra', 'string-section', 'Sezione archi (4 leggii)', 'String section (4 desks)', 3, 2, 1.2, 'zone', {
  shape: 'zone',
});
add('orchestra', 'horn-section', 'Sezione fiati (3)', 'Horn section (3)', 2.4, 1, 1.2, 'zone', {
  shape: 'zone',
  ch: [...wind('Tpt'), ...wind('Sax'), ...wind('Tbn')],
});

// ---------------------------------------------------------------- VOCI
add('voices', 'vox-lead', 'Voce principale', 'Lead vocal', 0.5, 0.5, 1.6, 'micstand', {
  shape: 'mic',
  ch: [{ name: 'Lead Vx', src: 'Voce', mic: 'SM58', stand: 'Dritta', hpf: 100, group: 'Vox' }],
});
add('voices', 'vox-lead-wl', 'Voce principale wireless', 'Lead vocal wireless', 0.5, 0.5, 1.6, 'micstand', {
  shape: 'mic',
  powerW: 20,
  ch: [
    { name: 'Lead Vx', src: 'Voce', mic: 'Radiomicrofono palmare', stand: 'Dritta', hpf: 100, group: 'Vox', wl: true },
  ],
});
add('voices', 'vox-back', 'Voce/cori', 'Backing vocal', 0.5, 0.5, 1.6, 'boom', {
  shape: 'mic',
  ch: [{ name: 'BV', src: 'Cori', mic: 'SM58', stand: 'Giraffa', hpf: 120, group: 'Vox' }],
});
add('voices', 'vox-talkback', 'Microfono talkback', 'Talkback mic', 0.4, 0.4, 1.4, 'micstand', {
  shape: 'mic',
  ch: [{ name: 'TB', mic: 'SM58 (con interruttore)', stand: 'Dritta', hpf: 150 }],
});
add('voices', 'vox-speech', 'Microfono parlato (leggio)', 'Lectern speech mic', 0.5, 0.4, 1.2, 'mic', {
  shape: 'mic',
  ch: [{ name: 'Speech', mic: 'Microfono a collo d’oca', p48: true, hpf: 120 }],
});
add('voices', 'choir-row', 'Fila coro (4 voci)', 'Choir row (4)', 2.4, 0.6, 1.7, 'zone', {
  shape: 'zone',
  ch: [
    { name: 'Choir L', mic: 'KM184', stand: 'Giraffa alta', p48: true, hpf: 120 },
    { name: 'Choir R', mic: 'KM184', stand: 'Giraffa alta', p48: true, hpf: 120 },
  ],
});
add('voices', 'choir-riser', 'Gradinata coro 3 file', 'Choir risers 3 rows', 4, 1.8, 0.6, 'stairs', {
  shape: 'riser',
  layer: 'stage',
});
add('voices', 'beatbox', 'Beatbox', 'Beatbox', 0.5, 0.5, 1.6, 'micstand', {
  shape: 'mic',
  ch: [{ name: 'Beatbox', mic: 'Beta58A', stand: 'Dritta' }],
});

// ---------------------------------------------------------------- ELETTRONICA
add('electronic', 'dj-set', 'DJ set (2 player + mixer)', 'DJ set (2 players + mixer)', 1.4, 0.6, 1, 'dj', {
  powerW: 300,
  ch: [
    { name: 'DJ L', src: 'Mixer DJ', mic: 'Linea (XLR)', group: 'DJ' },
    { name: 'DJ R', src: 'Mixer DJ', mic: 'Linea (XLR)', group: 'DJ' },
  ],
});
add('electronic', 'dj-set-4', 'DJ set (4 player + mixer)', 'DJ set (4 players + mixer)', 2, 0.65, 1, 'dj', {
  powerW: 500,
  ch: [
    { name: 'DJ L', mic: 'Linea (XLR)', group: 'DJ' },
    { name: 'DJ R', mic: 'Linea (XLR)', group: 'DJ' },
    { name: 'DJ Bk L', mic: 'Linea (XLR)', group: 'DJ' },
    { name: 'DJ Bk R', mic: 'Linea (XLR)', group: 'DJ' },
  ],
});
add('electronic', 'turntables', 'Giradischi (coppia) + mixer', 'Turntables pair + mixer', 1.5, 0.5, 1, 'dj', {
  powerW: 100,
  ch: [
    { name: 'TT L', mic: 'Linea (XLR)' },
    { name: 'TT R', mic: 'Linea (XLR)' },
  ],
});
add('electronic', 'dj-booth', 'Consolle DJ (tavolo)', 'DJ booth', 2.4, 0.9, 1, 'table', { layer: 'stage' });
add('electronic', 'laptop', 'Laptop / playback', 'Laptop / playback', 0.35, 0.25, 1, 'laptop', {
  powerW: 90,
  ch: stereoDI('Laptop'),
});
add('electronic', 'playback-rig', 'Playback ridondante (2 computer)', 'Redundant playback rig', 0.6, 0.6, 1.2, 'rack', {
  powerW: 300,
  ch: [
    { name: 'Trk L', mic: 'Linea (XLR)', group: 'Tracks' },
    { name: 'Trk R', mic: 'Linea (XLR)', group: 'Tracks' },
    { name: 'Click', mic: 'Linea (XLR)', group: 'Tracks' },
  ],
});
add('electronic', 'sampler', 'Campionatore', 'Sampler', 0.4, 0.35, 1, 'mixer', { powerW: 20, ch: stereoDI('Sampler') });
add('electronic', 'drum-machine', 'Drum machine', 'Drum machine', 0.45, 0.3, 1, 'mixer', {
  powerW: 20,
  ch: stereoDI('DrumMch'),
});
add('electronic', 'spd-pad', 'Pad elettronico', 'Electronic pad', 0.45, 0.35, 1, 'pedalboard', {
  powerW: 15,
  ch: stereoDI('Pad'),
});
add('electronic', 'midi-controller', 'Controller MIDI', 'MIDI controller', 0.4, 0.3, 1, 'mixer', { powerW: 5 });
add('electronic', 'modular', 'Synth modulare (case)', 'Modular synth case', 0.8, 0.4, 1, 'rack', {
  powerW: 60,
  ch: stereoDI('Modular'),
});
add('electronic', 'looper', 'Looper', 'Looper station', 0.4, 0.25, 0.1, 'pedalboard', {
  powerW: 10,
  ch: stereoDI('Looper'),
});
add('electronic', 'groovebox', 'Groovebox', 'Groovebox', 0.4, 0.3, 1, 'mixer', { powerW: 15, ch: stereoDI('Groove') });
add('electronic', 'audio-interface', 'Interfaccia audio', 'Audio interface', 0.3, 0.2, 1, 'rack', { powerW: 15 });

// ---------------------------------------------------------------- BACKLINE / AMPLIFICAZIONE
const ampCh = (n: string, mic = 'SM57'): ChannelTpl[] => [
  { name: n, src: n, mic, stand: 'Corta', hpf: 80, group: 'Gtr' },
];
add('backline', 'gtr-head-50', 'Testata chitarra 50 W', 'Guitar head 50 W', 0.6, 0.25, 0.25, 'head', {
  powerW: 250,
  weightKg: 15,
});
add('backline', 'gtr-head-100', 'Testata chitarra 100 W', 'Guitar head 100 W', 0.75, 0.28, 0.28, 'head', {
  powerW: 450,
  weightKg: 20,
});
add('backline', 'gtr-cab-412', 'Cassa chitarra 4×12', 'Guitar cab 4×12', 0.75, 0.36, 0.75, 'cab', {
  weightKg: 40,
  ch: ampCh('Gtr Cab', 'SM57'),
});
add('backline', 'gtr-cab-212', 'Cassa chitarra 2×12', 'Guitar cab 2×12', 0.7, 0.3, 0.5, 'cab', {
  weightKg: 25,
  ch: ampCh('Gtr Cab', 'e906'),
});
add('backline', 'gtr-cab-112', 'Cassa chitarra 1×12', 'Guitar cab 1×12', 0.5, 0.28, 0.45, 'cab', {
  weightKg: 15,
  ch: ampCh('Gtr Cab', 'e906'),
});
add('backline', 'gtr-stack', 'Stack chitarra (testata + 4×12)', 'Guitar stack (head + 4×12)', 0.75, 0.36, 1.05, 'cab', {
  powerW: 450,
  weightKg: 60,
  ch: ampCh('Gtr', 'SM57'),
});
add('backline', 'gtr-combo-112', 'Combo chitarra 1×12', 'Guitar combo 1×12', 0.55, 0.26, 0.48, 'combo', {
  powerW: 200,
  weightKg: 20,
  ch: ampCh('Gtr', 'SM57'),
});
add('backline', 'gtr-combo-212', 'Combo chitarra 2×12', 'Guitar combo 2×12', 0.7, 0.27, 0.5, 'combo', {
  powerW: 300,
  weightKg: 30,
  ch: ampCh('Gtr', 'SM57'),
});
add('backline', 'gtr-combo-410', 'Combo chitarra 4×10', 'Guitar combo 4×10', 0.6, 0.27, 0.6, 'combo', {
  powerW: 300,
  weightKg: 30,
  ch: ampCh('Gtr', 'SM57'),
});
add(
  'backline',
  'gtr-combo-stereo',
  'Combo chitarra stereo (2 mic)',
  'Stereo guitar combo (2 mics)',
  0.7,
  0.27,
  0.5,
  'combo',
  {
    powerW: 300,
    ch: [...ampCh('Gtr L', 'SM57'), ...ampCh('Gtr R', 'SM57')],
  },
);
add('backline', 'modeler', 'Modeler / profiler chitarra', 'Guitar modeler / profiler', 0.5, 0.3, 0.1, 'pedalboard', {
  powerW: 60,
  ch: [
    { name: 'Gtr L', mic: 'DI passiva', group: 'Gtr' },
    { name: 'Gtr R', mic: 'DI passiva', group: 'Gtr' },
  ],
});
add('backline', 'bass-head', 'Testata basso', 'Bass head', 0.5, 0.3, 0.15, 'head', { powerW: 800, weightKg: 12 });
add('backline', 'bass-cab-810', 'Cassa basso 8×10', 'Bass cab 8×10', 0.62, 0.45, 1.3, 'cab', {
  weightKg: 70,
  ch: [{ name: 'Bass Mic', mic: 'Beta52A', stand: 'Corta', hpf: 30, group: 'Bass' }],
});
add('backline', 'bass-cab-410', 'Cassa basso 4×10', 'Bass cab 4×10', 0.6, 0.4, 0.6, 'cab', {
  weightKg: 35,
  ch: [{ name: 'Bass Mic', mic: 'Beta52A', stand: 'Corta', hpf: 30, group: 'Bass' }],
});
add('backline', 'bass-cab-210', 'Cassa basso 2×10', 'Bass cab 2×10', 0.55, 0.4, 0.4, 'cab', { weightKg: 20 });
add('backline', 'bass-cab-115', 'Cassa basso 1×15', 'Bass cab 1×15', 0.55, 0.45, 0.6, 'cab', {
  weightKg: 30,
  ch: [{ name: 'Bass Mic', mic: 'RE20', stand: 'Corta', hpf: 30, group: 'Bass' }],
});
add('backline', 'bass-cab-215', 'Cassa basso 2×15', 'Bass cab 2×15', 0.6, 0.45, 1.1, 'cab', { weightKg: 55 });
add('backline', 'bass-stack', 'Stack basso (testata + 4×10 + 1×15)', 'Bass stack', 0.6, 0.45, 1.4, 'cab', {
  powerW: 800,
  weightKg: 80,
  ch: [
    { name: 'Bass DI', mic: 'DI attiva (post amp)', p48: true, hpf: 30, group: 'Bass' },
    { name: 'Bass Mic', mic: 'Beta52A', stand: 'Corta', hpf: 30, group: 'Bass' },
  ],
});
add('backline', 'bass-combo', 'Combo basso', 'Bass combo', 0.55, 0.4, 0.65, 'combo', {
  powerW: 400,
  weightKg: 30,
  ch: [{ name: 'Bass DI', mic: 'Uscita DI amp', hpf: 30, group: 'Bass' }],
});
add('backline', 'kbd-amp', 'Amplificatore tastiere', 'Keyboard amp', 0.55, 0.35, 0.55, 'combo', {
  powerW: 300,
  weightKg: 22,
});
add('backline', 'acoustic-amp', 'Amplificatore acustico', 'Acoustic amp', 0.45, 0.3, 0.45, 'combo', {
  powerW: 200,
  weightKg: 15,
});
add('backline', 'leslie', 'Leslie (rotary)', 'Rotary speaker', 0.6, 0.55, 1.0, 'speaker', {
  powerW: 200,
  weightKg: 65,
  ch: [
    { name: 'Lsl Lo', mic: 'Beta52A', stand: 'Corta', group: 'Keys' },
    { name: 'Lsl Hi L', mic: 'SM57', stand: 'Corta', group: 'Keys' },
    { name: 'Lsl Hi R', mic: 'SM57', stand: 'Corta', group: 'Keys' },
  ],
});
add('backline', 'pedalboard-s', 'Pedaliera piccola', 'Pedalboard small', 0.45, 0.3, 0.08, 'pedalboard', { powerW: 20 });
add('backline', 'pedalboard-m', 'Pedaliera media', 'Pedalboard medium', 0.6, 0.35, 0.08, 'pedalboard', { powerW: 30 });
add('backline', 'pedalboard-l', 'Pedaliera grande', 'Pedalboard large', 0.9, 0.4, 0.1, 'pedalboard', { powerW: 50 });
for (const u of [2, 4, 6, 8, 12, 16])
  add('backline', `rack-${u}u`, `Rack ${u}U`, `Rack ${u}U`, 0.55, 0.6, 0.1 + u * 0.0445, 'rack', {
    weightKg: 6 + u * 3,
  });
add('backline', 'amp-stand', 'Supporto inclinato per amplificatore', 'Tilt-back amp stand', 0.5, 0.4, 0.3, 'stand');
add('backline', 'gtr-stand', 'Supporto chitarra', 'Guitar stand', 0.35, 0.35, 0.8, 'stand', { shape: 'tripod' });
add('backline', 'gtr-stand-3', 'Supporto multiplo chitarre (3)', 'Multi guitar stand (3)', 0.8, 0.45, 0.8, 'stand', {
  shape: 'box',
});
add('backline', 'gtr-rack-5', 'Rastrelliera chitarre (5)', 'Guitar rack (5)', 1, 0.5, 0.9, 'truss', { shape: 'box' });
add('backline', 'backline-case', 'Baule backline', 'Backline trunk', 1.2, 0.6, 0.7, 'case', { weightKg: 50 });
add('backline', 'workbox', 'Baule officina / attrezzi', 'Work box', 1, 0.6, 1.1, 'case', { weightKg: 80 });
add('backline', 'gtr-tech-station', 'Postazione backliner', 'Guitar tech station', 1.2, 0.6, 1, 'table');
add('backline', 'wireless-gtr', 'Sistema wireless strumento', 'Instrument wireless', 0.48, 0.3, 0.1, 'wireless', {
  powerW: 15,
  layer: 'audio',
});
add('backline', 'tuner', 'Accordatore / pedale', 'Tuner pedal', 0.15, 0.1, 0.05, 'box');

// ---------------------------------------------------------------- ARREDI
add('furniture', 'chair', 'Sedia', 'Chair', 0.45, 0.45, 0.9, 'chair', { shape: 'chair' });
add('furniture', 'chair-no-arms', 'Sedia senza braccioli (archi)', 'Armless chair', 0.45, 0.45, 0.85, 'chair', {
  shape: 'chair',
});
add('furniture', 'stool-bar', 'Sgabello alto', 'Bar stool', 0.4, 0.4, 0.75, 'stool', { shape: 'chair' });
add('furniture', 'stool-low', 'Sgabello basso', 'Low stool', 0.35, 0.35, 0.5, 'stool', { shape: 'chair' });
add('furniture', 'music-stand', 'Leggio', 'Music stand', 0.5, 0.4, 1.2, 'musicstand', { shape: 'stand' });
add('furniture', 'music-stand-light', 'Leggio con luce', 'Music stand with light', 0.5, 0.4, 1.2, 'musicstand', {
  shape: 'stand',
  powerW: 5,
});
add('furniture', 'conductor-podium', 'Podio direttore', 'Conductor podium', 1, 1, 0.2, 'riser', {
  shape: 'riser',
  layer: 'stage',
});
add('furniture', 'table-small', 'Tavolino', 'Side table', 0.6, 0.6, 0.75, 'table');
add('furniture', 'table-180', 'Tavolo 180×80', 'Table 180×80', 1.8, 0.8, 0.75, 'table');
add('furniture', 'table-120', 'Tavolo 120×60', 'Table 120×60', 1.2, 0.6, 0.75, 'table');
add('furniture', 'sofa', 'Divano', 'Sofa', 2, 0.9, 0.8, 'box');
add('furniture', 'water-towels', 'Postazione acqua e asciugamani', 'Water & towels station', 0.5, 0.4, 0.8, 'table');
add('furniture', 'setlist', 'Scaletta (posizione)', 'Setlist (position)', 0.3, 0.21, 0.01, 'box', { shape: 'zone' });
add('furniture', 'lectern', 'Leggio da conferenza', 'Lectern', 0.6, 0.5, 1.15, 'box');
add('furniture', 'mirror', 'Specchio', 'Mirror', 1, 0.05, 1.8, 'screen', { shape: 'screen' });

// ---------------------------------------------------------------- MICROFONI
const mics: [string, string, string, boolean, string?][] = [
  // [modello, tipo it, tipo en, phantom, glyph]
  ['SM58', 'Dinamico voce', 'Dynamic vocal', false],
  ['Beta58A', 'Dinamico voce supercardioide', 'Dynamic vocal supercardioid', false],
  ['SM57', 'Dinamico strumento', 'Dynamic instrument', false],
  ['Beta57A', 'Dinamico strumento supercardioide', 'Dynamic instrument supercardioid', false],
  ['Beta52A', 'Dinamico cassa', 'Dynamic kick', false],
  ['Beta91A', 'Condensatore boundary cassa', 'Boundary kick condenser', true],
  ['D112', 'Dinamico cassa', 'Dynamic kick', false],
  ['D6', 'Dinamico cassa', 'Dynamic kick', false],
  ['e602', 'Dinamico cassa/basso', 'Dynamic kick/bass', false],
  ['e604', 'Dinamico tom (clip)', 'Dynamic tom (clip)', false],
  ['e904', 'Dinamico tom (clip)', 'Dynamic tom (clip)', false],
  ['e906', 'Dinamico chitarra', 'Dynamic guitar', false],
  ['e609', 'Dinamico chitarra', 'Dynamic guitar', false],
  ['e935', 'Dinamico voce', 'Dynamic vocal', false],
  ['e945', 'Dinamico voce supercardioide', 'Dynamic vocal supercardioid', false],
  ['MD421', 'Dinamico multiuso', 'Dynamic multipurpose', false],
  ['MD441', 'Dinamico supercardioide', 'Dynamic supercardioid', false],
  ['M88', 'Dinamico ipercardioide', 'Dynamic hypercardioid', false],
  ['M201', 'Dinamico ipercardioide', 'Dynamic hypercardioid', false],
  ['OM7', 'Dinamico voce', 'Dynamic vocal', false],
  ['RE20', 'Dinamico broadcast', 'Dynamic broadcast', false],
  ['SM7B', 'Dinamico broadcast', 'Dynamic broadcast', false],
  ['Beta87A', 'Condensatore voce', 'Condenser vocal', true],
  ['KSM9', 'Condensatore voce', 'Condenser vocal', true],
  ['KMS105', 'Condensatore voce', 'Condenser vocal', true],
  ['e965', 'Condensatore voce', 'Condenser vocal', true],
  ['KM184', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['SM81', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['C451', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['NT5', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['KSM137', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['e914', 'Condensatore a matita', 'Small diaphragm condenser', true],
  ['C414', 'Condensatore diaframma largo', 'Large diaphragm condenser', true],
  ['C214', 'Condensatore diaframma largo', 'Large diaphragm condenser', true],
  ['AT4050', 'Condensatore diaframma largo', 'Large diaphragm condenser', true],
  ['U87', 'Condensatore diaframma largo', 'Large diaphragm condenser', true],
  ['TLM103', 'Condensatore diaframma largo', 'Large diaphragm condenser', true],
  ['R121', 'A nastro', 'Ribbon', false],
  ['M160', 'A nastro ipercardioide', 'Hypercardioid ribbon', false],
  ['DPA 4099', 'Miniatura per strumenti (clip)', 'Instrument miniature (clip)', true],
  ['DPA 4061', 'Miniatura omnidirezionale', 'Omni miniature', true],
  ['DPA 4088', 'Headset', 'Headset', true],
  ['Beta98', 'Miniatura cardioide (clip)', 'Mini cardioid (clip)', true],
  ['e908', 'Clip fiati', 'Horn clip', true],
  ['ATM350', 'Clip strumento', 'Instrument clip', true],
  ['B6', 'Lavalier omni', 'Omni lavalier', true],
  ['MKE2', 'Lavalier', 'Lavalier', true],
  ['MKH416', 'Shotgun', 'Shotgun', true],
  ['PCC160', 'Boundary (PZM)', 'Boundary (PZM)', true],
  ['MX412', 'Collo d’oca', 'Gooseneck', true],
  ['KSM8', 'Dinamico voce dualdyne', 'Dualdyne dynamic vocal', false],
  ['SM86', 'Condensatore voce', 'Condenser vocal', true],
  ['Beta56A', 'Dinamico tom/rullante', 'Dynamic tom/snare', false],
  ['i5', 'Dinamico rullante/chitarra', 'Dynamic snare/guitar', false],
  ['M80', 'Dinamico voce', 'Dynamic vocal', false],
  ['MD431', 'Dinamico voce supercardioide', 'Dynamic vocal supercardioid', false],
  ['e835', 'Dinamico voce', 'Dynamic vocal', false],
  ['ECM8000', 'Misura omni', 'Measurement omni', true],
];
for (const [model, it, en, p48] of mics) {
  const id = 'mic-' + model.toLowerCase().replace(/[^a-z0-9]+/g, '');
  add('mics', id, `${model} · ${it}`, `${model} · ${en}`, 0.25, 0.25, 1.2, 'mic', {
    shape: 'mic',
    model,
    tags: `microfono ${it} ${en}`,
    ch: [{ name: model, mic: model, p48 }],
  });
}
const wireless: [string, string, string, ChannelTpl][] = [
  [
    'wl-handheld',
    'Radiomicrofono palmare',
    'Wireless handheld',
    { name: 'WL Vx', mic: 'Radiomicrofono palmare', wl: true },
  ],
  ['wl-headset', 'Radiomicrofono headset', 'Wireless headset', { name: 'WL HS', mic: 'Bodypack + headset', wl: true }],
  [
    'wl-lavalier',
    'Radiomicrofono lavalier',
    'Wireless lavalier',
    { name: 'WL Lav', mic: 'Bodypack + lavalier', wl: true },
  ],
  [
    'wl-instrument',
    'Trasmettitore strumento',
    'Instrument transmitter',
    { name: 'WL Inst', mic: 'Bodypack strumento', wl: true },
  ],
];
for (const [id, it, en, ch] of wireless) add('mics', id, it, en, 0.25, 0.25, 1.2, 'mic', { shape: 'mic', ch: [ch] });
add('mics', 'ambient-pair', 'Coppia ambientali (pubblico)', 'Audience mic pair', 0.6, 0.3, 2.5, 'micstand', {
  shape: 'mic',
  ch: [
    { name: 'Amb L', mic: 'KM184', stand: 'Giraffa alta', p48: true, hpf: 80, group: 'Amb' },
    { name: 'Amb R', mic: 'KM184', stand: 'Giraffa alta', p48: true, hpf: 80, group: 'Amb' },
  ],
});
add(
  'mics',
  'wl-receiver-rack',
  'Rack ricevitori wireless (4)',
  'Wireless receiver rack (4)',
  0.55,
  0.6,
  0.5,
  'wireless',
  { powerW: 80 },
);
add('mics', 'antenna-dist', 'Distributore antenne', 'Antenna distribution', 0.5, 0.3, 0.1, 'antenna', { powerW: 30 });
add('mics', 'antenna-paddle', 'Antenna direttiva (paddle)', 'Paddle antenna', 0.3, 0.3, 2, 'antenna', {
  shape: 'tripod',
});

// ---------------------------------------------------------------- ASTE
const stands: [string, string, string, number][] = [
  ['straight-round', 'Asta dritta base tonda', 'Straight stand round base', 1.6],
  ['boom', 'Asta a giraffa', 'Boom stand', 1.6],
  ['boom-short', 'Giraffa corta', 'Short boom stand', 0.7],
  ['boom-tall', 'Giraffa alta (overhead)', 'Tall boom (overhead)', 2.4],
  ['tripod-straight', 'Asta dritta treppiede', 'Straight tripod stand', 1.6],
  ['desk', 'Asta da tavolo', 'Desk stand', 0.25],
  ['kick-stand', 'Asta bassa per cassa', 'Low kick stand', 0.4],
  ['clip', 'Clip per bordo tamburo', 'Drum rim clip', 0.15],
  ['stereo-bar', 'Barra stereo', 'Stereo bar', 0.05],
  ['speaker-pole', 'Palo per diffusore', 'Speaker pole', 1.2],
];
for (const [id, it, en, h] of stands)
  add(
    'stands',
    `stand-${id}`,
    it,
    en,
    id === 'clip' || id === 'stereo-bar' ? 0.15 : 0.55,
    id === 'clip' || id === 'stereo-bar' ? 0.15 : 0.55,
    h,
    id.startsWith('boom') ? 'boom' : 'micstand',
    { shape: 'tripod' },
  );

// ---------------------------------------------------------------- SEGNALE (DI, stagebox, snake)
add('signal', 'di-passive', 'DI passiva', 'Passive DI', 0.12, 0.1, 0.05, 'di', {
  ch: [{ name: 'DI', mic: 'DI passiva' }],
});
add('signal', 'di-active', 'DI attiva', 'Active DI', 0.12, 0.1, 0.05, 'di', {
  ch: [{ name: 'DI', mic: 'DI attiva', p48: true }],
});
add('signal', 'di-stereo', 'DI stereo', 'Stereo DI', 0.2, 0.12, 0.05, 'di', {
  ch: [
    { name: 'DI L', mic: 'DI stereo' },
    { name: 'DI R', mic: 'DI stereo' },
  ],
});
add('signal', 'di-laptop', 'DI per laptop/USB', 'Laptop/USB DI', 0.15, 0.1, 0.05, 'di', {
  ch: [
    { name: 'PC L', mic: 'DI USB' },
    { name: 'PC R', mic: 'DI USB' },
  ],
});
add('signal', 'di-rack-8', 'Rack DI 8 canali', '8-ch DI rack', 0.5, 0.3, 0.1, 'rack');
for (const n of [8, 12, 16, 24, 32, 48, 64])
  add(
    'signal',
    `stagebox-${n}`,
    `Stagebox ${n} in`,
    `Stagebox ${n} in`,
    n > 32 ? 0.55 : 0.45,
    n > 32 ? 0.5 : 0.35,
    n > 32 ? 0.5 : 0.3,
    'stagebox',
    {
      tags: `stagebox snake digitale ${n}`,
      powerW: n >= 16 ? 60 : 0,
      weightKg: 4 + n * 0.25,
    },
  );
for (const n of [4, 8, 12])
  add('signal', `subsnake-${n}`, `Sub-snake ${n} canali`, `Sub-snake ${n} ch`, 0.3, 0.2, 0.15, 'stagebox', {
    tags: 'sub snake ciabatta',
  });
add('signal', 'splitter-32', 'Splitter 32 canali (attivo)', 'Active 32-ch splitter', 0.5, 0.45, 0.2, 'splitter', {
  powerW: 60,
});
add('signal', 'splitter-passive', 'Splitter passivo 24 canali', 'Passive 24-ch splitter', 0.5, 0.4, 0.2, 'splitter');
add('signal', 'multicore-reel', 'Multicore su bobina (50 m)', 'Multicore reel (50 m)', 0.6, 0.6, 0.5, 'drum', {
  shape: 'cyl',
  weightKg: 40,
});
add('signal', 'fanout', 'Break-out box / fan-out', 'Break-out box / fan-out', 0.4, 0.3, 0.15, 'stagebox');
add('signal', 'patch-panel', 'Patch panel', 'Patch panel', 0.5, 0.15, 0.1, 'stagebox');
add('signal', 'network-switch', 'Switch di rete audio', 'Audio network switch', 0.45, 0.3, 0.05, 'rack', {
  powerW: 40,
});
add('signal', 'fibre-converter', 'Convertitore fibra', 'Fibre converter', 0.3, 0.2, 0.05, 'rack', { powerW: 20 });
add('signal', 'click-distro', 'Distribuzione click', 'Click distribution', 0.45, 0.25, 0.05, 'rack', { powerW: 20 });

// ---------------------------------------------------------------- MONITOR
add('monitors', 'wedge-12', 'Spia 12" coassiale', 'Wedge 12" coaxial', 0.6, 0.45, 0.35, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 300,
  weightKg: 17,
});
add('monitors', 'wedge-15', 'Spia 15"', 'Wedge 15"', 0.7, 0.5, 0.4, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 400,
  weightKg: 24,
});
add('monitors', 'wedge-12-low', 'Spia 12" low profile', 'Wedge 12" low profile', 0.65, 0.45, 0.28, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 300,
  weightKg: 16,
});
add('monitors', 'wedge-10', 'Spia 10" compatta', 'Wedge 10" compact', 0.45, 0.35, 0.28, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 200,
  weightKg: 10,
});
add('monitors', 'wedge-pair', 'Coppia spie (stesso mix)', 'Wedge pair (same mix)', 1.3, 0.5, 0.35, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 600,
  weightKg: 34,
});
add('monitors', 'hotspot', 'Monitor personale (hot spot)', 'Hot spot monitor', 0.25, 0.2, 0.2, 'wedge', {
  shape: 'wedge',
  output: 'wedge',
  powerW: 100,
});
add('monitors', 'drumfill', 'Drum fill (sub + top)', 'Drum fill (sub + top)', 0.7, 0.7, 1.3, 'speaker', {
  output: 'drumfill',
  powerW: 1200,
  weightKg: 70,
});
add('monitors', 'sidefill-l', 'Side-fill sinistro', 'Side-fill left', 0.7, 0.7, 1.8, 'speaker', {
  output: 'sidefill',
  powerW: 1600,
  weightKg: 100,
});
add('monitors', 'sidefill-r', 'Side-fill destro', 'Side-fill right', 0.7, 0.7, 1.8, 'speaker', {
  output: 'sidefill',
  powerW: 1600,
  weightKg: 100,
});
add('monitors', 'iem-pack', 'In-ear (ricevitore bodypack)', 'IEM bodypack receiver', 0.2, 0.15, 1, 'iem', {
  output: 'iem',
});
add('monitors', 'iem-wired', 'In-ear cablato (amp cuffia)', 'Wired IEM (headphone amp)', 0.2, 0.15, 1, 'iem', {
  output: 'iem',
  powerW: 10,
});
add('monitors', 'iem-tx', 'Trasmettitore IEM', 'IEM transmitter', 0.5, 0.3, 0.05, 'wireless', { powerW: 30 });
add('monitors', 'iem-rack-4', 'Rack IEM (4 trasmettitori)', 'IEM rack (4 transmitters)', 0.55, 0.6, 0.4, 'wireless', {
  powerW: 120,
  weightKg: 25,
});
add('monitors', 'personal-mixer', 'Mixer personale', 'Personal mixer', 0.3, 0.25, 1.1, 'mixer', { powerW: 15 });
add('monitors', 'monitor-console', 'Mixer monitor', 'Monitor console', 1.2, 0.8, 1.0, 'console', {
  powerW: 400,
  weightKg: 45,
});
add('monitors', 'monitor-world', 'Postazione monitor (regia di palco)', 'Monitor world', 3, 2.5, 0.01, 'zone', {
  shape: 'zone',
});
add('monitors', 'shaker', 'Shaker per sgabello batteria', 'Drum throne shaker', 0.3, 0.3, 0.1, 'shaker', {
  powerW: 200,
});
add('monitors', 'headphone-amp', 'Amplificatore cuffie', 'Headphone amp', 0.45, 0.25, 0.05, 'rack', { powerW: 20 });

// ---------------------------------------------------------------- PA
add('pa', 'la-small', 'Elemento line array piccolo', 'Line array element small', 0.6, 0.4, 0.2, 'linearray', {
  powerW: 400,
  weightKg: 22,
  z: 4,
});
add('pa', 'la-medium', 'Elemento line array medio', 'Line array element medium', 1.0, 0.5, 0.3, 'linearray', {
  powerW: 800,
  weightKg: 45,
  z: 5,
});
add('pa', 'la-large', 'Elemento line array grande', 'Line array element large', 1.35, 0.55, 0.4, 'linearray', {
  powerW: 1200,
  weightKg: 75,
  z: 6,
});
add('pa', 'la-hang-8', 'Cluster line array (8 elementi)', 'Line array hang (8 boxes)', 1.0, 0.6, 2.6, 'linearray', {
  powerW: 6400,
  weightKg: 400,
  z: 5,
});
add('pa', 'la-hang-12', 'Cluster line array (12 elementi)', 'Line array hang (12 boxes)', 1.35, 0.7, 4.5, 'linearray', {
  powerW: 14400,
  weightKg: 950,
  z: 6,
});
add(
  'pa',
  'la-ground',
  'Line array a terra (ground stack 4)',
  'Ground-stacked line array (4)',
  1.0,
  0.6,
  1.6,
  'linearray',
  { powerW: 3200, weightKg: 220 },
);
add('pa', 'sub-18', 'Sub 18"', 'Sub 18"', 0.7, 0.8, 0.6, 'sub', { powerW: 1200, weightKg: 70 });
add('pa', 'sub-218', 'Sub 2×18"', 'Sub 2×18"', 1.35, 0.8, 0.6, 'sub', { powerW: 2400, weightKg: 120 });
add('pa', 'sub-cardioid', 'Sub cardioide (3 elementi)', 'Cardioid sub block (3)', 0.7, 2.4, 0.6, 'sub', {
  powerW: 3600,
  weightKg: 210,
});
add('pa', 'sub-flown', 'Sub appeso', 'Flown sub', 1.0, 0.8, 0.6, 'sub', { powerW: 1600, weightKg: 90, z: 6 });
add('pa', 'point-12', 'Cassa punto-sorgente 12"', 'Point source 12"', 0.4, 0.35, 0.6, 'speaker', {
  powerW: 500,
  weightKg: 20,
});
add('pa', 'point-15', 'Cassa punto-sorgente 15"', 'Point source 15"', 0.45, 0.42, 0.7, 'speaker', {
  powerW: 700,
  weightKg: 28,
});
add('pa', 'point-on-pole', 'Cassa su palo (sub + top)', 'Speaker on pole (sub + top)', 0.6, 0.7, 2.2, 'speaker', {
  powerW: 1400,
  weightKg: 60,
});
add('pa', 'column-array', 'Diffusore a colonna', 'Column array', 0.3, 0.4, 2, 'speaker', { powerW: 600, weightKg: 25 });
add('pa', 'frontfill', 'Front fill', 'Front fill', 0.35, 0.3, 0.2, 'speaker', { powerW: 250, weightKg: 9 });
add('pa', 'outfill', 'Out fill', 'Out fill', 0.4, 0.35, 0.6, 'speaker', { powerW: 500, weightKg: 22, z: 4 });
add('pa', 'delay-tower', 'Torre delay', 'Delay tower', 1.2, 1.2, 6, 'truss', {
  shape: 'truss',
  powerW: 2400,
  weightKg: 300,
});
add('pa', 'delay-speaker', 'Diffusore delay', 'Delay speaker', 0.6, 0.45, 0.4, 'linearray', {
  powerW: 800,
  weightKg: 30,
  z: 4,
});
add('pa', 'amp-rack', 'Rack finali (4 canali ×2)', 'Amp rack (2×4 ch)', 0.6, 0.8, 1.2, 'rack', {
  powerW: 4000,
  weightKg: 120,
});
add('pa', 'processor-rack', 'Rack processori / DSP', 'Processor/DSP rack', 0.6, 0.6, 0.6, 'rack', {
  powerW: 300,
  weightKg: 35,
});
add('pa', 'pa-wing', 'Ala PA (posizione)', 'PA wing (position)', 3, 3, 0.01, 'zone', { shape: 'zone' });
add('pa', 'speaker-stand', 'Stativo per cassa', 'Speaker stand', 0.8, 0.8, 1.8, 'stand', { shape: 'tripod' });
add('pa', 'speaker-lift', 'Elevatore a manovella', 'Crank-up lift', 1.2, 1.2, 4, 'stand', {
  shape: 'tripod',
  weightKg: 80,
});

// ---------------------------------------------------------------- FOH / REGIA
add('foh', 'foh-digital-s', 'Mixer digitale compatto (16-24 ch)', 'Compact digital console', 0.6, 0.5, 1.0, 'console', {
  powerW: 150,
  weightKg: 12,
});
add('foh', 'foh-digital-m', 'Mixer digitale medio (32-48 ch)', 'Mid-size digital console', 1.0, 0.7, 1.0, 'console', {
  powerW: 300,
  weightKg: 30,
});
add('foh', 'foh-digital-l', 'Mixer digitale grande (64+ ch)', 'Large digital console', 1.6, 0.9, 1.0, 'console', {
  powerW: 600,
  weightKg: 70,
});
add('foh', 'foh-analog-16', 'Mixer analogico 16 canali', 'Analog console 16 ch', 0.7, 0.55, 1.0, 'console', {
  powerW: 100,
  weightKg: 15,
});
add('foh', 'foh-analog-32', 'Mixer analogico 32 canali', 'Analog console 32 ch', 1.4, 0.8, 1.0, 'console', {
  powerW: 300,
  weightKg: 50,
});
add('foh', 'foh-analog-48', 'Mixer analogico 48 canali', 'Analog console 48 ch', 2.0, 0.9, 1.0, 'console', {
  powerW: 450,
  weightKg: 85,
});
add('foh', 'foh-position', 'Postazione regia FOH', 'FOH position', 4, 3, 0.01, 'zone', { shape: 'zone' });
add('foh', 'foh-riser', 'Pedana regia', 'FOH riser', 4, 3, 0.4, 'riser', { shape: 'riser', layer: 'stage' });
add('foh', 'foh-tent', 'Gazebo regia', 'FOH tent', 4, 4, 2.5, 'tent', { shape: 'box', layer: 'stage' });
add('foh', 'foh-table', 'Tavolo regia', 'FOH desk', 2.4, 0.9, 0.9, 'table');
add('foh', 'outboard-rack', 'Rack outboard / FX', 'Outboard / FX rack', 0.55, 0.6, 0.8, 'rack', {
  powerW: 250,
  weightKg: 35,
});
add('foh', 'measure-mic', 'Microfono di misura', 'Measurement mic', 0.4, 0.4, 1.5, 'micstand', { shape: 'mic' });
add('foh', 'rec-rig', 'Registrazione multitraccia', 'Multitrack recorder', 0.45, 0.35, 1, 'laptop', { powerW: 120 });
add('foh', 'stream-encoder', 'Encoder streaming', 'Streaming encoder', 0.45, 0.3, 1, 'laptop', {
  powerW: 80,
  layer: 'video',
});
add('foh', 'broadcast-split', 'Split broadcast / OB van', 'Broadcast split / OB', 0.55, 0.45, 0.3, 'splitter', {
  powerW: 80,
});
add('foh', 'comms-base', 'Intercom (stazione base)', 'Intercom base station', 0.45, 0.3, 0.1, 'rack', { powerW: 50 });
add('foh', 'comms-beltpack', 'Intercom (beltpack)', 'Intercom beltpack', 0.15, 0.1, 1, 'iem');
add('foh', 'ups', 'UPS regia', 'FOH UPS', 0.45, 0.6, 0.4, 'power', { powerW: 50, weightKg: 30, layer: 'power' });

// ---------------------------------------------------------------- LUCI
const lights: [string, string, string, number, number, number, string, number, number][] = [
  ['mh-spot', 'Testa mobile spot', 'Moving head spot', 0.45, 0.4, 0.7, 'movinghead', 600, 30],
  ['mh-wash', 'Testa mobile wash', 'Moving head wash', 0.45, 0.4, 0.6, 'movinghead', 500, 25],
  ['mh-beam', 'Testa mobile beam', 'Moving head beam', 0.35, 0.3, 0.55, 'movinghead', 350, 18],
  ['mh-hybrid', 'Testa mobile ibrida', 'Moving head hybrid', 0.45, 0.4, 0.75, 'movinghead', 700, 35],
  ['mh-profile', 'Testa mobile profile', 'Moving head profile', 0.5, 0.45, 0.8, 'movinghead', 900, 40],
  ['mh-led-small', 'Testa mobile LED compatta', 'Compact LED moving head', 0.3, 0.25, 0.4, 'movinghead', 200, 8],
  ['par64', 'PAR 64', 'PAR 64', 0.3, 0.3, 0.45, 'par', 1000, 4],
  ['par-led', 'PAR LED RGBW', 'LED PAR RGBW', 0.28, 0.28, 0.3, 'par', 180, 4],
  ['par-led-outdoor', 'PAR LED IP65', 'IP65 LED PAR', 0.3, 0.3, 0.3, 'par', 200, 6],
  ['fresnel-1k', 'Fresnel 1 kW', 'Fresnel 1 kW', 0.3, 0.35, 0.35, 'par', 1000, 7],
  ['fresnel-2k', 'Fresnel 2 kW', 'Fresnel 2 kW', 0.4, 0.45, 0.45, 'par', 2000, 12],
  ['fresnel-led', 'Fresnel LED', 'LED Fresnel', 0.35, 0.35, 0.4, 'par', 300, 9],
  ['pc-1k', 'PC 1 kW', 'PC 1 kW', 0.3, 0.35, 0.35, 'par', 1000, 7],
  ['profile-750', 'Sagomatore 750 W', 'Ellipsoidal profile 750 W', 0.3, 0.7, 0.4, 'profile', 750, 8],
  ['profile-led', 'Sagomatore LED', 'LED profile', 0.3, 0.75, 0.4, 'profile', 300, 10],
  ['cyc-led', 'Cyclorama LED', 'LED cyc light', 0.5, 0.25, 0.4, 'blinder', 400, 9],
  ['blinder-2', 'Blinder 2 lampade', 'Blinder 2-lite', 0.6, 0.25, 0.3, 'blinder', 1300, 6],
  ['blinder-4', 'Blinder 4 lampade', 'Blinder 4-lite', 0.6, 0.25, 0.6, 'blinder', 2600, 10],
  ['blinder-8', 'Blinder 8 lampade', 'Blinder 8-lite', 1.1, 0.25, 0.6, 'blinder', 5200, 18],
  ['strobe', 'Strobo', 'Strobe', 0.5, 0.2, 0.25, 'strobe', 1500, 7],
  ['strobe-led', 'Strobo LED', 'LED strobe', 0.55, 0.2, 0.25, 'strobe', 800, 9],
  ['ledbar-1m', 'Barra LED 1 m', 'LED bar 1 m', 1, 0.1, 0.1, 'ledbar', 150, 4],
  ['ledbar-05', 'Barra LED 0,5 m', 'LED bar 0.5 m', 0.5, 0.1, 0.1, 'ledbar', 80, 2],
  ['pixelbar', 'Barra pixel 1 m', 'Pixel bar 1 m', 1, 0.1, 0.12, 'ledbar', 200, 5],
  ['followspot', 'Seguipersona', 'Follow spot', 0.5, 1.4, 1.6, 'profile', 2000, 60],
  ['uv-bar', 'Barra UV', 'UV bar', 1, 0.1, 0.1, 'ledbar', 100, 3],
  ['floor-can', 'Faro a pavimento', 'Floor can', 0.3, 0.3, 0.3, 'par', 180, 4],
  ['mirrorball', 'Sfera a specchi', 'Mirror ball', 0.5, 0.5, 0.5, 'mirrorball', 20, 6],
  [
    'laser',
    'Laser show (con operatore abilitato)',
    'Show laser (licensed operator)',
    0.35,
    0.3,
    0.2,
    'profile',
    150,
    6,
  ],
  ['worklight', 'Luce di servizio', 'Work light', 0.3, 0.2, 0.3, 'par', 50, 2],
  ['houselight', 'Luci sala', 'House light', 0.4, 0.4, 0.3, 'par', 100, 3],
  ['courtesy', 'Luce di cortesia', 'Courtesy light', 0.2, 0.1, 0.1, 'ledbar', 10, 1],
  ['bluelight', 'Luce blu di servizio palco', 'Blue running light', 0.2, 0.1, 0.1, 'ledbar', 10, 1],
];
for (const [id, it, en, w, d, h, g, pw, kg] of lights)
  add('lights', `light-${id}`, it, en, w, d, h, g, {
    shape: 'light',
    powerW: pw,
    weightKg: kg,
    z: id.startsWith('floor') || id === 'worklight' ? 0 : 5,
  });
add('lights', 'hazer', 'Macchina hazer', 'Hazer', 0.5, 0.3, 0.3, 'haze', { powerW: 1500, weightKg: 15 });
add('lights', 'fog', 'Macchina del fumo', 'Fog machine', 0.55, 0.3, 0.25, 'haze', { powerW: 1500, weightKg: 12 });
add('lights', 'low-fog', 'Fumo basso', 'Low fog', 0.8, 0.5, 0.5, 'haze', { powerW: 3000, weightKg: 45 });
add('lights', 'fan', 'Ventilatore effetti', 'Effect fan', 0.6, 0.3, 0.6, 'fan', { powerW: 300, weightKg: 15 });
add('lights', 'light-console', 'Console luci', 'Lighting console', 1.2, 0.7, 1.0, 'console', {
  powerW: 400,
  weightKg: 35,
});
add('lights', 'light-console-s', 'Console luci compatta', 'Compact lighting console', 0.6, 0.45, 1.0, 'console', {
  powerW: 150,
  weightKg: 12,
});
add('lights', 'dimmer-rack', 'Rack dimmer 12 canali', '12-ch dimmer rack', 0.55, 0.6, 0.5, 'rack', {
  powerW: 200,
  weightKg: 35,
  layer: 'power',
});
add('lights', 'dmx-splitter', 'Splitter DMX', 'DMX splitter', 0.45, 0.2, 0.05, 'rack', { powerW: 20 });
add('lights', 'dmx-node', 'Nodo Art-Net/sACN', 'Art-Net/sACN node', 0.3, 0.2, 0.05, 'rack', { powerW: 20 });
add('lights', 'light-stand', 'Stativo luci', 'Lighting stand', 1, 1, 2.5, 'stand', { shape: 'tripod' });
add('lights', 'tbar', 'T-bar su stativo', 'T-bar on stand', 1.2, 1, 2.5, 'stand', { shape: 'tripod' });
add('lights', 'boom-light', 'Boom laterale (danza)', 'Side boom (dance)', 0.5, 0.5, 2.5, 'stand', { shape: 'tripod' });

// ---------------------------------------------------------------- RIGGING
for (const [l, tri] of [
  [1, false],
  [2, false],
  [3, false],
  [4, false],
  [1, true],
  [2, true],
  [3, true],
] as const)
  add(
    'rigging',
    `truss-${tri ? 'tri' : 'sq'}-${l}m`,
    `Truss ${tri ? 'triangolare' : 'quadrato'} ${l} m`,
    `${tri ? 'Triangle' : 'Square'} truss ${l} m`,
    l,
    0.3,
    0.3,
    'truss',
    {
      shape: 'truss',
      z: 6,
      weightKg: Math.round(l * (tri ? 5 : 7)),
    },
  );
for (const l of [6, 8, 10, 12, 14])
  add('rigging', `truss-run-${l}m`, `Americana ${l} m`, `Truss span ${l} m`, l, 0.3, 0.3, 'truss', {
    shape: 'truss',
    z: 6,
    weightKg: l * 7,
  });
add('rigging', 'truss-corner', 'Angolare truss', 'Truss corner', 0.5, 0.5, 0.5, 'truss', {
  shape: 'truss',
  z: 6,
  weightKg: 8,
});
add('rigging', 'truss-tower', 'Torre ground support', 'Ground support tower', 0.5, 0.5, 7, 'truss', {
  shape: 'truss',
  weightKg: 120,
});
add('rigging', 'truss-base', 'Base truss', 'Truss base plate', 1, 1, 0.05, 'box', { weightKg: 40 });
add('rigging', 'goalpost', 'Portale (goal post) 8 m', 'Goal post 8 m', 8, 0.4, 5, 'truss', {
  shape: 'truss',
  weightKg: 200,
});
add('rigging', 'motor-05t', 'Paranco 0,5 t', 'Chain hoist 0.5 t', 0.4, 0.4, 0.5, 'motor', {
  z: 8,
  powerW: 800,
  weightKg: 35,
});
add('rigging', 'motor-1t', 'Paranco 1 t', 'Chain hoist 1 t', 0.45, 0.45, 0.6, 'motor', {
  z: 8,
  powerW: 1100,
  weightKg: 50,
});
add('rigging', 'motor-2t', 'Paranco 2 t', 'Chain hoist 2 t', 0.5, 0.5, 0.7, 'motor', {
  z: 8,
  powerW: 1500,
  weightKg: 75,
});
add('rigging', 'motor-controller', 'Centralina motori 8 canali', '8-way motor controller', 0.55, 0.6, 0.4, 'rack', {
  powerW: 100,
  weightKg: 30,
  layer: 'power',
});
add('rigging', 'rigging-point', 'Punto di appendimento', 'Rigging point', 0.3, 0.3, 0.1, 'motor', { z: 10 });
add('rigging', 'spansets', 'Kit brache e grilli', 'Spansets & shackles kit', 0.5, 0.4, 0.3, 'case', { weightKg: 25 });

// ---------------------------------------------------------------- VIDEO
for (const [w, h] of [
  [2, 1.5],
  [3, 2],
  [4, 2.5],
  [5, 3],
  [6, 3.5],
  [8, 4.5],
  [10, 5.5],
] as const)
  add('video', `ledwall-${w}x${h}`, `LED wall ${w}×${h} m`, `LED wall ${w}×${h} m`, w, 0.15, h, 'ledwall', {
    shape: 'screen',
    powerW: Math.round(w * h * 250),
    weightKg: Math.round(w * h * 30),
    z: 0.5,
  });
add('video', 'led-panel', 'Pannello LED 0,5×0,5 m', 'LED panel 0.5×0.5 m', 0.5, 0.1, 0.5, 'ledwall', {
  shape: 'screen',
  powerW: 80,
  weightKg: 8,
});
add('video', 'led-panel-1x05', 'Pannello LED 1×0,5 m', 'LED panel 1×0.5 m', 1, 0.1, 0.5, 'ledwall', {
  shape: 'screen',
  powerW: 150,
  weightKg: 13,
});
add('video', 'led-processor', 'Processore LED', 'LED processor', 0.45, 0.35, 0.1, 'rack', { powerW: 100 });
for (const [s, w] of [
  [3, 3],
  [4, 4],
  [5, 5],
  [6, 6],
] as const)
  add(
    'video',
    `screen-${s}m`,
    `Schermo proiezione ${s} m (16:9)`,
    `Projection screen ${s} m (16:9)`,
    w,
    0.1,
    (w * 9) / 16,
    'screen',
    { shape: 'screen', z: 1 },
  );
add('video', 'screen-rear', 'Schermo retroproiezione', 'Rear projection screen', 4, 0.1, 2.25, 'screen', {
  shape: 'screen',
  z: 1,
});
add('video', 'projector-s', 'Proiettore 6.000 lm', 'Projector 6,000 lm', 0.5, 0.45, 0.2, 'projector', {
  powerW: 450,
  weightKg: 12,
});
add('video', 'projector-l', 'Proiettore 20.000 lm', 'Projector 20,000 lm', 0.7, 0.9, 0.4, 'projector', {
  powerW: 2000,
  weightKg: 60,
});
add('video', 'tv-55', 'Monitor TV 55"', 'TV display 55"', 1.25, 0.1, 0.72, 'monitor', {
  shape: 'screen',
  powerW: 150,
  z: 1,
});
add('video', 'tv-65', 'Monitor TV 65"', 'TV display 65"', 1.45, 0.1, 0.84, 'monitor', {
  shape: 'screen',
  powerW: 200,
  z: 1,
});
add('video', 'tv-75', 'Monitor TV 75"', 'TV display 75"', 1.68, 0.1, 0.97, 'monitor', {
  shape: 'screen',
  powerW: 250,
  z: 1,
});
add('video', 'confidence', 'Monitor di cortesia (confidence)', 'Confidence monitor', 0.8, 0.4, 0.5, 'monitor', {
  shape: 'wedge',
  powerW: 100,
});
add('video', 'cam-tripod', 'Telecamera su treppiede', 'Camera on tripod', 0.8, 0.8, 1.6, 'camera', {
  shape: 'tripod',
  powerW: 60,
});
add('video', 'cam-ptz', 'Telecamera PTZ', 'PTZ camera', 0.25, 0.25, 0.3, 'camera', { powerW: 30, z: 3 });
add('video', 'cam-handheld', 'Telecamera a spalla', 'Handheld camera', 0.4, 0.6, 1.6, 'camera', { powerW: 40 });
add('video', 'cam-jib', 'Jib / gru', 'Camera jib', 1.2, 4, 2.5, 'camera', { powerW: 100, weightKg: 150 });
add('video', 'cam-dolly', 'Dolly su binario', 'Dolly on track', 1, 6, 1.6, 'camera', { weightKg: 200 });
add('video', 'video-switcher', 'Mixer video (switcher)', 'Video switcher', 0.7, 0.45, 1, 'console', { powerW: 150 });
add('video', 'media-server', 'Media server', 'Media server', 0.55, 0.7, 0.2, 'rack', { powerW: 800, weightKg: 25 });
add('video', 'video-desk', 'Regia video', 'Video control desk', 3, 1, 1, 'table', { powerW: 1500 });
add('video', 'teleprompter', 'Teleprompter', 'Teleprompter', 0.6, 0.6, 1.4, 'monitor', { shape: 'wedge', powerW: 60 });
add('video', 'video-recorder', 'Registratore video', 'Video recorder', 0.45, 0.3, 0.1, 'rack', { powerW: 50 });
add('video', 'video-converter', 'Convertitore SDI/HDMI', 'SDI/HDMI converter', 0.15, 0.1, 0.05, 'rack', { powerW: 10 });

// ---------------------------------------------------------------- CORRENTE
const distros: [string, string, string, number, number][] = [
  ['distro-125', 'Quadro elettrico 125 A trifase', 'Power distro 125 A 3-phase', 0.8, 0.6],
  ['distro-63', 'Quadro elettrico 63 A trifase', 'Power distro 63 A 3-phase', 0.6, 0.5],
  ['distro-32', 'Quadro elettrico 32 A trifase', 'Power distro 32 A 3-phase', 0.5, 0.4],
  ['distro-16', 'Quadro elettrico 16 A monofase', 'Power distro 16 A single-phase', 0.4, 0.3],
  ['distro-audio', 'Quadro audio dedicato', 'Dedicated audio distro', 0.5, 0.4],
  ['distro-lights', 'Quadro luci', 'Lighting distro', 0.6, 0.5],
];
for (const [id, it, en, w, d] of distros) add('power', id, it, en, w, d, 0.5, 'power', { weightKg: 30 });
const sockets: [string, string, string][] = [
  ['cee-16-1', 'Presa CEE 16 A monofase (blu)', 'CEE 16 A single-phase (blue)'],
  ['cee-32-1', 'Presa CEE 32 A monofase (blu)', 'CEE 32 A single-phase (blue)'],
  ['cee-16-3', 'Presa CEE 16 A trifase (rossa)', 'CEE 16 A 3-phase (red)'],
  ['cee-32-3', 'Presa CEE 32 A trifase (rossa)', 'CEE 32 A 3-phase (red)'],
  ['cee-63-3', 'Presa CEE 63 A trifase (rossa)', 'CEE 63 A 3-phase (red)'],
  ['cee-125-3', 'Presa CEE 125 A trifase (rossa)', 'CEE 125 A 3-phase (red)'],
  ['schuko', 'Presa Schuko 230 V', 'Schuko outlet 230 V'],
  ['powercon', 'Uscita powerCON', 'powerCON outlet'],
  ['powercon-true1', 'Uscita powerCON TRUE1', 'powerCON TRUE1 outlet'],
];
for (const [id, it, en] of sockets) add('power', `socket-${id}`, it, en, 0.25, 0.25, 0.1, 'socket');
add('power', 'power-strip-6', 'Multipresa 6 posti', '6-way power strip', 0.45, 0.08, 0.05, 'ledbar');
add('power', 'power-strip-3', 'Multipresa 3 posti', '3-way power strip', 0.3, 0.08, 0.05, 'ledbar');
add('power', 'power-drop', 'Punto corrente sul palco (drop)', 'Stage power drop', 0.3, 0.3, 0.1, 'socket');
add('power', 'generator-60', 'Gruppo elettrogeno 60 kVA', 'Generator 60 kVA', 3, 1.2, 1.6, 'power', { weightKg: 1500 });
add('power', 'generator-100', 'Gruppo elettrogeno 100 kVA', 'Generator 100 kVA', 3.6, 1.3, 1.8, 'power', {
  weightKg: 2200,
});
add('power', 'ups-stage', 'UPS palco', 'Stage UPS', 0.45, 0.6, 0.4, 'power', { weightKg: 30 });
add('power', 'voltage-reg', 'Stabilizzatore di tensione', 'Voltage regulator', 0.4, 0.4, 0.3, 'power', {
  weightKg: 25,
});
add('power', 'cable-ramp', 'Passacavi 1 m', 'Cable ramp 1 m', 1, 0.5, 0.06, 'ramp', { layer: 'safety' });
add('power', 'cable-ramp-5ch', 'Passacavi 5 canali 0,9 m', '5-channel cable ramp 0.9 m', 0.9, 0.6, 0.07, 'ramp', {
  layer: 'safety',
});
add('power', 'cable-tray', 'Canalina / cable tray', 'Cable tray', 2, 0.2, 0.1, 'ramp', { layer: 'cables' });
add('power', 'earth-rod', 'Picchetto di terra', 'Earth rod', 0.2, 0.2, 0.1, 'socket');

// ---------------------------------------------------------------- CAVI (tratte disegnabili)
const cables: [string, string, string, string][] = [
  ['xlr', 'Tratta XLR', 'XLR run', 'XLR'],
  ['jack', 'Tratta jack', 'Jack run', 'Jack'],
  ['speakon', 'Tratta speakON', 'speakON run', 'speakON'],
  ['cat', 'Tratta CAT6/etherCON', 'CAT6/etherCON run', 'CAT6'],
  ['fibre', 'Tratta fibra ottica', 'Fibre run', 'Fibra'],
  ['multicore', 'Tratta multicore', 'Multicore run', 'Multicore'],
  ['power16', 'Tratta corrente 16 A', '16 A power run', 'CEE 16A'],
  ['power32', 'Tratta corrente 32 A', '32 A power run', 'CEE 32A'],
  ['power63', 'Tratta corrente 63 A', '63 A power run', 'CEE 63A'],
  ['powercon', 'Tratta powerCON', 'powerCON run', 'powerCON'],
  ['dmx', 'Tratta DMX', 'DMX run', 'DMX'],
  ['sdi', 'Tratta SDI/BNC', 'SDI/BNC run', 'SDI'],
  ['hdmi', 'Tratta HDMI', 'HDMI run', 'HDMI'],
  ['midi', 'Tratta MIDI', 'MIDI run', 'MIDI'],
];
for (const [id, it, en, ct] of cables)
  add('cables', `cable-${id}`, it, en, 2, 0.1, 0.02, 'cable', {
    kind: 'cable',
    cableType: ct,
    layer: id.startsWith('power') ? 'power' : 'cables',
    shape: 'box',
  });

// ---------------------------------------------------------------- SICUREZZA
add('safety', 'exit', 'Uscita di emergenza', 'Emergency exit', 1.2, 0.3, 2.2, 'exit', {
  shape: 'screen',
  color: '#16a34a',
});
add('safety', 'escape-route', 'Via di fuga', 'Escape route', 1.2, 4, 0.01, 'exit', { shape: 'zone', color: '#16a34a' });
add('safety', 'assembly-point', 'Punto di raccolta', 'Assembly point', 2, 2, 0.01, 'zone', {
  shape: 'zone',
  color: '#16a34a',
});
add('safety', 'extinguisher-co2', 'Estintore CO₂', 'CO₂ extinguisher', 0.25, 0.25, 0.7, 'extinguisher', {
  shape: 'cyl',
  color: '#dc2626',
});
add('safety', 'extinguisher-powder', 'Estintore a polvere', 'Powder extinguisher', 0.25, 0.25, 0.6, 'extinguisher', {
  shape: 'cyl',
  color: '#dc2626',
});
add('safety', 'fire-blanket', 'Coperta antifiamma', 'Fire blanket', 0.3, 0.1, 0.3, 'box', { color: '#dc2626' });
add('safety', 'first-aid', 'Primo soccorso', 'First aid', 0.4, 0.3, 0.3, 'firstaid', { color: '#16a34a' });
add('safety', 'defibrillator', 'Defibrillatore (DAE)', 'Defibrillator (AED)', 0.35, 0.2, 0.4, 'firstaid', {
  color: '#16a34a',
});
add('safety', 'barrier-1m', 'Transenna 1 m', 'Barrier 1 m', 1, 0.1, 1.1, 'barrier', { shape: 'screen' });
add('safety', 'barrier-2m', 'Transenna 2 m', 'Barrier 2 m', 2, 0.1, 1.1, 'barrier', { shape: 'screen' });
add('safety', 'crowd-barrier', 'Barriera antipanico (1 m)', 'Crowd barrier (1 m)', 1, 1.1, 1.2, 'barrier', {
  shape: 'box',
  weightKg: 70,
});
add('safety', 'crowd-barrier-corner', 'Barriera antipanico angolare', 'Crowd barrier corner', 1, 1, 1.2, 'barrier', {
  shape: 'box',
});
add('safety', 'pit-zone', 'Pit / fossa sicurezza', 'Security pit', 10, 1.5, 0.01, 'zone', { shape: 'zone' });
add('safety', 'handrail', 'Parapetto 2 m', 'Handrail 2 m', 2, 0.05, 1.1, 'barrier', { shape: 'screen' });
add('safety', 'safety-sign', 'Cartello di sicurezza', 'Safety sign', 0.4, 0.05, 0.4, 'box', {
  shape: 'screen',
  color: '#f59e0b',
});
add('safety', 'hazard-zone', 'Area interdetta', 'Restricted area', 2, 2, 0.01, 'zone', {
  shape: 'zone',
  color: '#dc2626',
});
add('safety', 'edge-marking', 'Segnalazione bordo palco', 'Stage edge marking', 4, 0.05, 0.01, 'ledbar', {
  shape: 'zone',
  color: '#f59e0b',
});
add('safety', 'emergency-light', 'Luce di emergenza', 'Emergency light', 0.3, 0.1, 0.15, 'ledbar', {
  powerW: 10,
  color: '#16a34a',
});

// ---------------------------------------------------------------- LOGISTICA
const zones: [string, string, string, number, number][] = [
  ['dressing-room', 'Camerino', 'Dressing room', 4, 3],
  ['load-in', 'Area carico/scarico', 'Load-in area', 6, 4],
  ['foh-zone', 'Zona regia', 'FOH zone', 5, 4],
  ['catering', 'Zona catering', 'Catering area', 5, 4],
  ['production-office', 'Ufficio produzione', 'Production office', 4, 3],
  ['backstage', 'Backstage', 'Backstage', 6, 4],
  ['storage', 'Deposito flight case', 'Case storage', 4, 3],
  ['merch', 'Banco merchandising', 'Merch stand', 3, 1.5],
  ['bar', 'Bar', 'Bar', 5, 2],
  ['toilets', 'Servizi igienici', 'Toilets', 3, 2],
  ['parking', 'Parcheggio mezzi', 'Vehicle parking', 8, 5],
  ['press', 'Area stampa', 'Press area', 4, 3],
  ['guest', 'Area ospiti', 'Guest area', 4, 3],
  ['quick-change', 'Cambio rapido', 'Quick change', 2, 2],
  ['ticket', 'Biglietteria', 'Box office', 3, 2],
];
for (const [id, it, en, w, d] of zones) add('logistics', `zone-${id}`, it, en, w, d, 0.01, 'zone', { shape: 'zone' });
add('logistics', 'truck-18', 'Bilico / camion 18 t', 'Truck 18 t', 2.5, 12, 3.8, 'vehicle', { shape: 'box' });
add('logistics', 'truck-75', 'Camion 7,5 t', 'Truck 7.5 t', 2.4, 7.5, 3.2, 'vehicle', { shape: 'box' });
add('logistics', 'van', 'Furgone', 'Van', 2, 5.5, 2.5, 'vehicle', { shape: 'box' });
add('logistics', 'forklift', 'Muletto', 'Forklift', 1.2, 2.5, 2.1, 'vehicle', { shape: 'box' });
add('logistics', 'flightcase-s', 'Flight case piccolo', 'Small flight case', 0.6, 0.6, 0.6, 'case');
add('logistics', 'flightcase-m', 'Flight case medio', 'Medium flight case', 1.2, 0.6, 0.8, 'case');
add('logistics', 'flightcase-l', 'Flight case grande', 'Large flight case', 1.2, 0.8, 1.2, 'case');
add('logistics', 'dolly', 'Carrello (dolly)', 'Dolly', 0.6, 0.6, 0.15, 'case');
add('logistics', 'pallet', 'Bancale', 'Pallet', 1.2, 0.8, 0.15, 'case');
add('logistics', 'ladder', 'Scala a pioli', 'Ladder', 0.6, 1.8, 2.5, 'stairs');
add('logistics', 'scissor-lift', 'Piattaforma elevatrice', 'Scissor lift', 1.2, 2.5, 2.2, 'vehicle', { powerW: 3000 });

// ---------------------------------------------------------------- ANNOTAZIONI
add('annotations', 'note-text', 'Testo', 'Text', 2, 0.5, 0, 'box', { kind: 'text', shape: 'zone' });
add('annotations', 'note-arrow', 'Freccia', 'Arrow', 2, 0.2, 0, 'box', { kind: 'arrow', shape: 'zone' });
add('annotations', 'note-callout', 'Callout (nota con freccia)', 'Callout', 2, 0.8, 0, 'box', {
  kind: 'callout',
  shape: 'zone',
});
add('annotations', 'note-dimension', 'Quota manuale', 'Manual dimension', 3, 0.2, 0, 'box', {
  kind: 'dimension',
  shape: 'zone',
});
add('annotations', 'note-legend', 'Legenda automatica', 'Auto legend', 3, 2, 0, 'box', {
  kind: 'legend',
  shape: 'zone',
});
add('annotations', 'note-audience', 'Freccia «Pubblico»', '“Audience” arrow', 2, 0.6, 0, 'box', {
  kind: 'arrow',
  shape: 'zone',
});
add('annotations', 'note-north', 'Nord', 'North arrow', 0.8, 0.8, 0, 'box', { kind: 'arrow', shape: 'zone' });
add('annotations', 'note-zone', 'Area evidenziata', 'Highlighted area', 3, 2, 0, 'zone', { shape: 'zone' });

function applySymbols(i: LibraryItem) {
  i.family = FAMILY_BY_ITEM.get(i.id) ?? i.glyph;
  i.glyph = GLYPH_BY_ITEM.get(i.id) ?? i.family;
}
for (const i of items) applySymbols(i);

export const LIBRARY: LibraryItem[] = items;
export const LIBRARY_BY_ID: Map<string, LibraryItem> = new Map(items.map((i) => [i.id, i]));

export function getItem(id: string): LibraryItem | undefined {
  return LIBRARY_BY_ID.get(id);
}

/** aggiunge elementi al catalogo dopo l'avvio (modelli di marca caricati a richiesta) */
export function extendLibrary(register: (addFn: typeof add) => void): void {
  const from = items.length;
  register(add);
  for (const i of items.slice(from)) {
    applySymbols(i);
    LIBRARY_BY_ID.set(i.id, i);
  }
}
