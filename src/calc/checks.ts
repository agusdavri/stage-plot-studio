import { LIBRARY } from '../library/items';
import { getConsole } from '../model/consoles';
import { effectiveConsoleInput } from '../model/ops';
import type { Project, Scene } from '../model/schema';

export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
  severity: Severity;
  code: string;
  params: Record<string, string | number>;
  channelId?: string;
  objectId?: string;
  outputId?: string;
}

const RIBBONS = new Set(['R121', 'M160', 'R-121', 'M 160']);

/** modello → necessita phantom? (dalla libreria microfoni) */
const MIC_P48 = new Map<string, boolean>();
for (const i of LIBRARY) if (i.cat === 'mics' && i.model) MIC_P48.set(i.model.toLowerCase(), !!i.ch?.[0]?.p48);

function micNeedsPhantom(mic: string): boolean | undefined {
  const m = mic.toLowerCase().trim();
  if (!m) return undefined;
  if (MIC_P48.has(m)) return MIC_P48.get(m);
  if (m.includes('di attiva')) return true;
  if (m.includes('di passiva') || m.includes('linea') || m.includes('di usb')) return false;
  return undefined;
}

export function runChecks(project: Project, scene: Scene): Issue[] {
  const issues: Issue[] = [];
  const con = getConsole(project.settings.consoleModel);
  const scribbleMax = Math.min(project.settings.scribbleMax, con.scribble);
  const objIds = new Set(scene.objects.map((o) => o.id));
  const boxes = new Map(scene.stageboxes.map((b) => [b.id, b]));
  const portUse = new Map<string, string[]>();
  const consoleUse = new Map<number, string[]>();

  scene.channels.forEach((c, i) => {
    const n = i + 1;
    const p = { n, name: c.name || '—' };
    if (!c.name.trim()) issues.push({ severity: 'info', code: 'noName', params: p, channelId: c.id });
    if (!c.source.trim() && !c.objectId)
      issues.push({ severity: 'warning', code: 'noSource', params: p, channelId: c.id });
    if (!c.mic.trim()) issues.push({ severity: 'warning', code: 'noMic', params: p, channelId: c.id });
    if (c.objectId && !objIds.has(c.objectId))
      issues.push({ severity: 'warning', code: 'orphan', params: p, channelId: c.id });
    if (c.name.length > scribbleMax)
      issues.push({ severity: 'warning', code: 'scribble', params: { ...p, max: scribbleMax }, channelId: c.id });
    const need = micNeedsPhantom(c.mic);
    const isRibbon = [...RIBBONS].some((r) => c.mic.toUpperCase().includes(r.toUpperCase()));
    if (c.phantom && isRibbon)
      issues.push({ severity: 'error', code: 'p48Ribbon', params: { ...p, mic: c.mic }, channelId: c.id });
    else if (c.phantom && c.mic.toLowerCase().includes('linea'))
      issues.push({ severity: 'warning', code: 'p48Line', params: { ...p, mic: c.mic }, channelId: c.id });
    else if (c.phantom && need === false && !c.wireless)
      issues.push({ severity: 'info', code: 'p48NotNeeded', params: { ...p, mic: c.mic }, channelId: c.id });
    if (!c.phantom && need === true && !c.wireless)
      issues.push({ severity: 'warning', code: 'p48Missing', params: { ...p, mic: c.mic }, channelId: c.id });

    if (c.patch.stageboxId) {
      const b = boxes.get(c.patch.stageboxId);
      if (!b) issues.push({ severity: 'error', code: 'boxMissing', params: p, channelId: c.id });
      else if (!c.patch.port)
        issues.push({ severity: 'warning', code: 'portMissing', params: { ...p, box: b.name }, channelId: c.id });
      else if (c.patch.port > b.inputs)
        issues.push({
          severity: 'error',
          code: 'portRange',
          params: { ...p, box: b.name, port: c.patch.port, max: b.inputs },
          channelId: c.id,
        });
      if (b && c.patch.port) {
        const k = `${b.id}:${c.patch.port}`;
        portUse.set(k, [...(portUse.get(k) ?? []), c.id]);
      }
    } else if (scene.stageboxes.length) {
      issues.push({ severity: 'info', code: 'unpatched', params: p, channelId: c.id });
    }
    const ci = effectiveConsoleInput(scene, c);
    consoleUse.set(ci, [...(consoleUse.get(ci) ?? []), c.id]);
    if (ci > con.inputs)
      issues.push({
        severity: 'error',
        code: 'consoleRange',
        params: { ...p, input: ci, max: con.inputs, console: con.name },
        channelId: c.id,
      });
  });

  for (const [k, ids] of portUse)
    if (ids.length > 1) {
      const [boxId, port] = k.split(':');
      const box = boxes.get(boxId)!;
      for (const id of ids)
        issues.push({
          severity: 'error',
          code: 'portDup',
          params: { n: scene.channels.findIndex((c) => c.id === id) + 1, box: box.name, port },
          channelId: id,
        });
    }
  for (const [input, ids] of consoleUse)
    if (ids.length > 1)
      for (const id of ids)
        issues.push({
          severity: 'error',
          code: 'consoleDup',
          params: { n: scene.channels.findIndex((c) => c.id === id) + 1, input },
          channelId: id,
        });

  if (scene.channels.length > con.inputs)
    issues.push({
      severity: 'error',
      code: 'tooManyChannels',
      params: { count: scene.channels.length, max: con.inputs, console: con.name },
    });

  // uscite / monitor
  const outPorts = new Map<string, string[]>();
  for (const o of scene.outputs) {
    const p = { name: o.name || o.kind };
    if (['wedge', 'iem', 'sidefill', 'drumfill'].includes(o.kind)) {
      if (!o.listenerId && o.kind !== 'sidefill')
        issues.push({ severity: 'info', code: 'mixNoListener', params: p, outputId: o.id });
      if (!o.content.length && !o.requests.trim())
        issues.push({ severity: 'info', code: 'mixEmpty', params: p, outputId: o.id });
    }
    if (o.patch.stageboxId && o.patch.port) {
      const b = boxes.get(o.patch.stageboxId);
      if (b && o.patch.port > b.outputs)
        issues.push({
          severity: 'error',
          code: 'outPortRange',
          params: { ...p, box: b.name, port: o.patch.port, max: b.outputs },
          outputId: o.id,
        });
      const k = `${o.patch.stageboxId}:${o.patch.port}`;
      outPorts.set(k, [...(outPorts.get(k) ?? []), o.id]);
    }
    for (const id of o.objectIds)
      if (!objIds.has(id)) issues.push({ severity: 'warning', code: 'outOrphan', params: p, outputId: o.id });
  }
  for (const [k, ids] of outPorts)
    if (ids.length > 1)
      for (const id of ids)
        issues.push({
          severity: 'error',
          code: 'outPortDup',
          params: { name: scene.outputs.find((o) => o.id === id)?.name ?? '', port: k.split(':')[1] },
          outputId: id,
        });

  // oggetti
  const linkedObjs = new Set(scene.outputs.flatMap((o) => o.objectIds));
  for (const o of scene.objects) {
    if (
      o.type.startsWith('wedge') ||
      o.type === 'hotspot' ||
      o.type.startsWith('iem-') ||
      o.type === 'drumfill' ||
      o.type.startsWith('sidefill')
    ) {
      if (!linkedObjs.has(o.id) && !o.mixNumber)
        issues.push({ severity: 'warning', code: 'wedgeNoMix', params: { name: o.label || o.type }, objectId: o.id });
    }
    if (o.type.startsWith('person-') && !o.person?.name)
      issues.push({ severity: 'info', code: 'personNoName', params: { role: o.person?.role ?? '' }, objectId: o.id });
  }
  const order: Record<Severity, number> = { error: 0, warning: 1, info: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function countBySeverity(issues: Issue[]) {
  return {
    error: issues.filter((i) => i.severity === 'error').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
  };
}
