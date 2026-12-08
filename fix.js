/* The fix page: ask the checker for the page source, read the other pages of the
   same site, build the files, show them whole. */
(function () {
  'use strict';
  var root = document.documentElement;
  var out = document.getElementById('fixout');
  var CFG = window.CMS_CONFIG || {};
  var SCAN = CFG.scanUrl || '';
  /* same-origin Pages Function that fetches the page for us: no CORS, no worker change */
  var PAGE = CFG.pageUrl || '/api/page';
  var q = new URLSearchParams(location.search);
  var target = q.get('u') || '';
  var ids = (q.get('ids') || '').split(',').filter(Boolean);
  var state = {
    scan: null, html: null, truncated: false, pack: null, err: '', route: '', blocked: false, code: 0,
    baseUrl: '', multi: true, extra: [], extraPages: [], extraSkipped: [], extraState: ''
  };

  /* the scanned page plus up to five more: enough for a small site, and a hard stop
     so we never turn a check into a crawl of somebody's site */
  var MAX_PAGES = 6;
  var SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|bmp|tiff?|css|js|mjs|json|xml|txt|md|zip|gz|tgz|rar|7z|mp4|webm|mov|avi|mp3|wav|ogg|m4a|woff2?|ttf|otf|eot|docx?|xlsx?|pptx?|csv|rss|atom|map|wasm)$/i;
  var SKIP_PATH = /^\/(wp-admin|wp-login|wp-json|wp-content|cdn-cgi|feed|sitemap|robots\.txt|search)/i;

  function ar() { return root.getAttribute('data-lang') === 'ar'; }
  function t(a, b) { return ar() ? a : b; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var ERR = {
    bad_url: ['الرابط غير صحيح. ارجع لصفحة الفحص وأدخله من هناك.', 'That link is not valid. Go back to the check page and enter it there.'],
    network: ['تعذّر الوصول إلى خدمة الفحص. تحقق من اتصالك ثم أعد المحاولة.', 'Could not reach the checking service. Check your connection and try again.'],
    origin: ['تعمل الأداة من موقعها الرسمي فقط.', 'The tool only works from its own site.'],
    rate_limited: ['عدد الفحوصات كبير في وقت قصير. انتظر قليلًا.', 'Too many checks in a short time. Wait a little.'],
    fetch_failed: ['تعذّر الوصول إلى الموقع، فلا نعرف محتواه. لا نخمّن الكود.', 'Could not reach the site, so its content is unknown. We do not guess code.'],
    timeout: ['الموقع تأخر في الاستجابة.', 'The site took too long to answer.']
  };
  function showErr(code) {
    var e = ERR[code] || ERR.network;
    out.innerHTML = '<div class="sc-err">' + esc(ar() ? e[0] : e[1]) +
      ' <a href="check">' + esc(ar() ? 'ارجع للفحص' : 'Back to the check') + '</a></div>';
  }
  function note(msg) {
    out.innerHTML = '<div class="sc-load">' + esc(msg) + '</div>';
  }

  function getJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var ctl = window.AbortController ? new AbortController() : null;
      var to = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms || 25000) : null;
      fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.text().then(function (txt) { try { resolve(JSON.parse(txt)); } catch (e) { reject('service'); } }); })
        .then(function () { if (to) clearTimeout(to); })
        .catch(function (e) { if (to) clearTimeout(to); reject(e); });
    });
  }

  /* Route 1: the site's own Pages Function, same origin, so no CORS is involved. */
  function pageFetch(url) {
    return getJson(PAGE + '?u=' + encodeURIComponent(url), 22000)
      .then(function (d) {
        if (!d || d.ok === false || typeof d.html !== 'string' || !d.html.length) return null;
        return { html: d.html, truncated: !!d.htmlTruncated, status: Number(d.status) || 0, url: d.url || url, finalUrl: d.finalUrl || d.url || url, route: 'page' };
      })
      .catch(function () { return null; });
  }

  /* Route 2: some hosts send CORS headers on their pages; when they do we read the page directly. */
  function directFetch(url) {
    if (!window.fetch) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var ctl = window.AbortController ? new AbortController() : null;
      var to = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 9000) : null;
      fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          var ct = (r.headers.get('content-type') || '').toLowerCase();
          if (!r.ok || ct.indexOf('html') < 0) throw new Error('skip');
          return r.text();
        })
        .then(function (txt) { if (to) clearTimeout(to); resolve(txt && txt.length > 200 ? { html: txt, truncated: false, status: 200, url: url, finalUrl: url, route: 'direct' } : null); })
        .catch(function () { if (to) clearTimeout(to); resolve(null); });
    });
  }

  /* Both routes, first one that answers. */
  function readPage(url) {
    return pageFetch(url).then(function (src) { return src || directFetch(url); });
  }

  function decodeEntities(s) {
    return String(s || '').replace(/&amp;/gi, '&').replace(/&#0?38;/g, '&');
  }

  /* The other pages of this site, from the links on the page we scanned. Same site
     only, real page addresses only, each path once, in the order they appear. */
  function discover(html, baseUrl) {
    var list = [], seen = {}, base;
    try { base = new URL(baseUrl); } catch (e) { return list; }
    var host = base.hostname.toLowerCase();
    var re = /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi, m;
    while ((m = re.exec(String(html || '')))) {
      var raw = decodeEntities(m[1]).trim();
      if (!raw || raw.charAt(0) === '#' || /^(mailto|tel|javascript|data|ftp):/i.test(raw)) continue;
      var u;
      try { u = new URL(raw, base); } catch (e) { continue; }
      if (!/^https?:$/.test(u.protocol)) continue;
      var h = u.hostname.toLowerCase();
      if (h !== host && h !== 'www.' + host && 'www.' + h !== host) continue;
      if (u.search) continue;
      if (SKIP_EXT.test(u.pathname) || SKIP_PATH.test(u.pathname)) continue;
      var p = (u.pathname || '/').replace(/\/{2,}/g, '/');
      if (seen[p]) continue;
      seen[p] = 1;
      list.push({ url: u.origin + p, path: p });
    }
    return list;
  }

  function load() {
    if (!target) { showErr('bad_url'); return; }
    note(t('جارٍ جلب الصفحة وبناء الملفات.', 'Fetching the page and building the files.'));
    getJson(SCAN + '?url=' + encodeURIComponent(target) + '&html=1')
      .then(function (d) {
        if (!d || !d.ok) { showErr(d && d.error); return; }
        state.scan = d;
        /* the checker's own status check is the first signal that this is a block page */
        state.blocked = (d.checks || []).some(function (c) { return c.id === 'status' && c.status === 'fail'; });
        return readPage(target).then(function (src) {
          if (src) {
            state.route = src.route;
            state.code = src.status || 0;
            /* a 403 or 5xx body is a block page, not the site: never edit that */
            if (src.status && src.status !== 200) state.blocked = true;
            state.html = src.html;
            state.truncated = !!src.truncated;
            state.baseUrl = src.finalUrl || src.url || target;
          } else if (d && typeof d.html === 'string' && d.html.length) {
            /* route 3: the worker's own html=1 field, when it is deployed */
            state.route = 'worker';
            state.code = 0;
            state.html = d.html;
            state.truncated = !!d.htmlTruncated;
            state.baseUrl = d.finalUrl || d.url || target;
          } else {
            state.route = 'none';
            state.html = null;
            state.baseUrl = target;
          }
          if (state.blocked || !state.html) { build(); return; }
          return readRest();
        });
      })
      .catch(function () { showErr('network'); });
  }

  /* Read the rest of the site, one page at a time, and say how far it has got. */
  function readRest() {
    var links = discover(state.html, state.baseUrl);
    state.extra = links.slice(0, MAX_PAGES - 1);
    state.extraSkipped = links.slice(MAX_PAGES - 1).map(function (l) { return { url: l.url, path: l.path, reason: 'over_cap' }; });
    if (!state.extra.length) { build(); return Promise.resolve(); }
    var got = [];
    return state.extra.reduce(function (chain, item, i) {
      return chain.then(function () {
        note(t('قرأنا الصفحة، وبنجيب باقي صفحات الموقع (' + (i + 1) + ' من ' + state.extra.length + ').',
               'Page read. Fetching the rest of the site (' + (i + 1) + ' of ' + state.extra.length + ').'));
        return readPage(item.url).then(function (src) {
          if (!src) { got.push({ url: item.url, path: item.path, html: null, reason: 'unreachable' }); return; }
          if (src.status && src.status !== 200) { got.push({ url: item.url, path: item.path, html: null, reason: 'status', code: src.status }); return; }
          var h = src.html || '';
          if (!/<\s*(html|body|!doctype)/i.test(h)) { got.push({ url: item.url, path: item.path, html: null, reason: 'not_html' }); return; }
          got.push({ url: item.url, path: item.path, html: h, truncated: !!src.truncated });
        });
      });
    }, Promise.resolve()).then(function () { state.extraPages = got; build(); });
  }

  function build() {
    if (!window.LSCFix) { showErr('network'); return; }
    var pages = [];
    if (state.html) {
      pages.push({ url: state.baseUrl || target, html: state.html, truncated: state.truncated, primary: true });
      if (state.multi) {
        state.extraPages.forEach(function (p) { if (p.html) pages.push({ url: p.url, html: p.html, truncated: !!p.truncated }); });
      }
    }
    try {
      state.pack = window.LSCFix.build({
        scan: state.scan, url: state.baseUrl || target, html: state.html, truncated: state.truncated,
        pages: pages, lang: ar() ? 'ar' : 'en', ids: ids
      });
    } catch (e) { showErr('network'); return; }
    render();
  }

  /* ---------- download helpers ---------- */
  function save(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  function baseName(p) { return String(p || '').split('/').pop() || 'file'; }
  function crcTable() {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  }
  function zip(files) {
    var tab = crcTable(), enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var d = new Date(), dosT = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
    var dosD = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    files.forEach(function (f) {
      var name = enc.encode(f.path.replace(/^\//, '')), data = enc.encode(f.content), crc = 0xFFFFFFFF;
      for (var i = 0; i < data.length; i++) crc = tab[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
      crc = (crc ^ 0xFFFFFFFF) >>> 0;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(10, dosT, true); lh.setUint16(12, dosD, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(12, dosT, true); ch.setUint16(14, dosD, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  function copy(text, btn) {
    var old = btn.textContent;
    function done(okd) { btn.textContent = okd ? t('تم النسخ ✓', 'Copied ✓') : t('تعذّر النسخ', 'Copy failed'); setTimeout(function () { btn.textContent = old; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fb(); });
    } else fb();
    function fb() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); var okd = document.execCommand('copy'); ta.remove(); done(okd);
      } catch (e) { done(false); }
    }
  }

  /* ---------- render ---------- */
  function srcLine() {
    var r = state.route;
    if (r === 'page') return t('كود الصفحة: من خدمة الموقع نفسها' + (state.code && state.code !== 200 ? ' (رد بكود ' + state.code + ')' : '') + '.', 'Page source: from the site\'s own service' + (state.code && state.code !== 200 ? ' (answered ' + state.code + ')' : '') + '.');
    if (r === 'direct') return t('كود الصفحة: قُرئ مباشرة من الموقع.', 'Page source: read directly from the site.');
    if (r === 'worker') return t('كود الصفحة: من خدمة الفحص.', 'Page source: from the checking service.');
    return t('كود الصفحة: ما وصلناش.', 'Page source: not available.');
  }

  function pagesCard(p) {
    /* Three separate truths, so no page can sit under a heading that says it is out
       while the tick above says it is in: the files in the pack, the pages that were
       read and had nothing missing, and the pages that are not in the pack at all,
       each with the reason it is not. */
    var inPack = p.pages.filter(function (x) { return x.edited; });
    var clean = p.pages.filter(function (x) { return !x.edited && x.hasSource && !x.truncated; });
    var out = [];
    p.pages.forEach(function (x) {
      if (x.edited) return;
      if (x.truncated) out.push({ url: x.url, reason: 'too_big' });
      else if (!x.hasSource) out.push({ url: x.url, reason: 'no_source' });
    });
    if (state.multi) {
      state.extraPages.forEach(function (x) {
        if (x.html && !x.truncated) return;   /* read whole: it is above, as a file or as clean */
        out.push({ url: x.url, reason: x.truncated ? 'too_big' : x.reason, code: x.code });
      });
      state.extraSkipped.forEach(function (x) { out.push({ url: x.url, reason: 'over_cap' }); });
    }
    if (!state.extra.length && inPack.length + clean.length + out.length <= 1) return '';

    var h = '<div class="card fx-card"><h3>' + esc(t('صفحات الموقع في الملفات دي', 'Pages in this pack')) + '</h3>';
    if (state.extra.length) {
      h += '<p class="fx-sub">' + esc(t(
        'الفاحص قرأ صفحة واحدة. الصفحات التانية دي من روابط نفس الموقع، بنصلح فيها اللي ناقص بس، ومش بنلمس عنوان أو وصف موجود.',
        'The check reads one page. These are the other pages of the same site, found through its own links. Only what is missing is added to them; a title or description they already have is left alone.')) + '</p>';
      h += '<label class="fx-multi"><input type="checkbox" id="fx-multi"' + (state.multi ? ' checked' : '') + '><span>' +
        esc(t('صلّح باقي صفحات الموقع كمان (' + state.extra.length + ')', 'Fix the other ' + state.extra.length + ' pages of this site too')) + '</span></label>';
    }
    if (inPack.length) {
      h += '<ul class="fx-list">' + inPack.map(function (x) {
        return '<li><span class="fx-ok">✓</span><span><b dir="ltr">' + esc(x.file) + '</b> <span class="fx-from" dir="ltr">' + esc(x.url) + '</span></span></li>';
      }).join('') + '</ul>';
    } else {
      h += '<p class="fx-note-in">' + esc(t('مفيش صفحة اتغير فيها حاجة.', 'No page needed a change.')) + '</p>';
    }
    if (clean.length) {
      h += '<p class="fx-sub">' + esc(t('صفحات اتقرأت وما كانش فيها حاجة ناقصة:', 'Read, and nothing was missing:')) + '</p>' +
        '<ul class="fx-list">' + clean.map(function (x) {
          return '<li><span class="fx-no">·</span><span><span class="fx-from" dir="ltr">' + esc(x.url) + '</span></span></li>';
        }).join('') + '</ul>';
    }
    if (out.length) {
      var why = {
        too_big: t('الصفحة أكبر من الحد، فالكود اللي وصلنا مقطوع', 'over the size cap, so the code we got was cut off'),
        no_source: t('ما قدرناش نقرا كودها', 'we could not read its code'),
        unreachable: t('ما قدرناش نقراها', 'we could not read it'),
        not_html: t('مش صفحة HTML', 'not an HTML page'),
        over_cap: t('فوق حد الصفحات في الملف الواحد', 'past the page limit for one pack')
      };
      h += '<p class="fx-sub">' + esc(t('صفحات مش في الملفات:', 'Pages not in the pack:')) + '</p><ul class="fx-list">' +
        out.map(function (x) {
          var r = x.reason === 'status' ? t('ردت بكود ' + (x.code || '؟'), 'answered ' + (x.code || '?')) : (why[x.reason] || t('سبب غير معروف', 'no reason recorded'));
          return '<li><span class="fx-no">•</span><span><span class="fx-from" dir="ltr">' + esc(x.url) + '</span> · ' + esc(r) + '</span></li>';
        }).join('') + '</ul>';
    }
    h += '</div>';
    return h;
  }

  function render() {
    var p = state.pack, host = p.host;
    if (state.blocked) {
      /* a 403 or 5xx page is a block page: its headers are not the site's either, so no pack */
      out.innerHTML = '<div class="card fx-card"><h3>' + esc(t('الموقع رد بكود غير 200', 'The site answered with a non-200 status')) + '</h3>' +
        '<p class="fx-sub">' + esc(t('اللي وصلنا صفحة حجب أو خطأ' + (state.code ? ' (كود ' + state.code + ')' : '') + '، مش موقعك. لو بنينا ملفات من صفحة زي دي هنكون بنصلح كود مش بتاعك، فما بنّاش حاجة. جرّب تفحص تاني بعد شوية، أو من متصفح عادي.',
          'What came back is a block or error page' + (state.code ? ' (status ' + state.code + ')' : '') + ', not your site. Building files from a page like that would mean editing code that is not yours, so nothing is built. Check again in a while, or from a normal browser.')) + '</p>' +
        '<a class="btn btn-ghost btn-sm" href="check?u=' + encodeURIComponent(host) + '">' + esc(t('ارجع لصفحة الفحص', 'Back to the check page')) + '</a></div>';
      return;
    }
    var pagesUsed = p.pages.filter(function (x) { return x.edited; }).length;
    var h = '<div class="fx-top"><div><h2 dir="ltr">' + esc(host) + '</h2>' +
      '<p>' + esc(p.files.length
        ? (pagesUsed > 1
          ? t('المشاكل اللي اخترتها اتصلحت في الملفات دي، على ' + pagesUsed + ' صفحات من الموقع. كل ملف كامل، يستبدل الأصلي.',
              'The issues you picked are fixed in these files, across ' + pagesUsed + ' pages of the site. Each file is whole and replaces the original.')
          : t('المشاكل اللي اخترتها اتصلحت في الملفات دي. كل ملف كامل، يستبدل الأصلي.',
              'The issues you picked are fixed in these files. Each one is whole and replaces the original.'))
        : t('مفيش ولا واحدة من اللي اخترتها بتتصلح بملف في الموقع. التفاصيل تحت.', 'None of the issues you picked can be fixed with a file on the site. Details below.')) + '</p></div>' +
      '<div class="fx-counts"><span class="pill pass">' + esc(t('اتصلح ', 'fixed ')) + p.fixed.length + '</span>' +
      '<span class="pill na">' + esc(t('ملفات ', 'files ')) + p.files.length + '</span>' +
      (p.manual.length ? '<span class="pill warn">' + esc(t('يدوي ', 'manual ')) + p.manual.length + '</span>' : '') + '</div></div>' +
      '<p class="fx-src">' + esc(srcLine()) + '</p>';

    if (state.truncated && state.html) {
      h += '<div class="fx-note warn">' + esc(t('الصفحة أكبر من 500 كيلوبايت، فاللي وصلنا منها مقطوع، فما بنيناش ملف لها. الملفات التانية جاهزة تحت.',
        'The page is over 500 KB, so what arrived was cut off and no file was built for it. The other files are below.')) + '</div>';
    }
    if (!state.html) {
      h += '<div class="fx-note warn">' + esc(t('ما قدرناش نقرا كود الصفحة: خدمة الموقع ما رجّعتهوش، والموقع ما سمحش بقراءته مباشرة. الملفات اللي مش محتاجة الكود جاهزة تحت، أما تعديل HTML فيحتاج مصدر الصفحة.',
        'We could not read the page source: the site service did not return it, and the site did not allow reading it directly. The files that do not need it are below; HTML edits need the source.')) + '</div>';
    }
    if (p.fixed.length) {
      h += '<div class="card fx-card"><h3>' + esc(t('اللي اتصلح', 'What was fixed')) + '</h3><ul class="fx-list">' +
        p.fixed.map(function (f) {
          return '<li><span class="fx-ok">✓</span><span>' + f.text + ' · <b dir="ltr">' + f.files.map(esc).join('</b>, <b dir="ltr">') + '</b></span></li>';
        }).join('') + '</ul></div>';
    }
    var missed = p.skipped.filter(function (s) { return s.reason !== 'pass' && s.reason !== 'warn' && s.reason !== 'na'; });
    if (missed.length) {
      var why = { no_html: t('محتاج كود الصفحة', 'needs the page source'), too_big: t('الصفحة أكبر من الحد', 'page too big'), already: t('كان سليمًا أصلًا', 'was already fine') };
      h += '<div class="fx-note">' + esc(t('اتخطّت: ', 'Skipped: ')) +
        missed.map(function (s) { return esc(nameOf(s.id)) + ' (' + esc(why[s.reason] || s.reason) + ')'; }).join('، ') + '</div>';
    }

    h += pagesCard(p);

    if (p.files.length) {
      h += '<div class="fx-bar"><button class="btn btn-gold btn-sm" type="button" id="fx-all">' +
        esc(t('نزّل الملفات كلها (ZIP)', 'Download all the files (ZIP)')) + '</button>' +
        '<span class="fx-hint">' + esc(t('أو انسخ كل ملف لوحده من تحت.', 'Or copy each file on its own below.')) + '</span></div>';
      h += p.files.map(function (f, i) {
        return '<div class="card fx-file"><div class="fx-fh"><div><b dir="ltr">' + esc(f.name) + '</b>' +
          '<code dir="ltr" class="fx-path">' + esc(f.path) + '</code></div>' +
          '<div class="fx-btns"><button class="btn btn-ghost btn-sm" type="button" data-copy="' + i + '">' + esc(t('انسخ', 'Copy')) + '</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-save="' + i + '">' + esc(t('نزّل', 'Download')) + '</button></div></div>' +
          (f.note ? '<p class="fx-note-in">' + esc(f.note) + '</p>' : '') +
          '<pre class="fx-code" dir="ltr" tabindex="0">' + esc(f.content) + '</pre></div>';
      }).join('');
    } else if (!p.manual.length) {
      h += '<div class="fx-note">' + esc(t('مفيش مشكلة قابلة للإصلاح في الملفات. الاختيار كان فاضي أو كله سليم.', 'Nothing in the files needed fixing. Nothing was selected, or everything passed.')) + '</div>';
    }

    if (p.manual.length) {
      h += '<div class="card fx-card"><h3>' + esc(t('محتاج صاحب الموقع', 'Needs the site owner')) + '</h3>' +
        '<p class="fx-sub">' + esc(t('دي مش بتتصلح بملف في الموقع، فمش بنقول إنها اتصلحت.', 'These cannot be fixed with a file on the site, so they are not claimed as fixed.')) + '</p>' +
        '<ul class="fx-list">' + p.manual.map(function (m) {
          return '<li><span class="fx-no">•</span><span><b>' + esc(nameOf(m.id)) + '</b> — ' + esc(m.text) + '</span></li>';
        }).join('') + '</ul></div>';
    }

    h += '<div class="card fx-card"><h3>' + esc(t('قبل ما ترفع', 'Before you upload')) + '</h3><ol class="fx-list num">' +
      '<li>' + esc(t('خد نسخة من الملفات القديمة الأول.', 'Keep a copy of the old files first.')) + '</li>' +
      '<li>' + esc(t('استبدل كل ملف بالنسخة اللي فوق في نفس المسار.', 'Replace each file with the version above, at the same path.')) + '</li>' +
      '<li>' + esc(t('لو الصفحة فيها أجزاء معلّمة بالأصفر في صفحة الخصوصية، املأها قبل النشر.', 'If the privacy page has parts marked in yellow, fill them before publishing.')) + '</li>' +
      '<li>' + esc(t('ارفع الملفات، وبعدين افحص الموقع تاني من ', 'Upload the files, then check the site again from ')) +
      '<a href="check?u=' + encodeURIComponent(host) + '">' + esc(t('صفحة الفحص', 'the check page')) + '</a>.</li></ol></div>';

    out.innerHTML = h;

    var all = document.getElementById('fx-all');
    if (all) all.addEventListener('click', function () { save(zip(p.files), host.replace(/[^a-z0-9.-]/gi, '_') + '-fix.zip'); });
    Array.prototype.forEach.call(out.querySelectorAll('[data-copy]'), function (b) {
      b.addEventListener('click', function () { copy(p.files[Number(b.getAttribute('data-copy'))].content, b); });
    });
    Array.prototype.forEach.call(out.querySelectorAll('[data-save]'), function (b) {
      b.addEventListener('click', function () {
        var f = p.files[Number(b.getAttribute('data-save'))];
        save(new Blob([f.content], { type: f.mime + ';charset=utf-8' }), baseName(f.name));
      });
    });
    var mb = document.getElementById('fx-multi');
    if (mb) mb.addEventListener('change', function () { state.multi = !!mb.checked; build(); });
  }

  var NAMES = {
    https: ['الاتصال المشفر', 'HTTPS'], http_redirect: ['التحويل من HTTP', 'HTTP redirect'], hsts: ['هيدر HSTS', 'HSTS'],
    redirects: ['عدد التحويلات', 'Redirect count'], status: ['كود الحالة', 'Status code'], speed: ['زمن الاستجابة', 'Response time'],
    csp: ['سياسة أمان المحتوى', 'Content Security Policy'], framing: ['منع الإطار', 'Clickjacking protection'],
    nosniff: ['منع تخمين النوع', 'MIME sniffing'], referrer: ['سياسة Referrer', 'Referrer policy'],
    permissions: ['سياسة الصلاحيات', 'Permissions policy'], cors: ['CORS', 'CORS'], cookies: ['أعلام الكوكيز', 'Cookie flags'],
    banner: ['إصدار السيرفر', 'Server version'], title: ['عنوان الصفحة', 'Page title'], description: ['وصف الصفحة', 'Meta description'],
    viewport: ['وسم الهاتف', 'Mobile viewport'], lang: ['لغة الصفحة', 'Page language'], content: ['محتوى الصفحة', 'Page content'],
    securitytxt: ['security.txt', 'security.txt'], legal: ['الخصوصية والشروط', 'Privacy and terms'], cookienotice: ['إشعار الكوكيز', 'Cookie notice']
  };
  function nameOf(id) { var n = NAMES[id] || [id, id]; return ar() ? n[0] : n[1]; }

  var lb = document.getElementById('langbtn');
  if (lb) lb.addEventListener('click', function () { if (state.pack) setTimeout(render, 0); });
  load();
})();
