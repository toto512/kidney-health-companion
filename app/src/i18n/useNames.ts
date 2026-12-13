import { useMemo } from 'react';
import { localDomain, localMedGroup, localName, localSub, localTrack, withLocalSearch } from '@/content/names';
import type { Food } from '@/content/foods';
import { allBrands, type MedItem } from '@/content/medList';
import { useI18n } from './I18nProvider';

// Display names in the chosen language. English, ids and nutrient matching keys are never changed, and a missing translation shows English.
export function useNames() {
  const { lang } = useI18n();
  return useMemo(() => ({
    lang,
    food: (f: { id: string; name: string }) => localName('food', f.id, f.name, lang),
    condition: (id: string, english: string) => localName('condition', id, english, lang),
    track: (english: string) => localTrack(english, lang),
    domain: (english: string) => localDomain(english, lang),
    medGroup: (english: string) => localMedGroup(english, lang),
    sub: (english: string) => localSub(english, lang),
    medicine: (id: string, english: string) => localName('medicine', id, english, lang),
    medLabel: (m: MedItem) => { const g = localName('medicine', m.med_id, m.generic, lang); return allBrands(m).length ? `${g} (${allBrands(m).join(', ')})` : g; },
    foods: (list: readonly Food[]) => withLocalSearch(list, lang) as Food[],
    isDraft: lang !== 'en',
  }), [lang]);
}
