import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, PixelRatio, Pressable, ScrollView, Text, View } from 'react-native';
import { fitMinWidth } from '@/lib/browseLayout';
import { FoodIcon } from '@/components/FoodIcon';
import { PlateFlagCard } from '@/components/PlateFlagCard';
import { UploadButtons, type Shot } from '@/components/UploadButtons';
import { BigButton, Body, DisclaimerFooter, Field, H1, Panel, Screen } from '@/components/ui';
import { FOOD_GROUPS, FOODS, type FoodGroup } from '@/content/foods';
import { useI18n } from '@/i18n/I18nProvider';
import { useNames } from '@/i18n/useNames';
import type { Key } from '@/i18n/strings/en';
import { searchFoodNames } from '@/lib/foodSearch';
import { MAX_BYTES } from '@/lib/labData';
import { NUTRIENT_UNIT } from '@/lib/foodAmounts';
import { plateCheck, worstFlag } from '@/lib/plateCheck';
import { addEntry, foodById, groupEntries, MAX_SCAN_ITEMS, PORTIONS, plateTotals, portionAmounts, portionWeights, removeEntry, setPortion, weightParts, type PortionKey, type ScanEntry } from '@/lib/plateScan';
import type { Country } from '@/lib/profile';
import { loadRecent, saveRecent } from '@/lib/recentFoods';
import { canSave, singleFlight, draftFromTotals, localIso, type SaltDraft } from '@/lib/saltLog';
import { addSalt, deleteSalt } from '@/lib/saltLogData';
import { supabase } from '@/lib/supabase';
import { loadMyConditionIds } from '@/lib/userConditions';
import { font, useColors } from '@/theme/tokens';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const bold = (c: string) => ({ fontSize: font.label, fontWeight: '800' as const, color: c });

// Add food (Scan my plate). The photo is optional, only shown on this screen (kept in memory, never uploaded) and is never read by the app: no cloud vision, no AI.
// Done saves the plate's official sodium total to the salt log at once and offers Undo (deletes exactly that saved row).
// The person picks each food from the sourced food list and a portion. Amounts are the official table's own values scaled to the portion, each with its
// record and check date. A value the table marks "needs review" is hidden and left out of the plate total. Flags reuse the sourced condition lists only.
export default function PlateScanScreen() {
  const { t, lang } = useI18n();
  const names = useNames();
  const color = useColors();
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState('');
  // Opened from a food's details with ?add=<food id>: that food starts on the list, so the person only picks Small, Medium or Large and taps Done.
  const { add } = useLocalSearchParams<{ add?: string }>();
  const [items, setItems] = useState<ScanEntry[]>(() => (typeof add === 'string' ? addEntry([], add) : []));
  const [q, setQ] = useState('');
  const [section, setSection] = useState<FoodGroup | null>(null);
  const [results, setResults] = useState(false);
  const [country, setCountry] = useState<string | null | undefined>(undefined);
  const [conds, setConds] = useState<string[] | null | undefined>(undefined);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [saltState, setSaltState] = useState<'idle' | 'saving' | 'limit' | 'error'>('idle');
  const [saved, setSaved] = useState<{ id: string; draft: SaltDraft } | null>(null);
  const [undoErr, setUndoErr] = useState(false);
  const [recent, setRecent] = useState<ScanEntry[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  // One save or undo at a time: a double tap must not insert two rows or delete twice.
  const lock = useRef(singleFlight((job: () => Promise<void>) => job())).current;

  useEffect(() => {
    let alive = true;
    supabase.from('profiles').select('country_code').maybeSingle().then(({ data }) => { if (alive) setCountry(data?.country_code ?? null); }, () => { if (alive) setCountry(null); });
    void loadMyConditionIds().then((ids) => { if (alive) setConds(ids); });
    supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id ?? null;
      if (!alive || !id) return;
      setUid(id); const r = await loadRecent(id); if (alive) setRecent(r);
    }, () => {});
    return () => { alive = false; };
  }, []);

  const found = useMemo(() => (q.trim() ? searchFoodNames(names.foods(FOODS), q).slice(0, 8) : []), [q, names]);
  const inSection = useMemo(() => (section ? FOODS.filter((f) => f.group === section).sort((a, b) => names.food(a).localeCompare(names.food(b), lang)) : []), [section, names, lang]);
  const flags = useMemo(() => {
    if (!results || !conds || conds.length === 0 || !country) return [];
    return plateCheck(items.map((i) => foodById(i.id)?.name ?? i.id), conds, country as Country);
  }, [results, items, conds, country]);
  const totals = useMemo(() => (country !== undefined && items.length > 0 ? plateTotals(items, country, lang) : []), [items, country, lang]);
  const saltDraft = useMemo(() => draftFromTotals(totals, localIso(new Date())), [totals]);
  function saveSalt() {
    return lock(async () => {
      if (!saltDraft || saved) return;
      setSaltState('saving');
      const r = await addSalt(saltDraft);
      if (r.status === 'ok') { setSaved({ id: r.id, draft: saltDraft }); setSaltState('idle'); setUndoErr(false); } else setSaltState(r.status);
    });
  }
  // Done: save at once when the plate has an official sodium number, otherwise show the amounts (nothing to save).
  function done() {
    if (uid && items.length > 0) void saveRecent(uid, items).then(setRecent);
    if (saltDraft) void saveSalt(); else setResults(true);
  }
  function undo() {
    return lock(async () => {
      if (!saved) return;
      setUndoErr(false);
      if (await deleteSalt(saved.id)) { setSaved(null); setResults(false); setItems([]); router.replace('/'); } else setUndoErr(true);
    });
  }
  function another() { setItems([]); setSaved(null); setResults(false); setQ(''); setSection(null); setPhoto(null); setPhotoOpen(false); setSaltState('idle'); }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/feature/food'));

  function take(a: Shot | undefined) {
    if (!a) return;
    if (a.mimeType && !TYPES.includes(a.mimeType)) { setErr(t('plate.errType')); return; }
    if (a.fileSize && a.fileSize > MAX_BYTES) { setErr(t('plate.errSize')); return; }
    setErr(''); setPhoto(a.uri); setPhotoOpen(false);
  }
  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({ type: TYPES, copyToCacheDirectory: true, multiple: false });
    if (!res.canceled) take(res.assets[0]);
  }
  const unit = (n: keyof typeof NUTRIENT_UNIT) => t(`food.unit.${NUTRIENT_UNIT[n]}` as Key);
  const portionName = (p: PortionKey) => t(`plate.scan.p.${p}` as Key);
  // Buttons never get narrower than their longest word (no mid-word breaks); they wrap to the next row instead.
  const fs = PixelRatio.getFontScale();
  const needPortion = fitMinWidth(PORTIONS.map((p) => portionName(p.key)), font.label, 20, fs);
  const needGroup = fitMinWidth(FOOD_GROUPS.map((g) => t(`foodgrp.${g}` as Key)), font.label, 28, fs);

  const photoView = !photo ? null : <Image accessibilityLabel={t('plate.photoAlt')} source={{ uri: photo }} resizeMode="contain" style={{ width: '100%', height: 240, borderRadius: 8, backgroundColor: color.surface }} />;
  const groups = groupEntries(items);
  const recentShown = recent.filter((e) => foodById(e.id));

  if (saved && !results) {
    return (
      <ScrollView>
        <Screen>
          <H1>{t('plate.scan.savedTitle')}</H1>
          <Panel>
            <Text style={{ fontSize: 30, lineHeight: 36, fontWeight: '800', color: color.accent.blue }}>
              {saved.draft.sodium_mg}<Text style={{ fontSize: font.body, fontWeight: '600', color: color.muted }}>{` ${t('salt.mgSodium')}`}</Text>
            </Text>
            <Body>{t('plate.scan.totalNote', { counted: String(saved.draft.foods_counted), of: String(saved.draft.foods_total), missing: String(saved.draft.foods_total - saved.draft.foods_counted) })}</Body>
          </Panel>
          {undoErr ? <Body tone="danger">{t('plate.scan.errUndo')}</Body> : null}
          <BigButton label={t('plate.scan.undo')} onPress={() => void undo()} />
          <BigButton label={t('plate.scan.another')} onPress={another} />
          <BigButton variant="secondary" label={t('plate.scan.saltOpen')} onPress={() => router.push('/feature/salt-log')} />
          <BigButton variant="secondary" label={t('plate.scan.show')} onPress={() => setResults(true)} />
          <BigButton variant="secondary" label={t('profile.backHealth')} onPress={() => router.replace('/')} />
          <DisclaimerFooter />
        </Screen>
      </ScrollView>
    );
  }

  if (results) {
    return (
      <ScrollView>
        <Screen>
          <H1>{t('plate.scan.resultsTitle')}</H1>
          {photoView}
          <Body>{t('plate.scan.approx')}</Body>
          {groups.map(({ group, entries }) => (
            <View key={group} style={{ gap: 10 }}>
              <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.foodsIn', { group: t(`foodgrp.${group}` as Key), n: String(entries.length) })}</Text>
              {entries.map((e) => {
                const food = foodById(e.id)!;
                const pa = portionAmounts(e, country, lang);
                return (
                  <Panel key={e.id}>
                    <Text style={bold(color.text)}>{names.food(food)}</Text>
                    {pa ? (
                      <>
                        <Body>{t(pa.amounts.typicalServing ? 'plate.scan.servingTypical' : 'plate.scan.serving', { portion: portionName(e.portion), grams: weightParts(pa.grams).g, oz: weightParts(pa.grams).oz, serving: pa.amounts.serving })}</Body>
                        {pa.rows.map((r) => (
                          <Text key={r.nutrient} style={{ fontSize: font.body, color: color.text, minHeight: 36 }}>
                            <Text style={{ fontWeight: '700' }}>{`${t(`food.n.${r.nutrient}` as Key)} `}</Text>
                            {r.value === null ? t('plate.scan.noNum') : `${r.value} ${unit(r.nutrient)}`}
                            {r.from === 'other' && pa.amounts.other ? <Text style={{ color: color.muted }}>{`  (${t(pa.amounts.other.source === 'usda' ? 'plate.scan.fromUsda' : 'plate.scan.fromCnf')})`}</Text> : null}
                          </Text>
                        ))}
                        {[{ source: pa.amounts.source, url: pa.amounts.url, name: pa.amounts.recordName, id: pa.amounts.recordId, file: pa.amounts.file, used: true },
                          { source: pa.amounts.other?.source, url: pa.amounts.other?.url, name: pa.amounts.other?.recordName, id: pa.amounts.other?.recordId, file: pa.amounts.other?.file, used: pa.rows.some((r) => r.from === 'other') }]
                          .filter((x) => x.used && x.url).map((x) => (
                            <Pressable key={x.source} accessibilityRole="link" onPress={() => Linking.openURL(x.url!)} style={{ minHeight: 56, paddingVertical: 8, justifyContent: 'center' }}>
                              <Text style={{ fontSize: font.body, color: color.primary, textDecorationLine: 'underline' }}>
                                {x.source === 'cnf'
                                  ? t('food.srcCnf', { name: x.name ?? '', id: String(x.id), date: pa.amounts.checkedOn })
                                  : t('food.srcUsda', { file: x.file ?? '', name: x.name ?? '', id: String(x.id), date: pa.amounts.checkedOn })}
                              </Text>
                            </Pressable>
                        ))}
                      </>
                    ) : <Body>{t('plate.scan.noNumbers')}</Body>}
                  </Panel>
                );
              })}
            </View>
          ))}
          <Panel>
            <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.totalTitle')}</Text>
            {totals.every((x) => x.counted === 0) ? <Body>{t('plate.scan.noTotals')}</Body> : (
              <>
                {totals.map((x) => (
                  <Text key={x.nutrient} style={{ fontSize: font.body, color: color.text, minHeight: 36 }}>
                    <Text style={{ fontWeight: '700' }}>{`${t(`food.n.${x.nutrient}` as Key)} `}</Text>{x.value === null ? t('plate.scan.noNum') : `${x.value} ${unit(x.nutrient)}`}
                    <Text style={{ color: color.muted }}>{`  ${t('plate.scan.totalNote', { counted: String(x.counted), of: String(x.of), missing: String(x.of - x.counted) })}`}</Text>
                  </Text>
                ))}
                <Body>{t('food.perServing')}</Body>
              </>
            )}
          </Panel>
          <Panel>
            <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.saltTitle')}</Text>
            {!saltDraft ? <Body>{t('plate.scan.saltNone')}</Body> : saved ? (
              <>
                <Body>{t('plate.scan.saltSaved')}</Body>
                {undoErr ? <Body tone="danger">{t('plate.scan.errUndo')}</Body> : null}
                <BigButton variant="secondary" label={t('plate.scan.saltOpen')} onPress={() => router.push('/feature/salt-log')} />
                <BigButton variant="secondary" label={t('plate.scan.undo')} onPress={() => void undo()} />
              </>
            ) : null}
          </Panel>
          <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.official')}</Text>
          {conds === undefined || country === undefined ? null : !conds || conds.length === 0 ? <Panel><Body>{t('plate.noConds')}</Body></Panel> : !country ? <Panel><Body>{t('plate.noCountry')}</Body></Panel> : (
            <>
              <Panel><Text accessibilityRole="header" style={bold(color.text)}>{t(`plate.worst.${worstFlag(flags)}` as Key)}</Text></Panel>
              {flags.map((r) => <PlateFlagCard key={r.name} row={r} />)}
            </>
          )}
          <Body>{t('tiles.askDoctor')}</Body>
          <BigButton label={saved ? t('nav.back') : t('plate.scan.back')} onPress={() => setResults(false)} />
          <BigButton variant="secondary" label={t('food.backGroups')} onPress={back} />
          <DisclaimerFooter />
        </Screen>
      </ScrollView>
    );
  }

  const pickRow = (f: { id: string; name: string; sub: string; group: FoodGroup }) => (
    <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={t('plate.scan.pickA11y', { name: names.food(f) })} disabled={items.length >= MAX_SCAN_ITEMS || items.some((i) => i.id === f.id)}
      onPress={() => { setItems(addEntry(items, f.id)); setQ(''); }}
      style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: color.border, backgroundColor: color.surface, opacity: items.some((i) => i.id === f.id) ? 0.5 : 1 }}>
      <FoodIcon food={f} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: font.label, fontWeight: '700', color: color.text }}>{names.food(f)}</Text>
        <Text style={{ fontSize: font.body * 0.85, color: color.muted }}>{names.sub(f.sub)}</Text>
      </View>
    </Pressable>
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <Screen>
        <H1>{t('plate.scan.title')}</H1>
        <Body>{t('plate.scan.step')}</Body>
        {photoView}
        {items.length > 0 ? <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.onPlate', { n: String(items.length) })}</Text> : null}
        {items.length > 0 ? <BigButton label={saltState === 'saving' ? t('profile.saving') : t('plate.scan.done')} disabled={items.length === 0 || country === undefined || saltState === 'saving' || (!!saltDraft && canSave(saltDraft, 0) !== 'ok')} onPress={done} /> : null}
        <Field label={t('plate.search')} value={q} onChangeText={(v) => { setQ(v); if (v) setSection(null); }} autoCorrect={false} autoCapitalize="none" returnKeyType="search" />
        {q.trim() && found.length === 0 ? <Body>{t('plate.noMatch')}</Body> : null}
        {found.map(pickRow)}
        {!q.trim() && !section && recentShown.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.recent')}</Text>
            {recentShown.map((e) => {
              const f = foodById(e.id)!;
              const on = items.some((i) => i.id === e.id);
              return (
                <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={t('plate.scan.recentA11y', { name: f.name, portion: portionName(e.portion) })} disabled={on || items.length >= MAX_SCAN_ITEMS}
                  onPress={() => setItems(addEntry(items, e.id, e.portion))}
                  style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: color.primary, backgroundColor: color.surface, opacity: on ? 0.5 : 1 }}>
                  <FoodIcon food={f} />
                  <Text style={{ flex: 1, minWidth: 0, fontSize: font.label, fontWeight: '700', color: color.text }}>{f.name}</Text>
                  <Text style={{ fontSize: font.body, fontWeight: '700', color: color.primary }}>{on ? t('plate.scan.recentOn') : portionName(e.portion)}</Text>
                </Pressable>
              );
            })}
          </>
        ) : null}
        {!q.trim() ? (
          section ? (
            <>
              <Text accessibilityRole="header" style={bold(color.text)}>{t(`foodgrp.${section}` as Key)}</Text>
              <BigButton variant="secondary" label={t('plate.scan.backSections')} onPress={() => setSection(null)} />
              <View style={{ maxHeight: 360, borderRadius: 14, overflow: 'hidden' }}>
                <ScrollView nestedScrollEnabled contentContainerStyle={{ gap: 8 }}>
                  {inSection.length === 0 ? <Body>{t('plate.scan.noDataGroup')}</Body> : inSection.map(pickRow)}
                </ScrollView>
              </View>
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.scan.sections')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {FOOD_GROUPS.map((g) => (
                  <Pressable key={g} accessibilityRole="button" onPress={() => setSection(g)}
                    style={{ flexGrow: 1, flexBasis: 150, minWidth: needGroup, maxWidth: '100%', minHeight: 64, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, borderWidth: 2, borderColor: color.border, backgroundColor: color.surface, justifyContent: 'center' }}>
                    <Text style={{ fontSize: font.label, fontWeight: '700', color: color.text }}>{t(`foodgrp.${g}` as Key)}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )
        ) : null}
        {items.length >= MAX_SCAN_ITEMS ? <Body>{t('plate.limit', { n: String(MAX_SCAN_ITEMS) })}</Body> : null}
        <Text accessibilityRole="header" style={bold(color.text)}>{t('plate.onPlate', { n: String(items.length) })}</Text>
        {items.length === 0 ? <Body>{t('plate.none')}</Body> : groups.map(({ group, entries }) => (
          <View key={group} style={{ gap: 10 }}>
            <Text style={{ fontSize: font.body, fontWeight: '700', color: color.muted }}>{t(`foodgrp.${group}` as Key)}</Text>
            {entries.map((e) => {
              const name = names.food(foodById(e.id)!);
              const weights = portionWeights(e.id, country);
              return (
                <View key={e.id} style={{ gap: 8, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: color.primary, backgroundColor: color.surface }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ flex: 1, fontSize: font.label, fontWeight: '700', color: color.text }}>{name}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={t('plate.remove', { name })} onPress={() => setItems(removeEntry(items, e.id))}
                      style={{ minHeight: 56, minWidth: 56, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={bold(color.primary)}>✕</Text>
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: font.body, color: color.muted }}>{t('plate.scan.portion')}</Text>
                  {weights ? null : <Text style={{ fontSize: font.body, color: color.muted }}>{t('plate.scan.noWeight')}</Text>}
                  <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {PORTIONS.map((p) => {
                      const on = e.portion === p.key;
                      const w = weights?.find((x) => x.key === p.key);
                      const wp = w ? weightParts(w.grams) : null;
                      return (
                        <Pressable key={p.key} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }} accessibilityLabel={`${name}, ${portionName(p.key)}`} onPress={() => setItems(setPortion(items, e.id, p.key))}
                          style={{ flexGrow: 1, flexBasis: 96, minWidth: needPortion, maxWidth: '100%', minHeight: 64, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 14, borderWidth: 2, borderColor: color.primary, backgroundColor: on ? color.primary : color.surface, alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontSize: font.label, fontWeight: '800', color: on ? color.primaryText : color.primary, textAlign: 'center' }}>{portionName(p.key)}</Text>
                          {wp ? <Text style={{ fontSize: font.body * 0.85, color: on ? color.primaryText : color.primary, textAlign: 'center' }}>{t('plate.scan.weight', wp)}</Text> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        <Body>{t('plate.scan.approx')}</Body>
        {items.length > 0 && saltDraft ? <Body>{t('plate.scan.saltNote', { mg: String(saltDraft.sodium_mg), counted: String(saltDraft.foods_counted), of: String(saltDraft.foods_total), missing: String(saltDraft.foods_total - saltDraft.foods_counted) })}</Body> : null}
        {saltState === 'error' ? <Body tone="danger">{t('salt.errSave')}</Body> : null}
        {saltState === 'limit' ? <Body tone="danger">{t('salt.limit')}</Body> : null}
        <BigButton label={saltState === 'saving' ? t('profile.saving') : t('plate.scan.done')} disabled={items.length === 0 || country === undefined || saltState === 'saving' || (!!saltDraft && canSave(saltDraft, 0) !== 'ok')} onPress={done} />
        {photoOpen ? (
          <>
            <Body>{t('plate.scan.intro')}</Body>
            <UploadButtons onFile={() => void pickFile()} onAsset={take} />
            {err ? <Body tone="danger">{err}</Body> : null}
          </>
        ) : null}
        <BigButton variant="secondary" label={photo ? t('plate.newPhoto') : t('plate.scan.photoOptional')} onPress={() => setPhotoOpen(!photoOpen)} />
        {photo ? <BigButton variant="secondary" label={t('plate.scan.removePhoto')} onPress={() => { setPhoto(null); setPhotoOpen(false); }} /> : null}
        <BigButton variant="secondary" label={t('food.backGroups')} onPress={back} />
        <DisclaimerFooter />
      </Screen>
    </ScrollView>
  );
}
