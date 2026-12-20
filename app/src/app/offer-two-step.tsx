import { router } from 'expo-router';
import { Body, BigButton, AuthScreen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/i18n/I18nProvider';
import { markOffered } from '@/lib/twoStepOffer';

// Shown once after a new account's profile is complete. Skippable. Two-step sign-in can be turned on later in My profile.
export default function OfferTwoStep() {
  const { session, setOffered } = useAuth();
  const { t } = useI18n();
  // Only "Not now" ends the offer. Opening Two-step does not: if the person backs out before the code is confirmed, the offer comes back.
  async function notNow() {
    if (session) await markOffered(session.user.id);
    setOffered(true);
    router.replace('/');
  }
  return (
    <AuthScreen title={t('today.extraProtection')}>
      <Body>{t('offer.body1')}</Body>
      <Body>{t('offer.body2')}</Body>
      <BigButton label={t('today.twoStepTitle')} onPress={() => router.replace('/feature/two-step')} />
      <BigButton label={t('offer.notNow')} variant="secondary" onPress={notNow} />
    </AuthScreen>
  );
}
