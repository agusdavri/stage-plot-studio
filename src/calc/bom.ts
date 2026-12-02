import { CATEGORIES, getItem } from '../library/items';
import { resolveItem, type Lang } from '../library';
import type { Project, Scene } from '../model/schema';
import { computeCables, summarizeCables } from './cables';

export interface BomLine {
  category: string;
  name: string;
  qty: number;
  owned: 'own' | 'rental' | 'venue' | 'mixed';
  weightKg: number;
  powerW: number;
  notes: string;
}

/** distinta materiali generata dalla scena: oggetti + microfoni/aste/DI dai canali + cavi */
export function computeBom(project: Project, scene: Scene, lang: Lang): BomLine[] {
  const lines = new Map<string, BomLine>();
  const push = (key: string, l: Omit<BomLine, 'qty'>, qty = 1) => {
    const cur = lines.get(key);
    if (cur) {
      cur.qty += qty;
      cur.weightKg += l.weightKg;
      cur.powerW += l.powerW;
      if (cur.owned !== l.owned) cur.owned = 'mixed';
    } else lines.set(key, { ...l, qty });
  };
  for (const o of scene.objects) {
    if (o.hidden || ['text', 'arrow', 'dimension', 'callout', 'legend'].includes(o.kind)) continue;
    const item = resolveItem(o.type, project);
    if (!item || item.cat === 'people' || item.shape === 'zone') continue;
    if (o.kind === 'cable') continue;
    const name = (lang === 'en' ? item.en : item.it) + (o.model && o.model !== item.model ? ` (${o.model})` : '');
    push(`obj|${name}|${o.owned ?? 'own'}`, {
      category: item.cat,
      name,
      owned: o.owned ?? 'own',
      weightKg: o.weightKg ?? item.weightKg ?? 0,
      powerW: o.powerW ?? 0,
      notes: '',
    });
  }
  // microfoni, aste, DI dai canali (se non già presenti come oggetti dedicati)
  for (const c of scene.channels) {
    if (c.mic)
      push(`mic|${c.mic}`, {
        category: 'mics',
        name: c.mic,
        owned: 'rental',
        weightKg: 0.3,
        powerW: 0,
        notes: c.wireless ? 'wireless' : '',
      });
    if (c.stand)
      push(`stand|${c.stand}`, {
        category: 'stands',
        name: (lang === 'en' ? 'Stand: ' : 'Asta: ') + c.stand,
        owned: 'rental',
        weightKg: 3,
        powerW: 0,
        notes: '',
      });
  }
  for (const s of summarizeCables(computeCables(scene)))
    push(
      `cable|${s.type}|${s.length}`,
      {
        category: 'cables',
        name: `${s.type} ${s.length} m`,
        owned: 'rental',
        weightKg: 0,
        powerW: 0,
        notes: '',
      },
      s.qty,
    );
  const order = (c: string) => {
    const i = CATEGORIES.indexOf(c as never);
    return i < 0 ? 99 : i;
  };
  return [...lines.values()].sort((a, b) => order(a.category) - order(b.category) || a.name.localeCompare(b.name));
}

export function totalWeight(project: Project, scene: Scene): number {
  return (
    scene.objects.reduce((s, o) => s + (o.weightKg ?? getItem(o.type)?.weightKg ?? 0), 0) + 0 * project.scenes.length
  );
}
