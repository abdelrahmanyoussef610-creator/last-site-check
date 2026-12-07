/* Ranges, fourth batch: five where the number is not the whole story. */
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

piece({
  id: 'range-typed', cat: 'range', accent: 'teal', form: 'frame',
  ar: 'شريط بجواره خانة رقم', en: 'A slider with an exact field beside it',
  ar_note: 'السحب للتقريب والكتابة للتحديد: اكتب ٤٣ فيأخذ المقبض موضعه، أو اسحب فيتحدّث الرقم. الطريقان يقودان إلى القيمة نفسها.',
  en_note: 'Dragging is for roughly, typing is for exactly: type 43 and the handle takes its place, or drag and the number follows. Both roads reach the same value.',
  tags: 'exact typed field number entry slider input',
  keys_ar: 'الأسهم تحرّك المقبض، و Tab ينقل إلى الخانة.',
  keys_en: 'Arrows move the handle, and Tab moves to the field.',
  build: function(stage){
    var el = mk('<div class="dty"><div class="dty-r"><div class="dty-t"><span class="dty-f" aria-hidden="true"></span><span class="dty-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="43" aria-label="' + TA('النسبة', 'Percent') + '"></span></div><input class="dty-n" type="text" inputmode="numeric" dir="ltr" value="43" aria-label="النسبة بالأرقام"></div><span class="dty-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dty-t'), f = q(el,'.dty-f'), k = q(el,'.dty-k'), n = q(el,'.dty-n'), s = q(el,'.dty-s'), v = 43;
    function paint(quiet){
      f.style.width = v + '%'; k.style.insetInlineStart = v + '%'; k.setAttribute('aria-valuenow', Math.round(v));
      if (document.activeElement !== n) n.value = Math.round(v);
      if (!quiet) say(s, 'النسبة ' + ar(Math.round(v)) + ' من ١٠٠.', 'The share is ' + Math.round(v) + ' of 100.');
    }
    paint(true);
    hTrack(t, k, function(x){ v = Math.round(x*100); paint(); });
    function typed(){
      var raw = n.value.replace(/[^0-9]/g,'');
      if (raw === '') { say(s, 'لم تُقرأ قيمة بعد.', 'No value read yet.'); return; }
      v = Math.max(0, Math.min(100, +raw)); paint();
    }
    on(n,'input',function(){ var raw = n.value.replace(/[^0-9]/g,''); if (raw !== '' && +raw <= 100) { v = +raw; paint(); } });
    on(n,'blur',typed);
    on(n,'keydown',function(e){ if (e.key === 'Enter') { e.preventDefault(); typed(); n.blur(); } });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); v = Math.max(0, Math.min(100, v + (e.key === 'ArrowLeft' ? -1 : 1))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-mapzoom', cat: 'range', accent: 'olive', form: 'bare',
  ar: 'شريط يكبّر الخريطة باسم المستوى',
  en: 'A slider that zooms a map and names the level',
  ar_note: 'تسع عشرة درجة، من البلد إلى الشارع. الشريط لا يعرض رقمًا مجرّدًا: يقول عند أي مستوى أنت، والعلامات تحته موضوعة عند الدرجات التي يتغيّر عندها اسم المستوى.',
  en_note: 'Nineteen levels, from the country down to the street. The slider does not show a bare number: it says which level you are at, and the marks under it sit where the level changes name.',
  tags: 'map zoom level slider city street scale',
  keys_ar: 'الأسهم تنقل درجة، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows move one level; Home and End go to the ends.',
  build: function(stage){
    var LV = [[1, 'البلد', 'Country'], [5, 'المدينة', 'City'], [10, 'الحي', 'District'], [15, 'الشارع', 'Street']];
    var el = mk('<div class="rmz"><div class="rmz-h"><span class="rmz-n" dir="ltr"></span><span class="rmz-l"></span></div>' +
      '<input class="rmz-i" type="range" min="1" max="19" step="1" value="12" aria-label="' + TA('مستوى التكبير', 'Zoom level') + '">' +
      '<div class="rmz-m" aria-hidden="true"><span class="rmz-k">' + T('بلد', 'Country') + '</span><span class="rmz-k">' + T('مدينة', 'City') + '</span><span class="rmz-k">' + T('حي', 'District') + '</span><span class="rmz-k">' + T('شارع', 'Street') + '</span></div>' +
      '<p class="rmz-s" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.rmz-i'), n = q(el, '.rmz-n'), l = q(el, '.rmz-l'), s = q(el, '.rmz-s');
    function name(v){ var out = LV[0]; LV.forEach(function(p){ if (v >= p[0]) out = p; }); return out; }
    function paint(){
      var v = parseInt(i.value, 10), p = name(v);
      say(n, ar(v), String(v));
      say(l, p[1], p[2]);
      i.setAttribute('aria-valuetext', TA('المستوى ' + ar(v) + '، ' + p[1], 'Level ' + v + ', ' + p[2]));
      var next = null;
      LV.forEach(function(q2){ if (q2[0] > v && !next) next = q2; });
      say(s, next ? 'المستوى التالي: ' + next[1] + ' عند ' + ar(next[0]) + '.' : 'أقرب مستوى، لا شيء تحته.', next ? 'Next level: ' + next[2] + ' at ' + next[0] + '.' : 'The closest level; nothing below it.');
    }
    on(i, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-undo', cat: 'range', accent: 'vermilion', form: 'bare',
  ar: 'شريط يتذكّر ما كان عليه', en: 'A slider that remembers where it was',
  ar_note: 'كل قيمة تُطبَّق عند الإفلات تدخل السجل، وزرّ واحد يعيد ما قبلها بالترتيب. لا حاجة لضبط الرقم الأول من جديد بعد تجربة.',
  en_note: 'Every value you settle on is written to a short history, and one button walks back through it in order. No re-setting the old number by hand after a try.',
  tags: 'undo history back revert previous',
  keys_ar: 'الأسهم تنقل، والزرّ يعيد القيمة السابقة.',
  keys_en: 'Arrows move it, and the button restores the previous value.',
  build: function(stage){
    var el = mk('<div class="dru"><div class="dru-r"><div class="dru-t"><span class="dru-f" aria-hidden="true"></span><span class="dru-k" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="55" aria-label="' + TA('القيمة', 'Value') + '"></span></div><button type="button" class="dru-b">' + TA('رجوع','Back') + '</button></div><span class="dru-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dru-t'), f = q(el,'.dru-f'), k = q(el,'.dru-k'), b = q(el,'.dru-b'), s = q(el,'.dru-s');
    var v = 55, settled = 55, hist = [];
    function paint(){
      f.style.width = v + '%'; k.style.insetInlineStart = v + '%'; k.setAttribute('aria-valuenow', Math.round(v));
      b.setAttribute('aria-disabled', hist.length ? 'false' : 'true');
      el.setAttribute('data-can', hist.length ? '1' : '0');
    }
    function settle(){
      if (Math.round(v) === Math.round(settled)) { say(s, 'بقيت ' + ar(Math.round(v)) + '.', 'Still ' + Math.round(v) + '.'); return; }
      hist.push(settled); if (hist.length > 8) hist.shift();
      settled = v; paint();
      say(s, 'صارت ' + ar(Math.round(settled)) + '، وفي السجل ' + ar(hist.length) + '.', 'Now ' + Math.round(settled) + ', with ' + hist.length + ' to go back to.');
    }
    paint();
    say(s, 'القيمة ' + ar(55) + '.', 'The value is 55.');
    var drag = false;
    on(k,'pointerdown',function(){ drag = true; });
    hTrack(t, k, function(x){ v = x*100; paint(); });
    on(document,'pointerup',function(){ if (drag) { drag = false; settle(); } });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); v = Math.max(0, Math.min(100, v + (e.key === 'ArrowLeft' ? -5 : 5))); paint(); }
      if (e.key === 'Enter') settle(); });
    on(b,'click',function(){
      if (!hist.length) { say(s, 'لا شيء في السجل بعد.', 'Nothing in the history yet.'); return; }
      v = hist.pop(); settled = v; paint();
      say(s, 'أُعيدت ' + ar(Math.round(v)) + '.', 'Restored ' + Math.round(v) + '.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-steps', cat: 'range', accent: 'graphite', form: 'square',
  ar: 'شريط يقف عند خمس درجات مسمّاة', en: 'A slider that stops at five named degrees',
  ar_note: 'خمس درجات فقط، ولكل واحدة اسم يُقرأ بدل رقم يُفسَّر. المقبض يثبت على أقربها ولا يقف بينها.',
  en_note: 'Five degrees only, each with a name you can read instead of a number you have to interpret. The handle settles on the nearest one and never rests between them.',
  tags: 'steps named stops snap discrete levels',
  keys_ar: 'الأسهم تنقل بين الدرجات.',
  keys_en: 'Arrows move between the degrees.',
  build: function(stage){
    var namesAr = ['هادئ','خفيف','متوسط','قوي','أقصى'], namesEn = ['Quiet','Light','Medium','Strong','Maximum'];
    var el = mk('<div class="dst"><div class="dst-t"><span class="dst-f" aria-hidden="true"></span><span class="dst-k" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="5" aria-valuenow="3" aria-label="الدرجة"></span></div><div class="dst-l" aria-hidden="true"></div><span class="dst-v"></span><span class="dst-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.dst-t'), f = q(el,'.dst-f'), k = q(el,'.dst-k'), l = q(el,'.dst-l'), v = q(el,'.dst-v'), s = q(el,'.dst-s');
    var i = 2;
    var ticks = '';
    for (var n = 0; n < 5; n++) ticks += '<span class="dst-c" style="inset-inline-start:' + (n*25) + '%"></span>';
    l.innerHTML = ticks;
    function paint(){
      var p = i * 25;
      f.style.width = p + '%'; k.style.insetInlineStart = p + '%';
      k.setAttribute('aria-valuenow', i + 1);
      say(v, namesAr[i], namesEn[i]);
      say(s, 'الدرجة ' + ar(i+1) + ' من ٥: ' + namesAr[i] + '.', 'Degree ' + (i+1) + ' of 5: ' + namesEn[i] + '.');
    }
    paint();
    hTrack(t, k, function(x){ i = Math.max(0, Math.min(4, Math.round(x*4))); paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); i = Math.max(0, Math.min(4, i + (e.key === 'ArrowLeft' ? -1 : 1))); paint(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'range-dates', cat: 'range', accent: 'rose', form: 'frame',
  ar: 'شريط طرفاه تاريخان', en: 'A slider whose ends are dates',
  ar_note: 'المسار من أول الشهر إلى آخره، والقيمة يوم لا نسبة. الطرفان مكتوبان على المسار نفسه حتى لا يُسأل عن مداه.',
  en_note: 'The track runs from the first of the month to the last, and the value is a day rather than a share. Both ends are written on the track so its reach is never a question.',
  tags: 'dates day month calendar slider date range',
  keys_ar: 'الأسهم تنقل يومًا واحدًا.',
  keys_en: 'Arrows move one day.',
  build: function(stage){
    var el = mk('<div class="ddt"><div class="ddt-t"><span class="ddt-f" aria-hidden="true"></span><span class="ddt-k" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="31" aria-valuenow="14" aria-label="' + TA('اليوم', 'Day') + '"></span></div><div class="ddt-e"><span dir="ltr">' + T('١ ديسمبر', '1 Dec') + '</span><span dir="ltr">' + T('٣١ ديسمبر', '31 Dec') + '</span></div><span class="ddt-v" dir="ltr"></span><span class="ddt-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.ddt-t'), f = q(el,'.ddt-f'), k = q(el,'.ddt-k'), v = q(el,'.ddt-v'), s = q(el,'.ddt-s');
    var monthsAr = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    var d = 14;
    function paint(){
      var p = (d-1)/30*100;
      f.style.width = p + '%'; k.style.insetInlineStart = p + '%'; k.setAttribute('aria-valuenow', d);
      v.textContent = '2026-12-' + (d < 10 ? '0' + d : d);
      say(s, 'التاريخ ' + ar(d) + ' ديسمبر.', 'The date is ' + d + ' December.');
    }
    paint();
    hTrack(t, k, function(x){ d = Math.max(1, Math.min(31, Math.round(x*30) + 1)); paint(); });
    on(k,'keydown',function(e){ if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); d = Math.max(1, Math.min(31, d + (e.key === 'ArrowLeft' ? -1 : 1))); paint(); } });
    stage.appendChild(el);
  }
});
})();
