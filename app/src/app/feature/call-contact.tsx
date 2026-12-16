import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView } from 'react-native';
import { Text } from '@/components/ReadText';
import { kindLabel } from '@/components/NumberEditor';
import { BigButton, Body, Panel, Screen } from '@/components/ui';
import { EMERGENCY, emergencyView, LISTED_EMERGENCY } from '@/content/emergency';
import { displayPhone, relationshipLabel, telHref } from '@/lib/contactLogic';
import { Contact, loadContactsOrCopy } from '@/lib/emergencyContacts';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/i18n/I18nProvider';
import { relLabel } from '@/i18n/labels';
import { ltrIsolate } from '@/i18n/core';
import { supabase } from '@/lib/supabase';
import { font, useColors } from '@/theme/tokens';

// "Not for emergencies" line: names the official number only when it is a single short number.
function emergencyLine(t: (k: 'call.notEmergency' | 'call.notEmergencyLocal', v?: Record<string, string>) => string, country: string | null | undefined): string {
  const v = emergencyView(country);
  const n = v.kind === 'supported' ? EMERGENCY[v.country].number : v.kind === 'listed' ? LISTED_EMERGENCY[v.code].number : '';
  return /^[0-9-]{2,5}$/.test(n) ? t('call.notEmergency', { number: n }) : t('call.notEmergencyLocal');
}

// Confirm step before dialing. The id comes in the address, never the phone number.
export default function CallContact() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const color = useColors();
  const [c, setC] = useState<Contact | null | undefined>(undefined);
  const [country, setCountry] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Reloads each time the screen shows, so a change made from here is visible when coming back.
  useFocusEffect(useCallback(() => {
    const uid = session?.user.id;
    if (!uid) return;
    void loadContactsOrCopy(uid).then((r) => setC(r?.list.find((x) => x.id === id) ?? null));
    supabase.from('profiles').select('country_code').maybeSingle().then(({ data }) => setCountry(data?.country_code ?? null));
  }, [id, session?.user.id]));
  const [pick, setPick] = useState(0);
  const chosen = c ? c.phones[Math.min(pick, c.phones.length - 1)] : null;
  const href = chosen ? telHref(chosen.phone) : null;
  async function dial() {
    if (!href) return;
    try { await Linking.openURL(href); } catch { setFailed(true); }
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <ScrollView>
      <Screen>
        {c === undefined ? <Body>{t('call.oneMoment')}</Body> : null}
        {c === null ? (<><Body>{t('call.gone')}</Body><BigButton variant="secondary" label={t('people.back')} onPress={back} /></>) : null}
        {c ? (
          <>
            <Panel>
              <Text accessibilityRole="header" style={{ fontSize: font.h1, lineHeight: font.h1 * 1.2, fontWeight: '800', color: color.text }}>{c.name}</Text>
              <Body>{relLabel(t, c.relationship, relationshipLabel(c.relationship))}</Body>
              {c.phones.length > 1 ? <Body>{t('call.which')}</Body> : null}
              {c.phones.map((p, i) => {
                const on = p === chosen;
                const big = Math.round(font.h1 * 1.1);
                return (
                  <Pressable key={p.phone} accessibilityRole="radio" accessibilityState={{ selected: on }} disabled={c.phones.length < 2}
                    accessibilityLabel={`${kindLabel(t, p.kind)}, ${t('call.number', { digits: p.phone.split('').join(' ') })}`} onPress={() => setPick(i)}
                    style={{ minHeight: 72, justifyContent: 'center', borderRadius: 16, borderWidth: on && c.phones.length > 1 ? 4 : 2, borderColor: on && c.phones.length > 1 ? color.primary : color.outline, padding: 12 }}>
                    <Text style={{ fontSize: font.body, fontWeight: '700', color: color.muted }}>{kindLabel(t, p.kind)}{on && c.phones.length > 1 ? ` \u2713` : ''}</Text>
                    <Text selectable style={{ fontSize: big, lineHeight: Math.round(big * 1.3), fontWeight: '800', color: color.text }}>{ltrIsolate(displayPhone(p.phone))}</Text>
                  </Pressable>
                );
              })}
            </Panel>
            <BigButton label={t('call.now')} onPress={dial} />
            <BigButton variant="secondary" label={t('people.change', { name: c.name })} onPress={() => router.push({ pathname: '/feature/my-people', params: { edit: c.id } })} />
            <BigButton variant="secondary" label={t('people.cancel')} onPress={back} />
            <Body>{emergencyLine(t, country)}</Body>
            {Platform.OS === 'web' ? <Body>{t('contact.webNote')}</Body> : null}
            {failed ? <Body tone="danger">{t('call.failed')}</Body> : null}
          </>
        ) : null}
      </Screen>
    </ScrollView>
  );
}
