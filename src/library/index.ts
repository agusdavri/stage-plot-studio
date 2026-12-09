import type { CustomItem, Project, SceneObject } from '../model/schema';
import { getItem, LIBRARY, type LibraryItem } from './items';

export * from './items';

export type Lang = 'it' | 'en';

export function customToItem(c: CustomItem): LibraryItem {
  return {
    id: 'custom:' + c.id,
    cat: 'backline',
    it: c.name,
    en: c.name,
    w: c.w,
    d: c.d,
    h: c.h,
    glyph: c.glyph,
    layer: c.layer,
    shape: 'box',
    powerW: c.powerW,
    weightKg: c.weightKg,
    color: c.color,
    tags: c.category + ' ' + c.notes,
  };
}

export function resolveItem(type: string, project?: Project): LibraryItem | undefined {
  if (type.startsWith('custom:') && project) {
    const c = project.customItems.find((ci) => 'custom:' + ci.id === type);
    return c ? customToItem(c) : undefined;
  }
  return getItem(type);
}

export function itemName(item: LibraryItem | undefined, lang: Lang): string {
  if (!item) return '?';
  return lang === 'en' ? item.en : item.it;
}

/** nome visualizzato di un oggetto: etichetta, nome persona, o nome libreria */
export function objectName(o: SceneObject, lang: Lang, project?: Project): string {
  if (o.label) return o.label;
  if (o.person?.name) return o.person.name;
  if (o.kind === 'text' || o.kind === 'callout') return o.text ?? '';
  const item = resolveItem(o.type, project);
  // modelli di marca: in pianta basta marca e modello, il tipo è nel simbolo
  if (item?.model && item.id.startsWith('m-')) return item.model;
  return itemName(item, lang);
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** ricerca: tutte le parole devono comparire (nome it/en, id, modello, tag) */
export function searchLibrary(query: string, extra: LibraryItem[] = []): LibraryItem[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const all = [...extra, ...LIBRARY];
  if (!words.length) return all;
  return all.filter((i) => {
    const hay = norm(`${i.it} ${i.en} ${i.id} ${i.model ?? ''} ${i.tags ?? ''} ${i.cat}`);
    return words.every((w) => hay.includes(w));
  });
}
