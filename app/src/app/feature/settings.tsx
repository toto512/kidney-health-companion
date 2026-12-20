import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { BigButton, Body, H1, Screen, Segmented } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import { stepLabel } from '@/i18n/labels';
import { useTextSize } from '@/lib/textSize';
import { TEXT_STEPS, TEXT_STEP_LABELS } from '@/theme/textSize';

// Settings that belong to this device. Text size is the same control as on My profile (one shared setting).
export default function SettingsScreen() {
  const { t } = useI18n();
  const { step, setStep } = useTextSize();
  return (
    <ScrollView>
      <Screen>
        <H1>{t('me.settings')}</H1>
        <Body>{t('profile.textSizeBody')}</Body>
        <Segmented label={t('profile.textSize')} value={step} options={TEXT_STEPS.map((s) => ({ value: s, label: stepLabel(t, s, TEXT_STEP_LABELS[s]) }))} onChange={setStep} />
        <BigButton variant="secondary" label={t('cards.choose')} onPress={() => router.push('/feature/choose-cards')} />
        <BigButton variant="secondary" label={t('me.language')} onPress={() => router.push('/feature/language')} />
        <BigButton variant="secondary" label={t('tab.profile')} onPress={() => router.back()} />
        <View style={{ height: 110 }} />
      </Screen>
    </ScrollView>
  );
}
