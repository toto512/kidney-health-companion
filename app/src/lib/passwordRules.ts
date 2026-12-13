// Single source of truth for the new-password rule. The only rule is length (matches the app's existing check).
// The password itself is never stored or logged here: only its length is read.
export const PASSWORD_MIN = 12;

export type PasswordCheck = { ok: boolean; length: number; missing: number };

export function checkPassword(password: string): PasswordCheck {
  const length = password.length;
  const missing = Math.max(0, PASSWORD_MIN - length);
  return { ok: missing === 0, length, missing };
}

// Loose shape check only (something@something.something, no spaces). The server decides whether the address is real.
export function emailLooksValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
