import { it } from './it';
import { en } from './en';
import type { Lang } from '../library';

export type Dict = Record<keyof typeof it, string>;
const DICTS: Record<Lang, Dict> = { it, en };

let current: Lang = 'it';

export function setLang(l: Lang) {
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}
export function getLang(): Lang {
  return current;
}

/** traduce una chiave; i parametri {nome} vengono sostituiti */
export function t(key: string, params?: Record<string, string | number>): string {
  const d = DICTS[current] as Record<string, string>;
  let s = d[key] ?? (it as Record<string, string>)[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function hasKey(key: string): boolean {
  return key in it;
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
