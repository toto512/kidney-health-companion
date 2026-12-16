import { describe, expect, it } from 'vitest';
import { MORE_STATIONS, MUSIC, MUSIC_SOURCES, trackUrl } from './freeMusic';

describe('free music list', () => {
  const all = [...MUSIC.gentle, ...MUSIC.lively];
  it('has unique ids and a recorded licence source for every track', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const t of all) { expect(MUSIC_SOURCES[t.item]?.licence).toBe('CC0 1.0 Universal'); expect(t.seconds).toBeGreaterThan(0); }
  });
  it('only plays from https archive.org downloads, with the file name encoded', () => {
    for (const t of all) {
      const u = trackUrl(t);
      expect(u.startsWith(`https://archive.org/download/${t.item}/`)).toBe(true);
      expect(u).not.toMatch(/\s/);
      expect(decodeURIComponent(u.split('/').slice(5).join('/'))).toBe(t.file);
    }
  });
  it('link-out stations are https and are never part of the player list', () => {
    for (const s of MORE_STATIONS) expect(s.url.startsWith('https://')).toBe(true);
    for (const t of all) expect(t.item).toMatch(/^(musopen-chopin|OpenGoldbergVariations)$/);
  });
});
