/**
 * Operazioni sul modello. Lavorano "in place" su una bozza (il chiamante clona prima).
 */
import type { ChannelTpl, LibraryItem } from '../library/items';
import { createChannel, createObject, createOutput, uid } from './factory';
import type { Channel, LayerId, Output, Project, Scene, SceneObject } from './schema';

export function activeScene(p: Project): Scene {
  return p.scenes.find((s) => s.id === p.activeSceneId) ?? p.scenes[0];
}

export function channelFromTpl(t: ChannelTpl, objectId?: string, source?: string): Channel {
  return createChannel({
    name: t.name,
    source: t.src ?? source ?? t.name,
    mic: t.mic ?? '',
    stand: t.stand ?? '',
    phantom: !!t.p48,
    pad: !!t.pad,
    hpf: t.hpf ?? 0,
    group: t.group ?? '',
    wireless: !!t.wl,
    objectId,
  });
}

export interface AddResult {
  object: SceneObject;
  channels: Channel[];
  outputs: Output[];
}

export function objectFromItem(item: LibraryItem, x: number, y: number, extra: Partial<SceneObject> = {}): SceneObject {
  const o = createObject({
    type: item.id,
    kind: item.kind ?? 'item',
    x,
    y,
    z: item.z ?? 0,
    w: item.w,
    d: item.d,
    h: item.h,
    layer: item.layer,
    powerW: item.powerW,
    weightKg: item.weightKg,
    model: item.model,
    color: item.color,
    cableType: item.cableType,
    ...extra,
  });
  if (item.person) o.person = { name: '', role: item.person.role, instrument: item.person.instrument ?? '', notes: '' };
  if (o.kind === 'text') {
    o.text = 'Testo';
    o.fontSize = 0.35;
  }
  if (o.kind === 'callout') {
    o.text = 'Nota';
    o.fontSize = 0.3;
    o.points = [{ x: x + 1.5, y: y - 1 }];
  }
  if (o.kind === 'arrow') {
    if (item.id === 'note-audience') o.text = 'PUBBLICO';
    if (item.id === 'note-north') o.text = 'N';
    o.points = [
      { x: x - item.w / 2, y },
      { x: x + item.w / 2, y },
    ];
    if (item.id === 'note-audience')
      o.points = [
        { x, y: y - 0.6 },
        { x, y: y + 0.6 },
      ];
    if (item.id === 'note-north')
      o.points = [
        { x, y: y + 0.4 },
        { x, y: y - 0.4 },
      ];
  }
  if (o.kind === 'dimension')
    o.points = [
      { x: x - item.w / 2, y },
      { x: x + item.w / 2, y },
    ];
  if (o.kind === 'cable')
    o.points = [
      { x: x - item.w / 2, y },
      { x: x + item.w / 2, y },
    ];
  return o;
}

/** aggiunge un elemento di libreria e (opzionale) genera canali e uscite monitor collegati */
export function addItem(scene: Scene, item: LibraryItem, x: number, y: number, generate = true): AddResult {
  const object = objectFromItem(item, x, y);
  scene.objects.push(object);
  const channels: Channel[] = [];
  const outputs: Output[] = [];
  if (generate && item.ch) {
    for (const t of item.ch) channels.push(channelFromTpl(t, object.id, item.it));
    scene.channels.push(...channels);
  }
  if (generate && item.output) {
    const n = scene.outputs.filter((o) => o.kind === item.output).length + 1;
    const prefix = { wedge: 'Mix', iem: 'IEM', sidefill: 'Side', drumfill: 'Drum fill' }[item.output];
    const out = createOutput(item.output, { name: `${prefix} ${n}`, objectIds: [object.id] });
    object.mixNumber = out.name;
    outputs.push(out);
    scene.outputs.push(out);
  }
  return { object, channels, outputs };
}

export function generateChannelsFor(scene: Scene, obj: SceneObject, item: LibraryItem | undefined): Channel[] {
  if (!item?.ch?.length) {
    const c = createChannel({
      name: obj.label || item?.it || 'Ch',
      source: obj.label || item?.it || '',
      objectId: obj.id,
    });
    scene.channels.push(c);
    return [c];
  }
  const chs = item.ch.map((t) => channelFromTpl(t, obj.id, obj.label || item.it));
  scene.channels.push(...chs);
  return chs;
}

export function removeObjects(scene: Scene, ids: Set<string>, removeLinkedChannels = true) {
  scene.objects = scene.objects.filter((o) => !ids.has(o.id));
  if (removeLinkedChannels) scene.channels = scene.channels.filter((c) => !c.objectId || !ids.has(c.objectId));
  else for (const c of scene.channels) if (c.objectId && ids.has(c.objectId)) delete c.objectId;
  for (const o of scene.outputs) {
    o.objectIds = o.objectIds.filter((id) => !ids.has(id));
    if (o.listenerId && ids.has(o.listenerId)) delete o.listenerId;
  }
  // output monitor rimasti senza oggetto, generati automaticamente: rimossi se vuoti
  scene.outputs = scene.outputs.filter(
    (o) =>
      !(
        ['wedge', 'iem', 'sidefill', 'drumfill'].includes(o.kind) &&
        o.objectIds.length === 0 &&
        !o.listenerId &&
        o.content.length === 0 &&
        !o.requests
      ),
  );
  for (const s of scene.stageboxes) if (s.objectId && ids.has(s.objectId)) delete s.objectId;
}

export function duplicateObjects(scene: Scene, ids: Set<string>, dx = 0.5, dy = 0.5, withChannels = true): string[] {
  const groupMap = new Map<string, string>();
  const newIds: string[] = [];
  const src = scene.objects.filter((o) => ids.has(o.id));
  for (const o of src) {
    const copy: SceneObject = structuredClone(o);
    copy.id = uid('e');
    copy.x += dx;
    copy.y += dy;
    if (copy.points) copy.points = copy.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    if (copy.groupId) {
      if (!groupMap.has(copy.groupId)) groupMap.set(copy.groupId, uid('g'));
      copy.groupId = groupMap.get(copy.groupId);
    }
    copy.locked = false;
    scene.objects.push(copy);
    newIds.push(copy.id);
    if (withChannels) {
      const chs = scene.channels.filter((c) => c.objectId === o.id);
      for (const c of chs)
        scene.channels.push({
          ...structuredClone(c),
          id: uid('c'),
          objectId: copy.id,
          patch: { stageboxId: '', port: 0 },
          consoleInput: 0,
        });
    }
  }
  return newIds;
}

export function translateObject(o: SceneObject, dx: number, dy: number) {
  o.x += dx;
  o.y += dy;
  if (o.points) o.points = o.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

/** bounding box ruotato (AABB) di un oggetto */
export function objectBounds(o: SceneObject) {
  if (o.points && o.points.length && o.kind !== 'callout') {
    const xs = o.points.map((p) => p.x);
    const ys = o.points.map((p) => p.y);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }
  const r = (o.rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  const hw = (o.w * c + o.d * s) / 2;
  const hd = (o.w * s + o.d * c) / 2;
  return { minX: o.x - hw, maxX: o.x + hw, minY: o.y - hd, maxY: o.y + hd };
}

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

export function alignObjects(objs: SceneObject[], mode: AlignMode) {
  if (objs.length < 2) return;
  const bs = objs.map(objectBounds);
  const minX = Math.min(...bs.map((b) => b.minX));
  const maxX = Math.max(...bs.map((b) => b.maxX));
  const minY = Math.min(...bs.map((b) => b.minY));
  const maxY = Math.max(...bs.map((b) => b.maxY));
  objs.forEach((o, i) => {
    const b = bs[i];
    let dx = 0;
    let dy = 0;
    if (mode === 'left') dx = minX - b.minX;
    if (mode === 'right') dx = maxX - b.maxX;
    if (mode === 'centerX') dx = (minX + maxX) / 2 - (b.minX + b.maxX) / 2;
    if (mode === 'top') dy = minY - b.minY;
    if (mode === 'bottom') dy = maxY - b.maxY;
    if (mode === 'centerY') dy = (minY + maxY) / 2 - (b.minY + b.maxY) / 2;
    translateObject(o, dx, dy);
  });
}

export function distributeObjects(objs: SceneObject[], axis: 'x' | 'y') {
  if (objs.length < 3) return;
  const sorted = [...objs].sort((a, b) => a[axis] - b[axis]);
  const first = sorted[0][axis];
  const last = sorted[sorted.length - 1][axis];
  const step = (last - first) / (sorted.length - 1);
  sorted.forEach((o, i) => {
    const target = first + step * i;
    translateObject(o, axis === 'x' ? target - o.x : 0, axis === 'y' ? target - o.y : 0);
  });
}

export function groupObjects(scene: Scene, ids: Set<string>): string {
  const g = uid('g');
  for (const o of scene.objects) if (ids.has(o.id)) o.groupId = g;
  return g;
}

export function ungroupObjects(scene: Scene, ids: Set<string>) {
  for (const o of scene.objects) if (ids.has(o.id)) delete o.groupId;
}

/** espande la selezione ai gruppi */
export function expandGroups(scene: Scene, ids: Set<string>): Set<string> {
  const groups = new Set(scene.objects.filter((o) => ids.has(o.id) && o.groupId).map((o) => o.groupId));
  if (!groups.size) return ids;
  const out = new Set(ids);
  for (const o of scene.objects) if (o.groupId && groups.has(o.groupId)) out.add(o.id);
  return out;
}

export function reorder(scene: Scene, ids: Set<string>, where: 'front' | 'back' | 'forward' | 'backward') {
  const sel = scene.objects.filter((o) => ids.has(o.id));
  const rest = scene.objects.filter((o) => !ids.has(o.id));
  if (where === 'front') scene.objects = [...rest, ...sel];
  else if (where === 'back') scene.objects = [...sel, ...rest];
  else {
    const arr = scene.objects;
    const idxs = arr.map((o, i) => (ids.has(o.id) ? i : -1)).filter((i) => i >= 0);
    if (where === 'forward') {
      for (const i of idxs.reverse())
        if (i < arr.length - 1 && !ids.has(arr[i + 1].id)) [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
    } else {
      for (const i of idxs) if (i > 0 && !ids.has(arr[i - 1].id)) [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
    }
  }
}

/** sposta un canale nella lista (la numerazione è implicita = indice + 1) */
export function moveChannel(scene: Scene, from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= scene.channels.length || to >= scene.channels.length) return;
  const [c] = scene.channels.splice(from, 1);
  scene.channels.splice(to, 0, c);
}

export function moveChannels(scene: Scene, ids: string[], toIndex: number) {
  const set = new Set(ids);
  const moving = scene.channels.filter((c) => set.has(c.id));
  const before = scene.channels.slice(0, toIndex).filter((c) => !set.has(c.id));
  const after = scene.channels.slice(toIndex).filter((c) => !set.has(c.id));
  scene.channels = [...before, ...moving, ...after];
}

/** sposta di una riga in su (-1) o in giù (+1) i canali indicati, anche non contigui;
 * quelli già in cima (o in fondo) restano fermi e gli altri non li scavalcano */
export function nudgeChannels(scene: Scene, ids: string[], dir: -1 | 1) {
  const set = new Set(ids);
  const a = scene.channels.slice();
  if (dir < 0) {
    for (let i = 1; i < a.length; i++)
      if (set.has(a[i].id) && !set.has(a[i - 1].id)) [a[i - 1], a[i]] = [a[i], a[i - 1]];
  } else {
    for (let i = a.length - 2; i >= 0; i--)
      if (set.has(a[i].id) && !set.has(a[i + 1].id)) [a[i + 1], a[i]] = [a[i], a[i + 1]];
  }
  scene.channels = a;
}

export function channelNumber(scene: Scene, id: string): number {
  return scene.channels.findIndex((c) => c.id === id) + 1;
}

/** ingresso console effettivo: esplicito o = numero canale */
export function effectiveConsoleInput(scene: Scene, c: Channel): number {
  return c.consoleInput || channelNumber(scene, c.id);
}

/** patch automatico: assegna porte stagebox in ordine di canale */
export function autoPatch(scene: Scene, onlyEmpty = true) {
  if (!scene.stageboxes.length) return;
  const used = new Map<string, Set<number>>();
  for (const b of scene.stageboxes) used.set(b.id, new Set());
  if (onlyEmpty)
    for (const c of scene.channels)
      if (c.patch.stageboxId && c.patch.port) used.get(c.patch.stageboxId)?.add(c.patch.port);
  const inputBoxes = scene.stageboxes.filter((b) => b.inputs > 0 && b.kind !== 'console');
  for (const c of scene.channels) {
    if (onlyEmpty && c.patch.stageboxId && c.patch.port) continue;
    for (const b of inputBoxes) {
      const u = used.get(b.id)!;
      let p = 1;
      while (u.has(p) && p <= b.inputs) p++;
      if (p <= b.inputs) {
        c.patch = { stageboxId: b.id, port: p };
        u.add(p);
        break;
      }
    }
  }
}

export function layerOf(scene: Scene, id: LayerId) {
  return scene.layers.find((l) => l.id === id);
}

export function isObjectEditable(scene: Scene, o: SceneObject): boolean {
  const l = layerOf(scene, o.layer);
  return !o.locked && !(l?.locked ?? false);
}

export function isObjectVisible(scene: Scene, o: SceneObject): boolean {
  const l = layerOf(scene, o.layer);
  return !o.hidden && (l?.visible ?? true);
}

export function snap(v: number, grid: number): number {
  return Math.round(v / grid) * grid;
}

/** contorno del palco in pianta come poligono (coordinate assolute) */
export function stageOutline(scene: Scene): { x: number; y: number }[] {
  const s = scene.stage;
  const hw = s.width / 2;
  const D = s.depth;
  switch (s.shape) {
    case 'L': {
      const cw = Math.min(s.cutWidth, s.width - 0.5);
      const cd = Math.min(s.cutDepth, D - 0.5);
      if (s.cutSide === 'right')
        return [
          { x: -hw, y: 0 },
          { x: hw, y: 0 },
          { x: hw, y: D - cd },
          { x: hw - cw, y: D - cd },
          { x: hw - cw, y: D },
          { x: -hw, y: D },
        ];
      return [
        { x: -hw, y: 0 },
        { x: hw, y: 0 },
        { x: hw, y: D },
        { x: -hw + cw, y: D },
        { x: -hw + cw, y: D - cd },
        { x: -hw, y: D - cd },
      ];
    }
    case 'semicircle': {
      const pts = [
        { x: -hw, y: 0 },
        { x: hw, y: 0 },
      ];
      const ry = D;
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI;
        pts.push({ x: hw * Math.cos(a), y: ry * Math.sin(a) });
      }
      return pts;
    }
    case 'thrust': {
      const tw = Math.min(s.thrustWidth, s.width) / 2;
      return [
        { x: -hw, y: 0 },
        { x: hw, y: 0 },
        { x: hw, y: D },
        { x: tw, y: D },
        { x: tw, y: D + s.thrustLength },
        { x: -tw, y: D + s.thrustLength },
        { x: -tw, y: D },
        { x: -hw, y: D },
      ];
    }
    default:
      return [
        { x: -hw, y: 0 },
        { x: hw, y: 0 },
        { x: hw, y: D },
        { x: -hw, y: D },
      ];
  }
}

export function pointInPolygon(x: number, y: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** quota del piano su cui poggia un oggetto: somma delle pedane sottostanti */
export function supportHeight(scene: Scene, o: SceneObject): number {
  let h = 0;
  for (const r of scene.objects) {
    if (r.id === o.id || !r.type.startsWith('riser') || r.hidden) continue;
    const b = objectBounds(r);
    if (o.x >= b.minX && o.x <= b.maxX && o.y >= b.minY && o.y <= b.maxY) h = Math.max(h, r.z + r.h);
  }
  return h;
}

export function polylineLength(pts: { x: number; y: number }[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return l;
}
