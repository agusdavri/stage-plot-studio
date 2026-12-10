/** Scheda tecnica PDF multipagina (A4/A3) con jsPDF + svg2pdf (vettoriale). */
import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';
import { computePower } from '../calc/power';
import { totalWeight } from '../calc/bom';
import { fmtNum, t } from '../i18n';
import { objectName, type Lang } from '../library';
import type { Project, Scene } from '../model/schema';
import { renderElevationSvg, renderPlanSvg } from '../render/svg';
import { bomTable, cablesTable, inputTable, outputTable, patchTable, type Table } from '../io/tables';
import type { PdfOptions } from '../ui/exportActions';

const ACCENT: [number, number, number] = [217, 119, 6];
const INK: [number, number, number] = [17, 24, 39];
const MUTED: [number, number, number] = [107, 114, 128];
const LINE: [number, number, number] = [229, 231, 235];
const RULE: [number, number, number] = [156, 163, 175];
const HEAD: [number, number, number] = [244, 245, 247];
const ZEBRA: [number, number, number] = [250, 250, 251];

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

interface Ctx {
  doc: jsPDF;
  W: number;
  H: number;
  M: number;
  y: number;
  section: string;
  project: Project;
  lang: Lang;
}

function newPage(c: Ctx, section: string) {
  c.doc.addPage();
  c.section = section;
  c.y = c.M + 12;
  pageTitle(c, section);
}

function pageTitle(c: Ctx, text: string) {
  c.doc.setFont('helvetica', 'bold');
  c.doc.setFontSize(15);
  c.doc.setTextColor(...INK);
  c.doc.text(pdfText(text), c.M, c.y);
  c.y += 7;
}

/** sottotitolo di sezione: resta sulla pagina del contenuto che introduce (niente titoli orfani) */
function subTitle(c: Ctx, text: string, keep = 30) {
  ensure(c, keep);
  c.doc.setFont('helvetica', 'bold');
  c.doc.setFontSize(10);
  c.doc.setTextColor(...MUTED);
  c.doc.text(pdfText(text.toUpperCase()), c.M, c.y + 4);
  c.y += 8;
}

function ensure(c: Ctx, h: number) {
  if (c.y + h > c.H - c.M - 8) newPage(c, c.section);
}

function paragraph(c: Ctx, text: string, size = 9.5) {
  if (!text) return;
  c.doc.setFont('helvetica', 'normal');
  c.doc.setFontSize(size);
  c.doc.setTextColor(...INK);
  const lines = c.doc.splitTextToSize(pdfText(text), c.W - 2 * c.M) as string[];
  for (const l of lines) {
    ensure(c, 5);
    c.doc.text(l, c.M, c.y + 3.5);
    c.y += size * 0.45;
  }
  c.y += 2;
}

function keyValues(c: Ctx, rows: [string, string][], colW = 45) {
  c.doc.setFontSize(9.5);
  for (const [k, v] of rows) {
    if (!v) continue;
    const lines = c.doc.splitTextToSize(pdfText(v), c.W - 2 * c.M - colW) as string[];
    ensure(c, lines.length * 4.4 + 1);
    c.doc.setFont('helvetica', 'bold');
    c.doc.setTextColor(...MUTED);
    c.doc.text(pdfText(k), c.M, c.y + 3.5);
    c.doc.setFont('helvetica', 'normal');
    c.doc.setTextColor(...INK);
    lines.forEach((l, i) => c.doc.text(l, c.M + colW, c.y + 3.5 + i * 4.4));
    c.y += lines.length * 4.4 + 1.2;
  }
  c.y += 2;
}

/** tabella con intestazione ripetuta, a capo nelle celle e salti pagina */
export function drawTable(
  c: Ctx,
  tb0: Pick<Table, 'headers' | 'rows'>,
  fontSize = 7.6,
  opts: { dropEmpty?: boolean } = {},
) {
  const { doc } = c;
  const avail = c.W - 2 * c.M;
  // colonne vuote in tutte le righe (es. gain, insert, colore mai compilati): solo rumore su carta
  const keep = tb0.headers.map((_, i) => !opts.dropEmpty || tb0.rows.some((r) => fmtCell(r[i]).trim() !== ''));
  const tb = {
    headers: tb0.headers.filter((_, i) => keep[i]),
    rows: tb0.rows.map((r) => r.filter((_, i) => keep[i])),
  };
  const cols = tb.headers.length;
  if (!cols) return;
  doc.setFontSize(fontSize);
  doc.setFont('helvetica', 'normal');
  const pad = 1.4;
  // larghezze proporzionali al contenuto (con limiti); l'intestazione va a capo solo fra parole
  const minW = tb.headers.map((h) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize - 0.6);
    const m =
      Math.max(
        ...pdfText(h)
          .split(/\s+/)
          .map((w) => doc.getTextWidth(w)),
      ) +
      2 * pad;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    return m;
  });
  const want = tb.headers.map((_h, i) => {
    let m = minW[i];
    for (const r of tb.rows.slice(0, 200))
      m = Math.max(m, Math.min(62, doc.getTextWidth(pdfText(fmtCell(r[i]))) + 2 * pad));
    return Math.max(7, m);
  });
  const sum = want.reduce((a, b) => a + b, 0);
  let widths: number[];
  if (sum > avail) {
    // restringe solo le colonne oltre il minimo dell'intestazione
    const floor = want.map((w, i) => Math.min(w, Math.max(minW[i], 7)));
    const fsum = floor.reduce((a, b) => a + b, 0);
    const extra = want.map((w, i) => w - floor[i]);
    const esum = extra.reduce((a, b) => a + b, 0) || 1;
    const k = Math.max(0, (avail - fsum) / esum);
    widths = fsum >= avail ? want.map((w) => (w / sum) * avail) : floor.map((f, i) => f + extra[i] * k);
  } else widths = want.map((w) => w + (avail - sum) / cols);
  const lh = fontSize * 0.43;
  const header = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize - 0.6);
    const lines = tb.headers.map((h, i) => doc.splitTextToSize(pdfText(h), widths[i] - 2 * pad) as string[]);
    const hh = Math.max(...lines.map((l) => l.length)) * lh + 3;
    doc.setFillColor(...HEAD);
    doc.rect(c.M, c.y, avail, hh, 'F');
    doc.setTextColor(...MUTED);
    let x = c.M;
    lines.forEach((l, i) => {
      l.forEach((s, j) => doc.text(s, x + pad, c.y + 1.6 + lh * 0.8 + j * lh));
      x += widths[i];
    });
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(c.M, c.y + hh, c.M + avail, c.y + hh);
    c.y += hh;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
  };
  ensure(c, 18);
  header();
  tb.rows.forEach((r, ri) => {
    const lines = r.map(
      (v, i) => doc.splitTextToSize(pdfText(fmtCell(v)), Math.max(2, widths[i] - 2 * pad)) as string[],
    );
    const rh = Math.max(1, ...lines.map((l) => l.length)) * lh + 2.2;
    if (c.y + rh > c.H - c.M - 8) {
      newPage(c, c.section);
      header();
    }
    if (ri % 2) {
      doc.setFillColor(...ZEBRA);
      doc.rect(c.M, c.y, avail, rh, 'F');
    }
    doc.setTextColor(...INK);
    let x = c.M;
    lines.forEach((l, i) => {
      l.forEach((s, j) => doc.text(s, x + pad, c.y + 1.3 + lh * 0.8 + j * lh));
      x += widths[i];
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.12);
    doc.line(c.M, c.y + rh, c.M + avail, c.y + rh);
    c.y += rh;
  });
  c.y += 5;
}

function fmtCell(v: unknown): string {
  if (v === true) return 'x';
  if (v === false || v === undefined || v === null) return '';
  return String(v);
}

/**
 * Prepara un SVG della pianta per svg2pdf: i font standard del PDF (Helvetica) al posto di
 * Inter/JetBrains Mono (altrimenti svg2pdf ripiega sul Times), pesi 500/600/700 → normale o
 * grassetto, caratteri fuori da WinAnsi sostituiti, e l'alone dei testi (`paint-order:
 * stroke`, che svg2pdf ignora disegnando il bordo sopra le lettere) reso con una copia
 * del testo dietro l'originale.
 */
export function prepareSvgForPdf(root: Element) {
  const texts = Array.from(root.querySelectorAll('text, tspan'));
  const groups = Array.from(root.querySelectorAll('[font-family], [font-weight]'));
  for (const el of groups) {
    // le etichette degli oggetti possono usare Times o Courier (carattere scelto dall'utente)
    if (el.hasAttribute('font-family'))
      el.setAttribute('font-family', el.closest('[data-pdf-font]')?.getAttribute('data-pdf-font') ?? 'helvetica');
    const w = el.getAttribute('font-weight');
    if (w) el.setAttribute('font-weight', w === 'bold' || parseInt(w, 10) >= 600 ? 'bold' : 'normal');
  }
  for (const el of texts) {
    if (el.tagName.toLowerCase() === 'text' && !el.querySelector('tspan')) el.textContent = pdfText(el.textContent);
    if (el.tagName.toLowerCase() === 'tspan') el.textContent = pdfText(el.textContent);
  }
  for (const el of texts) {
    if (el.getAttribute('paint-order') !== 'stroke') continue;
    const halo = el.getAttribute('stroke');
    el.removeAttribute('paint-order');
    if (!halo || halo === 'none' || /^#0000$|^transparent$/i.test(halo)) {
      el.removeAttribute('stroke');
      continue;
    }
    const back = el.cloneNode(true) as Element;
    back.setAttribute('fill', halo);
    back.setAttribute('stroke-linejoin', 'round');
    el.parentNode?.insertBefore(back, el);
    el.removeAttribute('stroke');
    el.removeAttribute('stroke-width');
  }
}

/** disegna un SVG nel riquadro (x, y, w, h) mantenendo le proporzioni; restituisce dove è finito */
async function drawSvgAt(
  c: Ctx,
  svg: string,
  w: number,
  h: number,
  box: { x: number; y: number; w: number; h: number },
) {
  const k = Math.min(box.w / w, box.h / h);
  const dw = w * k;
  const dh = h * k;
  const x = box.x + (box.w - dw) / 2;
  const el = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement as unknown as SVGSVGElement;
  prepareSvgForPdf(el);
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:1px;height:1px;overflow:hidden';
  holder.appendChild(el);
  document.body.appendChild(holder);
  try {
    await svg2pdf(el, c.doc, { x, y: box.y, width: dw, height: dh });
  } finally {
    holder.remove();
  }
  c.doc.setDrawColor(...LINE);
  c.doc.setLineWidth(0.25);
  c.doc.roundedRect(x, box.y, dw, dh, 1.2, 1.2);
  return { x, y: box.y, w: dw, h: dh, k };
}

/** didascalia piccola sotto un disegno (scala, inquadratura) */
function caption(c: Ctx, text: string, x: number, y: number, align: 'left' | 'right' | 'center' = 'left') {
  c.doc.setFont('helvetica', 'normal');
  c.doc.setFontSize(7.5);
  c.doc.setTextColor(...MUTED);
  c.doc.text(pdfText(text), x, y, { align });
}

const PX_PER_M = 40;

/** barra di scala (0-1-2-5 m) con il rapporto e il formato del foglio */
function scaleBar(c: Ctx, x: number, y: number, mmPerM: number, n: number, format: string) {
  const { doc } = c;
  const steps = mmPerM * 5 > 60 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 5, 10];
  const end = steps[steps.length - 1];
  doc.setLineWidth(0.2);
  doc.setDrawColor(...INK);
  for (let i = 0; i < steps.length - 1; i++) {
    const a = x + steps[i] * mmPerM;
    const b = x + steps[i + 1] * mmPerM;
    if (i % 2 === 0) {
      doc.setFillColor(...INK);
      doc.rect(a, y - 1.2, b - a, 1.2, 'FD');
    } else doc.rect(a, y - 1.2, b - a, 1.2, 'S');
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  for (const st of steps) doc.text(st === end ? `${st} m` : String(st), x + st * mmPerM, y + 2.6, { align: 'center' });
  caption(c, `${t('pdf.scale')} 1:${n} (${format})`, x + end * mmPerM + 6, y);
}

/** scala di stampa arrotondata a valori comuni (1:20, 1:25, 1:50, 1:75, 1:100…) */
export function printScale(mmPerM: number): number {
  const raw = 1000 / mmPerM;
  const nice = [10, 20, 25, 30, 40, 50, 60, 75, 80, 100, 125, 150, 200, 250, 300, 400, 500];
  return nice.find((n) => n >= raw * 0.995) ?? Math.ceil(raw / 100) * 100;
}

function imageFormat(dataUrl: string): string {
  const m = /^data:image\/(png|jpe?g|webp)/i.exec(dataUrl);
  return m ? (m[1].toLowerCase().startsWith('jp') ? 'JPEG' : m[1].toUpperCase()) : 'PNG';
}

/** orari della giornata in celle affiancate: etichetta piccola sopra, ora grande sotto */
function scheduleRow(c: Ctx, items: [string, string][]) {
  const list = items.filter(([, v]) => v);
  if (!list.length) return;
  const { doc } = c;
  const avail = c.W - 2 * c.M;
  const perRow = Math.min(list.length, c.W > c.H ? 7 : 4);
  const cw = avail / perRow;
  const ch = 15;
  for (let i = 0; i < list.length; i += perRow) {
    ensure(c, ch + 2);
    const row = list.slice(i, i + perRow);
    doc.setFillColor(...HEAD);
    doc.roundedRect(c.M, c.y, avail, ch, 1.5, 1.5, 'F');
    row.forEach(([k, v], j) => {
      const x = c.M + j * cw + 4;
      if (j) {
        doc.setDrawColor(...LINE);
        doc.setLineWidth(0.25);
        doc.line(c.M + j * cw, c.y + 3, c.M + j * cw, c.y + ch - 3);
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...MUTED);
      doc.text(pdfText(k.toUpperCase()), x, c.y + 5.2, { maxWidth: cw - 6 });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...INK);
      const val = doc.splitTextToSize(pdfText(v), cw - 6) as string[];
      doc.text(val[0] ?? '', x, c.y + 11.3);
    });
    c.y += ch + 3;
  }
  c.y += 3;
}

function cover(c: Ctx) {
  const { doc, project: p } = c;
  const m = p.meta;
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, c.W, 2.5, 'F');
  // un'eventuale pagina di continuazione porta il titolo del progetto, non "Copertina"
  c.section = m.title || t('pdf.techSheet');
  let y = c.M + 14;
  if (m.logo) {
    try {
      const props = doc.getImageProperties(m.logo);
      const h = 22;
      const w = Math.min(70, (props.width / props.height) * h);
      doc.addImage(m.logo, imageFormat(m.logo), c.W - c.M - w, c.M + 6, w, h);
    } catch {
      /* logo non valido: ignorato */
    }
  }
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(pdfText(t('pdf.techSheet').toUpperCase()), c.M, y);
  y += 12;
  doc.setTextColor(...INK);
  doc.setFontSize(28);
  const titleLines = doc.splitTextToSize(pdfText(m.title || t('project.untitled')), c.W - 2 * c.M - 60) as string[];
  doc.text(titleLines, c.M, y);
  y += titleLines.length * 11;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  if (m.artist) {
    doc.text(pdfText(m.artist), c.M, y);
    y += 7;
  }
  doc.setFontSize(11);
  doc.setTextColor(...MUTED);
  const line2 = [m.event, m.date, [m.venue, m.city].filter(Boolean).join(', '), m.organizer]
    .filter(Boolean)
    .join('  ·  ');
  if (line2) {
    doc.text(doc.splitTextToSize(pdfText(line2), c.W - 2 * c.M) as string[], c.M, y);
    y += 10;
  }
  c.y = y + 4;
  scheduleRow(c, [
    [t('meta.getIn'), m.schedule.getIn],
    [t('meta.soundcheck'), m.schedule.soundcheck],
    [t('meta.doors'), m.schedule.doors],
    [t('meta.show'), m.schedule.show],
    [t('meta.curfew'), m.schedule.curfew],
    [t('meta.getOut'), m.schedule.getOut],
    [t('meta.docVersion'), m.docVersion],
  ]);
  if (m.contacts.length) {
    subTitle(c, t('meta.contacts'));
    drawTable(
      c,
      {
        headers: [t('meta.role'), t('meta.name'), t('meta.phone'), 'Email'],
        rows: m.contacts.map((x) => [x.role, x.name, x.phone, x.email]),
      },
      8.5,
    );
  }
  if (m.revisions.length) {
    subTitle(c, t('meta.revisions'));
    drawTable(
      c,
      {
        headers: [t('meta.version'), t('meta.date'), t('meta.author'), t('meta.note')],
        rows: m.revisions.map((x) => [x.version, x.date, x.author, x.note]),
      },
      8.5,
    );
  }
  // sommario scene
  subTitle(c, t('pdf.summary'));
  drawTable(
    c,
    {
      headers: [t('pdf.scene'), t('pdf.stage'), t('tbl.inputs'), t('tbl.outputs'), t('pdf.objects'), 'kW', 'kg'],
      rows: p.scenes.map((s) => [
        s.name,
        `${fmtNum(s.stage.width, 1)} × ${fmtNum(s.stage.depth, 1)} m, h ${fmtNum(s.stage.height, 2)} m`,
        s.channels.length,
        s.outputs.length,
        s.objects.filter((o) => o.kind === 'item').length,
        fmtNum(computePower(s.objects, p.rider.voltage, p.rider.powerFactor).kW, 2),
        fmtNum(totalWeight(p, s), 0),
      ]),
    },
    8.5,
  );
}

function monitorTable(scene: Scene, lang: Lang, project: Project) {
  const chName = new Map(scene.channels.map((ch, i) => [ch.id, `${i + 1} ${ch.name}`]));
  const levels: Record<string, string> = { '+': '+', '++': '++', '+++': '+++', '-': '-', ref: 'ref' };
  return {
    headers: [t('col.n'), t('col.name'), t('col.kind'), t('col.listener'), t('mon.requests'), t('mon.content')],
    rows: scene.outputs
      .filter((o) => ['wedge', 'iem', 'sidefill', 'drumfill', 'aux'].includes(o.kind))
      .map((o, i) => {
        const listener = o.listenerId ? scene.objects.find((x) => x.id === o.listenerId) : undefined;
        const req = [...o.standardRequests.map((k) => t(`req.${k}`)), o.requests].filter(Boolean).join('; ');
        const content = o.content.map((x) => `${chName.get(x.channelId) ?? '?'} ${levels[x.level]}`).join(', ');
        return [
          i + 1,
          o.name,
          t(`out.${o.kind}`) + (o.stereo ? ' (st)' : ''),
          listener ? objectName(listener, lang, project) : '',
          req,
          content,
        ];
      }),
  };
}

export async function buildPdf(
  project: Project,
  o: PdfOptions,
  lang: Lang,
  shots: Record<string, string[]>,
  /** se passato, riceve la prima pagina di ogni sezione (chiavi di `o.sections`) */
  pages?: Record<string, number>,
): Promise<Uint8Array> {
  const mark = (key: string) => {
    if (pages && pages[key] === undefined) pages[key] = doc.getNumberOfPages();
  };
  const doc = new jsPDF({ orientation: o.orientation, unit: 'mm', format: o.format, compress: true });
  doc.setProperties({ title: pdfText(project.meta.title), subject: t('pdf.techSheet'), creator: 'Stage Plot Studio' });
  const c: Ctx = {
    doc,
    W: doc.internal.pageSize.getWidth(),
    H: doc.internal.pageSize.getHeight(),
    M: o.margin,
    y: o.margin + 12,
    section: '',
    project,
    lang,
  };
  const S = o.sections;
  let first = true;
  const start = (key: string, section: string) => {
    if (first) {
      first = false;
      c.section = section;
      c.y = c.M + 12;
      pageTitle(c, section);
    } else newPage(c, section);
    mark(key);
  };
  if (S.cover) {
    first = false;
    cover(c);
    mark('cover');
  }
  const scenes = o.allScenes
    ? project.scenes
    : [project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0]];
  const multi = scenes.length > 1;
  for (const scene of scenes) {
    const sfx = multi ? ` · ${scene.name}` : '';
    const draw = { theme: 'light' as const, lang, layers: o.layers, scale: PX_PER_M, hierarchy: o.hierarchy ?? true };
    const elev = { ...draw, viewTitle: false };
    if (S.plan) {
      start('plan', t('pdf.plan') + sfx);
      const r = renderPlanSvg(project, scene, draw);
      // scala di stampa esatta e "tonda" (1:50, 1:75, 1:100…), misurabile col righello
      const availW = c.W - 2 * c.M;
      const availH = c.H - c.y - c.M - 14;
      const wM = r.width / PX_PER_M;
      const hM = r.height / PX_PER_M;
      const fit = Math.min(availW / wM, availH / hM);
      const n = printScale(fit);
      const k = 1000 / n;
      const box = { x: c.M, y: c.y, w: wM * k, h: hM * k };
      box.x = c.M + (availW - box.w) / 2;
      const d = await drawSvgAt(c, r.svg, r.width, r.height, box);
      scaleBar(c, d.x, d.y + d.h + 5, k, n, o.format.toUpperCase());
      c.y = d.y + d.h + 10;
    }
    if (S.elevations) {
      start('elevations', t('pdf.elevations') + sfx);
      const f = renderElevationSvg(project, scene, 'front', elev);
      const sd = renderElevationSvg(project, scene, 'side', elev);
      const availW = c.W - 2 * c.M;
      const top = c.y + 6;
      const availH = c.H - top - c.M - 14;
      // stessa scala per le due viste; in orizzontale affiancate, in verticale una sotto l'altra
      const fW = f.width / PX_PER_M;
      const fH = f.height / PX_PER_M;
      const sW = sd.width / PX_PER_M;
      const sH = sd.height / PX_PER_M;
      const gap = 8;
      // affiancate o una sotto l'altra: vince la disposizione che stampa più grande
      const fitSide = Math.min((availW - gap) / (fW + sW), availH / Math.max(fH, sH));
      const fitStack = Math.min(availW / Math.max(fW, sW), (availH - gap - 8) / (fH + sH));
      const side = fitSide >= fitStack;
      const fit = side ? fitSide : fitStack;
      const n = printScale(fit);
      const k = 1000 / n;
      const label = (txt: string, x: number, y: number) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        doc.text(pdfText(txt.toUpperCase()), x, y);
      };
      if (side) {
        const total = (fW + sW) * k + gap;
        const x0 = c.M + (availW - total) / 2;
        label(t('pdf.viewFront'), x0, top - 2);
        const a = await drawSvgAt(c, f.svg, f.width, f.height, { x: x0, y: top, w: fW * k, h: fH * k });
        const sx = x0 + fW * k + gap;
        label(t('pdf.viewSide'), sx, top - 2);
        const b = await drawSvgAt(c, sd.svg, sd.width, sd.height, { x: sx, y: top, w: sW * k, h: sH * k });
        scaleBar(c, a.x, Math.max(a.y + a.h, b.y + b.h) + 5, k, n, o.format.toUpperCase());
        c.y = Math.max(a.y + a.h, b.y + b.h) + 10;
      } else {
        const x0 = c.M + (availW - Math.max(fW, sW) * k) / 2;
        label(t('pdf.viewFront'), x0, top - 2);
        const a = await drawSvgAt(c, f.svg, f.width, f.height, { x: x0, y: top, w: fW * k, h: fH * k });
        label(t('pdf.viewSide'), x0, a.y + a.h + 7);
        const b = await drawSvgAt(c, sd.svg, sd.width, sd.height, { x: x0, y: a.y + a.h + 9, w: sW * k, h: sH * k });
        scaleBar(c, b.x, b.y + b.h + 5, k, n, o.format.toUpperCase());
        c.y = b.y + b.h + 10;
      }
    }
    const sh = shots[scene.id] ?? [];
    if (S.view3d && sh.length) {
      start('view3d', t('pdf.view3d') + sfx);
      const availW = c.W - 2 * c.M;
      const names = [t('pdf.shotFoh'), t('pdf.shotTop')];
      const side = c.W > c.H && sh.length > 1;
      const gap = 6;
      const capH = 6;
      if (side) {
        // due inquadrature affiancate, grandi quanto possibile
        const availH = c.H - c.y - c.M - 10 - capH;
        const w = Math.min((availW - gap * (sh.length - 1)) / sh.length, (availH * 16) / 9);
        const h = (w * 9) / 16;
        const x0 = c.M + (availW - (w * sh.length + gap * (sh.length - 1))) / 2;
        sh.forEach((url, i) => {
          const x = x0 + i * (w + gap);
          doc.addImage(url, 'PNG', x, c.y, w, h, undefined, 'FAST');
          doc.setDrawColor(...LINE);
          doc.setLineWidth(0.25);
          doc.roundedRect(x, c.y, w, h, 1.2, 1.2);
          caption(c, names[i] ?? '', x, c.y + h + 4.5);
        });
        c.y += h + capH + 4;
      } else {
        const each = (c.H - c.y - c.M - 10 - (gap + capH) * sh.length) / sh.length;
        sh.forEach((url, i) => {
          const kk = Math.min(availW / 16, each / 9);
          const w = 16 * kk;
          const h = 9 * kk;
          const x = c.M + (availW - w) / 2;
          doc.addImage(url, 'PNG', x, c.y, w, h, undefined, 'FAST');
          doc.setDrawColor(...LINE);
          doc.setLineWidth(0.25);
          doc.roundedRect(x, c.y, w, h, 1.2, 1.2);
          caption(c, names[i] ?? '', x, c.y + h + 4.5);
          c.y += h + capH + gap;
        });
      }
    }
    if (S.inputs && scene.channels.length) {
      start('inputs', t('tbl.inputs') + sfx);
      drawTable(c, inputTable(project, scene, false), 7.6, { dropEmpty: true });
    }
    if (S.outputs && scene.outputs.length) {
      start('outputs', t('tbl.outputs') + sfx);
      drawTable(c, outputTable(scene, lang, project), 7.6, { dropEmpty: true });
    }
    if (S.monitors) {
      const mt = monitorTable(scene, lang, project);
      if (mt.rows.length) {
        start('monitors', t('tab.monitor') + sfx);
        drawTable(c, mt, 7.8, { dropEmpty: true });
      }
    }
    if (S.patch && (scene.channels.length || scene.outputs.length)) {
      start('patch', t('tbl.patch') + sfx);
      if (scene.stageboxes.length)
        drawTable(
          c,
          {
            headers: [t('patch.box'), t('col.kind'), 'In', 'Out', t('patch.location')],
            rows: scene.stageboxes.map((b) => [b.name, t(`box.${b.kind}`), b.inputs, b.outputs, b.location]),
          },
          8,
        );
      drawTable(c, patchTable(scene), 7.6, { dropEmpty: true });
    }
    if (S.bom) {
      const tb = bomTable(project, scene, lang);
      if (tb.rows.length) {
        start('bom', t('tbl.bom') + sfx);
        drawTable(c, tb);
        paragraph(c, `${t('rider.totalWeight')}: ${fmtNum(totalWeight(project, scene), 0)} kg`);
      }
    }
    if (S.cables) {
      const tb = cablesTable(scene);
      if (tb.rows.length) {
        start('cables', t('tbl.cables') + sfx);
        paragraph(c, t('pdf.cablesNote'), 8.5);
        drawTable(c, tb);
      }
    }
    if (S.power) {
      const pw = computePower(scene.objects, project.rider.voltage, project.rider.powerFactor, (ob) =>
        objectName(ob, lang, project),
      );
      if (pw.items.length) {
        start('power', t('rider.powerTitle') + sfx);
        keyValues(c, [
          [
            t('pw.total'),
            `${fmtNum(pw.kW, 2)} kW · ${fmtNum(pw.kVA, 2)} kVA (cos φ ${project.rider.powerFactor})`.replace(
              'φ',
              'phi',
            ),
          ],
          [t('pw.single'), `${fmtNum(pw.ampsSingle, 1)} A @ ${project.rider.voltage} V`],
          [
            t('pw.phases'),
            `L1 ${fmtNum(pw.phaseAmps.L1, 1)} A · L2 ${fmtNum(pw.phaseAmps.L2, 1)} A · L3 ${fmtNum(pw.phaseAmps.L3, 1)} A`,
          ],
          [t('pw.imbalance'), `${fmtNum(pw.imbalancePct, 0)} %`],
        ]);
        drawTable(
          c,
          { headers: [t('col.item'), 'W', t('pw.phase')], rows: pw.items.map((x) => [x.label, x.w, x.phase]) },
          8,
        );
      }
    }
    if (S.notes && scene.notes) {
      start('notes', t('pdf.notes') + sfx);
      paragraph(c, scene.notes);
    }
  }
  if (S.rider) {
    const r = project.rider;
    const rows: [string, string][] = [
      [t('rider.pa'), r.pa],
      [t('rider.foh'), r.foh],
      [t('rider.monitors'), r.monitors],
      [t('rider.lights'), r.lights],
      [t('rider.video'), r.video],
      [t('rider.backline'), r.backline],
      [t('rider.power'), r.power],
      [t('rider.crew'), r.crew],
      [t('rider.hospitality'), r.hospitality],
      [t('rider.safety'), r.safety],
      [
        t('rider.times'),
        `${t('rider.setup')} ${r.setupMinutes}′ · ${t('rider.soundcheck')} ${r.soundcheckMinutes}′ · ${t('rider.teardown')} ${r.teardownMinutes}′`.replace(
          /′/g,
          ' min',
        ),
      ],
    ];
    start('rider', t('tab.rider'));
    keyValues(c, rows, 38);
  }
  if (S.notes && project.meta.notes) {
    subTitle(c, t('pdf.notes'));
    mark('notes');
    paragraph(c, project.meta.notes);
  }
  if (S.checklists) {
    const cl = project.checklists;
    const groups = [
      ['load', cl.load],
      ['setup', cl.setup],
      ['soundcheck', cl.soundcheck],
    ] as const;
    if (groups.some(([, g]) => g.length)) {
      start('checklists', t('pdf.checklists'));
      for (const [k, g] of groups) {
        if (!g.length) continue;
        subTitle(c, t(`cl.${k}`));
        for (const it of g) {
          ensure(c, 6);
          doc.setDrawColor(...MUTED);
          doc.rect(c.M, c.y + 0.6, 3.4, 3.4);
          if (it.done) {
            doc.setFont('helvetica', 'bold');
            doc.text('x', c.M + 0.8, c.y + 3.3);
          }
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          doc.setTextColor(...INK);
          doc.text(pdfText(it.text), c.M + 6, c.y + 3.4);
          c.y += 5.6;
        }
        c.y += 2;
      }
    }
  }
  if (first) {
    c.section = project.meta.title;
    pageTitle(c, project.meta.title);
    paragraph(c, t('pdf.empty'));
  }
  // intestazioni e piè di pagina
  const n = doc.getNumberOfPages();
  const m = project.meta;
  const stamp = new Date().toISOString().slice(0, 10);
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (i > 1 || !S.cover) {
      // filo neutro con un breve tratto d'accento: l'ambra resta un segno, non una cornice
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.25);
      doc.line(c.M, c.M + 2, c.W - c.M, c.M + 2);
      doc.setDrawColor(...ACCENT);
      doc.setLineWidth(0.8);
      doc.line(c.M, c.M + 2, c.M + 14, c.M + 2);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    if (i > 1 || !S.cover) {
      doc.text(pdfText([m.title, m.artist, m.date].filter(Boolean).join(' · ')), c.M, c.M);
      doc.text(pdfText([m.venue, m.city].filter(Boolean).join(', ')), c.W - c.M, c.M, { align: 'right' });
    }
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(c.M, c.H - c.M - 4, c.W - c.M, c.H - c.M - 4);
    doc.text(pdfText(`${t('meta.docVersion')} ${m.docVersion} · ${stamp} · Stage Plot Studio`), c.M, c.H - c.M);
    doc.text(pdfText(t('pdf.page', { n: i, total: n })), c.W - c.M, c.H - c.M, { align: 'right' });
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
