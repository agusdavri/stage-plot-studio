/**
 * Profili console (indicativi): numero ingressi mono al mixer e caratteri utili per lo scribble strip.
 * I valori sono approssimativi e servono solo a troncare i nomi e segnalare superamenti.
 */
export interface ConsoleProfile {
  id: string;
  name: string;
  inputs: number;
  scribble: number;
}

export const CONSOLES: ConsoleProfile[] = [
  { id: 'generic', name: 'Generica', inputs: 128, scribble: 12 },
  { id: 'x32', name: 'Midas M32 / Behringer X32', inputs: 32, scribble: 12 },
  { id: 'wing', name: 'Behringer Wing', inputs: 48, scribble: 16 },
  { id: 'xr18', name: 'Behringer XR18 / Midas MR18', inputs: 16, scribble: 12 },
  { id: 'ql', name: 'Yamaha QL / CL', inputs: 64, scribble: 8 },
  { id: 'tf', name: 'Yamaha TF', inputs: 40, scribble: 8 },
  { id: 'dm7', name: 'Yamaha DM7', inputs: 120, scribble: 12 },
  { id: 'sq', name: 'Allen & Heath SQ', inputs: 48, scribble: 8 },
  { id: 'dlive', name: 'Allen & Heath dLive', inputs: 128, scribble: 8 },
  { id: 'avantis', name: 'Allen & Heath Avantis', inputs: 64, scribble: 8 },
  { id: 'qu', name: 'Allen & Heath Qu / CQ', inputs: 32, scribble: 6 },
  { id: 'sd', name: 'DiGiCo SD / Quantum', inputs: 128, scribble: 8 },
  { id: 's6l', name: 'Avid VENUE S6L', inputs: 128, scribble: 8 },
  { id: 'vi', name: 'Soundcraft Vi', inputs: 64, scribble: 8 },
  { id: 'si', name: 'Soundcraft Si / Ui', inputs: 32, scribble: 6 },
  { id: 'pro', name: 'Midas PRO / HD96', inputs: 96, scribble: 8 },
  { id: 'analog', name: 'Analogica (nastro scribble)', inputs: 32, scribble: 6 },
];

export function getConsole(id: string): ConsoleProfile {
  return CONSOLES.find((c) => c.id === id) ?? CONSOLES[0];
}

/** tronca un nome rimuovendo prima spazi e vocali interne se serve */
export function truncateScribble(name: string, max: number): string {
  if (name.length <= max) return name;
  let s = name.replace(/\s+/g, '');
  if (s.length <= max) return s;
  // rimuove vocali interne preservando la prima lettera e le cifre
  s = s[0] + s.slice(1).replace(/[aeiouAEIOU]/g, '');
  return s.slice(0, max);
}
