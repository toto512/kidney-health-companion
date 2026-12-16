import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { Text } from '@/components/ReadText';
import { BigButton, Body, DisclaimerFooter, H1, H2, Panel, Screen } from '@/components/ui';
import { MORE_STATIONS, MUSIC, MUSIC_SOURCES, trackUrl, type MusicKind } from '@/content/freeMusic';
import { useI18n } from '@/i18n/I18nProvider';
import { font, useColors } from '@/theme/tokens';

// Free-licence music only (see src/content/freeMusic.ts). Nothing plays until the person taps Play. Nothing is saved.
export default function Music() {
  const { t } = useI18n();
  const color = useColors();
  const { kind: raw } = useLocalSearchParams<{ kind?: string }>();
  const kind: MusicKind = raw === 'lively' ? 'lively' : 'gentle';
  const list = MUSIC[kind];
  const [i, setI] = useState(0);
  const [wanted, setWanted] = useState(false); // true once the person has tapped Play, false after Stop
  const [failed, setFailed] = useState(false);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const loadedIdx = useRef<number | null>(null);
  const track = list[i];

  useEffect(() => { void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => undefined); }, []);

  function start(idx: number) {
    setFailed(false);
    try {
      player.replace(trackUrl(list[idx]));
      loadedIdx.current = idx;
      player.play();
      setWanted(true);
    } catch { setFailed(true); setWanted(false); }
  }
  function toggle() {
    if (wanted) { player.pause(); setWanted(false); return; }
    if (loadedIdx.current === i) { player.play(); setWanted(true); } else start(i);
  }
  function next() {
    const n = (i + 1) % list.length;
    setI(n);
    if (wanted) start(n); else loadedIdx.current = null;
  }
  // Move on to the next piece when one ends (only while the person has asked for music).
  useEffect(() => { if (wanted && status.didJustFinish) next(); }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps
  // A source that cannot load: say so plainly instead of staying silent.
  useEffect(() => { if (status.error) { setFailed(true); setWanted(false); } }, [status.error]);

  const src = MUSIC_SOURCES[track.item];
  return (
    <ScrollView>
      <Screen>
        <H1>{t(kind === 'lively' ? 'music.lively' : 'music.gentle')}</H1>
        <Panel>
          <Text style={{ fontSize: font.body, color: color.muted }}>{t('music.track', { n: String(i + 1), total: String(list.length) })}</Text>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 28, lineHeight: 36, fontWeight: '800', color: color.text }}>{track.title}</Text>
          <Text style={{ fontSize: font.body, color: color.muted }}>{track.by}</Text>
        </Panel>
        <BigButton label={wanted ? t('music.stop') : t('music.play')} onPress={toggle} />
        <BigButton variant="secondary" label={t('music.next')} onPress={next} />
        {failed ? <Body tone="danger">{t('music.error')}</Body> : null}
        <Body>{t('music.note')}</Body>
        <Body>{t('music.free', { licence: src.licence })}</Body>
        <View style={{ gap: 12 }}>
          <H2>{t('music.more')}</H2>
          <Body>{t('music.moreNote')}</Body>
          {MORE_STATIONS.map((s) => (
            <BigButton key={s.id} variant="secondary" label={s.name} onPress={() => void Linking.openURL(s.url)} />
          ))}
        </View>
        <DisclaimerFooter />
      </Screen>
    </ScrollView>
  );
}
