import { describe, it, expect } from 'vitest';
import { getItem } from '../../src/library';
import { objectFromItem } from '../../src/model/ops';
import { TIER_STYLE, tierStyle, visualTier } from '../../src/render/tier';
import { renderPlanSvg } from '../../src/render/svg';
import { createProject } from '../../src/model/factory';

const tierOf = (id: string, active = false) => {
  const item = getItem(id)!;
  expect(item, id).toBeTruthy();
  return visualTier(objectFromItem(item, 0, 0), item, active);
};

describe('gerarchia visiva', () => {
  it('primo piano: persone, strumenti, microfoni, aste, DI, monitor', () => {
    for (const id of [
      'person-drummer',
      'drumkit-5',
      'gtr-electric',
      'mic-sm58',
      'stand-boom',
      'di-passive',
      'wedge-12',
    ])
      expect(tierOf(id), id).toBe('fg');
  });
  it('contesto: pedane, PA, stagebox, luci e video, safety', () => {
    for (const id of [
      'riser-2x2-40',
      'la-hang-8',
      'stagebox-8',
      'light-mh-wash',
      'ledwall-6x3.5',
      'extinguisher-co2',
      'sidefill-l',
    ])
      expect(tierOf(id), id).toBe('ctx');
  });
  it('sfondo: americane, zone, tappeti, cavi, corrente', () => {
    for (const id of ['truss-sq-2m', 'drum-carpet', 'monitor-world', 'cable-xlr', 'distro-63', 'backdrop'])
      expect(tierOf(id), id).toBe('bg');
  });
  it('selezionato, hover o in trascinamento: sempre al 100%', () => {
    expect(tierOf('truss-sq-2m', true)).toBe('fg');
    expect(tierOf('riser-2x2-40', true)).toBe('fg');
    expect(TIER_STYLE[tierOf('cable-xlr', true)].opacity).toBe(1);
  });
  it('gerarchia spenta: tutto al 100%', () => {
    expect(tierStyle('bg', false).opacity).toBe(1);
    expect(tierStyle('bg', true).opacity).toBeLessThan(0.4);
    expect(tierStyle('ctx', true).opacity).toBeGreaterThan(0.5);
  });
  it('la pianta disegna lo sfondo prima del primo piano e attenua solo se attiva', () => {
    const p = createProject();
    const s = p.scenes[0];
    s.objects.push(objectFromItem(getItem('person-singer')!, 0, 3));
    s.objects.push(objectFromItem(getItem('truss-sq-3m')!, 0, 3));
    const on = renderPlanSvg(p, s).svg;
    expect(on).toContain('opacity="0.3"');
    expect(renderPlanSvg(p, s, { hierarchy: false }).svg).not.toContain('opacity="0.3"');
    expect(renderPlanSvg(p, s, { active: [s.objects[1].id] }).svg).not.toContain('opacity="0.3"');
  });
});
