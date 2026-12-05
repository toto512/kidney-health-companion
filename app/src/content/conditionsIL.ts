// Israel Ministry of Health text, copied verbatim. Hebrew pages are quoted in Hebrew. An English quote appears only
// where the Ministry publishes its own English page (no translation of ours is shown as official).
// Pilot: conditions with no Ministry of Health page found are absent (ckd, gout), and the screen says so.
export type ILFact = {
  lang: 'he' | 'en';
  quote: string;
  source: string;
  url: string;
  pageReviewed: string; // as the page states it
  checkedOn: string; // ISO date we read the page
};

const BASE = 'https://me.health.gov.il';
const SRC = 'Israel Ministry of Health (older adults site)';
const CHECKED = '2026-12-05';
const he = (path: string, quote: string, pageReviewed: string): ILFact => ({ lang: 'he', quote, source: SRC, url: `${BASE}/older-adult/keep-me-healthy/common-conditions/${path}/`, pageReviewed, checkedOn: CHECKED });
const en = (path: string, quote: string, pageReviewed: string): ILFact => ({ lang: 'en', quote, source: SRC, url: `${BASE}/en/older-adult/keep-me-healthy/common-conditions/${path}/`, pageReviewed, checkedOn: CHECKED });

export const IL_FACTS: Record<string, ILFact[]> = {
  hbp: [
    he('high-blood-presure', 'יתר לחץ דם (כלומר, לחץ דם גבוה מ- 140/90) הוא אחד מגורמי הסיכון העיקריים למחלות לב וכלי דם', '4 January 2024'),
    en('high-blood-presure', 'High blood pressure can be caused by lifestyle factors or diseases.', '15 January 2025'),
  ],
  diabetes: [
    he('diabetes-type-2', 'שמירה קפדנית על אורח חיים בריא ופעיל עשויה לדחות במשך שנים הופעת סוכרת ולהפחית את סיבוכיה.', '9 October 2024'),
    en('diabetes-type-2', 'From the age of 64, one in four people in Israel has diabetes, which is a condition that causes high blood sugar levels.', '20 November 2025'),
  ],
  heart: [
    he('heart-diseases', 'מחלות לב הן הסיבה השנייה בשכיחותה למוות בישראל.', '9 October 2024'),
    en('heart-diseases', 'Heart diseases are the second leading cause of death in Israel.', '1 September 2024'),
  ],
};
