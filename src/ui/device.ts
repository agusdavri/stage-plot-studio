/** Tipo di dispositivo: larghezza della finestra e puntatore principale (dito o mouse). */
const mq = (q: string) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;

/** telefono o tablet in verticale: i pannelli si aprono sopra la pianta, uno alla volta */
export const isNarrow = () => mq('(max-width: 900px)');
/** il puntatore principale è un dito: maniglie più grandi, niente scorciatoie né suggerimenti del mouse */
export const isCoarse = () => mq('(pointer: coarse)');
