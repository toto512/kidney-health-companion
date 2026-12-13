import { describe, expect, it } from 'vitest';
import { isRecoveryActive, setRecoveryActive } from './recoveryFlag';

describe('recovery flag', () => {
  it('survives until it is cleared, independent of any component', () => {
    expect(isRecoveryActive()).toBe(false);
    setRecoveryActive(true);
    expect(isRecoveryActive()).toBe(true);
    setRecoveryActive(false);
    expect(isRecoveryActive()).toBe(false);
  });
});
