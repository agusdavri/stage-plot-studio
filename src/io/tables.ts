/** Tabelle (input list, output list, patch, BOM, cavi) per CSV/XLSX/PDF/HTML */
import { computeBom } from '../calc/bom';
import { computeCables, summarizeCables } from '../calc/cables';
import { t } from '../i18n';
import { objectName, type Lang } from '../library';
import { getConsole, truncateScribble } from '../model/consoles';
import { createChannel } from '../model/factory';
import { effectiveConsoleInput } from '../model/ops';
import type { Channel, Project, Scene } from '../model/schema';

export type Cell = string | number | boolean;
export interface Table {
  id: string;
  title: string;
  headers: string[];
  rows: Cell[][];
}

export const CHANNEL_COLUMNS = [
  'n',
  'name',
  'source',
  'mic',
  'stand',
  'phantom',
  'pad',
  'hpf',
  'polarity',
  'gain',
  'insert',
  'group',
  'mixes',
  'stagebox',
  'port',
  'console',
  'color',
  'notes',
] as const;

export function inputTable(project: Project, scene: Scene, truncate = false): Table {
  const con = getConsole(project.settings.consoleModel);
  const max = Math.min(project.settings.scribbleMax, con.scribble);
  const boxes = new Map(scene.stageboxes.map((b) => [b.id, b.name]));
  const outs = new Map(scene.outputs.map((o) => [o.id, o.name]));
  return {
    id: 'inputs',
    title: t('tbl.inputs'),
    headers: CHANNEL_COLUMNS.map((c) => t('col.' + c)),
    rows: scene.channels.map((c, i) => [
      i + 1,
      truncate ? truncateScribble(c.name, max) : c.name,
      c.source,
      c.mic + (c.wireless ? ' (WL)' : ''),
      c.stand,
      c.phantom ? '48V' : '',
      c.pad ? 'PAD' : '',
      c.hpf ? `${c.hpf} Hz` : '',
      c.polarity ? 'Ø' : '',
      c.gain,
      c.insert,
      c.group,
      c.monitorMixes
        .map((id) => outs.get(id) ?? '')
        .filter(Boolean)
        .join(', '),
      boxes.get(c.patch.stageboxId) ?? '',
      c.patch.port || '',
      effectiveConsoleInput(scene, c),
      c.color,
      c.notes,
    ]),
  };
}

export function outputTable(scene: Scene, lang: Lang, project: Project): Table {
  const boxes = new Map(scene.stageboxes.map((b) => [b.id, b.name]));
  const objs = new Map(scene.objects.map((o) => [o.id, o]));
  return {
    id: 'outputs',
    title: t('tbl.outputs'),
    headers: [
      '#',
      t('col.name'),
      t('col.kind'),
      t('col.dest'),
      t('col.listener'),
      'Stereo',
      t('col.stagebox'),
      t('col.port'),
      t('col.consoleOut'),
      t('col.notes'),
    ],
    rows: scene.outputs.map((o, i) => [
      i + 1,
      o.name,
      t('out.' + o.kind),
      o.destination,
      o.listenerId && objs.get(o.listenerId) ? objectName(objs.get(o.listenerId)!, lang, project) : '',
      o.stereo ? 'ST' : '',
      boxes.get(o.patch.stageboxId) ?? '',
      o.patch.port || '',
      o.consoleOut,
      [o.requests, o.notes].filter(Boolean).join(' · '),
    ]),
  };
}

export function patchTable(scene: Scene): Table {
  const rows: Cell[][] = [];
  for (const b of scene.stageboxes) {
    for (let p = 1; p <= b.inputs; p++) {
      const chs = scene.channels.filter((c) => c.patch.stageboxId === b.id && c.patch.port === p);
      rows.push([
        b.name,
        'IN',
        p,
        chs.map((c) => scene.channels.indexOf(c) + 1).join(', '),
        chs.map((c) => c.name).join(', '),
        chs.map((c) => effectiveConsoleInput(scene, c)).join(', '),
      ]);
    }
    for (let p = 1; p <= b.outputs; p++) {
      const os = scene.outputs.filter((o) => o.patch.stageboxId === b.id && o.patch.port === p);
      rows.push([b.name, 'OUT', p, '', os.map((o) => o.name).join(', '), os.map((o) => o.consoleOut).join(', ')]);
    }
  }
  return {
    id: 'patch',
    title: t('tbl.patch'),
    headers: [t('col.stagebox'), 'I/O', t('col.port'), 'Ch', t('col.name'), t('col.console')],
    rows,
  };
}

export function bomTable(project: Project, scene: Scene, lang: Lang): Table {
  return {
    id: 'bom',
    title: t('tbl.bom'),
    headers: [t('col.category'), t('col.item'), t('col.qty'), t('col.owned'), t('col.weight'), t('col.power')],
    rows: computeBom(project, scene, lang).map((l) => [
      t('cat.' + l.category),
      l.name,
      l.qty,
      t('owned.' + l.owned),
      l.weightKg ? Math.round(l.weightKg) : '',
      l.powerW || '',
    ]),
  };
}

export function cablesTable(scene: Scene): Table {
  const runs = computeCables(scene);
  return {
    id: 'cables',
    title: t('tbl.cables'),
    headers: [t('col.type'), t('col.length'), t('col.qty')],
    rows: summarizeCables(runs).map((s) => [s.type, `${s.length} m`, s.qty]),
  };
}

export function allTables(project: Project, scene: Scene, lang: Lang): Table[] {
  return [
    inputTable(project, scene),
    outputTable(scene, lang, project),
    patchTable(scene),
    bomTable(project, scene, lang),
    cablesTable(scene),
  ];
}

// ----------------------------------------------------------- import canali da tabella

const HEADER_ALIASES: Record<string, string[]> = {
  name: ['name', 'nome', 'scribble', 'nome breve', 'label', 'channel name', 'nome canale'],
  source: ['source', 'sorgente', 'strumento', 'instrument', 'sorgente/strumento'],
  mic: ['mic', 'microfono', 'mic/di', 'microfono/di', 'microphone', 'di'],
  stand: ['stand', 'asta'],
  phantom: ['48v', 'phantom', '+48', 'p48', 'phantom 48v'],
  pad: ['pad'],
  hpf: ['hpf', 'hp', 'low cut', 'filtro'],
  polarity: ['polarity', 'polarità', 'phase', 'fase', 'ø'],
  gain: ['gain', 'guadagno'],
  insert: ['insert', 'fx', 'insert/fx', 'insert / fx'],
  group: ['group', 'gruppo', 'bus', 'gruppo/bus'],
  color: ['color', 'colore'],
  notes: ['notes', 'note', 'comment', 'commenti'],
  port: ['port', 'porta'],
  console: ['console', 'ingresso console', 'console in', 'input'],
};

const truthy = (v: string) => /^(x|si|sì|yes|y|true|1|on|48v|\+48|pad|ø|inv)$/i.test(v.trim());

export function channelsFromRows(rows: string[][]): Channel[] {
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx: Record<string, number> = {};
  for (const [k, aliases] of Object.entries(HEADER_ALIASES)) {
    const i = header.findIndex((h) => aliases.includes(h) || aliases.some((a) => h === a.replace(/\s/g, '')));
    if (i >= 0) idx[k] = i;
  }
  const hasHeader = Object.keys(idx).length >= 2;
  const body = hasHeader ? rows.slice(1) : rows;
  if (!hasHeader) {
    // formato libero: [n,] nome, sorgente, mic
    const numFirst = body.every((r) => /^\d+$/.test((r[0] ?? '').trim()));
    const o = numFirst ? 1 : 0;
    Object.assign(idx, { name: o, source: o + 1, mic: o + 2, stand: o + 3 });
  }
  const get = (r: string[], k: string) => (idx[k] !== undefined ? (r[idx[k]] ?? '').trim() : '');
  return body
    .filter((r) => r.some((c) => c && c.trim()))
    .map((r) =>
      createChannel({
        name: get(r, 'name'),
        source: get(r, 'source'),
        mic: get(r, 'mic'),
        stand: get(r, 'stand'),
        phantom: truthy(get(r, 'phantom')),
        pad: truthy(get(r, 'pad')),
        hpf: parseFloat(get(r, 'hpf')) || 0,
        polarity: truthy(get(r, 'polarity')),
        gain: get(r, 'gain'),
        insert: get(r, 'insert'),
        group: get(r, 'group'),
        color: get(r, 'color'),
        notes: get(r, 'notes'),
        consoleInput: parseInt(get(r, 'console')) || 0,
      }),
    );
}
