/* Fields, fifth batch: the last five, completing the category. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'field-time', cat: 'field', accent: 'plum', form: 'pill',
  ar: 'وقت يستقر على الربع', en: 'A time that settles on the quarter',
  ar_note: 'تكتب ١٤٣٧ فيصير ١٤:٣٠، لأن المواعيد تُحدَّد بالربع لا بالدقيقة. الحقل يقرّب لك بدل أن يتركك تصحّح.',
  en_note: 'You type 1437 and it becomes 14:30, because appointments are set by the quarter, not the minute. The field rounds for you instead of making you correct it.',
  tags: 'time quarter round hour minutes',
  keys_ar: 'أرقام فقط، والتقريب يقع عند الخروج.',
  keys_en: 'Digits only, and the rounding happens on leaving.',
  build: function(stage){
    var el = mk('<div class="dtm2"><label class="dtm2-w"><input class="dtm2-i" type="text" inputmode="numeric" dir="ltr" maxlength="4" aria-label="' + TA('الوقت', 'Time') + '" placeholder="1437"></label><span class="dtm2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dtm2-i'), s = q(el,'.dtm2-s');
    function snap(){
      var d = i.value.replace(/\D/g,'');
      if (d.length < 3) { say(s, '', ''); return; }
      if (d.length === 3) d = '0' + d;
      var h = parseInt(d.slice(0,2),10), m = parseInt(d.slice(2,4),10);
      if (h > 23) h = 23;
      if (m > 59) m = 59;
      var qm = Math.round(m / 15) * 15;
      if (qm === 60) { qm = 0; h = (h + 1) % 24; }
      var out = (h<10?'0':'')+h+':'+(qm<10?'0':'')+qm;
      i.value = out;
      el.setAttribute('data-set','1');
      say(s, 'قُرّب إلى ' + out + '.', 'Rounded to ' + out + '.');
    }
    on(i,'blur',snap);
    on(i,'keydown',function(e){ if (e.key === 'Enter') { e.preventDefault(); snap(); } });
        say(s, 'التقريب إلى الربع، فـ ١٤٣٧ تصير ١٤:٣٠.', 'Rounded to the quarter, so 1437 becomes 14:30.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-copy', cat: 'field', accent: 'teal', form: 'square',
  ar: 'قيمة تُنسخ من مكانها', en: 'A value you copy where it sits',
  ar_note: 'الرقم المرجعي طويل ومنقول لا مكتوب. الزر بجانبه ينسخه ويقول إنه نسخه، بلا تحديد ولا سحب.',
  en_note: 'A reference number is long and meant to be carried, not typed. The button beside it copies it and says it did, with no selecting and no dragging.',
  tags: 'copy value reference button clipboard',
  keys_ar: 'Enter ينسخ ويعلن.',
  keys_en: 'Enter copies and announces it.',
  build: function(stage){
    var el = mk('<div class="dcp2"><div class="dcp2-w"><span class="dcp2-v" dir="ltr">LS-2026-004183</span><button class="dcp2-b" type="button" aria-label="' + TA('انسخ الرقم', 'Copy the number') + '"><span aria-hidden="true">⧉</span></button></div><span class="dcp2-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dcp2-b'), s = q(el,'.dcp2-s'), v = q(el,'.dcp2-v');
    on(b,'click',function(){
      var t = v.textContent.trim();
      function done(){ el.setAttribute('data-done','1'); say(s, 'نُسخ الرقم.', 'The number was copied.'); later(function(){ el.removeAttribute('data-done'); }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done)['catch'](function(){ say(s, 'تعذّر النسخ، حدّده بيدك.', 'Copying failed, select it by hand.'); }); }
      else { say(s, 'تعذّر النسخ، حدّده بيدك.', 'Copying failed, select it by hand.'); }
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-percent', cat: 'field', accent: 'olive', form: 'frame',
  ar: 'نسبة ترسم نفسها تحتها', en: 'A percentage that draws itself below',
  ar_note: 'الرقم مقيّد بين ٠ و١٠٠، والشريط تحته يريه كنسبة من شيء. من يكتب ١٥٠ يفهم فورًا أنه خرج عن الحد.',
  en_note: 'The number is held between 0 and 100, and the bar under it shows it as a share of something. Type 150 and you see at once that you are past the end.',
  tags: 'percent bar limit clamp share progress',
  keys_ar: 'الكتابة تحدّث الشريط، والخروج يقصّ الزائد.',
  keys_en: 'Typing updates the bar, and leaving cuts the excess.',
  build: function(stage){
    var el = mk('<div class="dpc"><label class="dpc-w"><input class="dpc-i" type="text" inputmode="numeric" dir="ltr" aria-label="' + TA('النسبة', 'Percent') + '" value="40"><span class="dpc-u">' + T('٪', '%') + '</span></label><span class="dpc-b" aria-hidden="true"><i></i></span><span class="dpc-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dpc-i'), bar = q(el,'.dpc-b i'), s = q(el,'.dpc-s');
    function paint(clamp){
      var v = parseInt(i.value.replace(/\D/g,''),10);
      if (isNaN(v)) v = 0;
      if (clamp && v > 100) { v = 100; i.value = '100'; }
      bar.style.width = Math.min(100, Math.max(0, v)) + '%';
      el.setAttribute('data-n', String(v));
      say(s, 'النسبة ' + ar(v) + ' من ١٠٠.', 'That is ' + v + ' out of 100.');
    }
    paint(false);
    on(i,'input',function(){ paint(false); });
    on(i,'blur',function(){ paint(true); });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-postcode', cat: 'field', accent: 'graphite', form: 'square',
  ar: 'رمز بريدي يعرف مدينته', en: 'A postcode that knows its city',
  ar_note: 'خمسة أرقام تكفي ليقول الحقل أي مدينة، فلا يُكتب الحي في خانة المدينة ولا العكس.',
  en_note: 'Five digits are enough for the field to name the city, so the district never lands in the city box or the other way round.',
  tags: 'postcode city address lookup digits',
  keys_ar: 'خمسة أرقام تُعلن المدينة.',
  keys_en: 'Five digits announce the city.',
  build: function(stage){
    var el = mk('<div class="dpk"><label class="dpk-w"><input class="dpk-i" type="text" inputmode="numeric" dir="ltr" maxlength="5" aria-label="' + TA('الرمز البريدي', 'Postcode') + '" placeholder="35511"></label><span class="dpk-c"></span><span class="dpk-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dpk-i'), c = q(el,'.dpk-c'), s = q(el,'.dpk-s');
    var zones = {'35511':['المنصورة','Mansoura'],'11511':['القاهرة','Cairo'],'21500':['الإسكندرية','Alexandria'],'84511':['أسوان','Aswan']};
    on(i,'input',function(){
      var d = i.value.replace(/\D/g,'');
      i.value = d;
      var hit = zones[d];
      if (hit) { say(c, hit[0], hit[1]); el.setAttribute('data-hit','1'); say(s, 'الرمز يخص ' + hit[0] + '.', 'The code belongs to ' + hit[1] + '.'); }
      else { say(c, '', ''); el.removeAttribute('data-hit'); say(s, d.length === 5 ? 'رمز غير معروف لنا.' : '', d.length === 5 ? 'We do not know that code.' : ''); }
    });
        say(s, 'خمسة أرقام تكفي لتسمية المدينة.', 'Five digits are enough to name the city.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-words', cat: 'field', accent: 'vermilion', form: 'bare',
  ar: 'حقل يعدّ كلماته ووقت قراءتها', en: 'A field that counts its words and reading time',
  ar_note: 'تحت النص عدد الكلمات ووقت القراءة، لأن ما يبدو قصيرًا أثناء الكتابة يطول على القارئ.',
  en_note: 'Word count and reading time sit under the text, because what feels short while writing is long for the reader.',
  tags: 'words count reading time text',
  keys_ar: 'الكتابة تحدّث العدّ.',
  keys_en: 'Typing updates the count.',
  build: function(stage){
    var el = mk('<div class="dwd"><label class="dwd-w"><textarea class="dwd-i" rows="3" aria-label="' + TA('نص', 'Text') + '"></textarea></label><span class="dwd-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dwd-i'), s = q(el,'.dwd-s');
    function paint(){
      var t = i.value.trim();
      var n = t ? t.split(/\s+/).length : 0;
      var mins = Math.max(1, Math.round(n / 200));
      el.setAttribute('data-n', String(n));
      if (!n) { say(s, 'لا كلمات بعد.', 'No words yet.'); return; }
      say(s, ar(n) + ' كلمة · ' + (mins === 1 ? 'نحو دقيقة قراءة' : 'نحو ' + ar(mins) + ' دقائق قراءة'), n + ' words · about ' + mins + ' minute' + (mins>1?'s':'') + ' to read.');
    }
    paint();
    on(i,'input',paint);
    stage.appendChild(el);
  }
});
})();
