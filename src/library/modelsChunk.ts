import { GLYPH_NAMES, GLYPHS } from './glyphs';
import { extendLibrary, LIBRARY_BY_ID } from './items';
import { MODEL_GLYPHS, MODEL_SYMBOLS } from './modelGlyphs';
import { registerModels } from './models';

/** installa simboli e catalogo dei modelli di marca (una volta sola) */
export function install(): void {
  Object.assign(GLYPHS, MODEL_GLYPHS);
  GLYPH_NAMES.push(...Object.keys(MODEL_GLYPHS));
  extendLibrary(registerModels);
  for (const [id, g] of Object.entries(MODEL_SYMBOLS)) {
    const i = LIBRARY_BY_ID.get(id);
    if (i) i.glyph = g;
  }
}
