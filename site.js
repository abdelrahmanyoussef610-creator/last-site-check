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
/* Visitor counter - records country per visit, no personal data */
(function(){
  try{
    var K='lsc-device', id=localStorage.getItem(K);
    if(!id){ id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)); localStorage.setItem(K,id); }
    var body=JSON.stringify({site:'last-site-check',deviceId:id,referrer:document.referrer||'',path:location.pathname,lang:(navigator.language||'').slice(0,5)});
    var U='https://last-site-check-count.abdelrahmanyoussef610-d05.workers.dev/visit';
    if(navigator.sendBeacon){ navigator.sendBeacon(U,new Blob([body],{type:'application/json'})); }
    else { fetch(U,{method:'POST',headers:{'Content-Type':'application/json'},body:body,keepalive:true,mode:'cors'}); }
  }catch(e){}
})();
