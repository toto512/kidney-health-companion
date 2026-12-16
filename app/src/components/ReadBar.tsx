import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';
import { hasVoiceFor, readOrder, speechChunks, type ReadItem } from '@/lib/readText';
import type { ReadEntry } from '@/lib/readScope';
import { useTextSize } from '@/lib/textSize';
import { font, MIN_TOUCH, space, useColors } from '@/theme/tokens';

// Regional codes: a bare "fr" can fall back to the wrong voice on iPhone.
const SPEECH_TAG = { en: 'en-US', fr: 'fr-FR', es: 'es-ES', he: 'he-IL' } as const;

const measureAll = (entries: Map<number, ReadEntry>): Promise<ReadItem[]> => Promise.all(
  [...entries.values()].filter((e) => e.text.trim()).map((e) => new Promise<ReadItem | null>((done) => {
    const t = setTimeout(() => done(null), 500);
    e.measure((x, y, w, h) => { clearTimeout(t); done(w > 0 && h > 0 ? { text: e.text, x, y } : null); });
  })),
).then((r) => r.filter((i): i is ReadItem => i !== null));

// Two buttons at the top of every screen: read the whole screen aloud (on-device voice, nothing sent anywhere) and Easy read On/Off.
// Speech starts only when the button is tapped. It stops on Stop, on leaving the screen, and when the app redraws.
export function ReadBar({ entries }: { entries: MutableRefObject<Map<number, ReadEntry>> }) {
  const { t, lang, rtl } = useI18n();
  const { easy, setEasy } = useTextSize();
  const color = useColors();
  const [reading, setReading] = useState(false);
  const [msg, setMsg] = useState<Key | null>(null);
  const run = useRef(0);

  const stop = useCallback(() => { run.current++; void Speech.stop(); setReading(false); }, []);
  useEffect(() => () => { void Speech.stop(); }, []);
  useFocusEffect(useCallback(() => () => { run.current++; void Speech.stop(); setReading(false); }, []));

  async function start() {
    const my = ++run.current;
    setMsg(null);
    const parts = readOrder(await measureAll(entries.current), rtl);
    if (my !== run.current) return;
    if (!parts.length) { setMsg('read.none'); return; }
    // Voice list: the web fills it late, so wait at most 300 ms and treat "unknown" as fine.
    const voices = await Promise.race([Speech.getAvailableVoicesAsync().catch(() => []), new Promise<never[]>((r) => setTimeout(() => r([]), 300))]);
    if (my !== run.current) return;
    if (!hasVoiceFor(voices, lang)) { setMsg('read.noVoice'); return; }
    const chunks = speechChunks(parts);
    setReading(true);
    const end = () => { if (run.current === my) setReading(false); };
    chunks.forEach((c, i) => Speech.speak(c, { language: SPEECH_TAG[lang], ...(i === chunks.length - 1 ? { onDone: end, onStopped: end } : {}), onError: end }));
  }

  const btn = { minHeight: MIN_TOUCH, borderRadius: 28, borderWidth: 2, borderColor: color.primary, paddingHorizontal: space.m, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={reading ? t('read.stop') : t('read.start')} onPress={() => (reading ? stop() : void start())}
        style={[btn, { backgroundColor: reading ? color.primary : color.primaryTint }]}>
        <Text style={{ fontSize: font.body, fontWeight: '700', color: reading ? color.primaryText : color.primary }}>{reading ? `⏹ ${t('read.stop')}` : `🔊 ${t('read.start')}`}</Text>
      </Pressable>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: easy }} accessibilityLabel={easy ? t('easy.on') : t('easy.off')} onPress={() => { stop(); setEasy(!easy); }}
        style={[btn, { backgroundColor: easy ? color.primary : color.primaryTint }]}>
        <Text style={{ fontSize: font.body, fontWeight: '700', color: easy ? color.primaryText : color.primary }}>{easy ? t('easy.on') : t('easy.off')}</Text>
      </Pressable>
      {msg || (reading && Platform.OS === 'ios') ? (
        <View style={{ flexBasis: '100%' }}>
          <Text accessibilityRole="alert" style={{ fontSize: font.body, color: color.text, fontWeight: '600' }}>{t(msg ?? 'read.silent')}</Text>
        </View>
      ) : null}
    </>
  );
}
