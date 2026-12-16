import { View } from 'react-native';
import { Text } from '@/components/ReadText';
import { Body } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';
import { isoDateText, pageDateText, publisherName, titleText, unofficialTranslation } from '@/i18n/officialText';
import { font, mix, useColors } from '@/theme/tokens';

// Helpers for official text in French, Spanish and Hebrew. English is returned exactly as it is today.
export function useOfficial() {
  const { lang, t } = useI18n();
  return {
    lang,
    /** Row or card title in the chosen language (a draft); English when there is no translation. */
    title: (en: string) => titleText(en, lang),
    publisher: (en: string) => publisherName(en, lang),
    /** "Source: ..." line text. */
    sourceLine: (publisher: string, extra = '') => t('cond.source', { source: publisherName(publisher, lang) }) + extra,
    /** "Page says ... We checked it on ..." line text. English keeps the wording the app has always used. */
    reviewedLine: (dateText: string | null | undefined, checkedOn: string) => lang === 'en'
      ? t('cond.reviewed', { page: dateText ?? t('cond.noDate'), checked: checkedOn })
      : `${dateText ? t('ref.pageSays', { date: pageDateText(dateText, lang) }) : t('ref.noReviewDate')} ${t('ref.checkedOn', { date: isoDateText(checkedOn, lang) })}`,
  };
}

/**
 * An official quote. The English wording is shown exactly as written, left to right, in quotation marks.
 * When an unofficial translation exists it is shown under it, in its own box, labelled "Unofficial translation".
 * `en` is the text to show; `lookup` is the exact English text used to find the translation (defaults to `en`).
 */
export function OfficialQuote({ en, lookup }: { en: string; lookup?: string }) {
  const { t, lang, rtl } = useI18n();
  const tr = unofficialTranslation(lookup ?? en, lang);
  return (
    <View style={{ gap: 6 }}>
      <Body ltr={rtl}>{'“'}{en}{'”'}</Body>
      {tr ? <Translation text={tr} label={t('quote.unofficial')} /> : null}
    </View>
  );
}

/** The translation box on its own, for lists of foods. */
export function Translation({ text, label }: { text: string; label?: string }) {
  const color = useColors();
  const { rtl } = useI18n();
  return (
    <View accessibilityLabel={label ? `${label}: ${text}` : text} style={{ gap: 2, backgroundColor: mix(color.primary, color.surface, 0.06), borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 }}>
      {label ? <Text style={{ fontSize: font.body * 0.85, fontWeight: '800', color: color.muted, ...(rtl ? { writingDirection: 'rtl', textAlign: 'right' } : {}) }}>{label}</Text> : null}
      <Body rtl={rtl}>{text}</Body>
    </View>
  );
}
