/**
 * Gerarchia visiva a tre piani, uguale in pianta, viste frontale/laterale, 3D ed export.
 * Ricavata da livello + categoria dell'elemento: nessun campo nel modello.
 */
import type { LibraryItem } from '../library';
import type { LayerId, SceneObject } from '../model/schema';

/** fg = primo piano, ctx = contesto, bg = sfondo */
export type VisualTier = 'fg' | 'ctx' | 'bg';

export interface TierStyle {
  /** opacità del simbolo */
  opacity: number;
  /** moltiplicatore dello spessore del tratto (leggibilità in B/N) */
  stroke: number;
  /** moltiplicatore della dimensione dell'etichetta */
  label: number;
}

export const TIER_STYLE: Record<VisualTier, TierStyle> = {
  fg: { opacity: 1, stroke: 1.15, label: 1 },
  ctx: { opacity: 0.62, stroke: 0.9, label: 0.9 },
  bg: { opacity: 0.3, stroke: 0.65, label: 0.8 },
};

/** stile neutro: gerarchia spenta, tutto al 100% */
export const FLAT_STYLE: TierStyle = { opacity: 1, stroke: 1, label: 1 };

/** ordine di disegno: sfondo, contesto, primo piano */
export const TIER_ORDER: Record<VisualTier, number> = { bg: 0, ctx: 1, fg: 2 };

const FG_CATS = new Set([
  'people',
  'guitars',
  'drums',
  'percussion',
  'keys',
  'orchestra',
  'voices',
  'electronic',
  'backline',
  'stands',
]);
const CTX_CATS = new Set(['pa', 'foh', 'lights', 'video', 'safety', 'logistics']);

function tierByLayer(layer: LayerId): VisualTier {
  if (layer === 'audio' || layer === 'backline' || layer === 'notes') return 'fg';
  if (layer === 'cables' || layer === 'power') return 'bg';
  return 'ctx';
}

/**
 * Piano visivo di un oggetto. `active` (selezionato, sotto il mouse o in trascinamento)
 * porta sempre l'oggetto in primo piano.
 */
export function visualTier(o: SceneObject, item: LibraryItem | undefined, active = false): VisualTier {
  if (active) return 'fg';
  if (o.kind === 'cable') return 'bg';
  if (o.kind !== 'item') return 'fg';
  if (!item) return tierByLayer(o.layer);
  if (item.shape === 'zone' || item.shape === 'truss') return 'bg';
  if (o.layer === 'cables' || o.layer === 'power') return 'bg';
  if (item.shape === 'riser') return 'ctx';
  if (item.id.startsWith('custom:')) return tierByLayer(o.layer);
  switch (item.cat) {
    case 'stage':
    case 'rigging':
      return 'bg';
    case 'mics':
      return item.shape === 'mic' ? 'fg' : 'ctx';
    case 'wireless':
      // palmari, bodypack e ricevitori in-ear in primo piano; rack e antenne come contesto
      return item.shape === 'mic' || item.output === 'iem' || item.glyph === 'bodypack' ? 'fg' : 'ctx';
    case 'signal':
      return item.id.startsWith('di-') ? 'fg' : 'ctx';
    case 'monitors':
      // spie e in-ear in primo piano; side fill, drum fill e rack come contesto
      return item.shape === 'wedge' || item.id.startsWith('iem') ? 'fg' : 'ctx';
    case 'furniture':
      return item.shape === 'chair' || item.shape === 'stand' ? 'fg' : 'ctx';
  }
  if (FG_CATS.has(item.cat)) return 'fg';
  if (CTX_CATS.has(item.cat)) return 'ctx';
  return tierByLayer(o.layer);
}

export function tierStyle(tier: VisualTier, enabled: boolean): TierStyle {
  return enabled ? TIER_STYLE[tier] : FLAT_STYLE;
}
