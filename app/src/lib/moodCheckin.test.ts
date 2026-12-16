import { beforeEach, describe, expect, it, vi } from 'vitest';
const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
    removeItem: async (k: string) => { store.delete(k); },
  },
}));
import { actionHref, clearMood, clearMoods, dayPart, firstName, loadMoods, MOOD_ACTIONS, MOOD_MUSIC, MOODS, parseEntries, promptIndex, PROMPT_COUNT, saveMood, weekStrip, withAnswer, withoutAnswer } from './moodCheckin';
import { en } from '../i18n/strings/en';

describe('prompt of the day', () => {
  it('is the same all day and always one of the nine', () => {
    expect(promptIndex('2026-12-15')).toBe(promptIndex('2026-12-15'));
    for (let d = 1; d <= 31; d++) { const i = promptIndex(`2026-12-${String(d).padStart(2, '0')}`); expect(i).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(PROMPT_COUNT); }
  });
  it('shows nine different prompts on nine days in a row, and never the same one two days running', () => {
    const idx = Array.from({ length: 9 }, (_, i) => promptIndex(`2026-12-${String(i + 1).padStart(2, '0')}`));
    expect(new Set(idx).size).toBe(9);
    expect(promptIndex('2026-12-31')).not.toBe(promptIndex('2027-01-01'));
  });
  it('has exactly the nine allowed prompts and none of the banned ones', () => {
    const p = Array.from({ length: 9 }, (_, i) => en[`mood.prompt.${i}` as keyof typeof en]);
    expect(p).toEqual(['How are you doing?', "How's it going?", 'How are things?', 'How are you feeling today?', "What's new?", 'How have you been?', 'How are you holding up?', "What's on your mind today?", "What's the vibe today?"]);
    expect(JSON.stringify(en)).not.toMatch(/How's your heart|One word for your mood|personal weather forecast/);
  });
});

describe('greeting', () => {
  it('follows the hour', () => {
    expect([4, 5, 11, 12, 16, 17, 23].map(dayPart)).toEqual(['evening', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening']);
  });
  it('uses the first word of the saved name only', () => {
    expect(firstName(' Ana  Maria Lopez')).toBe('Ana');
    expect(firstName('')).toBeNull(); expect(firstName(null)).toBeNull();
  });
});

describe('storage', () => {
  beforeEach(() => store.clear());
  it('keeps one answer per day and replaces it on a second tap', async () => {
    await saveMood('u1', '2026-12-15', 'good');
    const e = await saveMood('u1', '2026-12-15', 'low');
    expect(e).toEqual({ '2026-12-15': 'low' });
  });
  it('changes the answer for today and takes it back, leaving other days alone', async () => {
    await saveMood('u1', '2026-12-14', 'mixed'); await saveMood('u1', '2026-12-15', 'good');
    expect(await saveMood('u1', '2026-12-15', 'drained')).toEqual({ '2026-12-14': 'mixed', '2026-12-15': 'drained' });
    expect(await clearMood('u1', '2026-12-15')).toEqual({ '2026-12-14': 'mixed' });
    expect(await loadMoods('u1')).toEqual({ '2026-12-14': 'mixed' });
    expect(withoutAnswer({}, '2026-12-15')).toEqual({});
    expect(weekStrip(await loadMoods('u1'), new Date(2026, 11, 15, 9))[6].mood).toBeNull();
  });
  it('is separate for each account and cleared for one account only', async () => {
    await saveMood('u1', '2026-12-15', 'good'); await saveMood('u2', '2026-12-15', 'low');
    expect(await loadMoods('u1')).toEqual({ '2026-12-15': 'good' });
    await clearMoods('u1');
    expect(await loadMoods('u1')).toEqual({}); expect(await loadMoods('u2')).toEqual({ '2026-12-15': 'low' });
  });
  it('ignores damaged or unknown stored data', () => {
    expect(parseEntries('{bad')).toEqual({}); expect(parseEntries('[1]')).toEqual({}); expect(parseEntries(null)).toEqual({});
    expect(parseEntries(JSON.stringify({ '2026-12-15': 'good', '2026-12-14': 'angry', nope: 'low' }))).toEqual({ '2026-12-15': 'good' });
  });
  it('keeps the newest 30 days', () => {
    let e = {};
    for (let d = 1; d <= 31; d++) e = withAnswer(e, `2026-10-${String(d).padStart(2, '0')}`, 'good');
    e = withAnswer(e, '2026-11-01', 'low');
    expect(Object.keys(e).length).toBe(30);
    expect(Object.keys(e)).not.toContain('2026-10-01');
  });
  it('builds a 7-day strip ending today, across a month change', () => {
    const s = weekStrip({ '2026-12-01': 'drained', '2026-11-29': 'mixed' }, new Date(2026, 11, 3, 9));
    expect(s.map((x) => x.dateKey)).toEqual(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);
    expect(s[2].mood).toBe('mixed'); expect(s[4].mood).toBe('drained'); expect(s[6].mood).toBeNull();
  });
});

describe('breathing shortcut', () => {
  it('is offered on Low, Drained and Mixed, with Call someone kept; Low keeps the Emergency shortcut', () => {
    for (const m of ['low', 'drained', 'mixed'] as const) { expect(MOOD_ACTIONS[m]).toContain('breathe'); expect(MOOD_ACTIONS[m]).toContain('callSomeone'); }
    expect(MOOD_ACTIONS.low).toContain('needTalk');
    expect(actionHref('breathe', null)).toBe('/feature/breathing');
  });
});

describe('tile to route', () => {
  it('covers all six tiles with at most 3 shortcuts each', () => {
    expect(MOODS.length).toBe(6);
    for (const m of MOODS) { expect(MOOD_ACTIONS[m].length).toBeGreaterThan(0); expect(MOOD_ACTIONS[m].length).toBeLessThanOrEqual(3); }
  });
  it('Low offers "Need to talk to someone?" to Emergency numbers and Call; Physically off links Emergency', () => {
    expect(MOOD_ACTIONS.low).toEqual(['needTalk', 'callSomeone', 'breathe']);
    expect(actionHref('needTalk', null)).toBe('/feature/emergency');
    expect(MOOD_ACTIONS.off).toContain('emergency');
  });
  it('Call opens the confirm screen for the first person, or My people when there is none', () => {
    expect(actionHref('callSomeone', 'abc')).toEqual({ pathname: '/feature/call-contact', params: { id: 'abc' } });
    expect(actionHref('callSomeone', null)).toBe('/feature/my-people');
  });
  it('rest goes through My day afternoon; no routing target is outside the existing screens', () => {
    expect(actionHref('addRest', null)).toEqual({ pathname: '/feature/my-day-tasks', params: { add: 'afternoon' } });
    expect(actionHref('moveTask', null)).toBe('/feature/my-day-tasks');
    expect(actionHref('myDay', null)).toBe('/feature/my-day'); expect(actionHref('appointment', null)).toBe('/feature/appointment');
  });
});

describe('mood music', () => {
  it('lively for good, none when unwell, gentle for the rest', () => {
    expect(MOOD_MUSIC.good).toBe('lively');
    expect(MOOD_MUSIC.off).toBeNull();
    for (const m of ['neutral', 'mixed', 'drained', 'low'] as const) expect(MOOD_MUSIC[m]).toBe('gentle');
  });
});
