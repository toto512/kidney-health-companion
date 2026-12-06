import { Body } from '@/components/ui';
import { useI18n } from '@/i18n/I18nProvider';

// Shown in French, Spanish and Hebrew only: the translated food, condition and medicine names are drafts.
export function DraftNamesNote() {
  const { t, lang } = useI18n();
  return lang === 'en' ? null : <Body>{t('names.draft')}</Body>;
}
