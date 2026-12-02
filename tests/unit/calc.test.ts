import { describe, it, expect } from 'vitest';
import * as A from '../../src/calc/audio';
import { computePower, lineLoad, suggestedBreaker } from '../../src/calc/power';
import { computeCables, standardLength, summarizeCables, runLength } from '../../src/calc/cables';
import { runChecks, countBySeverity } from '../../src/calc/checks';
import { computeBom } from '../../src/calc/bom';
import { createObject, createProject, createStagebox, createOutput } from '../../src/model/factory';
import { addItem } from '../../src/model/ops';
import { getItem } from '../../src/library/items';

describe('calcoli audio', () => {
  it('velocità del suono e ritardi', () => {
    expect(A.speedOfSound(20)).toBeCloseTo(343.42, 1);
    expect(A.delayMs(34.342, 20)).toBeCloseTo(100, 0);
    expect(A.distanceForDelay(100, 20)).toBeCloseTo(34.34, 1);
  });
  it('SPL e somme', () => {
    expect(A.splAtDistance(100, 1, 2)).toBeCloseTo(93.98, 1);
    expect(A.splLineSource(100, 1, 2)).toBeCloseTo(96.99, 1);
    expect(A.combineSpl([90, 90])).toBeCloseTo(93.01, 1);
    expect(A.combineSpl([])).toBe(-Infinity);
    expect(A.coherentSum(90, 2)).toBeCloseTo(96.02, 1);
    expect(A.splFromSensitivity(98, 100, 1)).toBeCloseTo(118, 1);
  });
  it('conversioni', () => {
    expect(A.wavelength(1000, 20)).toBeCloseTo(0.343, 2);
    expect(A.mToFt(1)).toBeCloseTo(3.2808, 3);
    expect(A.ftToM(10)).toBeCloseTo(3.048, 3);
    expect(A.dbuToVolt(0)).toBeCloseTo(0.7746, 3);
    expect(A.voltToDbu(A.dbuToVolt(4))).toBeCloseTo(4, 6);
    expect(A.coverageWidth(10, 90)).toBeCloseTo(20, 6);
  });
});

describe('carico elettrico', () => {
  it('somma, fasi bilanciate e fasi fissate', () => {
    const objs = [
      createObject({ type: 'x', powerW: 3000 }),
      createObject({ type: 'x', powerW: 2000 }),
      createObject({ type: 'x', powerW: 1000 }),
      createObject({ type: 'x', powerW: 1000, phase: 'L1' }),
      createObject({ type: 'x', powerW: 500, hidden: true }),
    ];
    const r = computePower(objs, 230, 1);
    expect(r.totalW).toBe(7000);
    expect(r.kW).toBe(7);
    expect(r.phases.L1 + r.phases.L2 + r.phases.L3).toBe(7000);
    expect(r.ampsSingle).toBeCloseTo(30.43, 1);
    expect(r.assignment[objs[3].id]).toBe('L1');
  });
  it('protezioni e sezioni', () => {
    expect(suggestedBreaker(10)).toBe(16);
    expect(suggestedBreaker(26)).toBe(40);
    const l = lineLoad(3000, 230, 1);
    expect(l.amps).toBeCloseTo(13.04, 1);
    expect(l.section).toBe(2.5);
  });
});

describe('cavi', () => {
  it('lunghezze standard', () => {
    expect(standardLength(0.3)).toBe(0.5);
    expect(standardLength(4)).toBe(5);
    expect(standardLength(11)).toBe(15);
    expect(standardLength(120)).toBe(125);
    expect(runLength({ x: 0, y: 0 }, { x: 3, y: 4 }, 1, { slackM: 0, slackPct: 0 })).toBe(8);
  });
  it('calcola tratte dalla scena', () => {
    const p = createProject();
    const s = p.scenes[0];
    addItem(s, getItem('vox-lead')!, 0, 4);
    const { object: sb } = addItem(s, getItem('stagebox-32')!, -4, 1);
    s.stageboxes.push(createStagebox('SB', 32, 8, { objectId: sb.id }));
    s.channels[0].patch = { stageboxId: s.stageboxes[0].id, port: 1 };
    const runs = computeCables(s);
    const vox = runs.find((r) => r.from === 'Lead Vx')!;
    expect(vox.estimated).toBe(false);
    expect(vox.length).toBeGreaterThan(7);
    expect(vox.standard).toBeGreaterThanOrEqual(vox.length);
    expect(summarizeCables(runs).length).toBeGreaterThan(0);
  });
});

describe('controlli di patch', () => {
  it('rileva conflitti', () => {
    const p = createProject();
    const s = p.scenes[0];
    s.stageboxes.push(createStagebox('SB', 8, 4));
    const b = s.stageboxes[0].id;
    addItem(s, getItem('vox-lead')!, 0, 4);
    addItem(s, getItem('mic-r121')!, 1, 4);
    addItem(s, getItem('mic-km184')!, 2, 4);
    s.channels[0].patch = { stageboxId: b, port: 1 };
    s.channels[1].patch = { stageboxId: b, port: 1 };
    s.channels[1].phantom = true; // ribbon!
    s.channels[2].patch = { stageboxId: b, port: 12 };
    s.channels[2].phantom = false; // condenser senza 48V
    s.channels.push({
      ...s.channels[0],
      id: 'x',
      name: 'Questo nome è troppo lungo',
      mic: '',
      source: '',
      objectId: 'ghost',
      patch: { stageboxId: 'nope', port: 1 },
    });
    s.outputs.push(createOutput('wedge', { name: 'Mix 9' }));
    const issues = runChecks(p, s);
    const codes = new Set(issues.map((i) => i.code));
    for (const c of [
      'portDup',
      'p48Ribbon',
      'p48Missing',
      'portRange',
      'noMic',
      'orphan',
      'boxMissing',
      'scribble',
      'mixNoListener',
      'mixEmpty',
    ])
      expect(codes.has(c), c).toBe(true);
    const n = countBySeverity(issues);
    expect(n.error).toBeGreaterThan(0);
    expect(issues[0].severity).toBe('error');
  });
  it('troppi canali per la console', () => {
    const p = createProject();
    p.settings.consoleModel = 'xr18';
    const s = p.scenes[0];
    for (let i = 0; i < 2; i++) addItem(s, getItem('drumkit-5')!, i, 1);
    expect(runChecks(p, s).some((i) => i.code === 'tooManyChannels')).toBe(true);
  });
});

describe('BOM', () => {
  it('raggruppa elementi uguali e include microfoni/cavi', () => {
    const p = createProject();
    const s = p.scenes[0];
    addItem(s, getItem('wedge-12')!, 0, 5);
    addItem(s, getItem('wedge-12')!, 2, 5);
    addItem(s, getItem('vox-lead')!, 0, 4);
    const bom = computeBom(p, s, 'it');
    const w = bom.find((l) => l.name.startsWith('Spia 12'));
    expect(w?.qty).toBe(2);
    expect(bom.some((l) => l.category === 'mics' && l.name === 'SM58')).toBe(true);
  });
});
