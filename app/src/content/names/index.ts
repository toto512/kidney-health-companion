// Translated display names for foods, conditions and medicines (generic names).
// Display only. English names, ids and nutrient matching keys stay as they are, and a missing entry falls back to English.
// Official source text (quotes, link titles, brand names) is never translated here.
//
// Where a name came from: every entry below is a DRAFT written by Claude in plain wording. None is copied from an official bilingual list yet
// (Health Canada's CNF French names, Drug Product Database, and the Israel Ministry of Health Hebrew names could not be reached when this was written).
// When a name is replaced by an official one, add its id to OFFICIAL_IDS with the source in OFFICIAL_SOURCE.
import type { Lang } from '../../i18n/core';
import type { Food } from '../foods';
import { CONDITION_NAMES } from './conditionNames';
import { FOOD_NAMES } from './foodNames';
import { MEDICINE_NAMES } from './medicineNames';
import type { Tr } from './types';

export type NameKind = 'food' | 'condition' | 'medicine';
export const NAME_TABLES: Record<NameKind, Record<string, Tr>> = { food: FOOD_NAMES, condition: CONDITION_NAMES, medicine: MEDICINE_NAMES };

/** Ids whose fr/es/he name comes from an official bilingual source. Empty until one is reachable. */
export const OFFICIAL_IDS: Record<NameKind, ReadonlySet<string>> = { food: new Set(), condition: new Set(), medicine: new Set() };
export const OFFICIAL_SOURCE: Partial<Record<NameKind, string>> = {};

const COL: Record<Exclude<Lang, 'en'>, 0 | 1 | 2> = { fr: 0, es: 1, he: 2 };

/** The name to show. English, or a missing or blank translation, gives the English name. */
export function localName(kind: NameKind, id: string, english: string, lang: Lang): string {
  if (lang === 'en') return english;
  const tr = NAME_TABLES[kind][id];
  const v = tr?.[COL[lang]]?.trim();
  return v ? v : english;
}

/** The foods with the translated name set as `local`, used as an extra search name, so typing "poulet" or "עוף" finds the food. Names and ids are unchanged. */
export function withLocalSearch(foods: readonly Food[], lang: Lang): readonly Food[] {
  if (lang === 'en') return foods;
  return foods.map((f) => {
    const n = localName('food', f.id, f.name, lang);
    return n === f.name ? f : { ...f, local: n };
  });
}

import { DOMAIN_NAMES, MED_GROUP_NAMES, SUB_NAMES } from './groupNames';
import { TRACK_NAMES } from './trackNames';

const byText = (table: Record<string, Tr>, english: string, lang: Lang): string => {
  if (lang === 'en') return english;
  const v = table[english]?.[COL[lang]]?.trim();
  return v ? v : english;
};
/** Tracking prompt ("Salt in your food") in the chosen language; English when missing. */
export const localTrack = (english: string, lang: Lang) => byText(TRACK_NAMES, english, lang);
/** Condition domain ("Respiratory & Allergic") in the chosen language; English when missing. */
export const localDomain = (english: string, lang: Lang) => byText(DOMAIN_NAMES, english, lang);
/** Food sub-group ("Berries") in the chosen language; English when missing. */
export const localSub = (english: string, lang: Lang) => byText(SUB_NAMES, english, lang);
/** Medicine group heading in the chosen language; English when missing. */
export const localMedGroup = (english: string, lang: Lang) => byText(MED_GROUP_NAMES, english, lang);
