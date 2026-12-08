/* Toggles, second batch: seven where the switch argues before it commits. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'toggle-slide', cat: 'toggle', accent: 'teal', form: 'pill',
  ar: 'مفتاح يُسحب لا يُنقر', en: 'A switch you slide, not tap',
  ar_note: 'المقبض لا يتحرك بنقرة، بل يُسحب إلى الطرف الآخر. الإعداد الذي يغيّر شيئًا كبيرًا لا يُقلب بلمسة عابرة.',
  en_note: 'The knob does not move on a tap; it is dragged to the other end. A setting that changes something large is not flipped by a stray touch.',
  tags: 'slide drag switch knob confirm',
  keys_ar: 'Enter يقلب، والأسهم تسحب المقبض.',
  keys_en: 'Enter flips it, and the arrow keys drag the knob.',
  build: function(stage){
    var el = mk('<div class="dsl"><div class="dsl-w"><span class="dsl-h" role="switch" aria-checked="false" tabindex="0" aria-label="' + TA('الوضع الليلي', 'Dark mode') + '"><span class="dsl-k"></span></span><span class="dsl-l"></span></div><span class="dsl-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dsl-h'), k = q(el,'.dsl-k'), l = q(el,'.dsl-l'), s = q(el,'.dsl-s');
    var on1 = false, drag = false, x0 = 0, w = 0, p = 0, rtl = false;
    function paint(){ say(l, on1 ? 'مفعّل' : 'متوقف', on1 ? 'On' : 'Off'); h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    function pos(v){ p = Math.max(0, Math.min(1, v)); k.style.transform = 'translateX(' + (rtl ? -1 : 1) * p * (w - 22) + 'px)'; }
    function measure(){ rtl = getComputedStyle(el).direction === 'rtl'; w = h.offsetWidth; pos(on1 ? 1 : 0); }
    paint(); measure(); setTimeout(measure, 60);
    on(k,'pointerdown',function(e){ drag = true; x0 = e.clientX; k.setPointerCapture(e.pointerId); });
    on(k,'pointermove',function(e){ if (!drag) return; var d = (e.clientX - x0) * (rtl ? -1 : 1); pos((on1 ? 0 : 0) + d / Math.max(1, w - 22)); });
    on(k,'pointerup',function(){
      if (!drag) return; drag = false;
      if (p > 0.6) { on1 = !on1; paint(); say(s, on1 ? 'فُتح بالسحب.' : 'أُغلق بالسحب.', on1 ? 'Switched on by sliding.' : 'Switched off by sliding.'); }
      pos(on1 ? 1 : 0);
    });
    on(h,'click',function(){ say(s, 'اسحب المقبض، النقر وحده لا يكفي.', 'Slide the knob; a tap alone will not do it.'); });
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on1 = !on1; paint(); pos(on1?1:0); say(s, on1 ? 'فُتح.' : 'أُغلق.', on1 ? 'On.' : 'Off.'); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-three', cat: 'toggle', accent: 'graphite', form: 'square',
  ar: 'ثلاث حالات بمؤشر واحد', en: 'Three states with one indicator',
  ar_note: 'تلقائي وليس نعم أو لا. المؤشر ينتقل، والحالة المختارة تُقرأ من موضعه لا من لونه وحده.',
  en_note: 'Automatic is not yes or no. One indicator moves, and the chosen state is read from its position, not from colour alone.',
  tags: 'segmented three states auto off on',
  keys_ar: 'الأسهم تنقل الاختيار، و Enter يثبته.',
  keys_en: 'Arrows move the choice, and Enter settles it.',
  build: function(stage){
    var el = mk('<div class="dsg"><div class="dsg-g" role="radiogroup" aria-label="' + TA('التنبيهات', 'Alerts') + '"><button class="dsg-o" type="button" role="radio" aria-checked="false">' + T('إيقاف', 'Off') + '</button><button class="dsg-o" type="button" role="radio" aria-checked="true">' + T('تلقائي', 'Auto') + '</button><button class="dsg-o" type="button" role="radio" aria-checked="false">' + T('تشغيل', 'On') + '</button><span class="dsg-i" aria-hidden="true"></span></div><span class="dsg-s" role="status" aria-live="polite"></span></div>');
    var g = q(el,'.dsg-g'), ind = q(el,'.dsg-i'), s = q(el,'.dsg-s');
    var os = g.querySelectorAll('.dsg-o'), pick = 1;
    function paint(){
      Array.prototype.forEach.call(os, function(o, i){ o.setAttribute('aria-checked', i === pick ? 'true' : 'false'); });
      var o = os[pick];
      ind.style.width = o.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + (getComputedStyle(el).direction === 'rtl' ? -(o.offsetLeft) : o.offsetLeft) + 'px)';
      el.setAttribute('data-pick', String(pick));
    }
    Array.prototype.forEach.call(os, function(o, i){
      on(o,'click',function(){ pick = i; paint(); say(s, 'صار ' + o.textContent.trim() + '.', 'It is now ' + ['off','automatic','on'][i] + '.'); });
    });
    paint(); setTimeout(paint, 80);
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-delay', cat: 'toggle', accent: 'olive', form: 'frame',
  ar: 'مفتاح يعمل بعد ثلاث ثوانٍ', en: 'A switch that acts after three seconds',
  ar_note: 'القلب لا يقع فورًا: يظهر عدّ تنازلي داخل المفتاح ويمكن إلغاؤه. من غيّر رأيه في الثانية الثانية لا يحتاج إلى رجوع.',
  en_note: 'The flip does not happen at once: a countdown appears inside the switch and can be cancelled. Changing your mind in the second second costs nothing.',
  tags: 'delay countdown cancel apply pending',
  keys_ar: 'Enter يبدأ العدّ، و Enter ثانية يلغيه.',
  keys_en: 'Enter starts the count, and Enter again cancels it.',
  build: function(stage){
    var el = mk('<div class="dly"><button class="dly-b" type="button"><span class="dly-k" aria-hidden="true"></span><span class="dly-t"></span></button><span class="dly-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dly-b'), t = q(el,'.dly-t'), s = q(el,'.dly-s'), on1 = false, n = 0, iv = null;
    function paint(){ el.setAttribute('data-on', on1 ? '1' : '0'); say(t, on1 ? 'مفعّل' : 'متوقف', on1 ? 'On' : 'Off'); }
    paint();
    on(b,'click',function(){
      if (iv) { clearInterval(iv); iv = null; paint(); say(s, 'أُلغي التغيير.', 'The change was cancelled.'); return; }
      n = 3; el.setAttribute('data-wait','1');
      say(t, 'خلال ' + ar(n) + '…', 'In ' + n + '…');
      say(s, 'سيُغيّر بعد ' + ar(n) + ' ثوانٍ. اضغط للإلغاء.', 'It changes in ' + n + ' seconds. Press to cancel.');
      iv = setInterval(function(){
        n--;
        if (n > 0) { say(t, 'خلال ' + ar(n) + '…', 'In ' + n + '…'); say(s, 'سيُغيّر بعد ' + ar(n) + ' ثوانٍ. اضغط للإلغاء.', 'It changes in ' + n + ' seconds. Press to cancel.'); }
        else { clearInterval(iv); iv = null; el.removeAttribute('data-wait'); on1 = !on1; paint(); say(s, 'تغيّر الآن.', 'It changed now.'); }
      }, 1000);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-bulk', cat: 'toggle', accent: 'plum', form: 'square',
  ar: 'مفتاح يقلب مجموعة ويعدّها', en: 'A switch that flips a set and counts it',
  ar_note: 'الرأس يقول كم مفتاحًا مفعّل من خمسة، وقلبه يقلبها كلها. لا يُقلب واحد ويُترك الباقي بلا خبر.',
  en_note: 'The header says how many of five are on, and flipping it flips them all. One is never flipped while the rest go unmentioned.',
  tags: 'bulk all group count master set',
  keys_ar: 'Enter يقلب المجموعة، والعدد يُعلن.',
  keys_en: 'Enter flips the set, and the count is announced.',
  build: function(stage){
    var el = mk('<div class="dbk2"><button class="dbk2-h" type="button" aria-pressed="false"><span class="dbk2-t"></span></button><ul class="dbk2-l"></ul><span class="dbk2-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dbk2-h'), t = q(el,'.dbk2-t'), ul = q(el,'.dbk2-l'), s = q(el,'.dbk2-s');
    var names = [['البريد','Email'], ['الرسائل','Messages'], ['التقارير','Reports'], ['التنبيهات','Alerts'], ['العروض','Offers']];
    var st = [1,1,0,0,1];
    function paint(){
      var n = st.filter(Boolean).length;
      say(t, n === 5 ? 'أوقف الكل · ٥ مفعّلة' : (n === 0 ? 'شغّل الكل · لا شيء مفعّل' : 'شغّل الكل · ' + ar(n) + ' من ٥'), n === 5 ? 'Turn all off · 5 on' : 'Turn all on · ' + n + ' of 5 on');
      h.setAttribute('aria-pressed', n === 5 ? 'true' : 'false');
      ul.innerHTML = '';
      names.forEach(function(nm, i){
        var li = mk('<li><span class="dbk2-n"></span><span class="dbk2-v" aria-hidden="true"></span></li>');
        say(q(li,'.dbk2-n'), nm[0], nm[1]);
        li.setAttribute('data-on', st[i] ? '1' : '0');
        ul.appendChild(li);
      });
    }
    paint();
    on(h,'click',function(){
      var all = st.every(Boolean);
      st = st.map(function(){ return all ? 0 : 1; });
      paint();
      say(s, all ? 'أُوقفت الخمسة.' : 'شُغّلت الخمسة.', all ? 'All five were turned off.' : 'All five were turned on.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-locked', cat: 'toggle', accent: 'rose', form: 'bare',
  ar: 'مفتاح مقفل يقول لماذا', en: 'A locked switch that says why',
  ar_note: 'المفتاح لا يعمل، والسبب مكتوب بجانبه مع طريق لحلّه. القفل الذي لا يشرح نفسه يُقرأ عطلًا.',
  en_note: 'The switch does nothing, and the reason sits beside it with a way out. A lock that explains nothing reads as a fault.',
  tags: 'locked disabled reason plan upgrade',
  keys_ar: 'التركيز يظهر السبب.',
  keys_en: 'Focus reveals the reason.',
  build: function(stage){
    var el = mk('<div class="dlk2"><div class="dlk2-w"><span class="dlk2-h" role="switch" aria-checked="false" aria-disabled="true" tabindex="0" aria-label="' + TA('النسخ الاحتياطي', 'Backup') + '"><span class="dlk2-k"></span></span><span class="dlk2-l">' + T('النسخ الاحتياطي', 'Backup') + '</span></div><p class="dlk2-r"></p><span class="dlk2-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dlk2-h'), r = q(el,'.dlk2-r'), s = q(el,'.dlk2-s');
    say(r, 'متاح في الخطة الأعلى.', 'Available on the higher plan.');
    function show(){ el.setAttribute('data-r','1'); say(s, 'مقفل: متاح في الخطة الأعلى.', 'Locked: available on the higher plan.'); }
    on(h,'click',show); on(h,'focus',show);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-ask', cat: 'toggle', accent: 'vermilion', form: 'square',
  ar: 'مفتاح يسأل قبل أن يُطفأ', en: 'A switch that asks before it goes off',
  ar_note: 'التشغيل بضغطة، والإطفاء بسؤال. الفعل الذي يُفقد شيئًا يستحق سؤالًا، والفعل الذي يعيده لا يستحق.',
  en_note: 'On is one press; off asks first. The direction that loses something deserves a question, and the one that gives it back does not.',
  tags: 'confirm off ask destructive toggle asymmetric',
  keys_ar: 'Enter يسأل عند الإطفاء، و Escape يتراجع.',
  keys_en: 'Enter asks on the way off, and Escape backs out.',
  build: function(stage){
    var el = mk('<div class="dak"><div class="dak-w"><span class="dak-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('المزامنة', 'Sync') + '"><span class="dak-k"></span></span><span class="dak-l">' + T('المزامنة', 'Sync') + '</span></div><div class="dak-q" hidden><span class="dak-qt">' + T('ستتوقف المزامنة. متأكد؟', 'Syncing will stop. Are you sure?') + '</span><button class="dak-y" type="button">' + T('أوقف', 'Turn it off') + '</button><button class="dak-n" type="button">' + T('أبقها', 'Keep it on') + '</button></div><span class="dak-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dak-h'), qs = q(el,'.dak-q'), y = q(el,'.dak-y'), n = q(el,'.dak-n'), s = q(el,'.dak-s'), on1 = true;
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    paint();
    function flip(){ on1 = !on1; paint(); say(s, on1 ? 'المزامنة تعمل.' : 'أُوقفت المزامنة.', on1 ? 'Syncing is on.' : 'Syncing was turned off.'); }
    on(h,'click',function(){ if (on1) { qs.hidden = false; n.focus(); } else { flip(); } });
    on(y,'click',function(){ qs.hidden = true; flip(); });
    on(n,'click',function(){ qs.hidden = true; h.focus(); say(s, 'بقيت كما هي.', 'It stayed as it was.'); });
    on(el,'keydown',function(e){ if (e.key === 'Escape') { qs.hidden = true; h.focus(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-preview', cat: 'toggle', accent: 'olive', form: 'pill',
  ar: 'مفتاح يقول ما سيحدث قبله', en: 'A switch that says what will happen first',
  ar_note: 'قبل القلب يظهر أثر الفعل: «سيُوقف ٣ تنبيهات». القرار يُتخذ على معلومة لا على اسم المفتاح.',
  en_note: 'Before the flip it shows the effect: "this will stop 3 alerts". The decision rests on a fact rather than on the switch label.',
  tags: 'preview consequence effect before warning',
  keys_ar: 'التركيز يكشف الأثر قبل الضغط.',
  keys_en: 'Focus reveals the effect before the press.',
  build: function(stage){
    var el = mk('<div class="dpv"><div class="dpv-w"><span class="dpv-h" role="switch" aria-checked="false" tabindex="0" aria-label="' + TA('التنبيهات', 'Alerts') + '"><span class="dpv-k"></span></span><span class="dpv-l">' + T('التنبيهات', 'Alerts') + '</span></div><p class="dpv-e"></p><span class="dpv-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dpv-h'), e = q(el,'.dpv-e'), s = q(el,'.dpv-s'), on1 = false;
    say(e, 'سيُوقف ٣ تنبيهات.', 'This will stop 3 alerts.');
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0');
      say(e, on1 ? 'يُبقي ٣ تنبيهات تعمل.' : 'سيُوقف ٣ تنبيهات.', on1 ? 'This keeps 3 alerts running.' : 'This will stop 3 alerts.'); }
    paint();
    function flip(){ on1 = !on1; paint(); say(s, on1 ? 'فُتحت التنبيهات.' : 'أُوقفت التنبيهات الثلاثة.', on1 ? 'Alerts are on.' : 'The three alerts were stopped.'); }
    on(h,'click',flip);
    on(h,'keydown',function(ev){ if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } });
    on(h,'focus',function(){ el.setAttribute('data-peek','1'); });
    on(h,'blur',function(){ el.removeAttribute('data-peek'); });
    stage.appendChild(el);
  }
});
})();
