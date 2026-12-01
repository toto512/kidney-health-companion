import AsyncStorage from '@react-native-async-storage/async-storage';
import { foodById, PORTIONS, type PortionKey, type ScanEntry } from './plateScan';

// Recent foods: the last foods a person put on a plate, with the size they used, kept per account on this device only.
// Nothing is uploaded and no server table is used. Not sensitive medical data, but it is never logged. Foods that left the food list are skipped when read.
export const MAX_RECENT = 10;
const key = (uid: string) => `recentFoods.v1.${uid}`;
const sizes = new Set<string>(PORTIONS.map((p) => p.key));

/** Parses stored text defensively: keeps known foods with a known size, no repeats, newest first, at most MAX_RECENT. */
export function parseRecent(raw: string | null | undefined): ScanEntry[] {
  try {
    const v: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(v)) return [];
    const seen = new Set<string>();
    const out: ScanEntry[] = [];
    for (const e of v) {
      const id = (e as { id?: unknown })?.id;
      const portion = (e as { portion?: unknown })?.portion;
      if (typeof id !== 'string' || typeof portion !== 'string' || !sizes.has(portion) || !foodById(id) || seen.has(id)) continue;
      seen.add(id); out.push({ id, portion: portion as PortionKey });
      if (out.length >= MAX_RECENT) break;
    }
    return out;
  } catch { return []; }
}

/** Puts the plate's foods at the front (the last food added comes first), each with the size used. A food already in the list moves to the front. */
export function pushRecent(recent: ScanEntry[], plate: ScanEntry[]): ScanEntry[] {
  let list = recent;
  for (const e of plate) list = [{ id: e.id, portion: e.portion }, ...list.filter((r) => r.id !== e.id)];
  return list.slice(0, MAX_RECENT);
}

export async function loadRecent(uid: string): Promise<ScanEntry[]> {
  try { return parseRecent(await AsyncStorage.getItem(key(uid))); } catch { return []; }
}
export async function saveRecent(uid: string, plate: ScanEntry[]): Promise<ScanEntry[]> {
  const next = pushRecent(await loadRecent(uid), plate);
  try { await AsyncStorage.setItem(key(uid), JSON.stringify(next)); } catch { /* convenience only */ }
  return next;
}
