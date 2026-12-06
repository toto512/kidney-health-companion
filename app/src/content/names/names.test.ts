import { describe, expect, it } from 'vitest';
import { CONDITION_LIST } from '../conditionList';
import { FOODS } from '../foods';
import { MED_LIST } from '../medList';
import { searchFoodNames } from '../../lib/foodSearch';
import { localName, NAME_TABLES, OFFICIAL_IDS, withLocalSearch, type NameKind } from './index';

const ids: Record<NameKind, string[]> = { food: FOODS.map((f) => f.id), condition: CONDITION_LIST.map((c) => c.id), medicine: MED_LIST.map((m) => m.med_id) };

describe('translated names', () => {
  for (const kind of ['food', 'condition', 'medicine'] as NameKind[]) {
    it(`${kind}: every id has a fr, es and he name, and there are no stray ids`, () => {
      const table = NAME_TABLES[kind];
      expect(ids[kind].filter((id) => !table[id])).toEqual([]);
      expect(Object.keys(table).filter((id) => !ids[kind].includes(id))).toEqual([]);
      for (const id of ids[kind]) {
        expect(table[id], id).toHaveLength(3);
        for (const v of table[id]) expect(v.trim(), id).not.toBe('');
      }
    });
    it(`${kind}: official ids exist`, () => {
      for (const id of OFFICIAL_IDS[kind]) expect(ids[kind]).toContain(id);
    });
  }
  it('Hebrew names contain Hebrew letters, French and Spanish names do not', () => {
    for (const kind of ['food', 'condition', 'medicine'] as NameKind[]) {
      for (const [id, [fr, es, he]] of Object.entries(NAME_TABLES[kind])) {
        expect(/[֐-׿]/.test(he), `${id} he`).toBe(true);
        expect(/[֐-׿]/.test(fr + es), `${id} fr/es`).toBe(false);
      }
    }
  });
  it('falls back to English for English, a missing id and a blank name', () => {
    expect(localName('food', FOODS[0].id, FOODS[0].name, 'en')).toBe(FOODS[0].name);
    expect(localName('food', 'nope/nope', 'Nope', 'fr')).toBe('Nope');
    expect(localName('condition', 'hypertension', 'High blood pressure', 'es')).toBe('Presión arterial alta (hipertensión)');
  });
  it('adds the translated name to search words and leaves names and ids alone', () => {
    const out = withLocalSearch(FOODS, 'fr');
    expect(out).toHaveLength(FOODS.length);
    out.forEach((f, i) => { expect(f.id).toBe(FOODS[i].id); expect(f.name).toBe(FOODS[i].name); });
    expect(withLocalSearch(FOODS, 'en')).toBe(FOODS);
    const arugula = out.find((f) => f.name === 'Arugula')!;
    expect(arugula.local).toBe('Roquette');
  });
  it('finds a food by its translated name in French, Spanish and Hebrew', () => {
    expect(searchFoodNames(withLocalSearch(FOODS, 'fr') as typeof FOODS, 'roquette').map((f) => f.name)).toContain('Arugula');
    expect(searchFoodNames(withLocalSearch(FOODS, 'es') as typeof FOODS, 'rucula').map((f) => f.name)).toContain('Arugula');
    expect(searchFoodNames(withLocalSearch(FOODS, 'he') as typeof FOODS, 'ארוגולה').map((f) => f.name)).toContain('Arugula');
  });
});
