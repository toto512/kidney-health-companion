import { describe, expect, it } from 'vitest';
import { codeProblem, newPasswordKey, passwordProblem } from './authErrors';

describe('passwordProblem', () => {
  it('same password', () => {
    expect(passwordProblem({ status: 422, code: 'same_password', message: 'New password should be different from the old password.' })).toBe('same');
    expect(passwordProblem({ message: 'New password should be different from the old password.' })).toBe('same');
  });
  it('weak and short', () => {
    expect(passwordProblem({ status: 422, code: 'weak_password', message: 'Password is known to be weak and easy to guess' })).toBe('weak');
    expect(passwordProblem({ status: 422, message: 'Password should be at least 12 characters.' })).toBe('short');
  });
  it('mfa, session, limit, network', () => {
    expect(passwordProblem({ status: 401, code: 'insufficient_aal', message: 'AAL2 session is required' })).toBe('aal');
    expect(passwordProblem({ status: 401, code: 'session_not_found' })).toBe('expired');
    expect(passwordProblem({ status: 429 })).toBe('limit');
    expect(passwordProblem({ status: 0, message: 'Failed to fetch' })).toBe('network');
    expect(passwordProblem({ message: 'Failed to fetch' })).toBe('network');
  });
  it('unknown falls back to the generic key', () => {
    expect(newPasswordKey[passwordProblem({ status: 500, message: 'boom' })]).toBe('newpw.err');
  });
});

describe('codeProblem', () => {
  it('maps', () => {
    expect(codeProblem({ status: 403, code: 'otp_expired' })).toBe('bad');
    expect(codeProblem({ status: 429 })).toBe('limit');
    expect(codeProblem({ status: 0 })).toBe('network');
  });
});

describe('sendProblem', () => {
  it('maps limit, network and other', async () => {
    const { sendProblem } = await import('./authErrors');
    expect(sendProblem({ status: 429 })).toBe('limit');
    expect(sendProblem({ status: 0 })).toBe('network');
    expect(sendProblem({ status: 500, message: 'smtp' })).toBe('send');
  });
});
