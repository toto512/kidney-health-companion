// Turns a Supabase auth error into a plain-language message key. Only status, code and message text are read,
// never the password. Unknown causes fall back to the caller's generic key.
import type { Key } from '@/i18n/strings/en';

export type AuthErr = { status?: number; code?: string; message?: string } | null | undefined;

const text = (e: AuthErr) => `${e?.code ?? ''} ${e?.message ?? ''}`;

const isNetwork = (e: AuthErr) => e?.status === 0 || e?.status === undefined && /fetch|network/i.test(text(e));

// Shared by the new-password and create-account screens.
export type PasswordProblem = 'same' | 'weak' | 'short' | 'aal' | 'expired' | 'limit' | 'network' | 'other';

export function passwordProblem(e: AuthErr): PasswordProblem {
  const m = text(e);
  if (/same_password|different from the old password/i.test(m)) return 'same';
  if (/weak_password|easy to guess|known to be weak|pwned/i.test(m)) return 'weak';
  if (/at least \d+ characters|too short|password.*(length|characters)/i.test(m)) return 'short';
  if (/insufficient_aal|AAL2/i.test(m)) return 'aal';
  if (/session_not_found|session missing|not.*authenticated|jwt|refresh_token/i.test(m) || e?.status === 401) return 'expired';
  if (e?.status === 429 || /rate.?limit/i.test(m)) return 'limit';
  if (isNetwork(e)) return 'network';
  return 'other';
}

export const newPasswordKey: Record<PasswordProblem, Key> = {
  same: 'newpw.errSame', weak: 'newpw.errWeak', short: 'newpw.errShort', aal: 'newpw.errAal',
  expired: 'newpw.errExpired', limit: 'auth.errTooMany', network: 'auth.errNetwork', other: 'newpw.err',
};

export const signUpKey: Record<PasswordProblem, Key> = {
  same: 'auth.errCreate', weak: 'newpw.errWeak', short: 'newpw.errShort', aal: 'auth.errCreate',
  expired: 'auth.errCreate', limit: 'auth.errTooMany', network: 'auth.errNetwork', other: 'auth.errCreate',
};

export type CodeProblem = 'bad' | 'limit' | 'network';
export function codeProblem(e: AuthErr): CodeProblem {
  if (e?.status === 429 || /rate.?limit/i.test(text(e))) return 'limit';
  if (isNetwork(e)) return 'network';
  return 'bad'; // otp_expired, invalid token, unknown email: all read "check the newest email"
}
export const codeKey: Record<CodeProblem, Key> = { bad: 'reset.badCode', limit: 'auth.errTooMany', network: 'auth.errNetwork' };

// Sending (or re-sending) an email: rate limit, no network, or anything else the mail server refused.
export type SendProblem = 'limit' | 'network' | 'send';
export function sendProblem(e: AuthErr): SendProblem {
  if (e?.status === 429 || /rate.?limit/i.test(text(e))) return 'limit';
  if (isNetwork(e)) return 'network';
  return 'send';
}
export const sendKey: Record<SendProblem, Key> = { limit: 'reset.errLimit', network: 'auth.errNetwork', send: 'reset.errSend' };
