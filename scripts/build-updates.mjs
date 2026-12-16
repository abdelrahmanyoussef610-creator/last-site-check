#!/usr/bin/env node
/* Build the updates page from updates.json.
 *
 * updates.json is the only place a release is recorded. This script turns it
 * into updates.html: the readable page and its structured data both come from
 * the same file, so they cannot say different things.
 *
 * Run it after any change to updates.json:  node scripts/build-updates.mjs
 * A change that is shipped without an entry is caught by scripts/check-updates.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_PATH = join(root, 'updates.json');
export const PAGE_PATH = join(root, 'updates.html');

export function render(data) {
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const theme = data.theme || {};
const css = `
*{box-sizing:border-box}
/* the page wears the site's own colours, so the header and footer it now carries
   are the same room as the words under them, in either theme */
body{margin:0;background:var(--bg,${theme.bg});color:var(--txt,${theme.txt});font-family:"Cairo","Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.8;font-size:16px}
main.wrap{max-width:760px;margin:0 auto;padding:40px 20px 64px}
header.top{border-bottom:1px solid var(--line,${theme.line});padding-bottom:22px;margin-bottom:8px}
h1{font-size:clamp(26px,5vw,36px);line-height:1.25;margin:0 0 10px;font-weight:800}
.lead{margin:0;color:var(--dim,${theme.dim});font-size:16px}
ol.list{list-style:none;margin:28px 0 0;padding:0}
li.entry{padding:22px 0;border-bottom:1px solid var(--line,${theme.line})}
li.entry:last-child{border-bottom:0}
time{display:inline-block;font-weight:700;color:var(--gold,${theme.gold});font-size:14px;letter-spacing:.3px}
.ar{margin:8px 0 4px;font-size:17px;font-weight:600}
.en{margin:0;color:var(--dim,${theme.dim});font-size:15px}
p.dates{margin:8px 0 0;color:var(--dim,${theme.dim});font-size:14px}
@media (max-width:520px){main.wrap{padding:28px 16px 52px}}
`;

const entries = (data.entries || []).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

const list = entries.map((e) => `    <li class="entry">
      <time datetime="${esc(e.date)}">${esc(e.date)}</time>
      <p class="ar" lang="ar" dir="rtl">${esc(e.ar)}</p>
      <p class="en" lang="en" dir="ltr">${esc(e.en)}</p>
    </li>`).join('\n');

/* The site's own header and footer, the same markup every other page carries,
   so a visitor who lands here straight from a search result can still move. */
const nav = `<header class="hdr">
  <div class="hdr-in">
    <a class="brand" href="./"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x=".5" y=".5" width="33" height="33" rx="9" fill="#1B2240" stroke="rgba(255,255,255,.14)"/><circle cx="14.8" cy="14.8" r="7.2" fill="none" stroke="#FFD54A" stroke-width="2.6"/><path d="M11.7 14.9l2.3 2.4 4.2-4.8" fill="none" stroke="#FFD54A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.3 20.3 26.3 26.3" stroke="#FFD54A" stroke-width="3.2" stroke-linecap="round"/></svg><span>${esc(data.site)}</span></a>
    <nav class="nav" aria-label="menu"><a class="nav-a" href="./"><span class="t-ar">الأدوات</span><span class="t-en">Tools</span></a><a class="nav-a" href="check"><span class="t-ar">الفحص</span><span class="t-en">Check</span></a><a class="nav-a" href="stats"><span class="t-ar">الإحصائيات</span><span class="t-en">Stats</span></a><a class="nav-a" href="designs"><span class="t-ar">تصاميم</span><span class="t-en">Designs</span></a><a class="nav-a" href="projects"><span class="t-ar">المشاريع</span><span class="t-en">Projects</span></a><a class="nav-a" href="about"><span class="t-ar">عن الموقع</span><span class="t-en">About</span></a></nav>
    <button class="langbtn" id="langbtn" type="button" aria-label="language">EN</button><button class="themebtn" id="themebtn" type="button" aria-pressed="false" aria-label="theme"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg><span class="t-ar">ليلي</span><span class="t-en">Dark</span></button>
  </div>
</header>`;

const foot = `<footer class="ftr">
  <div class="wrap ftr-in">
    <div class="ftr-brand"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x=".5" y=".5" width="33" height="33" rx="9" fill="#1B2240" stroke="rgba(255,255,255,.14)"/><circle cx="14.8" cy="14.8" r="7.4" fill="none" stroke="#FFD54A" stroke-width="2.6"/><path d="M14.8 9.6l4.6 1.8v4.1c0 2.8-2.1 4.8-4.6 5.8-2.5-1-4.6-3-4.6-5.8v-4.1z" fill="#FFD54A"/><path d="M12.5 14.6l1.8 1.9 3.1-3.5" fill="none" stroke="#12172B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.8 20.8 26.4 26.4" stroke="#FFD54A" stroke-width="3" stroke-linecap="round"/></svg><span>${esc(data.site)}</span></div>
    <div class="ftr-links">
      <a href="checks"><span class="t-ar">ما الذي نفحصه</span><span class="t-en">What we check</span></a>
      <a href="stats"><span class="t-ar">إحصاءات</span><span class="t-en">Stats</span></a>
      <a href="about"><span class="t-ar">عن الموقع</span><span class="t-en">About</span></a>
      <a href="privacy"><span class="t-ar">الخصوصية</span><span class="t-en">Privacy</span></a>
      <a href="terms"><span class="t-ar">الشروط</span><span class="t-en">Terms</span></a>
    </div>
    <p class="ftr-cc">© <span id="yr">2026</span> ${esc(data.site)}</p>
  </div>
</footer>`;

/* Structured data: one ItemList, newest first, each release a CreativeWork with
   its date and both languages. Same file, same facts as the page. */
const ld = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: `${data.site} - release history`,
  url: data.canonical,
  numberOfItems: entries.length,
  itemListOrder: 'https://schema.org/ItemListOrderDescending',
  itemListElement: entries.map((e, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'CreativeWork',
      name: (e.en || '').slice(0, 110),
      description: e.en,
      inLanguage: ['ar', 'en'],
      datePublished: e.date,
      about: data.site,
    },
  })),
};

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(data.title)}</title>
<meta name="description" content="${esc(data.description)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${esc(data.canonical)}">
<meta name="theme-color" content="${theme.bg}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(data.title)}">
<meta property="og:description" content="${esc(data.description)}">
<meta property="og:url" content="${esc(data.canonical)}">
<meta property="og:locale" content="ar_EG">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(data.title)}">
<meta name="twitter:description" content="${esc(data.description)}">
<link rel="icon" href="${data.prefix || ''}favicon.ico" sizes="any">
<link rel="icon" href="${data.prefix || ''}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${data.prefix || ''}icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${data.prefix || ''}apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${data.prefix || '/'}site.css">
<style>${css}</style>
<script src="${data.prefix || '/'}lang.js"></script>
<script src="${data.prefix || '/'}theme.js"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
${nav}
<main class="wrap">
  <header class="top">
    <h1>${esc(data.h1)}</h1>
    <p class="lead" lang="ar" dir="rtl">${esc(data.lead_ar)}</p>
    <p class="lead" lang="en" dir="ltr">${esc(data.lead_en)}</p>
  </header>
  <ol class="list">
${list}
  </ol>
  <p class="dates" lang="ar" dir="rtl">الأحدث فوق. التواريخ بتوقيت القاهرة.</p>
  <p class="dates" lang="en" dir="ltr">Newest first. Dates are Cairo time.</p>
</main>
${foot}
<script src="${data.prefix || '/'}site.js" defer></script>
</body>
</html>
`;

return { html, count: entries.length };
}

if (process.argv[1] && process.argv[1].endsWith('build-updates.mjs')) {
  const data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
  const { html, count } = render(data);
  writeFileSync(PAGE_PATH, html);
  console.log(`updates.html written from updates.json (${count} entries)`);
}
