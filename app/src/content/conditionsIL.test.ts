import { describe, expect, it } from 'vitest';
import { IL_FACTS } from './conditionsIL';

describe('Israel condition text', () => {
  const all = Object.values(IL_FACTS).flat();
  it('only links to Ministry of Health pages over https', () => {
    for (const f of all) expect(f.url).toMatch(/^https:\/\/me\.health\.gov\.il\//);
  });
  it('Hebrew quotes are Hebrew, English quotes are English and come from the /en/ page', () => {
    for (const f of all) {
      if (f.lang === 'he') { expect(f.quote).toMatch(/[֐-׿]/); expect(f.url).not.toContain('/en/'); }
      else { expect(f.quote).not.toMatch(/[֐-׿]/); expect(f.url).toContain('/en/'); }
    }
  });
  it('has no entry for conditions without a Ministry page', () => {
    expect(IL_FACTS.ckd).toBeUndefined();
    expect(IL_FACTS.gout).toBeUndefined();
  });
});
