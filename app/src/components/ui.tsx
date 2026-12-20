import { Href, Link, router, usePathname } from 'expo-router';
import { fitMinWidth, SCREEN_MAX, SCREEN_PAD, segmentRows } from '@/lib/browseLayout';
import { LinearGradient } from 'expo-linear-gradient';
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { PixelRatio, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, useWindowDimensions, View } from 'react-native';
import { badgeSize } from '@/lib/contactLayout';
import { AccentName, font, mix, MIN_TOUCH, Palette, space, useColors } from '@/theme/tokens';
import { useI18n } from '@/i18n/I18nProvider';
import { LANGUAGES } from '@/i18n/core';

// Soft pink-to-lilac wash at the top of every screen, fading into the page colour (the Apple Health Summary look).
function Backdrop() {
  const color = useColors();
  return (
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }}>
      <LinearGradient colors={color.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={[`${color.bg}00`, color.bg]} start={{ x: 0, y: 0.2 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
    </View>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const s = useStyles(); const color = useColors();
  const detail = usePathname().startsWith('/feature/'); // tool screens get a round back button; the three tabs do not
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Backdrop />
      <View style={s.screen}>
        {detail ? <View style={{ alignItems: 'flex-start' }}><BackButton /></View> : null}
        {children}
      </View>
    </View>
  );
}

// A screen with its own inner steps (for example Food: groups, list, details) provides this so the round back button goes one step back first.
export const BackOverride = createContext<(() => void) | null>(null);

// Round back button, same size as the other touch targets. The arrow flips in right-to-left languages.
export function BackButton({ onPress }: { onPress?: () => void }) {
  const s = useStyles(); const { t, rtl } = useI18n();
  const override = useContext(BackOverride);
  const go = onPress ?? override ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('nav.back')} onPress={go} hitSlop={8} style={s.backBtn}>
      <Text accessible={false} style={s.backArrow}>{rtl ? '›' : '‹'}</Text>
    </Pressable>
  );
}

export function H1({ children }: { children: ReactNode }) {
  const s = useStyles(); const color = useColors();
  return <Text accessibilityRole="header" style={s.h1}>{children}</Text>;
}

export function Body({ children, tone, rtl, ltr }: { children: ReactNode; tone?: 'danger'; rtl?: boolean; ltr?: boolean }) {
  const s = useStyles(); const color = useColors();
  return <Text style={[s.body, tone === 'danger' && { color: color.danger }, rtl && { writingDirection: 'rtl', textAlign: 'right' }, ltr && { writingDirection: 'ltr', textAlign: 'left' }]}>{children}</Text>;
}

export function BigButton({ label, onPress, disabled, variant }: { label: string; onPress: () => void; disabled?: boolean; variant?: 'secondary' | 'danger' }) {
  const s = useStyles(); const color = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[s.btn, variant === 'secondary' && s.btnSecondary, variant === 'danger' && { backgroundColor: color.danger }, disabled && { opacity: 0.5 }]}
    >
      <Text style={[s.btnText, variant === 'secondary' && { color: color.primary }]}>{label}</Text>
    </Pressable>
  );
}

// A rounded block that groups related content (one condition, one reading, one section of a form).
export function Panel({ children, tone }: { children: ReactNode; tone?: 'danger' }) {
  const s = useStyles(); const color = useColors();
  return <View style={[s.panel, tone === 'danger' && { backgroundColor: mix(color.danger, color.surface, 0.1) }]}>{children}</View>;
}

export function H2({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <Text accessibilityRole="header" style={s.h2}>{children}</Text>;
}

// A section heading with a coloured icon badge and the title in the category colour.
export function SectionHeader({ icon, accent, children }: { icon: string; accent: AccentName; children: ReactNode }) {
  const color = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <CategoryBadge icon={icon} accent={accent} size={48} />
      <Text accessibilityRole="header" style={{ flex: 1, fontSize: font.h2, lineHeight: 32, fontWeight: '800', color: color.accent[accent] }}>{children}</Text>
    </View>
  );
}

// `error` (already translated) turns the border red and shows the message right under the box.
export function Field(props: TextInputProps & { label: string; error?: string; invalid?: boolean }) {
  const s = useStyles(); const color = useColors();
  const { label, error: errorText, invalid, ...rest } = props;
  const error = errorText || invalid;
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: space.s }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={[s.input, focus && s.inputFocus, !!error && { borderColor: color.danger, borderWidth: 3 }]} placeholderTextColor={color.muted} onFocus={() => setFocus(true)} {...rest} onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }} aria-invalid={!!error} />
      {errorText ? <FieldError>{errorText}</FieldError> : null}
    </View>
  );
}

// Message under a form box that is wrong. Colour plus a "!" mark, so it does not rely on colour alone.
export function FieldError({ children }: { children: ReactNode }) {
  const color = useColors();
  return (
    <View accessible accessibilityRole="alert" style={{ flexDirection: 'row', gap: space.s, alignItems: 'flex-start' }}>
      <Text accessible={false} style={{ fontSize: font.body, fontWeight: '800', color: color.danger, lineHeight: font.body * 1.4 }}>!</Text>
      <Text style={{ flex: 1, fontSize: font.body, fontWeight: '600', color: color.danger, lineHeight: font.body * 1.4 }}>{children}</Text>
    </View>
  );
}

export function Tile({ label, icon, onPress }: { label: string; icon: string; bg?: string; onPress: () => void }) {
  const s = useStyles(); const color = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.tile}>
      <Text style={s.tileIcon} accessible={false}>{icon}</Text>
      <Text style={s.tileLabel}>{label}</Text>
    </Pressable>
  );
}

// Icon on a soft rounded square in the category colour.
export function CategoryBadge({ icon, accent, size: base = 48 }: { icon: string; accent: AccentName; size?: number }) {
  const color = useColors();
  const size = badgeSize(base, useWindowDimensions().width);
  return (
    <View accessible={false} style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(color.accent[accent], color.surface, 0.16) }}>
      <Text style={{ fontSize: size * 0.5 }}>{icon}</Text>
    </View>
  );
}

export function Card({ title, icon, onPress, tone, accent, children }: { title: string; icon: string; onPress: () => void; tone?: 'danger'; accent?: AccentName; children?: ReactNode }) {
  const s = useStyles(); const color = useColors();
  const titleColor = tone === 'danger' ? color.danger : accent ? color.accent[accent] : color.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={[s.card, tone === 'danger' && { backgroundColor: mix(color.danger, color.surface, 0.1) }]}>
      <View style={s.cardHead}>
        {accent || tone === 'danger' ? <CategoryBadge icon={icon} accent={accent ?? 'red'} size={40} /> : <Text style={s.cardIcon} accessible={false}>{icon}</Text>}
        <Text style={[s.cardTitle, { color: titleColor }]}>{title}</Text>
        <Text style={s.chev} accessible={false}>›</Text>
      </View>
      {children}
    </Pressable>
  );
}

// A big number in the category colour, with a small unit beside it.
export function CardValue({ children, accent, unit }: { children: ReactNode; accent?: AccentName; unit?: string }) {
  const s = useStyles(); const color = useColors();
  return (
    <Text style={[s.cardValue, accent && { color: color.accent[accent] }]}>
      {children}{unit ? <Text style={s.cardUnit}> {unit}</Text> : null}
    </Text>
  );
}

// A dismissible tip card. The close button is a full-size tap target.
export function Suggestion({ label, title, body, action, onAction, onDismiss }: { label: string; title: string; body: string; action: string; onAction: () => void; onDismiss: () => void }) {
  const s = useStyles(); const color = useColors();
  return (
    <View style={s.card}>
      <View style={s.cardHead}>
        <Text style={[s.cardTitle, { fontSize: font.body, color: color.muted, textTransform: 'uppercase', letterSpacing: 0.5 }]}>{label}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Dismiss: ${title}`} onPress={onDismiss} hitSlop={8}
          style={{ width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', marginEnd: -8, marginTop: -8 }}>
          <Text style={{ fontSize: 26, color: color.muted }} accessible={false}>✕</Text>
        </Pressable>
      </View>
      <Text style={[s.cardTitle, { flex: 0 }]}>{title}</Text>
      <Text style={s.cardNote}>{body}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onAction} style={{ minHeight: MIN_TOUCH, paddingVertical: 8, justifyContent: 'center' }}>
        <Text style={{ fontSize: font.label, fontWeight: '700', color: color.primary, textDecorationLine: 'underline' }}>{action}</Text>
      </Pressable>
    </View>
  );
}

export function CardNote({ children }: { children: ReactNode }) {
  const s = useStyles(); const color = useColors();
  return <Text style={s.cardNote}>{children}</Text>;
}

// Own mark: a rounded square with a cross drawn from two bars. Not taken from any other app.
export function Brand() {
  const s = useStyles(); const color = useColors();
  return (
    <View style={s.brand} accessible={false}>
      <View style={s.mark}>
        <View style={{ position: 'absolute', width: 26, height: 8, borderRadius: 4, backgroundColor: color.primaryText }} />
        <View style={{ position: 'absolute', width: 8, height: 26, borderRadius: 4, backgroundColor: color.primaryText }} />
      </View>
      <Text style={s.brandName}>Health Companion</Text>
    </View>
  );
}

// The four languages, each by its own name, before sign-in too. The choice is kept on the device and moves to the account after sign-in.
function AuthLanguage() {
  const { t, lang, setLang } = useI18n();
  return <Segmented label={t('auth.pickLanguage')} value={lang} options={LANGUAGES.map((l) => ({ value: l.code, label: l.native }))} onChange={(l) => { void setLang(l); }} />;
}

// Shared layout for sign-in, create account, reset password and the authenticator code screens.
export function AuthScreen({ title, children, disclaimer }: { title: string; children: ReactNode; disclaimer?: boolean }) {
  const s = useStyles(); const color = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Backdrop />
      <ScrollView style={{ backgroundColor: 'transparent' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={s.authWrap}>
          <Brand />
          <View style={s.authCard}>
            <H1>{title}</H1>
            {children}
          </View>
          <AuthLanguage />
          {disclaimer ? <DisclaimerFooter /> : null}
        </View>
      </ScrollView>
    </View>
  );
}

export function TextLink({ href, label }: { href: Href; label: string }) {
  const s = useStyles(); const color = useColors();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} style={s.textLink}>
        <Text style={s.textLinkText}>{label}</Text>
      </Pressable>
    </Link>
  );
}

export function DisclaimerFooter() {
  const s = useStyles(); const { t } = useI18n();
  return <Text style={s.footer}>{t('disclaimer.text')}</Text>;
}

function useStyles() {
  const c = useColors();
  return useMemo(() => makeStyles(c), [c]);
}

const makeStyles = (color: Palette) => StyleSheet.create({
  screen: { flex: 1, padding: space.l, gap: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  h1: { fontSize: 36, lineHeight: 42, fontWeight: '800', letterSpacing: 0.3, color: color.text },
  body: { fontSize: font.body, color: color.text, lineHeight: font.body * 1.4 },
  label: { fontSize: font.label, fontWeight: '600', color: color.text },
  input: { fontSize: font.label, minHeight: MIN_TOUCH, borderWidth: 2, borderColor: color.inputBorder, backgroundColor: color.surface, borderRadius: 14, paddingHorizontal: space.m, color: color.text },
  inputFocus: { borderColor: color.primary, borderWidth: 3 },
  btn: { minHeight: MIN_TOUCH, backgroundColor: color.primary, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, paddingVertical: 12 },
  btnSecondary: { backgroundColor: color.primaryTint, borderWidth: 0 },
  btnText: { color: color.primaryText, fontSize: font.label, lineHeight: font.label * 1.3, fontWeight: '700', textAlign: 'center' },
  tile: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m, borderRadius: 22, backgroundColor: color.surface, shadowColor: color.shadow, shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tileIcon: { fontSize: 28 },
  tileLabel: { color: color.text, fontSize: font.label, fontWeight: '600' },
  card: { borderRadius: 22, shadowColor: color.shadow, shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 5 }, elevation: 3, backgroundColor: color.surface, padding: space.m, gap: space.s, minHeight: 96 },
  panel: { borderRadius: 22, backgroundColor: color.surface, padding: space.m, gap: space.m, shadowColor: color.shadow, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  h2: { fontSize: font.h2, fontWeight: '700', color: color.text },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  cardIcon: { fontSize: 24 },
  cardTitle: { flex: 1, color: color.text, fontSize: font.label, fontWeight: '700' },
  chev: { fontSize: 28, color: color.muted },
  cardValue: { color: color.text, fontSize: 40, lineHeight: 48, fontWeight: '800' },
  cardUnit: { color: color.muted, fontSize: font.label, fontWeight: '600' },
  cardNote: { color: color.muted, fontSize: font.body, lineHeight: font.body * 1.4 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  mark: { width: 48, height: 48, borderRadius: 14, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: font.h2, fontWeight: '700', color: color.primary },
  authWrap: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: space.l, gap: space.l },
  authCard: { backgroundColor: color.surface, borderRadius: 28, padding: space.l, gap: space.m, shadowColor: color.shadow, shadowOpacity: 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  textLink: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  textLinkText: { color: color.primary, fontSize: font.label, fontWeight: '700', textDecorationLine: 'underline' },
  backBtn: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', shadowColor: color.shadow, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  backArrow: { fontSize: 34, lineHeight: 38, color: color.primary, fontWeight: '600', marginTop: -3 },
  footer: { fontSize: font.body, color: color.text, textAlign: 'center', paddingTop: space.m },
});

export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const color = useColors();
  const win = useWindowDimensions().width;
  const [w, setW] = useState(Math.min(win, SCREEN_MAX) - 2 * SCREEN_PAD);
  // A button is never narrower than its longest word, so words do not break in the middle.
  const need = fitMinWidth(options.map((o) => o.label), font.label, 32, PixelRatio.getFontScale());
  // Rows are laid out explicitly (no automatic wrapping): a wrapped row drew its second line over the text below on iPhone.
  const rows = segmentRows(options.length, w, Math.max(font.label * 4.2, need));
  let at = 0;
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={label} onLayout={(e) => { const nw = Math.round(e.nativeEvent.layout.width); if (nw > 0 && nw !== w) setW(nw); }}>
      {rows.map((count, r) => {
        const row = options.slice(at, at + count); at += count;
        return (
          <View key={r} style={{ flexDirection: 'row', gap: 8 }}>
            {row.map((o) => (
              <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ selected: value === o.value }} accessibilityLabel={o.label} onPress={() => onChange(o.value)}
                style={{ flex: 1, minWidth: 0, minHeight: MIN_TOUCH, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: color.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: value === o.value ? color.primary : color.bg }}>
                <Text style={{ fontSize: font.label, lineHeight: font.label * 1.3, textAlign: 'center', fontWeight: '700', color: value === o.value ? color.primaryText : color.primary }}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        );
      })}
    </View>
  );
}
