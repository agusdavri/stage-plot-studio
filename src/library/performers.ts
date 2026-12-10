/**
 * Musicisti della vista 3D: per ogni strumento suonato la scena 3D mostra una persona
 * nella posa giusta (in piedi con la chitarra a tracolla, dietro la tastiera, seduta
 * alla batteria...). Solo 3D: la pianta non cambia.
 *
 * Più strumenti della stessa persona diventano UN musicista:
 * - campo `performer` dell'oggetto (pannello Proprietà): stesso nome = stessa persona,
 *   "-" = nessun musicista (strumento di scorta);
 * - senza nome, raggruppamento automatico per vicinanza: tastiere entro 1,5 m tra loro,
 *   chitarre con chitarre, bassi con bassi, percussioni con percussioni; un microfono
 *   voce è del musicista se il microfono, o il posto di chi ci canterebbe, è vicino al
 *   posto del musicista entro 1,2 m (chitarrista che canta, batterista ai cori);
 * - una persona già disegnata in pianta vicino agli strumenti (o con lo stesso nome) è
 *   lei il musicista: nessuna figura in più.
 *
 * Funzioni pure, senza Three.js: le usano la scena 3D e il pannello Proprietà.
 */
import { isObjectVisible } from '../model/ops';
import type { Project, Scene, SceneObject } from '../model/schema';
import { resolveItem, type LibraryItem } from './index';

/** valore di `performer` che esclude lo strumento (nessun musicista) */
export const NO_PERFORMER = '-';

export type PlayKind =
  | 'drums'
  | 'keys'
  | 'piano'
  | 'upright'
  | 'organ'
  | 'guitar'
  | 'bass'
  | 'violin'
  | 'cello'
  | 'dbass'
  | 'harp'
  | 'steel'
  | 'wind'
  | 'perc'
  | 'mallets'
  | 'cajon'
  | 'dj'
  | 'accordion'
  | 'vocal';

/** famiglie che si fondono tra loro in automatico (stessa persona) */
type Family = 'drums' | 'keys' | 'guitar' | 'bass' | 'strings' | 'wind' | 'perc' | 'dj' | 'vocal' | 'other';

const FAMILY: Record<PlayKind, Family> = {
  drums: 'drums',
  keys: 'keys',
  piano: 'keys',
  upright: 'keys',
  organ: 'keys',
  guitar: 'guitar',
  bass: 'bass',
  violin: 'strings',
  cello: 'strings',
  dbass: 'strings',
  harp: 'other',
  steel: 'other',
  wind: 'wind',
  perc: 'perc',
  mallets: 'perc',
  cajon: 'perc',
  dj: 'dj',
  accordion: 'other',
  vocal: 'vocal',
};

/** quale strumento decide posa e posto quando una persona ne suona più di uno */
const PRIORITY: Record<PlayKind, number> = {
  drums: 10,
  piano: 9,
  upright: 9,
  organ: 8,
  keys: 8,
  dj: 7,
  harp: 6,
  steel: 6,
  mallets: 6,
  perc: 5,
  cajon: 5,
  cello: 5,
  dbass: 5,
  bass: 4,
  guitar: 4,
  violin: 4,
  accordion: 3,
  wind: 3,
  vocal: 1,
};

/** famiglie che una persona può suonare in più esemplari vicini */
const MERGE = new Set<Family>(['keys', 'guitar', 'bass', 'perc']);

/** strumenti che il musicista prende in mano: in 3D sul supporto resta solo il supporto */
const HELD = new Set<PlayKind>(['guitar', 'bass', 'violin', 'wind']);

/** che strumento è (o null se non è suonato da una persona) */
export function playKind(item: LibraryItem | undefined): PlayKind | null {
  if (!item) return null;
  const g = item.family ?? item.glyph;
  const id = item.id;
  switch (item.cat) {
    case 'drums':
      return g === 'drumkit' || g === 'edrum' || id.startsWith('drumkit') ? 'drums' : null;
    case 'percussion':
      if (g === 'cajon') return 'cajon';
      if (g === 'mallets' || g === 'timpani') return 'mallets';
      return 'perc';
    case 'keys':
      if (g === 'grandpiano') return 'piano';
      if (g === 'upright') return 'upright';
      if (g === 'accordion') return 'accordion';
      if (g === 'kbdstand' || g === 'bench' || item.shape === 'chair') return null;
      if (id === 'organ-tonewheel' || id === 'harmonium') return 'organ';
      return 'keys';
    case 'guitars':
      if (g === 'steel') return 'steel';
      if (g === 'keyboard') return 'keys'; // synth bass
      return /bass/i.test(`${id} ${g}`) ? 'bass' : 'guitar';
    case 'orchestra':
      if (item.shape === 'zone') return null;
      if (id === 'cello') return 'cello';
      if (id === 'double-bass') return 'dbass';
      if (g === 'violin') return 'violin';
      if (g === 'harp') return 'harp';
      if (g === 'harmonica') return null;
      if (g === 'lute' || g === 'sitar' || g === 'guitar') return 'guitar';
      return 'wind';
    case 'voices':
      return /^vox-(lead|back)|^beatbox/.test(id) ? 'vocal' : null;
    case 'electronic':
      return g === 'dj' || g === 'turntable' ? 'dj' : null;
  }
  return null;
}

/** lo strumento tenuto in mano dal musicista: sul supporto resta solo il supporto */
export const isHeldKind = (k: PlayKind) => HELD.has(k);

export interface PerformerGroup {
  /** chiave stabile: "name:<nome>" oppure "auto:<id strumento principale>" */
  key: string;
  /** nome scelto dall'utente ('' se automatico) */
  name: string;
  /** strumento che decide posa e posto */
  primary: SceneObject;
  kind: PlayKind;
  members: SceneObject[];
  /** microfono voce del musicista (decide il posto di chi suona in piedi) */
  mic?: SceneObject;
  /** strumento preso in mano (chitarra, basso, violino, fiati) */
  held?: SceneObject;
  /** persona già in pianta che fa da musicista: nessuna figura generata */
  claimedBy?: SceneObject;
  /** posto del musicista in pianta e verso in cui guarda (gradi, come `rotation`) */
  x: number;
  y: number;
  rotation: number;
  /** seduto: altezza della seduta e se va disegnata (sgabello/panca) o c'è già */
  seat?: { h: number; draw: 'bench' | 'stool' | null };
}

/** da coordinate locali dell'oggetto (x, z 3D = y pianta) a coordinate di pianta */
function toPlan(o: SceneObject, lx: number, lz: number): { x: number; y: number } {
  const a = (o.rotation * Math.PI) / 180;
  // in 3D il contenitore ruota di -rotation attorno a y
  const c = Math.cos(-a);
  const s = Math.sin(-a);
  return { x: o.x + lx * c + lz * s, y: o.y - lx * s + lz * c };
}

/** distanza di un punto dal rettangolo (ruotato) dell'oggetto */
function distToRect(o: SceneObject, x: number, y: number): number {
  const a = (o.rotation * Math.PI) / 180;
  const dx = x - o.x;
  const dy = y - o.y;
  const lx = dx * Math.cos(a) + dy * Math.sin(a);
  const ly = -dx * Math.sin(a) + dy * Math.cos(a);
  const ex = Math.max(0, Math.abs(lx) - o.w / 2);
  const ey = Math.max(0, Math.abs(ly) - o.d / 2);
  return Math.hypot(ex, ey);
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** distanza dal microfono a cui sta chi canta (asta dritta o a giraffa) */
function micGap(mic: SceneObject, project?: Project): number {
  const g = resolveItem(mic.type, project);
  return (g?.family ?? g?.glyph) === 'boom' ? 0.92 : 0.3;
}

/** posto del musicista rispetto allo strumento principale (senza microfono) */
function spotFor(
  kind: PlayKind,
  o: SceneObject,
): { x: number; y: number; rotation: number; seat?: PerformerGroup['seat'] } {
  const back = (gap: number) => ({ ...toPlan(o, 0, -(o.d / 2 + gap)), rotation: o.rotation });
  switch (kind) {
    case 'drums':
      // sullo sgabello del modello 3D, dietro la cassa
      return { ...toPlan(o, 0, -0.71), rotation: o.rotation, seat: { h: 0.55, draw: null } };
    case 'piano':
      // il pianista sta dal lato della tastiera (+z locale) e guarda il pianoforte
      return { ...toPlan(o, 0, o.d / 2 + 0.52), rotation: o.rotation + 180, seat: { h: 0.5, draw: 'bench' } };
    case 'upright':
      return { ...toPlan(o, 0, o.d / 2 + 0.38), rotation: o.rotation + 180, seat: { h: 0.5, draw: 'bench' } };
    case 'organ':
      return o.h < 0.5
        ? { ...back(0.25), seat: { h: 0.42, draw: 'stool' } }
        : { ...back(0.32), seat: { h: 0.62, draw: 'bench' } };
    case 'keys':
    case 'dj':
    case 'accordion':
      return back(0.3);
    case 'perc':
    case 'mallets':
      return back(0.32);
    case 'cajon':
      return { ...toPlan(o, 0, 0), rotation: o.rotation, seat: { h: o.h, draw: null } };
    case 'steel':
      return { ...back(0.3), seat: { h: 0.55, draw: 'stool' } };
    case 'cello':
      return { ...toPlan(o, 0, -0.42), rotation: o.rotation, seat: { h: 0.5, draw: 'stool' } };
    case 'dbass':
      return { ...toPlan(o, 0.12, -0.42), rotation: o.rotation };
    case 'harp':
      return { ...toPlan(o, 0.2, -0.55), rotation: o.rotation, seat: { h: 0.55, draw: 'stool' } };
    default: {
      // strumento in mano senza microfono: un passo verso il pubblico, rivolto al pubblico
      return { x: o.x, y: o.y + 0.55, rotation: 0 };
    }
  }
}

function playable(scene: Scene, project?: Project) {
  const out: { o: SceneObject; kind: PlayKind }[] = [];
  for (const o of scene.objects) {
    if (o.kind !== 'item' || !isObjectVisible(scene, o)) continue;
    const kind = playKind(resolveItem(o.type, project));
    if (kind) out.push({ o, kind });
  }
  return out;
}

/** persone disegnate in pianta che possono fare da musicista (non i tecnici) */
function placedPeople(scene: Scene, project?: Project): SceneObject[] {
  return scene.objects.filter((o) => {
    if (o.kind !== 'item' || !isObjectVisible(scene, o)) return false;
    const it = resolveItem(o.type, project);
    return it?.shape === 'person' && !it.id.startsWith('tech');
  });
}

const norm = (s: string) => s.trim().toLowerCase();

/** nome della persona in pianta, per il confronto con il campo musicista */
function personName(o: SceneObject): string {
  return norm(o.person?.name || o.label || '');
}

/**
 * Raggruppa gli strumenti suonati per musicista e calcola posto, posa e cosa tiene in mano.
 * Deterministico: stesso progetto, stessi gruppi.
 */
export function performerGroups(scene: Scene, project?: Project): PerformerGroup[] {
  const all = playable(scene, project);
  const named = new Map<string, { o: SceneObject; kind: PlayKind }[]>();
  const auto: { o: SceneObject; kind: PlayKind }[] = [];
  for (const p of all) {
    const v = p.o.performer?.trim();
    if (v === NO_PERFORMER) continue;
    if (v) {
      const k = norm(v);
      if (!named.has(k)) named.set(k, []);
      named.get(k)!.push(p);
    } else auto.push(p);
  }

  interface Draft {
    key: string;
    name: string;
    list: { o: SceneObject; kind: PlayKind }[];
  }
  const drafts: Draft[] = [];
  for (const [k, list] of named) drafts.push({ key: 'name:' + k, name: list[0].o.performer!.trim(), list });

  // automatici: prima gli strumenti (per priorità), poi le voci
  const instruments = auto
    .filter((p) => p.kind !== 'vocal')
    .sort((a, b) => PRIORITY[b.kind] - PRIORITY[a.kind] || scene.objects.indexOf(a.o) - scene.objects.indexOf(b.o));
  const autoDrafts: Draft[] = [];
  for (const p of instruments) {
    const fam = FAMILY[p.kind];
    let best: Draft | null = null;
    let bestD = Infinity;
    if (MERGE.has(fam))
      for (const d of autoDrafts) {
        if (FAMILY[d.list[0].kind] !== fam) continue;
        const dd = Math.min(...d.list.map((q) => dist(q.o, p.o)));
        if (dd <= 1.5 && dd < bestD) {
          best = d;
          bestD = dd;
        }
      }
    if (best) best.list.push(p);
    else autoDrafts.push({ key: 'auto:' + p.o.id, name: '', list: [p] });
  }
  drafts.push(...autoDrafts);

  const finish = (d: Draft): PerformerGroup => {
    const sorted = [...d.list].sort(
      (a, b) => PRIORITY[b.kind] - PRIORITY[a.kind] || scene.objects.indexOf(a.o) - scene.objects.indexOf(b.o),
    );
    const top = sorted[0];
    const spot = spotFor(top.kind, top.o);
    const g: PerformerGroup = {
      key: d.key,
      name: d.name,
      primary: top.o,
      kind: top.kind,
      members: d.list.map((p) => p.o),
      x: spot.x,
      y: spot.y,
      rotation: spot.rotation,
      seat: spot.seat,
    };
    if (HELD.has(top.kind)) g.held = sorted.find((p) => p.kind === top.kind)!.o;
    const mic = d.list.find((p) => p.kind === 'vocal')?.o;
    if (mic) g.mic = mic;
    if (top.kind === 'vocal') g.mic = top.o;
    return g;
  };
  const groups = drafts.map(finish);

  // voci automatiche: al musicista più vicino che non ha già un microfono, altrimenti cantante
  const vocals = auto.filter((p) => p.kind === 'vocal');
  for (const v of vocals) {
    let best: PerformerGroup | null = null;
    let bestD = Infinity;
    // dove starebbe chi canta in quel microfono
    const singer = toPlan(v.o, 0, -micGap(v.o, project));
    for (const g of groups) {
      // chi suona un fiato non canta nello stesso momento
      if (g.mic || g.kind === 'vocal' || g.kind === 'wind') continue;
      const dd = Math.min(dist(g, v.o), dist(g, singer));
      if (dd <= 1.2 && dd < bestD) {
        best = g;
        bestD = dd;
      }
    }
    if (best) {
      best.mic = v.o;
      best.members.push(v.o);
    } else groups.push(finish({ key: 'auto:' + v.o.id, name: '', list: [v] }));
  }

  // chi suona in piedi con lo strumento in mano sta dietro al proprio microfono
  for (const g of groups) {
    if (!g.mic || !(HELD.has(g.kind) || g.kind === 'vocal')) continue;
    const p = toPlan(g.mic, 0, -micGap(g.mic, project));
    g.x = p.x;
    g.y = p.y;
    g.rotation = g.mic.rotation;
  }

  // seduta già presente in pianta (panca, sgabello, sedia): il musicista si siede lì
  const seats = scene.objects.filter((o) => {
    if (o.kind !== 'item' || !isObjectVisible(scene, o)) return false;
    const it = resolveItem(o.type, project);
    return it?.shape === 'chair' || it?.glyph === 'stool' || it?.glyph === 'bench';
  });
  for (const g of groups) {
    if (!g.seat || g.seat.draw === null) continue;
    const s = seats.find((o) => dist(o, g) <= 0.6);
    if (s) {
      g.x = s.x;
      g.y = s.y;
      g.seat = { h: Math.max(0.35, Math.min(0.8, s.h)), draw: null };
    }
  }

  // persone già in pianta: per nome, poi la più vicina al posto (o agli strumenti) entro 1 m
  const people = placedPeople(scene, project);
  const taken = new Set<string>();
  for (const g of groups) {
    if (!g.name) continue;
    const p = people.find((o) => !taken.has(o.id) && personName(o) === norm(g.name));
    if (p) {
      g.claimedBy = p;
      taken.add(p.id);
    }
  }
  const pairs: { g: PerformerGroup; p: SceneObject; d: number }[] = [];
  for (const g of groups) {
    if (g.claimedBy) continue;
    for (const p of people) {
      if (taken.has(p.id)) continue;
      // un nome diverso da quello del gruppo è un'altra persona
      if (g.name && personName(p)) continue;
      const d = Math.min(dist(p, g), ...g.members.map((m) => distToRect(m, p.x, p.y) + 0.2));
      if (d <= 1.0) pairs.push({ g, p, d });
    }
  }
  pairs.sort((a, b) => a.d - b.d);
  for (const { g, p } of pairs) {
    if (g.claimedBy || taken.has(p.id)) continue;
    g.claimedBy = p;
    taken.add(p.id);
  }
  return groups;
}

/** il gruppo di cui fa parte un oggetto (per il pannello Proprietà) */
export function groupOf(groups: PerformerGroup[], id: string): PerformerGroup | undefined {
  return groups.find((g) => g.members.some((m) => m.id === id));
}

/** nomi dei musicisti già usati nella scena (campo musicista e persone in pianta) */
export function performerNames(scene: Scene, project?: Project): string[] {
  const set = new Map<string, string>();
  for (const o of scene.objects) {
    const v = o.performer?.trim();
    if (v && v !== NO_PERFORMER) set.set(norm(v), v);
  }
  for (const p of placedPeople(scene, project)) {
    const n = (p.person?.name || p.label || '').trim();
    if (n) set.set(norm(n), n);
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b));
}
