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
        const date = t.includes(f.pageReviewed) ? 'date ok' : `DATE "${f.pageReviewed}" not found`;
        line = t.includes(q) ? `OK, ${date}` : squash(t).includes(squash(q)) ? `LOOSE, ${date}` : `FAIL, ${date}`;
        if (r.url !== f.url) line += ` (REDIRECTED to ${r.url})`;
      }
    } catch (e) { line = `MANUAL (${e.message})`; }
    if (!line.startsWith('OK')) bad++;
    console.log(`${id} [${f.lang}] ${line}\n  ${f.url}`);
  }
}
console.log(bad ? `${bad} line(s) need a look` : 'All quotes found word for word');
