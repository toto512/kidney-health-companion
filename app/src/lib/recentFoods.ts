import { foodById, addEntry, DEFAULT_PORTION, MAX_SCAN_ITEMS, type PortionKey, type ScanEntry } from './plateScan';

// Recent foods: the last 10 different foods a person saved on a plate, newest first, each with the size last chosen (migration 0020).
// A tap adds the food at that size. Ids no longer in the food list are dropped. Nothing here is a target or a label.
export const MAX_RECENT = 10;
export type RecentRow = { food_id: string; portion: string; used_at: string };
const isPortion = (p: string): p is PortionKey => p === 'small' || p === 'medium' || p === 'large';

/** Newest first, one per food, known foods only, at most 10. An unknown portion falls back to the default. */
export function recentList(rows: RecentRow[]): ScanEntry[] {
  const seen = new Set<string>();
  const out: ScanEntry[] = [];
  for (const r of [...rows].sort((a, b) => (a.used_at < b.used_at ? 1 : a.used_at > b.used_at ? -1 : 0))) {
    if (seen.has(r.food_id) || !foodById(r.food_id)) continue;
    seen.add(r.food_id);
    out.push({ id: r.food_id, portion: isPortion(r.portion) ? r.portion : DEFAULT_PORTION });
    if (out.length >= MAX_RECENT) break;
  }
  return out;
}

/** Rows to save for a finished plate. Later foods get a later time (1 ms apart) so the last food added is the newest. */
export function rowsForPlate(items: ScanEntry[], userId: string, nowMs: number): { user_id: string; food_id: string; portion: PortionKey; used_at: string }[] {
  return items.slice(0, MAX_SCAN_ITEMS).map((i, n) => ({ user_id: userId, food_id: i.id, portion: i.portion, used_at: new Date(nowMs + n).toISOString() }));
}

/** One tap on a recent food: adds it at its last size, unless it is already on the plate or the plate is full. */
export function addRecent(items: ScanEntry[], r: ScanEntry): ScanEntry[] {
  const next = addEntry(items, r.id);
  return next === items ? items : next.map((i) => (i.id === r.id ? { ...i, portion: r.portion } : i));
}
