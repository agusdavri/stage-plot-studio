import type { Cell } from './tables';

export function toCsv(headers: string[], rows: Cell[][], sep = ';'): string {
  const q = (v: Cell) => {
    const s = typeof v === 'boolean' ? (v ? 'x' : '') : String(v ?? '');
    return /[";\n\r,]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [headers, ...rows].map((r) => r.map(q).join(sep)).join('\r\n') + '\r\n';
}

export function detectSeparator(text: string): string {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const counts: [string, number][] = [';', ',', '\t'].map((s) => [s, first.split(s).length - 1]);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

/** parser CSV RFC 4180 (virgolette, a capo nei campi) */
export function parseCsv(text: string, sep?: string): string[][] {
  const s = text.replace(/^\uFEFF/, '');
  const d = sep ?? detectSeparator(s);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else inQ = false;
      } else field += c;
    } else if (c === '"') inQ = true;
    else if (c === d) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}
