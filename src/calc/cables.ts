import { objectBounds, polylineLength } from '../model/ops';
import type { Scene, SceneObject } from '../model/schema';

export const STANDARD_LENGTHS = [0.5, 1, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 50, 75, 100];

export function standardLength(m: number): number {
  return STANDARD_LENGTHS.find((l) => l >= m) ?? Math.ceil(m / 25) * 25;
}

export interface CableRun {
  from: string;
  to: string;
  type: string;
  /** lunghezza geometrica stimata (m) */
  length: number;
  /** taglia commerciale consigliata (m) */
  standard: number;
  estimated: boolean;
}

export interface CableOptions {
  slackM: number;
  slackPct: number;
}

const DEFAULTS: CableOptions = { slackM: 1.5, slackPct: 10 };

/** percorso a terra "a L" (Manhattan) + salita verticale + scorta */
export function runLength(
  a: { x: number; y: number },
  b: { x: number; y: number },
  verticalM: number,
  o: CableOptions = DEFAULTS,
): number {
  const flat = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  return (flat + verticalM + o.slackM) * (1 + o.slackPct / 100);
}

function isStageboxObj(o: SceneObject) {
  return (
    o.type.startsWith('stagebox') ||
    o.type.startsWith('subsnake') ||
    o.type.startsWith('splitter') ||
    o.type === 'fanout'
  );
}

export function computeCables(scene: Scene, opts: Partial<CableOptions> = {}): CableRun[] {
  const o: CableOptions = { ...DEFAULTS, ...opts };
  const runs: CableRun[] = [];
  const objs = new Map(scene.objects.map((x) => [x.id, x]));
  const boxObjs = scene.objects.filter(isStageboxObj);
  const fallback = { x: -scene.stage.width / 2 + 0.5, y: 0.5 };
  const boxPos = (boxId: string): { p: { x: number; y: number }; est: boolean; name: string } => {
    const b = scene.stageboxes.find((s) => s.id === boxId);
    const bo = b?.objectId ? objs.get(b.objectId) : undefined;
    if (bo) return { p: bo, est: false, name: b!.name };
    if (boxObjs[0]) return { p: boxObjs[0], est: true, name: b?.name ?? 'Stagebox' };
    return { p: fallback, est: true, name: b?.name ?? 'Stagebox' };
  };
  const nearestBox = (p: { x: number; y: number }) => {
    let best: SceneObject | undefined;
    let bd = Infinity;
    for (const b of boxObjs) {
      const d = Math.abs(b.x - p.x) + Math.abs(b.y - p.y);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best;
  };

  // ingressi
  for (const c of scene.channels) {
    if (c.wireless) continue;
    const src = c.objectId ? objs.get(c.objectId) : undefined;
    if (!src) continue;
    let target: { p: { x: number; y: number }; est: boolean; name: string };
    if (c.patch.stageboxId) target = boxPos(c.patch.stageboxId);
    else {
      const nb = nearestBox(src);
      target = nb ? { p: nb, est: true, name: nb.label || 'Stagebox' } : { p: fallback, est: true, name: 'Stagebox' };
    }
    const vertical = Math.min(src.h, 1.5) + src.z;
    const len = runLength(src, target.p, vertical, o);
    runs.push({
      from: c.name || 'Ch',
      to: target.name,
      type: c.mic.toLowerCase().includes('linea') || c.mic.toLowerCase().includes('di') ? 'XLR' : 'XLR',
      length: len,
      standard: standardLength(len),
      estimated: target.est,
    });
  }

  // uscite monitor verso spie (XLR di segnale)
  for (const out of scene.outputs) {
    for (const id of out.objectIds) {
      const w = objs.get(id);
      if (!w) continue;
      const target = out.patch.stageboxId
        ? boxPos(out.patch.stageboxId)
        : (() => {
            const nb = nearestBox(w);
            return nb
              ? { p: nb as { x: number; y: number }, est: true, name: nb.label || 'Stagebox' }
              : { p: fallback, est: true, name: 'Stagebox' };
          })();
      const len = runLength(w, target.p, 0.3, o);
      runs.push({
        from: target.name,
        to: out.name || out.kind,
        type: 'XLR',
        length: len,
        standard: standardLength(len),
        estimated: target.est,
      });
    }
  }

  // tratte disegnate
  for (const obj of scene.objects) {
    if (obj.kind !== 'cable' || !obj.points || obj.points.length < 2) continue;
    const len = polylineLength(obj.points) * (1 + o.slackPct / 100) + o.slackM;
    runs.push({
      from: obj.label || obj.cableType || 'Cavo',
      to: '',
      type: obj.cableType || 'Cavo',
      length: len,
      standard: standardLength(len),
      estimated: false,
    });
  }

  // multicore palco → FOH
  if (scene.stageboxes.length) {
    const stageEdge = scene.stage.depth;
    const box = boxObjs[0];
    const from = box ?? fallback;
    const flat = Math.abs(stageEdge - from.y) + scene.stage.fohDistance + Math.abs(from.x);
    const len = (flat + scene.stage.height + 5) * (1 + o.slackPct / 100);
    runs.push({
      from: 'Stage',
      to: 'FOH',
      type: 'Multicore / CAT / fibra',
      length: len,
      standard: standardLength(len),
      estimated: true,
    });
  }
  return runs;
}

export function summarizeCables(runs: CableRun[]) {
  const map = new Map<string, number>();
  for (const r of runs) {
    const k = `${r.type}|${r.standard}`;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([k, qty]) => {
      const [type, len] = k.split('|');
      return { type, length: Number(len), qty };
    })
    .sort((a, b) => a.type.localeCompare(b.type) || a.length - b.length);
}

export function distanceBetween(a: SceneObject, b: SceneObject): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function edgeDistance(a: SceneObject, b: SceneObject): number {
  const A = objectBounds(a);
  const B = objectBounds(b);
  const dx = Math.max(0, Math.max(A.minX - B.maxX, B.minX - A.maxX));
  const dy = Math.max(0, Math.max(A.minY - B.maxY, B.minY - A.maxY));
  return Math.hypot(dx, dy);
}
