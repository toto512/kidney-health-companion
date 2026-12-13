import { describe, expect, it } from 'vitest';
import { canAddMore, displayPhone, MAX_CONTACTS, MAX_NUMBERS, normalizePhone, phoneKindLabel, phonesOf, relationshipLabel, telHref, validateContact } from './contactLogic';

describe('normalizePhone', () => {
  it('CA and US 10 digits and 11 digits with 1', () => {
    expect(normalizePhone('(613) 555-0123', 'CA')).toBe('+16135550123');
    expect(normalizePhone('1 613 555 0123', 'US')).toBe('+16135550123');
  });
  it('rejects NANP numbers with a leading 0 or 1 area code', () => {
    expect(normalizePhone('013 555 0123', 'CA')).toBeNull();
    expect(normalizePhone('6135550', 'CA')).toBeNull();
  });
  it('GB drops the trunk 0', () => { expect(normalizePhone('07700 900123', 'GB')).toBe('+447700900123'); });
  it('keeps an explicit +country for any profile country', () => {
    expect(normalizePhone('+33 1 23 45 67 89', 'CA')).toBe('+33123456789');
    expect(normalizePhone('+33 1 23 45 67 89', null)).toBe('+33123456789');
  });
  it('does not guess a country code', () => {
    expect(normalizePhone('0123456789', 'FR')).toBeNull();
    expect(normalizePhone('6135550123', null)).toBeNull();
  });
  it('rejects letters, a stray plus and too-short numbers', () => {
    expect(normalizePhone('call me', 'CA')).toBeNull();
    expect(normalizePhone('613+5550123', 'CA')).toBeNull();
    expect(normalizePhone('+123', 'CA')).toBeNull();
    expect(normalizePhone('+0123456789', 'CA')).toBeNull();
    expect(normalizePhone('', 'CA')).toBeNull();
  });
});

describe('validateContact', () => {
  it('accepts and trims', () => {
    const r = validateContact({ name: '  Test   Person ', relationship: 'child', phone: '613-555-0123' }, 'CA');
    expect(r).toEqual({ ok: true, value: { name: 'Test Person', relationship: 'child', phone: '+16135550123', kind: 'mobile', more: [] } });
  });
  it('rejects empty or long name, unknown relationship, bad phone', () => {
    expect(validateContact({ name: ' ', relationship: 'child', phone: '+16135550123' }, 'CA').ok).toBe(false);
    expect(validateContact({ name: 'x'.repeat(61), relationship: 'child', phone: '+16135550123' }, 'CA').ok).toBe(false);
    expect(validateContact({ name: 'A', relationship: 'boss', phone: '+16135550123' }, 'CA').ok).toBe(false);
    expect(validateContact({ name: 'A', relationship: 'doctor', phone: 'abc' }, 'CA').ok).toBe(false);
  });
});

describe('display and limits', () => {
  it('groups NANP, leaves others', () => {
    expect(displayPhone('+16135550123')).toBe('+1 (613) 555-0123');
    expect(displayPhone('+447700900123')).toBe('+447700900123');
  });
  it('tel href only for valid numbers', () => {
    expect(telHref('+16135550123')).toBe('tel:+16135550123');
    expect(telHref('6135550123')).toBeNull();
  });
  it('limit is 5', () => { expect(MAX_CONTACTS).toBe(5); expect(canAddMore(4)).toBe(true); expect(canAddMore(5)).toBe(false); });
  it('labels', () => { expect(relationshipLabel('nurse')).toBe('Nurse'); expect(relationshipLabel('zzz')).toBe('Someone else'); });
});

describe('11 digit North American number typed with the +1 wheel', () => {
  it('does not double the leading 1', () => {
    expect(validateContact({ name: 'Test', relationship: 'friend', phone: '1 514 555 0123', region: 'CA' }, 'CA'))
      .toEqual({ ok: true, value: { name: 'Test', relationship: 'friend', phone: '+15145550123', kind: 'mobile', more: [] } });
    expect(telHref('+15145550123')).toBe('tel:+15145550123');
  });
});

describe('several numbers per person', () => {
  const base = { name: 'Test', relationship: 'child', phone: '613 555 0100', region: 'CA' };
  it('keeps the first number and kind, and the others in order', () => {
    const r = validateContact({ ...base, kind: 'home', more: [{ kind: 'business', phone: '613 555 0101', region: 'CA' }, { kind: 'mobile', phone: '7700 900123', region: 'GB' }] }, 'CA');
    expect(r).toEqual({ ok: true, value: { name: 'Test', relationship: 'child', phone: '+16135550100', kind: 'home', more: [{ kind: 'business', phone: '+16135550101' }, { kind: 'mobile', phone: '+447700900123' }] } });
  });
  it('a missing kind on the first number is Mobile', () => {
    const r = validateContact(base, 'CA');
    expect(r.ok && r.value.kind).toBe('mobile');
  });
  it('rejects an unknown kind, a bad extra number and the same number twice', () => {
    expect(validateContact({ ...base, kind: 'work' }, 'CA')).toEqual({ ok: false, error: 'Choose Mobile, Home or Business for each number.' });
    expect(validateContact({ ...base, more: [{ kind: 'home', phone: 'abc', region: 'CA' }] }, 'CA').ok).toBe(false);
    expect(validateContact({ ...base, more: [{ kind: 'home', phone: '(613) 555-0100', region: 'CA' }] }, 'CA')).toEqual({ ok: false, error: 'The same number is listed twice. Remove one.' });
  });
  it('allows 5 numbers and refuses 6', () => {
    const more = (n: number) => Array.from({ length: n }, (_, i) => ({ kind: 'home', phone: `613 555 010${i + 1}`, region: 'CA' }));
    expect(MAX_NUMBERS).toBe(5);
    expect(validateContact({ ...base, more: more(4) }, 'CA').ok).toBe(true);
    expect(validateContact({ ...base, more: more(5) }, 'CA')).toEqual({ ok: false, error: 'You can save up to 5 numbers for one person.' });
  });
  it('labels', () => { expect(phoneKindLabel('home')).toBe('Home'); expect(phoneKindLabel('business')).toBe('Business'); expect(phoneKindLabel('zzz')).toBe('Mobile'); });
});

describe('phonesOf (reading saved rows)', () => {
  it('an older single number is Mobile', () => {
    expect(phonesOf({ phone: '+16135550100' })).toEqual([{ kind: 'mobile', phone: '+16135550100' }]);
    expect(phonesOf({ phone: '+16135550100', phone_kind: null, more_phones: null })).toEqual([{ kind: 'mobile', phone: '+16135550100' }]);
  });
  it('first number then the extras', () => {
    expect(phonesOf({ phone: '+16135550100', phone_kind: 'home', more_phones: [{ kind: 'business', phone: '+16135550101' }] }))
      .toEqual([{ kind: 'home', phone: '+16135550100' }, { kind: 'business', phone: '+16135550101' }]);
  });
  it('drops bad entries and unknown kinds become Mobile', () => {
    expect(phonesOf({ phone: '+16135550100', phone_kind: 'work', more_phones: [{ kind: 'home', phone: 'nope' }, 'x', { kind: 'zzz', phone: '+16135550102' }] }))
      .toEqual([{ kind: 'mobile', phone: '+16135550100' }, { kind: 'mobile', phone: '+16135550102' }]);
  });
  it('reads a device copy that already has a phones list, and never more than 5', () => {
    const copy = { phones: Array.from({ length: 7 }, (_, i) => ({ kind: 'home', phone: `+1613555010${i}` })) };
    expect(phonesOf(copy)).toHaveLength(5);
    expect(phonesOf({ phones: [] })).toEqual([]);
  });
});
