(function(){
  'use strict';
  var root = document.documentElement;
  var btn = document.getElementById('langbtn');
  function applyLang(l){
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    root.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    if (btn) btn.textContent = l === 'ar' ? 'EN' : 'ع';
    var ttl = document.querySelector('title');
    if (ttl && ttl.dataset[l]) document.title = ttl.dataset[l];
    var md = document.querySelector('meta[name="description"]');
    if (md && md.dataset[l]) md.setAttribute('content', md.dataset[l]);
  }
  applyLang(root.getAttribute('data-lang') === 'en' ? 'en' : 'ar');
  if (btn) btn.addEventListener('click', function(){
    var next = root.getAttribute('data-lang') === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('lsc_site_lang', next); } catch(e) {}
    applyLang(next);
  });
  var yr = document.getElementById('yr');
  if (yr) { try { yr.textContent = String(new Date().getFullYear()); } catch(e) {} }
})();
