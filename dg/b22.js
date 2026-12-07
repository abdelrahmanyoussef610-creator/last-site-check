/* Ranges, third batch: five where the track carries a second reading. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }
function hTrack(el, knob, setP){
  var drag = false, rtl = false;
  function fromEvent(e){ var r = el.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width; if (rtl) x = 1 - x; return Math.max(0, Math.min(1, x)); }
  on(knob,'pointerdown',function(e){ drag = true; rtl = getComputedStyle(el).direction === 'rtl'; knob.setPointerCapture(e.pointerId); });
  on(knob,'pointermove',function(e){ if (drag) setP(fromEvent(e)); });
  on(knob,'pointerup',function(){ drag = false; });
  on(el,'pointerdown',function(e){ if (e.target === knob || knob.contains(e.target)) return; rtl = getComputedStyle(el).direction === 'rtl'; setP(fromEvent(e)); });
}
function vTrack(el, knob, setP){
  var drag = false;
  function fromEvent(e){ var r = el.getBoundingClientRect(); var y = 1 - (e.clientY - r.top) / r.height; return Math.max(0, Math.min(1, y)); }
  on(knob,'pointerdown',function(e){ drag = true; knob.setPointerCapture(e.pointerId); });
  on(knob,'pointermove',function(e){ if (drag) setP(fromEvent(e)); });
  on(knob,'pointerup',function(){ drag = false; });
  on(el,'pointerdown',function(e){ if (e.target === knob || knob.contains(e.target)) return; setP(fromEvent(e)); });
}

piece({
  id: 'range-fader', cat: 'range', accent: 'graphite', form: 'square',
  ar: 'شريط رأسي بمقبض', en: 'An upright fader',
  ar_note: 'الصوت يُقاس بالطول لا بالعرض، والمقبض يتحرك رأسيًا كما يتحرك مؤشر المزج في يده. الرقم فوقه لا يترك تخمينًا.',
  en_note: 'Level is a length, not a width, and the knob moves up and down the way a mixer does under the hand. The number above it leaves nothing to guess.',
  tags: 'vertical fader volume upright level',
  keys_ar: 'الأسهم أعلى وأسفل تحرّك المقبض.',
  keys_en: 'Up and down arrows move the knob.',
  build: function(stage){
    var el = mk('<div class="drf"><span class="drf-v" dir="ltr">70</span><div class="drf-t"><span class="drf-f" aria-hidden="true"></span><span class="drf-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="70" aria-label="مستوى الصوت"></span></div><span class="drf-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.drf-t'), f = q(el,'.drf-f'), k = q(el,'.drf-k'), v = q(el,'.drf-v'), s = q(el,'.drf-s'), p = 70;
    function paint(){
      f.style.height = p + '%'; k.style.insetBlockEnd = p + '%';
      k.setAttribute('aria-valuenow', Math.round(p)); v.textContent = Math.round(p);
      say(s, 'المستوى ' + ar(Math.round(p)) + '.', 'The level is ' + Math.round(p) + '.');
    }
    paint();
    vTrack(t, k, function(x){ p = x*100; paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); p = Math.max(0, Math.min(100, p + (e.key === 'ArrowUp' ? 5 : -5))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-commit', cat: 'range', accent: 'teal', form: 'frame',
  ar: 'شريط يفرّق بين المسحود والمطبَّق', en: 'A slider that separates dragging from applying',
  ar_note: 'المقبض الفاتح يقول أين إصبعك، والغامق يقول ما يعمل الآن. الفرق يظهر ما دامت تسحب، ويثبت عند الإفلات.',
  en_note: 'The pale handle says where your finger is and the solid one says what is actually in effect. The gap shows while you drag and closes when you let go.',
  tags: 'commit release pending applied drag two handles',
  keys_ar: 'الأسهم تحرّك المسحود، و Enter يطبّقه.',
  keys_en: 'Arrows move the pending value, and Enter applies it.',
  build: function(stage){
    var el = mk('<div class="drc"><div class="drc-t"><span class="drc-f" aria-hidden="true"></span><span class="drc-a" aria-hidden="true"></span><span class="drc-p" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-label="القيمة المعلّقة"></span></div><span class="drc-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.drc-t'), f = q(el,'.drc-f'), a = q(el,'.drc-a'), p = q(el,'.drc-p'), s = q(el,'.drc-s');
    var cur = 40, pend = 40;
    function paint(){
      f.style.width = cur + '%'; a.style.insetInlineStart = cur + '%';
      p.style.insetInlineStart = pend + '%'; p.setAttribute('aria-valuenow', Math.round(pend));
      var diff = Math.round(pend - cur);
      el.setAttribute('data-diff', diff === 0 ? '0' : '1');
      if (diff === 0) say(s, 'المطبَّق ' + ar(Math.round(cur)) + '.', 'In effect: ' + Math.round(cur) + '.');
      else say(s, 'المطبَّق ' + ar(Math.round(cur)) + '، والمسحود ' + ar(Math.round(pend)) + '. أفلت لتطبيقه.', 'In effect ' + Math.round(cur) + ', dragging to ' + Math.round(pend) + '. Release to apply.');
    }
    paint();
    var dragging = false;
    on(p,'pointerdown',function(){ dragging = true; });
    hTrack(t, p, function(x){ dragging = true; pend = x*100; paint(); });
    on(document,'pointerup',function(){ if (!dragging) return; dragging = false; cur = pend; paint(); say(s, 'طُبّق ' + ar(Math.round(cur)) + '.', 'Applied ' + Math.round(cur) + '.'); });
    on(p,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pend = Math.max(0, Math.min(100, pend + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); }
      if (e.key === 'Enter') { cur = pend; paint(); say(s, 'طُبّق ' + ar(Math.round(cur)) + '.', 'Applied ' + Math.round(cur) + '.'); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-hue', cat: 'range', accent: 'olive', form: 'pill',
  ar: 'شريط لونه هو قيمته', en: 'A slider whose colour is its value',
  ar_note: 'المسار نفسه يعرض التدرّج، والمقبض يأخذ اللون الذي اخترته. النتيجة تُرى أثناء السحب لا بعده.',
  en_note: 'The track shows the gradient itself and the handle takes the colour you chose. The result is visible while you drag, not after.',
  tags: 'colour hue gradient slider pick colour',
  keys_ar: 'الأسهم تنقل الدرجة.',
  keys_en: 'Arrows move the hue.',
  build: function(stage){
    var el = mk('<div class="dhu"><div class="dhu-t"><span class="dhu-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="360" aria-valuenow="20" aria-label="الدرجة اللونية"></span></div><span class="dhu-v" dir="ltr"></span><span class="dhu-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dhu-t'), k = q(el,'.dhu-k'), v = q(el,'.dhu-v'), s = q(el,'.dhu-s'), h = 20;
    function paint(){
      var p = h / 360 * 100;
      k.style.insetInlineStart = p + '%';
      k.style.background = 'hsl(' + h + ' 70% 45%)';
      k.setAttribute('aria-valuenow', Math.round(h));
      v.textContent = 'hsl(' + Math.round(h) + ')';
      el.style.setProperty('--hue', h);
      say(s, 'الدرجة ' + ar(Math.round(h)) + ' من ٣٦٠.', 'Hue ' + Math.round(h) + ' of 360.');
    }
    paint();
    hTrack(t, k, function(x){ h = x*360; paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); h = Math.max(0, Math.min(360, h + (e.key === 'ArrowLeft' ? -10 : 10))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-threshold', cat: 'range', accent: 'vermilion', form: 'bare',
  ar: 'شريط له حدّ آمن يُعلن تجاوزه', en: 'A slider with a safe line that says when you pass it',
  ar_note: 'منطقة آمنة ومنطقة تحذير على المسار نفسه، والكلمة تتغيّر عند العبور. لا يُترك اللون وحده يقول ذلك.',
  en_note: 'A safe zone and a warning zone on the track itself, and the word changes as you cross. Colour alone is never left to say it.',
  tags: 'threshold safe warning zone limit cross',
  keys_ar: 'الأسهم تنقل، والتحذير يُعلن عند العبور.',
  keys_en: 'Arrows move it, and the warning is announced on crossing.',
  build: function(stage){
    var el = mk('<div class="dth"><div class="dth-t"><span class="dth-z" aria-hidden="true"></span><span class="dth-f" aria-hidden="true"></span><span class="dth-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="30" aria-label="الحمل"></span></div><span class="dth-v"></span><span class="dth-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dth-t'), f = q(el,'.dth-f'), k = q(el,'.dth-k'), v = q(el,'.dth-v'), s = q(el,'.dth-s'), p = 30, safe = 65;
    function paint(){
      f.style.width = p + '%'; k.style.insetInlineStart = p + '%'; k.setAttribute('aria-valuenow', Math.round(p));
      var over = p > safe;
      el.setAttribute('data-over', over ? '1' : '0');
      say(v, over ? 'تجاوزت الحد الآمن' : 'داخل الحد الآمن', over ? 'Past the safe line' : 'Within the safe line');
      say(s, 'الحمل ' + ar(Math.round(p)) + ' من ١٠٠، والحد الآمن ' + ar(safe) + '.', 'Load ' + Math.round(p) + ' of 100, safe line at ' + safe + '.');
    }
    paint();
    hTrack(t, k, function(x){ p = x*100; paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); p = Math.max(0, Math.min(100, p + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-linked', cat: 'range', accent: 'rose', form: 'square',
  ar: 'شريطان يتقاسمان النسبة', en: 'Two sliders sharing one ratio',
  ar_note: 'تحريك أحدهما يحرّك الآخر بالنسبة نفسها، والمجموع يبقى ١٠٠. النسبة تُحفظ بلا حساب يدوي في كل مرة.',
  en_note: 'Moving one moves the other by the same ratio and the total stays 100. The proportion is kept without doing the arithmetic every time.',
  tags: 'linked ratio two sliders sum proportion',
  keys_ar: 'الأسهم تحرّك الشريط وتبقي المجموع.',
  keys_en: 'Arrows move a slider and keep the total.',
  build: function(stage){
    var el = mk('<div class="dln2"><div class="dln2-r"><span class="dln2-l">' + T('أ', 'A') + '</span><div class="dln2-t"><span class="dln2-f" aria-hidden="true"></span><span class="dln2-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60" aria-label="الحصة أ"></span></div><span class="dln2-v" dir="ltr">60</span></div><div class="dln2-r"><span class="dln2-l">' + T('ب', 'B') + '</span><div class="dln2-t"><span class="dln2-f" aria-hidden="true"></span><span class="dln2-k2" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-label="الحصة ب"></span></div><span class="dln2-v2" dir="ltr">40</span></div><span class="dln2-s" role="status" aria-live="polite"></span></div>');
    var t1 = el.querySelectorAll('.dln2-t')[0], t2 = el.querySelectorAll('.dln2-t')[1];
    var f1 = q(el,'.dln2-f'), k1 = q(el,'.dln2-k'), k2 = q(el,'.dln2-k2'), v1 = q(el,'.dln2-v'), v2 = q(el,'.dln2-v2'), s = q(el,'.dln2-s');
    var f2 = t2.querySelector('.dln2-f');
    var a = 60;
    function paint(){
      f1.style.width = a + '%'; k1.style.insetInlineStart = a + '%';
      f2.style.width = (100-a) + '%'; k2.style.insetInlineStart = (100-a) + '%';
      v1.textContent = Math.round(a); v2.textContent = Math.round(100-a);
      k1.setAttribute('aria-valuenow', Math.round(a)); k2.setAttribute('aria-valuenow', Math.round(100-a));
      say(s, 'أ ' + ar(Math.round(a)) + ' وب ' + ar(Math.round(100-a)) + '، والمجموع ١٠٠.', 'A is ' + Math.round(a) + ' and B is ' + Math.round(100-a) + ', totalling 100.');
    }
    paint();
    hTrack(t1, k1, function(x){ a = x*100; paint(); });
    hTrack(t2, k2, function(x){ a = 100 - x*100; paint(); });
    [k1,k2].forEach(function(kn){
      on(kn,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); a = Math.max(0, Math.min(100, a + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); } });
    });
    stage.appendChild(el);
  }
});
})();
