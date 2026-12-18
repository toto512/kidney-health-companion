import { describe, expect, it } from 'vitest';
import { CALLING_CODES } from '../content/callingCodes';
import { WORLD_COUNTRIES } from '../content/countries';
import { validateContact } from './contactLogic';
import { buildPhone, codeEntries, defaultRegion, regionForCode, splitPhone } from './phoneCode';

describe('calling code data', () => {
  it('US and Canada are +1, other regions have their own code', () => {
    expect(CALLING_CODES.US).toBe('1'); expect(CALLING_CODES.CA).toBe('1');
    expect(CALLING_CODES.FR).toBe('33'); expect(CALLING_CODES.IL).toBe('972'); expect(CALLING_CODES.GB).toBe('44');
  });
  it('every region is a known country and codes are 1 to 3 digits', () => {
    const known = new Set(WORLD_COUNTRIES.map((c) => c.code));
    for (const [r, c] of Object.entries(CALLING_CODES)) { expect(known.has(r)).toBe(true); expect(c).toMatch(/^[1-9][0-9]{0,2}$/); }
  });
});

describe('codeEntries', () => {
  it('sorts ascending by calling code number by default', () => {
    const e = codeEntries((r) => r, 'en');
    const codes = e.map((x) => Number(x.code));
    expect([...codes].sort((a, b) => a - b)).toEqual(codes);
    expect(codes[0]).toBe(1);
    expect(e.findIndex((x) => x.code === '7')).toBeLessThan(e.findIndex((x) => x.code === '20'));
    expect(e.findIndex((x) => x.code === '44')).toBeLessThan(e.findIndex((x) => x.code === '212'));
  });
  it('sorts A to Z by the name shown', () => {
    const e = codeEntries((r) => (r === 'US' ? 'Zed' : r === 'CA' ? 'Alpha' : r), 'en', 'name');
    expect(e.findIndex((x) => x.region === 'CA')).toBeLessThan(e.findIndex((x) => x.region === 'US'));
    const names = e.map((x) => x.name);
    expect([...names].sort((a, b) => a.localeCompare(b, 'en'))).toEqual(names);
  });
});

describe('defaultRegion', () => {
  it('uses the profile country, else Canada', () => {
    expect(defaultRegion('FR')).toBe('FR'); expect(defaultRegion('US')).toBe('US');
    expect(defaultRegion(null)).toBe('CA'); expect(defaultRegion('ZZ')).toBe('CA');
  });
});

describe('buildPhone', () => {
  it('+1 numbers: 10 digits or 11 with a leading 1', () => {
    expect(buildPhone('613 555 0123', 'CA')).toBe('+16135550123');
    expect(buildPhone('1 (613) 555-0123', 'US')).toBe('+16135550123');
    expect(buildPhone('013 555 0123', 'CA')).toBeNull();
    expect(buildPhone('555 0123', 'CA')).toBeNull();
  });
  it('drops the trunk 0 but keeps it for Italy', () => {
    expect(buildPhone('07700 900123', 'GB')).toBe('+447700900123');
    expect(buildPhone('01 23 45 67 89', 'FR')).toBe('+33123456789');
    expect(buildPhone('06 1234 5678', 'IT')).toBe('+390612345678');
  });
  it('a number typed with + wins over the wheel', () => {
    expect(buildPhone('+33 1 23 45 67 89', 'CA')).toBe('+33123456789');
  });
  it('rejects letters, stray plus, too short and too long', () => {
    expect(buildPhone('call', 'FR')).toBeNull();
    expect(buildPhone('12+3456789', 'FR')).toBeNull();
    expect(buildPhone('123', 'FR')).toBeNull();
    expect(buildPhone('1234567890123456', 'FR')).toBeNull();
    expect(buildPhone('', 'FR')).toBeNull();
  });
});

describe('splitPhone', () => {
  it('splits on the longest known code', () => {
    expect(splitPhone('+972501234567')).toEqual({ region: 'IL', national: '501234567' });
    expect(splitPhone('+33123456789')).toEqual({ region: 'FR', national: '123456789' });
  });
  it('+1 goes to the profile country when it shares the code, else the main region', () => {
    expect(splitPhone('+16135550123', 'CA')?.region).toBe('CA');
    expect(splitPhone('+16135550123', 'US')?.region).toBe('US');
    expect(splitPhone('+16135550123', 'FR')?.region).toBe('US');
  });
  it('round trips a saved number back to the same value', () => {
    for (const e of ['+16135550123', '+447700900123', '+972501234567', '+390612345678', '+33123456789']) {
      const s = splitPhone(e, null)!;
      expect(buildPhone(s.national, s.region)).toBe(e);
    }
  });
  it('rejects non numbers', () => { expect(splitPhone('abc')).toBeNull(); });
});

describe('validateContact with a wheel region', () => {
  it('uses the wheel region', () => {
    const r = validateContact({ name: 'Marie', relationship: 'friend', phone: '01 23 45 67 89', region: 'FR' }, 'CA');
    expect(r.ok && r.value.phone).toBe('+33123456789');
  });
  it('without a region keeps the old rule', () => {
    const r = validateContact({ name: 'Ann', relationship: 'friend', phone: '613 555 0123' }, 'CA');
    expect(r.ok && r.value.phone).toBe('+16135550123');
  });
});

describe('regionForCode', () => {
  it('finds the region for a typed code', () => {
    expect(regionForCode('33', 'CA')).toBe('FR');
    expect(regionForCode('972', 'CA')).toBe('IL');
    expect(regionForCode('+44', 'CA')).toBe('GB');
  });
  it('keeps the current region or the profile country when they share the code', () => {
    expect(regionForCode('1', 'US')).toBe('US');
    expect(regionForCode('1', 'FR', 'CA')).toBe('CA');
    expect(regionForCode('1', 'FR')).toBe('US');
  });
  it('null for a code nobody uses or nothing typed', () => {
    expect(regionForCode('999', 'CA')).toBeNull();
    expect(regionForCode('', 'CA')).toBeNull();
    expect(regionForCode('0', 'CA')).toBeNull();
  });
});
