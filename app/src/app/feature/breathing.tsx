import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ReadText';
import { BigButton, Body, DisclaimerFooter, H1, Panel, Screen } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';
import { BREATH_STEPS } from '@/lib/moodCheckin';
import { font, useColors } from '@/theme/tokens';

// Three plain steps you move through yourself. No timer, no sound, nothing saved, no claim about what it does for health.
export default function Breathing() {
  const { t } = useI18n();
  const color = useColors();
  const [i, setI] = useState(-1); // -1 = start, 0..2 = steps, 3 = finished
  const last = i >= BREATH_STEPS.length;
  return (
    <ScrollView>
      <Screen>
        <H1>{t('breathe.title')}</H1>
        {i < 0 ? (
          <>
            <Body>{t('breathe.intro')}</Body>
            <BigButton label={t('breathe.start')} onPress={() => setI(0)} />
          </>
        ) : !last ? (
          <>
            <Panel>
              <Text style={{ fontSize: font.body, color: color.muted }}>{t('breathe.step', { n: String(i + 1) })}</Text>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ fontSize: 34, lineHeight: 44, fontWeight: '800', color: color.text }}>{t(`breathe.${BREATH_STEPS[i]}` as Key)}</Text>
            </Panel>
            <BigButton label={t('breathe.next')} onPress={() => setI(i + 1)} />
          </>
        ) : (
          <>
            <BigButton label={t('breathe.again')} onPress={() => setI(0)} />
            <BigButton variant="secondary" label={t('breathe.done')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          </>
        )}
        <Body>{t('breathe.note')}</Body>
        <View style={{ gap: 12 }}>
          <BigButton variant="secondary" label={t('breathe.talk')} onPress={() => router.push('/feature/emergency' as never)} />
          <BigButton variant="secondary" label={t('mood.act.callSomeone')} onPress={() => router.push('/feature/my-people' as never)} />
        </View>
        <Body>{t('breathe.saved')}</Body>
        <DisclaimerFooter />
      </Screen>
    </ScrollView>
  );
}
