// Pure rules for the country code wheel next to the phone number. No react-native imports so vitest can run it.
import { CALLING_CODES, MAIN_REGION } from '../content/callingCodes';

export type CodeEntry = { region: string; code: string; name: string };

export type CodeOrder = 'code' | 'name';

// Regions that have a code. 'code' (default): ascending by calling code as a number (1, 7, 20, 27, 30 ...), then by name.
// 'name': A to Z by the name shown (in the app language).
export function codeEntries(nameOf: (region: string) => string, locale?: string, order: CodeOrder = 'code'): CodeEntry[] {
  const byName = (a: CodeEntry, b: CodeEntry) => a.name.localeCompare(b.name, locale) || a.region.localeCompare(b.region);
  return Object.keys(CALLING_CODES)
    .map((region) => ({ region, code: CALLING_CODES[region], name: nameOf(region) }))
    .sort(order === 'name' ? byName : (a, b) => Number(a.code) - Number(b.code) || byName(a, b));
}

// Which region the wheel starts on: the profile country when it has a code, else Canada. The wheel always shows the choice, so a wrong start is visible.
export const defaultRegion = (profileCountry: string | null | undefined): string =>
  profileCountry && CALLING_CODES[profileCountry] ? profileCountry : 'CA';

// Italy, San Marino and Vatican City keep the leading 0 when dialled from abroad. Everywhere else a leading 0 is the national trunk prefix.
const KEEPS_ZERO = new Set(['IT', 'SM', 'VA']);
const E164 = /^\+[1-9][0-9]{6,14}$/;

// Joins the wheel's code and what was typed. A number typed with its own + wins over the wheel. null means invalid.
export function buildPhone(raw: string, region: string): string | null {
  const t = raw.trim();
  const code = CALLING_CODES[region];
  if (!t || !code || /[^0-9+\s().-]/.test(t)) return null;
  if (t.indexOf('+', 1) !== -1) return null;
  const digits = t.replace(/\D/g, '');
  if (t.startsWith('+')) { const e = `+${digits}`; return E164.test(e) ? e : null; }
  if (code === '1') {
    const n = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
    return n.length === 10 && /^[2-9]/.test(n) ? `+1${n}` : null;
  }
  const national = !KEEPS_ZERO.has(region) && digits.startsWith('0') ? digits.slice(1) : digits;
  const e = `+${code}${national}`;
  // Fewest national digits in any plan is 4 (for example Niue), so shorter input is a typo.
  return national.length >= 4 && E164.test(e) ? e : null;
}

// Splits a saved +number into a wheel region and the national digits, so editing shows the code on the wheel.
// Tries the longest code first (3 digits down to 1). Shared codes use the profile country when it shares the code, else the code's main region.
export function splitPhone(e164: string, profileCountry?: string | null): { region: string; national: string } | null {
  if (!/^\+[0-9]+$/.test(e164)) return null;
  const d = e164.slice(1);
  for (let len = 3; len >= 1; len--) {
    const code = d.slice(0, len);
    const main = MAIN_REGION[code];
    if (!main || !CALLING_CODES[main]) continue;
    const region = profileCountry && CALLING_CODES[profileCountry] === code ? profileCountry : main;
    return { region, national: d.slice(len) };
  }
  return null;
}

// What the wheel should show when a person types a code. null means no country uses it.
// Keeps the current region when it already has that code, then the profile country, then the code's main region.
export function regionForCode(code: string, current: string, profileCountry?: string | null): string | null {
  const c = code.replace(/\D/g, '');
  if (!c || !MAIN_REGION[c]) return null;
  if (CALLING_CODES[current] === c) return current;
  if (profileCountry && CALLING_CODES[profileCountry] === c) return profileCountry;
  return CALLING_CODES[MAIN_REGION[c]] === c ? MAIN_REGION[c] : null;
}
