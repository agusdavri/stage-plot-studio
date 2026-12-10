/**
 * Modelli di riserva per gli elementi senza una famiglia dedicata (elementi
 * personalizzati compresi): flight case, rack e dispositivi con dettagli
 * credibili invece di un blocco liscio.
 */
import type { M } from '../kit/model';
import type { ModelFn } from './types';

type V3 = [number, number, number];

/** flight case: compensato rivestito, profili in alluminio, angolari e maniglie */
export function flightCase(m: M, w: number, h: number, d: number, at: V3 = [0, 0, 0], wheels = h > 0.5) {
  const wh = wheels ? 0.1 : 0;
  const y0 = at[1] + wh;
  const H = Math.max(0.05, h - wh);
  m.box(w, H, d, 'tolex', [at[0], y0 + H / 2, at[2]], 0.004);
  if (m.k.detail) return;
  // profili e angolari
  for (const y of [y0 + 0.008, y0 + H - 0.008, y0 + H * 0.62])
    m.box(w + 0.006, 0.016, d + 0.006, 'alu', [at[0], y, at[2]], 0.003);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const y of [y0 + 0.02, y0 + H - 0.02])
        m.sphere(0.022, 'chrome', [at[0] + (sx * w) / 2, y, at[2] + (sz * d) / 2], [1, 1, 1], undefined, 10);
  // chiusure a farfalla e maniglie
  for (const sx of [-0.3, 0.3])
    m.box(0.06, 0.05, 0.012, 'chrome', [at[0] + sx * w, y0 + H * 0.62, at[2] + d / 2 + 0.006], 0.004);
  for (const sx of [-1, 1])
    m.box(0.012, 0.04, 0.12, 'chrome', [at[0] + (sx * w) / 2 + sx * 0.006, y0 + H * 0.78, at[2]], 0.004);
  if (wheels)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const p: V3 = [at[0] + sx * (w / 2 - 0.07), at[1] + 0.05, at[2] + sz * (d / 2 - 0.07)];
        m.box(0.06, 0.02, 0.06, 'steel', [p[0], at[1] + 0.09, p[2]], 0.003);
        m.cyl(0.045, 0.035, 'rubber', p, [0, 0, Math.PI / 2], 16);
      }
}

/** unità rack 19": pannello frontale con display, manopole e led */
export function rackUnit(
  m: M,
  w: number,
  h: number,
  d: number,
  at: V3,
  o: { display?: boolean; knobs?: number; tint?: string } = {},
) {
  m.box(w * 0.9, h, d, 'darkMetal', [at[0], at[1] + h / 2, at[2]], 0.002);
  m.box(w, h * 0.98, 0.006, 'panel', [at[0], at[1] + h / 2, at[2] + d / 2 + 0.003], 0.0015);
  if (m.k.detail) return;
  if (o.display)
    m.box(
      w * 0.22,
      h * 0.42,
      0.003,
      m.m('screen', o.tint ?? '#4f8cff'),
      [at[0] - w * 0.15, at[1] + h * 0.55, at[2] + d / 2 + 0.007],
      0.001,
    );
  const n = o.knobs ?? 2;
  for (let i = 0; i < n; i++)
    m.cyl(
      Math.min(0.012, h * 0.2),
      0.012,
      'plastic',
      [at[0] + w * 0.12 + i * 0.045, at[1] + h * 0.5, at[2] + d / 2 + 0.012],
      [Math.PI / 2, 0, 0],
      12,
    );
  m.cyl(
    0.003,
    0.004,
    m.m('led', '#22c55e'),
    [at[0] - w * 0.42, at[1] + h * 0.5, at[2] + d / 2 + 0.008],
    [Math.PI / 2, 0, 0],
    8,
  );
  for (const s of [-1, 1])
    m.cyl(
      0.003,
      0.004,
      'chrome',
      [at[0] + s * w * 0.48, at[1] + h * 0.5, at[2] + d / 2 + 0.008],
      [Math.PI / 2, 0, 0],
      6,
    );
}

/** rack in flight case con unità, sportelli tolti */
export function rackCase(m: M, w: number, h: number, d: number, units = 0) {
  const wall = 0.018;
  const wh = h > 0.5 ? 0.1 : 0;
  m.box(wall, h - wh, d, 'tolex', [-w / 2 + wall / 2, wh + (h - wh) / 2, 0], 0.003);
  m.box(wall, h - wh, d, 'tolex', [w / 2 - wall / 2, wh + (h - wh) / 2, 0], 0.003);
  m.box(w, wall, d, 'tolex', [0, h - wall / 2, 0], 0.003);
  m.box(w, wall, d, 'tolex', [0, wh + wall / 2, 0], 0.003);
  m.box(w - 2 * wall, h - wh - 2 * wall, 0.01, 'blackMetal', [0, wh + (h - wh) / 2, -d / 2 + 0.005], 0.002);
  const U = 0.0445;
  const n = units || Math.max(1, Math.floor((h - wh - 2 * wall) / U));
  let y = wh + wall;
  for (let i = 0; i < n && y + U <= h - wall + 1e-6; i++) {
    const size = i % 3 === 1 ? 2 : 1;
    if (y + U * size > h - wall) break;
    rackUnit(m, 0.483, U * size - 0.002, d * 0.7, [0, y, d * 0.1], { display: i % 2 === 0, knobs: 2 + (i % 3) });
    y += U * size;
  }
  for (const s of [-1, 1])
    m.box(0.01, h - wh - 2 * wall, 0.02, 'steel', [s * (0.483 / 2 + 0.005), wh + h / 2, d / 2 - 0.02], 0.002);
  if (wh)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        m.cyl(0.045, 0.035, 'rubber', [sx * (w / 2 - 0.07), 0.05, sz * (d / 2 - 0.07)], [0, 0, Math.PI / 2], 16);
}

/** oggetto senza famiglia: case o dispositivo a seconda delle proporzioni */
export const genericModel: ModelFn = (m, x) => {
  const h = Math.max(0.01, x.h);
  if (h < 0.06) {
    // dispositivi piatti (switch, convertitori, accordatori)
    rackUnit(m, x.w, h, x.d, [0, 0, 0], { display: true, knobs: 2, tint: x.tint });
    return;
  }
  if (h <= 0.02) {
    m.box(x.w, h, x.d, m.m('paint', x.tint), [0, h / 2, 0], 0.002);
    return;
  }
  flightCase(m, x.w, h, x.d);
  // targhetta colorata della famiglia sul fronte
  if (!m.k.detail)
    m.box(
      Math.min(0.2, x.w * 0.4),
      0.05,
      0.004,
      m.m('decal', x.tint),
      [0, Math.min(h * 0.85, h - 0.06), x.d / 2 + 0.006],
      0.002,
    );
};
