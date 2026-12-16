import AsyncStorage from '@react-native-async-storage/async-storage';

// Weather on Today. The phone's own position is read only when the person taps, rounded to about 1 km,
// sent to Open-Meteo (free, no key) and thrown away. Nothing about the place is saved on the device or on any server.
// Only the Celsius or Fahrenheit choice is kept, on this device.
// Terms checked 2026-12-16 at https://open-meteo.com/en/terms ("Private or non-profit websites or apps that do not have subscriptions or advertising")
// and https://open-meteo.com/en/licence ("You must include a link next to any location Open-Meteo data are displayed").
export const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
export const ATTRIBUTION_URL = 'https://open-meteo.com/';
export const UNIT_KEY = 'weather.unit.v1';
export const ENABLED_KEY = 'weather.enabled.v1';

export type Unit = 'C' | 'F';
export const isUnit = (v: unknown): v is Unit => v === 'C' || v === 'F';
export const otherUnit = (u: Unit): Unit => (u === 'C' ? 'F' : 'C');

/** Whole degrees. Never "-0". */
export const celsiusToFahrenheit = (c: number): number => (c * 9) / 5 + 32;
export const showTemp = (c: number, unit: Unit): string => {
  const n = Math.round(unit === 'C' ? c : celsiusToFahrenheit(c));
  return `${n === 0 ? 0 : n}°${unit}`;
};

/** About 1 km. The provider never gets a more exact position than this. */
export const roundCoord = (n: number): number => Math.round(n * 100) / 100;
export const forecastUrl = (lat: number, lon: number): string => {
  const la = roundCoord(lat), lo = roundCoord(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) throw new Error('bad position');
  return `${WEATHER_URL}?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code,is_day&timezone=auto`;
};

// WMO weather codes (listed on https://open-meteo.com/en/docs) grouped into a few plain words.
export const SKIES = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'snow', 'showers', 'storm'] as const;
export type Sky = (typeof SKIES)[number];
export const SKY_ICON: Record<Sky, string> = { clear: '☀️', partly: '⛅', cloudy: '☁️', fog: '🌫️', drizzle: '🌦️', rain: '🌧️', snow: '❄️', showers: '🌦️', storm: '⛈️' };
export const skyFor = (code: number): Sky => {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 80 && code <= 82) return 'showers';
  if (code >= 95 && code <= 99) return 'storm';
  return 'cloudy';
};

export type Weather = { tempC: number; sky: Sky; isDay: boolean };
/** Reads the provider answer. Returns null for anything that is not a real temperature, so the card shows a calm error, not "NaN". */
export const parseWeather = (json: unknown): Weather | null => {
  const cur = (json as { current?: { temperature_2m?: unknown; weather_code?: unknown; is_day?: unknown } } | null)?.current;
  if (!cur || typeof cur.temperature_2m !== 'number' || !Number.isFinite(cur.temperature_2m)) return null;
  if (cur.temperature_2m < -90 || cur.temperature_2m > 60) return null;
  const code = typeof cur.weather_code === 'number' ? cur.weather_code : 3;
  return { tempC: cur.temperature_2m, sky: skyFor(code), isDay: cur.is_day !== 0 };
};

export async function fetchWeather(lat: number, lon: number, timeoutMs = 10000): Promise<Weather> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(forecastUrl(lat, lon), { signal: ctl.signal });
    if (!res.ok) throw new Error(`weather ${res.status}`);
    const w = parseWeather(await res.json());
    if (!w) throw new Error('weather unreadable');
    return w;
  } finally { clearTimeout(timer); }
}

// ---- device-only preferences ----
export async function loadUnit(): Promise<Unit> {
  try { const v = await AsyncStorage.getItem(UNIT_KEY); return isUnit(v) ? v : 'C'; } catch { return 'C'; }
}
export async function saveUnit(u: Unit): Promise<void> { try { await AsyncStorage.setItem(UNIT_KEY, u); } catch { /* the choice just is not remembered */ } }
/** True once the person has tapped "Show my weather" and allowed location. From then on the card refreshes by itself, only while permission stays granted. */
export async function loadEnabled(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(ENABLED_KEY)) === '1'; } catch { return false; }
}
export async function saveEnabled(on: boolean): Promise<void> {
  try { if (on) await AsyncStorage.setItem(ENABLED_KEY, '1'); else await AsyncStorage.removeItem(ENABLED_KEY); } catch { /* ignore */ }
}
