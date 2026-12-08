/* Fix pack engine. No DOM, no network: give it the scan result and the page sources,
   get back whole files plus the two lists the page shows (fixed here, still manual).
   Loaded by fix.html and by the Node tests, so both run exactly this code.

   A pack can cover one page or several pages of one site. The scanned page is the
   first entry of `pages` and gets every fix the checks asked for; the other pages
   only get what is missing in them, so a good title or description is never
   overwritten by a guess. Site-wide files (_headers, _redirects, security.txt) are
   written once for the whole site. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LSCFix = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Where a problem lives decides which file carries the fix. */
  var IN_HTML = { title: 1, description: 1, viewport: 1, lang: 1, legal: 1, cookienotice: 1 };
  var IN_HEADERS = { csp: 1, framing: 1, nosniff: 1, referrer: 1, permissions: 1, hsts: 1 };
  var IN_REDIRECTS = { http_redirect: 1 };
  var IN_FILE = { securitytxt: 1 };
  var MANUAL = { https: 1, redirects: 1, status: 1, speed: 1, cors: 1, cookies: 1, banner: 1, content: 1 };

  /* The order the page-level fixes run in: the footer last, so the language is settled. */
  var HTML_ORDER = ['title', 'description', 'viewport', 'lang', 'cookienotice', 'legal'];

  /* Hosts that cannot set response headers themselves, same list the checker uses. */
  var NOHDR = {
    'github.io': 'GitHub Pages', 'gitlab.io': 'GitLab Pages', 'codeberg.page': 'Codeberg Pages',
    'neocities.org': 'Neocities', 'blogspot.com': 'Blogger', 'wordpress.com': 'WordPress.com',
    'carrd.co': 'Carrd', 'notion.site': 'Notion Sites', 'wixsite.com': 'Wix', 'webflow.io': 'Webflow',
    'readthedocs.io': 'Read the Docs', 'surge.sh': 'Surge', 'tiiny.site': 'Tiiny',
    '000webhostapp.com': '000webhost', 'weebly.com': 'Weebly', 'tumblr.com': 'Tumblr', 'medium.com': 'Medium'
  };
  function hostBrand(h) {
    h = String(h || '').toLowerCase().replace(/^www\./, '');
    for (var k in NOHDR) { if (h === k || h.slice(-(k.length + 1)) === '.' + k) return NOHDR[k]; }
    return '';
  }

  /* ---------- small text helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function attr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function decode(s) {
    return String(s == null ? '' : s)
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#0?39;/g, "'")
      .replace(/&#(\d+);/g, function (m, d) { try { return String.fromCharCode(parseInt(d, 10)); } catch (e) { return m; } });
  }
  function textOf(frag) {
    return decode(String(frag || '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  }
  function clip(s, max) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max), sp = cut.lastIndexOf(' ');
    if (sp > max * 0.6) cut = cut.slice(0, sp);
    return cut.replace(/[\s,;:.،؛-]+$/, '');
  }

  /* ---------- surgical edits: everything not named here stays byte for byte ---------- */
  function headInsert(html, snippet) {
    var m = /<\/head\s*>/i.exec(html);
    if (m) return html.slice(0, m.index) + snippet + html.slice(m.index);
    var b = /<body\b/i.exec(html);
    if (b) return html.slice(0, b.index) + snippet + html.slice(b.index);
    var d = /<!doctype[^>]*>/i.exec(html);
    if (d) { var i = d.index + d[0].length; return html.slice(0, i) + '\n' + snippet + html.slice(i); }
    return snippet + '\n' + html;
  }
  function bodyInsert(html, snippet) {
    var m = /<\/body\s*>/i.exec(html);
    if (m) return html.slice(0, m.index) + snippet + html.slice(m.index);
    var e = /<\/html\s*>/i.exec(html);
    if (e) return html.slice(0, e.index) + snippet + html.slice(e.index);
    return html + '\n' + snippet;
  }
  function titleText(html) {
    var m = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    return m ? textOf(m[1]) : '';
  }
  function hasTitle(html) { return titleText(html).length > 0; }
  function setTitle(html, title) {
    var tag = '<title>' + esc(title) + '</title>';
    var re = /<title\b[^>]*>[\s\S]*?<\/title>/i;
    if (re.test(html)) return html.replace(re, function () { return tag; });
    return headInsert(html, tag + '\n');
  }
  function getMeta(html, name) {
    var re = new RegExp('<meta\\b[^>]*\\bname\\s*=\\s*["\']' + name + '["\'][^>]*>', 'i');
    var m = re.exec(html);
    if (!m) return '';
    var c = /\bcontent\s*=\s*["']([^"']*)["']/i.exec(m[0]);
    return c ? decode(c[1]) : ' ';
  }
  function setMeta(html, name, content) {
    var tag = '<meta name="' + name + '" content="' + attr(content) + '">';
    var re = new RegExp('<meta\\b[^>]*\\bname\\s*=\\s*["\']' + name + '["\'][^>]*>', 'i');
    if (re.test(html)) return html.replace(re, function () { return tag; });
    return headInsert(html, tag + '\n');
  }
  function hasLang(html) {
    var m = /<html\b([^>]*)>/i.exec(html);
    if (!m) return false;
    var l = /\blang\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[1]);
    return !!(l && String(l[1] || l[2] || l[3] || '').trim());
  }
  function setHtmlLang(html, lang) {
    var m = /<html\b([^>]*)>/i.exec(html);
    if (!m) return html;
    var attrs = m[1];
    if (/\blang\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i.test(attrs)) {
      attrs = attrs.replace(/(\blang\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, function (a, p) { return p + '"' + lang + '"'; });
    } else {
      attrs = ' lang="' + lang + '"' + attrs;
    }
    var open = '<html' + attrs + '>';
    return html.slice(0, m.index) + open + html.slice(m.index + m[0].length);
  }
  function detectLang(html) {
    var body = String(html || '').replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
    var ar = (body.match(/[\u0600-\u06FF]/g) || []).length;
    var la = (body.match(/[A-Za-z]/g) || []).length;
    return ar > 0 && ar * 3 >= la ? 'ar' : 'en';
  }
  function firstHeading(html) {
    var m = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    if (m) { var t = textOf(m[1]); if (t) return t; }
    var og = /<meta\b[^>]*\bproperty\s*=\s*["']og:title["'][^>]*\bcontent\s*=\s*["']([^"']*)["']/i.exec(html);
    return og ? decode(og[1]) : '';
  }
  function firstParagraph(html) {
    var m = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(html);
    return m ? textOf(m[1]) : '';
  }

  /* ---------- CSP built from what the pages actually load ---------- */
  function originOf(u) {
    u = String(u || '').trim();
    if (!/^https?:\/\//i.test(u)) return '';
    var m = /^(https?:\/\/[^\/?#\s]+)/i.exec(u);
    return m ? m[1].toLowerCase() : '';
  }
  function scanHosts(html) {
    var out = { script: [], style: [], img: [], font: [], media: [], frame: [] };
    function add(list, u) { var o = originOf(u); if (o && list.indexOf(o) < 0) list.push(o); }
    var re, m;
    re = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((m = re.exec(html))) add(out.script, m[1]);
    re = /<link\b[^>]*>/gi;
    while ((m = re.exec(html))) {
      var tag = m[0], rel = /\brel\s*=\s*["']([^"']*)["']/i.exec(tag), href = /\bhref\s*=\s*["']([^"']*)["']/i.exec(tag);
      if (!href) continue;
      var r = rel ? rel[1].toLowerCase() : '';
      if (r.indexOf('stylesheet') >= 0) add(out.style, href[1]);
      else if (r.indexOf('icon') >= 0) add(out.img, href[1]);
      else if (r.indexOf('preload') >= 0) add(out.font, href[1]);
    }
    re = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((m = re.exec(html))) add(out.img, m[1]);
    re = /<(?:video|audio|source)\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((m = re.exec(html))) add(out.media, m[1]);
    re = /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((m = re.exec(html))) add(out.frame, m[1]);
    if (out.style.join(' ').indexOf('fonts.googleapis.com') >= 0 && out.font.indexOf('https://fonts.gstatic.com') < 0) {
      out.font.push('https://fonts.gstatic.com');
    }
    return out;
  }
  function buildCsp(html) {
    var h = scanHosts(html);
    function line(name, base, hosts) { return name + ' ' + base.concat(hosts).join(' '); }
    return [
      line('default-src', ["'self'"], []),
      line('script-src', ["'self'", "'unsafe-inline'"], h.script),
      line('style-src', ["'self'", "'unsafe-inline'"], h.style),
      line('img-src', ["'self'", 'data:'], h.img),
      line('font-src', ["'self'"], h.font),
      line('media-src', ["'self'"], h.media),
      line('frame-src', ["'self'"], h.frame),
      line('connect-src', ["'self'", 'https:'], []),
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ');
  }

  /* ---------- which file a page is ---------- */
  /* One rule, applied to every page: "/" is index.html, a directory is dir/index.html,
     a path that ends in .html is itself, and anything else is taken to be name.html,
     which is what Cloudflare Pages, Netlify and GitHub Pages serve for /name. */
  function pageFile(url, host) {
    var path = '/';
    try { path = new URL(String(url || '/'), 'https://' + (host || 'example.invalid')).pathname || '/'; } catch (e) { path = '/'; }
    path = path.replace(/\/{2,}/g, '/');
    var pretty = false, file;
    if (path === '/' || path === '') file = 'index.html';
    else if (/\/$/.test(path)) file = path.slice(1) + 'index.html';
    else if (/\.html?$/i.test(path)) file = path.slice(1);
    else { file = path.slice(1) + '.html'; pretty = true; }
    return { file: file, path: '/' + file, pretty: pretty };
  }

  /* The pages this pack covers. `pages` is optional: without it the pack is the one
     scanned page, which is what every earlier caller passes. */
  function normPages(opts, host) {
    var list = opts.pages && opts.pages.length ? opts.pages : [{
      url: opts.url || (opts.scan && (opts.scan.finalUrl || opts.scan.url)) || ('https://' + host + '/'),
      html: typeof opts.html === 'string' ? opts.html : null,
      truncated: !!opts.truncated,
      primary: true
    }];
    var out = [], seen = {};
    list.forEach(function (p, i) {
      var url = String(p.url || '');
      var f = pageFile(url || ('https://' + host + '/'), host);
      if (!f || seen[f.file]) return;
      seen[f.file] = 1;
      out.push({
        url: url, file: f.file, path: f.path, pretty: f.pretty,
        html: typeof p.html === 'string' ? p.html : null,
        truncated: !!p.truncated,
        primary: i === 0 || !!p.primary
      });
    });
    if (out.length && !out[0].primary) out[0].primary = true;
    return out;
  }

  /* ---------- the files ---------- */
  var HEADER_LINES = {
    csp: function (ctx) { return 'Content-Security-Policy: ' + buildCsp(ctx.html || ''); },
    framing: function () { return 'X-Frame-Options: DENY'; },
    nosniff: function () { return 'X-Content-Type-Options: nosniff'; },
    referrer: function () { return 'Referrer-Policy: strict-origin-when-cross-origin'; },
    permissions: function () { return 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()'; },
    hsts: function () { return 'Strict-Transport-Security: max-age=31536000; includeSubDomains'; }
  };

  function securityTxt(host, today) {
    var exp = new Date(today + 'T00:00:00Z');
    exp.setUTCFullYear(exp.getUTCFullYear() + 1);
    return [
      'Contact: mailto:CHANGE-ME@example.com',
      'Expires: ' + exp.toISOString(),
      'Preferred-Languages: ar, en',
      'Canonical: https://' + host + '/.well-known/security.txt',
      ''
    ].join('\n');
  }

  function shellPage(opts) {
    /* A whole page, not a fragment: doctype, lang, viewport, its own styles. */
    var dir = opts.lang === 'ar' ? 'rtl' : 'ltr';
    return '<!doctype html>\n<html lang="' + opts.lang + '" dir="' + dir + '">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<meta name="robots" content="noindex">\n' +
      '<title>' + esc(opts.title) + '</title>\n' +
      '<style>\n' + opts.css + '\n</style>\n</head>\n<body>\n' + opts.body + '\n</body>\n</html>\n';
  }

  var PAGE_CSS = 'body{margin:0;font:16px/1.85 system-ui,"Segoe UI",Tahoma,Arial,sans-serif;background:#0d1224;color:#e7eaf6}\n' +
    'main{max-width:760px;margin:0 auto;padding:40px 22px 64px}\n' +
    'h1{font-size:30px;line-height:1.35;margin:0 0 6px}\n' +
    'h2{font-size:20px;margin:32px 0 8px}\n' +
    'p,li{color:#c7cee4}\n' +
    'a{color:#FFD54A}\n' +
    'small{color:#98a0c4}\n' +
    '.fill{background:rgba(255,213,74,.12);border:1px dashed rgba(255,213,74,.5);border-radius:6px;padding:1px 6px;color:#FFE08A}\n' +
    'hr{border:0;border-top:1px solid #26304d;margin:32px 0}';

  function privacyPage(ctx) {
    var ar = ctx.lang === 'ar', host = ctx.host, today = ctx.today;
    var third = ctx.thirdHosts || [];
    var body;
    if (ar) {
      body = '<main>\n<h1>سياسة الخصوصية</h1>\n<p><small>آخر تحديث: ' + esc(today) + ' · الموقع: ' + esc(host) + '</small></p>\n' +
        '<p>توضح هذه الصفحة أي معلومات يجمعها ' + esc(host) + ' وكيف يستخدمها. اقرأها مع أي إشعار خصوصية آخر على الموقع.</p>\n' +
        '<h2>ما نجمعه</h2>\n<p><span class="fill">اكتب هنا ما تجمعه فعلًا</span>، مثل: البريد الإلكتروني عند مراسلتك لنا، أو أي نموذج تعبّئه، أو بيانات تحليل الزيارات.</p>\n' +
        '<h2>بيانات تُسجَّل تلقائيًا</h2>\n<p>يُسجّل مزود الاستضافة عند كل زيارة عنوان IP ونوع المتصفح والصفحة المطلوبة والوقت، لحماية الخدمة وتشخيص الأعطال.</p>\n' +
        '<h2>الكوكيز</h2>\n<p><span class="fill">اذكر الكوكيز التي يستخدمها موقعك</span> أو اكتب: لا يستخدم هذا الموقع كوكيز للتتبع.</p>\n' +
        '<h2>خدمات خارجية</h2>\n<p>' + (third.length ? 'قد تُحمَّل هذه الصفحة ملفات من خدمات خارجية: ' + third.map(function (h) { return '<span dir="ltr">' + esc(h) + '</span>'; }).join('، ') + '. ولكل خدمة سياسة خصوصية خاصة بها.' : 'لا تُحمَّل ملفات من خدمات خارجية غير الضرورية.') + '</p>\n' +
        '<h2>مشاركة البيانات</h2>\n<p>لا نبيع بياناتك ولا نشاركها، إلا إذا طلب القانون ذلك.</p>\n' +
        '<h2>مدة الاحتفاظ</h2>\n<p><span class="fill">حدد المدة</span> ثم احذف البيانات بعد انتهاء الغرض منها.</p>\n' +
        '<h2>حقوقك</h2>\n<p>يمكنك مراسلتنا لطلب معرفة ما نحتفظ به عنك أو تصحيحه أو حذفه.</p>\n' +
        '<h2>التواصل</h2>\n<p>لأي سؤال عن الخصوصية: <span class="fill">بريدك الإلكتروني</span>.</p>\n' +
        '<hr>\n<p><small>هذه صفحة جاهزة كتبها فاحص الموقع من الصفحات التي قرأها. راجعها قبل النشر واستبدل الأجزاء المعلّمة.</small></p>\n</main>';
      return shellPage({ lang: 'ar', title: 'سياسة الخصوصية · ' + host, css: PAGE_CSS, body: body });
    }
    body = '<main>\n<h1>Privacy policy</h1>\n<p><small>Last updated: ' + esc(today) + ' · Site: ' + esc(host) + '</small></p>\n' +
      '<p>This page explains what information ' + esc(host) + ' collects and how it is used. Read it together with any other privacy notice on the site.</p>\n' +
      '<h2>What we collect</h2>\n<p><span class="fill">Write what you actually collect</span>, for example an email address when you write to us, anything typed into a form, or analytics data.</p>\n' +
      '<h2>Data recorded automatically</h2>\n<p>At every visit the hosting provider records the IP address, browser type, requested page and time, to keep the service running and to diagnose faults.</p>\n' +
      '<h2>Cookies</h2>\n<p><span class="fill">List the cookies your site sets</span> or write: this site sets no tracking cookies.</p>\n' +
      '<h2>Third-party services</h2>\n<p>' + (third.length ? 'This page may load files from these outside services: ' + third.map(function (h) { return '<span dir="ltr">' + esc(h) + '</span>'; }).join(', ') + '. Each has its own privacy policy.' : 'No files are loaded from outside services that are not needed.') + '</p>\n' +
      '<h2>Sharing</h2>\n<p>We do not sell or share your data, except where the law requires it.</p>\n' +
      '<h2>How long we keep it</h2>\n<p><span class="fill">State the period</span>, then delete the data once the purpose is over.</p>\n' +
      '<h2>Your rights</h2>\n<p>Write to us to ask what we hold about you, to correct it, or to have it deleted.</p>\n' +
      '<h2>Contact</h2>\n<p>Privacy questions: <span class="fill">your email address</span>.</p>\n' +
      '<hr>\n<p><small>This page was written by the site checker from the pages it read. Review it before publishing and replace the marked parts.</small></p>\n</main>';
    return shellPage({ lang: 'en', title: 'Privacy policy · ' + host, css: PAGE_CSS, body: body });
  }

  function termsPage(ctx) {
    var ar = ctx.lang === 'ar', host = ctx.host, today = ctx.today, body;
    if (ar) {
      body = '<main>\n<h1>شروط الاستخدام</h1>\n<p><small>آخر تحديث: ' + esc(today) + ' · الموقع: ' + esc(host) + '</small></p>\n' +
        '<p>باستخدامك ' + esc(host) + ' فإنك توافق على هذه الشروط. إن لم توافق، لا تستخدم الموقع.</p>\n' +
        '<h2>الاستخدام المسموح</h2>\n<p>تستخدم الموقع لأغراض مشروعة فقط، ولا تحاول تعطيله أو الوصول إلى ما ليس لك.</p>\n' +
        '<h2>المحتوى</h2>\n<p>المحتوى معروض كما هو. <span class="fill">اذكر من يملك المحتوى وشروط إعادة استخدامه</span>.</p>\n' +
        '<h2>الروابط الخارجية</h2>\n<p>قد يحتوي الموقع روابط لمواقع أخرى، ولا نتحكم في محتواها ولا نتحمل مسؤوليته.</p>\n' +
        '<h2>حدود المسؤولية</h2>\n<p>نبذل جهدًا معقولًا ليعمل الموقع، ولا نضمن عمله دون انقطاع أو أخطاء.</p>\n' +
        '<h2>التغييرات</h2>\n<p>قد نحدّث هذه الشروط، ويسري التحديث من تاريخ نشره على هذه الصفحة.</p>\n' +
        '<h2>التواصل</h2>\n<p><span class="fill">بريدك الإلكتروني</span></p>\n' +
        '<hr>\n<p><small>هذه صفحة جاهزة كتبها فاحص الموقع. راجعها قبل النشر واستبدل الأجزاء المعلّمة.</small></p>\n</main>';
      return shellPage({ lang: 'ar', title: 'شروط الاستخدام · ' + host, css: PAGE_CSS, body: body });
    }
    body = '<main>\n<h1>Terms of use</h1>\n<p><small>Last updated: ' + esc(today) + ' · Site: ' + esc(host) + '</small></p>\n' +
      '<p>By using ' + esc(host) + ' you agree to these terms. If you do not agree, do not use the site.</p>\n' +
      '<h2>Permitted use</h2>\n<p>Use the site for lawful purposes only, and do not try to break it or reach what is not yours.</p>\n' +
      '<h2>Content</h2>\n<p>Content is provided as it is. <span class="fill">Say who owns the content and the terms for reusing it</span>.</p>\n' +
      '<h2>Outside links</h2>\n<p>The site may link elsewhere; we do not control those sites and are not responsible for them.</p>\n' +
      '<h2>Limits of liability</h2>\n<p>We take reasonable care to keep the site working, but do not promise it will run without interruption or error.</p>\n' +
      '<h2>Changes</h2>\n<p>These terms may be updated, and the update applies from the day it is published on this page.</p>\n' +
      '<h2>Contact</h2>\n<p><span class="fill">your email address</span></p>\n' +
      '<hr>\n<p><small>This page was written by the site checker. Review it before publishing and replace the marked parts.</small></p>\n</main>';
    return shellPage({ lang: 'en', title: 'Terms of use · ' + host, css: PAGE_CSS, body: body });
  }

  function legalFooter(ctx) {
    var ar = ctx.lang === 'ar';
    var links = [];
    if (!/href\s*=\s*["'][^"']*privacy[^"']*["']/i.test(ctx.html)) {
      links.push('<a href="privacy.html">' + (ar ? 'الخصوصية' : 'Privacy') + '</a>');
    }
    if (!/href\s*=\s*["'][^"']*terms[^"']*["']/i.test(ctx.html)) {
      links.push('<a href="terms.html">' + (ar ? 'الشروط' : 'Terms') + '</a>');
    }
    if (!links.length) return '';
    return '\n<footer style="max-width:960px;margin:40px auto;padding:18px 22px;border-top:1px solid rgba(0,0,0,.12);font:14px/1.7 system-ui,Arial,sans-serif;text-align:center">' +
      links.join(' · ') + '</footer>\n';
  }

  function cookieNotice(ctx) {
    var ar = ctx.lang === 'ar';
    var txt = ar ? 'يستخدم هذا الموقع كوكيز ليعمل بشكل صحيح. بالاستمرار توافق على ذلك.'
                 : 'This site uses cookies to work properly. Continuing means you accept that.';
    var ok = ar ? 'حسنًا' : 'OK';
    var more = ar ? 'سياسة الخصوصية' : 'Privacy policy';
    return '\n<div id="lsc-cookie" role="region" aria-label="' + attr(ar ? 'إشعار الكوكيز' : 'Cookie notice') + '" style="position:fixed;inset-inline:12px;bottom:12px;z-index:9999;max-width:560px;margin:auto;background:#12172b;color:#eef1fb;border:1px solid #2b3554;border-radius:14px;padding:14px 16px;font:14px/1.7 system-ui,Arial,sans-serif;box-shadow:0 18px 40px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<span style="flex:1 1 220px">' + esc(txt) + ' <a href="privacy.html" style="color:#FFD54A">' + esc(more) + '</a></span>' +
      '<button type="button" id="lsc-cookie-ok" style="background:#FFD54A;color:#141a2e;border:0;border-radius:10px;padding:9px 16px;font:700 14px system-ui,Arial;cursor:pointer">' + esc(ok) + '</button></div>\n' +
      '<script>(function(){try{var k="lsc_cookie_ok";if(localStorage.getItem(k)){var n=document.getElementById("lsc-cookie");if(n)n.remove();return}}catch(e){}var b=document.getElementById("lsc-cookie-ok");if(b)b.addEventListener("click",function(){try{localStorage.setItem(k,"1")}catch(e){}var n=document.getElementById("lsc-cookie");if(n)n.remove()})})();<\/script>\n';
  }

  function mixedRewrite(html) {
    var before = html, n = 0;
    html = html.replace(/(<(?:script|img|iframe|source|video|audio|embed|link)\b[^>]*?\b(?:src|href|poster)\s*=\s*)(["'])http:\/\/([^"']+)\2/gi, function (m, pre, q, rest) {
      n++; return pre + q + 'https://' + rest + q;
    });
    return { html: html, count: n, changed: html !== before };
  }

  /* ---------- copy shown to the visitor (the file names are added by the page) ---------- */
  var DONE = {
    title: ['ضبطنا عنوان الصفحة <code>&lt;title&gt;</code>', 'Set the page <code>&lt;title&gt;</code>'],
    description: ['أضفنا وصف الصفحة (meta description)', 'Added the meta description'],
    viewport: ['أضفنا وسم الهاتف (viewport)', 'Added the mobile viewport tag'],
    lang: ['حدّدنا لغة الصفحة في وسم <code>&lt;html&gt;</code>', 'Set the page language on the <code>&lt;html&gt;</code> tag'],
    cookienotice: ['أضفنا إشعار كوكيز', 'Added a cookie notice'],
    csp: ['أضفنا Content-Security-Policy مبنيًا على النطاقات التي تحمّلها صفحاتك', 'Added Content-Security-Policy, built from the hosts your pages load'],
    framing: ['أضفنا X-Frame-Options', 'Added X-Frame-Options'],
    nosniff: ['أضفنا X-Content-Type-Options', 'Added X-Content-Type-Options'],
    referrer: ['أضفنا Referrer-Policy', 'Added Referrer-Policy'],
    permissions: ['أضفنا Permissions-Policy', 'Added Permissions-Policy'],
    hsts: ['أضفنا Strict-Transport-Security', 'Added Strict-Transport-Security'],
    http_redirect: ['أضفنا التحويل من http إلى https', 'Added the http to https redirect'],
    securitytxt: ['أنشأنا security.txt ليُوضع في <code>/.well-known/</code>', 'Created security.txt to go under <code>/.well-known/</code>']
  };
  function legalText(made, uiLang) {
    var ar = uiLang === 'ar';
    if (!made.length) return ar ? 'أضفنا روابط الخصوصية والشروط الناقصة' : 'Added the missing privacy and terms links';
    if (made.length === 2) return ar ? 'أضفنا روابط الخصوصية والشروط وأنشأنا <b>privacy.html</b> و<b>terms.html</b>'
                                     : 'Added the privacy and terms links and created <b>privacy.html</b> and <b>terms.html</b>';
    return ar ? 'أضفنا روابط الخصوصية والشروط وأنشأنا <b>' + made[0] + '</b>'
              : 'Added the privacy and terms links and created <b>' + made[0] + '</b>';
  }
  var MANUAL_TEXT = {
    https: ['الشهادة نفسها تُصدر من الاستضافة. اختر استضافة تدعم HTTPS مجانًا مثل Cloudflare Pages أو Netlify.', 'The certificate comes from the host. Use one that gives HTTPS free, such as Cloudflare Pages or Netlify.'],
    redirects: ['عدد التحويلات الكبير يُضبط في إعداد الاستضافة أو السيرفر، وليس في ملف من الموقع.', 'The redirect chain is fixed in the host or server settings, not in a file on the site.'],
    status: ['كود الحالة يعني أن الموقع نفسه لا يستجيب أو يحجب الفاحص. راجع حالة الاستضافة والسيرفر.', 'A non-200 status means the site is not answering or blocks the checker. Check the host and the server.'],
    speed: ['زمن الاستجابة يُحسَّن من الاستضافة والتخزين المؤقت وحجم الصفحة، وليس من ملف.', 'Response time is improved at the host, in caching and in page weight, not with a file.'],
    cors: ['CORS يُضبط في إعدادات السيرفر. إن كانت البيانات عامة فلا حاجة لتغييره.', 'CORS is set in the server configuration. If the data is public, there is nothing to change.'],
    cookies: ['أعلام أمان الكوكيز تُضاف حيث يُنشأ الكوكي في الكود أو على السيرفر، لا في ملف ثابت.', 'Cookie security flags go where the cookie is created, in code or on the server, not in a static file.'],
    banner: ['إصدار السيرفر يُخفى من إعداد السيرفر نفسه.', 'The server version is hidden in the server configuration itself.'],
    content: ['محتوى الصفحة القليل يحتاج كتابة فعلية. لا نكتب محتوى موقعك بدلًا عنك.', 'Thin content needs real writing. We do not write your site content for you.']
  };
  var BLOCKED_HOST_TEXT = ['هيدرز الحماية تحتاج استضافة تتيح تعديلها، وهذه لا تتيح ذلك. الحل نقل الموقع إلى Cloudflare Pages أو Netlify، أو وضع دومين على Cloudflare أمامه.',
    'Protective headers need a host that lets you set them, and this one does not. Move the site to Cloudflare Pages or Netlify, or put a Cloudflare domain in front of it.'];

  /* ---------- one page's HTML edits ---------- */
  /* mode 'full' is the scanned page: the check failed on it, so the tag is written.
     mode 'fill' is another page of the same site: only a tag that is missing is
     added, so a title or description that page already has is never replaced. */
  function applyHtml(html, ids, mode, ctx) {
    var out = html, changed = [], lang = ctx.lang;
    ids.forEach(function (id) {
      var before = out;
      if (id === 'title') {
        if (mode !== 'fill' || !hasTitle(out)) out = setTitle(out, clip(firstHeading(out) || ctx.host, 60));
      } else if (id === 'description') {
        if (mode !== 'fill' || !getMeta(out, 'description')) {
          out = setMeta(out, 'description', clip(firstParagraph(out) || firstHeading(out) || ctx.host, 155));
        }
      } else if (id === 'viewport') {
        if (!/name\s*=\s*["']viewport["']/i.test(out)) {
          out = headInsert(out, '<meta name="viewport" content="width=device-width,initial-scale=1">\n');
        }
      } else if (id === 'lang') {
        if (mode !== 'fill' || !hasLang(out)) out = setHtmlLang(out, lang);
      } else if (id === 'cookienotice') {
        if (!/id\s*=\s*["']lsc-cookie["']/.test(out)) out = bodyInsert(out, cookieNotice({ lang: lang }));
      } else if (id === 'legal') {
        var lf = legalFooter({ html: out, lang: lang });
        if (lf) out = bodyInsert(out, lf);
      }
      if (out !== before) changed.push(id);
    });
    return { html: out, changed: changed };
  }

  function pageNote(p, uiLang) {
    var ar = uiLang === 'ar';
    if (p.primary) {
      return ar ? 'استبدل به ملف الصفحة الأصلي. احتفظ بنسخة من القديم قبل الاستبدال.'
                : 'Replace the original page file with this. Keep a copy of the old one first.';
    }
    var dirGuess = p.path.replace(/\.html?$/i, '/index.html');
    if (ar) {
      return 'من ' + p.url + '، محفوظ في ' + p.path + '. أضفنا فيه الوسوم الناقصة فقط، ولم نلمس عنوان الصفحة ولا وصفها إن كانا موجودين.' +
        (p.pretty ? ' ولو كانت استضافتك تقدّم هذا العنوان من ' + dirGuess + '، فضع الملف هناك بدلًا من هنا.' : '');
    }
    return 'From ' + p.url + ', saved at ' + p.path + '. Only tags that were missing were added; a title or description the page already has is left as it is.' +
      (p.pretty ? ' If your host serves that address from ' + dirGuess + ', put the file there instead.' : '');
  }

  /* ---------- build ---------- */
  function build(opts) {
    opts = opts || {};
    var scan = opts.scan || {};
    var uiLang = opts.lang === 'en' ? 'en' : 'ar';
    var today = opts.today || new Date().toISOString().slice(0, 10);
    var host = String(scan.host || '').toLowerCase();
    var checks = scan.checks || [];
    var ids = opts.ids && opts.ids.length ? opts.ids : [];
    var want = {};
    if (ids.length) { ids.forEach(function (id) { want[id] = 1; }); }
    else {
      checks.forEach(function (c) {
        if ((c.status === 'fail' || c.status === 'warn') &&
            (IN_HTML[c.id] || IN_HEADERS[c.id] || IN_REDIRECTS[c.id] || IN_FILE[c.id])) want[c.id] = 1;
      });
    }

    var pages = normPages(opts, host);
    var primary = pages[0] || { file: 'index.html', path: '/index.html', html: null, truncated: !!opts.truncated, primary: true, url: '' };
    var allHtml = pages.filter(function (p) { return p.html; }).map(function (p) { return p.html; }).join('\n');
    var siteLang = primary.html ? detectLang(primary.html) : (uiLang === 'ar' ? 'ar' : 'en');
    var brand = hostBrand(host);
    var headersOk = !brand;
    var ctx = { host: host, html: allHtml, lang: siteLang, today: today };

    /* does the site already have these pages, on any page we read? */
    var hasPrivacy = /href\s*=\s*["'][^"']*privacy[^"']*["']/i.test(allHtml);
    var hasTerms = /href\s*=\s*["'][^"']*terms[^"']*["']/i.test(allHtml);

    /* the ticked issues, in the checker's order */
    var htmlIds = [], headerIds = [], redirIds = [], fileIds = [];
    checks.forEach(function (c) {
      if (!want[c.id]) return;
      if (c.status !== 'fail' && c.status !== 'warn') return;
      if (IN_HTML[c.id]) htmlIds.push(c.id);
      else if (IN_HEADERS[c.id]) headerIds.push(c.id);
      else if (IN_REDIRECTS[c.id]) redirIds.push(c.id);
      else if (IN_FILE[c.id]) fileIds.push(c.id);
    });
    htmlIds.sort(function (a, b) { return HTML_ORDER.indexOf(a) - HTML_ORDER.indexOf(b); });

    var files = [], manual = [], skipped = [], touched = {}, changedAny = {};
    function mark(id, file) {
      if (!touched[id]) touched[id] = { files: [] };
      if (file && touched[id].files.indexOf(file) < 0) touched[id].files.push(file);
      changedAny[id] = 1;
    }

    /* ---- the pages ---- */
    var pageOut = [];
    pages.forEach(function (p) {
      var row = { url: p.url, file: p.file, path: p.path, pretty: p.pretty, primary: p.primary, truncated: p.truncated, hasSource: !!p.html, edited: false, changed: [] };
      pageOut.push(row);
      if (!p.html || p.truncated) {
        if (p.primary) {
          htmlIds.forEach(function (id) {
            skipped.push({ id: id, reason: p.truncated ? 'too_big' : 'no_html' });
          });
        }
        return;
      }
      var lang = detectLang(p.html);
      var r = applyHtml(p.html, htmlIds, p.primary ? 'full' : 'fill', { host: host, lang: lang });
      if (!r.changed.length) return;
      row.edited = true;
      row.changed = r.changed;
      r.changed.forEach(function (id) { mark(id, p.file); });
      files.push({
        name: p.file, path: p.path, mime: 'text/html', content: r.html,
        note: pageNote(p, uiLang), primary: p.primary
      });
    });

    /* ---- the pages we create: privacy and terms, once for the site ---- */
    var made = [];
    if (htmlIds.indexOf('legal') >= 0 && allHtml) {
      var third = [];
      try {
        var hs = scanHosts(allHtml);
        ['script', 'style', 'img', 'frame'].forEach(function (k) {
          hs[k].forEach(function (o) { var h = o.replace(/^https?:\/\//, ''); if (third.indexOf(h) < 0 && h !== host) third.push(h); });
        });
      } catch (e) {}
      third = third.slice(0, 12);
      if (!hasPrivacy) {
        files.push({
          name: 'privacy.html', path: '/privacy.html', mime: 'text/html',
          content: privacyPage({ host: host, lang: siteLang, today: today, thirdHosts: third }),
          note: uiLang === 'ar' ? 'صفحة كاملة جاهزة. راجع الأجزاء المعلّمة بالأصفر واملأها.' : 'A whole page, ready. Review and fill the parts marked in yellow.'
        });
        made.push('privacy.html'); mark('legal', 'privacy.html');
      }
      if (!hasTerms) {
        files.push({
          name: 'terms.html', path: '/terms.html', mime: 'text/html',
          content: termsPage({ host: host, lang: siteLang, today: today }),
          note: uiLang === 'ar' ? 'صفحة كاملة جاهزة. راجع الأجزاء المعلّمة بالأصفر واملأها.' : 'A whole page, ready. Review and fill the parts marked in yellow.'
        });
        made.push('terms.html'); mark('legal', 'terms.html');
      }
    }

    /* ---- the files that belong to the whole site ---- */
    var hdr = [];
    headerIds.forEach(function (id) {
      if (!headersOk) { manual.push({ id: id, title: id, text: BLOCKED_HOST_TEXT[uiLang === 'ar' ? 0 : 1] }); return; }
      hdr.push(HEADER_LINES[id](ctx));
      mark(id, '_headers');
    });
    if (hdr.length) {
      files.push({
        name: '_headers', path: '/_headers', mime: 'text/plain',
        content: '/*\n' + hdr.map(function (l) { return '  ' + l; }).join('\n') + '\n',
        note: uiLang === 'ar' ? 'يعمل على Cloudflare Pages وNetlify، ويُرفع مع ملفات الموقع في الجذر. على استضافة أخرى أضف الأسطر نفسها في إعداداتها.' : 'Works on Cloudflare Pages and Netlify, uploaded at the site root with the other files. On another host, add the same lines in its settings.'
      });
    }
    redirIds.forEach(function (id) {
      if (!headersOk) { manual.push({ id: id, title: id, text: BLOCKED_HOST_TEXT[uiLang === 'ar' ? 0 : 1] }); return; }
      files.push({
        name: '_redirects', path: '/_redirects', mime: 'text/plain',
        content: 'http://' + host + '/*  https://' + host + '/:splat  301!\n',
        note: uiLang === 'ar' ? 'يعمل على Cloudflare Pages وNetlify. على استضافة أخرى أضف التحويل من إعداداتها.' : 'Works on Cloudflare Pages and Netlify. On another host, set the redirect in its settings.'
      });
      mark(id, '_redirects');
    });
    fileIds.forEach(function (id) {
      files.push({
        name: 'security.txt', path: '/.well-known/security.txt', mime: 'text/plain',
        content: securityTxt(host, today),
        note: uiLang === 'ar' ? 'ضعه في مجلد .well-known في جذر الموقع، واستبدل CHANGE-ME@example.com ببريدك.' : 'Put it in the .well-known folder at the site root, and replace CHANGE-ME@example.com with your email.'
      });
      mark(id, 'security.txt');
    });

    /* ---- the two lists the page shows ---- */
    var fixed = [];
    checks.forEach(function (c) {
      if (!touched[c.id]) return;
      var text = c.id === 'legal' ? legalText(made, uiLang) : (DONE[c.id] ? DONE[c.id][uiLang === 'ar' ? 0 : 1] : c.id);
      fixed.push({ id: c.id, text: text, files: touched[c.id].files });
    });
    if (touched.legal && !checks.some(function (c) { return c.id === 'legal'; })) {
      fixed.push({ id: 'legal', text: legalText(made, uiLang), files: touched.legal.files });
    }
    /* the primary page gets a reason for every ticked issue it did not change itself */
    htmlIds.forEach(function (id) {
      if (changedAny[id]) return;
      if (skipped.some(function (s) { return s.id === id; })) return;
      skipped.push({ id: id, reason: 'already' });
    });
    /* everything that needs the site owner, ticked or not */
    checks.forEach(function (c) {
      if (c.status !== 'fail' && c.status !== 'warn') return;
      if (want[c.id]) return;
      if (MANUAL[c.id]) manual.push({ id: c.id, title: c.id, text: MANUAL_TEXT[c.id][uiLang === 'ar' ? 0 : 1] });
    });
    /* ticked issues that live on the server */
    checks.forEach(function (c) {
      if (!want[c.id] || !MANUAL[c.id]) return;
      if (c.status !== 'fail' && c.status !== 'warn') return;
      manual.push({ id: c.id, title: c.id, text: MANUAL_TEXT[c.id][uiLang === 'ar' ? 0 : 1] });
    });

    return {
      host: host, lang: uiLang, siteLang: siteLang, brand: brand,
      files: files, fixed: fixed, manual: manual, skipped: skipped,
      pages: pageOut,
      truncated: !!(opts.truncated || primary.truncated)
    };
  }

  return {
    build: build, hostBrand: hostBrand, detectLang: detectLang, pageFile: pageFile,
    buildCsp: buildCsp, scanHosts: scanHosts, textOf: textOf, clip: clip, hasTitle: hasTitle,
    IN_HTML: IN_HTML, IN_HEADERS: IN_HEADERS, IN_REDIRECTS: IN_REDIRECTS, IN_FILE: IN_FILE, MANUAL: MANUAL
  };
});
