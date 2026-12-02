/**
 * Writer/reader XLSX minimale (Office Open XML SpreadsheetML), senza dipendenze pesanti:
 * stringhe inline, numeri, riga di intestazione in grassetto e congelata, larghezze colonne.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Cell, Table } from './tables';

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // caratteri di controllo non ammessi in XML
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

function colName(i: number): string {
  let s = '';
  i++;
  while (i > 0) {
    const m = (i - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}

function sheetXml(t: Table): string {
  const all: Cell[][] = [t.headers, ...t.rows];
  const widths = t.headers.map((_, c) => Math.min(60, Math.max(6, ...all.map((r) => String(r[c] ?? '').length + 2))));
  const rows = all
    .map((r, ri) => {
      const cells = r
        .map((v, ci) => {
          const ref = `${colName(ci)}${ri + 1}`;
          const style = ri === 0 ? ' s="1"' : '';
          if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`;
          const s = typeof v === 'boolean' ? (v ? 'x' : '') : String(v ?? '');
          if (s === '') return '';
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${esc(s)}</t></is></c>`;
        })
        .join('');
      return `<row r="${ri + 1}">${cells}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData></worksheet>`;
}

function sheetName(s: string, used: Set<string>): string {
  let n = s.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Foglio';
  let i = 2;
  while (used.has(n)) n = `${n.slice(0, 28)} ${i++}`;
  used.add(n);
  return n;
}

export function buildXlsx(tables: Table[]): Uint8Array {
  const used = new Set<string>();
  const names = tables.map((t) => sheetName(t.title, used));
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tables.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tables.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tables.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`),
  };
  tables.forEach((t, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(t))));
  return zipSync(files, { level: 6, mtime: new Date('2024-01-01T00:00:00Z') });
}

/** legge il primo foglio (o quello con nome indicato) come matrice di stringhe */
export function readXlsx(bytes: Uint8Array, preferred?: string): string[][] {
  const files = unzipSync(bytes);
  const parse = (name: string) => new DOMParser().parseFromString(strFromU8(files[name]), 'application/xml');
  const shared: string[] = [];
  if (files['xl/sharedStrings.xml']) {
    const doc = parse('xl/sharedStrings.xml');
    for (const si of Array.from(doc.getElementsByTagName('si')))
      shared.push(
        Array.from(si.getElementsByTagName('t'))
          .map((x) => x.textContent ?? '')
          .join(''),
      );
  }
  let sheetPath = 'xl/worksheets/sheet1.xml';
  if (preferred && files['xl/workbook.xml'] && files['xl/_rels/workbook.xml.rels']) {
    const wb = parse('xl/workbook.xml');
    const rels = parse('xl/_rels/workbook.xml.rels');
    const sh = Array.from(wb.getElementsByTagName('sheet')).find((s) =>
      (s.getAttribute('name') ?? '').toLowerCase().includes(preferred.toLowerCase()),
    );
    if (sh) {
      const rid =
        sh.getAttribute('r:id') ??
        sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const rel = Array.from(rels.getElementsByTagName('Relationship')).find((r) => r.getAttribute('Id') === rid);
      if (rel) sheetPath = 'xl/' + (rel.getAttribute('Target') ?? '').replace(/^\/?xl\//, '');
    }
  }
  if (!files[sheetPath]) {
    const any = Object.keys(files).find((k) => k.startsWith('xl/worksheets/sheet'));
    if (!any) throw new Error('XLSX senza fogli di lavoro.');
    sheetPath = any;
  }
  const doc = parse(sheetPath);
  const out: string[][] = [];
  for (const row of Array.from(doc.getElementsByTagName('row'))) {
    const r: string[] = [];
    for (const c of Array.from(row.getElementsByTagName('c'))) {
      const ref = c.getAttribute('r') ?? '';
      const letters = ref.replace(/\d+/g, '');
      let col = 0;
      for (const ch of letters) col = col * 26 + (ch.charCodeAt(0) - 64);
      const tType = c.getAttribute('t');
      let v: string;
      if (tType === 'inlineStr')
        v = Array.from(c.getElementsByTagName('t'))
          .map((x) => x.textContent ?? '')
          .join('');
      else {
        const vv = c.getElementsByTagName('v')[0]?.textContent ?? '';
        v = tType === 's' ? (shared[Number(vv)] ?? '') : vv;
      }
      r[(col || r.length + 1) - 1] = v;
    }
    out.push(Array.from(r, (x) => x ?? ''));
  }
  return out;
}
