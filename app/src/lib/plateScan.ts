import { FOOD_GROUPS, FOODS, type Food, type FoodGroup } from '../content/foods';
import type { Nutrient } from '../content/foodNutrition';
import { amountsFor, PLATE_NUTRIENTS, perServing, type ResolvedAmounts } from './foodAmounts';

// Plate scan with portions. The photo only helps the person remember the plate. Nothing is read from the picture: the person picks each food
// and a portion. A portion is a multiple of the serving the official table publishes for that food (Canadian Nutrient File or USDA FoodData Central),
// so the amounts are the table's own per-100 g values scaled by weight. Values the source marks "needs review" are hidden and never added to a total.
export type PortionKey = 'small' | 'medium' | 'large';
export const PORTIONS: { key: PortionKey; mult: number }[] = [
  { key: 'small', mult: 0.5 },
  { key: 'medium', mult: 1 },
  { key: 'large', mult: 2 },
];
export const DEFAULT_PORTION: PortionKey = 'medium';
export const MAX_SCAN_ITEMS = 12;
export type ScanEntry = { id: string; portion: PortionKey };

const multOf = (p: PortionKey) => PORTIONS.find((x) => x.key === p)!.mult;
const byId = new Map(FOODS.map((f) => [f.id, f] as const));
export const foodById = (id: string): Food | undefined => byId.get(id);

export function addEntry(items: ScanEntry[], id: string, portion: PortionKey = DEFAULT_PORTION): ScanEntry[] {
  if (!byId.has(id) || items.length >= MAX_SCAN_ITEMS || items.some((i) => i.id === id)) return items;
  return [...items, { id, portion }];
}
export const removeEntry = (items: ScanEntry[], id: string): ScanEntry[] => items.filter((i) => i.id !== id);
export const setPortion = (items: ScanEntry[], id: string, portion: PortionKey): ScanEntry[] => items.map((i) => (i.id === id ? { ...i, portion } : i));

/** Entries grouped under the 12 food sections, sections in the app's usual order, empty sections left out. */
export function groupEntries(items: ScanEntry[]): { group: FoodGroup; entries: ScanEntry[] }[] {
  return FOOD_GROUPS.map((group) => ({ group, entries: items.filter((i) => byId.get(i.id)?.group === group) })).filter((g) => g.entries.length > 0);
}

const OZ_G = 28.3495;
/** Grams and ounces text for a weight in grams: grams under 10 keep one decimal, ounces always one decimal. */
export function weightParts(grams: number): { g: string; oz: string } {
  return { g: String(grams < 10 ? Math.round(grams * 10) / 10 : Math.round(grams)), oz: String(Math.round((grams / OZ_G) * 10) / 10) };
}
/** What Small, Medium and Large weigh for one food: the official serving weight times 0.5, 1 and 2. Null when no official record gives a serving weight. */
export function portionWeights(foodId: string, country: string | null | undefined): { key: PortionKey; grams: number }[] | null {
  const a = amountsFor(foodId, country, null);
  return a ? PORTIONS.map((p) => ({ key: p.key, grams: a.servingG * p.mult })) : null;
}

export type PortionRow = { nutrient: Nutrient; value: number | null; raw: number | null; from: 'main' | 'other' | null };
export type PortionAmounts = { amounts: ResolvedAmounts; grams: number; rows: PortionRow[] };

/**
 * Amounts for one portion of a food, or null when no official table record exists. Each nutrient comes from the main record (Canadian Nutrient File first
 * for Canada, USDA otherwise). Only when the main record does not publish a nutrient at all does the other official record fill in, marked from: 'other'.
 * A value the main record marks "needs review" is hidden and not replaced.
 */
export function portionAmounts(entry: ScanEntry, country: string | null | undefined, lang = 'en'): PortionAmounts | null {
  const amounts = amountsFor(entry.id, country, null, lang);
  if (!amounts) return null;
  const grams = amounts.servingG * multOf(entry.portion);
  const rows = PLATE_NUTRIENTS.map((nutrient): PortionRow => {
    const main = amounts.per100[nutrient];
    if (main !== undefined) {
      if (amounts.cls[nutrient] === 'review') return { nutrient, value: null, raw: null, from: null };
      return { nutrient, value: perServing(nutrient, main, grams), raw: (main * grams) / 100, from: 'main' };
    }
    const other = amounts.other?.per100[nutrient];
    if (other !== undefined) return { nutrient, value: perServing(nutrient, other, grams), raw: (other * grams) / 100, from: 'other' };
    return { nutrient, value: null, raw: null, from: null };
  });
  return { amounts, grams, rows };
}

export type PlateTotal = { nutrient: Nutrient; value: number | null; counted: number; of: number };
/** Plate total for each nutrient (sum of the displayed, rounded food values), summing only foods with a published, not-under-review value. value is null when no food on the plate has one. */
export function plateTotals(items: ScanEntry[], country: string | null | undefined, lang = 'en'): PlateTotal[] {
  const all = items.map((i) => portionAmounts(i, country, lang));
  return PLATE_NUTRIENTS.map((nutrient) => {
    // Sum the values as shown on each food line (already rounded), so a person adding the lines by hand gets the same total.
    const vals = all.map((a) => a?.rows.find((r) => r.nutrient === nutrient)?.value ?? null).filter((r): r is number => r !== null);
    const sum = vals.reduce((a, b) => a + b, 0);
    return { nutrient, value: vals.length === 0 ? null : Math.round(sum * 10) / 10, counted: vals.length, of: items.length };
  });
}
