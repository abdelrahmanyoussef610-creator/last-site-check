/* Buttons, third batch: three more, each about a different kind of consequence. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'btn-next', cat: 'btn', accent: 'teal', form: 'bare',
  ar: 'زر يدفعك إلى الأمام', en: 'A button that pushes you forward',
  ar_note: 'السهم يخرج من حافة الزر ويدخل سهم ثانٍ مكانه عند المرور أو التركيز، فيبدو أن الزر يتحرك بلا أن يتحرك. الضغط ينقل إلى الخطوة التالية ويعدّها.',
  en_note: 'On hover or focus the arrow leaves the edge and a second one enters behind it, so the button seems to move without moving. Pressing advances a step and counts it.',
  tags: 'arrow next hover slide direction',
  keys_ar: 'Enter ينتقل خطوة، والتركيز يظهر الحركة نفسها.',
  keys_en: 'Enter advances a step, and focus shows the same motion.',
  build: function(stage){
    var el = mk('<div class="dnx"><button class="dnx-b" type="button"><span class="dnx-t"></span>' +
      '<span class="dnx-a" aria-hidden="true"><svg viewBox="0 0 20 12" width="20" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h17"/><path d="M12 1l5 5-5 5"/></svg><svg viewBox="0 0 20 12" width="20" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h17"/><path d="M12 1l5 5-5 5"/></svg></span></button><span class="dnx-s" role="status" aria-live="polite"></span></div>');
    var t = q(el, '.dnx-t'), s = q(el, '.dnx-s'), n = 1;
    say(t, 'الخطوة ' + ar(n), 'Step ' + n);
    on(q(el, '.dnx-b'), 'click', function(){ n = n >= 4 ? 1 : n + 1; say(t, 'الخطوة ' + ar(n), 'Step ' + n); say(s, 'أنت في الخطوة ' + ar(n) + ' من ٤.', 'You are on step ' + n + ' of 4.'); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-cooldown', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر يمنعك من تكرار نفسه', en: 'A button that refuses to be pressed twice',
  ar_note: 'الضغط يرسل الطلب ثم يقفل الزر عشر ثوانٍ، وحلقة رقيقة حوله تنقص حتى يسمح بالضغط من جديد. القفل يمنع الطلب المكرّر الذي يحدث عادة من ضغط سريع مرتين.',
  en_note: 'Pressing sends the request and then locks the button for ten seconds, with a thin ring around it counting down until it opens again. The lock exists because a fast double press is how duplicate requests usually happen.',
  tags: 'cooldown rate limit lock countdown ring',
  keys_ar: 'Enter يرسل، ويُعلن القفل لقارئ الشاشة.',
  keys_en: 'Enter sends, and the lock is announced to a screen reader.',
  build: function(stage){
    var el = mk('<div class="dcd"><button class="dcd-b" type="button"><span class="dcd-r" aria-hidden="true"></span><span class="dcd-t"></span></button>' +
      '<span class="dcd-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.dcd-b'), r = q(el, '.dcd-r'), t = q(el, '.dcd-t'), s = q(el, '.dcd-s'), left = 0, tick = null;
    say(t, 'أرسل الطلب', 'Send the request');
    function run(){
      left = 10; b.disabled = true; el.setAttribute('data-lock', '1');
      say(s, 'أُرسل الطلب. الزر مقفل عشر ثوانٍ.', 'Request sent. The button is locked for ten seconds.');
      tick = setInterval(function(){
        left--;
        r.style.setProperty('--p', String(Math.round((10 - left) / 10 * 100)));
        say(t, left + ' ث', left + 's');
        if (left <= 0){
          clearInterval(tick); tick = null;
          el.removeAttribute('data-lock'); b.disabled = false;
          r.style.setProperty('--p', '0');
          say(t, 'أرسل الطلب', 'Send the request');
          say(s, 'يمكنك الإرسال من جديد.', 'You can send again.');
        }
      }, 1000);
    }
    on(b, 'click', function(){ if (!b.disabled) run(); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-keys', cat: 'btn', accent: 'plum', form: 'pill',
  ar: 'زر يعلن اختصاره', en: 'A button that shows its shortcut',
  ar_note: 'حين تضغط Alt يظهر اختصار الزر على حافته، فتعرفه قبل أن تحتاجه. الضغط ينفّذ، والاختصار نفسه يعمل من لوحة المفاتيح في الصفحة.',
  en_note: 'Holding Alt shows the shortcut on the button’s edge, so you learn it before you need it. The button runs, and the shortcut itself works from the keyboard.',
  tags: 'shortcut key hint alt discoverability',
  keys_ar: 'Alt يكشف الاختصار، وEnter ينفّذ.',
  keys_en: 'Alt reveals the shortcut; Enter runs it.',
  build: function(stage){
    var el = mk('<div class="dky"><button class="dky-b" type="button"><span class="dky-t"></span><kbd class="dky-k" dir="ltr">Alt ↵</kbd></button>' +
      '<span class="dky-s" role="status" aria-live="polite"></span></div>');
    var b = q(el, '.dky-b'), t = q(el, '.dky-t'), s = q(el, '.dky-s'), n = 0;
    say(t, 'أضف إلى المسار', 'Add to path');
    function fire(){ n++; say(s, 'في المسار: ' + n, 'On the path: ' + n); }
    on(b, 'click', fire);
    on(el, 'keydown', function(e){ if (e.altKey && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); fire(); } });
    on(el, 'pointerenter', function(){ el.setAttribute('data-hint', '1'); });
    on(el, 'pointerleave', function(){ el.removeAttribute('data-hint'); });
    stage.appendChild(el);
  }
});
})();
