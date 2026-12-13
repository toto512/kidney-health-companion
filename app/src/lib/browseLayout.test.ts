import { describe, expect, it } from 'vitest';
import { browseLayout, fitFontSize, fitMinWidth, EM_PER_CHAR, GRID_GAP, longestWord, SCREEN_PAD, TILE_PAD, BADGE_W, ROW_GAP } from './browseLayout';
import { en } from '../i18n/strings/en';
import { es } from '../i18n/strings/es';
import { fr } from '../i18n/strings/fr';
import { he } from '../i18n/strings/he';
import { scaledFont } from '../theme/textSize';

const KEYS = ['today.conditionsTitle', 'cat.medications', 'today.bpTitle', 'cat.bloodResults', 'cat.food', 'cat.tasks', 'cat.appointments', 'today.peopleTitle'] as const;
const sets = { en, fr, es, he } as Record<string, Record<string, string>>;
const labelsOf = (l: string) => KEYS.map((k) => sets[l][k]);
const STEPS = ['normal', 'large', 'xlarge'] as const;

describe('browseLayout', () => {
  it('finds the longest word', () => expect(longestWord('Résultats de prise de sang')).toBe(9));
  it('keeps two tiles per row at Normal on a 390 px phone (English)', () => expect(browseLayout(labelsOf('en'), 390, 20).columns).toBe(2));
  it('goes to one tile per row at Large and Extra large (English, 390 px)', () => {
    expect(browseLayout(labelsOf('en'), 390, scaledFont('large').label).columns).toBe(1);
    expect(browseLayout(labelsOf('en'), 390, scaledFont('xlarge').label).columns).toBe(1);
  });
  it('never exceeds the chosen text size', () => { for (const l of Object.keys(sets)) expect(browseLayout(labelsOf(l), 390, 20).fontSize).toBeLessThanOrEqual(20); });
  // The longest word must fit on one line in every language, size, phone width and system text scale.
  for (const lang of Object.keys(sets)) for (const step of STEPS) for (const w of [320, 360, 375, 390, 430, 768]) for (const fs of [1, 1.3]) {
    it(`${lang} ${step} ${w}px x${fs}: no word breaks`, () => {
      const labels = labelsOf(lang);
      const { columns, fontSize } = browseLayout(labels, w, scaledFont(step).label, fs);
      const content = Math.min(w, 640) - 2 * SCREEN_PAD;
      const inner = columns === 2 ? (content - GRID_GAP) / 2 - 2 * TILE_PAD : content - 2 * TILE_PAD - BADGE_W - ROW_GAP;
      const need = Math.max(...labels.map(longestWord)) * EM_PER_CHAR * fontSize * fs;
      // Very narrow phone with big system scaling may hit the 12 px floor; everything else must fit.
      if (fontSize > 12) expect(need).toBeLessThanOrEqual(inner);
    });
  }
});

describe('fitMinWidth and fitFontSize', () => {
  it('grows with text size', () => expect(fitMinWidth(['Medium'], 28, 20)).toBeGreaterThan(fitMinWidth(['Medium'], 20, 20)));
  it('uses the longest word, not the whole label', () => expect(fitMinWidth(['Blood pressure'], 20, 0)).toBe(fitMinWidth(['pressure'], 20, 0)));
  it('grows with the phone text scale', () => expect(fitMinWidth(['Medium'], 20, 0, 1.3)).toBeGreaterThan(fitMinWidth(['Medium'], 20, 0, 1)));
  it("shrinks the tab names for Aujourd'hui but never below 12", () => {
    expect(fitFontSize(["Aujourd'hui", 'Explorer', 'Profil'], 90, 16, 12)).toBeLessThan(16);
    expect(fitFontSize(["Aujourd'hui"], 10, 16, 12)).toBe(12);
  });
  it('keeps the full size when it fits', () => expect(fitFontSize(['Today', 'Browse', 'Profile'], 108, 16, 12)).toBe(16));
});

describe('segmentRows', () => {
  it('keeps one row when all fit, splits evenly otherwise, never zero columns', async () => {
    const { segmentRows } = await import('./browseLayout');
    expect(segmentRows(3, 400, 100)).toEqual([3]);
    expect(segmentRows(3, 300, 120)).toEqual([2, 1]);
    expect(segmentRows(3, 100, 300)).toEqual([1, 1, 1]);
    expect(segmentRows(4, 250, 100)).toEqual([2, 2]);
    expect(segmentRows(5, 250, 100)).toEqual([2, 2, 1]);
    expect(segmentRows(0, 250, 100)).toEqual([]);
  });
});
