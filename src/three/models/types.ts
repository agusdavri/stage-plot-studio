import type { LibraryItem } from '../../library';
import type { SceneObject } from '../../model/schema';
import type { M } from '../kit/model';

/** dati di ingresso di un modello: ricavati dall'oggetto e dalla voce di catalogo, nessun campo nuovo */
export interface ModelIn {
  o: SceneObject;
  item?: LibraryItem;
  /** id di catalogo (o.type) */
  id: string;
  /** simbolo della pianta: discrimina la famiglia del modello */
  glyph: string;
  /** colore di famiglia (o colore scelto dall'utente) */
  tint: string;
  w: number;
  d: number;
  h: number;
  /** quota del piano d'appoggio rispetto al pavimento */
  base: number;
  beams: boolean;
  /** +1 se il centro del palco è verso +z locale, -1 se verso -z (puntamento dei proiettori) */
  aim: 1 | -1;
  /** lo strumento è in mano al musicista generato (vista 3D): resta solo il supporto */
  played?: boolean;
}

export type ModelFn = (m: M, x: ModelIn) => void;
