/* Theme: one attribute on <html>, read before the body paints, so a page never
   flashes the other room. Loaded in <head> from the same origin (script-src 'self'). */
(function () {
  var KEY = 'lsc-theme', root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved !== 'light' && saved !== 'dark') {
    saved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
  }
  root.setAttribute('data-theme', saved);
  function apply(v) {
    root.setAttribute('data-theme', v);
    try { localStorage.setItem(KEY, v); } catch (e) {}
    var b = document.getElementById('themebtn');
    if (b) {
      b.setAttribute('aria-pressed', v === 'dark' ? 'true' : 'false');
      var ar = b.querySelector('.t-ar'), en = b.querySelector('.t-en');
      if (ar) ar.textContent = v === 'dark' ? 'نهاري' : 'ليلي';
      if (en) en.textContent = v === 'dark' ? 'Light' : 'Dark';
    }
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', v === 'dark' ? '#121110' : '#F6F2EA');
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('themebtn');
    if (!b) return;
    b.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
    var ar = b.querySelector('.t-ar'), en = b.querySelector('.t-en');
    if (ar) ar.textContent = root.getAttribute('data-theme') === 'dark' ? 'نهاري' : 'ليلي';
    if (en) en.textContent = root.getAttribute('data-theme') === 'dark' ? 'Light' : 'Dark';
    b.addEventListener('click', function () {
      apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  });
})();
