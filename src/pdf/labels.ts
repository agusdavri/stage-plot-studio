/**
 * Etichette da stampare: adesivi per cavi e microfoni (foglio A4 standard 3 × 8 da 70 × 35 mm)
 * e strisce per il nastro del mixer (8 canali da 25 mm). Misure reali: stampare al 100 %.
 */
import { jsPDF } from 'jspdf';
import type { Scene } from '../model/schema';
import { pdfText } from './text';

export type LabelKind = 'stickers' | 'strips';
export interface LabelOptions {
  kind: LabelKind;
  what: 'in' | 'out';
  /** copie di ogni adesivo: una per capo del cavo */
  copies: 1 | 2;
}

export interface LabelCell {
  n: string;
  name: string;
  sub: string;
  port: string;
  color: string;
}

const COLORS: Record<string, string> = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  green: '#22c55e',
  cyan: '#06b6d4',
  blue: '#3b82f6',
  purple: '#a855f7',
  pink: '#ec4899',
  white: '#e5e7eb',
};

export function labelCells(scene: Scene, what: 'in' | 'out'): LabelCell[] {
  const boxes = new Map(scene.stageboxes.map((b) => [b.id, b.name]));
  const port = (p: { stageboxId: string; port: number }) =>
    p.port ? `${boxes.get(p.stageboxId) ?? ''} · ${p.port}`.replace(/^ · /, '') : '';
  return what === 'in'
    ? scene.channels.map((c, i) => ({
        n: String(i + 1),
        name: c.name || c.source,
        sub: [c.mic, c.phantom ? '48V' : ''].filter(Boolean).join(' · '),
        port: port(c.patch),
        color: COLORS[c.color] ?? '',
      }))
    : scene.outputs.map((o, i) => ({
        n: `${i + 1}`,
        name: o.name,
        sub: o.destination,
        port: port(o.patch),
        color: '',
      }));
}

/** testo su una riga: prima rimpicciolisce, poi accorcia con i puntini */
function fit(doc: jsPDF, text: string, x: number, y: number, w: number, size: number, min: number, center = false) {
  let s = pdfText(text);
  let fs = size;
  doc.setFontSize(fs);
  while (fs > min && doc.getTextWidth(s) > w) doc.setFontSize((fs -= 0.5));
  if (doc.getTextWidth(s) > w) {
    while (s.length > 1 && doc.getTextWidth(s + '…') > w) s = s.slice(0, -1);
    s += '…';
  }
  doc.text(s, center ? x + w / 2 : x, y, center ? { align: 'center' } : undefined);
}

export function buildLabelsPdf(scene: Scene, o: LabelOptions): Uint8Array {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const cells = labelCells(scene, o.what);
  if (o.kind === 'stickers') {
    const list = cells.flatMap((c) => Array.from({ length: o.copies }, () => c));
    const [w, h, top] = [70, 35, 8.5];
    list.forEach((c, i) => {
      const k = i % 24;
      if (i && !k) doc.addPage();
      const x = (k % 3) * w;
      const y = top + Math.floor(k / 3) * h;
      doc.setDrawColor(215);
      doc.setLineWidth(0.1);
      doc.rect(x, y, w, h);
      if (c.color) {
        doc.setFillColor(c.color);
        doc.rect(x + 5, y + 5, 2, h - 10, 'F');
      }
      doc.setTextColor(20);
      doc.setFont('helvetica', 'bold');
      fit(doc, c.n, x + 9, y + 21, 15, 30, 16, true);
      fit(doc, c.name, x + 27, y + 13, w - 32, 15, 8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(90);
      fit(doc, c.sub, x + 27, y + 19.5, w - 32, 9.5, 7);
      doc.setTextColor(20);
      doc.setFont('helvetica', 'bold');
      fit(doc, c.port, x + 27, y + 27, w - 32, 11, 7);
    });
  } else {
    const [w, h, x0, gap] = [25, 14, 5, 10];
    const perPage = 11;
    for (let r = 0; r * 8 < cells.length; r++) {
      const k = r % perPage;
      if (r && !k) doc.addPage();
      const y = 14 + k * (h + gap);
      cells.slice(r * 8, r * 8 + 8).forEach((c, i) => {
        const x = x0 + i * w;
        if (c.color) {
          doc.setFillColor(c.color);
          doc.rect(x, y, w, 1.6, 'F');
        }
        doc.setDrawColor(150);
        doc.setLineWidth(0.15);
        doc.rect(x, y, w, h);
        doc.setTextColor(110);
        doc.setFont('helvetica', 'normal');
        fit(doc, c.n, x + 1, y + 5, w - 2, 7.5, 6, true);
        doc.setTextColor(20);
        doc.setFont('helvetica', 'bold');
        fit(doc, c.name, x + 1, y + 10.6, w - 2, 12, 6.5, true);
      });
    }
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
