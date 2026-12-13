import { describe, expect, it } from 'vitest';
import { isResetCodeShape, normalizeResetCode } from './resetCode';

describe('reset code', () => {
  it('accepts 6, 7 and 8 digits', () => {
    for (const c of ['123456', '1234567', '12345678']) expect(isResetCodeShape(c)).toBe(true);
  });
  it('rejects too short', () => expect(isResetCodeShape('12345')).toBe(false));
  it('drops spaces, hyphens and letters, and caps at 8 digits', () => {
    expect(normalizeResetCode(' 123 456-78 ')).toBe('12345678');
    expect(normalizeResetCode('12a34')).toBe('1234');
    expect(normalizeResetCode('123456789')).toBe('12345678');
  });
});
