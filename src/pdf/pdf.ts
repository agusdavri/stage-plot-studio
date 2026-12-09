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
const LINE: [number, number, number] = [220, 223, 228];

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

function subTitle(c: Ctx, text: string) {
  ensure(c, 14);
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
export function drawTable(c: Ctx, tb: Pick<Table, 'headers' | 'rows'>, fontSize = 7.6) {
  const { doc } = c;
  const avail = c.W - 2 * c.M;
  const cols = tb.headers.length;
  if (!cols) return;
  doc.setFontSize(fontSize);
  doc.setFont('helvetica', 'normal');
  // larghezze proporzionali al contenuto (con limiti)
  const want = tb.headers.map((h, i) => {
    let m = doc.getTextWidth(pdfText(h)) + 3;
    for (const r of tb.rows.slice(0, 200)) m = Math.max(m, Math.min(60, doc.getTextWidth(pdfText(fmtCell(r[i]))) + 3));
    return Math.max(7, m);
  });
  const sum = want.reduce((a, b) => a + b, 0);
  const widths = sum > avail ? want.map((w) => (w / sum) * avail) : want.map((w) => w + (avail - sum) / cols);
  const lh = fontSize * 0.42;
  const header = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize - 0.4);
    const lines = tb.headers.map((h, i) => doc.splitTextToSize(pdfText(h), widths[i] - 2) as string[]);
    const hh = Math.max(...lines.map((l) => l.length)) * lh + 2.6;
    doc.setFillColor(243, 244, 246);
    doc.rect(c.M, c.y, avail, hh, 'F');
    doc.setTextColor(...MUTED);
    let x = c.M;
    lines.forEach((l, i) => {
      l.forEach((s, j) => doc.text(s, x + 1, c.y + 2.6 + lh * 0.8 + j * lh));
      x += widths[i];
    });
    c.y += hh;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
  };
  ensure(c, 16);
  header();
  tb.rows.forEach((r, ri) => {
    const lines = r.map((v, i) => doc.splitTextToSize(pdfText(fmtCell(v)), Math.max(2, widths[i] - 2)) as string[]);
    const rh = Math.max(1, ...lines.map((l) => l.length)) * lh + 2;
    if (c.y + rh > c.H - c.M - 8) {
      newPage(c, c.section);
      header();
    }
    if (ri % 2) {
      doc.setFillColor(250, 250, 251);
      doc.rect(c.M, c.y, avail, rh, 'F');
    }
    doc.setTextColor(...INK);
    let x = c.M;
    lines.forEach((l, i) => {
      l.forEach((s, j) => doc.text(s, x + 1, c.y + 1.2 + lh * 0.8 + j * lh));
      x += widths[i];
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.15);
    doc.line(c.M, c.y + rh, c.M + avail, c.y + rh);
    c.y += rh;
  });
  c.y += 4;
}

function fmtCell(v: unknown): string {
  if (v === true) return 'x';
  if (v === false || v === undefined || v === null) return '';
  return String(v);
}

async function drawSvg(c: Ctx, svg: string, w: number, h: number, maxH?: number) {
  const availW = c.W - 2 * c.M;
  const availH = maxH ?? c.H - c.y - c.M - 8;
  const k = Math.min(availW / w, availH / h);
  const dw = w * k;
  const dh = h * k;
  const el = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement as unknown as SVGSVGElement;
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:1px;height:1px;overflow:hidden';
  holder.appendChild(el);
  document.body.appendChild(holder);
  try {
    await svg2pdf(el, c.doc, { x: c.M + (availW - dw) / 2, y: c.y, width: dw, height: dh });
  } finally {
    holder.remove();
  }
  c.doc.setDrawColor(...LINE);
  c.doc.setLineWidth(0.2);
  c.doc.rect(c.M + (availW - dw) / 2, c.y, dw, dh);
  c.y += dh + 4;
}

function imageFormat(dataUrl: string): string {
  const m = /^data:image\/(png|jpe?g|webp)/i.exec(dataUrl);
  return m ? (m[1].toLowerCase().startsWith('jp') ? 'JPEG' : m[1].toUpperCase()) : 'PNG';
}

function cover(c: Ctx) {
  const { doc, project: p } = c;
  const m = p.meta;
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, c.W, 4, 'F');
  let y = c.M + 18;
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
  const sc = m.schedule;
  keyValues(c, [
    [t('meta.getIn'), sc.getIn],
    [t('meta.soundcheck'), sc.soundcheck],
    [t('meta.doors'), sc.doors],
    [t('meta.show'), sc.show],
    [t('meta.curfew'), sc.curfew],
    [t('meta.getOut'), sc.getOut],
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
): Promise<Uint8Array> {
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
  const start = (section: string) => {
    if (first) {
      first = false;
      c.section = section;
      c.y = c.M + 12;
      pageTitle(c, section);
    } else newPage(c, section);
  };
  if (S.cover) {
    first = false;
    c.section = t('pdf.cover');
    cover(c);
  }
  const scenes = o.allScenes
    ? project.scenes
    : [project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0]];
  const multi = scenes.length > 1;
  for (const scene of scenes) {
    const sfx = multi ? ` · ${scene.name}` : '';
    if (S.plan) {
      start(t('pdf.plan') + sfx);
      const r = renderPlanSvg(project, scene, {
        theme: 'light',
        lang,
        layers: o.layers,
        scale: 40,
        hierarchy: o.hierarchy ?? true,
      });
      await drawSvg(c, r.svg, r.width, r.height);
    }
    if (S.elevations) {
      start(t('pdf.elevations') + sfx);
      const half = (c.H - c.y - c.M - 18) / 2;
      const f = renderElevationSvg(project, scene, 'front', {
        theme: 'light',
        lang,
        layers: o.layers,
        scale: 40,
        hierarchy: o.hierarchy ?? true,
      });
      subTitle(c, t('view.front'));
      await drawSvg(c, f.svg, f.width, f.height, half);
      const sd = renderElevationSvg(project, scene, 'side', {
        theme: 'light',
        lang,
        layers: o.layers,
        scale: 40,
        hierarchy: o.hierarchy ?? true,
      });
      subTitle(c, t('view.side'));
      await drawSvg(c, sd.svg, sd.width, sd.height, half);
    }
    const sh = shots[scene.id] ?? [];
    if (S.view3d && sh.length) {
      start(t('pdf.view3d') + sfx);
      const availW = c.W - 2 * c.M;
      const each = (c.H - c.y - c.M - 10 - 4 * (sh.length - 1)) / sh.length;
      for (const url of sh) {
        const k = Math.min(availW / 16, each / 9);
        const w = 16 * k;
        const h = 9 * k;
        doc.addImage(url, 'PNG', c.M + (availW - w) / 2, c.y, w, h, undefined, 'FAST');
        c.y += h + 4;
      }
    }
    if (S.inputs && scene.channels.length) {
      start(t('tbl.inputs') + sfx);
      drawTable(c, inputTable(project, scene, false));
    }
    if (S.outputs && scene.outputs.length) {
      start(t('tbl.outputs') + sfx);
      drawTable(c, outputTable(scene, lang, project));
    }
    if (S.monitors) {
      const mt = monitorTable(scene, lang, project);
      if (mt.rows.length) {
        start(t('tab.monitor') + sfx);
        drawTable(c, mt, 7.8);
      }
    }
    if (S.patch && (scene.channels.length || scene.outputs.length)) {
      start(t('tbl.patch') + sfx);
      if (scene.stageboxes.length)
        drawTable(
          c,
          {
            headers: [t('patch.box'), t('col.kind'), 'In', 'Out', t('patch.location')],
            rows: scene.stageboxes.map((b) => [b.name, t(`box.${b.kind}`), b.inputs, b.outputs, b.location]),
          },
          8,
        );
      drawTable(c, patchTable(scene));
    }
    if (S.bom) {
      const tb = bomTable(project, scene, lang);
      if (tb.rows.length) {
        start(t('tbl.bom') + sfx);
        drawTable(c, tb);
        paragraph(c, `${t('rider.totalWeight')}: ${fmtNum(totalWeight(project, scene), 0)} kg`);
      }
    }
    if (S.cables) {
      const tb = cablesTable(scene);
      if (tb.rows.length) {
        start(t('tbl.cables') + sfx);
        paragraph(c, t('pdf.cablesNote'), 8.5);
        drawTable(c, tb);
      }
    }
    if (S.power) {
      const pw = computePower(scene.objects, project.rider.voltage, project.rider.powerFactor, (ob) =>
        objectName(ob, lang, project),
      );
      if (pw.items.length) {
        start(t('rider.powerTitle') + sfx);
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
      start(t('pdf.notes') + sfx);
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
    start(t('tab.rider'));
    keyValues(c, rows, 38);
  }
  if (S.notes && project.meta.notes) {
    subTitle(c, t('pdf.notes'));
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
      start(t('pdf.checklists'));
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
    doc.setDrawColor(...ACCENT);
    doc.setLineWidth(0.6);
    if (i > 1 || !S.cover) doc.line(c.M, c.M + 2, c.W - c.M, c.M + 2);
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
