import { builtHref } from '@/lib/featureRoutes';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { PixelRatio, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/ReadText';
import { browseLayout, GRID_GAP, TILE_PAD } from '@/lib/browseLayout';
import { CategoryBadge, DisclaimerFooter, H1, H2, Screen } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';
import { AccentName, font, Palette, useColors } from '@/theme/tokens';

// Labels are UI only. No health facts are shown until content is sourced and verified.
const CATEGORIES: { id: string; label: Key; icon: string; accent: AccentName }[] = [
  { id: 'conditions', label: 'today.conditionsTitle', icon: '🩺', accent: 'blue' },
  { id: 'medications', label: 'cat.medications', icon: '💊', accent: 'teal' },
  { id: 'blood-pressure', label: 'today.bpTitle', icon: '❤️', accent: 'red' },
  { id: 'blood-results', label: 'cat.bloodResults', icon: '🩸', accent: 'purple' },
  { id: 'food', label: 'cat.food', icon: '🍎', accent: 'orange' },
  { id: 'tasks', label: 'cat.tasks', icon: '✅', accent: 'blue' },
  { id: 'appointments', label: 'cat.appointments', icon: '📅', accent: 'indigo' },
  { id: 'my-people', label: 'today.peopleTitle', icon: '📞', accent: 'blue' },
];

export default function Browse() {
  const { t } = useI18n();
  const color = useColors();
  const { width } = useWindowDimensions();
  const labels = CATEGORIES.map((c) => t(c.label));
  const { columns, fontSize } = browseLayout(labels, width, font.label, PixelRatio.getFontScale());
  const s = useMemo(() => makeStyles(color), [color]);
  const wide = columns === 1;
  return (
    <ScrollView>
      <Screen>
        <H1>{t('browse.title')}</H1>
        <H2>{t('browse.categories')}</H2>
        <View style={s.grid}>
          {CATEGORIES.map((c) => (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={t(c.label)} style={[s.cell, wide ? s.cellWide : s.cellHalf]}
              onPress={() => { const built = builtHref(c.id); if (built) router.push(built); else router.push({ pathname: '/feature/[id]', params: { id: c.id } }); }}>
              <CategoryBadge icon={c.icon} accent={c.accent} size={52} />
              <Text style={[s.label, { fontSize, lineHeight: Math.round(fontSize * 1.25) }, wide && { flex: 1 }]}>{t(c.label)}</Text>
            </Pressable>
          ))}
        </View>
        <DisclaimerFooter />
        <View style={{ height: 110 }} />
      </Screen>
    </ScrollView>
  );
}

const makeStyles = (color: Palette) => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  // Icon on top, label right under it (top aligned), so labels line up across a row. One wide row per tile when the words would not fit.
  cell: { borderRadius: 24, backgroundColor: color.surface, shadowColor: color.shadow, shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 5 }, elevation: 2, padding: TILE_PAD },
  cellHalf: { flexGrow: 1, flexBasis: '45%', minHeight: 148, justifyContent: 'flex-start', gap: 12 },
  cellWide: { width: '100%', minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { fontSize: 36 },
  label: { color: color.text, fontWeight: '800' },
});
