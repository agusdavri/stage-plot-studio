import { GLYPH_NAMES, GLYPHS } from './glyphs';
import { extendLibrary } from './items';
import { MODEL_GLYPHS } from './modelGlyphs';
import { registerModels } from './models';

/** installa simboli e catalogo dei modelli di marca (una volta sola) */
export function install(): void {
  Object.assign(GLYPHS, MODEL_GLYPHS);
  GLYPH_NAMES.push(...Object.keys(MODEL_GLYPHS));
  extendLibrary(registerModels);
}
