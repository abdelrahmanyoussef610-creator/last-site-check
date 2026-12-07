/* Buttons, fourth batch: a corner button that opens its actions around itself. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function piece(o){ P.push(o); }

piece({
  id: 'btn-fab', cat: 'btn', accent: 'teal', form: 'round',
  ar: 'زر صغير يفتح أفعاله حول نفسه', en: 'A small button that opens its actions around itself',
  ar_note: 'زر واحد في زاوية اللوحة، والضغط يفتح حوله الفعلين الآخرين، ثم يعود وحده. المساحة تبقى للنص حتى تحتاجه.',
  en_note: 'One button in the corner of the panel; pressing it opens the other two around it, then it closes itself. The space stays with the text until you need the actions.',
  tags: 'fab floating action expand corner',
  keys_ar: 'Enter يفتح ويغلق، والتركيز ينتقل إلى أول فعل.',
  keys_en: 'Enter opens and closes, and focus moves to the first action.',
  build: function(stage){
    var el = mk('<div class="dfb"><button class="dfb-b" type="button" aria-expanded="false" aria-label="' + TA('أفعال', 'Actions') + '"><span class="dfb-i" aria-hidden="true"></span></button><button class="dfb-x dfb-x1" type="button" tabindex="-1"></button><button class="dfb-x dfb-x2" type="button" tabindex="-1"></button><span class="dfb-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dfb-b'), s = q(el,'.dfb-s'), xs = [q(el,'.dfb-x1'), q(el,'.dfb-x2')];
    say(xs[0], 'نسخ', 'Copy'); say(xs[1], 'مشاركة', 'Share');
    function open(v){ el.setAttribute('data-open', v ? '1' : '0'); b.setAttribute('aria-expanded', v ? 'true' : 'false');
      xs.forEach(function(x){ x.tabIndex = v ? 0 : -1; }); if (v) xs[0].focus(); }
    on(b,'click',function(){ open(el.getAttribute('data-open') !== '1'); });
    xs.forEach(function(x){ on(x,'click',function(){
      var en = document.documentElement.getAttribute('data-lang') === 'en';
      var lab = x.getAttribute(en ? 'data-en' : 'data-ar') || x.textContent;
      say(s, 'اخترت: ' + lab + '.', 'You chose: ' + lab + '.'); open(false); b.focus(); }); });
    on(el,'keydown',function(e){ if (e.key === 'Escape') { open(false); b.focus(); } });
    stage.appendChild(el);
  }
});
})();
