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

/* idempotent: a second pass over the fixed page changes nothing */
const again = F.build({ scan: scanEx, html: outEx, lang: 'ar', today: '2026-12-07', ids: ['title', 'description', 'viewport', 'lang', 'legal'] });
const outAgain = again.files.find(f => f.name === 'index.html');
ok(!outAgain || outAgain.content === outEx, 'idempotent: second pass makes no change');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
