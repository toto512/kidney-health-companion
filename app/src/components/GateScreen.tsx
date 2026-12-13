import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { GATE_OFFLINE_AFTER_MS, GATE_RETRY_EVERY_MS, gateState } from '@/lib/authGate';
import { useI18n } from '@/i18n/I18nProvider';
import { supabase } from '@/lib/supabase';
import { useColors } from '@/theme/tokens';
import { BigButton, Body, H1 } from './ui';

/** Shown instead of a blank page while the saved sign-in is checked. Retries by itself and when the connection returns. */
export function GateScreen() {
  const { t } = useI18n();
  const color = useColors();
  const { loading, session, aal, retryBoot } = useAuth();
  const [waited, setWaited] = useState(0);
  const retry = useRef(retryBoot);
  retry.current = retryBoot;

  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => setWaited(Date.now() - started), 1000);
    const again = setInterval(() => { void retry.current(); }, GATE_RETRY_EVERY_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void retry.current(); });
    const online = () => { void retry.current(); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('online', online);
    return () => {
      clearInterval(tick); clearInterval(again); sub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('online', online);
    };
  }, []);

  const state = gateState(loading, !!session, aal, waited);
  const offline = state === 'offline' || waited >= GATE_OFFLINE_AFTER_MS;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, justifyContent: 'center', padding: 24, gap: 16 }}>
      {offline ? (
        <>
          <H1>{t('gate.offlineTitle')}</H1>
          <Body>{t('gate.offline')}</Body>
          <BigButton label={t('gate.retry')} onPress={() => { void retry.current(); }} />
          {session ? <BigButton label={t('me.signOut')} onPress={() => { void supabase.auth.signOut({ scope: 'local' }); }} variant="secondary" /> : null}
        </>
      ) : (
        <>
          <ActivityIndicator size="large" />
          <Body>{t('gate.connecting')}</Body>
        </>
      )}
    </View>
  );
}
