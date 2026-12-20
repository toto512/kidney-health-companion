import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { BigButton, Card, CardNote, CardValue, DisclaimerFooter, H1, H2, Screen, Suggestion } from '@/components/ui';
import { ContactRow } from '@/components/ContactRow';
import { MoodCheckin } from '@/components/MoodCheckin';
import { WeatherCard } from '@/components/WeatherCard';
import { TrackingSuggestions } from '@/components/TrackingSuggestions';
import { useAuth } from '@/lib/auth';
import { loadDone, loadTasks } from '@/lib/myDay';
import { localDateKey, progress } from '@/lib/myDayLogic';
import { dismiss, wasDismissed } from '@/lib/suggestions';
import { takeFlash } from '@/lib/flash';
import { localeTag, nowHeading } from '@/i18n/core';
import { formatWeight, isUnit } from '@/lib/weight';
import { dayTotal, localIso, type SaltDay } from '@/lib/saltLog';
import { loadSalt } from '@/lib/saltLogData';
import { useI18n } from '@/i18n/I18nProvider';
import { supabase } from '@/lib/supabase';
import { displayPhone, relationshipLabel } from '@/lib/contactLogic';
import { Contact, loadContactsOrCopy } from '@/lib/emergencyContacts';
import { emergencyView, EMERGENCY, LISTED_EMERGENCY } from '@/content/emergency';
import { emergencyDialFor } from '@/content/emergencyDial';
import { dialText } from '@/i18n/dialText';
import { DEFAULT_CARDS, hiddenCards, loadCards, type TodayCard } from '@/lib/todayCards';
import { font, space, useColors } from '@/theme/tokens';

type MyDayState = { done: number; total: number; any: boolean } | null | 'error';
type LatestWeight = { weight_kg: number; entered_unit: string; taken_at: string } | null | 'error';
type SaltToday = SaltDay | null | 'error' | undefined;
type Latest = { systolic: number; diastolic: number; taken_at: string } | null | 'error';

export default function Today() {
  const { t, date, lang } = useI18n();
  // The heading shows the real weekday, date and 24-hour time. It ticks on each minute and refreshes when the app returns to the foreground or this screen comes into view.
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => setClock(new Date());
    const schedule = () => { id = setTimeout(() => { tick(); schedule(); }, 60000 - (Date.now() % 60000) + 50); };
    schedule();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') tick(); });
    return () => { clearTimeout(id); sub.remove(); };
  }, []);
  useFocusEffect(useCallback(() => { setClock(new Date()); }, []));
  const [bp, setBp] = useState<Latest>(null);
  const [wt, setWt] = useState<LatestWeight>(null);
  const [wtLoaded, setWtLoaded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const color = useColors();
  const { session, aal, needsMfa } = useAuth();
  const uid = session?.user.id;
  const [tipGone, setTipGone] = useState(true); // hidden until we know it was not dismissed
  useEffect(() => { if (uid) void wasDismissed('two-step', uid).then(setTipGone); }, [uid]);
  const showTip = !tipGone && aal === 'aal1' && !needsMfa;
  const [people, setPeople] = useState<Contact[] | null>(null);
  const [country, setCountry] = useState<string | null | undefined>(undefined);
  const [flash, setFlashMsg] = useState<string | null>(null);
  const [myDay, setMyDay] = useState<MyDayState>(null);
  const [salt, setSalt] = useState<SaltToday>(undefined);
  const [profName, setProfName] = useState<string | null>(null);
  // Which cards show first (device-only choice). undefined until loaded; null means no saved choice, so the short default.
  const [chosen, setChosen] = useState<TodayCard[] | null | undefined>(undefined);
  const [moreOpen, setMoreOpen] = useState(false);
  useFocusEffect(useCallback(() => {
    let alive = true;
    if (uid) void loadCards(uid).then((c) => { if (alive) setChosen(c); });
    return () => { alive = false; };
  }, [uid]));

  // A confirmation from the screen the person just came from (for example "Profile saved."), shown for 6 seconds.
  useFocusEffect(useCallback(() => {
    const m = takeFlash();
    if (m) setFlashMsg(m);
  }, []));
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlashMsg(null), 6000);
    return () => clearTimeout(t);
  }, [flash]);

  useFocusEffect(useCallback(() => {
    let alive = true;
    if (uid) void loadContactsOrCopy(uid).then((r) => { if (alive) setPeople(r?.list ?? null); });
    supabase.from('profiles').select('country_code,name').maybeSingle().then(({ data }) => { if (alive) { setCountry(data?.country_code ?? null); setProfName((data as { name?: string | null } | null)?.name ?? null); } });
    return () => { alive = false; };
  }, [uid]));

  // "3 of 8 done today": only the tasks due today count.
  useFocusEffect(useCallback(() => {
    let alive = true;
    const n = new Date();
    void Promise.all([loadTasks(), loadDone(localDateKey(n))]).then(([tk, dn]) => {
      if (!alive) return;
      setMyDay(!tk || !dn ? 'error' : { ...progress(tk, dn, n), any: tk.length > 0 });
    });
    return () => { alive = false; };
  }, []));

  // Today's saved sodium (official numbers only), so the log does not need opening.
  useFocusEffect(useCallback(() => {
    let alive = true;
    void loadSalt().then((r) => { if (alive) setSalt(r === null ? 'error' : dayTotal(r, localIso(new Date()))); });
    return () => { alive = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    let alive = true;
    supabase.from('bp_readings').select('systolic,diastolic,taken_at').order('taken_at', { ascending: false }).limit(1)
      .then(({ data, error }) => {
        if (!alive) return;
        setBp(error ? 'error' : (data?.[0] ?? null));
        setLoaded(true);
      });
    return () => { alive = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    let alive = true;
    supabase.from('weight_readings').select('weight_kg,entered_unit,taken_at').order('taken_at', { ascending: false }).limit(1)
      .then(({ data, error }) => {
        if (!alive) return;
        setWt(error ? 'error' : (data?.[0] ? { ...data[0], weight_kg: Number(data[0].weight_kg) } : null));
        setWtLoaded(true);
      });
    return () => { alive = false; };
  }, []));

  const ev = emergencyView(country);
  const emergencyNote = ev.kind === 'supported' ? t('today.emergencyNoteNumber', { number: EMERGENCY[ev.country].number }) : ev.kind === 'listed' ? t('today.emergencyNoteNumber', { number: LISTED_EMERGENCY[ev.code].number }) : t('today.emergencyNoteGeneric');
  const cardEl: Record<TodayCard, ReactNode> = {
    mood: <MoodCheckin uid={uid} name={profName} now={clock} firstContactId={people?.[0]?.id ?? null} />,
    weather: <WeatherCard />,
    people: (
          <>
          <Card title={t('today.peopleTitle')} icon="👥" accent="teal" onPress={() => router.push('/feature/my-people')}>
            <CardNote>{people && people.length ? t('today.peopleNoteSome') : t('today.peopleNoteNone')}</CardNote>
          </Card>
          {people?.map((c) => <ContactRow key={c.id} c={c} />)}
          </>
        ),
    myday: (
          <>
          <Card title={t('myday.title')} icon="✅" accent="blue" onPress={() => router.push('/feature/my-day')}>
            <CardNote>{myDay === null ? t('myday.cardLoading') : myDay === 'error' ? t('myday.cardError') : !myDay.any ? t('myday.cardNone') : myDay.total === 0 ? t('myday.cardNoneToday') : t('myday.progress', { done: myDay.done, total: myDay.total })}</CardNote>
          </Card>
          </>
        ),
    salt: (
          <>
          <Card title={t('today.saltTitle')} icon="🧂" accent="blue" onPress={() => router.push('/feature/salt-log')}>
            {salt && salt !== 'error' ? (
              <>
                <CardValue accent="blue" unit={t('salt.mgSodium')}>{salt.mg}</CardValue>
                <CardNote>{t('plate.scan.totalNote', { counted: String(salt.counted), of: String(salt.total), missing: String(salt.missing) })}</CardNote>
              </>
            ) : (
              <CardNote>{salt === undefined ? t('today.bpLoading') : salt === 'error' ? t('today.saltError') : t('today.saltNone')}</CardNote>
            )}
          </Card>
          <BigButton label={t('today.saltAdd')} onPress={() => router.push('/feature/plate-scan')} />
          </>
        ),
    bp: (
          <>
          <Card title={t('today.bpTitle')} icon="❤️" accent="red" onPress={() => router.push('/feature/blood-pressure')}>
            {bp && bp !== 'error' ? (
              <>
                <CardValue accent="red" unit="mmHg">{bp.systolic}/{bp.diastolic}</CardValue>
                <CardNote>{t('today.bpLast', { date: date(bp.taken_at) })}</CardNote>
              </>
            ) : (
              <CardNote>{!loaded ? t('today.bpLoading') : bp === 'error' ? t('today.bpError') : t('today.bpNone')}</CardNote>
            )}
          </Card>
          </>
        ),
    weight: (
          <>
          <Card title={t('weight.title')} icon="⚖️" accent="blue" onPress={() => router.push('/feature/weight')}>
            {wt && wt !== 'error' ? (
              <>
                <CardValue accent="blue" unit={isUnit(wt.entered_unit) ? wt.entered_unit : 'kg'}>{formatWeight(wt.weight_kg, isUnit(wt.entered_unit) ? wt.entered_unit : 'kg', localeTag(lang))}</CardValue>
                <CardNote>{t('today.weightLast', { date: date(wt.taken_at) })}</CardNote>
              </>
            ) : (
              <CardNote>{!wtLoaded ? t('today.bpLoading') : wt === 'error' ? t('today.weightError') : t('today.weightNone')}</CardNote>
            )}
          </Card>
          </>
        ),
    conditions: (
          <>
          <Card title={t('today.conditionsTitle')} icon="🩺" accent="blue" onPress={() => router.push('/feature/conditions')}>
            <CardNote>{t('today.conditionsNote')}</CardNote>
          </Card>
          </>
        ),
  };
  // Emergency services is not a choice: it always shows. Cards not chosen sit under More.
  const shown = chosen === undefined ? null : (chosen ?? DEFAULT_CARDS);
  const more = shown ? hiddenCards(shown) : [];
  const topCards = shown ? shown.filter((c) => c === 'mood' || c === 'weather') : [];
  const listCards = shown ? shown.filter((c) => c !== 'mood' && c !== 'weather') : [];
  return (
    <ScrollView>
      <Screen>
        <H1>{nowHeading(clock, lang)}</H1>
        {flash ? (
          <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={t('today.dismissHint', { message: flash })} onPress={() => setFlashMsg(null)}
            style={{ backgroundColor: color.primaryTint, borderColor: color.primary, borderWidth: 2, borderRadius: 16, padding: space.m, minHeight: 56, justifyContent: 'center' }}>
            <Text style={{ fontSize: font.label, color: color.text, fontWeight: '600' }}>{flash}</Text>
          </Pressable>
        ) : null}
        {showTip ? (
          <Suggestion label={t('today.extraProtection')} title={t('today.twoStepTitle')} body={t('today.twoStepBody')}
            action={t('today.turnOn')} onAction={() => router.push('/feature/two-step')} onDismiss={() => { setTipGone(true); if (uid) void dismiss('two-step', uid); }} />
        ) : null}
        {topCards.map((c) => <View key={c}>{cardEl[c]}</View>)}
        <H2>{t('today.yourHealth')}</H2>
        <View style={{ gap: 16 }}>
          <Card title={t('today.emergencyTitle')} icon="🚨" tone="danger" onPress={() => router.push('/feature/emergency')}>
            <CardNote>{emergencyNote}</CardNote>
          </Card>
          {emergencyDialFor(country).slice(0, 2).map((d) => (
            <BigButton variant="danger" key={d.tel} label={dialText(t, d)} onPress={() => { Linking.openURL(d.tel).catch(() => {}); }} />
          ))}
          {listCards.map((c) => <View key={c} style={{ gap: 16 }}>{cardEl[c]}</View>)}
          {shown && more.length ? <BigButton variant="secondary" label={moreOpen ? t('cards.less') : t('cards.more')} onPress={() => setMoreOpen(!moreOpen)} /> : null}
          {shown && moreOpen ? more.map((c) => <View key={c} style={{ gap: 16 }}>{cardEl[c]}</View>) : null}
          <BigButton variant="secondary" label={t('cards.choose')} onPress={() => router.push('/feature/choose-cards')} />
        </View>
        <TrackingSuggestions />
        <DisclaimerFooter />
        <View style={{ height: 110 }} />
      </Screen>
    </ScrollView>
  );
}
