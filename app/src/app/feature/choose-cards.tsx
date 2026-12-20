import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BigButton, Body, H1, Screen } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';
import { useAuth } from '@/lib/auth';
import { setFlash } from '@/lib/flash';
import { DEFAULT_CARDS, loadCards, saveCards, toggleCard, TODAY_CARDS, type TodayCard } from '@/lib/todayCards';
import { font, useColors } from '@/theme/tokens';

const CARD_LABEL: Record<TodayCard, { icon: string; title: Key }> = {
  mood: { icon: '🙂', title: 'mood.title' },
  weather: { icon: '🌤️', title: 'weather.title' },
  people: { icon: '👥', title: 'today.peopleTitle' },
  myday: { icon: '✅', title: 'myday.title' },
  salt: { icon: '🧂', title: 'today.saltTitle' },
  bp: { icon: '❤️', title: 'today.bpTitle' },
  weight: { icon: '⚖️', title: 'weight.title' },
  conditions: { icon: '🩺', title: 'today.conditionsTitle' },
};

// Which cards Today shows first. Saved on this device only. `first=1` is the optional last step of the first-login wizard, with Skip.
export default function ChooseCards() {
  const color = useColors();
  const { t } = useI18n();
  const { session } = useAuth();
  const uid = session?.user.id;
  const { first } = useLocalSearchParams<{ first?: string }>();
  const wizard = first === '1';
  const [picked, setPicked] = useState<TodayCard[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    void loadCards(uid).then((c) => { if (alive) setPicked(c ?? DEFAULT_CARDS); });
    return () => { alive = false; };
  }, [uid]);

  const leave = () => { if (wizard) router.replace('/'); else router.canGoBack() ? router.back() : router.replace('/'); };
  async function save() {
    if (!uid || !picked) return;
    setBusy(true); setErr('');
    const ok = await saveCards(uid, picked);
    setBusy(false);
    if (!ok) { setErr(t('cards.errSave')); return; }
    setFlash(t('cards.saved'));
    router.replace('/');
  }

  return (
    <ScrollView>
      <Screen>
        <H1>{t('cards.title')}</H1>
        <Body>{t('cards.intro')}</Body>
        {err ? <Text accessibilityRole="alert" style={{ color: color.danger, fontSize: font.body, fontWeight: '600' }}>{err}</Text> : null}
        {picked === null ? <Body>{t('common.loading')}</Body> : TODAY_CARDS.map((id) => {
          const on = picked.includes(id);
          const label = t(CARD_LABEL[id].title);
          return (
            <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => setPicked(toggleCard(picked, id))}
              style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: on ? color.primary : color.outline, backgroundColor: on ? color.primaryTint : color.surface }}>
              <View style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: on ? color.primary : color.inputBorder, backgroundColor: on ? color.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Text style={{ color: color.primaryText, fontWeight: '800', fontSize: 20, lineHeight: 24 }}>✓</Text> : null}
              </View>
              <Text accessible={false} style={{ fontSize: font.label }}>{CARD_LABEL[id].icon}</Text>
              <Text style={{ flex: 1, fontSize: font.label, color: color.text }}>{label}</Text>
            </Pressable>
          );
        })}
        <BigButton label={busy ? t('appt.saving') : t('appt.save')} disabled={busy || picked === null} onPress={() => void save()} />
        <BigButton variant="secondary" label={t('cards.reset')} disabled={busy || picked === null} onPress={() => setPicked(DEFAULT_CARDS)} />
        <BigButton variant="secondary" label={wizard ? t('people.skip') : t('appt.cancel')} onPress={leave} />
        <View style={{ height: 110 }} />
      </Screen>
    </ScrollView>
  );
}
