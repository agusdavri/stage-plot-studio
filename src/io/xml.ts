/**
 * Serializzazione XML del progetto.
 * Regole (vedi docs/FORMAT.md):
 *  - ogni oggetto JSON diventa un elemento con figli per chiave;
 *  - un array diventa un elemento con figli <item>;
 *  - valori primitivi: attributo t = "s" (stringa), "n" (numero), "b" (booleano), "z" (null);
 *  - radice: <spstudio schemaVersion="N">…</spstudio>
 */

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

function el(name: string, value: unknown, indent: string): string {
  const safe = NAME_RE.test(name) ? name : 'k';
  const keyAttr = safe === name ? '' : ` key="${esc(name)}"`;
  if (value === null || value === undefined) return `${indent}<${safe}${keyAttr} t="z"/>`;
  if (Array.isArray(value)) {
    if (value.length === 0) return `${indent}<${safe}${keyAttr} t="a"/>`;
    return `${indent}<${safe}${keyAttr} t="a">\n${value.map((v) => el('item', v, indent + '  ')).join('\n')}\n${indent}</${safe}>`;
  }
  switch (typeof value) {
    case 'string':
      return `${indent}<${safe}${keyAttr} t="s">${esc(value)}</${safe}>`;
    case 'number':
      return `${indent}<${safe}${keyAttr} t="n">${value}</${safe}>`;
    case 'boolean':
      return `${indent}<${safe}${keyAttr} t="b">${value}</${safe}>`;
    case 'object': {
      const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
      if (entries.length === 0) return `${indent}<${safe}${keyAttr} t="o"/>`;
      return `${indent}<${safe}${keyAttr} t="o">\n${entries.map(([k, v]) => el(k, v, indent + '  ')).join('\n')}\n${indent}</${safe}>`;
    }
    default:
      return '';
  }
}

export function projectToXml(project: object): string {
  const p = project as Record<string, unknown>;
  const body = Object.entries(p)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => el(k, v, '  '))
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Stage Plot Studio project. Schema: docs/FORMAT.md -->\n<spstudio schemaVersion="${p.schemaVersion ?? ''}">\n${body}\n</spstudio>\n`;
}

function readEl(node: Element): unknown {
  const t = node.getAttribute('t') ?? 'o';
  switch (t) {
    case 'z':
      return null;
    case 's':
      return node.textContent ?? '';
    case 'n':
      return Number(node.textContent);
    case 'b':
      return node.textContent === 'true';
    case 'a':
      return Array.from(node.children).map(readEl);
    default: {
      const o: Record<string, unknown> = {};
      for (const c of Array.from(node.children)) o[c.getAttribute('key') ?? c.tagName] = readEl(c);
      return o;
    }
  }
}

export function xmlToProject(xml: string): unknown {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const err = doc.getElementsByTagName('parsererror')[0];
  if (err) throw new Error('XML non valido: ' + (err.textContent ?? '').slice(0, 200));
  const root = doc.documentElement;
  if (root.tagName !== 'spstudio') throw new Error('XML: elemento radice <spstudio> mancante.');
  const o: Record<string, unknown> = {};
  for (const c of Array.from(root.children)) o[c.getAttribute('key') ?? c.tagName] = readEl(c);
  return o;
}
