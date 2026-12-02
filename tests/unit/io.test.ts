import { describe, it, expect } from 'vitest';
import { createProject } from '../../src/model/factory';
import { addItem } from '../../src/model/ops';
import { getItem } from '../../src/library/items';
import { decodeAny, decodeShare, decodeText, encodeShare, encodeSpstudio, toJson, toXml } from '../../src/io/spstudio';
import { strToU8 } from 'fflate';

function rich() {
  const p = createProject('Round trip «àèìòù» & <tag>');
  p.meta.contacts.push({ role: 'FOH', name: 'Esempio', phone: '+39 000', email: 'foh@example.com' });
  p.meta.revisions.push({ version: '1.0', date: '2026-01-01', author: 'A', note: 'Prima\nriga' });
  const s = p.scenes[0];
  addItem(s, getItem('drumkit-5')!, 0, 1.5);
  addItem(s, getItem('wedge-15')!, 1, 5);
  addItem(s, getItem('note-arrow')!, 2, 2);
  s.objects[0].person = { name: 'X', role: 'Y', instrument: 'Z', notes: '' };
  s.objects[0].rotation = 12.5;
  s.channels[0].phantom = true;
  s.channels[0].monitorMixes = ['a', 'b'];
  p.customItems.push({
    id: 'k1',
    name: 'Custom',
    category: 'x',
    w: 1,
    d: 1,
    h: 1,
    glyph: 'box',
    color: '#ff0000',
    layer: 'audio',
    powerW: 10,
    weightKg: 2,
    notes: '',
  });
  return p;
}

describe('formati di salvataggio (round-trip)', () => {
  it('.spstudio (gzip)', () => {
    const p = rich();
    const bytes = encodeSpstudio(p);
    expect(bytes[0]).toBe(0x1f);
    expect(bytes[1]).toBe(0x8b);
    expect(decodeAny(bytes)).toEqual(p);
  });
  it('.spstudio è più piccolo del JSON', () => {
    const p = rich();
    expect(encodeSpstudio(p).length).toBeLessThan(toJson(p, false).length / 3);
  });
  it('JSON leggibile', () => {
    const p = rich();
    expect(decodeText(toJson(p))).toEqual(p);
    expect(decodeAny(strToU8(toJson(p)))).toEqual(p);
  });
  it('XML', () => {
    const p = rich();
    const xml = toXml(p);
    expect(xml).toContain('<spstudio schemaVersion="1">');
    expect(decodeText(xml)).toEqual(p);
  });
  it('link condivisibile', () => {
    const p = rich();
    p.meta.logo = 'data:image/png;base64,AAAA';
    const h = encodeShare(p);
    expect(h).toMatch(/^[A-Za-z0-9_-]+$/);
    const back = decodeShare(h);
    expect(back.meta.logo).toBeUndefined();
    expect(back.scenes).toEqual(p.scenes);
  });
  it('errori chiari su file corrotti', () => {
    expect(() => decodeText('{bad json')).toThrow(/JSON/);
    expect(() => decodeAny(new Uint8Array([0x1f, 0x8b, 1, 2, 3]))).toThrow(/danneggiato/);
    expect(() => decodeText('<other/>')).toThrow();
    expect(() => decodeShare('!!!')).toThrow();
  });
});
