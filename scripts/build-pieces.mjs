#!/usr/bin/env node
/* One real page per design piece.
 *
 * The gallery is one page with 182 pieces built in the browser, and its
 * copy-link produced /designs#p=<id>. Everything after # never reaches a
 * server, so none of the pieces could be indexed and a shared link showed the
 * whole gallery rather than the piece.
 *
 * This writes designs/<id>.html for every piece: its own title, description,
 * og:title, twitter:title, canonical and og:locale in the file itself, and the
 * piece's markup already in the HTML, built here in a DOM rather than filled in
 * by a script. The page still loads the piece's own script so it stays alive.
 *
 * Run: node scripts/build-pieces.mjs
 * The gallery's old #p= links are rewritten to these paths by designs.js.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { JSDOM } = require(process.env.JSDOM_PATH || '/tmp/pg/node_modules/jsdom');

const SITE = 'Last Site Check';
const BASE = 'https://last-site-check.pages.dev/abdelrahmanyoussef610';
const OUT = join(root, 'designs');

/* ---- a DOM to build the pieces in --------------------------------------- */
const dom = new JSDOM('<!doctype html><html lang="ar" dir="rtl"><body></body></html>', {
  pretendToBeVisual: false,
  runScripts: 'outside-only',
  url: BASE + '/designs',
});
const { window } = dom;
const g = window;

/* The pieces were written for a real browser. These are the few things jsdom
   does not have and the pieces touch; everything else they use is standard. */
/* no animation frames: the pieces schedule loops, and a loop that ticks would
   keep the process alive for ever and change nothing in the markup */
g.requestAnimationFrame = () => 1;
g.cancelAnimationFrame = () => {};
g.setTimeout = ((orig) => (fn) => { try { return orig(fn, 0); } catch (e) { return 0; } })(g.setTimeout);
g.matchMedia = g.matchMedia || ((q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
g.ResizeObserver = g.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
g.IntersectionObserver = g.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} };
g.HTMLCanvasElement.prototype.getContext = () => null;
g.HTMLElement.prototype.scrollIntoView = g.HTMLElement.prototype.scrollIntoView || function () {};
g.HTMLElement.prototype.animate = g.HTMLElement.prototype.animate || function () { return { cancel() {}, finished: Promise.resolve(), onfinish: null, play() {}, pause() {} }; };
g.PointerEvent = g.PointerEvent || g.MouseEvent;
g.HTMLElement.prototype.setPointerCapture = g.HTMLElement.prototype.setPointerCapture || function () {};
g.HTMLElement.prototype.releasePointerCapture = g.HTMLElement.prototype.releasePointerCapture || function () {};

const run = (file) => {
  const code = readFileSync(join(root, file), 'utf8');
  window.eval(code);
};

run('dg/kit.js');
run('dg/pieces.js');
const batches = readdirSync(join(root, 'dg')).filter((f) => /^b\d+\.js$/.test(f)).sort((a, b) => (+a.match(/\d+/)[0]) - (+b.match(/\d+/)[0]));
for (const f of batches) run('dg/' + f);
run('dg/piececss.js');

const PIECES = g.DG_PIECES || [];
const CATS = g.DG_CATS || [];
const CSS = g.DGP_CSS || {};
const catOf = (id) => CATS.find((c) => c[0] === id) || ['', '', '', 'paper'];
const fileOf = {}; /* piece id -> the batch file that defines it */
for (const f of batches) {
  const src = readFileSync(join(root, 'dg', f), 'utf8');
  for (const p of PIECES) {
    if (src.includes("id: '" + p.id + "'")) fileOf[p.id] = f;
  }
}

/* ---- the page ----------------------------------------------------------- */
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const NAV = (on) => `<header class="hdr">
  <div class="hdr-in">
    <a class="brand" href="/abdelrahmanyoussef610/"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x=".5" y=".5" width="33" height="33" rx="9" fill="#1B2240" stroke="rgba(255,255,255,.14)"/><circle cx="14.8" cy="14.8" r="7.2" fill="none" stroke="#FFD54A" stroke-width="2.6"/><path d="M11.7 14.9l2.3 2.4 4.2-4.8" fill="none" stroke="#FFD54A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.3 20.3 26.3 26.3" stroke="#FFD54A" stroke-width="3.2" stroke-linecap="round"/></svg><span>${SITE}</span></a>
    <nav class="nav" aria-label="menu"><a class="nav-a" href="/abdelrahmanyoussef610/"><span class="t-ar" lang="ar">الأدوات</span><span class="t-en" lang="en">Tools</span></a><a class="nav-a" href="/abdelrahmanyoussef610/check"><span class="t-ar" lang="ar">الفحص</span><span class="t-en" lang="en">Check</span></a><a class="nav-a" href="/abdelrahmanyoussef610/stats"><span class="t-ar" lang="ar">الإحصائيات</span><span class="t-en" lang="en">Stats</span></a><a class="nav-a${on === 'designs' ? ' on' : ''}" href="/abdelrahmanyoussef610/designs"><span class="t-ar" lang="ar">تصاميم</span><span class="t-en" lang="en">Designs</span></a><a class="nav-a" href="/abdelrahmanyoussef610/projects"><span class="t-ar" lang="ar">المشاريع</span><span class="t-en" lang="en">Projects</span></a><a class="nav-a" href="/abdelrahmanyoussef610/about"><span class="t-ar" lang="ar">عن الموقع</span><span class="t-en" lang="en">About</span></a></nav>
    <button class="langbtn" id="langbtn" type="button" aria-label="language">EN</button><button class="themebtn" id="themebtn" type="button" aria-pressed="false" aria-label="theme"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg><span class="t-ar" lang="ar">ليلي</span><span class="t-en" lang="en">Dark</span></button>
  </div>
</header>`;

const FOOT = `<footer class="ftr">
  <div class="wrap ftr-in">
    <div class="ftr-brand"><span>${SITE}</span></div>
    <div class="ftr-links">
      <a href="/abdelrahmanyoussef610/checks"><span class="t-ar" lang="ar">ما الذي نفحصه</span><span class="t-en" lang="en">What we check</span></a>
      <a href="/abdelrahmanyoussef610/designs"><span class="t-ar" lang="ar">تصاميم</span><span class="t-en" lang="en">Designs</span></a>
      <a href="/abdelrahmanyoussef610/about"><span class="t-ar" lang="ar">عن الموقع</span><span class="t-en" lang="en">About</span></a>
      <a href="/abdelrahmanyoussef610/privacy"><span class="t-ar" lang="ar">الخصوصية</span><span class="t-en" lang="en">Privacy</span></a>
    </div>
    <p class="ftr-cc">© <span id="yr">2026</span> ${SITE}</p>
  </div>
</footer>`;

function page(p, markup, cat, extraCss, batch) {
  const s = cat[3] || 'paper';
  const arTitle = `${p.ar} - ${SITE}`;
  const enTitle = `${p.en} - ${SITE}`;
  const arDesc = p.ar_note || p.ar;
  const enDesc = p.en_note || p.en;
  const url = `${BASE}/designs/${p.id}`;
  const catAr = cat[1], catEn = cat[2];
  return `<!doctype html>
<html lang="ar" dir="rtl" data-lang="ar">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title data-ar="${esc(arTitle)}" data-en="${esc(enTitle)}">${esc(arTitle)}</title>
<meta name="description" data-ar="${esc(arDesc)}" data-en="${esc(enDesc)}" content="${esc(arDesc)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${esc(arTitle)}">
<meta name="twitter:title" content="${esc(arTitle)}">
<meta property="og:description" content="${esc(arDesc)}">
<meta name="twitter:description" content="${esc(arDesc)}">
<meta property="og:locale" content="ar_EG">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${BASE}/og.png">
<meta name="theme-color" content="#080C1A">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/designs.css">
<link rel="stylesheet" href="/dg/pieces.css">
<link rel="stylesheet" href="/dg/piece-shared.css">
<style>${extraCss || ''}
.pc-wrap{max-width:760px;margin:0 auto;padding:32px 20px 56px}
.pc-h{font-size:clamp(26px,5vw,36px);line-height:1.25;margin:0 0 6px;font-weight:800}
.pc-cat{font-size:13px;font-weight:700;letter-spacing:.4px;color:var(--dim,#6E6557);text-transform:uppercase}
.pc-note{color:var(--body,#3B352C);font-size:16px;margin:10px 0 0}
.pc-stage{margin:24px 0 8px}
.pc-back{display:inline-block;margin-top:22px;font-weight:700}
</style>
<script src='/lang.js'></script>
<script src='/theme.js'></script>
</head>
<body data-page="designs">
${NAV('designs')}
<main class="pc-wrap">
  <p class="pc-cat"><span class="t-ar" lang="ar">${esc(catAr)}</span><span class="t-en" lang="en">${esc(catEn)}</span></p>
  <h1 class="pc-h"><span class="t-ar" lang="ar">${esc(p.ar)}</span><span class="t-en" lang="en">${esc(p.en)}</span></h1>
  <p class="pc-note"><span class="t-ar" lang="ar">${esc(arDesc)}</span><span class="t-en" lang="en">${esc(enDesc)}</span></p>
  <div class="pc-stage">
    <article class="dg-card" data-id="${esc(p.id)}" data-cat="${esc(p.cat)}" data-s="${esc(s)}" data-a="${esc(p.accent || 'graphite')}" data-f="${esc(p.form || 'frame')}">
      <div class="dg-stage dg-on" id="stage">${markup}</div>
    </article>
  </div>
  <a class="pc-back" href="/abdelrahmanyoussef610/designs"><span class="t-ar" lang="ar">كل التصاميم</span><span class="t-en" lang="en">All the designs</span></a>
</main>
${FOOT}
<script src="/config.js"></script>
<script src="/site.js" defer></script>
<script src="/dg/kit.js"></script>
<script src="/dg/pieces.js"></script>
<script src="/dg/${batch}"></script>
<script>
/* The markup above is already the piece. This runs its own build again so the
   interactions work, and does nothing at all if that fails. */
(function(){
  try {
    var stage = document.getElementById('stage');
    var p = (window.DG_PIECES || []).filter(function(x){ return x.id === ${JSON.stringify(p.id)}; })[0];
    if (!p || !stage) return;
    var html = stage.innerHTML;
    try { stage.innerHTML = ''; p.build(stage); } catch (e) { stage.innerHTML = html; }
  } catch (e) {}
})();
</script>
</body>
</html>
`;
}

/* ---- the shared surface CSS, once --------------------------------------- */
writeFileSync(join(root, 'dg/piece-shared.css'), CSS.__shared || '');

/* ---- build every piece -------------------------------------------------- */
mkdirSync(OUT, { recursive: true });
let made = 0;
const failed = [];
for (const p of PIECES) {
  const cat = catOf(p.cat);
  const stage = g.document.createElement('div');
  let markup = '';
  try {
    p.build(stage);
    markup = stage.innerHTML;
  } catch (e) {
    failed.push(p.id + ': ' + (e && e.message));
  }
  if (!markup) failed.push(p.id + ': empty markup');
  const html = page(p, markup, cat, CSS[p.id] || '', fileOf[p.id] || 'b1.js');
  writeFileSync(join(OUT, p.id + '.html'), html);
  made++;
}
console.log(`designs/<id>.html written: ${made} pages from ${PIECES.length} pieces`);
if (failed.length) console.log('problems:\n  ' + failed.join('\n  '));
try { dom.window.close(); } catch (e) {}
process.exit(0);
