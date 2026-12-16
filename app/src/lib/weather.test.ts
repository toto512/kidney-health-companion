import { beforeEach, describe, expect, it, vi } from 'vitest';
const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
    removeItem: async (k: string) => { store.delete(k); },
  },
}));
import { celsiusToFahrenheit, forecastUrl, loadEnabled, loadUnit, otherUnit, parseWeather, roundCoord, saveEnabled, saveUnit, showTemp, SKIES, skyFor } from './weather';
import { en } from '../i18n/strings/en';

describe('temperature', () => {
  it('converts and rounds', () => {
    expect(celsiusToFahrenheit(0)).toBe(32); expect(celsiusToFahrenheit(100)).toBe(212); expect(celsiusToFahrenheit(-40)).toBe(-40);
    expect(showTemp(21.4, 'C')).toBe('21°C'); expect(showTemp(21.4, 'F')).toBe('71°F'); expect(showTemp(-3.6, 'C')).toBe('-4°C');
  });
  it('never shows minus zero', () => { expect(showTemp(-0.3, 'C')).toBe('0°C'); expect(showTemp(-17.8, 'F')).toBe('0°F'); });
  it('flips the unit', () => { expect(otherUnit('C')).toBe('F'); expect(otherUnit('F')).toBe('C'); });
});

describe('request', () => {
  it('rounds the position to two decimals and asks only for what it shows', () => {
    expect(roundCoord(45.50169)).toBe(45.5); expect(roundCoord(-73.567253)).toBe(-73.57);
    const u = forecastUrl(45.50169, -73.567253);
    expect(u).toBe('https://api.open-meteo.com/v1/forecast?latitude=45.5&longitude=-73.57&current=temperature_2m,weather_code,is_day&timezone=auto');
    expect(u).not.toMatch(/45\.50169|73\.567/);
  });
  it('refuses an impossible position', () => { expect(() => forecastUrl(95, 0)).toThrow(); expect(() => forecastUrl(NaN, 0)).toThrow(); });
});

describe('answer', () => {
  it('groups WMO codes', () => {
    expect([0, 1, 2, 3, 45, 48, 51, 57, 61, 67, 71, 77, 80, 82, 85, 86, 95, 99].map(skyFor)).toEqual(
      ['clear', 'partly', 'partly', 'cloudy', 'fog', 'fog', 'drizzle', 'drizzle', 'rain', 'rain', 'snow', 'snow', 'showers', 'showers', 'snow', 'snow', 'storm', 'storm']);
    expect(skyFor(1234)).toBe('cloudy');
  });
  it('reads a good answer', () => { expect(parseWeather({ current: { temperature_2m: -3.2, weather_code: 71, is_day: 1 } })).toEqual({ tempC: -3.2, sky: 'snow', isDay: true }); });
  it('rejects bad answers', () => {
    for (const j of [null, {}, { current: {} }, { current: { temperature_2m: '5' } }, { current: { temperature_2m: NaN } }, { current: { temperature_2m: 400 } }]) expect(parseWeather(j)).toBeNull();
  });
  it('has words for every sky', () => { for (const s of SKIES) expect(en[`weather.sky.${s}` as keyof typeof en]).toBeTruthy(); });
});

describe('storage', () => {
  beforeEach(() => store.clear());
  it('defaults to Celsius and remembers the choice', async () => {
    expect(await loadUnit()).toBe('C'); await saveUnit('F'); expect(await loadUnit()).toBe('F');
    store.set('weather.unit.v1', 'junk'); expect(await loadUnit()).toBe('C');
  });
  it('remembers only on and off, never a place', async () => {
    expect(await loadEnabled()).toBe(false); await saveEnabled(true); expect(await loadEnabled()).toBe(true); await saveEnabled(false); expect(await loadEnabled()).toBe(false);
    await saveUnit('F'); await saveEnabled(true); expect([...store.keys()].sort()).toEqual(['weather.enabled.v1', 'weather.unit.v1']);
  });
});
