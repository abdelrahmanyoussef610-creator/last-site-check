/* Ranges, second batch: five where the slider says what the number means. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
var pad2 = D.pad2;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }
function track(el, knob, getP, setP){
  var drag = false, rtl = false;
  function fromEvent(e){
    var r = el.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    if (rtl) x = 1 - x;
    return Math.max(0, Math.min(1, x));
  }
  on(knob,'pointerdown',function(e){ drag = true; rtl = getComputedStyle(el).direction === 'rtl'; knob.setPointerCapture(e.pointerId); });
  on(knob,'pointermove',function(e){ if (drag) setP(fromEvent(e)); });
  on(knob,'pointerup',function(){ drag = false; });
  on(el,'pointerdown',function(e){ if (e.target === knob || knob.contains(e.target)) return; rtl = getComputedStyle(el).direction === 'rtl'; setP(fromEvent(e)); });
  return { isDrag: function(){ return drag; } };
}

piece({
  id: 'range-split', cat: 'range', accent: 'teal', form: 'frame',
  ar: 'شريط يقسم الميزانية بين شيئين', en: 'A slider that splits a budget between two things',
  ar_note: 'السحب يحرّك الحد الفاصل بين الضروري والكمالي، والسطر تحته يكتب الرقمين. لا تحتاج إلى آلة حاسبة لتعرف ما بقي.',
  en_note: 'Dragging moves the line between what is needed and what is wanted, and the line under it writes both numbers. You do not need a calculator to see what is left.',
  tags: 'budget split two parts percentage slider',
  keys_ar: 'الأسهم تحرّك الحد، والرقمان يُعلنان.',
  keys_en: 'Arrow keys move the line, and both numbers are announced.',
  build: function(stage){
    var el = mk('<div class="drp3"><div class="drp3-t"><span class="drp3-a" aria-hidden="true"></span><span class="drp3-b" aria-hidden="true"></span><span class="drp3-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60" aria-label="' + TA('الحد الفاصل', 'Threshold') + '"></span></div><span class="drp3-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.drp3-t'), a = q(el,'.drp3-a'), b = q(el,'.drp3-b'), k = q(el,'.drp3-k'), s = q(el,'.drp3-s'), p = 60, total = 3000;
    function paint(){
      a.style.width = p + '%'; b.style.width = (100-p) + '%';
      k.style.insetInlineStart = p + '%';
      k.setAttribute('aria-valuenow', Math.round(p));
      var need = Math.round(total * p / 100);
      say(s, 'ضروري ' + ar(need) + ' · كمالي ' + ar(total - need) + ' من ' + ar(total) + '.', 'Needed ' + need + ' · wanted ' + (total-need) + ' of ' + total + '.');
    }
    paint();
    track(t, k, null, function(v){ p = v*100; paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); p = Math.max(0, Math.min(100, p + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-reminder', cat: 'range', accent: 'plum', form: 'pill',
  ar: 'شريط يضبط موعد التذكير بالسحب عبر اليوم',
  en: 'A slider that sets a reminder by dragging through the day',
  ar_note: 'اسحب عبر أربع وعشرين ساعة بخُطى ربع ساعة، والقيمة تقول الوقت المطلق والباقي معًا: بعد كم ساعة وكم الدقيقة على الساعة. الوقت نفسه يبقى بالأرقام اللاتينية لأنه موضع على مدار الساعة.',
  en_note: 'Drag across twenty four hours in quarter-hour steps and the value gives both the absolute time and what is left: how many hours away, and the clock time. The clock itself stays in Latin digits because it is a position on the dial.',
  tags: 'reminder time later schedule slider day hours',
  keys_ar: 'الأسهم تنقل ربع ساعة، وHome وEnd إلى أول اليوم وآخره.',
  keys_en: 'The arrows move a quarter of an hour; Home and End go to the start and end of the day.',
  build: function(stage){
    var NOW = 17 * 60 + 40, el = mk('<div class="d-panel rrm"><div class="x-hd"><span class="x-t">' + T('ذكّرني بعد', 'Remind me in') + '</span><span class="x-k rrm-k" dir="ltr"></span></div>' +
      '<input class="rrm-i" type="range" min="0" max="96" step="1" value="12" aria-label="' + TA('وقت التذكير', 'Reminder time') + '">' +
      '<div class="rrm-m" aria-hidden="true"><span>' + T('الآن', 'Now') + '</span><span>' + T('+٦ ساعات', '+6 hours') + '</span><span>' + T('+١٢ ساعة', '+12 hours') + '</span><span>' + T('+٢٤ ساعة', '+24 hours') + '</span></div>' +
      '<p class="rrm-s" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.rrm-i'), k = q(el, '.rrm-k'), s = q(el, '.rrm-s');
    function clock(mins){ var m = ((mins % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mi = m % 60; return pad2(h) + ':' + pad2(mi); }
    function paint(){
      var q2 = parseInt(i.value, 10), mins = q2 * 15, at = NOW + mins;
      k.textContent = clock(at);
      i.setAttribute('aria-valuetext', TA('بعد ' + ar(q2) + ' ربع ساعة، الساعة ' + clock(at), 'In ' + q2 + ' quarters, at ' + clock(at)));
      var h = Math.floor(mins / 60), mi = mins % 60, arTxt, enTxt;
      function hoursAr(n){ return n === 1 ? 'ساعة' : n === 2 ? 'ساعتين' : n <= 10 ? ar(n) + ' ساعات' : ar(n) + ' ساعة'; }
      function minsAr(n){ return n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? ar(n) + ' دقائق' : ar(n) + ' دقيقة'; }
      if (!mins){ arTxt = 'الآن، الساعة ' + clock(at) + '.'; enTxt = 'Now, at ' + clock(at) + '.'; }
      else {
        if (h && mi) arTxt = 'بعد ' + hoursAr(h) + ' و' + minsAr(mi) + '، الساعة ' + clock(at) + '.';
        else if (h) arTxt = 'بعد ' + hoursAr(h) + '، الساعة ' + clock(at) + '.';
        else arTxt = 'بعد ' + minsAr(mi) + '، الساعة ' + clock(at) + '.';
        if (h && mi) enTxt = 'In ' + h + (h === 1 ? ' hour' : ' hours') + ' and ' + mi + (mi === 1 ? ' minute' : ' minutes') + ', at ' + clock(at) + '.';
        else if (h) enTxt = 'In ' + h + (h === 1 ? ' hour' : ' hours') + ', at ' + clock(at) + '.';
        else enTxt = 'In ' + mi + (mi === 1 ? ' minute' : ' minutes') + ', at ' + clock(at) + '.';
      }
      say(s, arTxt, enTxt);
    }
    on(i, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-scrub', cat: 'range', accent: 'olive', form: 'pill',
  ar: 'شريط يقول أين أنت من المقطع', en: 'A slider that says where you are in the clip',
  ar_note: 'الجزء المحمّل يظهر بلون، والمقبض يقول الوقت الحالي من المدة. السحب لا يحتاج إلى تخمين أين ستقع.',
  en_note: 'The loaded part shows in its own tone, and the handle says the time out of the total. Dragging needs no guessing about where it lands.',
  tags: 'media scrub time loaded playback slider',
  keys_ar: 'الأسهم تنقل عشر ثوانٍ.',
  keys_en: 'Arrow keys move ten seconds.',
  build: function(stage){
    var el = mk('<div class="dsc2"><div class="dsc2-t"><span class="dsc2-buf" aria-hidden="true"></span><span class="dsc2-f" aria-hidden="true"></span><span class="dsc2-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="35" aria-label="' + TA('موضع التشغيل', 'Playhead') + '"></span></div><span class="dsc2-v" dir="ltr"></span><span class="dsc2-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dsc2-t'), buf = q(el,'.dsc2-buf'), f = q(el,'.dsc2-f'), k = q(el,'.dsc2-k'), v = q(el,'.dsc2-v'), s = q(el,'.dsc2-s');
    var dur = 214, p = 35;
    function mmss(sec){ var m = Math.floor(sec/60), x = Math.floor(sec%60); return m + ':' + (x<10?'0':'')+x; }
    function paint(){
      f.style.width = p + '%'; buf.style.width = Math.min(100, p + 22) + '%'; k.style.insetInlineStart = p + '%';
      k.setAttribute('aria-valuenow', Math.round(p));
      v.textContent = mmss(dur*p/100) + ' / ' + mmss(dur);
      say(s, 'أنت عند ' + mmss(dur*p/100) + ' من ' + mmss(dur) + '.', 'You are at ' + mmss(dur*p/100) + ' of ' + mmss(dur) + '.');
    }
    paint();
    track(t, k, null, function(x){ p = x*100; paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); p = Math.max(0, Math.min(100, p + (e.key === 'ArrowLeft' ? -4.7 : 4.7))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-zoom', cat: 'range', accent: 'graphite', form: 'square',
  ar: 'شريط يتقدّم بالمضاعفات', en: 'A slider that steps in multiples',
  ar_note: 'التكبير لا يتقدّم بالسنة بل بالضعف: نصف، واحد، اثنان، أربعة. المسافات بينها متساوية في الحس لا في الرقم.',
  en_note: 'Zoom does not step by one, it steps by doubling: half, one, two, four. The gaps are even to the hand rather than even in the number.',
  tags: 'zoom log scale double steps multiplier',
  keys_ar: 'الأسهم تنقل بين المضاعفات.',
  keys_en: 'Arrow keys move between the multiples.',
  build: function(stage){
    var el = mk('<div class="dzm"><div class="dzm-t"><span class="dzm-f" aria-hidden="true"></span><span class="dzm-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="5" aria-valuenow="2" aria-label="التكبير"></span></div><span class="dzm-v" dir="ltr"></span><span class="dzm-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dzm-t'), f = q(el,'.dzm-f'), k = q(el,'.dzm-k'), v = q(el,'.dzm-v'), s = q(el,'.dzm-s'), i = 2;
    var steps = [0.5, 1, 2, 4, 8, 16];
    function paint(){
      var p = i / 5 * 100;
      f.style.width = p + '%'; k.style.insetInlineStart = p + '%'; k.setAttribute('aria-valuenow', i);
      v.textContent = steps[i] + '×';
      say(s, 'التكبير ' + ar(steps[i]) + ' أضعاف.', 'The zoom is ' + steps[i] + ' times.');
    }
    paint();
    track(t, k, null, function(x){ i = Math.round(x*5); paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); i = Math.max(0, Math.min(5, i + (e.key === 'ArrowLeft' ? -1 : 1))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-price', cat: 'range', accent: 'rose', form: 'bare',
  ar: 'شريط يعرض سعر طرفيه والفرق', en: 'A slider that shows both ends and the gap',
  ar_note: 'السحب لا يغيّر رقمًا واحدًا بل مدى: أرخص وأغلى وما بينهما. الفرق مكتوب صريحًا حتى لا يُقارن بالعين.',
  en_note: 'Dragging changes not one number but a span: cheapest, dearest, and the space between. The gap is written out so it is not compared by eye.',
  tags: 'price range min max difference filter',
  keys_ar: 'الأسهم توسّع المدى أو تضيّقه.',
  keys_en: 'Arrow keys widen or narrow the span.',
  build: function(stage){
    var el = mk('<div class="dpr2"><div class="dpr2-t"><span class="dpr2-in" aria-hidden="true"></span><span class="dpr2-a" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20" aria-label="الأقل"></span><span class="dpr2-b" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="75" aria-label="الأكثر"></span></div><span class="dpr2-v"></span><span class="dpr2-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dpr2-t'), band = q(el,'.dpr2-in'), a = q(el,'.dpr2-a'), b = q(el,'.dpr2-b'), v = q(el,'.dpr2-v'), s = q(el,'.dpr2-s');
    var lo = 20, hi = 75, max = 1200;
    function paint(){
      if (lo > hi - 5) { lo = Math.max(0, hi - 5); }
      band.style.insetInlineStart = lo + '%'; band.style.width = (hi - lo) + '%';
      a.style.insetInlineStart = lo + '%'; b.style.insetInlineStart = hi + '%';
      a.setAttribute('aria-valuenow', Math.round(lo)); b.setAttribute('aria-valuenow', Math.round(hi));
      var p1 = Math.round(max*lo/100), p2 = Math.round(max*hi/100);
      say(v, 'من ' + ar(p1) + ' إلى ' + ar(p2) + ' ج.م', 'EGP ' + p1 + ' to ' + p2);
      say(s, 'من ' + ar(p1) + ' إلى ' + ar(p2) + '، والفارق ' + ar(p2-p1) + '.', 'From ' + p1 + ' to ' + p2 + ', a gap of ' + (p2-p1) + '.');
    }
    paint();
    track(t, a, null, function(x){ lo = Math.min(hi-5, x*100); paint(); });
    track(t, b, null, function(x){ hi = Math.max(lo+5, x*100); paint(); });
    on(a,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); lo = Math.max(0, Math.min(hi-5, lo + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); } });
    on(b,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); hi = Math.min(100, Math.max(lo+5, hi + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); } });
    stage.appendChild(el);
  }
});
})();
