import { describe, expect, it } from 'vitest';
import { isTurnstileTestKey, testKeyInProduction } from './captchaKey';

describe('Turnstile test key guard', () => {
  it.each(['1x00000000000000000000AA', '2x00000000000000000000AB', '1x00000000000000000000BB', '2x00000000000000000000BB', '3x00000000000000000000FF'])('detects %s', (k) => {
    expect(isTurnstileTestKey(k)).toBe(true);
  });
  it('does not flag a real key', () => {
    expect(isTurnstileTestKey('0x4AAAAAAABkMYinukE8nzYS')).toBe(false);
    expect(isTurnstileTestKey('')).toBe(false);
  });
  it('blocks test keys in production only', () => {
    expect(testKeyInProduction('1x00000000000000000000AA', false)).toBe(true);
    expect(testKeyInProduction('1x00000000000000000000AA', true)).toBe(false);
    expect(testKeyInProduction('0x4AAAAAAABkMYinukE8nzYS', false)).toBe(false);
  });
});
