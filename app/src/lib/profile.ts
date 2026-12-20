import { WORLD_COUNTRIES } from '../content/countries';

// Health content and emergency numbers are verified only for these three. Every other country can be saved but gets no health content.
export type Country = 'CA' | 'US' | 'GB';
export const COUNTRIES: { code: Country; label: string }[] = [
  { code: 'CA', label: 'Canada' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
];
export const isSupported = (code: string | null | undefined): code is Country => code === 'CA' || code === 'US' || code === 'GB';
export const countryName = (code: string | null | undefined) => WORLD_COUNTRIES.find((c) => c.code === code)?.name ?? code ?? '';

export type Sex = 'female' | 'male' | 'other';
export const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Another sex at birth' },
];

export type ProfileInput = { name: string | null; dob: string; sex_at_birth: Sex; height_cm: number; weight_kg: number; country_code: string };
export type ProfileResult = { ok: true; value: ProfileInput } | { ok: false; error: string };

export type HeightUnit = 'cm' | 'ft';
export type WeightUnit = 'kg' | 'lb';

const CM_PER_INCH = 2.54;
const KG_PER_LB = 0.45359237;
const round1 = (n: number) => Math.round(n * 10) / 10;

// Accepts 1 to 3 digits with an optional single decimal digit. A comma is read as a decimal point.
const num = (s: string): number | null => {
  const t = s.trim().replace(',', '.');
  return /^\d{1,3}(\.\d)?$/.test(t) ? Number(t) : null;
};
const inRange = (n: number | null, min: number, max: number) => (n !== null && n >= min && n <= max ? n : null);

// Conversions are stored as canonical cm and kg, rounded to 1 decimal.
export const feetInchesToCm = (ft: number, inch: number) => round1((ft * 12 + inch) * CM_PER_INCH);
export const cmToFeetInches = (cm: number) => {
  const total = Math.round(cm / CM_PER_INCH);
  return { ft: Math.floor(total / 12), inch: total % 12 };
};
export const lbToKg = (lb: number) => round1(lb * KG_PER_LB);
export const kgToLb = (kg: number) => round1(kg / KG_PER_LB);

// Metric text. Accepts 168, 168cm, 168 cm, 1.68, 1,68, 1.68m, 1.68 m and 1m68. A bare number with a decimal point below 3 is metres (1.68 = 168 cm).
export function parseMetricText(s: string): number | null {
  const t = s.trim().toLowerCase().replace(',', '.');
  const mm = /^(\d)\s*m\s*(\d{1,2})$/.exec(t);
  if (mm) return inRange(round1(Number(mm[1]) * 100 + Number(mm[2])), 50, 250);
  const m = /^(\d{1,3}(?:\.\d{1,2})?)\s*(cm|m)?$/.exec(t);
  if (!m) return null;
  const v = Number(m[1]);
  const metres = m[2] === 'm' || (!m[2] && m[1].includes('.') && v < 3);
  return inRange(round1(metres ? v * 100 : v), 50, 250);
}
// Imperial text. Accepts 5, 5', 5'3, 5'3", 5 ft 3 in, 5 feet 3 inches, 5ft3 and 5.3. After a dot the digits are INCHES, not a decimal: 5.3 is 5 ft 3 in, 5.10 is 5 ft 10 in.
export function parseFeetText(s: string): number | null {
  const t = s.trim().toLowerCase().replace(/[\u2019\u2032]/g, "'").replace(/[\u201d\u2033]/g, '"').replace("''", '"').replace(',', '.');
  const dot = /^(\d)\.(\d{1,2})$/.exec(t);
  const ftin = /^(\d)\s*(?:'|ft|feet|foot)\s*(?:(\d{1,2})\s*(?:"|in|inch|inches)?)?$/.exec(t) ?? /^(\d)\s+(\d{1,2})\s*(?:"|in|inch|inches)?$/.exec(t) ?? /^(\d)$/.exec(t);
  const m = dot ?? ftin;
  if (!m) return null;
  const i = m[2] === undefined ? 0 : Number(m[2]);
  if (i > 11) return null;
  return inRange(feetInchesToCm(Number(m[1]), i), 50, 250);
}

// Returns canonical cm, or null when the entry is not understood or is outside 50 to 250 cm after conversion.
// In feet mode the whole entry goes in `ft` (inch left empty). Separate feet and inch boxes still work.
export function parseHeightCm(unit: HeightUnit, cm: string, ft: string, inch: string): number | null {
  if (unit === 'cm') return parseMetricText(cm);
  if (inch.trim() === '') return parseFeetText(ft);
  const f = ft.trim(), i = inch.trim();
  if (!/^\d$/.test(f) || !/^\d{1,2}$/.test(i) || Number(i) > 11) return null;
  return inRange(feetInchesToCm(Number(f), Number(i)), 50, 250);
}

// Date of birth text. Accepts YYYY-MM-DD (also YYYY/M/D), DD-MM-YYYY and MM-DD-YYYY, separators - / . or space, one or two digits for day and month.
// When both first numbers are 12 or less and differ, the order is day first in every country (James's decision 2026-12-18: 03-04-2000 is 3 April 2000, also for Canada and the US).
// The screen shows the date it understood in words so a wrong reading is seen before saving.
export function parseDobText(s: string, country: string | null | undefined, today: Date): { iso: string; ambiguous: boolean } | null {
  const m = /^(\d{1,4})[-/. ]+(\d{1,2})[-/. ]+(\d{1,4})$/.exec(s.trim());
  if (!m) return null;
  let y: number, mo: number, d: number, ambiguous = false;
  if (m[1].length === 4 && m[3].length <= 2) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if (m[3].length === 4 && m[1].length <= 2) {
    const a = +m[1], b = +m[2];
    y = +m[3];
    if (a > 12) { d = a; mo = b; }
    else if (b > 12) { mo = a; d = b; }
    else { ambiguous = a !== b; d = a; mo = b; }
  } else return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < 1900 || dt.getTime() > today.getTime()) return null;
  return { iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ambiguous };
}
// Returns canonical kg, or null when the entry is not a number or is outside 20 to 400 kg after conversion.
export function parseWeightKg(unit: WeightUnit, value: string): number | null {
  const n = num(value);
  return inRange(n === null ? null : unit === 'kg' ? n : lbToKg(n), 20, 400);
}

// A saved profile is complete when every required field is present. Name is the only optional field.
export const isProfileComplete = (p: { country_code?: string | null; dob?: string | null; sex_at_birth?: string | null; height_cm?: number | null; weight_kg?: number | null } | null | undefined) =>
  !!p && !!p.country_code && !!p.dob && !!p.sex_at_birth && p.height_cm != null && p.weight_kg != null;

export type ProfileForm = { name: string; dob: string; sex: string; height: string; heightFt?: string; heightIn?: string; heightUnit?: HeightUnit; weight: string; weightUnit?: WeightUnit; country: string };
export type ProfileField = 'country' | 'name' | 'dob' | 'sex' | 'height' | 'weight';
// Field order on the screen, so "first problem" and "first highlighted field" are the same one.
export const PROFILE_FIELD_ORDER: ProfileField[] = ['country', 'name', 'sex', 'dob', 'height', 'weight'];

// One message per field that is wrong (the messages are English keys, translated by trError). Empty object means the form is valid.
export function profileErrors(f: ProfileForm, today: Date): Partial<Record<ProfileField, string>> {
  const e: Partial<Record<ProfileField, string>> = {};
  if (!f.country || !WORLD_COUNTRIES.some((c) => c.code === f.country)) e.country = 'Choose your country.';
  if (f.name.trim().length > 80) e.name = 'Name is too long.';
  if (!parseDobText(f.dob, f.country, today)) e.dob = 'Enter your date of birth as a real past date, for example 1950-03-27 or 27-03-1950.';
  if (!SEX_OPTIONS.some((o) => o.value === f.sex)) e.sex = 'Choose your sex at birth.';
  const hu = f.heightUnit ?? 'cm', wu = f.weightUnit ?? 'kg';
  if (parseHeightCm(hu, f.height, f.heightFt ?? '', f.heightIn ?? '') === null) e.height = hu === 'cm' ? 'Enter your height in cm, from 50 to 250. For example 168, 168 cm or 1.68.' : 'Enter your height as feet and inches, for example 5 ft 3 in, 5\'3 or 5.3. The total must be between 1 ft 8 in and 8 ft 2 in.';
  if (parseWeightKg(wu, f.weight) === null) e.weight = wu === 'kg' ? 'Enter your weight in kg, from 20 to 400.' : 'Enter your weight in lb, from 45 to 880.';
  return e;
}

// `today` is injected so the check is testable. Date format is YYYY-MM-DD.
export function parseProfile(f: ProfileForm, today: Date): ProfileResult {
  const errors = profileErrors(f, today);
  const first = PROFILE_FIELD_ORDER.find((k) => errors[k]);
  if (first) return { ok: false, error: errors[first] as string };
  const hu = f.heightUnit ?? 'cm', wu = f.weightUnit ?? 'kg';
  const h = parseHeightCm(hu, f.height, f.heightFt ?? '', f.heightIn ?? '') as number;
  const w = parseWeightKg(wu, f.weight) as number;
  const d = (parseDobText(f.dob, f.country, today) as { iso: string }).iso;
  return { ok: true, value: { name: f.name.trim() || null, dob: d, sex_at_birth: f.sex as Sex, height_cm: h, weight_kg: w, country_code: f.country } };
}

// Dropdown helpers. Date of birth is chosen as day, month and year; the form still keeps one text value (YYYY-MM-DD) so typing stays a fallback.
export const MIN_BIRTH_YEAR = 1900;
export const birthYears = (today: Date): number[] => Array.from({ length: today.getUTCFullYear() - MIN_BIRTH_YEAR + 1 }, (_, i) => today.getUTCFullYear() - i);
export const splitDob = (text: string, country: string | null | undefined, today: Date): { y: string; m: string; d: string } => {
  const p = parseDobText(text, country, today);
  if (!p) return { y: '', m: '', d: '' };
  const [y, m, d] = p.iso.split('-');
  return { y, m: String(Number(m)), d: String(Number(d)) };
};
// All three chosen gives YYYY-MM-DD, with the day pulled back to the last day of a shorter month. Anything missing gives ''.
export const joinDob = (y: string, m: string, d: string): string => {
  if (!y || !m || !d) return '';
  const last = new Date(Date.UTC(Number(y), Number(m), 0)).getUTCDate();
  return `${y}-${m.padStart(2, '0')}-${String(Math.min(Number(d), last)).padStart(2, '0')}`;
};
// Height lists: whole cm (the saved value, if it has a decimal, is added so it still shows), and feet 1 to 8 with inches 0 to 11.
export const HEIGHT_CM_RANGE = { min: 50, max: 250 } as const;
export const heightCmOptions = (current: string): string[] => {
  const base = Array.from({ length: HEIGHT_CM_RANGE.max - HEIGHT_CM_RANGE.min + 1 }, (_, i) => String(HEIGHT_CM_RANGE.min + i));
  const n = Number(current);
  if (current && Number.isFinite(n) && n >= HEIGHT_CM_RANGE.min && n <= HEIGHT_CM_RANGE.max && !base.includes(String(n))) base.push(String(n));
  return base.sort((a, b) => Number(a) - Number(b));
};
