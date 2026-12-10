/**
 * Posizionamento automatico delle etichette della pianta.
 *
 * Geometria pura (nessun SVG): per ogni etichetta prova posizioni candidate attorno
 * all'oggetto (sotto, sopra, ai lati, negli angoli) e, se tutte collidono, a distanze
 * crescenti con una linea di richiamo. Ogni candidata ha un costo: sovrapposizione con
 * altre etichette (molto alto), con i simboli degli altri oggetti (secondo il piano
 * visivo), con il proprio simbolo, uscita dall'area disegnabile, distanza e direzione.
 * Si sceglie la più economica, in modo goloso (prima il primo piano, prima gli oggetti
 * più affollati), poi un secondo giro migliora ogni etichetta conoscendo tutte le altre.
 * Deterministico: stessi dati, stesse posizioni (pianta, PNG, SVG e PDF coincidono).
 */

export interface Rect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface LabelBox {
  id: string;
  /** ingombro dell'oggetto a cui appartiene l'etichetta (riquadro allineato agli assi) */
  anchor: Rect;
  w: number;
  h: number;
  /** priorità: più alta = piazzata prima e preferita negli spostamenti (0..) */
  priority: number;
  /** posizione obbligata (aree, americane): non si sposta ma gli altri la evitano */
  fixed?: { x: number; y: number };
  /** direzione preferita: sotto (pianta, predefinita) o sopra (viste frontale e laterale) */
  prefer?: 'below' | 'above';
}

export interface Obstacle {
  id: string;
  rect: Rect;
  /** peso della sovrapposizione: 0 = ignorato (tappeti, pedane), 1 = strumento in primo piano */
  weight: number;
}

export interface LabelPlacement {
  id: string;
  /** angolo in alto a sinistra del riquadro dell'etichetta */
  x: number;
  y: number;
  w: number;
  h: number;
  /** linea di richiamo: dal bordo dell'oggetto (from) al bordo dell'etichetta (to) */
  leader?: { from: { x: number; y: number }; to: { x: number; y: number } };
}

/** larghezza stimata di un testo (em) per un font sans semibold o monospazio */
export function textWidth(text: string, size: number, font: 'sans' | 'mono' = 'sans'): number {
  if (font === 'mono') return text.length * size * 0.61;
  let w = 0;
  for (const ch of text) {
    if (/[iljI.,:;'!|·\s1]/.test(ch)) w += 0.3;
    else if (/[mwMW@]/.test(ch)) w += 0.88;
    else if (/[A-Z0-9]/.test(ch)) w += 0.68;
    else if (/[frt()\-–/]/.test(ch)) w += 0.4;
    else w += 0.57;
  }
  return w * size;
}

const area = (r: Rect) => Math.max(0, r.maxX - r.minX) * Math.max(0, r.maxY - r.minY);

function overlap(a: Rect, b: Rect): number {
  const w = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  if (w <= 0) return 0;
  const h = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  return h <= 0 ? 0 : w * h;
}

const inflate = (r: Rect, d: number): Rect => ({
  minX: r.minX - d,
  minY: r.minY - d,
  maxX: r.maxX + d,
  maxY: r.maxY + d,
});

/** il segmento p→q attraversa il rettangolo? (Liang-Barsky) */
function segHitsRect(p: { x: number; y: number }, q: { x: number; y: number }, r: Rect): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const clip = (pp: number, qq: number) => {
    if (pp === 0) return qq >= 0;
    const t = qq / pp;
    if (pp < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return (
    clip(-dx, p.x - r.minX) && clip(dx, r.maxX - p.x) && clip(-dy, p.y - r.minY) && clip(dy, r.maxY - p.y) && t1 > t0
  );
}

type P = { x: number; y: number };
const cross = (o: P, a: P, b: P) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
/** i segmenti ab e cd si incrociano (escluso il contatto agli estremi) */
function segsCross(a: P, b: P, c: P, d: P): boolean {
  return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
}

/** punto di `r` più vicino a (x, y) */
const nearest = (r: Rect, x: number, y: number) => ({
  x: Math.max(r.minX, Math.min(r.maxX, x)),
  y: Math.max(r.minY, Math.min(r.maxY, y)),
});

/** direzioni candidate in ordine di preferenza: [dx, dy, penalità] (dx,dy in -1..1) */
const DIRS: [number, number, number][] = [
  [0, 1, 0], // sotto, centrata: la convenzione dei stage plot
  [0, -1, 0.06], // sopra
  [1, 0, 0.1], // destra
  [-1, 0, 0.1], // sinistra
  [1, 1, 0.16],
  [-1, 1, 0.16],
  [1, -1, 0.2],
  [-1, -1, 0.2],
];
/** distanze dal bordo (m) e penalità: oltre la prima serve una linea di richiamo */
const RINGS: [number, number][] = [
  [0.04, 0],
  [0.3, 0.45],
  [0.65, 0.8],
  [1.1, 1.2],
];
const LEADER_MIN = 0.2;

interface Cand {
  r: Rect;
  pref: number;
  leader: boolean;
}

function candidates(l: LabelBox): Cand[] {
  if (l.fixed) {
    const r = { minX: l.fixed.x, minY: l.fixed.y, maxX: l.fixed.x + l.w, maxY: l.fixed.y + l.h };
    return [{ r, pref: 0, leader: false }];
  }
  const a = l.anchor;
  const cx = (a.minX + a.maxX) / 2;
  const cy = (a.minY + a.maxY) / 2;
  const out: Cand[] = [];
  for (const [gap, ringPen] of RINGS)
    for (const [dx, dy, basePen] of DIRS) {
      const pen =
        l.prefer === 'above'
          ? dy < 0
            ? basePen - (dx === 0 ? 0.06 : 0.05)
            : dy > 0
              ? basePen + 0.3
              : basePen
          : basePen;
      let x: number;
      let y: number;
      if (dx === 0) x = cx - l.w / 2;
      else if (dx > 0) x = a.maxX + gap;
      else x = a.minX - gap - l.w;
      if (dy === 0) y = cy - l.h / 2;
      else if (dy > 0) y = a.maxY + gap;
      else y = a.minY - gap - l.h;
      // negli angoli l'etichetta tocca l'oggetto solo di spigolo: avvicinala in orizzontale
      if (dx !== 0 && dy !== 0 && gap < LEADER_MIN)
        x += dx > 0 ? -Math.min(l.w * 0.5, (a.maxX - a.minX) * 0.35) : Math.min(l.w * 0.5, (a.maxX - a.minX) * 0.35);
      const leader = gap >= LEADER_MIN;
      out.push({ r: { minX: x, minY: y, maxX: x + l.w, maxY: y + l.h }, pref: pen + ringPen, leader });
      // sopra e sotto: anche scivolando lungo il bordo; ai lati: un po' più su o più giù
      const slides: [number, number][] =
        dx === 0
          ? [
              [-0.38 * l.w, 0],
              [0.38 * l.w, 0],
            ]
          : dy === 0
            ? [
                [0, -0.6 * l.h],
                [0, 0.6 * l.h],
              ]
            : [];
      for (const [sx, sy] of slides)
        out.push({
          r: { minX: x + sx, minY: y + sy, maxX: x + sx + l.w, maxY: y + sy + l.h },
          pref: pen + ringPen + 0.08,
          leader,
        });
    }
  return out;
}

export interface LayoutOptions {
  /** area disegnabile (export): uscire costa molto */
  view?: Rect;
}

/**
 * Calcola la posizione di ogni etichetta. `obstacles` sono i simboli degli oggetti (e le
 * annotazioni); l'ostacolo con lo stesso id dell'etichetta è il suo oggetto.
 */
export function layoutLabels(labels: LabelBox[], obstacles: Obstacle[], opts: LayoutOptions = {}): LabelPlacement[] {
  if (!labels.length) return [];
  // griglia spaziale degli ostacoli (celle da 1 m) per non confrontare tutto con tutto
  const CELL = 1;
  const grid = new Map<string, Obstacle[]>();
  const cellsOf = (r: Rect, fn: (k: string) => void) => {
    for (let i = Math.floor(r.minX / CELL); i <= Math.floor(r.maxX / CELL); i++)
      for (let j = Math.floor(r.minY / CELL); j <= Math.floor(r.maxY / CELL); j++) fn(`${i},${j}`);
  };
  for (const o of obstacles) {
    if (o.weight <= 0) continue;
    cellsOf(o.rect, (k) => {
      const list = grid.get(k);
      if (list) list.push(o);
      else grid.set(k, [o]);
    });
  }
  const nearObstacles = (r: Rect) => {
    const seen = new Set<Obstacle>();
    cellsOf(r, (k) => grid.get(k)?.forEach((o) => seen.add(o)));
    return seen;
  };

  // ordine: posizioni fisse, poi priorità, poi gli oggetti più affollati
  const crowd = new Map<string, number>();
  for (const l of labels) crowd.set(l.id, nearObstacles(inflate(l.anchor, 0.6)).size);
  const order = [...labels].sort(
    (a, b) =>
      Number(!!b.fixed) - Number(!!a.fixed) ||
      b.priority - a.priority ||
      crowd.get(b.id)! - crowd.get(a.id)! ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const cands = new Map(order.map((l) => [l.id, candidates(l)]));
  const placed = new Map<string, { r: Rect; leader?: LabelPlacement['leader'] }>();

  const leaderFor = (l: LabelBox, r: Rect) => {
    const lc = { x: (r.minX + r.maxX) / 2, y: (r.minY + r.maxY) / 2 };
    const from = nearest(l.anchor, lc.x, lc.y);
    const to = nearest(r, from.x, from.y);
    return { from, to };
  };

  const cost = (l: LabelBox, c: Cand): number => {
    const r = c.r;
    const la = Math.max(1e-6, area(r));
    let k = c.pref;
    // altre etichette: pesantissimo (con un piccolo margine d'aria)
    const ri = inflate(r, 0.03);
    for (const [id, p] of placed) {
      if (id === l.id) continue;
      const ov = overlap(ri, p.r);
      if (ov > 0) k += 12 + (40 * ov) / la;
    }
    // simboli degli oggetti
    for (const o of nearObstacles(r)) {
      const ov = overlap(r, o.rect);
      if (!ov) continue;
      const w = o.id === l.id ? 3 : o.weight;
      k += (w * 10 * ov) / la + w * 1;
    }
    if (opts.view) {
      const inside = overlap(r, opts.view);
      if (inside < la - 1e-9) k += 30 * (1 - inside / la) + 2;
    }
    if (c.leader) {
      const { from, to } = leaderFor(l, r);
      // la linea di richiamo non deve passare sopra altre etichette né sopra strumenti
      k += 0.5 * Math.hypot(to.x - from.x, to.y - from.y);
      for (const [id, p] of placed) {
        if (id === l.id) continue;
        if (segHitsRect(from, to, p.r)) k += 3;
        if (p.leader && segsCross(from, to, p.leader.from, p.leader.to)) k += 2;
      }
      for (const o of nearObstacles({
        minX: Math.min(from.x, to.x),
        minY: Math.min(from.y, to.y),
        maxX: Math.max(from.x, to.x),
        maxY: Math.max(from.y, to.y),
      }))
        if (o.id !== l.id && o.weight >= 0.5 && segHitsRect(from, to, inflate(o.rect, -0.03))) k += 1.5 * o.weight;
    }
    return k;
  };

  const place = (l: LabelBox) => {
    let best: Cand | undefined;
    let bestK = Infinity;
    for (const c of cands.get(l.id)!) {
      const k = cost(l, c);
      if (k < bestK - 1e-9) {
        bestK = k;
        best = c;
      }
      if (k === 0) break;
    }
    placed.set(l.id, { r: best!.r, leader: best!.leader ? leaderFor(l, best!.r) : undefined });
  };

  for (const l of order) place(l);
  // secondo giro: ogni etichetta riconsidera la sua posizione conoscendo tutte le altre
  for (let pass = 0; pass < 2; pass++)
    for (const l of order) {
      if (l.fixed) continue;
      placed.delete(l.id);
      place(l);
    }

  return labels.map((l) => {
    const p = placed.get(l.id)!;
    return { id: l.id, x: p.r.minX, y: p.r.minY, w: l.w, h: l.h, leader: p.leader };
  });
}

/** coppie di etichette che si sovrappongono (per i test e per il controllo qualità) */
export function labelOverlaps(ps: LabelPlacement[]): [string, string][] {
  const out: [string, string][] = [];
  const rs = ps.map((p) => ({ id: p.id, r: { minX: p.x, minY: p.y, maxX: p.x + p.w, maxY: p.y + p.h } }));
  for (let i = 0; i < rs.length; i++)
    for (let j = i + 1; j < rs.length; j++) if (overlap(rs[i].r, rs[j].r) > 1e-6) out.push([rs[i].id, rs[j].id]);
  return out;
}
