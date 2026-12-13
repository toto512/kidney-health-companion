import { describe, expect, it } from 'vitest';
import { gateState, GATE_OFFLINE_AFTER_MS } from './authGate';

describe('gateState', () => {
  it('is ready when signed out and loaded (Sign in shows)', () => {
    expect(gateState(false, false, null, 0)).toBe('ready');
    expect(gateState(false, false, null, 999999)).toBe('ready');
  });
  it('is ready when signed in with a known level', () => {
    expect(gateState(false, true, 'aal1', 0)).toBe('ready');
  });
  it('connects first, then offers a retry, while the first check is pending', () => {
    expect(gateState(true, false, null, 0)).toBe('connecting');
    expect(gateState(true, false, null, GATE_OFFLINE_AFTER_MS)).toBe('offline');
  });
  it('never stays blank when signed in but the level cannot be read (offline)', () => {
    expect(gateState(false, true, null, 100)).toBe('connecting');
    expect(gateState(false, true, null, GATE_OFFLINE_AFTER_MS + 1)).toBe('offline');
  });
});
