/* node test/run.js  - runs the engine over real scans and hand-made pages.
   Needs cheerio: npm i cheerio (or NODE_PATH to a global install). */
const fs = require('fs');
const cheerio = require('cheerio');
const F = require('../fixers.js');
const fx = require('./fixtures.js');

let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; return; }
  fail++; console.log('FAIL  ' + name + (extra ? '  -> ' + extra : ''));
}
function load(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function lines(s) { return s.split('\n'); }
function diffCounts(a, b) {
  const A = lines(a), B = lines(b), setA = new Set(A), setB = new Set(B);
  let removed = 0, added = 0;
  A.forEach(l => { if (!setB.has(l)) removed++; });
  B.forEach(l => { if (!setA.has(l)) added++; });
  return { removed, added };
}
function checkHtml(name, orig, out) {
  const $ = cheerio.load(out);
  ok($('meta[name="viewport"]').length === 1, name + ': one viewport');
  ok($('meta[name="description"]').length <= 1, name + ': at most one description');
  ok($('title').length === 1 && $('title').text().trim().length > 0, name + ': one non-empty title');
  ok($('html').attr('lang'), name + ': html has lang');
  const d = diffCounts(orig, out);
  ok(d.removed <= 2, name + ': original lines kept (removed ' + d.removed + ')');
}

/* ---- 1. example.com, real scan, real page ---- */
const scanEx = load(__dirname + '/fixtures/example.json');
const htmlEx = fs.readFileSync(__dirname + '/fixtures/example.html', 'utf8');
let r = F.build({ scan: scanEx, html: htmlEx, lang: 'ar', today: '2026-12-07' });
const names = r.files.map(f => f.name);
['index.html', 'privacy.html', 'terms.html', '_headers', '_redirects', 'security.txt'].forEach(n =>
  ok(names.indexOf(n) >= 0, 'example: file ' + n, names.join(',')));
const outEx = r.files.find(f => f.name === 'index.html').content;
checkHtml('example', htmlEx, outEx);
ok(/مخبز|Example Domain/.test(outEx), 'example: title derived');
ok(/_headers/.test(r.files.find(f => f.name === '_headers').content) === false, 'headers file has no junk');
ok(/Content-Security-Policy: default-src 'self'/.test(r.files.find(f => f.name === '_headers').content), 'example: csp line present');
ok(/http:\/\/example\.com\/\*/.test(r.files.find(f => f.name === '_redirects').content), 'example: redirect line');
ok(/Contact: mailto:/.test(r.files.find(f => f.name === 'security.txt').content), 'example: security.txt contact');
ok(r.fixed.length >= 8, 'example: fixed list populated', r.fixed.length);
ok(r.manual.length === 0, 'example: nothing manual', JSON.stringify(r.manual));

/* ---- 2. neverssl, no viewport, no lang ---- */
const scanN = load(__dirname + '/fixtures/never.json');
const htmlN = '<!doctype html><html><head><meta charset="utf-8"><title>NeverSSL</title></head><body><h1>NeverSSL</h1><p>This page is served over plain HTTP on purpose.</p></body></html>';
r = F.build({ scan: scanN, html: htmlN, lang: 'en', today: '2026-12-07' });
let outN = r.files.find(f => f.name === 'index.html').content;
checkHtml('neverssl', htmlN, outN);
ok(/lang="en"/.test(outN), 'neverssl: lang added as en');
ok(/width=device-width/.test(outN), 'neverssl: viewport added');

/* ---- 3. github.io host: headers are manual, no _headers file ---- */
const scanG = load(__dirname + '/fixtures/game.json');
const htmlG = fs.readFileSync(__dirname + '/fixtures/game.html', 'utf8');
r = F.build({ scan: scanG, html: htmlG, lang: 'ar', today: '2026-12-07', ids: ['csp', 'nosniff', 'framing'] });
ok(!r.files.some(f => f.name === '_headers'), 'github.io: no _headers file');
ok(r.manual.filter(m => m.id === 'csp').length === 1, 'github.io: csp manual once');
ok(/Cloudflare Pages/.test(r.manual.find(m => m.id === 'csp').text), 'github.io: names the way out');

/* ---- 4. our own page: only the cors warning, nothing to fix ---- */
const scanO = load(__dirname + '/fixtures/ours.json');
const htmlO = fs.readFileSync(__dirname + '/fixtures/ours.html', 'utf8');
r = F.build({ scan: scanO, html: htmlO, lang: 'ar', today: '2026-12-07' });
ok(r.files.length === 0, 'ours: no files when nothing is ticked', r.files.map(f => f.name).join(','));
ok(r.manual.length === 1 && r.manual[0].id === 'cors', 'ours: cors is manual');

/* ---- 5. hand-made pages ---- */
r = F.build({ scan: { host: 'bakery.test', checks: [
  { id: 'title', status: 'fail' }, { id: 'description', status: 'fail' }, { id: 'viewport', status: 'fail' },
  { id: 'lang', status: 'fail' }, { id: 'legal', status: 'fail' }, { id: 'csp', status: 'fail' },
  { id: 'securitytxt', status: 'fail' }] }, html: fx.bare, lang: 'ar', today: '2026-12-07' });
let out = r.files.find(f => f.name === 'index.html').content;
checkHtml('bare', fx.bare, out);
ok(/lang="ar"/.test(out), 'bare: arabic detected');
ok(/<title>مخبز أبو خالد<\/title>/.test(out), 'bare: title from h1', /<title>.*<\/title>/.exec(out));
ok(/<footer/.test(out), 'bare: legal footer added');
ok(r.files.some(f => f.name === 'privacy.html'), 'bare: privacy page');
ok(/content="[^"]{20,155}"/.test(out), 'bare: description from first paragraph');

/* no head at all */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'viewport', status: 'fail' }, { id: 'csp', status: 'fail' }] }, html: fx.noHead, lang: 'en', today: '2026-12-07' });
out = r.files.find(f => f.name === 'index.html').content;
ok(/name="viewport"/.test(out), 'noHead: viewport inserted');
ok(out.indexOf('name="viewport"') < out.indexOf('<body'), 'noHead: inserted before body');

/* uppercase tags */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'title', status: 'warn' }] }, html: fx.upper, lang: 'en', today: '2026-12-07' });
out = r.files.find(f => f.name === 'index.html').content;
ok((out.match(/<title/gi) || []).length === 1, 'upper: single title tag');
ok(/lang="en"/i.test(out), 'upper: lang kept');

/* existing description with content first */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'description', status: 'warn' }] }, html: fx.metaOrder, lang: 'en', today: '2026-12-07' });
out = r.files.find(f => f.name === 'index.html').content;
ok((out.match(/name="description"/g) || []).length === 1, 'metaOrder: replaced, not duplicated');
ok(!/a description that is here already/.test(out), 'metaOrder: old text replaced');

/* csp built from what the page loads */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'csp', status: 'fail' }] }, html: fx.fonts, lang: 'en', today: '2026-12-07' });
const hdrs = r.files.find(f => f.name === '_headers').content;
ok(/fonts\.googleapis\.com/.test(hdrs), 'fonts: google fonts in style-src');
ok(/fonts\.gstatic\.com/.test(hdrs), 'fonts: gstatic in font-src');
ok(/pagead2\.googlesyndication\.com/.test(hdrs), 'fonts: ad host in script-src');

/* arabic page without lang */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'lang', status: 'fail' }] }, html: fx.arabicNoLang, lang: 'en', today: '2026-12-07' });
out = r.files.find(f => f.name === 'index.html').content;
ok(/lang="ar"/.test(out), 'arabic: lang ar even with english ui');

/* legal: one link already there */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'legal', status: 'fail' }] }, html: fx.links, lang: 'en', today: '2026-12-07' });
out = r.files.find(f => f.name === 'index.html').content;
ok((out.match(/privacy\.html/g) || []).length === 1, 'links: privacy not duplicated');
ok(/href="terms\.html"/.test(out), 'links: terms added');

/* truncated source: no html file, reason too_big */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'title', status: 'fail' }, { id: 'securitytxt', status: 'fail' }] }, html: fx.bare, truncated: true, lang: 'en', today: '2026-12-07' });
ok(!r.files.some(f => f.name === 'index.html'), 'truncated: no index.html');
ok(r.skipped.some(s => s.reason === 'too_big'), 'truncated: reason recorded');
ok(r.files.some(f => f.name === 'security.txt'), 'truncated: other files still built');

/* no source at all */
r = F.build({ scan: { host: 'x.test', checks: [{ id: 'title', status: 'fail' }, { id: 'csp', status: 'fail' }] }, html: null, lang: 'en', today: '2026-12-07' });
ok(r.skipped.some(s => s.reason === 'no_html'), 'nosource: reason recorded');
ok(r.files.some(f => f.name === '_headers'), 'nosource: headers still built');

/* mixed content rewrite */
r = F.build({ scan: { host: 'x.test', checks: [] }, html: fx.noHead, lang: 'en', today: '2026-12-07' });
ok(F.scanHosts(fx.noHead).img.indexOf('http://cdn.example.net') >= 0, 'mixed: http host seen');


/* ---- 6. multi-page packs ---- */
const aboutPage = '<!doctype html><html><head><meta charset="utf-8"><meta name="description" content="Who we are, in the words the site already wrote."></head><body><h1>About us</h1><p>Who we are.</p></body></html>';
const donePage = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact</title><meta name="description" content="Write to us."></head><body><h1>Contact</h1><p>Write to us.</p></body></html>';
const adPage = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Blog</title><meta name="description" content="Posts."><script src="https://ads.example.org/a.js"></script></head><body><h1>Blog</h1><p>Posts.</p></body></html>';
const scanMulti = { host: 'example.com', checks: [
  { id: 'title', status: 'fail' }, { id: 'description', status: 'fail' }, { id: 'viewport', status: 'fail' },
  { id: 'lang', status: 'fail' }, { id: 'legal', status: 'fail' }, { id: 'csp', status: 'fail' }] };

r = F.build({
  scan: scanMulti, url: 'https://example.com/', html: htmlEx, lang: 'en', today: '2026-12-07',
  pages: [
    { url: 'https://example.com/', html: htmlEx, primary: true },
    { url: 'https://example.com/about', html: aboutPage },
    { url: 'https://example.com/contact.html', html: donePage },
    { url: 'https://example.com/blog/', html: adPage }
  ]
});
const mNames = r.files.map(f => f.name);
ok(mNames.indexOf('index.html') >= 0, 'multi: primary file is index.html', mNames.join(','));
ok(mNames.indexOf('about.html') >= 0, 'multi: pretty URL page built as about.html', mNames.join(','));
ok(mNames.indexOf('contact.html') >= 0, 'multi: .html page kept its name');
ok(mNames.indexOf('blog/index.html') >= 0, 'multi: directory page built as dir/index.html', mNames.join(','));
const aboutOut = r.files.find(f => f.name === 'about.html').content;
ok(/name="viewport"/.test(aboutOut), 'multi: missing viewport added on a sub-page');
ok(/<title>About us<\/title>/.test(aboutOut), 'multi: missing title filled from the h1', /<title>[^<]*<\/title>/.exec(aboutOut));
ok(/Who we are, in the words the site already wrote\./.test(aboutOut), 'multi: existing description kept');
ok(/lang="en"/.test(aboutOut), 'multi: missing lang filled');
const d = diffCounts(aboutPage, aboutOut);
ok(d.removed <= 1, 'multi: sub-page original lines kept (removed ' + d.removed + ')');
checkHtml('multi-about', aboutPage, aboutOut);
const contactOut = r.files.find(f => f.name === 'contact.html').content;
ok(/<title>Contact<\/title>/.test(contactOut), 'multi: a finished page keeps its own title');
ok((contactOut.match(/name="viewport"/g) || []).length === 1, 'multi: no second viewport');
ok(/href="privacy\.html"/.test(contactOut) && /href="terms\.html"/.test(contactOut), 'multi: footer links added to sub-pages too');
const vpFixed = r.fixed.find(f => f.id === 'viewport');
ok(vpFixed && vpFixed.files.indexOf('about.html') >= 0 && vpFixed.files.indexOf('index.html') >= 0, 'multi: fixed list names every file', JSON.stringify(vpFixed));
const titleFixed = r.fixed.find(f => f.id === 'title');
ok(titleFixed && titleFixed.files.indexOf('contact.html') < 0, 'multi: a page that needed nothing is not listed', JSON.stringify(titleFixed));
ok(r.pages.length === 4, 'multi: pages reported', r.pages.length);
ok(r.pages.filter(p => p.edited).length === 4, 'multi: every page edited once', JSON.stringify(r.pages.map(p => [p.file, p.edited])));
const hdrMulti = r.files.find(f => f.name === '_headers').content;
ok(/ads\.example\.org/.test(hdrMulti), 'multi: csp covers the hosts of every page in the pack');
ok(/default-src 'self'/.test(hdrMulti), 'multi: csp still starts from self');
ok(r.files.filter(f => f.name === '_headers').length === 1, 'multi: one _headers for the whole site');
ok(r.files.filter(f => f.name === 'security.txt').length <= 1, 'multi: security.txt written once');
const uniq = {}; r.files.forEach(f => { uniq[f.path] = (uniq[f.path] || 0) + 1; });
ok(Object.keys(uniq).every(k => uniq[k] === 1), 'multi: no two files at the same path', JSON.stringify(uniq));

/* adding pages must not change the primary page's own file */
const onePage = F.build({ scan: scanMulti, url: 'https://example.com/', html: htmlEx, lang: 'en', today: '2026-12-07' });
const oneOut = onePage.files.find(f => f.name === 'index.html').content;
ok(oneOut === r.files.find(f => f.name === 'index.html').content, 'multi: primary page identical with or without other pages');

/* a sub-page that already has everything is not handed back at all */
r = F.build({ scan: scanMulti, url: 'https://example.com/', html: htmlEx, lang: 'en', today: '2026-12-07',
  pages: [{ url: 'https://example.com/', html: htmlEx, primary: true }, { url: 'https://example.com/contact.html', html: donePage }],
  ids: ['viewport', 'lang'] });
ok(!r.files.some(f => f.name === 'contact.html'), 'multi: unchanged page left out of the pack', r.files.map(f => f.name).join(','));
ok(r.pages.some(p => p.file === 'contact.html' && !p.edited), 'multi: unchanged page still reported');

/* truncated and duplicate pages */
r = F.build({ scan: scanMulti, url: 'https://example.com/', html: htmlEx, lang: 'en', today: '2026-12-07',
  pages: [
    { url: 'https://example.com/', html: htmlEx, primary: true },
    { url: 'https://example.com/big.html', html: donePage, truncated: true },
    { url: 'https://example.com/about', html: aboutPage },
    { url: 'https://example.com/about.html', html: aboutPage }
  ] });
ok(!r.files.some(f => f.name === 'big.html'), 'multi: a cut-off page is never handed back');
ok(r.files.filter(f => f.name === 'about.html').length === 1, 'multi: two links to one page make one file');
const bigRow = r.pages.find(p => p.file === 'big.html');
ok(bigRow && bigRow.truncated === true && bigRow.edited === false, 'multi: a cut-off page is reported, not silently dropped', JSON.stringify(bigRow));

/* the scanned page is not always the home page */
r = F.build({ scan: scanMulti, url: 'https://example.com/about', html: aboutPage, lang: 'en', today: '2026-12-07' });
ok(r.files.some(f => f.name === 'about.html'), 'url: scanned sub-page is saved under its own name', r.files.map(f => f.name).join(','));
ok(!r.files.some(f => f.name === 'index.html'), 'url: a sub-page is never handed back as index.html');

/* privacy/terms already on the site: not overwritten */
const aboutLinked = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>About</title><meta name="description" content="About this site."><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><h1>About</h1><p>Text.</p><a href="/privacy.html">Privacy</a></body></html>';
r = F.build({ scan: scanMulti, url: 'https://example.com/', html: htmlEx, lang: 'en', today: '2026-12-07',
  pages: [{ url: 'https://example.com/', html: htmlEx, primary: true }, { url: 'https://example.com/about', html: aboutLinked }],
  ids: ['legal'] });
ok(!r.files.some(f => f.name === 'privacy.html'), 'legal: an existing privacy page is not overwritten');
ok(r.files.some(f => f.name === 'terms.html'), 'legal: the missing one is still written');
ok(/created <b>terms\.html<\/b>/.test(r.fixed.find(f => f.id === 'legal').text), 'legal: the copy says what was made', r.fixed.find(f => f.id === 'legal').text);

/* the csp is the union of what every page in the pack loads */
const fontsPage = '<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo"><title>Home</title><meta name="description" content="Home page of the test site."><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><h1>Home</h1><p>Text.</p></body></html>';
r = F.build({ scan: { host: 'union.test', checks: [{ id: 'csp', status: 'fail' }] }, url: 'https://union.test/', html: fontsPage, lang: 'en', today: '2026-12-07',
  pages: [{ url: 'https://union.test/', html: fontsPage, primary: true }, { url: 'https://union.test/blog/', html: adPage }] });
const hdrUnion = r.files.find(f => f.name === '_headers').content;
ok(/fonts\.googleapis\.com/.test(hdrUnion) && /ads\.example\.org/.test(hdrUnion), 'csp: both pages hosts in one policy', hdrUnion);

/* pageFile mapping */
ok(F.pageFile('https://x.test/', 'x.test').file === 'index.html', 'map: root');
ok(F.pageFile('https://x.test/docs/', 'x.test').file === 'docs/index.html', 'map: directory');
ok(F.pageFile('https://x.test/a/b.html', 'x.test').file === 'a/b.html', 'map: nested file');
ok(F.pageFile('https://x.test/contact?x=1', 'x.test').file === 'contact.html', 'map: query dropped');
ok(F.pageFile('https://x.test/contact', 'x.test').pretty === true, 'map: pretty flagged');
ok(F.pageFile('https://x.test/a.html', 'x.test').pretty === false, 'map: a real file is not pretty');

/* idempotent: a second pass over the fixed page changes nothing */
const again = F.build({ scan: scanEx, html: outEx, lang: 'ar', today: '2026-12-07', ids: ['title', 'description', 'viewport', 'lang', 'legal'] });
const outAgain = again.files.find(f => f.name === 'index.html');
ok(!outAgain || outAgain.content === outEx, 'idempotent: second pass makes no change');

/* ---- 7. the pages themselves, in a DOM (test/ui.js) ---- */
require('./ui.js')({ ok: ok }).then(function () {
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
}, function (e) {
  console.log('FAIL  ui: ' + (e && e.message));
  console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed');
  process.exit(1);
});
