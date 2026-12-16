import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ReadText';
import { BigButton } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import { checkPassword, PASSWORD_MIN } from '@/lib/passwordRules';
import { font, space, useColors } from '@/theme/tokens';

// A line under a field. "ok" is green with a tick, "problem" uses the attention colour with a cross.
// accessibilityLiveRegion makes Android read it when it changes; iOS and web announce through role="alert" on problems.
export function HintLine({ kind, children }: { kind: 'ok' | 'problem'; children: ReactNode }) {
  const color = useColors();
  const tint = kind === 'ok' ? color.accent.green : color.danger;
  return (
    <View accessible accessibilityRole={kind === 'problem' ? 'alert' : 'text'} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: space.s, alignItems: 'flex-start' }}>
      <Text accessible={false} style={{ fontSize: font.body, fontWeight: '800', color: tint, lineHeight: font.body * 1.4 }}>{kind === 'ok' ? '✓' : '!'}</Text>
      <Text style={{ flex: 1, fontSize: font.body, fontWeight: '600', color: tint, lineHeight: font.body * 1.4 }}>{children}</Text>
    </View>
  );
}

// Live count under a new-password field. Shows nothing until the person starts typing (or taps the blocked button),
// so an empty form is not covered in warnings. The password text is never shown or logged.
export function PasswordHint({ password, forceShow }: { password: string; forceShow?: boolean }) {
  const { t } = useI18n();
  const c = checkPassword(password);
  if (c.length === 0 && !forceShow) return null;
  if (c.ok) return <HintLine kind="ok">{t('pw.ok')}</HintLine>;
  return <HintLine kind="problem">{t(c.missing === 1 ? 'pw.shortOne' : 'pw.short', { more: String(c.missing), have: String(c.length), min: String(PASSWORD_MIN) })}</HintLine>;
}

// A button that looks disabled but still answers a tap: when blocked, the tap calls onBlocked (to show the reason)
// instead of doing nothing.
export function GuardedButton({ label, onPress, blocked, busy, onBlocked }: { label: string; onPress: () => void; blocked: boolean; busy?: boolean; onBlocked: () => void }) {
  if (!blocked || busy) return <BigButton label={label} onPress={onPress} disabled={busy} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: true }} onPress={onBlocked}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <BigButton label={label} onPress={() => {}} disabled />
      </View>
    </Pressable>
  );
}
