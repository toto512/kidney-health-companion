import { describe, expect, it } from 'vitest';
import { checkPassword, emailLooksValid, PASSWORD_MIN } from './passwordRules';
import { DICTS } from '../i18n/strings';

describe('checkPassword', () => {
  it('requires 12 characters and nothing else', () => {
    expect(PASSWORD_MIN).toBe(12);
    expect(checkPassword('')).toEqual({ ok: false, length: 0, missing: 12 });
    expect(checkPassword('abcdefghi')).toEqual({ ok: false, length: 9, missing: 3 });
    expect(checkPassword('a'.repeat(11)).ok).toBe(false);
    expect(checkPassword('a'.repeat(12))).toEqual({ ok: true, length: 12, missing: 0 });
    expect(checkPassword('aaaaaaaaaaaa').ok).toBe(true);
    expect(checkPassword('a'.repeat(40)).missing).toBe(0);
  });
});

describe('emailLooksValid', () => {
  it('accepts normal addresses and trims spaces', () => {
    expect(emailLooksValid('name@example.com')).toBe(true);
    expect(emailLooksValid('  name@example.com ')).toBe(true);
  });
  it('rejects obvious mistakes', () => {
    for (const bad of ['', 'name', 'name@', 'name@example', 'name@@example.com', 'na me@example.com', '@example.com']) {
      expect(emailLooksValid(bad)).toBe(false);
    }
  });
});

describe('password hint strings', () => {
  const keys = ['pw.short', 'pw.shortOne', 'pw.ok', 'auth.emailHint'] as const;
  it('exist in every language, and the counts keep their placeholders', () => {
    for (const lang of ['en', 'fr', 'es', 'he'] as const) {
      for (const k of keys) expect(DICTS[lang][k as never], `${lang} ${k}`).toBeTruthy();
      expect(DICTS[lang]['pw.short' as never]).toContain('{more}');
      expect(DICTS[lang]['pw.short' as never]).toContain('{have}');
      expect(DICTS[lang]['pw.short' as never]).toContain('{min}');
    }
  });
});
