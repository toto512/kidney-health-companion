import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { ConditionTiles } from '@/components/ConditionTiles';
import { ReferenceBlock } from '@/components/ReferenceBlock';
import { BigButton, Body, DisclaimerFooter, H1, Panel, Screen, SectionHeader } from '@/components/ui';
import { CONDITIONS, EXTRAS, sourceReviewOverdue } from '@/content/conditions';
import { hasTiles } from '@/content/conditionTiles';
import { IL_FACTS } from '@/content/conditionsIL';
import { useI18n } from '@/i18n/I18nProvider';
import { useNames } from '@/i18n/useNames';
import { DraftNamesNote } from '@/components/DraftNamesNote';
import { OfficialQuote, useOfficial } from '@/components/OfficialText';
import { countryLabel } from '@/i18n/labels';
import { cardsFor } from '@/lib/conditionIds';
import { countryName, isSupported } from '@/lib/profile';
import { loadMyConditionIds } from '@/lib/userConditions';
import { supabase } from '@/lib/supabase';
import { AccentName, font, useColors } from '@/theme/tokens';

const ICON: Record<string, string> = { ckd: '🫘', gout: '🦶', hbp: '❤️', diabetes: '🩸', heart: '🫀' };
const ACCENT: Record<string, AccentName> = { ckd: 'teal', gout: 'orange', hbp: 'red', diabetes: 'purple', heart: 'red' };

// Shows only verbatim official quotes with link and check date. No advice, no numbers of ours.
export default function Conditions() {
  const color = useColors();
  const { t, lang } = useI18n();
  const names = useNames();
  const off = useOfficial();
  const [country, setCountry] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    supabase.from('profiles').select('country_code').maybeSingle().then(({ data }) => setCountry(data?.country_code ?? null));
  }, []);
  const [picked, setPicked] = useState<string[] | null | undefined>(undefined);
  useEffect(() => { void loadMyConditionIds().then(setPicked); }, []);
  const today = new Date();
  // Only the conditions this person picked get a card. Nobody sees a default list: with none picked (or the list unreadable) there are no cards.
  const cards = picked && picked.length ? cardsFor(picked, names.condition) : [];

  return (
    <ScrollView>
      <Screen>
        <H1>{t('cond.title')}</H1>
        <DraftNamesNote />
        {country === undefined ? <Body>{t('common.loading')}</Body> : null}
        {country === null ? (
          <>
            <Body>{t('cond.chooseCountry')}</Body>
            <BigButton label={t('cond.openProfile')} onPress={() => router.push('/feature/profile')} />
          </>
        ) : null}
        {country && !isSupported(country) && country !== 'IL' ? <Body>{t('cond.noCountry', { country: countryLabel(country, lang, countryName(country)) })}</Body> : null}
        {country === 'IL' ? (
          <>
            <Body>{t('cond.officialFor', { country: countryLabel(country, lang, countryName(country)) })}</Body>
            {picked !== undefined ? <BigButton variant="secondary" label={t('cond.choose')} onPress={() => router.push('/feature/choose-conditions')} /> : null}
            {picked === null ? <Body tone="danger">{t('cond.errLoad')}</Body> : null}
            {picked && picked.length === 0 ? <Body>{t('cond.nonePicked')}</Body> : null}
            {picked === undefined ? <Body>{t('common.loading')}</Body> : cards.map((card) => (
              <Panel key={card.key}>
                <SectionHeader icon={ICON[card.officialId] ?? '🩺'} accent={ACCENT[card.officialId] ?? 'blue'}>{card.label}</SectionHeader>
                {(IL_FACTS[card.officialId] ?? []).length === 0 ? <Body>{t('cond.noneYetIL')}</Body> : (IL_FACTS[card.officialId] ?? []).map((f) => (
                  <View key={f.url}>
                    {f.lang === 'he' ? <Body rtl>{'“'}{f.quote}{'”'}</Body> : <OfficialQuote en={f.quote} />}
                    <Body>{off.sourceLine(f.source)}</Body>
                    <Body>{off.reviewedLine(f.pageReviewed, f.checkedOn)}</Body>
                    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(f.url)} style={{ minHeight: 56, paddingVertical: 8, justifyContent: 'center' }}>
                      <Text style={{ fontSize: font.label, fontWeight: '700', color: color.primary, textDecorationLine: 'underline' }}>{t('cond.openPage')}</Text>
                    </Pressable>
                  </View>
                ))}
              </Panel>
            ))}
          </>
        ) : null}
        {isSupported(country) ? (
          <>
            <Body>{t('cond.officialFor', { country: countryLabel(country, lang, countryName(country)) })}</Body>
            {picked === undefined ? <Body>{t('common.loading')}</Body> : null}
            {picked && picked.length > 1 ? <Body>{t('cond.disagree')}</Body> : null}
            {picked !== undefined ? <BigButton variant="secondary" label={t('cond.choose')} onPress={() => router.push('/feature/choose-conditions')} /> : null}
            {picked === null ? <Body tone="danger">{t('cond.errLoad')}</Body> : null}
            {picked && picked.length === 0 ? <Body>{t('cond.nonePicked')}</Body> : null}
            {picked === undefined ? null : cards.map((card) => {
              const c = CONDITIONS.find((x) => x.id === card.officialId);
              if (!c) {
                return (
                  <Panel key={card.key}>
                    <SectionHeader icon="🩺" accent="blue">{card.label}</SectionHeader>
                    {hasTiles(card.officialId, country) ? <ConditionTiles country={country} condition={card.officialId} conditionLabel={card.label} accent="blue" others={cards.map((x) => ({ id: x.officialId, label: x.label }))} /> : <Body>{t('cond.noneYet')}</Body>}
                  </Panel>
                );
              }
              const f = c.facts[country];
              return (
                <Panel key={c.id}>
                  <SectionHeader icon={ICON[c.id] ?? '🩺'} accent={ACCENT[c.id] ?? 'blue'}>{names.condition(c.id, c.label)}</SectionHeader>
                  <OfficialQuote en={f.quote} />
                  {EXTRAS[`${c.id}.${country}`]?.symptoms ? (lang === 'en' ? <Body>{t('cond.symptoms', { q: EXTRAS[`${c.id}.${country}`].symptoms ?? '' })}</Body> : <><Body>{t('cond.symptomsLead')}</Body><OfficialQuote en={EXTRAS[`${c.id}.${country}`].symptoms ?? ''} /></>) : null}
                  {EXTRAS[`${c.id}.${country}`]?.getHelp ? (lang === 'en' ? <Body>{t('cond.getHelp', { q: EXTRAS[`${c.id}.${country}`].getHelp ?? '' })}</Body> : <><Body>{t('cond.getHelpLead')}</Body><OfficialQuote en={EXTRAS[`${c.id}.${country}`].getHelp ?? ''} /></>) : null}
                  <Body>{off.sourceLine(f.source, f.sourceType === 'charity' ? t('cond.charity') : '')}</Body>
                  <Body>{off.reviewedLine(f.pageReviewed, f.checkedOn)}</Body>
                  {sourceReviewOverdue(f, today) ? <Body tone="danger">{t('cond.overdue')}</Body> : null}
                  <Pressable accessibilityRole="link" onPress={() => Linking.openURL(f.url)} style={{ minHeight: 56, paddingVertical: 8, justifyContent: 'center' }}>
                    <Text style={{ fontSize: font.label, fontWeight: '700', color: color.primary, textDecorationLine: 'underline' }}>{t('cond.openPage')}</Text>
                  </Pressable>
                  <ReferenceBlock country={country} condition={c.id} accent={ACCENT[c.id] ?? 'blue'} />
                  {hasTiles(c.id, country) ? <ConditionTiles country={country} condition={c.id} conditionLabel={names.condition(c.id, c.label)} accent={ACCENT[c.id] ?? 'blue'} others={cards.map((x) => ({ id: x.officialId, label: x.label }))} /> : null}
                </Panel>
              );
            })}
          </>
        ) : null}
        <BigButton variant="secondary" label={t('profile.backHealth')} onPress={() => router.replace('/')} />
        <DisclaimerFooter />
      </Screen>
    </ScrollView>
  );
}
