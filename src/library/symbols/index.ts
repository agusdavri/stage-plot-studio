/** Raccolta dei simboli per famiglia (file in questa cartella). */
import type { GlyphFn } from '../glyphKit';
import * as audio from './audio';
import * as backline from './backline';
import * as drums from './drums';
import * as instruments from './instruments';
import * as people from './people';
import * as stage from './stage';

const FAMILIES = [drums, instruments, people, audio, backline, stage];

export const FAMILY_GLYPHS: Record<string, GlyphFn> = {};
export const FAMILY_ITEMS: [string, string][] = [];
export const FAMILY_VARIANTS: string[][] = [];
for (const f of FAMILIES) {
  for (const [k, fn] of Object.entries(f.GLYPHS)) {
    if (FAMILY_GLYPHS[k]) throw new Error('simbolo duplicato: ' + k);
    FAMILY_GLYPHS[k] = fn;
  }
  for (const [g, ids] of Object.entries(f.ITEMS)) for (const id of ids) FAMILY_ITEMS.push([id, g]);
  FAMILY_VARIANTS.push(...f.VARIANTS);
}
