// Display help for official text (quotes, source names, page dates, row titles) in French, Spanish and Hebrew.
// Pure logic, no react-native imports, so it is unit tested.
//
// Rules:
// - The English official quote is never changed, replaced or hidden. A translation is only ever an extra block shown under it, labelled unofficial.
// - A translation is found by the exact English text (hash of it), so editing a quote in the content files drops its old translation until it is translated again.
// - Missing translation: nothing extra is shown (quotes) or the English is shown (titles, publishers, dates). Nothing is blank.
import type { Lang } from './core';
import { HE_TEXT } from '../content/official/he';
import { HE_PUBLISHERS } from '../content/official/hePublishers';
import { FR_TEXT } from '../content/official/fr';
import { FR_PUBLISHERS } from '../content/official/frPublishers';
import { ES_TEXT } from '../content/official/es';
import { ES_PUBLISHERS } from '../content/official/esPublishers';

/** 32-bit FNV-1a of the NFC text, 8 hex digits. Lookup key only, not security. */
export function textKey(s: string): string {
  let h = 0x811c9dc5;
  const n = s.normalize('NFC');
  for (let i = 0; i < n.length; i++) {
    h ^= n.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Translated text tables by language (all Claude drafts, no native review yet). Keys are textKey(English). */
export const TEXT_TABLES: Record<Lang, Record<string, string>> = { en: {}, fr: FR_TEXT, es: ES_TEXT, he: HE_TEXT };
export const PUBLISHER_TABLES: Record<Lang, Record<string, string>> = { en: {}, fr: FR_PUBLISHERS, es: ES_PUBLISHERS, he: HE_PUBLISHERS };

/** The unofficial translation of an official English text, or null when there is none (or the language is English). */
export function unofficialTranslation(en: string, lang: Lang): string | null {
  if (lang === 'en') return null;
  const v = TEXT_TABLES[lang][textKey(en)];
  return v && v.trim() ? v : null;
}

/** A row or card title in the chosen language; the English title when there is no translation. */
export function titleText(en: string, lang: Lang): string {
  return unofficialTranslation(en, lang) ?? en;
}

/** A source name in the chosen language; the English name when there is no translation. */
export function publisherName(en: string, lang: Lang): string {
  if (lang === 'en') return en;
  const v = PUBLISHER_TABLES[lang][en];
  return v && v.trim() ? v : en;
}

const MONTHS: Record<Exclude<Lang, 'en'>, string[]> = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  he: ['בינואר', 'בפברואר', 'במרץ', 'באפריל', 'במאי', 'ביוני', 'ביולי', 'באוגוסט', 'בספטמבר', 'באוקטובר', 'בנובמבר', 'בדצמבר'],
};
// Hebrew "in <month>" form is used with a day ("12 בפברואר 2026"); the month alone ("אוקטובר 2016") needs the plain name.
const HE_PLAIN = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type Parts = { y: number; m?: number; d?: number };

function formatParts(p: Parts, lang: Exclude<Lang, 'en'>): string {
  if (p.m === undefined) return String(p.y);
  if (p.d === undefined) return lang === 'he' ? `${HE_PLAIN[p.m - 1]} ${p.y}` : lang === 'es' ? `${MONTHS.es[p.m - 1]} de ${p.y}` : `${MONTHS.fr[p.m - 1]} ${p.y}`;
  if (lang === 'es') return `${p.d} de ${MONTHS.es[p.m - 1]} de ${p.y}`;
  return `${p.d} ${MONTHS[lang][p.m - 1]} ${p.y}`;
}

/** An ISO date ("2026-11-16") in words in the chosen language. English keeps the ISO text as the app has always shown it. */
export function isoDateText(iso: string, lang: Lang): string {
  if (lang === 'en') return iso;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return formatParts({ y: +m[1], m: +m[2], d: +m[3] }, lang);
}

const LABELS: { re: RegExp; tr: Record<Exclude<Lang, 'en'>, string> }[] = [
  { re: /^page last reviewed:?\s+/i, tr: { fr: 'Page révisée pour la dernière fois le', es: 'Página revisada por última vez el', he: 'העמוד נבדק לאחרונה' } },
  { re: /^last reviewed on\s+/i, tr: { fr: 'Dernière révision le', es: 'Última revisión el', he: 'נבדק לאחרונה' } },
  { re: /^last reviewed\s+/i, tr: { fr: 'Dernière révision', es: 'Última revisión', he: 'נבדק לאחרונה' } },
  { re: /^reviewed:?\s+/i, tr: { fr: 'Révisé le', es: 'Revisado el', he: 'נבדק' } },
  { re: /^review date:?\s+/i, tr: { fr: 'Date de révision', es: 'Fecha de revisión', he: 'תאריך בדיקה' } },
  { re: /^last updated on\s+/i, tr: { fr: 'Dernière mise à jour le', es: 'Última actualización el', he: 'עודכן לאחרונה' } },
  { re: /^last updated\s+/i, tr: { fr: 'Dernière mise à jour', es: 'Última actualización', he: 'עודכן לאחרונה' } },
  { re: /^current as of:?\s+/i, tr: { fr: 'À jour au', es: 'Vigente al', he: 'עדכני נכון ל' } },
  { re: /^adaptation date:?\s+/i, tr: { fr: "Date d'adaptation", es: 'Fecha de adaptación', he: 'תאריך עיבוד' } },
  { re: /^page details date:?\s+/i, tr: { fr: 'Date des détails de la page', es: 'Fecha de los detalles de la página', he: 'תאריך בפרטי העמוד' } },
  { re: /^revised\s+/i, tr: { fr: 'Révisé en', es: 'Revisado en', he: 'תוקן ב' } },
];
const MODIFIED: Record<Exclude<Lang, 'en'>, string> = { fr: '(date de modification)', es: '(fecha de modificación)', he: '(תאריך שינוי)' };

function parseDate(s: string): Parts | null {
  let m: RegExpExecArray | null;
  const mon = (name: string) => EN_MONTHS.findIndex((x) => x.toLowerCase() === name.toLowerCase()) + 1;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) return { y: +m[1], m: +m[2], d: +m[3] };
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) return +m[1] <= 12 && +m[2] <= 31 ? { y: +m[3], m: +m[1], d: +m[2] } : null; // US order month/day/year (US and BC sources)
  if ((m = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(s))) return mon(m[2]) ? { y: +m[3], m: mon(m[2]), d: +m[1] } : null;
  if ((m = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(s))) return mon(m[1]) ? { y: +m[3], m: mon(m[1]), d: +m[2] } : null;
  if ((m = /^([A-Za-z]+) (\d{4})$/.exec(s))) return mon(m[1]) ? { y: +m[2], m: mon(m[1]) } : null;
  if ((m = /^(\d{4})$/.exec(s))) return { y: +m[1] };
  return null;
}

/** What an official page says about its own date, in the chosen language ("העמוד נבדק לאחרונה: 22 במרץ 2023"). English keeps the page's own words.
 *  Anything this cannot read safely is returned unchanged, in English. */
export function pageDateText(dateText: string, lang: Lang): string {
  if (lang === 'en') return dateText;
  let rest = dateText.trim();
  let modified = false;
  if (/\(date modified\)$/i.test(rest)) { modified = true; rest = rest.replace(/\s*\(date modified\)$/i, ''); }
  let label: string | null = null;
  for (const l of LABELS) {
    if (l.re.test(rest)) { label = l.tr[lang]; rest = rest.replace(l.re, ''); break; }
  }
  const parts = parseDate(rest);
  if (!parts) return dateText;
  const date = formatParts(parts, lang);
  const body = label ? `${label}: ${date}` : date;
  return modified ? `${body} ${MODIFIED[lang]}` : body;
}
