// @ts-ignore node types are not installed in this Expo project; vitest runs on node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Language choice appears on My profile as well as on the Language tile, using the same picker data and setter.
describe('My profile language picker', () => {
  const src = readFileSync(new URL('../app/feature/profile.tsx', import.meta.url), 'utf8');
  const tile = readFileSync(new URL('../app/feature/language.tsx', import.meta.url), 'utf8');
  it('uses the shared LANGUAGES list and setLang', () => {
    expect(src).toContain("LANGUAGES.map((l) => ({ value: l.code, label: l.native }))");
    expect(src).toMatch(/setLang\(l\)/);
    expect(src).toContain("t('language.title')");
  });
  it('the Language tile screen still exists with the same setter', () => {
    expect(tile).toContain('setLang');
    expect(tile).toContain('LANGUAGES');
  });
});
