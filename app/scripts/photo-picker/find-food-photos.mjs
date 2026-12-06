#!/usr/bin/env node
// Finds up to 3 public domain / CC0 candidate photos on Wikimedia Commons per food, downloads small previews,
// and writes one HTML sheet to pick from. No keys, no spend. Needs Node 18 or newer.
// Usage: node scripts/photo-picker/find-food-photos.mjs [outDir]   (default: photo-picker-out)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || 'photo-picker-out';
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'FoodPhotoPicker/1.0 (open-source health app; one-off candidate search)';
const PER_FOOD = 3;
const OK_LICENSE = /^(public domain|cc0|cc-zero|pd[- ])/i; // matched against Commons LicenseShortName
const BAD_TITLE = /\b(logo|map|diagram|icon|drawing|illustration|poster|label|packag|brand|menu)\b/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h) => String(h ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function get(url, binary = false) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * attempt); continue; }
    throw new Error(`${res.status} ${url}`);
  }
  throw new Error(`gave up ${url}`);
}

async function search(query) {
  const p = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '40',
    prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '160', iiextmetadatafilter: 'LicenseShortName|Artist|ImageDescription', origin: '*',
  });
  const j = await get(`${API}?${p}`);
  const pages = Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  const found = [];
  for (const pg of pages) {
    const ii = pg.imageinfo?.[0];
    if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) continue;
    if (ii.width < 400 || ii.height < 400) continue; // skip tiny images
    if (BAD_TITLE.test(pg.title)) continue;
    const lic = strip(ii.extmetadata?.LicenseShortName?.value);
    if (!OK_LICENSE.test(lic)) continue;
    found.push({
      title: pg.title, license: lic, author: strip(ii.extmetadata?.Artist?.value) || 'unknown',
      pageUrl: ii.descriptionurl, thumbUrl: ii.thumburl,
    });
    if (found.length === PER_FOOD) break;
  }
  return found;
}

const foods = JSON.parse(await readFile(join(here, 'food-photo-gaps.json'), 'utf8'));
await mkdir(join(out, 'thumbs'), { recursive: true });
const results = [];
let n = 0;
for (const f of foods) {
  n++;
  let cands = [];
  try { cands = await search(f.query); } catch (e) { console.log(`  ! ${f.name}: ${e.message}`); }
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    const file = `${f.id.replace(/[^a-z0-9]+/gi, '_')}_${i + 1}.jpg`;
    try { await writeFile(join(out, 'thumbs', file), await get(c.thumbUrl, true)); c.thumb = `thumbs/${file}`; } catch (e) { console.log(`  ! thumb ${f.name}: ${e.message}`); }
  }
  cands = cands.filter((c) => c.thumb);
  results.push({ ...f, candidates: cands });
  console.log(`[${n}/${foods.length}] ${f.name}: ${cands.length} candidate(s)`);
  await sleep(400);
}
await writeFile(join(out, 'candidates.json'), JSON.stringify(results, null, 1));

const cards = results.map((r, k) => {
  const opts = r.candidates.map((c, i) => `
    <label class="opt"><input type="radio" name="f${k}" value="${i}" data-food="${esc(r.id)}">
      <img src="${esc(c.thumb)}" alt="" loading="lazy">
      <span class="meta">${esc(c.license)}<br>${esc(c.author.slice(0, 60))}<br><a href="${esc(c.pageUrl)}" target="_blank" rel="noopener">source</a></span></label>`).join('');
  return `<section><h2>${esc(r.name)} <small>${esc(r.group)}</small></h2><div class="row">${opts}
    <label class="opt none"><input type="radio" name="f${k}" value="none" data-food="${esc(r.id)}" checked><span class="meta">None of these<br>(keep icon)</span></label></div></section>`;
}).join('\n');
await writeFile(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Pick food photos</title>
<style>body{font:16px system-ui;margin:20px;max-width:1100px}h2{margin:18px 0 6px}small{color:#666;font-weight:400}.row{display:flex;gap:12px;flex-wrap:wrap}
.opt{border:2px solid #ccc;border-radius:10px;padding:6px;width:180px;cursor:pointer;display:block}.opt:has(input:checked){border-color:#0a5bd3;background:#e8f1ff}
.opt img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;display:block}.meta{font-size:12px;color:#444}.none{display:flex;align-items:center;justify-content:center;text-align:center}
button{font-size:18px;padding:12px 20px;position:sticky;bottom:10px}</style>
<h1>Pick one photo per food</h1><p>Only public domain or CC0 candidates (Wikimedia Commons). Click the source link to see the full picture. Leave "None" if no photo is right. Then press the button at the bottom.</p>
${cards}
<button id="go">Save my choices (picks.json)</button>
<script>
const R=${JSON.stringify(results.map((r) => ({ id: r.id, name: r.name, candidates: r.candidates.map(({ title, license, author, pageUrl }) => ({ title, license, author, pageUrl })) })))};
document.getElementById('go').onclick=()=>{
  const picks=[];
  R.forEach((r,k)=>{const v=document.querySelector('input[name=f'+k+']:checked').value;if(v!=='none'){const c=r.candidates[+v];picks.push({id:r.id,name:r.name,...c});}});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(picks,null,1)],{type:'application/json'}));a.download='picks.json';a.click();
};
</script>`);
console.log(`\nDone. Open ${join(out, 'index.html')} in your browser.`);
