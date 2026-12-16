import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ReadText';
import { useI18n } from '@/i18n/I18nProvider';
import { calendarDate } from '@/i18n/core';
import type { Key } from '@/i18n/strings/en';
import { localDateKey } from '@/lib/myDayLogic';
import { actionHref, dayPart, firstName, clearMood, loadMoods, MOOD_ACTIONS, MOOD_ICON, MOOD_MUSIC, MOODS, promptIndex, saveMood, weekStrip, withoutAnswer, type Entries, type Mood, type MoodAction } from '@/lib/moodCheckin';
import { font, space, useColors } from '@/theme/tokens';

const ACTION_KEY: Record<MoodAction, Key> = {
  myDay: 'mood.act.myDay', appointment: 'mood.act.appointment', callSomeone: 'mood.act.callSomeone', addRest: 'mood.act.addRest',
  moveTask: 'mood.act.moveTask', breathe: 'mood.act.breathe', emergency: 'mood.act.emergency', needTalk: 'mood.act.needTalk',
};

// Daily check-in on Today. Six big tiles (icon plus a word), one answer a day, kept on this device only.
// The reply is a fixed text and the shortcuts open screens that already exist. Nothing here scores, labels or diagnoses.
export function MoodCheckin({ uid, name, now, firstContactId }: { uid: string | undefined; name: string | null | undefined; now: Date; firstContactId: string | null }) {
  const { t, lang } = useI18n();
  const color = useColors();
  const [entries, setEntries] = useState<Entries>({});
  const [speaking, setSpeaking] = useState(false);
  const today = localDateKey(now);
  useEffect(() => { if (uid) void loadMoods(uid).then(setEntries); }, [uid]);
  useEffect(() => () => { Speech.stop(); }, []);

  const chosen = entries[today] ?? null;
  const who = firstName(name);
  const part = dayPart(now.getHours());
  const greeting = who ? t(`mood.greetName.${part}` as Key, { name: who }) : t(`mood.greet.${part}` as Key);
  const prompt = t(`mood.prompt.${promptIndex(today)}` as Key);
  const strip = weekStrip(entries, now);
  const moodWord = (m: Mood) => t(`mood.${m}` as Key);

  async function pick(m: Mood) {
    Speech.stop(); setSpeaking(false);
    // A tap on the ticked tile takes the answer back. A tap on another tile changes it. Shown at once, then saved.
    if (entries[today] === m) {
      setEntries((e) => withoutAnswer(e, today));
      if (uid) setEntries(await clearMood(uid, today));
      return;
    }
    setEntries((e) => ({ ...e, [today]: m }));
    if (uid) setEntries(await saveMood(uid, today, m));
  }
  // Speech only starts when the person taps the button. It never starts by itself.
  function toggleRead() {
    if (speaking) { Speech.stop(); setSpeaking(false); return; }
    const text = chosen
      ? [t(`mood.reply.${chosen}` as Key), ...(chosen === 'off' ? [t('mood.offNote')] : []), ...MOOD_ACTIONS[chosen].map((a) => t(ACTION_KEY[a]))].join('. ')
      : [greeting, prompt, ...MOODS.map(moodWord)].join('. ');
    setSpeaking(true);
    Speech.speak(text, { language: lang, onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false), onError: () => setSpeaking(false) });
  }

  return (
    <View accessibilityLabel={t('mood.title')} style={{ backgroundColor: color.surface, borderColor: color.outline, borderWidth: 2, borderRadius: 20, padding: space.m, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: font.h2, fontWeight: '800', color: color.text }}>{greeting}</Text>
      <Text style={{ fontSize: font.label, fontWeight: '600', color: color.text }}>{prompt}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {MOODS.map((m) => {
          const on = chosen === m;
          return (
            <Pressable key={m} accessibilityRole="button" accessibilityLabel={moodWord(m)} accessibilityState={{ selected: on }} accessibilityHint={on ? t('mood.changeHint') : undefined} onPress={() => void pick(m)}
              style={{ flexGrow: 1, flexBasis: '45%', minHeight: 72, minWidth: 130, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16,
                borderWidth: on ? 4 : 2, borderColor: on ? color.primary : color.outline, backgroundColor: on ? color.primaryTint : color.surface }}>
              <Text accessible={false} style={{ fontSize: 32 }}>{MOOD_ICON[m]}</Text>
              <Text style={{ flexShrink: 1, fontSize: font.label, fontWeight: '700', color: color.text }}>{on ? '✓ ' : ''}{moodWord(m)}</Text>
            </Pressable>
          );
        })}
      </View>
      {chosen ? <Text style={{ fontSize: font.body, color: color.muted }}>{t('mood.changeHint')}</Text> : null}
      {chosen ? (
        <View style={{ gap: 12 }}>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: font.label, fontWeight: '700', color: color.text }}>{t(`mood.reply.${chosen}` as Key)}</Text>
          {chosen === 'off' ? <Text style={{ fontSize: font.body, color: color.text }}>{t('mood.offNote')}</Text> : null}
          {/* Text stays the dark text colour (17:1). Blue or red is only on the border, never the only cue. */}
          {MOOD_ACTIONS[chosen].map((a, i) => {
            const urgent = a === 'emergency' || a === 'needTalk';
            return (
              <Pressable key={a} accessibilityRole="button" accessibilityLabel={t(ACTION_KEY[a])} onPress={() => router.push(actionHref(a, firstContactId) as never)}
                style={{ minHeight: 72, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 16, borderColor: urgent ? color.danger : color.primary,
                  borderWidth: i === 0 || urgent ? 4 : 2, backgroundColor: color.surface }}>
                <Text style={{ fontSize: font.label, fontWeight: '800', color: color.text }}>{t(ACTION_KEY[a])}</Text>
              </Pressable>
            );
          })}
          {MOOD_MUSIC[chosen] ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('mood.act.music')} onPress={() => router.push({ pathname: '/feature/music', params: { kind: MOOD_MUSIC[chosen] as string } } as never)}
              style={{ minHeight: 72, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 16, borderColor: color.primary, borderWidth: 2, backgroundColor: color.surface }}>
              <Text style={{ fontSize: font.label, fontWeight: '800', color: color.text }}>🎵 {t('mood.act.music')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={speaking ? t('mood.stopRead') : t('mood.read')} onPress={toggleRead}
        style={{ minHeight: 56, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 16, borderRadius: 16, borderWidth: 2, borderColor: color.primary }}>
        <Text style={{ fontSize: font.body, fontWeight: '700', color: color.text }}>🔊 {speaking ? t('mood.stopRead') : t('mood.read')}</Text>
      </Pressable>
      <View accessibilityLabel={t('mood.week')} style={{ gap: 6 }}>
        <Text style={{ fontSize: font.body, fontWeight: '700', color: color.text }}>{t('mood.week')}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {strip.map((d) => {
            const day = calendarDate(d.date, lang, { weekday: 'long' });
            return (
              <View key={d.dateKey} accessible accessibilityLabel={d.mood ? t('mood.dayA11y', { day, mood: moodWord(d.mood) }) : t('mood.dayNone', { day })} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ fontSize: 24 }}>{d.mood ? MOOD_ICON[d.mood] : '–'}</Text>
                <Text style={{ fontSize: font.body, color: color.muted }}>{calendarDate(d.date, lang, { weekday: 'short' })}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <Text style={{ fontSize: font.body, color: color.muted }}>{t('mood.deviceNote')}</Text>
    </View>
  );
}
