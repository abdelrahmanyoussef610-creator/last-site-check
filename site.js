(function(){
  'use strict';
  var root = document.documentElement;
  var btn = document.getElementById('langbtn');
  /* Only one language is on screen at a time, and only that one should be read
     aloud. The stylesheet already hides the other one; this says it to a screen
     reader in so many words, so a reader that ignores the stylesheet still
     hears one language instead of two run together. */
  function markLang(l){
    var off = l === 'en' ? '.t-ar' : '.t-en', on = l === 'en' ? '.t-en' : '.t-ar';
    var i, els = document.querySelectorAll(off);
    for (i = 0; i < els.length; i++) els[i].setAttribute('aria-hidden', 'true');
    els = document.querySelectorAll(on);
    for (i = 0; i < els.length; i++) els[i].removeAttribute('aria-hidden');
  }
  window.LSC_MARK_LANG = markLang;
  function applyLang(l){
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    root.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    markLang(l);
    if (btn) btn.textContent = l === 'ar' ? 'EN' : 'ع';
    var ttl = document.querySelector('title');
    if (ttl && ttl.dataset[l]) document.title = ttl.dataset[l];
    var md = document.querySelector('meta[name="description"]');
    if (md && md.dataset[l]) md.setAttribute('content', md.dataset[l]);
  }
  applyLang(root.getAttribute('data-lang') === 'en' ? 'en' : 'ar');
  /* content built by the deferred scripts comes after this run, so the marking
     is done once more when the page is finished */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){
    markLang(root.getAttribute('data-lang') === 'en' ? 'en' : 'ar');
  });
  else setTimeout(function(){ markLang(root.getAttribute('data-lang') === 'en' ? 'en' : 'ar'); }, 0);
  if (btn) btn.addEventListener('click', function(){
    var next = root.getAttribute('data-lang') === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('lsc_site_lang', next); } catch(e) {}
    applyLang(next);
  });
  var yr = document.getElementById('yr');
  if (yr) { try { yr.textContent = String(new Date().getFullYear()); } catch(e) {} }
})();

/* Ad slot: bottom of a content page. Off unless config.js turns it on. */
(function(){
  var CFG = window.CMS_CONFIG || {};
  var el = document.getElementById('adpage');
  if(!el || !CFG.adsEnabled || !CFG.adsClient || !CFG.adsSlotPage) return;
  el.style.display = 'block';
  el.style.minHeight = '280px';
  el.removeAttribute('aria-hidden');
  var ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.setAttribute('data-ad-client', CFG.adsClient);
  ins.setAttribute('data-ad-slot', CFG.adsSlotPage);
  ins.setAttribute('data-ad-format', 'auto');
  ins.setAttribute('data-full-width-responsive', 'true');
  el.appendChild(ins);
  var s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CFG.adsClient);
  document.head.appendChild(s);
})();
