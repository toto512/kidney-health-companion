import AsyncStorage from '@react-native-async-storage/async-storage';

// Which cards Today shows first. Everything else sits under "More". Emergency services is not in this list: it always shows.
// Stored on this device only, per account (like the mood check-in). No saved choice means the short default below.
export const TODAY_CARDS = ['mood', 'weather', 'people', 'myday', 'salt', 'bp', 'weight', 'conditions'] as const;
export type TodayCard = (typeof TODAY_CARDS)[number];
export const DEFAULT_CARDS: TodayCard[] = ['mood', 'people', 'myday', 'salt', 'bp'];

export const isCard = (v: unknown): v is TodayCard => typeof v === 'string' && (TODAY_CARDS as readonly string[]).includes(v);

// Keeps known ids, drops repeats, and always returns them in the fixed Today order.
export const normalizeCards = (ids: readonly unknown[]): TodayCard[] => TODAY_CARDS.filter((c) => ids.includes(c));
export const hiddenCards = (shown: readonly TodayCard[]): TodayCard[] => TODAY_CARDS.filter((c) => !shown.includes(c));
export const toggleCard = (shown: readonly TodayCard[], id: TodayCard): TodayCard[] => normalizeCards(shown.includes(id) ? shown.filter((c) => c !== id) : [...shown, id]);

// null when nothing valid was saved (use the default). An empty list is a valid choice: only Emergency services up top.
export function parseCards(raw: string | null | undefined): TodayCard[] | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? normalizeCards(v) : null;
  } catch { return null; }
}

const key = (uid: string) => `today.cards.v1.${uid}`;

export async function loadCards(uid: string): Promise<TodayCard[] | null> {
  try { return parseCards(await AsyncStorage.getItem(key(uid))); } catch { return null; }
}
export async function saveCards(uid: string, shown: readonly TodayCard[]): Promise<boolean> {
  try { await AsyncStorage.setItem(key(uid), JSON.stringify(normalizeCards(shown))); return true; } catch { return false; }
}
export async function clearCards(uid: string): Promise<void> {
  try { await AsyncStorage.removeItem(key(uid)); } catch { /* ignore */ }
}
