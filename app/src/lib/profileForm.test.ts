import { describe, expect, it } from 'vitest';
import { birthYears, heightCmOptions, joinDob, parseProfile, PROFILE_FIELD_ORDER, profileErrors, splitDob } from './profile';

const today = new Date('2026-12-20T00:00:00Z');
const base = { name: '', dob: '1950-03-27', sex: 'female', height: '170', weight: '70', country: 'CA' };

describe('profileErrors', () => {
  it('is empty for a valid form', () => { expect(profileErrors(base, today)).toEqual({}); });
  it('names every wrong field at once', () => {
    const e = profileErrors({ ...base, country: '', dob: '', sex: '', height: '', weight: '' }, today);
    expect(Object.keys(e).sort()).toEqual(['country', 'dob', 'height', 'sex', 'weight']);
  });
  it('parseProfile reports the first wrong field in screen order', () => {
    const r = parseProfile({ ...base, dob: '', sex: '' }, today);
    expect(PROFILE_FIELD_ORDER.indexOf('sex')).toBeLessThan(PROFILE_FIELD_ORDER.indexOf('dob'));
    expect(r).toEqual({ ok: false, error: 'Choose your sex at birth.' });
  });
});

describe('date of birth lists', () => {
  it('joins day, month and year', () => { expect(joinDob('1950', '3', '27')).toBe('1950-03-27'); });
  it('returns empty until all three are chosen', () => {
    expect(joinDob('', '3', '27')).toBe('');
    expect(joinDob('1950', '', '27')).toBe('');
    expect(joinDob('1950', '3', '')).toBe('');
  });
  it('pulls the day back in a shorter month and in a non leap year', () => {
    expect(joinDob('1951', '2', '31')).toBe('1951-02-28');
    expect(joinDob('1952', '2', '31')).toBe('1952-02-29');
    expect(joinDob('1950', '4', '31')).toBe('1950-04-30');
  });
  it('splits a saved date and a typed date for the lists', () => {
    expect(splitDob('1950-03-07', 'CA', today)).toEqual({ y: '1950', m: '3', d: '7' });
    expect(splitDob('27-03-1950', 'CA', today)).toEqual({ y: '1950', m: '3', d: '27' });
    expect(splitDob('nonsense', 'CA', today)).toEqual({ y: '', m: '', d: '' });
  });
  it('lists years from this year back to 1900', () => {
    const y = birthYears(today);
    expect(y[0]).toBe(2026); expect(y[y.length - 1]).toBe(1900);
  });
  it('a joined date always passes the profile check when it is in the past', () => {
    expect(profileErrors({ ...base, dob: joinDob('1950', '2', '31') }, today).dob).toBeUndefined();
  });
});

describe('height list', () => {
  it('runs 50 to 250 cm', () => { const o = heightCmOptions(''); expect(o[0]).toBe('50'); expect(o[o.length - 1]).toBe('250'); expect(o).toHaveLength(201); });
  it('keeps a saved value that has a decimal', () => { expect(heightCmOptions('168.5')).toContain('168.5'); });
  it('ignores a value outside the range', () => { expect(heightCmOptions('300')).toHaveLength(201); });
});
