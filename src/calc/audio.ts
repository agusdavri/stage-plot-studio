/** Calcoli acustici semplificati (modelli dichiarati come indicativi). */

export function speedOfSound(tempC = 20): number {
  return 331.3 + 0.606 * tempC;
}

/** ritardo in ms per una distanza in metri */
export function delayMs(distanceM: number, tempC = 20): number {
  return (distanceM / speedOfSound(tempC)) * 1000;
}

/** distanza in metri percorsa dal suono in t ms */
export function distanceForDelay(ms: number, tempC = 20): number {
  return (ms / 1000) * speedOfSound(tempC);
}

/** legge dell'inverso del quadrato (campo libero, sorgente puntiforme): -6 dB per raddoppio */
export function splAtDistance(splRef: number, refDistM: number, distM: number): number {
  if (distM <= 0 || refDistM <= 0) return NaN;
  return splRef - 20 * Math.log10(distM / refDistM);
}

/** line array in campo vicino: -3 dB per raddoppio (modello cilindrico semplificato) */
export function splLineSource(splRef: number, refDistM: number, distM: number): number {
  if (distM <= 0 || refDistM <= 0) return NaN;
  return splRef - 10 * Math.log10(distM / refDistM);
}

/** SPL da sensibilità (dB 1W/1m) e potenza (W) a distanza d */
export function splFromSensitivity(sensDb: number, powerW: number, distM: number): number {
  return sensDb + 10 * Math.log10(Math.max(powerW, 1e-9)) - 20 * Math.log10(Math.max(distM, 1e-9));
}

/** somma energetica di livelli incoerenti */
export function combineSpl(levels: number[]): number {
  const valid = levels.filter((l) => Number.isFinite(l));
  if (!valid.length) return -Infinity;
  return 10 * Math.log10(valid.reduce((s, l) => s + Math.pow(10, l / 10), 0));
}

/** somma coerente in fase di N sorgenti identiche: +20log10(N) */
export function coherentSum(level: number, n: number): number {
  return level + 20 * Math.log10(n);
}

export function wavelength(freqHz: number, tempC = 20): number {
  return speedOfSound(tempC) / freqHz;
}

export function frequencyForWavelength(m: number, tempC = 20): number {
  return speedOfSound(tempC) / m;
}

/** larghezza coperta a distanza d con angolo di dispersione (gradi) */
export function coverageWidth(distM: number, angleDeg: number): number {
  return 2 * distM * Math.tan(((angleDeg / 2) * Math.PI) / 180);
}

export const M_PER_FT = 0.3048;
export const mToFt = (m: number) => m / M_PER_FT;
export const ftToM = (ft: number) => ft * M_PER_FT;

export const dbToRatio = (db: number) => Math.pow(10, db / 20);
export const ratioToDb = (r: number) => 20 * Math.log10(r);
export const dbuToVolt = (dbu: number) => 0.7746 * Math.pow(10, dbu / 20);
export const voltToDbu = (v: number) => 20 * Math.log10(v / 0.7746);
export const dbvToVolt = (dbv: number) => Math.pow(10, dbv / 20);
