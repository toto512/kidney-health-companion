// The reset email code length is a Supabase setting (6 to 8 digits). Accept any of them rather than tying the app to one value.
export const RESET_CODE_MIN = 6;
export const RESET_CODE_MAX = 8;

// Keeps digits only, so "123 456" or "123-456" pasted from the email works.
export const normalizeResetCode = (s: string) => s.replace(/\D/g, '').slice(0, RESET_CODE_MAX);

export const isResetCodeShape = (s: string) => {
  const n = normalizeResetCode(s).length;
  return n >= RESET_CODE_MIN && n <= RESET_CODE_MAX;
};
