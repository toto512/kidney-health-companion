import { useMemo } from 'react';
import { View } from 'react-native';
import { WheelPicker } from '@/components/WheelPicker';
import { BigButton, Body, Field, H2, Segmented } from '@/components/ui';
import { CALLING_CODES } from '@/content/callingCodes';
import { displayPhone, PHONE_KINDS, PhoneKind } from '@/lib/contactLogic';
import { buildPhone, CodeEntry, CodeOrder, regionForCode } from '@/lib/phoneCode';
import { useI18n } from '@/i18n/I18nProvider';
import type { Key } from '@/i18n/strings/en';

// One phone number in the "My people" form: type (scroll to choose Mobile, Home or Business), country code (type or scroll), number.
export type NumForm = { kind: PhoneKind; phone: string; region: string; codeText: string };
export const blankNum = (region: string): NumForm => ({ kind: 'mobile', phone: '', region, codeText: CALLING_CODES[region] });
export const numCodeOk = (n: NumForm): boolean => CALLING_CODES[n.region] === n.codeText;
const KIND_KEY: Record<PhoneKind, Key> = { mobile: 'people.kind.mobile', home: 'people.kind.home', business: 'people.kind.business' };
export const kindLabel = (t: (k: Key) => string, k: string): string => t(KIND_KEY[k as PhoneKind] ?? 'people.kind.mobile');

export function NumberEditor({ n, index, total, codes, codeItems, country, order, onOrder, onChange, onRemove }: {
  n: NumForm; index: number; total: number; codes: CodeEntry[]; codeItems: { value: number; label: string }[]; country: string | null; order: CodeOrder; onOrder: (o: CodeOrder) => void;
  onChange: (next: NumForm) => void; onRemove?: () => void;
}) {
  const { t } = useI18n();
  const kindItems = useMemo(() => PHONE_KINDS.map((k, i) => ({ value: i, label: kindLabel(t, k.value) })), [t]);
  const kindIndex = Math.max(0, PHONE_KINDS.findIndex((k) => k.value === n.kind));
  const codeIndex = Math.max(0, codes.findIndex((c) => c.region === n.region));
  const ok = numCodeOk(n);
  const shown = ok && n.phone.trim() ? buildPhone(n.phone, n.region) : null;
  return (
    <View style={{ gap: 12 }}>
      {total > 1 ? <H2>{t('people.numberN', { n: index + 1 })}</H2> : null}
      <WheelPicker label={t('people.kindScroll')} items={kindItems} value={kindIndex} onChange={(v) => onChange({ ...n, kind: PHONE_KINDS[v].value })} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field label={t('people.code')} value={n.codeText} keyboardType="number-pad" autoComplete="off" maxLength={3} placeholder="1"
            onChangeText={(v) => { const d = v.replace(/\D/g, ''); const r = regionForCode(d, n.region, country); onChange({ ...n, codeText: d, region: r ?? n.region }); }} />
        </View>
        <View style={{ flex: 2, minWidth: 0 }}>
          <Field label={t('people.phone')} value={n.phone} onChangeText={(v) => onChange({ ...n, phone: v })} keyboardType="phone-pad" autoComplete="off" maxLength={24} placeholder={t('people.phoneEx')} />
        </View>
      </View>
      {!ok && n.codeText ? <Body tone="danger">{t('people.errCode')}</Body> : null}
      <Segmented label={t('people.codeSort')} value={order} options={[{ value: 'code', label: t('people.sortCode') }, { value: 'name', label: t('people.sortName') }]} onChange={onOrder} />
      <WheelPicker label={t('people.codeScroll')} items={codeItems} value={codeIndex} onChange={(v) => { const r = codes[v].region; onChange({ ...n, region: r, codeText: CALLING_CODES[r] }); }} />
      {shown ? <Body>{t('people.willCall', { phone: displayPhone(shown) })}</Body> : null}
      {onRemove ? <BigButton variant="secondary" label={t('people.removeNumber', { n: index + 1 })} onPress={onRemove} /> : null}
    </View>
  );
}
