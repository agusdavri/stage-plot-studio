import type { it } from './it';
import type { Lang } from '../library';

export type Dict = Record<keyof typeof it, string>;
/**
 * I dizionari si caricano a richiesta: il primo caricamento scarica solo la
 * lingua in uso (main.tsx la attende prima del primo disegno). Un test
 * garantisce che le lingue abbiano le stesse chiavi.
 */
const DICTS: Partial<Record<Lang, Dict>> = {};
const LOADERS: Record<Lang, () => Promise<Dict>> = {
  it: () => import('./it').then((m) => m.it),
  en: () => import('./en').then((m) => m.en),
};
const pending = new Map<Lang, Promise<void>>();
const listeners = new Set<() => void>();

let current: Lang = 'it';

/** carica il dizionario di una lingua (risolve subito se è già pronto) */
export function loadLang(l: Lang): Promise<void> {
  if (DICTS[l]) return Promise.resolve();
  let p = pending.get(l);
  if (!p) {
    p = LOADERS[l]()
      .then((d) => {
        DICTS[l] = d;
        listeners.forEach((f) => f());
      })
      .catch((e) => {
        pending.delete(l);
        console.error(e);
      });
    pending.set(l, p);
  }
  return p;
}

/** avvisa quando un dizionario caricato a richiesta è pronto */
export function onLangLoaded(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export function setLang(l: Lang) {
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  void loadLang(l);
}
export function getLang(): Lang {
  return current;
}

/** traduce una chiave; i parametri {nome} vengono sostituiti */
export function t(key: string, params?: Record<string, string | number>): string {
  const d = (DICTS[current] ?? DICTS.it ?? {}) as Record<string, string>;
  let s = d[key] ?? (DICTS.it as Record<string, string> | undefined)?.[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function hasKey(key: string): boolean {
  return key in (DICTS[current] ?? {});
}

export const LANGS: { id: Lang; label: string }[] = [
  { id: 'it', label: 'Italiano' },
  { id: 'en', label: 'English' },
];

export function fmtNum(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString(current === 'it' ? 'it-IT' : 'en-GB', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}
