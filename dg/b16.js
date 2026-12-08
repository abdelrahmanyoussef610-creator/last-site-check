/* Fields, fourth batch: seven where the field keeps something for you. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'field-latin', cat: 'field', accent: 'plum', form: 'square',
  ar: 'حقل يكتب اسمك بحروف لاتينية', en: 'A field that spells your name in Latin letters',
  ar_note: 'تكتب الاسم بالعربية فيظهر تهجئته اللاتينية تحته، جاهزة للجواز أو الحجز. لا ترجمة آلية، بل حروف مقابل حروف.',
  en_note: 'You type the name in Arabic and its Latin spelling appears underneath, ready for a passport or a booking. Not a translation: letters mapped to letters.',
  tags: 'transliterate arabic latin name passport',
  keys_ar: 'الكتابة تحدّث التهجئة.',
  keys_en: 'Typing updates the spelling.',
  build: function(stage){
    var el = mk('<div class="dlt"><label class="dlt-w"><input class="dlt-i" type="text" aria-label="' + TA('الاسم بالعربية', 'Name in Arabic') + '" value="عبدالرحمن يوسف"></label><span class="dlt-v" dir="ltr"></span><span class="dlt-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dlt-i'), v = q(el,'.dlt-v'), s = q(el,'.dlt-s');
    var map = {'ا':'a','أ':'a','إ':'i','آ':'aa','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ى':'a','ة':'a','ء':"'",'ئ':'e','ؤ':'o','ً':'an','ٌ':'un','ٍ':'in','َ':'a','ُ':'u','ِ':'i','ّ':'','ْ':''};
    function paint(){
      var out = i.value.split('').map(function(ch){ return map[ch] !== undefined ? map[ch] : ch; }).join('');
      out = out.replace(/\s+/g,' ').trim();
      v.textContent = out ? out.charAt(0).toUpperCase() + out.slice(1) : '…';
      say(s, out ? 'التهجئة اللاتينية كما ستُكتب في المستند.' : 'اكتب الاسم.', out ? 'The Latin spelling as it will appear on the document.' : 'Type the name.');
    }
    paint();
    on(i,'input',paint);
    stage.appendChild(el);
  }
});

piece({
  id: 'field-match', cat: 'field', accent: 'teal', form: 'frame',
  ar: 'حقلان يقولان إن كانا متطابقين', en: 'Two fields that say whether they agree',
  ar_note: 'تأكيد كلمة المرور لا يحتاج رسالة بعد الإرسال: الحقل الثاني يقول أثناء الكتابة إن كان يطابق الأول.',
  en_note: 'Confirming a password needs no message after submit: the second field says while you type whether it matches the first.',
  tags: 'match confirm password repeat agree',
  keys_ar: 'الكتابة تُقارن مباشرة.',
  keys_en: 'Typing compares at once.',
  build: function(stage){
    var el = mk('<div class="dmt"><label class="dmt-w"><input class="dmt-i" type="password" aria-label="' + TA('كلمة المرور', 'Password') + '" autocomplete="new-password"></label><label class="dmt-w"><input class="dmt-i2" type="password" aria-label="' + TA('تأكيد كلمة المرور', 'Confirm password') + '" autocomplete="new-password"></label><span class="dmt-s" role="status" aria-live="polite"></span></div>');
    var a = q(el,'.dmt-i'), b = q(el,'.dmt-i2'), s = q(el,'.dmt-s');
    function paint(){
      if (!b.value) { el.removeAttribute('data-st'); say(s, '', ''); return; }
      var ok = a.value === b.value;
      el.setAttribute('data-st', ok ? 'ok' : 'no');
      say(s, ok ? 'متطابقتان.' : 'لا تتطابقان بعد.', ok ? 'They match.' : 'They do not match yet.');
    }
    on(a,'input',paint); on(b,'input',paint);
        say(s, 'لا شيء للمقارنة بعد، ويقولان أثناء الكتابة.', 'Nothing to compare yet; they say it as you type.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-draft', cat: 'field', accent: 'olive', form: 'square',
  ar: 'حقل يستعيد ما كتبته بعد الإغلاق', en: 'A field that brings back what you wrote after closing',
  ar_note: 'يحفظ النص على الجهاز أثناء الكتابة، ويستعيده عند العودة ويقول إنه استعادة. لا يضيع نصف ساعة من الكتابة بإغلاق تبويب.',
  en_note: 'It keeps the text on the device as you write, brings it back when you return, and says it is a restore. Half an hour of writing is not lost to a closed tab.',
  tags: 'draft restore local save reload recover',
  keys_ar: 'الكتابة تحفظ، والعودة تستعيد.',
  keys_en: 'Typing saves, and returning restores.',
  build: function(stage){
    var el = mk('<div class="ddr2"><label class="ddr2-w"><textarea class="ddr2-i" rows="3" aria-label="' + TA('مسودة', 'Draft') + '"></textarea></label><span class="ddr2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.ddr2-i'), s = q(el,'.ddr2-s'), key = 'dgp-draft-demo', t = null;
    try { var saved = localStorage.getItem(key); if (saved) { i.value = saved; el.setAttribute('data-back','1'); say(s, 'استُعيدت مسودتك السابقة.', 'Your earlier draft was restored.'); } } catch(e){}
    on(i,'input',function(){
      if (t) clearTimeout(t);
      t = setTimeout(function(){
        try { localStorage.setItem(key, i.value); } catch(e){}
        el.setAttribute('data-saved','1');
        say(s, 'حُفظت المسودة على جهازك.', 'The draft was saved on your device.');
      }, 500);
    });
        if (el.getAttribute('data-back') !== '1') say(s, 'لم يُحفظ شيء بعد؛ ما تكتبه يُحفظ على جهازك.', 'Nothing saved yet; what you type is kept on your device.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-float', cat: 'field', accent: 'graphite', form: 'bare',
  ar: 'عنوان يصعد عندما يمتلئ الحقل', en: 'A label that rises when the field fills',
  ar_note: 'العنوان يقف داخل الحقل وهو فارغ، ويصعد إلى حافته عند أول حرف. المساحة لا تُهدر بسطر عنوان دائم.',
  en_note: 'The label sits inside the field while it is empty and rises to its edge at the first character. No space is spent on a permanent label line.',
  tags: 'floating label placeholder rise focus',
  keys_ar: 'التركيز أو الكتابة يصعدان بالعنوان.',
  keys_en: 'Focus or typing raises the label.',
  build: function(stage){
    var el = mk('<div class="dfl3"><label class="dfl3-w"><input class="dfl3-i" type="text" aria-label="' + TA('البريد الإلكتروني', 'Email address') + '" placeholder=" "><span class="dfl3-l">' + T('البريد الإلكتروني', 'Email address') + '</span></label><span class="dfl3-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfl3-i'), s = q(el,'.dfl3-s');
    on(i,'focus',function(){ el.setAttribute('data-up','1'); });
    on(i,'blur',function(){ if (!i.value) el.removeAttribute('data-up'); else say(s, 'العنوان بقي في مكانه لأن الحقل ممتلئ.', 'The label stayed up because the field has content.'); });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-hold-reveal', cat: 'field', accent: 'rose', form: 'square',
  ar: 'قيمة مخفيّة تُكشف بالاستمرار', en: 'A hidden value that shows while you hold',
  ar_note: 'الرقم يظهر منقّطًا، والضغط المستمر يكشفه ما دام إصبعك عليه ثم يعود. لا زر يُنسى في وضع الكشف.',
  en_note: 'The number shows as dots, and holding reveals it for as long as your finger is down, then it hides again. No toggle left forgotten in the shown position.',
  tags: 'mask reveal hold hidden digits privacy',
  keys_ar: 'Enter يكشف، ورفعه يخفي.',
  keys_en: 'Enter reveals, and releasing hides it.',
  build: function(stage){
    var el = mk('<div class="dhr"><div class="dhr-w"><span class="dhr-v" dir="ltr"></span><button class="dhr-b" type="button" aria-label="' + TA('اكشف بالاستمرار', 'Hold to reveal') + '"><span class="dhr-i" aria-hidden="true"></span></button></div><span class="dhr-s" role="status" aria-live="polite"></span></div>');
    var v = q(el,'.dhr-v'), b = q(el,'.dhr-b'), s = q(el,'.dhr-s');
    var real = '4521 8890 3341', dots = '•••• •••• ••••';
    v.textContent = dots;
    function show(){ el.setAttribute('data-on','1'); v.textContent = real; say(s, 'مكشوف ما دمت ضاغطًا.', 'Shown while you hold.'); }
    function hide(){ el.removeAttribute('data-on'); v.textContent = dots; say(s, 'أُخفي.', 'Hidden again.'); }
    on(b,'pointerdown',show); on(b,'pointerup',hide); on(b,'pointerleave',hide); on(b,'pointercancel',hide);
    on(b,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    on(b,'keyup',hide); on(b,'blur',hide);
    stage.appendChild(el);
  }
});

piece({
  id: 'field-range', cat: 'field', accent: 'vermilion', form: 'frame',
  ar: 'حقلان يحفظان الترتيب بينهما', en: 'Two fields that keep their order',
  ar_note: 'لو كتبت الأكبر في خانة الأصغر، يبدّل الحقلان قيمتيهما ويقول إنه فعل. المدى لا يصل معكوسًا إلى البحث.',
  en_note: 'Type the larger number in the smaller box and the two swap values and say they did. The range never reaches the search inverted.',
  tags: 'min max range order swap numbers',
  keys_ar: 'الخروج من الحقل يرتّب القيمتين.',
  keys_en: 'Leaving the field orders the two values.',
  build: function(stage){
    var el = mk('<div class="drg"><label class="drg-w"><span class="drg-l">' + T('من', 'From') + '</span><input class="drg-a" type="text" inputmode="numeric" dir="ltr" aria-label="' + TA('من', 'From') + '"></label><label class="drg-w"><span class="drg-l">' + T('إلى', 'To') + '</span><input class="drg-b" type="text" inputmode="numeric" dir="ltr" aria-label="' + TA('إلى', 'To') + '"></label><span class="drg-s" role="status" aria-live="polite"></span></div>');
    var a = q(el,'.drg-a'), b = q(el,'.drg-b'), s = q(el,'.drg-s');
    function check(){
      var x = parseFloat(a.value), y = parseFloat(b.value);
      if (isNaN(x) || isNaN(y)) { say(s, '', ''); return; }
      if (x > y) {
        a.value = String(y); b.value = String(x);
        el.setAttribute('data-swap','1');
        say(s, 'القيمتان تبدّلتا ليصحّ المدى.', 'The two values were swapped so the range is valid.');
        later(function(){ el.removeAttribute('data-swap'); }, 900);
      } else { el.removeAttribute('data-swap'); say(s, 'المدى صحيح.', 'The range is valid.'); }
    }
    on(a,'blur',check); on(b,'blur',check);
    stage.appendChild(el);
  }
});

piece({
  id: 'field-mention', cat: 'field', accent: 'olive', form: 'square',
  ar: 'حقل ينادي زميلًا بعلامة', en: 'A field that calls a colleague with a sign',
  ar_note: 'كتابة @ تفتح ثلاثة أسماء، والاختيار يكتب الاسم كاملًا ويُعلن. لا يُترك القارئ يخمّن كيف يُكتب اسم زميله.',
  en_note: 'Typing @ opens three names, and choosing writes the full name and announces it. Nobody is left guessing how a colleague spells their name.',
  tags: 'mention at names insert suggestion',
  keys_ar: 'Enter يختار أول اسم في القائمة.',
  keys_en: 'Enter picks the first name in the list.',
  build: function(stage){
    var el = mk('<div class="dmn2"><label class="dmn2-w"><textarea class="dmn2-i" rows="2" aria-label="' + TA('تعليق', 'Comment') + '" placeholder="اكتب @ لتنادي زميلًا"></textarea></label><ul class="dmn2-l" role="listbox" hidden></ul><span class="dmn2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dmn2-i'), l = q(el,'.dmn2-l'), s = q(el,'.dmn2-s');
    var names = ['سارة منصور','أحمد فتحي','ليلى حسن'];
    function open(v){
      if (!v) { l.hidden = true; return; }
      l.innerHTML = '';
      names.forEach(function(nm){
        var li = mk('<li role="option" tabindex="0"><span></span></li>');
        say(q(li,'span'), nm, nm);
        on(li,'click',function(){ pick(nm); });
        on(li,'keydown',function(e){ if (e.key === 'Enter') pick(nm); });
        l.appendChild(li);
      });
      l.hidden = false;
    }
    function pick(nm){
      i.value = i.value.replace(/@[^@]*$/, '@' + nm + ' ');
      l.hidden = true; i.focus();
      say(s, 'أُضيف ' + nm + '.', nm + ' was added.');
    }
    on(i,'input',function(){ open(/@[^@]*$/.test(i.value)); });
    on(i,'keydown',function(e){ if (e.key === 'Enter' && !l.hidden) { e.preventDefault(); pick(names[0]); } });
        say(s, 'اكتب @ لتنادي زميلًا من ثلاثة.', 'Type @ to call a colleague from three names.');
stage.appendChild(el);
  }
});
})();
