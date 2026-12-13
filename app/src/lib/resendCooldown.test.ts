import { describe, expect, it } from 'vitest';
import { RESEND_SECONDS, secondsLeft } from './resendCooldown';

describe('secondsLeft', () => {
  it('counts down and rounds up', () => {
    expect(secondsLeft(0, RESEND_SECONDS * 1000)).toBe(60);
    expect(secondsLeft(500, RESEND_SECONDS * 1000)).toBe(60);
    expect(secondsLeft(59_001, 60_000)).toBe(1);
  });
  it('is 0 once the time has passed', () => {
    expect(secondsLeft(60_000, 60_000)).toBe(0);
    expect(secondsLeft(90_000, 60_000)).toBe(0);
  });
});
