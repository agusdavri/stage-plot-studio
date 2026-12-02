import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it as test } from 'vitest';
import { it } from '../../src/i18n/it';
import { en } from '../../src/i18n/en';
import { CATEGORIES } from '../../src/library/items';
import { LAYER_IDS, OutputKindSchema } from '../../src/model/schema';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

const src = files(join(__dirname, '../../src')).filter((f) => !f.includes('/i18n/'));
const code = src.map((f) => readFileSync(f, 'utf8')).join('\n');

describe('traduzioni', () => {
  test('tutte le chiavi letterali usate esistono in IT e EN', () => {
    const keys = new Set<string>();
    for (const m of code.matchAll(/\bt\(\s*'([a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+)'/g)) keys.add(m[1]);
    for (const m of code.matchAll(/label: '([a-z]+\.[a-zA-Z0-9_.]+)'/g)) keys.add(m[1]);
    for (const m of code.matchAll(/\['[^']+', '((?:cmd|shortcuts)\.[a-zA-Z]+)'\]/g)) keys.add(m[1]);
    const missing = [...keys].filter((k) => !(k in it) || !(k in en));
    expect(missing).toEqual([]);
    expect(keys.size).toBeGreaterThan(400);
  });

  test('le chiavi dinamiche hanno tutte le varianti', () => {
    const need = [
      ...CATEGORIES.map((c) => `cat.${c}`),
      ...LAYER_IDS.map((l) => `layer.${l}`),
      ...OutputKindSchema.options.map((k) => `out.${k}`),
      ...['error', 'warning', 'info'].map((s) => `sev.${s}`),
    ];
    const codes = [
      ...readFileSync(join(__dirname, '../../src/calc/checks.ts'), 'utf8').matchAll(/code: '([a-zA-Z0-9]+)'/g),
    ].map((m) => `chk.${m[1]}`);
    const missing = [...need, ...codes].filter((k) => !(k in it) || !(k in en));
    expect(missing).toEqual([]);
  });

  test('IT e EN hanno le stesse chiavi e nessun valore vuoto', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(it).sort());
    for (const d of [it, en]) for (const [k, v] of Object.entries(d)) expect(v.trim(), k).not.toBe('');
  });

  test('i segnaposto coincidono tra le lingue', () => {
    const ph = (s: string) =>
      [...s.matchAll(/\{(\w+)\}/g)]
        .map((m) => m[1])
        .sort()
        .join(',');
    for (const k of Object.keys(it) as (keyof typeof it)[]) expect(ph(en[k]), k).toBe(ph(it[k]));
  });
});
