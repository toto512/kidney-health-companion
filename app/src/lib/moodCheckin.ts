import AsyncStorage from '@react-native-async-storage/async-storage';

// Daily mood check-in. Answers are kept ON THIS DEVICE ONLY, per account (no server table, nothing uploaded).
// There is no scoring and no health label: a fixed reply and a few shortcuts to screens that already exist.

export const MOODS = ['good', 'neutral', 'mixed', 'drained', 'low', 'off'] as const;
export type Mood = (typeof MOODS)[number];
export const isMood = (v: unknown): v is Mood => typeof v === 'string' && (MOODS as readonly string[]).includes(v);
export const MOOD_ICON: Record<Mood, string> = { good: '🙂', neutral: '😐', mixed: '😕', drained: '😴', low: '😔', off: '🤒' };

// The only prompts that may be shown. One per day, picked from the date, never random per render.
export const PROMPT_COUNT = 9;
export const promptIndex = (dateKey: string): number => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return 0;
  const day = Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
  return (((day * 4) % PROMPT_COUNT) + PROMPT_COUNT) % PROMPT_COUNT; // 4 and 9 share no factor, so 9 days in a row show 9 different prompts
};

export type DayPart = 'morning' | 'afternoon' | 'evening';
export const dayPart = (hour: number): DayPart => (hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : 'evening');
/** First word of the saved name, or null when there is none. */
export const firstName = (name: string | null | undefined): string | null => {
  const w = (name ?? '').trim().split(/\s+/)[0];
  return w ? w : null;
};

// ---- storage: { 'YYYY-MM-DD': mood }, newest 30 days kept ----
export const KEEP_DAYS = 30;
export type Entries = Record<string, Mood>;
const key = (uid: string) => `mood.v1.${uid}`;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseEntries(raw: string | null | undefined): Entries {
  try {
    const v: unknown = raw ? JSON.parse(raw) : {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: Entries = {};
    for (const [d, m] of Object.entries(v as Record<string, unknown>)) if (DATE.test(d) && isMood(m)) out[d] = m;
    return prune(out);
  } catch { return {}; }
}
function prune(e: Entries): Entries {
  const days = Object.keys(e).sort().slice(-KEEP_DAYS);
  return Object.fromEntries(days.map((d) => [d, e[d]]));
}
/** One answer per day: a second tap on the same day replaces the first. */
export const withAnswer = (e: Entries, dateKey: string, mood: Mood): Entries => prune({ ...e, [dateKey]: mood });

/** Takes today's answer back (a tap on the ticked tile). Other days stay. */
export const withoutAnswer = (e: Entries, dateKey: string): Entries => { const { [dateKey]: _gone, ...rest } = e; return rest; };

/** The last 7 days ending today, oldest first. `mood` is null for a day with no answer. */
export function weekStrip(e: Entries, today: Date): { dateKey: string; date: Date; mood: Mood | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i), 12);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { dateKey: k, date: d, mood: e[k] ?? null };
  });
}

export async function loadMoods(uid: string): Promise<Entries> {
  try { return parseEntries(await AsyncStorage.getItem(key(uid))); } catch { return {}; }
}
export async function saveMood(uid: string, dateKey: string, mood: Mood): Promise<Entries> {
  const next = withAnswer(await loadMoods(uid), dateKey, mood);
  try { await AsyncStorage.setItem(key(uid), JSON.stringify(next)); } catch { /* convenience only */ }
  return next;
}
export async function clearMood(uid: string, dateKey: string): Promise<Entries> {
  const next = withoutAnswer(await loadMoods(uid), dateKey);
  try { await AsyncStorage.setItem(key(uid), JSON.stringify(next)); } catch { /* convenience only */ }
  return next;
}
/** Used when an account is deleted. Other accounts on the same device have their own key and never see this one. */
export async function clearMoods(uid: string): Promise<void> {
  try { await AsyncStorage.removeItem(key(uid)); } catch { /* ignore */ }
}

// ---- routing after a tile is tapped: fixed templates, existing screens only ----
export type MoodAction = 'myDay' | 'appointment' | 'callSomeone' | 'addRest' | 'moveTask' | 'emergency' | 'needTalk' | 'breathe';
export const MOOD_ACTIONS: Record<Mood, MoodAction[]> = {
  good: ['myDay', 'appointment', 'callSomeone'],
  neutral: ['myDay', 'appointment', 'callSomeone'],
  mixed: ['breathe', 'addRest', 'callSomeone'],
  drained: ['addRest', 'breathe', 'callSomeone'],
  off: ['emergency', 'callSomeone', 'addRest'],
  low: ['needTalk', 'callSomeone', 'breathe'],
};
/** Music offered after a mood tap. Good gets the livelier list. Every other mood gets the gentle list, except "off" (unwell), which gets none so its shortcuts stay first. */
export type MoodMusic = 'gentle' | 'lively' | null;
export const MOOD_MUSIC: Record<Mood, MoodMusic> = { good: 'lively', neutral: 'gentle', mixed: 'gentle', drained: 'gentle', low: 'gentle', off: null };
/** Breathing screen steps, in order. Moved through by tapping Next; no timer. */
export const BREATH_STEPS = ['in', 'hold', 'out'] as const;
export type MoodHref = string | { pathname: string; params: Record<string, string> };
/** Call opens the existing confirm screen for the first person in My people, or My people itself when the list is empty. */
export function actionHref(a: MoodAction, firstContactId: string | null): MoodHref {
  switch (a) {
    case 'myDay': return '/feature/my-day';
    case 'appointment': return '/feature/appointment';
    case 'addRest': return { pathname: '/feature/my-day-tasks', params: { add: 'afternoon' } }; // the afternoon menu has the Rest task
    case 'moveTask': return '/feature/my-day-tasks';
    case 'breathe': return '/feature/breathing';
    case 'emergency':
    case 'needTalk': return '/feature/emergency';
    case 'callSomeone': return firstContactId ? { pathname: '/feature/call-contact', params: { id: firstContactId } } : '/feature/my-people';
  }
}
