/** i font standard PDF coprono WinAnsi: sostituisce i simboli non disponibili */
export function pdfText(s: unknown): string {
  return String(s ?? '')
    .replace(/[→⟶]/g, '->')
    .replace(/[←]/g, '<-')
    .replace(/[≥]/g, '>=')
    .replace(/[≤]/g, '<=')
    .replace(/[Ø⌀]/g, 'Ø')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s/g, (c) => (c === '\n' ? '\n' : ' '))
    .split('')
    .filter((c) => {
      const n = c.charCodeAt(0);
      return c === '\n' || (n >= 0x20 && n <= 0x7e) || (n >= 0xa0 && n <= 0xff) || '€–—•…'.includes(c);
    })
    .join('');
}
