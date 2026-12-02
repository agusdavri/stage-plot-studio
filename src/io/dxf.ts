/**
 * DXF semplificato (AutoCAD R12 ASCII) della pianta 2D: unità metri, Y verso il fondo palco.
 * Entità: LINE, CIRCLE, TEXT, suddivise per livello. Compatibile con la maggior parte dei CAD.
 */
import { glyphPrims, type Prim } from '../library/glyphs';
import { objectName, resolveItem, type Lang } from '../library';
import { isObjectVisible, stageOutline } from '../model/ops';
import { LAYER_IDS, type Project, type Scene } from '../model/schema';

const ACI: Record<string, number> = {
  stage: 7,
  audio: 5,
  lights: 30,
  video: 6,
  backline: 8,
  safety: 3,
  power: 1,
  cables: 4,
  notes: 9,
  STAGE_OUTLINE: 7,
  TEXT: 7,
};

class Dxf {
  private out: string[] = [];
  e(code: number, v: string | number) {
    this.out.push(String(code), typeof v === 'number' ? (Math.round(v * 10000) / 10000).toString() : v);
  }
  line(layer: string, x1: number, y1: number, x2: number, y2: number) {
    this.e(0, 'LINE');
    this.e(8, layer);
    this.e(10, x1);
    this.e(20, -y1);
    this.e(30, 0);
    this.e(11, x2);
    this.e(21, -y2);
    this.e(31, 0);
  }
  circle(layer: string, x: number, y: number, r: number) {
    this.e(0, 'CIRCLE');
    this.e(8, layer);
    this.e(10, x);
    this.e(20, -y);
    this.e(30, 0);
    this.e(40, r);
  }
  text(layer: string, x: number, y: number, h: number, s: string, center = true) {
    this.e(0, 'TEXT');
    this.e(8, layer);
    this.e(10, x);
    this.e(20, -y);
    this.e(30, 0);
    this.e(40, h);
    this.e(1, s.replace(/[\r\n]+/g, ' '));
    if (center) {
      this.e(72, 1);
      this.e(11, x);
      this.e(21, -y);
      this.e(31, 0);
    }
  }
  poly(layer: string, pts: { x: number; y: number }[], closed: boolean) {
    for (let i = 1; i < pts.length; i++) this.line(layer, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    if (closed && pts.length > 2) this.line(layer, pts[pts.length - 1].x, pts[pts.length - 1].y, pts[0].x, pts[0].y);
  }
  toString(layers: string[]): string {
    const head = [
      '0',
      'SECTION',
      '2',
      'HEADER',
      '9',
      '$ACADVER',
      '1',
      'AC1009',
      '9',
      '$INSUNITS',
      '70',
      '6',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'TABLES',
      '0',
      'TABLE',
      '2',
      'LAYER',
      '70',
      String(layers.length),
      ...layers.flatMap((l) => ['0', 'LAYER', '2', l, '70', '0', '62', String(ACI[l] ?? 7), '6', 'CONTINUOUS']),
      '0',
      'ENDTAB',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'ENTITIES',
    ];
    return [...head, ...this.out, '0', 'ENDSEC', '0', 'EOF'].join('\r\n') + '\r\n';
  }
}

function transform(px: number, py: number, cx: number, cy: number, rotDeg: number) {
  const r = (rotDeg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: cx + px * c - py * s, y: cy + px * s + py * c };
}

function emitPrim(d: Dxf, layer: string, p: Prim, cx: number, cy: number, rot: number) {
  const T = (x: number, y: number) => transform(x, y, cx, cy, rot);
  switch (p.t) {
    case 'rect':
      d.poly(layer, [T(p.x, p.y), T(p.x + p.w, p.y), T(p.x + p.w, p.y + p.h), T(p.x, p.y + p.h)], true);
      break;
    case 'circle': {
      const c = T(p.cx, p.cy);
      d.circle(layer, c.x, c.y, p.r);
      break;
    }
    case 'ellipse': {
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pts.push(T(p.cx + p.rx * Math.cos(a), p.cy + p.ry * Math.sin(a)));
      }
      d.poly(layer, pts, true);
      break;
    }
    case 'line': {
      const a = T(p.x1, p.y1);
      const b = T(p.x2, p.y2);
      d.line(layer, a.x, a.y, b.x, b.y);
      break;
    }
    case 'poly': {
      const pts = [];
      for (let i = 0; i < p.pts.length; i += 2) pts.push(T(p.pts[i], p.pts[i + 1]));
      d.poly(layer, pts, p.closed !== false);
      break;
    }
    case 'text': {
      const c = T(p.x, p.y);
      d.text(layer, c.x, c.y, p.size * 0.8, p.s);
      break;
    }
  }
}

export function sceneToDxf(project: Project, scene: Scene, lang: Lang): string {
  const d = new Dxf();
  d.poly('STAGE_OUTLINE', stageOutline(scene), true);
  const hw = scene.stage.width / 2;
  if (scene.stage.wings > 0) {
    d.poly(
      'stage',
      [
        { x: -hw - scene.stage.wings, y: 0 },
        { x: -hw, y: 0 },
        { x: -hw, y: scene.stage.depth },
        { x: -hw - scene.stage.wings, y: scene.stage.depth },
      ],
      true,
    );
    d.poly(
      'stage',
      [
        { x: hw, y: 0 },
        { x: hw + scene.stage.wings, y: 0 },
        { x: hw + scene.stage.wings, y: scene.stage.depth },
        { x: hw, y: scene.stage.depth },
      ],
      true,
    );
  }
  d.text('TEXT', 0, scene.stage.depth + scene.stage.pit + 0.8, 0.3, lang === 'en' ? 'AUDIENCE' : 'PUBBLICO');
  for (const o of scene.objects) {
    if (!isObjectVisible(scene, o)) continue;
    const layer = o.layer;
    if (o.kind === 'item') {
      const item = resolveItem(o.type, project);
      for (const p of glyphPrims(item?.glyph ?? 'box', o.w, o.d)) emitPrim(d, layer, p, o.x, o.y, o.rotation);
      const name = objectName(o, lang, project);
      if (name) d.text('TEXT', o.x, o.y + Math.max(o.w, o.d) / 2 + 0.25, 0.15, name);
    } else if (o.points && o.points.length >= 2) {
      d.poly(layer, o.points, false);
      if (o.text) d.text('TEXT', o.points[0].x, o.points[0].y - 0.2, 0.2, o.text);
    } else if (o.kind === 'text' || o.kind === 'callout') {
      d.text('TEXT', o.x, o.y, (o.fontSize ?? 0.3) * 0.8, o.text ?? '');
    }
  }
  return d.toString([...LAYER_IDS, 'STAGE_OUTLINE', 'TEXT']);
}
