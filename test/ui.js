/* node test/run.js  also runs this file at the end.
   UI tests: the real scan.js and fix.js, run against the real check.html and fix.html
   in a DOM, with only the network stubbed. Nothing here is a re-implementation of the
   page: it is the shipped file, so a broken wire shows up here. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* the pages card, split at its two headings, so a test can say which group a page is in */
function cardParts(doc, heading) {
  const card = Array.from(doc.querySelectorAll('.fx-card')).find((c) => {
    const h = c.querySelector('h3');
    return h && h.textContent.indexOf(heading) >= 0;
  });
  if (!card) return null;
  const text = card.textContent;
  const i = text.indexOf('Pages not in the pack:');
  return { card, included: i < 0 ? text : text.slice(0, i), excluded: i < 0 ? '' : text.slice(i), hasExcluded: i >= 0 };
}

/* Wait until a condition holds. Every page step here is promise-driven, so the test
   polls the DOM rather than guessing a delay. */
async function until(fn, what, ms = 4000) {
  const t0 = Date.now();
  for (;;) {
    let v;
    try { v = fn(); } catch (e) { v = false; }
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + what);
    await sleep(10);
  }
}

/* A response the page's own fetch sees. */
function mkRes(body, status, type) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: (status || 200) >= 200 && (status || 200) < 300,
    status: status || 200,
    headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? (type || 'application/json') : null) },
    text: () => Promise.resolve(text),
    json: () => Promise.resolve(JSON.parse(text))
  };
}

/* A page with the real markup, its real scripts run in a context we control, and a
   fetch that answers from a routing table instead of the network. */
function open(htmlFile, opts) {
  opts = opts || {};
  const dom = new JSDOM(read(htmlFile), { url: opts.url || 'https://last-site-check.pages.dev/abdelrahmanyoussef610/check' });
  const w = dom.window;
  const blobs = [], clips = [], fetched = [];
  const at = String(opts.url || '');
  const qi = at.indexOf('?');
  const location = { href: at, search: qi >= 0 ? at.slice(qi) : '', pathname: '/', assign(u) { this.href = u; } };

  function fetchStub(url) {
    fetched.push(String(url));
    const route = opts.route ? opts.route(String(url)) : null;
    if (route) return Promise.resolve(route);
    return Promise.reject(new Error('no route for ' + url));
  }
  const URLStub = function (u, b) { return new URL(u, b); };
  URLStub.prototype = URL.prototype;
  URLStub.createObjectURL = (b) => { blobs.push(b); return '#blob'; };
  URLStub.revokeObjectURL = () => {};

  const ctx = {
    window: w, document: w.document, location, navigator: w.navigator, self: w,
    fetch: fetchStub, AbortController: w.AbortController, URL: URLStub, URLSearchParams,
    Blob: w.Blob, TextEncoder, TextDecoder, setTimeout, clearTimeout, console,
    JSON, Promise, Array, Object, String, Number, Math, Date, RegExp, Error
  };
  vm.createContext(ctx);
  const run = (file) => vm.runInContext(read(file), ctx, { filename: file });

  /* the browser's clipboard, as the page sees it */
  Object.defineProperty(w.navigator, 'clipboard', {
    value: { writeText: (t) => { clips.push(String(t)); return Promise.resolve(); } },
    configurable: true
  });

  run('config.js');
  w.CMS_CONFIG.scanUrl = 'https://worker.test/scan';
  w.CMS_CONFIG.deepUrl = 'https://worker.test/deep';
  run('fixers.js');
  (opts.scripts || []).forEach(run);
  return { dom, w, doc: w.document, run, blobs, clips, location, fetched };
}

/* the scan result the worker sends back */
function scanFixture(over) {
  const checks = [
    { id: 'https', status: 'pass', weight: 12 },
    { id: 'http_redirect', status: 'fail', weight: 6 },
    { id: 'hsts', status: 'fail', weight: 6 },
    { id: 'redirects', status: 'pass', weight: 4 },
    { id: 'status', status: 'pass', weight: 8 },
    { id: 'speed', status: 'pass', weight: 4 },
    { id: 'csp', status: 'fail', weight: 8 },
    { id: 'framing', status: 'fail', weight: 5 },
    { id: 'nosniff', status: 'fail', weight: 5 },
    { id: 'referrer', status: 'fail', weight: 5 },
    { id: 'permissions', status: 'fail', weight: 5 },
    { id: 'cors', status: 'warn', weight: 4 },
    { id: 'cookies', status: 'na', weight: 0 },
    { id: 'banner', status: 'pass', weight: 3 },
    { id: 'title', status: 'pass', weight: 8 },
    { id: 'description', status: 'fail', weight: 6 },
    { id: 'viewport', status: 'fail', weight: 6 },
    { id: 'lang', status: 'pass', weight: 4 },
    { id: 'content', status: 'pass', weight: 5 },
    { id: 'securitytxt', status: 'fail', weight: 4 },
    { id: 'legal', status: 'fail', weight: 4 },
    { id: 'cookienotice', status: 'fail', weight: 3 }
  ];
  const d = {
    ok: true, url: 'https://example.com/', finalUrl: 'https://example.com/', host: 'example.com',
    score: 48, grade: 'E', checks: checks, scannedAt: '2026-12-08T12:00:00Z', truncated: false
  };
  for (const k in (over || {})) d[k] = over[k];
  return d;
}
const FIXABLE = 12;   /* the fail/warn checks in the fixture that a file can fix */

module.exports = async function (t) {
  const ok = t.ok;

  /* ================= 1. the check page's ticks and bar ================= */
  {
    let scans = 0;
    const otherSite = scanFixture({ host: 'other.test', url: 'https://other.test/', finalUrl: 'https://other.test/' });
    const deepResult = { ok: true, score: 72, grade: 'C', findings: [
      { severity: 'high', en: 'An exposed .env file answered on this site.', ar: 'ملف .env مكشوف يرد على هذا الموقع.', fixEn: 'Block dotfiles at the edge.', fixAr: 'امنع الملفات المخفية على الحافة.', evidence: '/.env 200' },
      { severity: 'medium', en: 'An old jQuery is loaded.', ar: 'يُحمَّل jQuery قديم.', fixEn: 'Upgrade it.', fixAr: 'حدّثه.', evidence: 'jquery 1.8.3' }
    ] };
    const page = open('check.html', {
      scripts: ['scan.js'],
      route: (u) => (u.indexOf('/deep') >= 0 ? mkRes(deepResult)
        : u.indexOf('/scan') >= 0 ? mkRes(scans++ === 0 ? scanFixture() : otherSite) : null)
    });
    const doc = page.doc;
    const out = doc.getElementById('scanout');
    doc.documentElement.setAttribute('data-lang', 'en');

    ok(doc.getElementById('fixbar') === null, 'scan: no bar before a check runs');
    doc.getElementById('scanurl').value = 'example.com';
    doc.getElementById('scanform').dispatchEvent(new page.w.Event('submit', { bubbles: true, cancelable: true }));
    await until(() => out.querySelectorAll('.pickbox').length > 0, 'the result rows');

    const boxes = () => Array.from(out.querySelectorAll('.pickbox'));
    const bar = doc.getElementById('fixbar');
    const count = doc.getElementById('fixcount');
    const go = doc.getElementById('fixgo');
    const all = doc.getElementById('fixall');

    ok(boxes().length === FIXABLE, 'scan: one tick per fixable issue', boxes().length + ' ticks: ' + boxes().map((b) => b.value).join(','));
    ok(boxes().map((b) => b.value).indexOf('cors') < 0, 'scan: a server-only issue gets no tick');
    ok(boxes().map((b) => b.value).indexOf('https') < 0, 'scan: a passing issue gets no tick');
    ok(out.querySelectorAll('.pick-manual').length >= 1, 'scan: the server-only issue says so');
    ok(bar.hidden === false, 'scan: the bar shows once there is something to tick');
    ok(count.textContent === '0' && go.disabled === true, 'scan: starts empty with the button disabled', count.textContent + '/' + go.disabled);
    ok(all.textContent.trim() === 'Select all', 'scan: the button offers select all', all.textContent);

    all.click();
    ok(boxes().every((b) => b.checked), 'scan: select all ticks every box');
    ok(count.textContent === String(FIXABLE), 'scan: the count follows select all', count.textContent);
    ok(go.disabled === false, 'scan: the button enables with a selection');
    ok(all.textContent.trim() === 'Clear all', 'scan: select all becomes clear all', all.textContent);

    all.click();
    ok(boxes().every((b) => !b.checked), 'scan: clear all empties every box');
    ok(count.textContent === '0' && go.disabled === true, 'scan: the button goes back to disabled');

    const one = boxes().find((b) => b.value === 'csp');
    one.checked = true;
    one.dispatchEvent(new page.w.Event('change', { bubbles: true }));
    ok(count.textContent === '1', 'scan: ticking one box counts one', count.textContent);
    ok(go.disabled === false, 'scan: one tick is enough to enable the button');

    go.click();
    ok(page.location.href.indexOf('fix?u=') === 0, 'scan: the button opens the fix page', page.location.href);
    ok(page.location.href.indexOf(encodeURIComponent('https://example.com/')) > 0, 'scan: the fix link carries the page address', page.location.href);
    ok(/[?&]ids=csp$/.test(page.location.href), 'scan: the fix link carries only the ticked issue', page.location.href);

    /* a language switch re-renders the report: the ticks have to survive it */
    page.location.href = '';
    all.click();
    ok(boxes().every((b) => b.checked), 'scan: all ticked again before the language switch');
    doc.documentElement.setAttribute('data-lang', 'ar');
    doc.getElementById('langbtn').click();
    /* the switch redraws on a timer, so wait for the redraw itself */
    await until(() => {
      const a = doc.getElementById('fixall');
      return a && a.textContent.trim() === 'ألغِ الكل';
    }, 'the redraw after a language switch');
    ok(Array.from(out.querySelectorAll('.pickbox')).every((b) => b.checked), 'scan: the ticks survive a language switch');
    ok(doc.getElementById('fixall').textContent.trim() === 'ألغِ الكل', 'scan: the bar is wired again after a switch', doc.getElementById('fixall').textContent);

    /* and the ticked set still builds the right link after the switch */
    doc.getElementById('fixgo').click();
    const ids = decodeURIComponent((/[?&]ids=([^&]*)/.exec(page.location.href) || [])[1] || '').split(',').filter(Boolean);
    ok(ids.length === FIXABLE && ids.indexOf('csp') >= 0, 'scan: the link is rebuilt from the restored ticks', page.location.href);

    /* the consent for the deep checks belongs to this site and this session too */
    const own = doc.getElementById('ownchk');
    ok(!!own && own.checked === false, 'scan: the consent box starts unticked');
    ok(doc.getElementById('deepbtn').disabled === true, 'scan: the deep button starts disabled');
    own.checked = true;
    own.dispatchEvent(new page.w.Event('change', { bubbles: true }));
    ok(doc.getElementById('deepbtn').disabled === false, 'scan: consent enables the deep button');
    doc.documentElement.setAttribute('data-lang', 'en');
    doc.getElementById('langbtn').click();
    await until(() => doc.getElementById('ownchk') && doc.getElementById('ownchk').checked, 'the consent box after a switch');
    ok(doc.getElementById('deepbtn').disabled === false, 'scan: consent survives a language switch, button still enabled');
    ok(doc.getElementById('fixcount').textContent === String(FIXABLE), 'scan: the ticks are still there after that switch too');

    /* the deep check is the slow part of the page: a language switch must redraw it, not lose it */
    doc.getElementById('deepbtn').click();
    await until(() => doc.querySelectorAll('.fnd').length === 2, 'the deep findings');
    ok(doc.querySelector('.deep-top b').textContent === '72%', 'scan: the deep score is shown');
    ok(/exposed \.env file/i.test(doc.body.textContent), 'scan: the deep findings are in the language on screen');
    doc.documentElement.setAttribute('data-lang', 'ar');
    doc.getElementById('langbtn').click();
    await until(() => /ملف \.env مكشوف/.test(doc.body.textContent), 'the deep findings in Arabic after a switch');
    ok(doc.querySelectorAll('.fnd').length === 2, 'scan: the deep findings survive a language switch, both of them');
    ok(doc.querySelector('.deep-top b').textContent === '72%', 'scan: the deep score survives the switch');
    ok(doc.getElementById('ownchk').checked === true, 'scan: the consent is still ticked under the redrawn deep result');

    /* a different site is a different consent */
    doc.getElementById('scanurl').value = 'other.test';
    doc.getElementById('scanform').dispatchEvent(new page.w.Event('submit', { bubbles: true, cancelable: true }));
    await until(() => /other\.test/.test(doc.getElementById('scanout').textContent), 'the second site');
    ok(doc.getElementById('ownchk').checked === false, 'scan: consent is cleared for a different site');
    ok(doc.getElementById('deepbtn').disabled === true, 'scan: and the deep button is disabled again');
  }

  /* a status failure is still renderable, and only the file-fixable issue is ticked */
  {
    const blocked = scanFixture({ checks: [{ id: 'status', status: 'fail', weight: 8 }, { id: 'csp', status: 'fail', weight: 8 }] });
    const page = open('check.html', { scripts: ['scan.js'], route: () => mkRes(blocked) });
    page.doc.getElementById('scanurl').value = 'blocked.test';
    page.doc.getElementById('scanform').dispatchEvent(new page.w.Event('submit', { bubbles: true, cancelable: true }));
    await until(() => page.doc.getElementById('scanout').querySelectorAll('.pickbox').length > 0, 'the blocked result');
    ok(page.doc.getElementById('scanout').querySelectorAll('.pickbox').length === 1, 'scan: a failing status still leaves the header tick');
  }

  /* ================= 2. the fix page: pages, zip, copy ================= */
  const PRIMARY = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Home</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><h1>Home</h1><p>Welcome to the bakery.</p><a href="/about">About</a> <a href="/contact.html">Contact</a> <a href="https://elsewhere.test/">Elsewhere</a></body></html>';
  const ABOUT = '<!doctype html><html><head><meta charset="utf-8"><meta name="description" content="Who we are, already written by the site."></head><body><h1>About us</h1><p>Who we are.</p></body></html>';
  const CONTACT = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Contact</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Write to us."></head><body><h1>Contact</h1><p>Write to us.</p><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a></body></html>';
  const SITE = {
    'https://example.com/': PRIMARY,
    'https://example.com/about': ABOUT,
    'https://example.com/contact.html': CONTACT
  };
  const scan = scanFixture();
  function siteRoute(u) {
    if (u.indexOf('/scan') >= 0) return mkRes(scan);
    const m = /[?&]u=([^&]+)/.exec(u);
    if (u.indexOf('/api/page') >= 0 && m) {
      const target = decodeURIComponent(m[1]);
      if (SITE[target] === undefined) return mkRes({ ok: true, url: target, finalUrl: target, status: 404, html: 'gone', htmlTruncated: false });
      return mkRes({ ok: true, url: target, finalUrl: target, status: 200, html: SITE[target], htmlTruncated: false });
    }
    return mkRes({ ok: false }, 500);
  }

  {
    const fixPage = open('fix.html', {
      url: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/fix?u=' + encodeURIComponent('https://example.com/') + '&ids=' + encodeURIComponent('description,viewport,legal,csp'),
      scripts: ['fix.js'],
      route: siteRoute
    });
    const fdoc = fixPage.doc;
    fdoc.documentElement.setAttribute('data-lang', 'en');
    await until(() => fdoc.querySelectorAll('.fx-file').length > 0, 'the built files', 6000);

    const fileCards = () => Array.from(fdoc.querySelectorAll('.fx-file'));
    const names = () => fileCards().map((c) => c.querySelector('b').textContent);

    ok(names().indexOf('index.html') >= 0, 'fix: the scanned page is a file', names().join(','));
    ok(names().indexOf('about.html') >= 0, 'fix: another page of the site is in the pack', names().join(','));
    ok(names().indexOf('contact.html') < 0, 'fix: a page that needed nothing is left out', names().join(','));
    ok(names().indexOf('_headers') >= 0, 'fix: the site-wide headers are written', names().join(','));
    ok(names().indexOf('privacy.html') < 0, 'fix: a privacy page the site already has is not overwritten', names().join(','));
    ok(names().filter((n) => n === '_headers').length === 1, 'fix: one _headers file');
    ok(/2 pages of the site/.test(fdoc.querySelector('.fx-top p').textContent), 'fix: the header says how many pages', fdoc.querySelector('.fx-top p').textContent);

    const cardOf = (n) => fileCards().find((c) => c.querySelector('b').textContent === n);
    const aboutShown = cardOf('about.html').querySelector('.fx-code').textContent;
    ok(/Who we are, already written by the site\./.test(aboutShown), 'fix: the sub-page keeps the description it had');
    ok(/name="viewport"/.test(aboutShown), 'fix: the sub-page gets the viewport it was missing');
    ok(/\/about\/index\.html/.test(cardOf('about.html').querySelector('.fx-note-in').textContent), 'fix: the note names the other place its host may keep it', cardOf('about.html').querySelector('.fx-note-in').textContent);
    ok(/href="privacy\.html"/.test(aboutShown), 'fix: the sub-page gets the footer links it was missing');

    const parts = cardParts(fdoc, 'Pages in this pack');
    ok(!!parts, 'pages: the card is there');
    ok(/Read, and nothing was missing/.test(parts.included), 'pages: a page read with nothing missing is named as such', parts.included);
    ok(parts.included.indexOf('https://example.com/contact.html') >= 0, 'pages: the finished page is in the included half');
    ok(!parts.hasExcluded, 'pages: nothing is claimed to be out when nothing is', parts.excluded);

    const fixedLines = Array.from(fdoc.querySelectorAll('.fx-list li')).map((l) => l.textContent);
    ok(fixedLines.some((l) => /meta description/.test(l) && /index\.html/.test(l)), 'fix: the fixed list names the file', fixedLines.join(' | '));
    ok(!fixedLines.some((l) => /meta description/.test(l) && /about\.html/.test(l)), 'fix: an issue not touched on a page is not claimed there');

    /* the zip, built by the page, read back here */
    fdoc.getElementById('fx-all').click();
    ok(fixPage.blobs.length === 1, 'fix: the zip button makes one file', fixPage.blobs.length);
    const buf = Buffer.from(await fixPage.blobs[0].arrayBuffer());
    ok(buf.slice(0, 2).toString() === 'PK', 'fix: the download starts like a zip', buf.slice(0, 4).toString('hex'));
    const entries = zipEntries(buf);
    const zipNames = entries.map((e) => e.name);
    ok(entries.length === fileCards().length, 'fix: the zip holds every file shown', zipNames.join(',') + ' vs ' + names().join(','));
    ok(zipNames.indexOf('about.html') >= 0 && zipNames.indexOf('index.html') >= 0, 'fix: the zip holds the pages', zipNames.join(','));
    ok(zipNames.indexOf('_headers') >= 0, 'fix: the zip holds the site files');
    ok(entries.find((e) => e.name === 'about.html').text === aboutShown, 'fix: the zip entry is byte-identical to the file on the page');

    /* copy, and a single download */
    const idxOf = (n) => fileCards().findIndex((c) => c.querySelector('b').textContent === n);
    const copyBtn = fdoc.querySelector('[data-copy="' + idxOf('about.html') + '"]');
    copyBtn.click();
    await until(() => fixPage.clips.length === 1, 'the clipboard write');
    ok(fixPage.clips[0] === aboutShown, 'fix: copy puts the whole file on the clipboard');
    ok(copyBtn.textContent.indexOf('Copied') >= 0, 'fix: the button says it copied', copyBtn.textContent);

    const dlBtn = fdoc.querySelector('[data-save="' + idxOf('about.html') + '"]');
    dlBtn.click();
    ok(fixPage.blobs.length === 2, 'fix: a single download makes its own file', fixPage.blobs.length);
    ok(fixPage.blobs[1].type.indexOf('text/html') === 0, 'fix: the single file is html', fixPage.blobs[1].type);

    /* turning the other pages off leaves just the scanned page */
    const toggle = fdoc.getElementById('fx-multi');
    ok(!!toggle && toggle.checked, 'fix: the other pages are on by default');
    toggle.checked = false;
    toggle.dispatchEvent(new fixPage.w.Event('change', { bubbles: true }));
    await until(() => names().indexOf('about.html') < 0, 'the pack without the other pages');
    ok(names().indexOf('index.html') >= 0, 'fix: the scanned page is still there');
    ok(names().indexOf('_headers') >= 0, 'fix: the site files stay when the pages go');
  }

  /* a site with nothing to fix: every page read, no file, nothing called excluded */
  {
    const clean = scanFixture({ checks: [{ id: 'https', status: 'pass', weight: 12 }, { id: 'title', status: 'pass', weight: 8 }, { id: 'cors', status: 'warn', weight: 4 }] });
    const p3 = open('fix.html', {
      url: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/fix?u=' + encodeURIComponent('https://example.com/') + '&ids=',
      scripts: ['fix.js'],
      route: (u) => {
        if (u.indexOf('/scan') >= 0) return mkRes(clean);
        const m = /[?&]u=([^&]+)/.exec(u);
        if (u.indexOf('/api/page') >= 0 && m) {
          const target = decodeURIComponent(m[1]);
          const html = SITE[target] === undefined ? null : SITE[target];
          if (!html) return mkRes({ ok: true, url: target, finalUrl: target, status: 404, html: 'gone', htmlTruncated: false });
          return mkRes({ ok: true, url: target, finalUrl: target, status: 200, html: html, htmlTruncated: false });
        }
        return mkRes({ ok: false }, 500);
      }
    });
    p3.doc.documentElement.setAttribute('data-lang', 'en');
    await until(() => p3.doc.querySelectorAll('.fx-card h3').length > 0, 'the card for a site with nothing to fix', 6000);
    const parts = cardParts(p3.doc, 'Pages in this pack');
    ok(!!parts, 'clean site: the card is there');
    ok(parts.included.indexOf('https://example.com/') >= 0, 'clean site: the scanned page is listed as read', parts.included);
    ok(/Read, and nothing was missing/.test(parts.included), 'clean site: the group is the "nothing missing" one', parts.included);
    ok(!parts.hasExcluded, 'clean site: no page is claimed to be out when every page was read', parts.excluded);
    ok(p3.doc.querySelectorAll('.fx-file').length === 0, 'clean site: no files, because nothing needed one');
  }

  /* when the page cannot be read any other way, the worker's html=1 field is the source */
  {
    const w3 = open('fix.html', {
      url: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/fix?u=' + encodeURIComponent('https://example.com/') + '&ids=description',
      scripts: ['fix.js'],
      route: (u) => (u.indexOf('/scan') >= 0 ? mkRes(scanFixture({ html: PRIMARY, htmlTruncated: false })) : null)
    });
    w3.doc.documentElement.setAttribute('data-lang', 'en');
    await until(() => w3.doc.querySelectorAll('.fx-file').length > 0, 'the pack from the worker source', 6000);
    const nm = Array.from(w3.doc.querySelectorAll('.fx-file b')).map((b) => b.textContent);
    ok(nm.indexOf('index.html') >= 0, 'worker: the page is still built when only the worker has the source', nm.join(','));
    ok(/from the checking service/.test(w3.doc.querySelector('.fx-src').textContent), 'worker: the page says where the source came from', w3.doc.querySelector('.fx-src').textContent);
  }

  /* a sub-page that answers 404 is named, never handed back */
  {
    const p2 = open('fix.html', {
      url: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/fix?u=' + encodeURIComponent('https://example.com/') + '&ids=description',
      scripts: ['fix.js'],
      route: (u) => {
        if (u.indexOf('/scan') >= 0) return mkRes(scan);
        const m = /[?&]u=([^&]+)/.exec(u);
        if (u.indexOf('/api/page') >= 0 && m) {
          const target = decodeURIComponent(m[1]);
          if (target === 'https://example.com/') return mkRes({ ok: true, url: target, finalUrl: target, status: 200, html: PRIMARY, htmlTruncated: false });
          if (target === 'https://example.com/about') return mkRes({ ok: true, url: target, finalUrl: target, status: 404, html: 'gone', htmlTruncated: false });
          return mkRes({ ok: true, url: target, finalUrl: target, status: 200, html: CONTACT, htmlTruncated: false });
        }
        return mkRes({ ok: false }, 500);
      }
    });
    p2.doc.documentElement.setAttribute('data-lang', 'en');
    await until(() => p2.doc.querySelectorAll('.fx-file').length > 0, 'the second pack', 6000);
    const text = p2.doc.getElementById('fixout').textContent;
    ok(text.indexOf('https://example.com/about') >= 0, 'fix: a page that answered 404 is named');
    ok(/answered 404/.test(text), 'fix: and the reason is the status it gave');
    const nm = Array.from(p2.doc.querySelectorAll('.fx-file b')).map((b) => b.textContent);
    ok(nm.indexOf('about.html') < 0, 'fix: a 404 body is never built into a file', nm.join(','));

    const parts = cardParts(p2.doc, 'Pages in this pack');
    ok(parts && parts.hasExcluded, 'pages: the excluded heading appears when a page is out');
    ok(parts.excluded.indexOf('https://example.com/about') >= 0, 'pages: the 404 page is under the excluded heading', parts.excluded);
    ok(/answered 404/.test(parts.excluded), 'pages: and it carries its reason', parts.excluded);
    ok(parts.excluded.indexOf('https://example.com/contact.html') < 0, 'pages: a page that was read is never under the excluded heading', parts.excluded);
    ok(parts.included.indexOf('https://example.com/contact.html') >= 0, 'pages: it is in the included half instead');
    ok(parts.included.indexOf('https://example.com/about') < 0, 'pages: and the 404 page is not in the included half');
  }
};

/* A tiny zip reader, enough to check what the page wrote: the entry names and the
   stored bytes of each entry. */
function zipEntries(buf) {
  const out = [];
  let p = 0;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const size = buf.readUInt32LE(p + 18);
    const nameLen = buf.readUInt16LE(p + 26);
    const extraLen = buf.readUInt16LE(p + 28);
    const name = buf.slice(p + 30, p + 30 + nameLen).toString('utf8');
    const start = p + 30 + nameLen + extraLen;
    const data = buf.slice(start, start + size);
    out.push({ name, size, text: data.toString('utf8') });
    p = start + size;
  }
  return out;
}
