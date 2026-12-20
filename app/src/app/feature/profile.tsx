import { router } from 'expo-router';
import { setFlash } from '@/lib/flash';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Select } from '@/components/Select';
import { BigButton, Body, DisclaimerFooter, Field, H1, FieldError, Panel, Screen, SectionHeader, Segmented as UnitToggle } from '@/components/ui';
import { WORLD_COUNTRIES } from '@/content/countries';
import { useAuth } from '@/lib/auth';
import { countryLabel } from '@/i18n/labels';
import { sexLabel, stepLabel, trError } from '@/i18n/labels';
import { useI18n } from '@/i18n/I18nProvider';
import { LANGUAGES } from '@/i18n/core';
import { birthYears, cmToFeetInches, countryName, heightCmOptions, HeightUnit, isSupported, joinDob, kgToLb, parseDobText, parseHeightCm, parseProfile, parseWeightKg, PROFILE_FIELD_ORDER, ProfileField, profileErrors, SEX_OPTIONS, splitDob, WeightUnit } from '@/lib/profile';
import { font, useColors } from '@/theme/tokens';
import { supabase } from '@/lib/supabase';
import { useTextSize } from '@/lib/textSize';
import { TEXT_STEPS, TEXT_STEP_LABELS } from '@/theme/textSize';

const UNITS_KEY = 'profile.units';

// Changing the text size redraws every screen from scratch (see TextSizeProvider), which would clear the form.
// The form is copied here at the moment of the tap and restored by the new copy of the screen. Also used when the person opens My people or Two-step from this page and comes back. Valid for 30 minutes, used once.
type Draft = { dobType?: boolean; hType?: boolean; name: string; dob: string; height: string; heightFt: string; heightIn: string; weight: string; hUnit: HeightUnit; wUnit: WeightUnit; country: string; sex: string; cmDb: number | null; kgDb: number | null };
let keep: { at: number; d: Draft } | null = null;
const takeDraft = (): Draft | null => {
  const k = keep; keep = null;
  return k && Date.now() - k.at < 30 * 60 * 1000 ? k.d : null;
};

// Country decides which approved medicine list and official sources the app will use later.
export default function Profile() {
  const { t, lang, setLang } = useI18n();
  const color = useColors();
  const [restored] = useState(takeDraft);
  const skipH = useRef(!!restored), skipW = useRef(!!restored); // a restored form keeps what was typed on the first run
  const [name, setName] = useState(restored?.name ?? '');
  const [dob, setDob] = useState(restored?.dob ?? '');
  const [height, setHeight] = useState(restored?.height ?? '');
  const [heightFt, setHeightFt] = useState(restored?.heightFt ?? '');
  const [heightIn, setHeightIn] = useState(restored?.heightIn ?? '');
  const [weight, setWeight] = useState(restored?.weight ?? '');
  const [hUnit, setHUnit] = useState<HeightUnit>(restored?.hUnit ?? 'cm');
  const [wUnit, setWUnit] = useState<WeightUnit>(restored?.wUnit ?? 'kg');
  const [cmDb, setCmDb] = useState<number | null>(restored?.cmDb ?? null);
  const [kgDb, setKgDb] = useState<number | null>(restored?.kgDb ?? null);
  const [country, setCountry] = useState(restored?.country ?? '');
  const [sex, setSex] = useState(restored?.sex ?? '');
  // Date of birth and height are chosen from lists by default. Typing stays as a fallback (flexible formats, see lib/profile.ts).
  const today = new Date();
  const [dobType, setDobType] = useState(restored?.dobType ?? false);
  const [hType, setHType] = useState(restored?.hType ?? false);
  const initPick = splitDob(restored?.dob ?? '', restored?.country ?? '', today);
  const [pd, setPd] = useState(initPick.d), [pm, setPm] = useState(initPick.m), [py, setPy] = useState(initPick.y);
  // A box shows its problem after the person leaves it, and every box shows its problem once Save was tapped.
  const [touched, setTouched] = useState<Partial<Record<ProfileField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const touch = (f: ProfileField) => setTouched((p) => (p[f] ? p : { ...p, [f]: true }));
  const { profileComplete, refreshProfile } = useAuth();
  const { step: textStep, setStep: setTextStep } = useTextSize();
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('profiles').select('name,dob,sex_at_birth,height_cm,weight_kg,country_code').maybeSingle();
      if (error) { setErr(t('profile.errLoad')); return; }
      if (data && !restored) {
        setName(data.name ?? ''); setDob(data.dob ?? ''); { const sp = splitDob(data.dob ?? '', data.country_code, new Date()); setPy(sp.y); setPm(sp.m); setPd(sp.d); } setCountry(data.country_code ?? ''); setSex(data.sex_at_birth ?? '');
        setCmDb(data.height_cm != null ? Number(data.height_cm) : null); setKgDb(data.weight_kg != null ? Number(data.weight_kg) : null);
      }
    })();
  }, []);

  // Remembered unit choice. Not sensitive, so plain local storage is fine.
  useEffect(() => {
    AsyncStorage.getItem(UNITS_KEY).then((v) => {
      try {
        const u = v ? JSON.parse(v) : null;
        if (restored) return;
        if (u?.h === 'ft' || u?.h === 'cm') setHUnit(u.h);
        if (u?.w === 'lb' || u?.w === 'kg') setWUnit(u.w);
      } catch { /* ignore a bad stored value */ }
    }).catch(() => {});
  }, []);

  // Show the stored canonical values in the chosen units whenever the unit or the loaded value changes.
  useEffect(() => {
    if (skipH.current) { skipH.current = false; return; }
    if (cmDb == null) return;
    if (hUnit === 'cm') setHeight(String(cmDb));
    else { const f = cmToFeetInches(cmDb); if (hType) { setHeightFt(`${f.ft} ft ${f.inch} in`); setHeightIn(''); } else { setHeightFt(String(f.ft)); setHeightIn(String(f.inch)); } }
  }, [hUnit, cmDb, hType]);
  useEffect(() => {
    if (skipW.current) { skipW.current = false; return; }
    if (kgDb == null) return;
    setWeight(String(wUnit === 'kg' ? kgDb : kgToLb(kgDb)));
  }, [wUnit, kgDb]);

  function pickUnits(h: HeightUnit, w: WeightUnit) {
    setErr(''); setMsg('');
    AsyncStorage.setItem(UNITS_KEY, JSON.stringify({ h, w })).catch(() => {});
  }
  // Clears a stale message as soon as the person edits anything.
  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setErr(''); setMsg(''); };
  const pickDob = (y: string, m: string, d: string) => {
    const j = joinDob(y, m, d);
    setPy(y); setPm(m); setPd(j ? String(Number(j.slice(8))) : d); setDob(j); setErr(''); setMsg('');
  };
  const toggleDob = () => {
    if (dobType) { const sp = splitDob(dob, country, today); setPy(sp.y); setPm(sp.m); setPd(sp.d); }
    setDobType(!dobType); setErr('');
  };
  const toggleHeight = () => {
    const cur = parseHeightCm(hUnit, height, heightFt, heightIn);
    if (cur !== null) setCmDb(cur); else { setHeight(''); setHeightFt(''); setHeightIn(''); }
    setHType(!hType); setErr('');
  };

  const remember = () => { keep = { at: Date.now(), d: { dobType, hType, name, dob, height, heightFt, heightIn, weight, hUnit, wUnit, country, sex, cmDb, kgDb } }; };

  // The date as understood, in words, shown only when the order of day and month was a guess.
  const dobParsed = parseDobText(dob, country, new Date());
  const dobRead = dobParsed?.ambiguous ? new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${dobParsed.iso}T00:00:00Z`)) : '';

  // One message per wrong box, already translated. A list that is not finished yet gets its own short message.
  const rawErrors = profileErrors({ name, dob, sex, height, heightFt, heightIn, heightUnit: hUnit, weight, weightUnit: wUnit, country }, new Date());
  const errors: Partial<Record<ProfileField, string>> = {};
  for (const k of PROFILE_FIELD_ORDER) if (rawErrors[k]) errors[k] = trError(t, rawErrors[k] as string);
  if (!dobType) { if (!pd || !pm || !py) errors.dob = t('profile.errDobPick'); else delete errors.dob; }
  if (!hType) {
    if (hUnit === 'cm' ? !height : !heightFt || !heightIn) errors.height = t('profile.errHeightPick'); else delete errors.height;
  }
  const bad = (f: ProfileField, always = false) => ((submitted || (!always && touched[f])) ? errors[f] : undefined);
  const monthName = (m0: number) => new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, m0, 1)));

  async function save() {
    setErr(''); setMsg(''); setSubmitted(true);
    if (PROFILE_FIELD_ORDER.some((k) => errors[k])) { setErr(t('profile.fixBelow')); return; }
    const r = parseProfile({ name, dob, sex, height, heightFt, heightIn, heightUnit: hUnit, weight, weightUnit: wUnit, country }, new Date());
    if (!r.ok) { setErr(trError(t, r.error)); return; }
    const wasNew = profileComplete === false;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('profiles').upsert({ user_id: u.user?.id, ...r.value });
    setBusy(false);
    if (error) { setErr(t('profile.errSave')); return; }
    setCmDb(r.value.height_cm); setKgDb(r.value.weight_kg);
    await refreshProfile();
    if (wasNew) { router.replace('/feature/my-people?first=1'); return; } // first login: next wizard step
    setFlash(t('profile.saved')); // the dashboard shows this for a few seconds so it is clear the save worked
    router.replace('/');
  }

  return (
    <ScrollView>
      <Screen>
        <H1>{t('profile.title')}</H1>
        {restored ? <Body tone="danger">{t('profile.notSavedYet')}</Body> : null}
        {profileComplete === false ? <Body>{t('profile.fillAll')}</Body> : null}
        <Panel>
          <SectionHeader icon="🌐" accent="blue">{t('language.title')}</SectionHeader>
          <Body>{t('language.intro')}</Body>
          <UnitToggle label={t('language.title')} value={lang} options={LANGUAGES.map((l) => ({ value: l.code, label: l.native }))} onChange={(l) => { void setLang(l).catch(() => {}); }} />
          {lang !== 'en' ? <Body>{t('language.review')}</Body> : null}
        </Panel>
        <Panel>
          <SectionHeader icon="🔠" accent="blue">{t('profile.textSize')}</SectionHeader>
          <Body>{t('profile.textSizeBody')}</Body>
          <UnitToggle label={t('profile.textSize')} value={textStep} options={TEXT_STEPS.map((s) => ({ value: s, label: stepLabel(t, s, TEXT_STEP_LABELS[s]) }))} onChange={(v) => { remember(); setTextStep(v); }} />
        </Panel>
        <Panel>
          <SectionHeader icon="👤" accent="blue">{t('profile.aboutYou')}</SectionHeader>
        <Select label={t('profile.country')} value={country} options={WORLD_COUNTRIES.map((c) => ({ value: c.code, label: countryLabel(c.code, lang, c.name) }))} onChange={edit(setCountry)} placeholder={t('profile.chooseCountry')} searchLabel={t('profile.typeCountry')} error={bad('country')} onClose={() => touch('country')} />
        {country && !isSupported(country) ? <Body>{t('profile.noContent', { country: countryLabel(country, lang, countryName(country)) })}</Body> : null}
        <Field label={t('profile.nameOpt')} value={name} onChangeText={edit(setName)} maxLength={80} error={bad('name')} onBlur={() => touch('name')} />
        <Select label={t('profile.sex')} value={sex} options={SEX_OPTIONS.map((o) => ({ value: o.value, label: sexLabel(t, o.value, o.label) }))} onChange={edit(setSex)} placeholder={t('profile.choose')} searchable={false} error={bad('sex')} onClose={() => touch('sex')} />
        {dobType ? (
          <>
            <Field label={t('profile.dob')} value={dob} onChangeText={edit(setDob)} placeholder="1950-03-27" maxLength={12} keyboardType="numbers-and-punctuation" error={bad('dob')} onBlur={() => touch('dob')} />
            {dobRead ? <Body>{t('profile.dobReadAs', { date: dobRead })}</Body> : null}
          </>
        ) : (
          <View accessibilityRole="none" style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontSize: font.label, fontWeight: '700', color: color.text }}>{t('profile.dobPick')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flexGrow: 1, flexBasis: 90 }}><Select label={t('profile.day')} value={pd} options={Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} onChange={(v) => pickDob(py, pm, v)} searchable={false} invalid={!!bad('dob', true)} /></View>
              <View style={{ flexGrow: 2, flexBasis: 140 }}><Select label={t('profile.month')} value={pm} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: monthName(i) }))} onChange={(v) => pickDob(py, v, pd)} searchable={false} invalid={!!bad('dob', true)} /></View>
              <View style={{ flexGrow: 1, flexBasis: 110 }}><Select label={t('profile.year')} value={py} options={birthYears(today).map((y) => ({ value: String(y), label: String(y) }))} onChange={(v) => pickDob(v, pm, pd)} invalid={!!bad('dob', true)} /></View>
            </View>
            {bad('dob', true) ? <FieldError>{bad('dob', true)}</FieldError> : null}
          </View>
        )}
        <BigButton variant="secondary" label={dobType ? t('profile.dobChoose') : t('profile.dobType')} onPress={toggleDob} />
        </Panel>
        <Panel>
          <SectionHeader icon="📏" accent="teal">{t('profile.body')}</SectionHeader>
        <UnitToggle label={t('profile.heightUnit')} value={hUnit} options={[{ value: 'cm', label: 'cm' }, { value: 'ft', label: t('profile.feetInches') }]} onChange={(v) => { const cur = parseHeightCm(hUnit, height, heightFt, heightIn); if (cur !== null) setCmDb(cur); else { setHeight(''); setHeightFt(''); setHeightIn(''); } setHUnit(v); pickUnits(v, wUnit); }} />
        {hType ? (
          hUnit === 'cm'
            ? <Field label={t('profile.heightCm')} value={height} onChangeText={edit(setHeight)} keyboardType="decimal-pad" maxLength={8} error={bad('height')} onBlur={() => touch('height')} />
            : <Field label={t('profile.heightFeet')} value={heightFt} onChangeText={edit(setHeightFt)} keyboardType="numbers-and-punctuation" maxLength={16} error={bad('height')} onBlur={() => touch('height')} />
        ) : hUnit === 'cm' ? (
          <Select label={t('profile.heightPick')} value={height} options={heightCmOptions(height).map((v) => ({ value: v, label: `${v} cm` }))} onChange={edit(setHeight)} error={bad('height', true)} />
        ) : (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flexGrow: 1, flexBasis: 120 }}><Select label={t('profile.feet')} value={heightFt} options={Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} ft` }))} onChange={edit(setHeightFt)} searchable={false} invalid={!!bad('height', true)} /></View>
              <View style={{ flexGrow: 1, flexBasis: 120 }}><Select label={t('profile.inches')} value={heightIn} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i), label: `${i} in` }))} onChange={edit(setHeightIn)} searchable={false} invalid={!!bad('height', true)} /></View>
            </View>
            {bad('height', true) ? <FieldError>{bad('height', true)}</FieldError> : null}
          </View>
        )}
        <BigButton variant="secondary" label={hType ? t('profile.heightChoose') : t('profile.heightType')} onPress={toggleHeight} />
        <UnitToggle label={t('profile.weightUnit')} value={wUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} onChange={(v) => { const cur = parseWeightKg(wUnit, weight); if (cur !== null) setKgDb(cur); else setWeight(''); setWUnit(v); pickUnits(hUnit, v); }} />
        <Field label={wUnit === 'kg' ? t('profile.weightKg') : t('profile.weightLb')} value={weight} onChangeText={edit(setWeight)} keyboardType="decimal-pad" maxLength={5} error={bad('weight')} onBlur={() => touch('weight')} />
        </Panel>
        {err ? <Body tone="danger">{err}</Body> : null}
        {msg ? <Body>{msg}</Body> : null}
        <BigButton label={busy ? t('profile.saving') : t('profile.save')} onPress={save} disabled={busy} />
        {profileComplete === false ? null : <>
          <BigButton variant="secondary" label={t('profile.myPeopleBtn')} onPress={() => { remember(); router.push('/feature/my-people'); }} />
          <BigButton variant="secondary" label={t('me.twoStep')} onPress={() => { remember(); router.push('/feature/two-step'); }} />
        </>}
        <BigButton variant="secondary" label={t('profile.backHealth')} onPress={() => router.replace('/')} />
        <DisclaimerFooter />
      </Screen>
    </ScrollView>
  );
}
