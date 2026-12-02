import type { LayerId, SceneObject } from '../model/schema';

export interface PowerReport {
  totalW: number;
  kW: number;
  kVA: number;
  /** corrente monofase equivalente */
  ampsSingle: number;
  /** corrente per fase con distribuzione trifase */
  phases: { L1: number; L2: number; L3: number };
  phaseAmps: { L1: number; L2: number; L3: number };
  imbalancePct: number;
  byLayer: Partial<Record<LayerId, number>>;
  /** assegnazione oggetto → fase */
  assignment: Record<string, 'L1' | 'L2' | 'L3'>;
  items: { id: string; label: string; w: number; phase: 'L1' | 'L2' | 'L3' }[];
}

/**
 * Calcolo del carico: P (W) totale, S = P / cosφ, I = S / V (monofase),
 * ripartizione su tre fasi (fase-neutro, 230 V) con bilanciamento greedy
 * degli oggetti in modalità "auto"; quelli con fase fissata vengono rispettati.
 */
export function computePower(
  objects: SceneObject[],
  voltage = 230,
  powerFactor = 0.9,
  labelOf: (o: SceneObject) => string = (o) => o.label || o.type,
): PowerReport {
  const loads = objects.filter((o) => !o.hidden && (o.powerW ?? 0) > 0);
  const phases = { L1: 0, L2: 0, L3: 0 };
  const assignment: Record<string, 'L1' | 'L2' | 'L3'> = {};
  const byLayer: Partial<Record<LayerId, number>> = {};
  for (const o of loads) byLayer[o.layer] = (byLayer[o.layer] ?? 0) + (o.powerW ?? 0);
  const fixed = loads.filter((o) => o.phase && o.phase !== 'auto');
  const auto = loads.filter((o) => !o.phase || o.phase === 'auto').sort((a, b) => (b.powerW ?? 0) - (a.powerW ?? 0));
  for (const o of fixed) {
    const ph = o.phase as 'L1' | 'L2' | 'L3';
    phases[ph] += o.powerW ?? 0;
    assignment[o.id] = ph;
  }
  for (const o of auto) {
    const ph = (['L1', 'L2', 'L3'] as const).reduce(
      (m, p) => (phases[p] < phases[m] ? p : m),
      'L1' as 'L1' | 'L2' | 'L3',
    );
    phases[ph] += o.powerW ?? 0;
    assignment[o.id] = ph;
  }
  const totalW = phases.L1 + phases.L2 + phases.L3;
  const kVA = totalW / powerFactor / 1000;
  const amp = (w: number) => w / powerFactor / voltage;
  const max = Math.max(phases.L1, phases.L2, phases.L3);
  const avg = totalW / 3;
  return {
    totalW,
    kW: totalW / 1000,
    kVA,
    ampsSingle: amp(totalW),
    phases,
    phaseAmps: { L1: amp(phases.L1), L2: amp(phases.L2), L3: amp(phases.L3) },
    imbalancePct: avg > 0 ? ((max - avg) / avg) * 100 : 0,
    byLayer,
    assignment,
    items: loads.map((o) => ({ id: o.id, label: labelOf(o), w: o.powerW ?? 0, phase: assignment[o.id] })),
  };
}

/** taglia di protezione consigliata (A) per una corrente data, con margine 25% */
export function suggestedBreaker(amps: number): number {
  const sizes = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 400];
  const need = amps * 1.25;
  return sizes.find((s) => s >= need) ?? sizes[sizes.length - 1];
}

/** carico su una linea: corrente e sezione indicativa del cavo (rame, posa in aria) */
export function lineLoad(watts: number, voltage = 230, pf = 0.9, threePhase = false) {
  const amps = threePhase ? watts / (Math.sqrt(3) * 400 * pf) : watts / (voltage * pf);
  const table: [number, number][] = [
    [16, 1.5],
    [25, 2.5],
    [32, 4],
    [40, 6],
    [63, 10],
    [80, 16],
    [100, 25],
    [125, 35],
    [160, 50],
  ];
  const section = (table.find(([a]) => a >= amps * 1.25) ?? table[table.length - 1])[1];
  return { amps, section, breaker: suggestedBreaker(amps) };
}
