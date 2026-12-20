import { beforeEach, describe, expect, it, vi } from 'vitest';
const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
    removeItem: async (k: string) => { store.delete(k); },
  },
}));
import { clearCards, DEFAULT_CARDS, hiddenCards, loadCards, normalizeCards, parseCards, saveCards, toggleCard, TODAY_CARDS } from './todayCards';

beforeEach(() => store.clear());

describe('today cards', () => {
  it('the default is short and only uses known cards', () => {
    expect(DEFAULT_CARDS.length).toBeLessThan(TODAY_CARDS.length);
    expect(normalizeCards(DEFAULT_CARDS)).toEqual(DEFAULT_CARDS);
  });
  it('normalize drops unknown ids and repeats and keeps the Today order', () => {
    expect(normalizeCards(['bp', 'nope', 'mood', 'bp', 7])).toEqual(['mood', 'bp']);
  });
  it('emergency is never a choice', () => {
    expect((TODAY_CARDS as readonly string[]).includes('emergency')).toBe(false);
  });
  it('hidden is the rest, in order', () => {
    expect(hiddenCards(['mood', 'bp'])).toEqual(['weather', 'people', 'myday', 'salt', 'weight', 'conditions']);
    expect(hiddenCards([...TODAY_CARDS])).toEqual([]);
  });
  it('toggle adds and removes', () => {
    expect(toggleCard(['mood'], 'bp')).toEqual(['mood', 'bp']);
    expect(toggleCard(['mood', 'bp'], 'mood')).toEqual(['bp']);
  });
  it('parse: bad or missing data means the default (null); an empty list is a real choice', () => {
    expect(parseCards(null)).toBeNull();
    expect(parseCards('')).toBeNull();
    expect(parseCards('{oops')).toBeNull();
    expect(parseCards('{"a":1}')).toBeNull();
    expect(parseCards('[]')).toEqual([]);
    expect(parseCards('["salt","zzz"]')).toEqual(['salt']);
  });
  it('saves per account, loads, and clears', async () => {
    expect(await loadCards('a')).toBeNull();
    expect(await saveCards('a', ['bp', 'mood'])).toBe(true);
    expect(await loadCards('a')).toEqual(['mood', 'bp']);
    expect(await loadCards('b')).toBeNull();
    await clearCards('a');
    expect(await loadCards('a')).toBeNull();
  });
});
