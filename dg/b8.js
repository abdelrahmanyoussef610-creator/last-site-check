/* Buttons, second batch: the interactions a real page needs that the first five
   did not cover. Each one does something a person would recognise from a site
   they use, and none of them is the previous one with a different word on it. */
(function(){
'use strict';
var mk = window.DGK.mk, q = window.DGK.q, on = window.DGK.on, say = window.DGK.say,
    later = window.DGK.later, TA = window.DGK.TA, T = window.DGK.T;
var P = window.DGP;
function piece(o){ P.push(o); }
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

piece({
  id: 'btn-copy', cat: 'btn', accent: 'teal', form: 'pill',
  ar: 'زر ينسخ ويقول إنه نسخ', en: 'A copy button that admits it copied',
  ar_note: 'الزر ينسخ النص المجاور له ثم يتحول إلى علامة صح وكلمة "نُسخ" لثانيتين، ويعود. النسخ يقع فعلًا في الحافظة، فإن رفض المتصفح يقول ذلك بدل أن يكذب.',
  en_note: 'The button copies the text beside it, then turns into a tick and the word "Copied" for two seconds, then returns. It really writes to the clipboard, and if the browser refuses it says so instead of pretending.',
  tags: 'copy clipboard confirmation tick feedback',
  keys_ar: 'Enter ينسخ، والنتيجة تُعلن لقارئ الشاشة.',
  keys_en: 'Enter copies; the result is announced to a screen reader.',
  build: function(stage){
    var el = mk('<div class="d-panel bcp">' +
      '<code class="bcp-v" dir="ltr">lsc_7f3a91</code>' +
      '<button class="bcp-b" type="button"><span class="bcp-i" aria-hidden="true"></span><span class="bcp-t"></span></button>' +
      '<span class="bcp-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.bcp-b'), t = q(el, '.bcp-t'), s = q(el, '.bcp-s'), v = q(el, '.bcp-v'), stop = null;
    say(t, 'نسخ', 'Copy');
    on(b, 'click', function(){
      var text = v.textContent, done = function(ok){
        el.setAttribute('data-ok', ok ? '1' : '0');
        say(t, ok ? 'نُسخ' : 'تعذّر النسخ', ok ? 'Copied' : 'Could not copy');
        say(s, ok ? 'الكود في الحافظة.' : 'المتصفح رفض الوصول إلى الحافظة.', ok ? 'The code is on your clipboard.' : 'The browser refused the clipboard.');
        if (stop) stop();
        stop = later(function(){
          el.removeAttribute('data-ok');
          say(t, 'نسخ', 'Copy');
          say(s, '', '');
        }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(false); });
      } else { done(false); }
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-magnetic', cat: 'btn', accent: 'plum', form: 'square',
  ar: 'زر ينجذب إلى المؤشر', en: 'A button that leans toward the pointer',
  ar_note: 'الزر يقيس المسافة بين المؤشر ومركزه ويتحرك بجزء منها، ثم يعود حين يخرج المؤشر. الحركة صغيرة، سبع البكسل، حتى لا يهرب الزر من يدك.',
  en_note: 'The button measures the gap between the pointer and its centre and moves by a fraction of it, then returns when the pointer leaves. The travel is small, seven pixels, so the button never runs from your hand.',
  tags: 'magnetic pointer hover spring',
  keys_ar: 'Enter ينفّذ، والحركة تُلغى لمن يطلب تقليل الحركة.',
  keys_en: 'Enter activates it; the motion is dropped for anyone who asks for reduced motion.',
  build: function(stage){
    var el = mk('<div class="d-panel bmg"><button class="bmg-b" type="button">' + T('اضغط', 'Press me') + '</button>' +
      '<span class="bmg-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.bmg-b'), s = q(el, '.bmg-s'), n = 0;
    on(el, 'pointermove', function(e){
      if (!isFinite(e.clientX)) return;
      if (window.DGK.reduce){ say(s, 'الحركة موقوفة بناءً على طلب النظام، والزر ثابت.', 'Motion is off at the system request, so the button stays put.'); return; }
      var r = b.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.style.transform = 'translate(' + (dx * 14).toFixed(1) + 'px,' + (dy * 10).toFixed(1) + 'px)';
      var px = Math.round(Math.min(7, Math.abs(dx * 14)));
      say(s, 'انزاح ' + ar(px) + ' من ' + ar(7) + ' بكسل.', 'Moved ' + px + ' of 7 pixels.');
    });
    on(el, 'pointerleave', function(){ b.style.transform = ''; say(s, 'رجع إلى مكانه، والحدّ ' + ar(7) + ' بكسل.', 'Back in place; the cap is 7 pixels.'); });
    on(b, 'click', function(){ n++; say(s, 'ضغطة ' + n, n + (n === 1 ? ' press' : ' presses')); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-work', cat: 'btn', accent: 'olive', form: 'frame',
  ar: 'زر يصبح شريط تقدّم', en: 'A button that becomes its own progress',
  ar_note: 'الضغط يبدأ عملًا يستغرق ثانيتين: الزر نفسه يمتلئ كشريط تقدّم، ثم يقول "تم" ويعود. لا مؤشر دوّار منفصل ولا نافذة انتظار، فالعمل يجري داخل الزر الذي ضغطته.',
  en_note: 'Pressing starts a two-second job: the button itself fills like a progress bar, then says "Done" and returns. No separate spinner and no waiting overlay, so the work happens inside the button you pressed.',
  tags: 'progress loading async button work done',
  keys_ar: 'Enter يبدأ، ويُعلن الحال لقارئ الشاشة عند كل مرحلة.',
  keys_en: 'Enter starts it; each stage is announced to a screen reader.',
  build: function(stage){
    var el = mk('<div class="d-panel bwk"><button class="bwk-b" type="button"><span class="bwk-f" aria-hidden="true"></span><span class="bwk-t"></span></button>' +
      '<span class="bwk-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.bwk-b'), f = q(el, '.bwk-f'), t = q(el, '.bwk-t'), s = q(el, '.bwk-s'), busy = false, tick = null, n = 0;
    say(t, 'احفظ التغييرات', 'Save changes');
    function run(){
      busy = true; el.setAttribute('data-run', '1');
      say(t, 'جارٍ الحفظ', 'Saving');
      say(s, 'بدأ الحفظ.', 'Saving started.');
      var t0 = performance.now();
      tick = setInterval(function(){
        var p = Math.min(1, (performance.now() - t0) / 2000);
        f.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        if (p >= 1){
          clearInterval(tick); tick = null;
          el.removeAttribute('data-run'); el.setAttribute('data-done', '1');
          f.style.transform = '';
          say(t, 'تم', 'Done'); n++;
          say(s, 'تم الحفظ.', 'Saved.');
          later(function(){
            el.removeAttribute('data-done'); busy = false;
            say(t, 'احفظ التغييرات', 'Save changes');
          }, 1400);
        }
      }, 40);
    }
    on(b, 'click', function(){ if (!busy) run(); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-undo', cat: 'btn', accent: 'vermilion', form: 'frame',
  ar: 'زر يمنحك خمس ثوانٍ للتراجع', en: 'A button that gives you five seconds back',
  ar_note: 'الضغط يحذف سطرًا ويضع مكانه شريطًا يقول "تراجع" مع عدّاد ينقص. الضغط في الوقت يرجّع السطر، والانتهاء يثبّت الحذف. الحذف الحقيقي لا يقع قبل انتهاء العدّاد.',
  en_note: 'Pressing removes a line and puts an undo strip in its place with a countdown. Pressing in time brings the line back; letting it run out makes the delete final. The real delete does not happen until the countdown ends.',
  tags: 'undo countdown destructive defer delete',
  keys_ar: 'Enter يحذف، ثم Enter على "تراجع" يرجّع السطر.',
  keys_en: 'Enter deletes, then Enter on "Undo" restores the line.',
  build: function(stage){
    var el = mk('<div class="d-panel bun">' +
      '<ul class="bun-l"><li>' + T('تقرير-مارس.pdf','march-report.pdf') + '</li><li class="bun-x">' + T('مسودة-قديمة.pdf','old-draft.pdf') + '</li><li>' + T('صور-المعرض.zip','gallery-photos.zip') + '</li></ul>' +
      '<div class="bun-bar" hidden><span class="bun-c"></span><button class="bun-u" type="button"></button></div>' +
      '<button class="bun-d" type="button"></button></div>');
    var list = q(el, '.bun-l'), bar = q(el, '.bun-bar'), cd = q(el, '.bun-c'), u = q(el, '.bun-u'),
        d = q(el, '.bun-d'), row = q(el, '.bun-x'), left = 0, tick = null;
    say(u, 'تراجع', 'Undo'); say(d, 'احذف مسودة-قديمة.pdf', 'Delete old-draft.pdf');
    function start(){
      left = 5; row.setAttribute('hidden', ''); bar.removeAttribute('hidden'); d.setAttribute('hidden', '');
      say(cd, left + ' ث', left + 's');
      tick = setInterval(function(){
        left--; say(cd, left + ' ث', left + 's');
        if (left <= 0){ stop(); el.setAttribute('data-gone', '1'); bar.setAttribute('hidden', ''); say(d, 'حُذف', 'Deleted'); d.removeAttribute('hidden'); }
      }, 1000);
    }
    function stop(){ if (tick){ clearInterval(tick); tick = null; } }
    on(u, 'click', function(){
      stop(); row.removeAttribute('hidden'); bar.setAttribute('hidden', '');
      el.removeAttribute('data-gone'); d.removeAttribute('hidden');
    });
    on(d, 'click', function(){ if (!el.hasAttribute('data-gone')) start(); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-reveal', cat: 'btn', accent: 'graphite', form: 'bare',
  ar: 'زر أيقونة يقول اسمه عند الحاجة', en: 'An icon button that says its name when it matters',
  ar_note: 'الزر أيقونة وحدها حتى تقترب منه أو تركّز عليه بالمفتاح، فيتّسع ويظهر اسمه. المساحة التي يشغلها الاسم محفوظة سلفًا، فلا يقفز ما حوله حين يظهر.',
  en_note: 'The button is an icon until you come near it or focus it with the keyboard, then it widens and its name appears. The space the name takes is reserved in advance, so nothing around it jumps when it shows.',
  tags: 'icon label expand hover focus reserved space',
  keys_ar: 'Tab يوصلك إليه فيظهر اسمه، وEnter ينفّذ.',
  keys_en: 'Tab reaches it and reveals the name; Enter activates.',
  build: function(stage){
    var el = mk('<div class="d-panel brv"><span class="brv-w"><button class="brv-b" type="button">' +
      '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h11"/><path d="M11 8l4 4-4 4"/><path d="M20 5v14"/></svg>' +
      '<span class="brv-t"></span></button></span><span class="brv-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.brv-b'), t = q(el, '.brv-t'), s = q(el, '.brv-s');
    say(t, 'نزّل الملف', 'Download'); b.setAttribute('aria-label', TA('نزّل الملف', 'Download'));
    function report(isOpen){
      el.setAttribute('data-open', isOpen ? '1' : '0');
      var t0 = b.style.transition; b.style.transition = 'none';
      var w = Math.round(b.getBoundingClientRect().width);
      b.style.transition = t0;
      say(s, isOpen ? 'الاسم ظاهر، والزر ' + ar(w) + ' بكسل.' : 'الأيقونة وحدها، والزر ' + ar(w) + ' بكسل.',
             isOpen ? 'The name is showing, and the button is ' + w + ' pixels.' : 'The icon alone, and the button is ' + w + ' pixels.');
    }
    on(b, 'pointerenter', function(){ report(true); });
    on(b, 'focus', function(){ report(true); });
    on(b, 'pointerleave', function(){ report(false); });
    on(b, 'blur', function(){ report(false); });
    on(b, 'click', function(){ say(s, 'بدأ التنزيل.', 'Download started.'); });
    stage.appendChild(el);
    report(false);
  }
});

piece({
  id: 'btn-gate', cat: 'btn', accent: 'rose', form: 'square',
  ar: 'زر لا يعمل قبل موافقتك', en: 'A button that waits for your consent',
  ar_note: 'الزر معطّل حتى تضع علامة في المربع فوقه، وعندها يصبح قابلًا للضغط مع تغيّر واضح في الشكل. الضغط عليه قبل ذلك لا يفعل شيئًا، والسبب مكتوب تحته لا مخفيًا في تلميح.',
  en_note: 'The button is disabled until you tick the box above it, and then it becomes pressable with a clear change in its look. Pressing it before that does nothing, and the reason is written under it rather than hidden in a tooltip.',
  tags: 'disabled gate consent checkbox enable condition',
  keys_ar: 'المربع يقبل المسافة، والزر يتبع حاله.',
  keys_en: 'The checkbox takes Space, and the button follows its state.',
  build: function(stage){
    var el = mk('<div class="d-panel bgt">' +
      '<label class="bgt-l"><input class="bgt-c" type="checkbox"><span></span></label>' +
      '<button class="bgt-b" type="button" disabled></button>' +
      '<span class="bgt-s"></span></div>');
    var c = q(el, '.bgt-c'), b = q(el, '.bgt-b'), s = q(el, '.bgt-s'), lbl = q(el, '.bgt-l span');
    say(lbl, 'أوافق على حذف الحساب نهائيًا', 'I agree to delete the account for good');
    say(b, 'احذف الحساب', 'Delete the account');
    function paint(){
      b.disabled = !c.checked;
      el.setAttribute('data-ok', c.checked ? '1' : '0');
      say(s, c.checked ? 'يمكنك المتابعة الآن.' : 'لن يعمل الزر قبل الموافقة.', c.checked ? 'You can go ahead now.' : 'The button stays off until you agree.');
    }
    on(c, 'change', paint); paint();
    stage.appendChild(el);
  }
});
})();
