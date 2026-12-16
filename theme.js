/* Theme: one attribute on <html>, read before the body paints, so a page never
   flashes the other room. Loaded in <head> from the same origin (script-src 'self').
   Pages that do not carry the button in their markup get it added here, so every
   page in the site has the same control in the same place. */
(function () {
  if (window.__lscTheme) return;
  window.__lscTheme = 1;
  var KEY = 'lsc-theme', root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved !== 'light' && saved !== 'dark') {
    saved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
  }
  root.setAttribute('data-theme', saved);

  function label(b, v) {
    if (!b) return;
    b.setAttribute('aria-pressed', v === 'dark' ? 'true' : 'false');
    var ar = b.querySelector('.t-ar'), en = b.querySelector('.t-en');
    if (ar) ar.textContent = v === 'dark' ? 'نهاري' : 'ليلي';
    if (en) en.textContent = v === 'dark' ? 'Light' : 'Dark';
  }
  function syncMeta() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m || !document.body) return;
    var c = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
    if (!c || c.length < 3) return;
    m.setAttribute('content', '#' + c.slice(0, 3).map(function (n) {
      n = (+n).toString(16);
      return n.length < 2 ? '0' + n : n;
    }).join(''));
  }
  function apply(v) {
    root.setAttribute('data-theme', v);
    try { localStorage.setItem(KEY, v); } catch (e) {}
    label(document.getElementById('themebtn'), v);
    syncMeta();
  }
  function build() {
    var b = document.createElement('button');
    b.className = 'themebtn';
    b.id = 'themebtn';
    b.type = 'button';
    b.setAttribute('aria-label', 'theme');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg><span class="t-ar" lang="ar">ليلي</span><span class="t-en" lang="en">Dark</span>';
    return b;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('themebtn');
    if (!b) {
      var lang = document.getElementById('langbtn');
      if (lang && lang.parentNode) {
        b = build();
        lang.parentNode.insertBefore(b, lang.nextSibling);
      }
    }
    if (!b) return;
    label(b, root.getAttribute('data-theme'));
    syncMeta();
    b.addEventListener('click', function () {
      apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  });
})();
