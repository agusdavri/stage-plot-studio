import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t, fmtNum } from '../i18n';
import { getItem, objectName, resolveItem } from '../library';
import { delayMs } from '../calc/audio';
import {
  expandGroups,
  isObjectEditable,
  isObjectVisible,
  objectBounds,
  objectFromItem,
  snap,
  supportHeight,
  translateObject,
} from '../model/ops';
import type { Point, SceneObject } from '../model/schema';
import {
  annotationSvg,
  channelNumbersByObject,
  dimensionSvg,
  dimensionTextT,
  fmtM,
  planLabelsSvg,
  planFixedObstacles,
  stageLabelArea,
  objectSymbolSvg,
  PALETTES,
  renderElevationSvg,
  sceneBounds,
  sortByTier,
  stageSvg,
  tiersFor,
  DEFAULT_PLAN_OPTIONS,
} from '../render/svg';
import { labelLod, underlaySvg, richLightPools, richShadow } from '../render/rich';
import { store, useStore } from '../state/store';
import { addLibraryItem } from './commands';
import { ContextMenu, type MenuState } from './ContextMenu';
import { IconButton } from './controls';
import { Icon } from './icons';
import { ItemIcon } from './LibraryPanel';
import { isCoarse } from './device';
import { TouchControls } from './TouchControls';

const HANDLE_PX = 8;
/** lato minimo a schermo (px) dell'area che si prende col dito attorno a una maniglia */
const TOUCH_PX = 36;
/** oltre questo spostamento il tocco è un trascinamento, non un tap */
const TAP_PX = 8;
const symbolCache = new Map<string, string>();

function symbolFor(o: SceneObject, theme: 'light' | 'dark', strokeK = 1): string {
  const key = `${o.type}|${o.w}|${o.d}|${o.color ?? ''}|${o.layer}|${theme}|${strokeK}`;
  let s = symbolCache.get(key);
  if (!s) {
    s = objectSymbolSvg(o, PALETTES[theme], store.project, strokeK);
    if (symbolCache.size > 3000) symbolCache.clear();
    symbolCache.set(key, s);
  }
  return s;
}

type Drag =
  | { kind: 'move'; start: Point; primary: string; snaps: Map<string, { x: number; y: number; points?: Point[] }> }
  | { kind: 'resize'; id: string; hx: number; hy: number; anchor: Point; rot: number; aspect: number }
  | { kind: 'rotate'; id: string; center: Point }
  | { kind: 'point'; id: string; index: number }
  | { kind: 'marquee'; start: Point; cur: Point; additive: boolean }
  /** `tap`: oggetto toccato (null = spazio vuoto) da selezionare se il dito non si muove */
  | { kind: 'pan'; sx: number; sy: number; px: number; py: number; tap?: string | null }
  | { kind: 'measure'; start: Point; cur: Point }
  | { kind: 'create'; tool: 'arrow' | 'dimension' | 'callout'; start: Point; cur: Point }
  | { kind: 'elev'; start: Point; id: string; x: number; y: number; z: number };

interface Guide {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function Canvas2D() {
  const st = useStore();
  const scene = st.scene;
  const project = st.project;
  const ui = st.ui;
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [measure, setMeasure] = useState<{ a: Point; b: Point } | null>(null);
  const [cablePts, setCablePts] = useState<Point[] | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  // oggetto sotto il mouse: la sua etichetta si evidenzia (e viceversa si capisce a chi appartiene)
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const readOnly = ui.readOnly;
  const pal = PALETTES[ui.theme];
  const zoom = ui.zoom;

  // ---------------------------------------------------- dimensioni e fit
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const fit = () => {
    // su schermi piccoli conta il palco: la legenda a lato lo rimpicciolirebbe troppo
    let b = sceneBounds(scene, size.w >= 640);
    // viste frontale e laterale: inquadra il loro disegno, non la pianta
    const vb =
      ui.view2d !== 'plan'
        ? elevation?.svg
            .match(/viewBox="([^"]+)"/)?.[1]
            .split(' ')
            .map(Number)
        : null;
    if (vb && vb.length === 4) b = { ...b, minX: vb[0], minY: vb[1], maxX: vb[0] + vb[2], maxY: vb[1] + vb[3] };
    const m = ui.view2d !== 'plan' ? 0.2 : size.w < 640 ? 0.7 : 1.2;
    const w = b.maxX - b.minX + 2 * m;
    const h = b.maxY - b.minY + 2 * m;
    const z = Math.max(5, Math.min(400, Math.min((size.w - 30) / w, (size.h - 30) / h)));
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    store.setUI({ zoom: z, panX: size.w / 2 - cx * z + 11, panY: size.h / 2 - cy * z + 10 });
  };
  useEffect(() => {
    if (size.w > 50) fit();
  }, [ui.fitNonce, size.w > 50, ui.view2d]);

  useEffect(() => {
    const z = (e: Event) => zoomBy((e as CustomEvent<number>).detail);
    window.addEventListener('sps-zoom', z);
    return () => window.removeEventListener('sps-zoom', z);
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target as HTMLElement)?.closest?.('input,textarea,select')) setSpaceDown(true);
      if (e.key === 'Escape') {
        setCablePts(null);
        setMeasure(null);
      }
      if (e.key === 'Enter' && cablePts && cablePts.length >= 2) finishCable(cablePts);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [cablePts]);

  // ---------------------------------------------------- coordinate
  const toWorld = (e: { clientX: number; clientY: number }): Point => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left - ui.panX) / zoom, y: (e.clientY - r.top - ui.panY) / zoom };
  };
  const snapOn = (e?: { altKey: boolean }) => scene.grid.snap && !e?.altKey;

  /** rettangoli degli oggetti nelle viste frontale/laterale (stesse regole del disegno) */
  const elevBoxes = (view: 'front' | 'side') =>
    scene.objects
      .filter((o) => o.kind === 'item' && isObjectVisible(scene, o) && resolveItem(o.type, project)?.shape !== 'zone')
      .sort((a, b) => (view === 'front' ? a.y - b.y : b.x - a.x))
      .map((o) => {
        const b = objectBounds(o);
        const base = scene.stage.height + supportHeight(scene, o) + o.z;
        const [a0, a1] = view === 'front' ? [b.minX, b.maxX] : [b.minY, b.maxY];
        const w = Math.max(a1 - a0, 0.2);
        const cx = (a0 + a1) / 2;
        return { o, x0: cx - w / 2, x1: cx + w / 2, y0: -(base + Math.max(o.h, 0.05)), y1: -base };
      });
  /** oggetto più vicino all'osservatore sotto il punto (disegnato per ultimo) */
  const elevHit = (p: Point) => {
    if (ui.view2d === 'plan') return null;
    const boxes = elevBoxes(ui.view2d);
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) return b.o;
    }
    return null;
  };
  const g = scene.grid.size;

  // ---------------------------------------------------- render data
  const visible = scene.objects.filter((o) => isObjectVisible(scene, o));
  const selSet = new Set(ui.selection);
  const chMap = useMemo(() => channelNumbersByObject(scene), [scene.channels, scene.objects]);
  const highlightObjs = new Set(
    scene.channels.filter((c) => ui.selectedChannels.includes(c.id) && c.objectId).map((c) => c.objectId!),
  );
  const worldView = {
    minX: -ui.panX / zoom,
    minY: -ui.panY / zoom,
    maxX: (size.w - ui.panX) / zoom,
    maxY: (size.h - ui.panY) / zoom,
  };
  const planOpts = { ...DEFAULT_PLAN_OPTIONS, theme: ui.theme, lang: ui.lang, hierarchy: ui.hierarchy, rich: true };
  const stageMarkup = useMemo(
    () =>
      stageSvg(project, scene, planOpts, {
        minX: worldView.minX - 2,
        minY: worldView.minY - 2,
        maxX: worldView.maxX + 2,
        maxY: worldView.maxY + 2,
      }),
    [
      scene.stage,
      scene.grid,
      ui.theme,
      ui.lang,
      ui.hierarchy,
      Math.round(worldView.minX),
      Math.round(worldView.minY),
      Math.round(worldView.maxX),
      Math.round(worldView.maxY),
    ],
  );
  // gerarchia visiva: selezionati (e quindi in trascinamento) sempre al 100%, hover via CSS
  const tiers = tiersFor(visible, project, { hierarchy: ui.hierarchy, active: ui.selection });
  const tierOf = (o: SceneObject) => tiers.get(o.id)!;
  const dimAttr = (o: SceneObject) => {
    const op = tierOf(o).style.opacity;
    return op < 1 ? { opacity: op, class: 'dim' } : { class: '' };
  };
  const items = visible.filter((o) => o.kind === 'item');
  const risers = items.filter((o) => o.type.startsWith('riser'));
  const others = sortByTier(
    items.filter((o) => !o.type.startsWith('riser')),
    tiers,
  );
  // cavi sotto gli oggetti (sfondo), altre annotazioni sopra
  const notes = [
    ...visible.filter((o) => o.kind === 'cable'),
    ...visible.filter((o) => o.kind !== 'item' && o.kind !== 'cable'),
  ];
  const dark = ui.theme === 'dark';
  const underlayMarkup = useMemo(() => underlaySvg(scene), [scene.underlay]);
  const poolsMarkup = useMemo(
    () => richLightPools(scene, items, project, dark),
    [scene.objects, scene.layers, scene.stage, ui.theme],
  );
  // da lontano etichette più grandi e, se gli oggetti sono tanti, solo le più utili; con i numeri la numerazione resta completa
  const ls = project.settings.labels;
  const lod = ls.layout === 'numbers' ? labelLod(1000) : labelLod(zoom);
  const labelled =
    lod.level && others.length > 14
      ? others.filter(
          (o) => selSet.has(o.id) || (tierOf(o).tier === 'fg' && (lod.level === 1 || !!o.person || !!o.label)),
        )
      : others;
  // etichette disposte senza collisioni (stesso algoritmo degli export): si ricalcolano
  // solo quando cambiano oggetti, canali, tema, lingua o gerarchia
  const labelsMarkup = useMemo(
    () =>
      planLabelsSvg(
        labelled,
        visible,
        pal,
        ui.lang,
        project,
        chMap,
        true,
        tiers,
        undefined,
        planFixedObstacles(scene, ui.lang),
        stageLabelArea(scene),
        lod.scale === 1 ? ls : { ...ls, scale: ls.scale * lod.scale },
      ),
    [
      scene.objects,
      scene.channels,
      scene.layers,
      scene.stage,
      project.settings.labels,
      ui.theme,
      ui.lang,
      ui.hierarchy,
      ui.selection.join(','),
      lod.scale,
    ],
  );

  // ---------------------------------------------------- interazione
  const objectAt = (target: EventTarget | null): SceneObject | undefined => {
    const el = (target as Element | null)?.closest?.('[data-id]');
    if (!el) return undefined;
    return scene.objects.find((o) => o.id === el.getAttribute('data-id'));
  };

  function startMove(e: PointerEvent, o: SceneObject) {
    let sel = ui.selection;
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      sel = sel.includes(o.id) ? sel.filter((x) => x !== o.id) : [...sel, o.id];
      store.select([...expandGroups(scene, new Set(sel))]);
      return;
    }
    if (!sel.includes(o.id)) {
      sel = [...expandGroups(scene, new Set([o.id]))];
      store.select(sel);
    }
    if (readOnly) return;
    const snaps = new Map<string, { x: number; y: number; points?: Point[] }>();
    for (const x of scene.objects)
      if (sel.includes(x.id) && isObjectEditable(scene, x))
        snaps.set(x.id, { x: x.x, y: x.y, points: x.points?.map((p) => ({ ...p })) });
    if (!snaps.size) return;
    store.beginGesture();
    setDrag({ kind: 'move', start: toWorld(e), primary: o.id, snaps });
  }

  /** pizzico a due dita: zoom attorno al punto medio e spostamento */
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mx: number; my: number; zoom: number; panX: number; panY: number } | null>(null);
  const pinchInfo = () => {
    const [a, b] = [...touches.current.values()];
    const r = svgRef.current!.getBoundingClientRect();
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top };
  };
  /** pressione lunga col dito: menu contestuale (iOS non invia l'evento "contextmenu") */
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const endPress = () => {
    if (press.current) clearTimeout(press.current.id);
    press.current = null;
  };
  useEffect(() => endPress, []);
  function startPress(e: PointerEvent) {
    endPress();
    if (ui.view2d !== 'plan' || ui.tool !== 'select') return;
    const { clientX, clientY, target } = e;
    press.current = {
      x: clientX,
      y: clientY,
      id: window.setTimeout(() => {
        press.current = null;
        if (store.inGesture) store.cancelGesture();
        setDrag(null);
        openMenu(clientX, clientY, target);
        navigator.vibrate?.(8);
      }, 520),
    };
  }
  function touchDown(e: PointerEvent): boolean {
    if (e.pointerType !== 'touch') return false;
    if (touches.current.size) endPress();
    else startPress(e);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size !== 2) return false;
    // il secondo dito annulla ciò che il primo aveva iniziato
    if (store.inGesture) store.cancelGesture();
    setDrag(null);
    pinch.current = { ...pinchInfo(), zoom, panX: ui.panX, panY: ui.panY };
    return true;
  }
  function touchMove(e: PointerEvent): boolean {
    if (e.pointerType !== 'touch' || !touches.current.has(e.pointerId)) return false;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > TAP_PX) endPress();
    const st = pinch.current;
    if (!st || touches.current.size < 2) return false;
    const { d, mx, my } = pinchInfo();
    const nz = Math.max(4, Math.min(600, (st.zoom * d) / st.d));
    const wx = (st.mx - st.panX) / st.zoom;
    const wy = (st.my - st.panY) / st.zoom;
    store.setUI({ zoom: nz, panX: mx - wx * nz, panY: my - wy * nz });
    return true;
  }
  function touchUp(e: PointerEvent): boolean {
    if (e.pointerType !== 'touch') return false;
    endPress();
    touches.current.delete(e.pointerId);
    if (!pinch.current) return false;
    if (touches.current.size < 2) pinch.current = null;
    return true;
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button === 2) return;
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // puntatore non più attivo (es. dito già sollevato): nessuna cattura
    }
    setMenu(null);
    if (touchDown(e)) return;
    const p = toWorld(e);
    const handle = (e.target as Element).closest?.('[data-handle]');
    if ((e.button === 1 || spaceDown || ui.tool === 'pan') && !handle) {
      setDrag({ kind: 'pan', sx: e.clientX, sy: e.clientY, px: ui.panX, py: ui.panY });
      return;
    }
    if (ui.view2d !== 'plan') {
      // nelle viste frontale e laterale si sposta un oggetto in larghezza (o profondità) e in altezza
      const o = !readOnly && ui.tool === 'select' ? elevHit(p) : null;
      if (o && isObjectEditable(scene, o)) {
        store.select([o.id]);
        store.beginGesture();
        setDrag({ kind: 'elev', start: p, id: o.id, x: o.x, y: o.y, z: o.z });
        return;
      }
      if (o) store.select([o.id]);
      setDrag({ kind: 'pan', sx: e.clientX, sy: e.clientY, px: ui.panX, py: ui.panY });
      return;
    }
    if (handle && !readOnly) {
      const kind = handle.getAttribute('data-handle')!;
      const id = handle.getAttribute('data-for')!;
      const o = scene.objects.find((x) => x.id === id)!;
      store.beginGesture();
      if (kind === 'rotate') setDrag({ kind: 'rotate', id, center: { x: o.x, y: o.y } });
      else if (kind.startsWith('pt')) setDrag({ kind: 'point', id, index: Number(kind.slice(2)) });
      else {
        const [hx, hy] = kind.split(',').map(Number);
        const r = (o.rotation * Math.PI) / 180;
        const ax = (-hx * o.w) / 2;
        const ay = (-hy * o.d) / 2;
        setDrag({
          kind: 'resize',
          id,
          hx,
          hy,
          rot: o.rotation,
          aspect: o.w / o.d,
          anchor: { x: o.x + ax * Math.cos(r) - ay * Math.sin(r), y: o.y + ax * Math.sin(r) + ay * Math.cos(r) },
        });
      }
      return;
    }
    const sp = snapOn(e) ? { x: snap(p.x, g / 2), y: snap(p.y, g / 2) } : p;
    if (ui.tool === 'measure') {
      setDrag({ kind: 'measure', start: sp, cur: sp });
      return;
    }
    if (!readOnly && (ui.tool === 'arrow' || ui.tool === 'dimension' || ui.tool === 'callout')) {
      setDrag({ kind: 'create', tool: ui.tool, start: sp, cur: sp });
      return;
    }
    if (!readOnly && ui.tool === 'text') {
      const item = getItem('note-text')!;
      let id = '';
      store.commit(t('hist.addText'), (_p, sc) => {
        const o = objectFromItem(item, sp.x, sp.y);
        o.text = t('obj.textDefault');
        sc.objects.push(o);
        id = o.id;
      });
      store.select([id]);
      store.setUI({ tool: 'select' });
      return;
    }
    if (!readOnly && ui.tool === 'cable') {
      const pts = [...(cablePts ?? []), sp];
      if (e.detail >= 2 && pts.length >= 2) finishCable(pts.slice(0, -1).length >= 2 ? pts.slice(0, -1) : pts);
      else setCablePts(pts);
      return;
    }
    const o = objectAt(e.target);
    // col dito si sposta solo un oggetto già selezionato: altrimenti il trascinamento muove la vista
    // e il tocco seleziona, così scorrendo una pianta affollata non si sposta nulla per sbaglio
    if (e.pointerType === 'touch' && !(o && ui.selection.includes(o.id))) {
      setDrag({ kind: 'pan', sx: e.clientX, sy: e.clientY, px: ui.panX, py: ui.panY, tap: o?.id ?? null });
      return;
    }
    if (o) {
      startMove(e, o);
      return;
    }
    setDrag({ kind: 'marquee', start: p, cur: p, additive: e.shiftKey });
  }

  function finishCable(pts: Point[]) {
    const dedup = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 1e-6);
    if (dedup.length < 2) return;
    const item = getItem('cable-xlr')!;
    let id = '';
    store.commit(t('hist.addCable'), (_p, sc) => {
      const o = objectFromItem(item, dedup[0].x, dedup[0].y);
      o.points = dedup;
      sc.objects.push(o);
      id = o.id;
    });
    setCablePts(null);
    store.select([id]);
    store.setUI({ tool: 'select' });
  }

  function smartGuides(moving: Set<string>, bb: { minX: number; maxX: number; minY: number; maxY: number }) {
    const th = 6 / zoom;
    const xs = [bb.minX, (bb.minX + bb.maxX) / 2, bb.maxX];
    const ys = [bb.minY, (bb.minY + bb.maxY) / 2, bb.maxY];
    let bestDx: number | null = null;
    let bestDy: number | null = null;
    let gx: Guide | null = null;
    let gy: Guide | null = null;
    const candidates = scene.objects.filter((o) => !moving.has(o.id) && o.kind === 'item' && isObjectVisible(scene, o));
    const targets = candidates.map((o) => objectBounds(o));
    targets.push({ minX: -scene.stage.width / 2, maxX: scene.stage.width / 2, minY: 0, maxY: scene.stage.depth });
    for (const b of targets) {
      const txs = [b.minX, (b.minX + b.maxX) / 2, b.maxX];
      const tys = [b.minY, (b.minY + b.maxY) / 2, b.maxY];
      for (const x of xs)
        for (const tx of txs) {
          const d = tx - x;
          if (Math.abs(d) < th && (bestDx === null || Math.abs(d) < Math.abs(bestDx))) {
            bestDx = d;
            gx = { x1: tx, x2: tx, y1: Math.min(b.minY, bb.minY) - 0.3, y2: Math.max(b.maxY, bb.maxY) + 0.3 };
          }
        }
      for (const y of ys)
        for (const ty of tys) {
          const d = ty - y;
          if (Math.abs(d) < th && (bestDy === null || Math.abs(d) < Math.abs(bestDy))) {
            bestDy = d;
            gy = { y1: ty, y2: ty, x1: Math.min(b.minX, bb.minX) - 0.3, x2: Math.max(b.maxX, bb.maxX) + 0.3 };
          }
        }
    }
    return { dx: bestDx ?? 0, dy: bestDy ?? 0, guides: [gx, gy].filter(Boolean) as Guide[] };
  }

  function onPointerMove(e: PointerEvent) {
    if (touchMove(e)) return;
    const p = toWorld(e);
    setHover(p);
    if (!drag) return;
    const sp = snapOn(e) ? { x: snap(p.x, g / 2), y: snap(p.y, g / 2) } : p;
    switch (drag.kind) {
      case 'pan':
        store.setUI({ panX: drag.px + e.clientX - drag.sx, panY: drag.py + e.clientY - drag.sy });
        break;
      case 'marquee':
        setDrag({ ...drag, cur: p });
        break;
      case 'measure':
        setDrag({ ...drag, cur: sp });
        setMeasure({ a: drag.start, b: sp });
        break;
      case 'create':
        setDrag({ ...drag, cur: sp });
        break;
      case 'move': {
        let dx = p.x - drag.start.x;
        let dy = p.y - drag.start.y;
        const prim = drag.snaps.get(drag.primary) ?? drag.snaps.values().next().value!;
        if (snapOn(e)) {
          dx = snap(prim.x + dx, g) - prim.x;
          dy = snap(prim.y + dy, g) - prim.y;
        }
        let gl: Guide[] = [];
        if (scene.grid.guides && !e.altKey) {
          // bounding box combinato alla nuova posizione
          let bb = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
          for (const [id, s0] of drag.snaps) {
            const o = scene.objects.find((x) => x.id === id);
            if (!o) continue;
            const b = objectBounds({
              ...o,
              x: s0.x + dx,
              y: s0.y + dy,
              points: s0.points?.map((q) => ({ x: q.x + dx, y: q.y + dy })),
            });
            bb = {
              minX: Math.min(bb.minX, b.minX),
              maxX: Math.max(bb.maxX, b.maxX),
              minY: Math.min(bb.minY, b.minY),
              maxY: Math.max(bb.maxY, b.maxY),
            };
          }
          const r = smartGuides(new Set(drag.snaps.keys()), bb);
          dx += r.dx;
          dy += r.dy;
          gl = r.guides;
        }
        setGuides(gl);
        store.gesture((_p, sc) => {
          for (const o of sc.objects) {
            const s0 = drag.snaps.get(o.id);
            if (!s0) continue;
            o.x = s0.x;
            o.y = s0.y;
            if (s0.points) o.points = s0.points.map((q) => ({ ...q }));
            translateObject(o, dx, dy);
          }
        });
        break;
      }
      case 'elev': {
        const front = ui.view2d === 'front';
        let dh = p.x - drag.start.x;
        let dz = -(p.y - drag.start.y);
        // Maiusc: un solo asse, quello del movimento più ampio
        if (e.shiftKey) {
          if (Math.abs(dh) > Math.abs(dz)) dz = 0;
          else dh = 0;
        }
        const h0 = front ? drag.x : drag.y;
        const nh = snapOn(e) ? snap(h0 + dh, g) : h0 + dh;
        const nz = Math.max(0, snapOn(e) ? snap(drag.z + dz, 0.05) : drag.z + dz);
        store.gesture((_p, sc) => {
          const o = sc.objects.find((x) => x.id === drag.id);
          if (!o) return;
          o.x = drag.x;
          o.y = drag.y;
          translateObject(o, front ? nh - drag.x : 0, front ? 0 : nh - drag.y);
          o.z = Math.round(nz * 1000) / 1000;
        });
        break;
      }
      case 'resize': {
        const r = (drag.rot * Math.PI) / 180;
        const vx = (p.x - drag.anchor.x) * Math.cos(r) + (p.y - drag.anchor.y) * Math.sin(r);
        const vy = -(p.x - drag.anchor.x) * Math.sin(r) + (p.y - drag.anchor.y) * Math.cos(r);
        store.gesture((_p, sc) => {
          const o = sc.objects.find((x) => x.id === drag.id)!;
          const step = snapOn(e) ? 0.05 : 0.001;
          let w = drag.hx ? Math.max(0.05, snap(vx * drag.hx, step)) : o.w;
          let d = drag.hy ? Math.max(0.05, snap(vy * drag.hy, step)) : o.d;
          if (e.shiftKey && drag.hx && drag.hy) {
            if (w / d > drag.aspect) d = w / drag.aspect;
            else w = d * drag.aspect;
          }
          const lx = (drag.hx * w) / 2;
          const ly = (drag.hy * d) / 2;
          o.w = w;
          o.d = d;
          o.x = drag.anchor.x + lx * Math.cos(r) - ly * Math.sin(r);
          o.y = drag.anchor.y + lx * Math.sin(r) + ly * Math.cos(r);
        });
        break;
      }
      case 'rotate': {
        let a = (Math.atan2(p.y - drag.center.y, p.x - drag.center.x) * 180) / Math.PI + 90;
        if (!e.altKey) a = Math.round(a / 15) * 15;
        a = ((a % 360) + 360) % 360;
        store.gesture((_p, sc) => {
          const o = sc.objects.find((x) => x.id === drag.id)!;
          o.rotation = a;
        });
        break;
      }
      case 'point':
        store.gesture((_p, sc) => {
          const o = sc.objects.find((x) => x.id === drag.id)!;
          if (!o.points) return;
          o.points[drag.index] = sp;
        });
        break;
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (touchUp(e)) return;
    if (!drag) return;
    switch (drag.kind) {
      case 'pan':
        if (drag.tap !== undefined && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < TAP_PX)
          store.select(drag.tap ? [...expandGroups(scene, new Set([drag.tap]))] : []);
        break;
      case 'move':
      case 'elev':
        store.endGesture(t('hist.move'));
        break;
      case 'resize':
        store.endGesture(t('hist.resize'));
        break;
      case 'rotate':
        store.endGesture(t('hist.rotate'));
        break;
      case 'point':
        store.endGesture(t('hist.editPoints'));
        break;
      case 'marquee': {
        const minX = Math.min(drag.start.x, drag.cur.x);
        const maxX = Math.max(drag.start.x, drag.cur.x);
        const minY = Math.min(drag.start.y, drag.cur.y);
        const maxY = Math.max(drag.start.y, drag.cur.y);
        if (maxX - minX < 2 / zoom && maxY - minY < 2 / zoom) {
          if (!drag.additive) store.select([]);
        } else {
          const ids = visible
            .filter((o) => {
              const b = objectBounds(o);
              return (
                b.minX >= minX &&
                b.maxX <= maxX &&
                b.minY >= minY &&
                b.maxY <= maxY &&
                !scene.layers.find((l) => l.id === o.layer)?.locked
              );
            })
            .map((o) => o.id);
          const next = drag.additive ? [...new Set([...ui.selection, ...ids])] : ids;
          store.select([...expandGroups(scene, new Set(next))]);
        }
        break;
      }
      case 'create': {
        const { start, cur, tool } = drag;
        const len = Math.hypot(cur.x - start.x, cur.y - start.y);
        const end = len < 0.2 ? { x: start.x + 2, y: start.y } : cur;
        const id0 = tool === 'arrow' ? 'note-arrow' : tool === 'dimension' ? 'note-dimension' : 'note-callout';
        const item = getItem(id0)!;
        let id = '';
        store.commit(t('hist.addAnnotation'), (_p, sc) => {
          const o = objectFromItem(item, start.x, start.y);
          if (tool === 'callout') {
            o.x = end.x;
            o.y = end.y;
            o.points = [{ ...start }];
            o.text = t('obj.noteDefault');
          } else o.points = [start, end];
          sc.objects.push(o);
          id = o.id;
        });
        store.select([id]);
        store.setUI({ tool: 'select' });
        break;
      }
    }
    setGuides([]);
    setDrag(null);
    void e;
  }

  /**
   * Rotella o trackpad? Le rotelle inviano scatti da 120 (wheelDelta), i trackpad e il Magic Mouse
   * valori continui: due dita spostano la vista e il pizzico (ctrlKey) fa lo zoom, come nelle app Mac.
   * La scelta vale per tutto il gesto (eventi a meno di 300 ms l'uno dall'altro).
   */
  const wheel = useRef({ t: 0, pad: false });
  function isTrackpad(e: WheelEvent): boolean {
    const w = wheel.current;
    const now = performance.now();
    if (now - w.t > 300) w.pad = false;
    w.t = now;
    const wd = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
    if (e.deltaMode === 0 && (e.deltaX !== 0 || (wd !== 0 && Math.abs(wd) % 120 !== 0)) && !e.shiftKey) w.pad = true;
    return w.pad;
  }
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const r = svgRef.current!.getBoundingClientRect();
    if (!e.ctrlKey && !e.metaKey && isTrackpad(e)) {
      store.setUI({ panX: ui.panX - e.deltaX, panY: ui.panY - e.deltaY });
      return;
    }
    if (e.shiftKey && !e.ctrlKey) {
      store.setUI({ panX: ui.panX - e.deltaY, panY: ui.panY - e.deltaX });
      return;
    }
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
    const nz = Math.max(4, Math.min(600, zoom * factor));
    const wx = (mx - ui.panX) / zoom;
    const wy = (my - ui.panY) / zoom;
    store.setUI({ zoom: nz, panX: mx - wx * nz, panY: my - wy * nz });
  }
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });
  // Safari su Mac: il pizzico sul trackpad arriva come "gesture", non come rotella con ctrl.
  // Col dito ci pensano già i puntatori (touchMove): qui si evita solo lo zoom della pagina.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || !('GestureEvent' in window)) return;
    type G = Event & { scale: number; clientX: number; clientY: number };
    let g0: { zoom: number; panX: number; panY: number; mx: number; my: number } | null = null;
    const start = (ev: Event) => {
      ev.preventDefault();
      if (touches.current.size) return;
      const e = ev as G;
      const r = el.getBoundingClientRect();
      const u = store.ui;
      g0 = { zoom: u.zoom, panX: u.panX, panY: u.panY, mx: e.clientX - r.left, my: e.clientY - r.top };
    };
    const change = (ev: Event) => {
      ev.preventDefault();
      if (!g0) return;
      const nz = Math.max(4, Math.min(600, g0.zoom * (ev as G).scale));
      const k = nz / g0.zoom;
      store.setUI({ zoom: nz, panX: g0.mx - (g0.mx - g0.panX) * k, panY: g0.my - (g0.my - g0.panY) * k });
    };
    const end = (ev: Event) => {
      ev.preventDefault();
      g0 = null;
    };
    el.addEventListener('gesturestart', start);
    el.addEventListener('gesturechange', change);
    el.addEventListener('gestureend', end);
    return () => {
      el.removeEventListener('gesturestart', start);
      el.removeEventListener('gesturechange', change);
      el.removeEventListener('gestureend', end);
    };
  }, []);

  function onContextMenu(e: MouseEvent) {
    e.preventDefault();
    if (touches.current.size) return; // col dito decide la pressione lunga
    openMenu(e.clientX, e.clientY, e.target);
  }
  function openMenu(clientX: number, clientY: number, target: EventTarget | null) {
    if (ui.view2d !== 'plan') return;
    const o = objectAt(target);
    if (o && !ui.selection.includes(o.id)) store.select([...expandGroups(scene, new Set([o.id]))]);
    setMenu({ x: clientX, y: clientY, world: toWorld({ clientX, clientY }), onObject: !!o });
  }

  function onDragOver(e: DragEvent) {
    if (e.dataTransfer?.types.includes('application/x-sps-item')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  }
  function onDrop(e: DragEvent) {
    const id = e.dataTransfer?.getData('application/x-sps-item');
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    const item = resolveItem(id, project);
    if (!item) return;
    const p = toWorld(e);
    const sp = scene.grid.snap ? { x: snap(p.x, g), y: snap(p.y, g) } : p;
    addLibraryItem(item, sp.x, sp.y);
  }

  // ---------------------------------------------------- overlay selezione
  const selected = scene.objects.filter((o) => selSet.has(o.id) && isObjectVisible(scene, o));
  const coarse = useMemo(isCoarse, []);
  const hs = (coarse ? 13 : HANDLE_PX) / zoom;
  /** area invisibile più grande attorno alla maniglia, per il dito */
  const hit = coarse ? TOUCH_PX / zoom : 0;
  const selectionOverlay = () => {
    if (ui.view2d !== 'plan') return null;
    if (selected.length === 1) {
      const o = selected[0];
      const editable = isObjectEditable(scene, o) && !readOnly;
      if (o.points && o.kind !== 'callout') {
        return (
          <g>
            <polyline
              points={o.points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="var(--accent)"
              stroke-width={2 / zoom}
              stroke-dasharray={`${4 / zoom} ${3 / zoom}`}
            />
            {editable &&
              o.points.map((p, i) => (
                <rect
                  key={i}
                  data-handle={`pt${i}`}
                  data-for={o.id}
                  x={p.x - hs / 2}
                  y={p.y - hs / 2}
                  width={hs}
                  height={hs}
                  fill="var(--bg-1)"
                  stroke="var(--accent)"
                  stroke-width={1.5 / zoom}
                  style="cursor:move"
                />
              ))}
          </g>
        );
      }
      // col dito, su un oggetto piccolo le otto maniglie lo coprirebbero: ne resta una in basso a destra
      const tiny = coarse && Math.min(o.w, o.d) * zoom < 90;
      const rotGap = (coarse ? 34 : 22) / zoom;
      const corners = [
        [-1, -1],
        [0, -1],
        [1, -1],
        [1, 0],
        [1, 1],
        [0, 1],
        [-1, 1],
        [-1, 0],
      ].filter(([hx, hy]) => (tiny ? hx === 1 && hy === 1 : !coarse || (hx !== 0 && hy !== 0)));
      const cursors: Record<string, string> = {
        '-1,-1': 'nwse',
        '1,1': 'nwse',
        '1,-1': 'nesw',
        '-1,1': 'nesw',
        '0,-1': 'ns',
        '0,1': 'ns',
        '1,0': 'ew',
        '-1,0': 'ew',
      };
      return (
        <g transform={`translate(${o.x} ${o.y}) rotate(${o.rotation})`}>
          <rect
            x={-o.w / 2}
            y={-o.d / 2}
            width={o.w}
            height={o.d}
            fill="none"
            stroke="var(--accent)"
            stroke-width={1.5 / zoom}
          />
          {editable && (
            <>
              <line
                x1={0}
                y1={-o.d / 2}
                x2={0}
                y2={-o.d / 2 - rotGap}
                stroke="var(--accent)"
                stroke-width={1.2 / zoom}
              />
              {coarse && (
                <circle
                  data-handle="rotate"
                  data-for={o.id}
                  cx={0}
                  cy={-o.d / 2 - rotGap}
                  r={hit / 2}
                  fill="transparent"
                />
              )}
              <circle
                data-handle="rotate"
                data-for={o.id}
                cx={0}
                cy={-o.d / 2 - rotGap}
                r={hs / 1.6}
                fill="var(--accent)"
                stroke="var(--bg-1)"
                stroke-width={1 / zoom}
                style="cursor:grab"
              />
              {corners.map(([hx, hy]) => (
                <g key={`${hx},${hy}`}>
                  {coarse && (
                    <rect
                      data-handle={`${hx},${hy}`}
                      data-for={o.id}
                      x={(hx * o.w) / 2 - hit / 2}
                      y={(hy * o.d) / 2 - hit / 2}
                      width={hit}
                      height={hit}
                      fill="transparent"
                    />
                  )}
                  <rect
                    data-handle={`${hx},${hy}`}
                    data-for={o.id}
                    x={(hx * o.w) / 2 - hs / 2}
                    y={(hy * o.d) / 2 - hs / 2}
                    width={hs}
                    height={hs}
                    fill="var(--bg-1)"
                    stroke="var(--accent)"
                    stroke-width={1.5 / zoom}
                    style={`cursor:${cursors[`${hx},${hy}`]}-resize`}
                  />
                </g>
              ))}
              {o.kind === 'callout' && o.points?.[0] && (
                <rect
                  data-handle="pt0"
                  data-for={o.id}
                  transform={`rotate(${-o.rotation}) translate(${o.points[0].x - o.x} ${o.points[0].y - o.y})`}
                  x={-hs / 2}
                  y={-hs / 2}
                  width={hs}
                  height={hs}
                  fill="var(--accent)"
                />
              )}
            </>
          )}
        </g>
      );
    }
    if (selected.length > 1) {
      const bs = selected.map(objectBounds);
      const b = {
        minX: Math.min(...bs.map((x) => x.minX)),
        maxX: Math.max(...bs.map((x) => x.maxX)),
        minY: Math.min(...bs.map((x) => x.minY)),
        maxY: Math.max(...bs.map((x) => x.maxY)),
      };
      return (
        <g>
          {bs.map((x, i) => (
            <rect
              key={i}
              x={x.minX}
              y={x.minY}
              width={x.maxX - x.minX}
              height={x.maxY - x.minY}
              fill="none"
              stroke="var(--accent)"
              stroke-width={1 / zoom}
              stroke-dasharray={`${3 / zoom} ${3 / zoom}`}
            />
          ))}
          <rect
            x={b.minX}
            y={b.minY}
            width={b.maxX - b.minX}
            height={b.maxY - b.minY}
            fill="none"
            stroke="var(--accent)"
            stroke-width={1.5 / zoom}
          />
        </g>
      );
    }
    return null;
  };

  // quote automatiche dell'oggetto selezionato rispetto al palco
  const autoDims = () => {
    if (selected.length !== 1 || ui.view2d !== 'plan') return '';
    const o = selected[0];
    if (o.kind !== 'item') return '';
    const b = objectBounds(o);
    const hw = scene.stage.width / 2;
    const col = pal.accent;
    let s = '';
    const yMid = (b.minY + b.maxY) / 2;
    const xMid = (b.minX + b.maxX) / 2;
    // il testo di ogni quota va dove copre meno simboli ed etichette, con un alone del colore di fondo
    const obstacles = [
      ...visible.filter((x) => x.id !== o.id && x.kind === 'item').map(objectBounds),
      ...[...labelsMarkup.matchAll(/data-box="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/g)].map((m) => {
        const [x, y, w, h] = m.slice(1).map(Number);
        return { minX: x, minY: y, maxX: x + w, maxY: y + h };
      }),
    ];
    const dim = (x1: number, y1: number, x2: number, y2: number, v: number) => {
      const label = fmtM(v);
      const t = dimensionTextT(x1, y1, x2, y2, label, 0.18, obstacles);
      s += dimensionSvg(x1, y1, x2, y2, label, col, 0, 0.18, { t, halo: pal.bg });
    };
    if (b.minX > -hw) dim(-hw, yMid, b.minX, yMid, b.minX + hw);
    if (b.maxX < hw) dim(b.maxX, yMid, hw, yMid, hw - b.maxX);
    if (b.maxY < scene.stage.depth) dim(xMid, b.maxY, xMid, scene.stage.depth, scene.stage.depth - b.maxY);
    if (b.minY > 0) dim(xMid, 0, xMid, b.minY, b.minY);
    return s;
  };

  // ---------------------------------------------------- elevation (frontale / laterale)
  const elevation = useMemo(() => {
    if (ui.view2d === 'plan') return null;
    return renderElevationSvg(project, scene, ui.view2d, {
      theme: ui.theme,
      lang: ui.lang,
      margin: 1,
      hierarchy: ui.hierarchy,
      active: ui.selection,
    });
  }, [ui.view2d, scene, ui.theme, ui.lang, ui.hierarchy, ui.selection]);

  // ---------------------------------------------------- righelli
  const rulers = () => {
    const step = zoom > 80 ? 0.5 : zoom > 30 ? 1 : zoom > 12 ? 2 : 5;
    const ticksX: preact.JSX.Element[] = [];
    const ticksY: preact.JSX.Element[] = [];
    const x0 = Math.floor(worldView.minX / step) * step;
    for (let x = x0; x <= worldView.maxX; x += step) {
      const sx = x * zoom + ui.panX - 22;
      ticksX.push(
        <g key={x}>
          <line x1={sx} x2={sx} y1={Math.abs(x % 1) < 1e-6 ? 8 : 14} y2={20} stroke="currentColor" stroke-width="1" />
          {Math.abs(x % (step * 2)) < 1e-6 && (
            <text x={sx + 2} y={9} fill="currentColor" font-size="9">
              {fmtNum(x, 1)}
            </text>
          )}
        </g>,
      );
    }
    const y0 = Math.floor(worldView.minY / step) * step;
    for (let y = y0; y <= worldView.maxY; y += step) {
      const sy = y * zoom + ui.panY - 20;
      ticksY.push(
        <g key={y}>
          <line y1={sy} y2={sy} x1={Math.abs(y % 1) < 1e-6 ? 10 : 15} x2={22} stroke="currentColor" stroke-width="1" />
          {Math.abs(y % (step * 2)) < 1e-6 && (
            <text x={2} y={sy - 2} fill="currentColor" font-size="9">
              {fmtNum(ui.view2d === 'plan' ? y : -y || 0, 1)}
            </text>
          )}
        </g>,
      );
    }
    return (
      <>
        <div class="ruler h" aria-hidden="true">
          <svg width="100%" height="20">
            {ticksX}
          </svg>
        </div>
        <div class="ruler v" aria-hidden="true">
          <svg width="22" height="100%">
            {ticksY}
          </svg>
        </div>
        <div class="ruler-corner" aria-hidden="true" />
      </>
    );
  };

  const measureInfo = measure && Math.hypot(measure.b.x - measure.a.x, measure.b.y - measure.a.y);

  const hint =
    ui.tool === 'cable'
      ? t('hint.cable')
      : ui.tool === 'measure'
        ? measureInfo
          ? `${fmtM(measureInfo)} · Δt ${fmtNum(delayMs(measureInfo, project.settings.temperatureC), 1)} ms`
          : t('hint.measure')
        : ui.tool === 'text'
          ? t('hint.text')
          : ui.tool === 'arrow' || ui.tool === 'dimension' || ui.tool === 'callout'
            ? t('hint.drawLine')
            : '';
  const showEmpty = scene.objects.length === 0 && ui.view2d === 'plan' && !readOnly && ui.tool === 'select';

  return (
    <div
      class={`canvas-wrap tool-${spaceDown ? 'pan' : ui.tool}`}
      ref={wrapRef}
      onDragOver={onDragOver}
      onDrop={onDrop}
      data-testid="canvas"
    >
      <svg
        ref={svgRef}
        class="editor"
        role="application"
        aria-label={t('a11y.canvas')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setHover(null)}
        onContextMenu={onContextMenu}
        onDblClick={(e) => {
          if (ui.tool === 'cable' && cablePts && cablePts.length >= 2) finishCable(cablePts);
          const o = objectAt(e.target);
          if (o && (o.kind === 'text' || o.kind === 'callout')) store.setUI({ rightOpen: true });
        }}
      >
        <g transform={`translate(${ui.panX} ${ui.panY}) scale(${zoom})`}>
          {ui.view2d === 'plan' ? (
            <>
              <g dangerouslySetInnerHTML={{ __html: stageMarkup }} />
              {underlayMarkup && <g dangerouslySetInnerHTML={{ __html: underlayMarkup }} />}
              <g dangerouslySetInnerHTML={{ __html: poolsMarkup }} />
              {notes
                .filter((o) => o.kind === 'cable')
                .map((o) => (
                  <g
                    key={o.id}
                    data-id={o.id}
                    class={`obj${o.locked ? ' locked' : ''} ${dimAttr(o).class}`}
                    opacity={dimAttr(o).opacity}
                  >
                    {o.points && o.points.length >= 2 && (
                      <polyline
                        points={o.points.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke="transparent"
                        stroke-width={12 / zoom}
                      />
                    )}
                    <g dangerouslySetInnerHTML={{ __html: annotationSvg(o, pal, ui.lang, project, scene) }} />
                  </g>
                ))}
              {risers.map((o) => (
                <g
                  key={o.id}
                  data-id={o.id}
                  class={`obj${o.locked ? ' locked' : ''} ${dimAttr(o).class}`}
                  opacity={dimAttr(o).opacity}
                  transform={`translate(${o.x} ${o.y}) rotate(${o.rotation})`}
                  dangerouslySetInnerHTML={{
                    __html: richShadow(o, project, dark) + symbolFor(o, ui.theme, tierOf(o).style.stroke),
                  }}
                />
              ))}
              {others.map((o) => (
                <g
                  key={o.id}
                  data-id={o.id}
                  class={`obj${o.locked ? ' locked' : ''} ${dimAttr(o).class}`}
                  opacity={dimAttr(o).opacity}
                  data-tier={tierOf(o).tier}
                  transform={`translate(${o.x} ${o.y}) rotate(${o.rotation})`}
                  onPointerEnter={() => setHoverId(o.id)}
                  onPointerLeave={() => setHoverId((h) => (h === o.id ? null : h))}
                >
                  <rect x={-o.w / 2} y={-o.d / 2} width={o.w} height={o.d} fill="transparent" />
                  <g
                    dangerouslySetInnerHTML={{
                      __html: richShadow(o, project, dark) + symbolFor(o, ui.theme, tierOf(o).style.stroke),
                    }}
                  />
                  {highlightObjs.has(o.id) && !selSet.has(o.id) && (
                    <rect
                      x={-o.w / 2 - 0.06}
                      y={-o.d / 2 - 0.06}
                      width={o.w + 0.12}
                      height={o.d + 0.12}
                      rx="0.06"
                      fill="none"
                      stroke="var(--accent)"
                      stroke-width={2 / zoom}
                      stroke-dasharray={`${5 / zoom} ${3 / zoom}`}
                    />
                  )}
                </g>
              ))}
              <style>
                {[...new Set([...ui.selection, ...(hoverId ? [hoverId] : [])])]
                  .map((id) => {
                    // solo colori: niente stroke ereditato dal gruppo, che sui testi senza
                    // stroke-width proprio diventava un tratto largo 1 m (la "macchia" arancione)
                    const sel = `.plan-labels [data-label="${CSS.escape(id)}"]`;
                    return `${sel} text{fill:var(--accent)}${sel}{opacity:1}${sel} .lbl-num{stroke:var(--accent)}.plan-labels g.lbl-leader[data-label="${CSS.escape(id)}"]{stroke:var(--accent);fill:var(--accent)}`;
                  })
                  .join('')}
              </style>
              <g style="pointer-events:none" dangerouslySetInnerHTML={{ __html: labelsMarkup }} />
              {notes
                .filter((o) => o.kind !== 'cable')
                .map((o) => (
                  <g key={o.id} data-id={o.id} class={`obj${o.locked ? ' locked' : ''}`}>
                    {o.points && o.points.length >= 2 && (
                      <polyline
                        points={o.points.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke="transparent"
                        stroke-width={12 / zoom}
                      />
                    )}
                    {(o.kind === 'text' || o.kind === 'legend' || o.kind === 'callout') && (
                      <rect
                        x={o.x - o.w / 2}
                        y={o.y - o.d / 2}
                        width={o.w}
                        height={o.d}
                        fill="transparent"
                        transform={o.kind === 'text' ? `rotate(${o.rotation} ${o.x} ${o.y})` : undefined}
                      />
                    )}
                    <g dangerouslySetInnerHTML={{ __html: annotationSvg(o, pal, ui.lang, project, scene) }} />
                  </g>
                ))}
              <g style="pointer-events:none" dangerouslySetInnerHTML={{ __html: autoDims() }} />
              {selectionOverlay()}
              {guides.map((gd, i) => (
                <line
                  key={i}
                  x1={gd.x1}
                  y1={gd.y1}
                  x2={gd.x2}
                  y2={gd.y2}
                  stroke="#ec4899"
                  stroke-width={1 / zoom}
                  stroke-dasharray={`${4 / zoom} ${3 / zoom}`}
                />
              ))}
              {drag?.kind === 'marquee' && (
                <rect
                  x={Math.min(drag.start.x, drag.cur.x)}
                  y={Math.min(drag.start.y, drag.cur.y)}
                  width={Math.abs(drag.cur.x - drag.start.x)}
                  height={Math.abs(drag.cur.y - drag.start.y)}
                  fill="var(--accent-soft)"
                  stroke="var(--accent)"
                  stroke-width={1 / zoom}
                />
              )}
              {drag?.kind === 'create' && (
                <line
                  x1={drag.start.x}
                  y1={drag.start.y}
                  x2={drag.cur.x}
                  y2={drag.cur.y}
                  stroke="var(--accent)"
                  stroke-width={2 / zoom}
                />
              )}
              {measure && (
                <g
                  style="pointer-events:none"
                  dangerouslySetInnerHTML={{
                    __html: dimensionSvg(
                      measure.a.x,
                      measure.a.y,
                      measure.b.x,
                      measure.b.y,
                      `${fmtM(measureInfo!)} · ${fmtNum(delayMs(measureInfo!, project.settings.temperatureC), 1)} ms`,
                      '#ec4899',
                      0,
                      0.25,
                    ),
                  }}
                />
              )}
              {cablePts && (
                <polyline
                  points={[...cablePts, ...(hover ? [hover] : [])].map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="var(--accent)"
                  stroke-width={2 / zoom}
                  stroke-dasharray={`${6 / zoom} ${3 / zoom}`}
                />
              )}
            </>
          ) : (
            elevation && (
              <>
                <g
                  dangerouslySetInnerHTML={{ __html: elevation.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') }}
                />
                {elevBoxes(ui.view2d)
                  .filter((b) => ui.selection.includes(b.o.id))
                  .map((b) => (
                    <g key={b.o.id} class="elev-sel" data-testid="elev-selection">
                      <rect
                        x={b.x0}
                        y={b.y0}
                        width={b.x1 - b.x0}
                        height={b.y1 - b.y0}
                        fill="none"
                        stroke="var(--accent)"
                        stroke-width={1.5 / zoom}
                        stroke-dasharray={`${5 / zoom} ${3 / zoom}`}
                      />
                      <text
                        x={b.x1 + 6 / zoom}
                        y={b.y0 + 12 / zoom}
                        font-size={11 / zoom}
                        fill="var(--accent-text)"
                        font-family="var(--mono)"
                      >
                        {`z ${fmtNum(b.o.z, 2)} m`}
                      </text>
                    </g>
                  ))}
              </>
            )
          )}
        </g>
      </svg>
      {rulers()}
      {hint && (
        <div class="canvas-hint" role="status">
          {hint}
        </div>
      )}
      {showEmpty && <PlanEmpty />}
      <TouchControls />
      <div class="zoom-ctl">
        <IconButton icon="zoomOut" label={t('cmd.zoomOut')} kbd="−" onClick={() => zoomBy(1 / 1.25)} />
        <span class="zoom-val" aria-label={t('cmd.zoomLevel')}>
          {Math.round(zoom)} px/m
        </span>
        <IconButton icon="zoomIn" label={t('cmd.zoomIn')} kbd="+" onClick={() => zoomBy(1.25)} />
        <IconButton icon="fit" label={t('cmd.fit')} kbd="0" onClick={fit} />
      </div>
      {hover && ui.view2d === 'plan' && (
        <div class="cursor-pos" data-testid="cursor-pos">
          x {fmtNum(hover.x, 2)} · y {fmtNum(hover.y, 2)} m
        </div>
      )}
      {menu && <ContextMenu state={menu} onClose={() => setMenu(null)} />}
    </div>
  );

  function zoomBy(f: number) {
    const nz = Math.max(4, Math.min(600, zoom * f));
    const cx = size.w / 2;
    const cy = size.h / 2;
    const wx = (cx - ui.panX) / zoom;
    const wy = (cy - ui.panY) / zoom;
    store.setUI({ zoom: nz, panX: cx - wx * nz, panY: cy - wy * nz });
  }
}

export function objectTitle(o: SceneObject): string {
  return objectName(o, store.ui.lang, store.project);
}

const EMPTY_SUGGEST = ['drumkit-5', 'vox-lead', 'wedge-12'];

/** pianta vuota: cosa fare e tre elementi da aggiungere con un clic (non blocca la pianta) */
function PlanEmpty() {
  const st = useStore();
  const lang = st.ui.lang;
  const items = EMPTY_SUGGEST.map((id) => getItem(id)).filter((x) => !!x);
  return (
    <div class="plan-empty" data-testid="plan-empty">
      <div class="card">
        <Icon name="stage" size={28} class="muted" />
        <h3>{t('empty.plan.title')}</h3>
        <p class="secondary small">{t('empty.plan.text')}</p>
        <div class="suggest">
          {items.map((it) => (
            <button key={it!.id} onClick={() => addLibraryItem(it!)} data-testid={`suggest-${it!.id}`}>
              <ItemIcon item={it!} size={36} />
              <span>{lang === 'en' ? it!.en : it!.it}</span>
            </button>
          ))}
        </div>
        <div class="foot">
          {!st.ui.leftOpen && (
            <button class="btn sm" onClick={() => store.setUI({ leftOpen: true })}>
              <Icon name="panelLeft" /> {t('cmd.showLibrary')}
            </button>
          )}
          <span>{t('empty.plan.foot')}</span>
        </div>
      </div>
    </div>
  );
}
