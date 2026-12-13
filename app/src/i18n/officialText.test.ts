import { describe, expect, it } from 'vitest';
import { CONDITIONS, EXTRAS } from '../content/conditions';
import { IL_FACTS } from '../content/conditionsIL';
import * as T from '../content/conditionTiles';
import { REFERENCE, SOURCES } from '../content/reference';
import { HE_TEXT } from '../content/official/he';
import { HE_PUBLISHERS } from '../content/official/hePublishers';
import { FR_TEXT } from '../content/official/fr';
import { FR_PUBLISHERS } from '../content/official/frPublishers';
import { ES_TEXT } from '../content/official/es';
import { ES_PUBLISHERS } from '../content/official/esPublishers';
import { isoDateText, pageDateText, publisherName, textKey, titleText, unofficialTranslation } from './officialText';

// Every official English text the app can show: quotes (with the ':' a list adds), row titles, food names on lists.
function collect() {
  const quotes = new Set<string>(); const titles = new Set<string>(); const foods = new Set<string>();
  const publishers = new Set<string>(); const dates = new Set<string>();
  for (const c of CONDITIONS) for (const f of Object.values(c.facts)) { quotes.add(f.quote); publishers.add(f.source); if (f.pageReviewed) dates.add(f.pageReviewed); }
  for (const e of Object.values(EXTRAS)) { if (e.symptoms) quotes.add(e.symptoms); if (e.getHelp) quotes.add(e.getHelp); }
  for (const l of Object.values(IL_FACTS)) for (const f of l) { publishers.add(f.source); dates.add(f.pageReviewed); if (f.lang === 'en') quotes.add(f.quote); }
  for (const s of Object.values(SOURCES)) { publishers.add(s.publisher); if (s.dateText) dates.add(s.dateText); }
  for (const byC of Object.values(REFERENCE)) for (const es of Object.values(byC)) for (const e of es) { titles.add(e.title); if ('quotes' in e) e.quotes.forEach((q) => quotes.add(q)); }
  for (const s of Object.values(T.TILE_SOURCES)) { publishers.add(s.publisher); if (s.dateText) dates.add(s.dateText); }
  for (const cond of Object.keys(T.TILES)) for (const ctry of Object.keys(T.TILES[cond])) for (const k of T.TILE_KEYS) for (const i of T.tileItems(cond, ctry as 'CA', k)) {
    titles.add(i.title); i.quotes.forEach((q) => quotes.add(q));
    for (const g of T.visibleGroups(i)) { quotes.add(g.quote + (g.list ? ':' : '')); g.foods.forEach((f) => foods.add(f)); }
  }
  return { quotes, titles, foods, publishers, dates };
}
const C = collect();
const everyText = [...C.quotes, ...C.titles, ...C.foods];

describe('official text translation tables', () => {
  it('keys do not collide', () => {
    const seen = new Map<string, string>();
    for (const s of everyText) {
      const k = textKey(s);
      if (seen.has(k)) expect(seen.get(k)).toBe(s);
      seen.set(k, s);
    }
  });
  it('every official quote, title and listed food has a Hebrew draft', () => {
    expect(everyText.filter((s) => !unofficialTranslation(s, 'he'))).toEqual([]);
  });
  it('no Hebrew entry is orphaned (its English text no longer exists)', () => {
    const live = new Set(everyText.map(textKey));
    expect(Object.keys(HE_TEXT).filter((k) => !live.has(k))).toEqual([]);
  });
  it('every Hebrew entry has Hebrew letters, except the lab name A1c that stays in Latin letters', () => {
    const byKey = new Map(everyText.map((s) => [textKey(s), s]));
    const latinOnly = Object.entries(HE_TEXT).filter(([, v]) => !/[֐-׿]/.test(v)).map(([k]) => byKey.get(k));
    expect(latinOnly.sort()).toEqual(['A1c']);
    for (const v of Object.values(HE_TEXT)) expect(v.trim()).toBe(v);
  });
  it('every source name has a Hebrew name that keeps the English acronym or name', () => {
    for (const p of C.publishers) {
      const he = HE_PUBLISHERS[p];
      expect(he, p).toBeTruthy();
      expect(/[֐-׿]/.test(he), p).toBe(true);
      expect(he.includes(p.split(' ')[0].replace(/[(),]/g, '')) || /Canada|Israel/.test(p), p).toBe(true);
    }
    expect(Object.keys(HE_PUBLISHERS).filter((k) => !C.publishers.has(k))).toEqual([]);
  });
});

describe('English is never changed', () => {
  it('English gets no translation, and titles, sources and dates come back as the same text', () => {
    for (const s of everyText) { expect(unofficialTranslation(s, 'en')).toBeNull(); expect(titleText(s, 'en')).toBe(s); }
    for (const p of C.publishers) expect(publisherName(p, 'en')).toBe(p);
    for (const d of C.dates) expect(pageDateText(d, 'en')).toBe(d);
    expect(isoDateText('2026-11-16', 'en')).toBe('2026-11-16');
  });
  it('a translation never equals an official English quote by accident (it is a different text)', () => {
    for (const q of C.quotes) { const tr = unofficialTranslation(q, 'he'); if (tr) expect(tr).not.toBe(q); }
  });
});

describe.each([
  ['fr', FR_TEXT, FR_PUBLISHERS],
  ['es', ES_TEXT, ES_PUBLISHERS],
] as const)('%s official text translation tables', (lang, TEXT, PUBS) => {
  it('every official quote, title and listed food has a draft translation', () => {
    expect(everyText.filter((s) => !unofficialTranslation(s, lang))).toEqual([]);
  });
  it('no entry is orphaned (its English text no longer exists)', () => {
    const live = new Set(everyText.map(textKey));
    expect(Object.keys(TEXT).filter((k) => !live.has(k))).toEqual([]);
  });
  it('entries are trimmed, non-empty and contain no Hebrew letters', () => {
    for (const v of Object.values(TEXT)) { expect(v.trim()).toBe(v); expect(v.length).toBeGreaterThan(0); expect(/[֐-׿]/.test(v)).toBe(false); }
  });
  it('a translated quote is never identical to its English quote, except short lab terms', () => {
    for (const q of C.quotes) { const tr = unofficialTranslation(q, lang); if (tr && tr === q) expect(q.length, q).toBeLessThan(40); }
  });
  it('numbers in each quote are kept exactly (no number added, dropped or changed)', () => {
    const nums = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.')).sort();
    const bad: string[] = [];
    for (const q of [...C.quotes, ...C.titles]) {
      const tr = unofficialTranslation(q, lang);
      if (tr && nums(tr).join() !== nums(q).join()) bad.push(q);
    }
    expect(bad).toEqual([]);
  });
  it('every source name has a translated name that keeps the English acronym or name', () => {
    for (const p of C.publishers) {
      const t = PUBS[p];
      expect(t, p).toBeTruthy();
      expect(t.includes(p.split(' ')[0].replace(/[(),]/g, '')) || /Canada|Israel/.test(p), p).toBe(true);
      expect(publisherName(p, lang), p).toBe(t);
    }
    expect(Object.keys(PUBS).filter((k) => !C.publishers.has(k))).toEqual([]);
  });
  it('the English quote is untouched: lookup never changes the English text, and titles fall back to English', () => {
    expect(titleText('This text has no translation at all 12345', lang)).toBe('This text has no translation at all 12345');
    expect(unofficialTranslation('This text has no translation at all 12345', lang)).toBeNull();
    expect(publisherName('Unknown publisher', lang)).toBe('Unknown publisher');
  });
});

describe('page dates', () => {
  it('every page date text in the content is read, in all three languages', () => {
    for (const d of C.dates) for (const l of ['he', 'fr', 'es'] as const) expect(pageDateText(d, l), `${l} ${d}`).not.toBe(d);
  });
  it('Hebrew examples', () => {
    expect(pageDateText('Page details date: 2026-02-12', 'he')).toBe('תאריך בפרטי העמוד: 12 בפברואר 2026');
    expect(pageDateText('February 12, 2026 (date modified)', 'he')).toBe('12 בפברואר 2026 (תאריך שינוי)');
    expect(pageDateText('Review Date 7/13/2025', 'he')).toBe('תאריך בדיקה: 13 ביולי 2025');
    expect(pageDateText('Page last reviewed: 22 March 2023', 'he')).toBe('העמוד נבדק לאחרונה: 22 במרץ 2023');
    expect(pageDateText('Last Reviewed October 2016', 'he')).toBe('נבדק לאחרונה: אוקטובר 2016');
    expect(pageDateText('Revised 2024', 'he')).toBe('תוקן ב: 2024');
    expect(pageDateText('Adaptation Date: 6/14/2023', 'he')).toBe('תאריך עיבוד: 14 ביוני 2023');
  });
  it('French and Spanish examples', () => {
    expect(pageDateText('Current as of: March 1, 2023', 'fr')).toBe('À jour au: 1 mars 2023');
    expect(pageDateText('Current as of: March 1, 2023', 'es')).toBe('Vigente al: 1 de marzo de 2023');
    expect(isoDateText('2026-11-16', 'he')).toBe('16 בנובמבר 2026');
  });
  it('text it cannot read safely is returned unchanged', () => {
    expect(pageDateText('Sometime in spring', 'he')).toBe('Sometime in spring');
    expect(pageDateText('Review Date 13/13/2025', 'he')).toBe('Review Date 13/13/2025');
    expect(isoDateText('not a date', 'he')).toBe('not a date');
  });
});
