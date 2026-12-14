import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FOODS } from './foods';
import { FOOD_PHOTO_INFO } from './foodPhotoData';

describe('food photos', () => {
  it('never ship GFDL or unusual licences, and keep the credit data', () => {
    for (const p of FOOD_PHOTO_INFO) {
      expect(p.license).toMatch(/^(Public domain|CC0|CC BY(-SA)? [0-9.]+( [a-z]{2})?)$/);
      expect(p.author.length).toBeGreaterThan(0);
    }
  });
  it('map to real foods, once each, with a file and a source link', () => {
    const ids = new Set(FOODS.map((f) => f.id));
    const seen = new Set<string>();
    for (const p of FOOD_PHOTO_INFO) {
      expect(ids.has(p.id)).toBe(true);
      expect(seen.has(p.id)).toBe(false);
      seen.add(p.id);
      expect(existsSync(join(__dirname, '../../assets/food-photos', `${p.file}.webp`))).toBe(true);
      // Commons for almost all photos; three CC0/public domain photos come from Openverse sources (Flickr, StockSnap).
      expect(p.url).toMatch(/^https:\/\/(commons\.wikimedia\.org|www\.flickr\.com|stocksnap\.io)\//);
    }
  });
  it('never uses one photo for two foods', () => {
    const files = FOOD_PHOTO_INFO.map((p) => p.file);
    expect(new Set(files).size).toBe(files.length);
  });
});
