import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';
import { ATTRIBUTION_URL, fetchWeather, loadEnabled, loadUnit, otherUnit, saveEnabled, saveUnit, showTemp, SKY_ICON, type Unit, type Weather } from '@/lib/weather';
import { font, space, useColors } from '@/theme/tokens';

type State = 'idle' | 'loading' | 'ready' | 'denied' | 'error' | 'nolocation';

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => { const t = setTimeout(() => reject(new Error('timeout')), ms); p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); });

// Weather where the phone is right now, so it follows the person from city to city.
// Location is asked only after a tap. The position is rounded, sent to Open-Meteo and dropped: no place is stored anywhere.
// The tap on the number switches between Celsius and Fahrenheit and the choice is kept on this device.
export function WeatherCard() {
  const { t } = useI18n();
  const color = useColors();
  const [state, setState] = useState<State>('idle');
  const [weather, setWeather] = useState<Weather | null>(null);
  const [unit, setUnit] = useState<Unit>('C');
  const [why, setWhy] = useState(''); // the browser's own reason when it could not find the position (web only)
  const run = useRef(0);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const load = useCallback(async (ask: boolean) => {
    const id = ++run.current;
    const live = () => alive.current && id === run.current;
    setState('loading'); setWhy('');
    try {
      const perm = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
      if (!live()) return;
      if (perm.status !== 'granted') { setState(ask ? 'denied' : 'idle'); return; }
      let pos: Location.LocationObject;
      try { pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 20000); }
      catch (e) { if (live()) { const c = e as { code?: number; message?: string }; setWhy(c?.code ? `${c.code}: ${c.message ?? ''}`.trim() : ''); setState('nolocation'); } return; }
      if (!live()) return;
      const w = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
      if (!live()) return;
      setWeather(w); setState('ready'); void saveEnabled(true);
    } catch { if (live()) setState('error'); }
  }, []);

  // On open: remember the unit; if the person already allowed it, refresh by itself. Never asks for permission here.
  useEffect(() => {
    void loadUnit().then((u) => { if (alive.current) setUnit(u); });
    void loadEnabled().then((on) => { if (on && alive.current) void load(false); });
  }, [load]);

  function flip() { const u = otherUnit(unit); setUnit(u); void saveUnit(u); }
  function turnOff() { run.current++; setWeather(null); setState('idle'); void saveEnabled(false); }

  const outline = { minHeight: 64, justifyContent: 'center' as const, alignSelf: 'flex-start' as const, paddingHorizontal: 16, borderRadius: 16, borderWidth: 2, borderColor: color.primary, backgroundColor: color.surface };
  const btn = (label: string, onPress: () => void, strong = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[outline, strong ? { borderWidth: 4, alignSelf: 'stretch' as const } : null]}>
      <Text style={{ fontSize: font.label, fontWeight: '800', color: color.text }}>{label}</Text>
    </Pressable>
  );
  const credit = (
    <Pressable accessibilityRole="link" accessibilityLabel={t('weather.credit')} onPress={() => { Linking.openURL(ATTRIBUTION_URL).catch(() => {}); }} style={{ minHeight: 48, justifyContent: 'center' }}>
      <Text style={{ fontSize: font.body, color: color.muted, textDecorationLine: 'underline' }}>{t('weather.credit')}</Text>
    </Pressable>
  );

  return (
    <View accessibilityLabel={t('weather.title')} style={{ backgroundColor: color.surface, borderColor: color.outline, borderWidth: 2, borderRadius: 20, padding: space.m, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: font.h2, fontWeight: '800', color: color.text }}>{t('weather.title')}</Text>
      {state === 'idle' ? (
        <>
          <Text style={{ fontSize: font.body, color: color.text }}>{t('weather.intro')}</Text>
          {btn(t('weather.show'), () => void load(true), true)}
        </>
      ) : null}
      {state === 'loading' ? <Text accessibilityLiveRegion="polite" style={{ fontSize: font.label, fontWeight: '600', color: color.text }}>{t('weather.loading')}</Text> : null}
      {state === 'denied' || state === 'error' || state === 'nolocation' ? (
        <>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: font.label, fontWeight: '600', color: color.text }}>{t(state === 'denied' ? 'weather.denied' : state === 'error' ? 'weather.error' : 'weather.noLocation')}</Text>
          {state === 'nolocation' && Platform.OS === 'web' ? <Text style={{ fontSize: font.body, color: color.text }}>{t('weather.macHint')}</Text> : null}
          {state === 'nolocation' && why ? <Text style={{ fontSize: font.body, color: color.muted }}>{why}</Text> : null}
          {btn(t('weather.retry'), () => void load(true), true)}
        </>
      ) : null}
      {state === 'ready' && weather ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={t(unit === 'C' ? 'weather.toF' : 'weather.toC', { temp: showTemp(weather.tempC, unit) })} onPress={flip}
            style={{ minHeight: 96, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, borderWidth: 4, borderColor: color.primary, backgroundColor: color.primaryTint }}>
            <Text accessible={false} style={{ fontSize: 44 }}>{SKY_ICON[weather.sky]}</Text>
            <View style={{ flexShrink: 1 }}>
              <Text style={{ fontSize: font.h1, fontWeight: '800', color: color.text }}>{showTemp(weather.tempC, unit)}</Text>
              <Text style={{ fontSize: font.label, fontWeight: '600', color: color.text }}>{t(`weather.sky.${weather.sky}` as Key)}</Text>
            </View>
          </Pressable>
          <Text style={{ fontSize: font.body, color: color.muted }}>{t('weather.tapUnit')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {btn(t('weather.update'), () => void load(false))}
            {btn(t('weather.turnOff'), turnOff)}
          </View>
        </>
      ) : null}
      <Text style={{ fontSize: font.body, color: color.muted }}>{t('weather.sentNote')}</Text>
      {credit}
    </View>
  );
}
