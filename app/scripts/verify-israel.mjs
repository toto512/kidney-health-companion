// Checks that every quote in src/content/conditionsIL.ts appears word for word on its Israel Ministry of Health page.
// Run from the app folder on a machine that can reach me.health.gov.il:
//   node --no-warnings --experimental-strip-types scripts/verify-israel.mjs
// OK = exact text found. LOOSE = same letters/digits after removing spaces and punctuation (compare by eye). FAIL or MANUAL = open the link.
import { IL_FACTS } from '../src/content/conditionsIL.ts';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const flat = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&shy;|&#173;|[­​‌‍‎‏﻿]/gi, '').replace(/&nbsp;|&#160;| | /gi, ' ')
  .replace(/&amp;/g, '&').replace(/&#0?39;|&#x27;|&#8217;|&rsquo;|’|‘/g, "'").replace(/&quot;|&ldquo;|&rdquo;|“|”/g, '"')
  .replace(/&ndash;|&mdash;|–|—/g, '-').replace(/\s+/g, ' ').replace(/ ([.,;:!?)])/g, '$1').replace(/\( /g, '(').trim();
const squash = (s) => s.replace(/[^\p{L}\p{N}]/gu, '');
const HE_MONTHS = { January: 'ינואר', February: 'פברואר', March: 'מרץ', April: 'אפריל', May: 'מאי', June: 'יוני', July: 'יולי', August: 'אוגוסט', September: 'ספטמבר', October: 'אוקטובר', November: 'נובמבר', December: 'דצמבר' };
// Hebrew pages print the month in Hebrew ("9 אוקטובר 2024"), so the English date we store is converted before the search.
const dateFor = (f) => f.lang === 'he' ? f.pageReviewed.replace(/[A-Za-z]+/, (m) => HE_MONTHS[m] ?? m) : f.pageReviewed;
let bad = 0;
for (const [id, facts] of Object.entries(IL_FACTS)) {
  for (const f of facts) {
    let line;
    try {
      const r = await fetch(f.url, { headers: { 'user-agent': UA, 'accept-language': f.lang }, redirect: 'follow' });
      if (!r.ok) { line = `MANUAL (HTTP ${r.status})`; }
      else {
        const t = flat(await r.text());
        const q = flat(f.quote);
        const d = dateFor(f);
        const date = t.includes(d) ? 'date ok' : `DATE "${d}" not found`;
        line = t.includes(q) ? `OK, ${date}` : squash(t).includes(squash(q)) ? `LOOSE, ${date}` : `FAIL, ${date}`;
        const at = t.indexOf(q);
        if (at >= 0) line += `\n  sentence continues: "${t.slice(at + q.length, at + q.length + 80)}"`;
        else { const w = q.split(' ').slice(0, 3).join(' '); const i = t.indexOf(w); line += i >= 0 ? `\n  page says: "${t.slice(i, i + q.length + 40)}"` : '\n  first words not on page'; }
        if (r.url !== f.url) line += ` (REDIRECTED to ${r.url})`;
      }
    } catch (e) { line = `MANUAL (${e.message})`; }
    if (!line.startsWith('OK')) bad++;
    console.log(`${id} [${f.lang}] ${line}\n  ${f.url}`);
  }
}
console.log(bad ? `${bad} line(s) need a look` : 'All quotes found word for word');
