/* Buttons, fifth batch: eight where the button carries a state you did not ask for. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'btn-lang', cat: 'btn', accent: 'plum', form: 'pill',
  ar: 'زر يغيّر لغته', en: 'A button that changes its own language',
  ar_note: 'الزر يكتب نفسه بلغة القارئ ثم يتبدّل، فالضغط عليه في العربية يعطيك الفعل بالإنجليزية في المرة التالية. من يقرأ الواجهة بلغتين لا يحتاج إلى صفحة أخرى ليفهم الزر.',
  en_note: 'The button writes itself in the reader\'s language and then flips, so pressing it in Arabic gives you the same verb in English next time. Someone reading the interface in two languages does not need another page to understand one button.',
  tags: 'language switch bilingual label toggle',
  keys_ar: 'Enter يبدّل اللغة ويعلنها لقارئ الشاشة.',
  keys_en: 'Enter flips the language and announces it to a screen reader.',
  build: function(stage){
    var el = mk('<div class="dln"><button class="dln-b" type="button" lang="ar"><span class="dln-t"></span></button><span class="dln-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dln-b'), t = q(el,'.dln-t'), s = q(el,'.dln-s'), ar = document.documentElement.getAttribute('data-lang') !== 'en';
    function paint(){
      el.setAttribute('dir', ar ? 'rtl' : 'ltr');
      b.setAttribute('lang', ar ? 'ar' : 'en');
      if (ar) { t.textContent = 'إرسال الطلب'; } else { t.textContent = 'Send the request'; }
      el.setAttribute('data-en', ar ? '0' : '1');
    }
    paint();
    on(b,'click',function(){
      ar = !ar; paint();
      say(s, ar ? 'الزر الآن بالعربية.' : 'The button is now in English.', ar ? 'الزر الآن بالعربية.' : 'The button is now in English.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-timer', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر يحمل مؤقتًا داخله', en: 'A button that carries a timer inside it',
  ar_note: 'الضغط يبدأ العدّ في الزر نفسه ويحوّل كلمته إلى إيقاف، والضغطة الثانية توقف وتثبت الزمن. الزر يعرف حالته فلا يحتاج إلى شرح تحته.',
  en_note: 'Pressing starts the count inside the button and turns its word into stop; the second press stops and keeps the time. The button knows its own state, so it needs no caption under it.',
  tags: 'timer start stop elapsed state',
  keys_ar: 'Enter يبدأ ويوقف، والزمن يُعلن عند الوقوف.',
  keys_en: 'Enter starts and stops, and the time is announced when it stops.',
  build: function(stage){
    var el = mk('<div class="dtm"><button class="dtm-b" type="button"><span class="dtm-d" aria-hidden="true"></span><span class="dtm-t"></span></button><span class="dtm-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dtm-b'), t = q(el,'.dtm-t'), s = q(el,'.dtm-s'), d = q(el,'.dtm-d');
    var run = false, t0 = 0, id = null, ms = 0;
    function fmt(v){ var m = Math.floor(v/60000), sec = Math.floor(v%60000/1000); return (m<10?'0':'')+m+':'+(sec<10?'0':'')+sec; }
    function paint(){
      var v = run ? fmt(Date.now()-t0) : (ms ? fmt(ms) : '');
      if (v) { say(t, v, v); } else { say(t, 'ابدأ', 'Start'); }
    }
    paint();
    on(b,'click',function(){
      if (!run) {
        run = true; t0 = Date.now() - ms; el.setAttribute('data-run','1');
        say(s, 'يعدّ الآن.', 'Counting now.');
        id = setInterval(paint, 200);
      } else {
        run = false; ms = Date.now() - t0; clearInterval(id); id = null; el.removeAttribute('data-run');
        paint(); say(s, 'توقف عند ' + fmt(ms) + '.', 'Stopped at ' + fmt(ms) + '.');
      }
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-coupon', cat: 'btn', accent: 'olive', form: 'frame',
  ar: 'زر يستهلك نفسه', en: 'A button that uses itself up',
  ar_note: 'الضغط يستهلك القسيمة، فيصير الزر ختمًا باهتًا لا يُضغط مرة أخرى. لا شيء يخبرك أن القسيمة استُخدمت أوضح من الزر الذي لم يبق منه فعل.',
  en_note: 'Pressing spends the coupon, and the button becomes a faded stamp that cannot be pressed again. Nothing says a coupon is spent more plainly than a button with no action left in it.',
  tags: 'coupon redeem once spent disabled stamp',
  keys_ar: 'Enter يستخدم القسيمة مرة واحدة.',
  keys_en: 'Enter redeems the coupon once.',
  build: function(stage){
    var el = mk('<div class="dcp"><button class="dcp-b" type="button"><span class="dcp-t"></span></button><span class="dcp-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dcp-b'), t = q(el,'.dcp-t'), s = q(el,'.dcp-s'), used = false;
    say(t, 'استخدم القسيمة', 'Use the coupon');
    on(b,'click',function(){
      if (used) return;
      used = true; b.disabled = true; el.setAttribute('data-used','1');
      say(t, 'استُخدمت', 'Used');
      say(s, 'خُصم ٢٥٪. لا تُستخدم القسيمة مرتين.', '25% taken off. A coupon cannot be used twice.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-repeat', cat: 'btn', accent: 'teal', form: 'round',
  ar: 'زر يتسارع إذا استمررت', en: 'A button that speeds up as you hold',
  ar_note: 'الضغط الأول يضيف واحدًا، والاستمرار يكرّر الإضافة أسرع فأسرع. تعديل رقم بخمسة وعشرين نقرًا يصير ضغطة واحدة مطوّلة.',
  en_note: 'The first press adds one, and holding keeps adding, faster each step. Changing a number by twenty-five clicks becomes one longer press.',
  tags: 'repeat accelerate hold increment stepper',
  keys_ar: 'Enter يضيف واحدًا، والاستمرار يزيد السرعة.',
  keys_en: 'Enter adds one, and holding raises the speed.',
  build: function(stage){
    var el = mk('<div class="drp"><button class="drp-b" type="button"><span class="drp-m" aria-hidden="true">+</span><span class="drp-t"></span></button><span class="drp-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.drp-b'), t = q(el,'.drp-t'), s = q(el,'.drp-s'), n = 0, id = null, gap = 380;
    function paint(){ say(t, ar(n), String(n)); }
    paint();
    function bump(){ n++; paint(); if (n % 5 === 0) say(s, 'وصلت إلى ' + n + '.', 'You are at ' + n + '.'); }
    function step(){ bump(); gap = Math.max(70, gap - 40); id = setTimeout(step, gap); }
    function stop(){ if (id) { clearTimeout(id); id = null; } el.removeAttribute('data-on'); gap = 380; }
    on(b,'pointerdown',function(e){ if (e.button && e.button !== 0) return; bump(); el.setAttribute('data-on','1'); id = setTimeout(step, gap); });
    ['pointerup','pointerleave','pointercancel'].forEach(function(ev){ on(b, ev, stop); });
    on(b,'keydown',function(e){ if ((e.key === 'Enter' || e.key === ' ') && !id) { e.preventDefault(); bump(); el.setAttribute('data-on','1'); id = setTimeout(step, gap); } });
    on(b,'keyup',stop); on(b,'blur',stop);
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-locked', cat: 'btn', accent: 'rose', form: 'bare',
  ar: 'زر معطّل يشرح سبب تعطّله', en: 'A disabled button that explains itself',
  ar_note: 'الزر لا يعمل، لكنه يقبل التركيز ويقول ما ينقص قبل أن يعمل: خانة لم تُملأ. التعطيل الصامت يترك المستخدم يخمّن، وهذا لا يتركه.',
  en_note: 'The button does nothing, but it takes focus and says what is missing before it will work: a field left empty. A silent disabled button leaves the user guessing; this one does not.',
  tags: 'disabled reason focus aria-disabled explain',
  keys_ar: 'Enter لا يفعل شيئًا، والتركيز يظهر السبب.',
  keys_en: 'Enter does nothing, and focus reveals the reason.',
  build: function(stage){
    var el = mk('<div class="dlk">' +
      '<input class="dlk-i" type="text" dir="auto" autocomplete="off" aria-label="' + TA('العنوان', 'Address') + '" placeholder="' + TA('العنوان', 'Address') + '">' +
      '<button class="dlk-b" type="button" aria-disabled="true" tabindex="0"><span class="dlk-t"></span></button>' +
      '<p class="dlk-r" role="status" aria-live="polite"></p></div>');
    var b = q(el,'.dlk-b'), t = q(el,'.dlk-t'), r = q(el,'.dlk-r'), inp = q(el,'.dlk-i');
    var NEED = 6, done = 0;
    say(t, 'أكمل الشراء', 'Complete the purchase');
    function paint(){
      var n = inp.value.trim().length, ok = n >= NEED;
      b.setAttribute('aria-disabled', ok ? 'false' : 'true');
      el.setAttribute('data-ok', ok ? '1' : '0');
      say(r, ok ? 'العنوان جاهز (' + ar(n) + ' حرفًا)، والزر يعمل الآن.' : 'العنوان ' + ar(n) + ' من ' + ar(NEED) + ' أحرف، والزر معطّل حتى يكتمل.',
             ok ? 'The address is set (' + n + ' characters), and the button works now.' : 'The address has ' + n + ' of ' + NEED + ' characters, so the button stays off.');
    }
    on(inp,'input', function(){ el.setAttribute('data-r','1'); paint(); });
    on(b,'click',function(e){
      if (inp.value.trim().length < NEED){ e.preventDefault(); el.setAttribute('data-shake','1'); later(function(){ el.removeAttribute('data-shake'); }, 400); paint(); return; }
      done++;
      say(t, done === 1 ? 'تم الشراء' : 'تم الشراء · ' + ar(done), done === 1 ? 'Order placed' : 'Order placed · ' + done);
      say(r, 'تم الطلب بعنوان من ' + ar(inp.value.trim().length) + ' أحرف.', 'Ordered to an address of ' + inp.value.trim().length + ' characters.');
    });
    on(b,'focus',function(){ el.setAttribute('data-r','1'); });
    on(b,'blur',function(){ if (!inp.value) el.removeAttribute('data-r'); });
    on(el,'pointerenter',function(){ el.setAttribute('data-r','1'); });
    on(el,'pointerleave',function(){ if (!inp.value) el.removeAttribute('data-r'); });
    stage.appendChild(el);
    paint();
  }
});

piece({
  id: 'btn-move', cat: 'btn', accent: 'olive', form: 'square',
  ar: 'زر يحرّك صفّه بنفسه', en: 'A button that moves its own row',
  ar_note: 'كل صف يحمل زرًا واحدًا يقدّمه خطوة، والزر في أعلى القائمة يتعطّل وحده. الترتيب يُغيَّر من مكانه بلا سحب ولا قائمة.',
  en_note: 'Each row carries one button that moves it up a place, and the top row\'s button disables itself. Order changes in place, with no dragging and no menu.',
  tags: 'reorder move up row list sort',
  keys_ar: 'Enter يقدّم الصف، والصف الأول يتعطّل زرّه.',
  keys_en: 'Enter moves the row up, and the first row disables its own button.',
  build: function(stage){
    var el = mk('<div class="dmv"><ul class="dmv-l"></ul><span class="dmv-s" role="status" aria-live="polite"></span></div>');
    var ul = q(el,'.dmv-l'), s = q(el,'.dmv-s');
    var items = [['المقدمة','Intro'], ['الأسعار','Pricing'], ['الشروط','Terms'], ['الملحق','Appendix']];
    function paint(){
      ul.innerHTML = '';
      items.forEach(function(name, i){
        var li = mk('<li class="dmv-r"><span class="dmv-n"></span><button class="dmv-u" type="button"><span aria-hidden="true">↑</span></button></li>');
        say(q(li,'.dmv-n'), name[0], name[1]);
        var b = q(li,'.dmv-u');
        b.disabled = i === 0;
        b.setAttribute('aria-label', TA('قدّم ' + name[0], 'Move ' + name[1] + ' up'));
        on(b,'click',function(){
          if (i === 0) return;
          items.splice(i,1); items.splice(i-1,0,name); paint();
          say(s, 'انتقل ' + name[0] + ' إلى الموضع ' + i + '.', name[1] + ' moved to position ' + i + '.');
        });
        ul.appendChild(li);
      });
    }
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-total', cat: 'btn', accent: 'vermilion', form: 'pill',
  ar: 'زر يحمل مجموعه معه', en: 'A button that carries its own total',
  ar_note: 'كل ضغطة تضيف عنصرًا، والزر يعيد كتابة عدده وسعره في مكانه. المستخدم يرى ما سيدفعه قبل أن ينتقل إلى الدفع، لا بعده.',
  en_note: 'Each press adds an item, and the button rewrites its own count and price in place. You see what you will pay before you reach payment, not after.',
  tags: 'cart add total count price',
  keys_ar: 'Enter يضيف عنصرًا ويعلن المجموع.',
  keys_en: 'Enter adds an item and announces the total.',
  build: function(stage){
    var el = mk('<div class="dtl"><button class="dtl-b" type="button"><span class="dtl-t"></span></button><span class="dtl-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dtl-b'), t = q(el,'.dtl-t'), s = q(el,'.dtl-s'), n = 0, price = 45;
    function paint(){
      if (!n) say(t, 'أضف إلى الطلب', 'Add to the order');
      else say(t, 'أضف · ' + ar(n) + ' · ' + ar(n*price) + ' ج.م', 'Add · ' + n + ' · EGP ' + (n*price));
    }
    paint();
    on(b,'click',function(){ n++; paint(); el.setAttribute('data-n', n > 0 ? '1' : '0');
      say(s, n + ' في الطلب، بمجموع ' + (n*price) + ' جنيهًا.', n + ' in the order, ' + (n*price) + ' pounds in total.'); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-scroll', cat: 'btn', accent: 'graphite', form: 'round',
  ar: 'زر يعرف إلى أين يأخذك', en: 'A button that knows where it takes you',
  ar_note: 'الزر ينزل إلى آخر القائمة، وعندما يصل يقلب كلمته ويصعد بك. زر واحد يكفي بدل زرين في طرفي الشاشة.',
  en_note: 'The button goes to the end of the list, and once there it flips its word and takes you back up. One button instead of two at opposite edges of the screen.',
  tags: 'scroll jump top bottom position',
  keys_ar: 'Enter ينزل أو يصعد، والحالة تُعلن.',
  keys_en: 'Enter goes down or up, and the state is announced.',
  build: function(stage){
    var el = mk('<div class="dsc"><div class="dsc-v"><div class="dsc-i"></div><div class="dsc-i"></div><div class="dsc-i"></div><div class="dsc-i"></div><div class="dsc-i"></div><div class="dsc-i"></div><div class="dsc-i"></div></div><button class="dsc-b" type="button"><span class="dsc-t"></span></button></div>');
    [].slice.call(el.querySelectorAll('.dsc-i')).forEach(function(d,i){ say(d, ar(i+1), String(i+1)); });
    var v = q(el,'.dsc-v'), b = q(el,'.dsc-b'), t = q(el,'.dsc-t'), atEnd = false;
    say(t, 'إلى الأسفل', 'To the bottom');
    on(b,'click',function(){
      atEnd = !atEnd;
      v.scrollTo({ top: atEnd ? v.scrollHeight : 0, behavior: 'smooth' });
      say(t, atEnd ? 'إلى الأعلى' : 'إلى الأسفل', atEnd ? 'To the top' : 'To the bottom');
      el.setAttribute('data-end', atEnd ? '1' : '0');
    });
    stage.appendChild(el);
  }
});
})();
