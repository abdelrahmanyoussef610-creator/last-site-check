/* Buttons, fourth batch: three patterns where the press itself is the decision. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function piece(o){ P.push(o); }

piece({
  id: 'btn-hold', cat: 'btn', accent: 'red', form: 'square',
  ar: 'زر يحتاج إلى ضغطة مطوّلة', en: 'A button that needs a longer press',
  ar_note: 'الضغط المستمر يملأ الزر من حافته، وإن رفعت إصبعك قبل أن يكتمل يتراجع ولا يحدث شيء. الحذف لا يقع بضغطة عابرة على زر يشبه غيره.',
  en_note: 'Holding fills the button from its edge; lifting your finger before the fill completes rewinds it and nothing happens. Deletion stops happening on a stray press of a button that looks like every other one.',
  tags: 'hold confirm destructive progress press',
  keys_ar: 'اضغط Enter واستمر، والإفلات يلغي.',
  keys_en: 'Hold Enter down, and releasing cancels.',
  build: function(stage){
    var el = mk('<div class="dho"><button class="dho-b" type="button"><span class="dho-f" aria-hidden="true"></span><span class="dho-t"></span></button><span class="dho-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dho-b'), f = q(el,'.dho-f'), t = q(el,'.dho-t'), s = q(el,'.dho-s'), tm = null, done = false;
    say(t, 'احذف نهائياً', 'Delete for good');
    function start(){
      if (done) return;
      f.style.transition = 'none'; f.style.width = '0%';
      requestAnimationFrame(function(){ f.style.transition = 'width .9s linear'; f.style.width = '100%'; });
      el.setAttribute('data-hold','1');
      tm = later(function(){ done = true; el.removeAttribute('data-hold'); el.setAttribute('data-done','1');
        say(t, 'حُذف', 'Deleted'); say(s, 'تم الحذف. أعد التحميل للبدء من جديد.', 'Deleted. Reload to start again.'); }, 900);
    }
    function stop(){
      if (done) return;
      if (tm) { tm(); tm = null; }
      f.style.transition = 'width .22s ease'; f.style.width = '0%';
      el.removeAttribute('data-hold');
      say(s, 'أُلغي. لم يُحذف شيء.', 'Cancelled. Nothing was deleted.');
    }
    on(b,'pointerdown',start); on(b,'pointerup',stop); on(b,'pointerleave',stop); on(b,'pointercancel',stop);
    on(b,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!tm) start(); } });
    on(b,'keyup',stop); on(b,'blur',stop);
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-split', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر ينقسم إلى زر وقائمة', en: 'A button that splits into a button and a menu',
  ar_note: 'النصف الأول ينشر، والنصف الثاني يفتح ما يمكن أن يحدث للنشر نفسه. الفعل الشائع يبقى بضغطة واحدة، والبدائل لا تزاحمه ولا تختفي.',
  en_note: 'The first half publishes, the second half opens what can happen to the publish itself. The common action stays one press, and the alternatives neither crowd it nor hide from it.',
  tags: 'split menu caret dropdown publish',
  keys_ar: 'السهم للأسفل يفتح القائمة، و Escape يغلقها.',
  keys_en: 'Down arrow opens the menu, Escape closes it.',
  build: function(stage){
    var el = mk('<div class="dsp"><div class="dsp-g"><button class="dsp-m" type="button"><span class="dsp-t"></span></button><button class="dsp-c" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="خيارات النشر"><span class="dsp-a" aria-hidden="true"></span></button></div><ul class="dsp-l" role="menu"><li role="none"><button role="menuitem" type="button">جدولة النشر</button></li><li role="none"><button role="menuitem" type="button">نشر كمسودة</button></li><li role="none"><button role="menuitem" type="button">إلغاء النشر</button></li></ul><span class="dsp-s" role="status" aria-live="polite"></span></div>');
    var m = q(el,'.dsp-m'), c = q(el,'.dsp-c'), t = q(el,'.dsp-t'), s = q(el,'.dsp-s'), l = q(el,'.dsp-l'), n = 0;
    say(t, 'انشر', 'Publish');
    function open(v){ el.setAttribute('data-open', v ? '1' : '0'); c.setAttribute('aria-expanded', v ? 'true' : 'false'); if (v) { var first = q(l,'button'); first.focus(); } }
    on(c,'click',function(){ open(el.getAttribute('data-open') !== '1'); });
    on(m,'click',function(){ n++; say(s, 'نُشر. عدد مرات النشر: ' + n + '.', 'Published. Publish count: ' + n + '.'); });
    Array.prototype.forEach.call(l.querySelectorAll('button'), function(x){
      on(x,'click',function(){ say(s, 'اخترت: ' + x.textContent + '.', 'You chose: ' + (x.getAttribute('data-en') || x.textContent) + '.'); open(false); c.focus(); });
    });
    on(el,'keydown',function(e){ if (e.key === 'Escape') open(false); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-fab', cat: 'btn', accent: 'teal', form: 'round',
  ar: 'زر صغير يفتح أفعاله حول نفسه', en: 'A small button that opens its actions around itself',
  ar_note: 'زر واحد في زاوية اللوحة، والضغط يفتح حوله الفعلين الآخرين، ثم يعود وحده. المساحة تبقى للنص حتى تحتاجه.',
  en_note: 'One button in the corner of the panel; pressing it opens the other two around it, then it closes itself. The space stays with the text until you need the actions.',
  tags: 'fab floating action expand corner',
  keys_ar: 'Enter يفتح ويغلق، والتركيز ينتقل إلى أول فعل.',
  keys_en: 'Enter opens and closes, and focus moves to the first action.',
  build: function(stage){
    var el = mk('<div class="dfb"><button class="dfb-b" type="button" aria-expanded="false" aria-label="أفعال"><span class="dfb-i" aria-hidden="true"></span></button><button class="dfb-x dfb-x1" type="button" tabindex="-1">نسخ</button><button class="dfb-x dfb-x2" type="button" tabindex="-1">مشاركة</button><span class="dfb-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dfb-b'), s = q(el,'.dfb-s'), xs = [q(el,'.dfb-x1'), q(el,'.dfb-x2')];
    function open(v){ el.setAttribute('data-open', v ? '1' : '0'); b.setAttribute('aria-expanded', v ? 'true' : 'false');
      xs.forEach(function(x){ x.tabIndex = v ? 0 : -1; }); if (v) xs[0].focus(); }
    on(b,'click',function(){ open(el.getAttribute('data-open') !== '1'); });
    xs.forEach(function(x){ on(x,'click',function(){ say(s, 'اخترت: ' + x.textContent + '.', 'You chose: ' + x.textContent + '.'); open(false); b.focus(); }); });
    on(el,'keydown',function(e){ if (e.key === 'Escape') { open(false); b.focus(); } });
    stage.appendChild(el);
  }
});
})();
