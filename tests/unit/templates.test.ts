import { describe, it, expect } from 'vitest';
import { TEMPLATES, buildExampleProject, buildStressScene } from '../../src/templates/projects';
import { parseProject } from '../../src/model/migrate';
import { runChecks, countBySeverity } from '../../src/calc/checks';
import { decodeAny, encodeSpstudio } from '../../src/io/spstudio';

describe('template e progetto d’esempio', () => {
  it('esistono 6 template', () => expect(TEMPLATES).toHaveLength(6));
  for (const tpl of TEMPLATES)
    it(`template ${tpl.id} valido, senza errori di patch, round-trip`, () => {
      const p = tpl.build();
      expect(() => parseProject(structuredClone(p))).not.toThrow();
      for (const s of p.scenes) expect(countBySeverity(runChecks(p, s)).error, `${tpl.id}/${s.name}`).toBe(0);
      expect(decodeAny(encodeSpstudio(p))).toEqual(p);
    });
  it('progetto d’esempio ricco e valido', () => {
    const p = buildExampleProject();
    const s = p.scenes[0];
    expect(s.objects.length).toBeGreaterThan(40);
    expect(s.channels.length).toBeGreaterThan(20);
    expect(s.outputs.length).toBeGreaterThanOrEqual(6);
    expect(s.outputs.every((o) => o.patch.port > 0)).toBe(true);
    expect(countBySeverity(runChecks(p, s)).error).toBe(0);
  });
  it('scena da 160 oggetti', () => {
    const p = buildStressScene(160);
    expect(p.scenes[0].objects).toHaveLength(160);
  });
});
