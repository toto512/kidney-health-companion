import { describe, expect, it } from 'vitest';
import { FOODS } from '../content/foods';
import { addRecent, MAX_RECENT, recentList, rowsForPlate } from './recentFoods';
import { MAX_SCAN_ITEMS } from './plateScan';

const ids = FOODS.slice(0, 14).map((f) => f.id);
const row = (i: number, portion = 'medium') => ({ food_id: ids[i], portion, used_at: new Date(Date.UTC(2026, 11, 1, 10, 0, i)).toISOString() });

describe('recentList', () => {
  it('is newest first, one per food, at most 10', () => {
    const rows = Array.from({ length: 14 }, (_, i) => row(i));
    const l = recentList(rows);
    expect(l).toHaveLength(MAX_RECENT);
    expect(l[0].id).toBe(ids[13]);
    expect(l[9].id).toBe(ids[4]);
    expect(recentList([row(1, 'small'), { ...row(1, 'large'), used_at: '2026-12-02T00:00:00.000Z' }])).toEqual([{ id: ids[1], portion: 'large' }]);
  });
  it('drops unknown foods and defaults an unknown portion', () => {
    expect(recentList([{ food_id: 'nope/x', portion: 'small', used_at: '2026-12-01T00:00:00Z' }, row(0, 'giant')])).toEqual([{ id: ids[0], portion: 'medium' }]);
  });
  it('handles no rows', () => expect(recentList([])).toEqual([]));
});

describe('rowsForPlate', () => {
  it('stamps later foods later so the last one added is newest', () => {
    const r = rowsForPlate([{ id: ids[0], portion: 'small' }, { id: ids[1], portion: 'large' }], 'u1', Date.UTC(2026, 11, 1));
    expect(r.map((x) => x.food_id)).toEqual([ids[0], ids[1]]);
    expect(r[1].used_at > r[0].used_at).toBe(true);
    expect(r[0]).toMatchObject({ user_id: 'u1', portion: 'small' });
  });
  it('never sends more than a plate holds', () => {
    expect(rowsForPlate(ids.map((id) => ({ id, portion: 'medium' as const })), 'u', 0)).toHaveLength(MAX_SCAN_ITEMS);
  });
});

describe('addRecent', () => {
  it('adds at the last size', () => expect(addRecent([], { id: ids[0], portion: 'large' })).toEqual([{ id: ids[0], portion: 'large' }]));
  it('ignores a food already on the plate', () => {
    const p = [{ id: ids[0], portion: 'small' as const }];
    expect(addRecent(p, { id: ids[0], portion: 'large' })).toBe(p);
  });
  it('ignores a tap when the plate is full', () => {
    const full = ids.slice(0, MAX_SCAN_ITEMS).map((id) => ({ id, portion: 'medium' as const }));
    expect(addRecent(full, { id: ids[13], portion: 'small' })).toBe(full);
  });
});
