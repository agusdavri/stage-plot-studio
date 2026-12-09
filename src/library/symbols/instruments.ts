/**
 * Simboli della pianta: famiglia "instruments". Vedi docs/redesign/SYSTEM.md (Simboli della pianta).
 * GLYPHS: nuovi simboli; ITEMS: simbolo -> elementi del catalogo che lo usano;
 * VARIANTS: gruppi di elementi che sono lo stesso oggetto in misure diverse
 * (solo questi possono condividere un simbolo).
 */
import type { GlyphFn } from '../glyphKit';

export const GLYPHS: Record<string, GlyphFn> = {};
export const ITEMS: Record<string, string[]> = {};
export const VARIANTS: string[][] = [];
