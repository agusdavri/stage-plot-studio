import { describe, it, expect } from 'vitest';
import { SCHEMA_VERSION } from '../../src/model/schema';
describe('smoke', () => {
  it('schema version', () => expect(SCHEMA_VERSION).toBe(1));
});
