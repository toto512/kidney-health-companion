import { describe, expect, it } from 'vitest';
import { FOODS } from '../content/foods';
import { MAX_RECENT, parseRecent, pushRecent } from './recentFoods';

const ids = FOODS.slice(0, 14).map((f) => f.id);

describe('recent foods', () => {
  it('puts the plate at the front, last added first, and keeps the size used', () => {
    const r = pushRecent([], [{ id: ids[0], portion: 'small' }, { id: ids[1], portion: 'large' }]);
    expect(r).toEqual([{ id: ids[1], portion: 'large' }, { id: ids[0], portion: 'small' }]);
  });
  it('moves a repeated food to the front with its new size, without a duplicate', () => {
    const r = pushRecent([{ id: ids[1], portion: 'large' }, { id: ids[0], portion: 'small' }], [{ id: ids[0], portion: 'medium' }]);
    expect(r).toEqual([{ id: ids[0], portion: 'medium' }, { id: ids[1], portion: 'large' }]);
  });
  it('keeps only the newest 10', () => {
    const r = pushRecent([], ids.map((id) => ({ id, portion: 'medium' as const })));
    expect(r.length).toBe(MAX_RECENT);
    expect(r[0].id).toBe(ids[13]);
  });
  it('parses stored text defensively', () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent('not json')).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    const raw = JSON.stringify([{ id: ids[0], portion: 'large' }, { id: ids[0], portion: 'small' }, { id: 'gone/gone', portion: 'small' }, { id: ids[1], portion: 'huge' }, 5, null]);
    expect(parseRecent(raw)).toEqual([{ id: ids[0], portion: 'large' }]);
  });
});
