/* Cards, second batch: five that change their own shape or state. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T, loop = D.loop;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'card-expand', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'بطاقة تفتح في مكانها', en: 'A card that opens where it stands',
  ar_note: 'المزيد لا ينقلك إلى صفحة أخرى: التفصيل ينزل تحت الملخّص ويدفعه، والملخّص يبقى مقروءًا فوقه. الضغط الثاني يطوي ما فتح.',
  en_note: 'More does not take you to another page: the detail opens under the summary and pushes it, and the summary stays readable above. A second press folds it back.',
  tags: 'card expand collapse detail accordion inline',
  keys_ar: 'الزر يفتح ويطوي، والمسافة تعمل كذلك.',
  keys_en: 'The button opens and folds, and Space works too.',
  build: function(stage){
    var el = mk('<div class="d-panel cex">' +
      '<b class="cex-t">' + T('تقرير الأسبوع', 'The week in review') + '</b>' +
      '<p class="cex-sum">' + T('ثلاث صفحات، وفهرس واحد.', 'Three pages, one index.') + '</p>' +
      '<div class="cex-body" id="cex-body"><p>' + T('الصفحة الأولى تُقرأ في دقيقة. الثانية تحمل الأرقام وحدها. الثالثة هي الفهرس الذي يربط بينهما.', 'The first page reads in a minute. The second carries the numbers alone. The third is the index that ties them.') + '</p></div>' +
      '<button class="cex-b" type="button" aria-expanded="false" aria-controls="cex-body"></button>' +
      '<span class="cex-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var body = q(el,'.cex-body'), b = q(el,'.cex-b'), s = q(el,'.cex-s'), open = false;
    function paint(){
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.style.maxHeight = open ? body.scrollHeight + 40 + 'px' : '0px';
      el.setAttribute('data-open', open ? '1' : '0');
      say(b, open ? 'أقل' : 'المزيد', open ? 'Less' : 'More');
      say(s, open ? 'البطاقة مفتوحة على ثلاث صفحات.' : 'البطاقة مطويّة على الملخّص.', open ? 'The card is open to three pages.' : 'The card is folded to its summary.');
    }
    on(b,'click',function(){ open = !open; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-avatars', cat: 'card', accent: 'olive', form: 'square',
  ar: 'بطاقة تعدّ من فيها', en: 'A card that counts who is in it',
  ar_note: 'الوجوه المتداخلة تقول «عدة أشخاص»، والزرّ يقول كم. الضغط يفتح الأسماء كاملة، فلا يبقى العدد مجهولًا خلف الصور.',
  en_note: 'The overlapping faces say several people, and the button says how many. A press opens the names in full, so the number is never hidden behind the pictures.',
  tags: 'card avatars people count faces members',
  keys_ar: 'الزر يفتح الأسماء ويطويها.',
  keys_en: 'The button opens and folds the names.',
  build: function(stage){
    var namesAr = ['عمر','منى','سلمى','نادر','هدى','طارق','ياسمين'];
    var namesEn = ['Omar','Mona','Salma','Nader','Hoda','Tarek','Yasmin'];
    var heads = '<span class="cav-a" style="background:#1F4A44">' + T('ع','O') + '</span><span class="cav-a" style="background:#6B4A1F">' + T('م','M') + '</span><span class="cav-a" style="background:#4A2A4A">' + T('س','S') + '</span><span class="cav-a" style="background:#2A3A5A">' + T('ن','N') + '</span>';
    var rows = namesAr.map(function(n, i){ return '<li><span class="cav-i">' + ar(i+1) + '</span>' + T(n, namesEn[i]) + '</li>'; }).join('');
    var el = mk('<div class="d-panel cav">' +
      '<b class="cav-t">' + T('ورشة الخميس', 'Thursday workshop') + '</b>' +
      '<div class="cav-r">' + heads + '<button class="cav-m" type="button"></button></div>' +
      '<ul class="cav-l">' + rows + '</ul>' +
      '<span class="cav-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var list = q(el,'.cav-l'), m = q(el,'.cav-m'), s = q(el,'.cav-s'), open = false;
    function paint(){
      list.hidden = !open;
      say(m, open ? 'أقل' : '+' + ar(3), open ? 'Less' : '+' + 3);
      el.setAttribute('data-open', open ? '1' : '0');
      say(s, open ? 'سبعة أسماء في الورشة.' : 'أربعة ظاهرون، وثلاثة بعدهم.', open ? 'Seven names are on the workshop.' : 'Four are shown, three behind them.');
    }
    on(m,'click',function(){ open = !open; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-rate', cat: 'card', accent: 'vermilion', form: 'bare',
  ar: 'بطاقة تسأل مرة واحدة', en: 'A card that asks once',
  ar_note: 'خمس درجات، والضغط يغلق السؤال ويترك الدرجة ظاهرة. لا يمكن التصويت مرتين، ولا يُطلب منك أن تشرح.',
  en_note: 'Five steps, and a press closes the question and leaves the rating showing. There is no voting twice, and no explaining yourself.',
  tags: 'card rating stars feedback once score',
  keys_ar: 'كل زر درجة، وبعد الضغط تُعطَّل.',
  keys_en: 'Each button is a step, and they disable after the press.',
  build: function(stage){
    var el = mk('<div class="d-panel crt">' +
      '<b class="crt-t">' + T('كيف كان الاجتماع؟', 'How was the meeting?') + '</b>' +
      '<div class="crt-r">' + [1,2,3,4,5].map(function(n){ return '<button type="button" class="crt-o" aria-pressed="false" aria-label="' + TA('الدرجة ' + ar(n), 'Step ' + n) + '">' + T(ar(n), String(n)) + '</button>'; }).join('') + '</div>' +
      '<span class="crt-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var os = [].slice.call(el.querySelectorAll('.crt-o')), s = q(el,'.crt-s'), done = false;
    function paint(){
      os.forEach(function(o, i){ o.disabled = done; o.setAttribute('aria-pressed', o.getAttribute('data-on') === '1' ? 'true' : 'false'); });
      el.setAttribute('data-done', done ? '1' : '0');
    }
    os.forEach(function(o, i){
      on(o,'click',function(){
        if (done) { say(s, 'سُجّلت درجتك بالفعل.', 'Your rating is already recorded.'); return; }
        done = true; os[i].setAttribute('data-on','1'); paint();
        say(s, 'شكرًا، سُجّل ' + ar(i+1) + ' من ٥.', 'Thank you, ' + (i+1) + ' of 5 is recorded.');
      });
    });
    paint();
    say(s, 'لم تُسجَّل درجة بعد.', 'No rating is recorded yet.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-deadline', cat: 'card', accent: 'rose', form: 'frame',
  ar: 'بطاقة تعرف موعدها', en: 'A card that knows its deadline',
  ar_note: 'العدّاد ينقص أمامك، والكلمة تتغيّر قبل الإغلاق بخمس عشرة ثانية، وبعده يتعطّل الفعل نفسه. الحالة تُقرأ لا تُخمَّن من لون.',
  en_note: 'The count runs down in front of you, the word changes fifteen seconds before closing, and after it the action itself is disabled. The state is read, not guessed from a colour.',
  tags: 'card deadline countdown closing closed timer expire',
  keys_ar: 'العدّاد يمشي وحده، والفعل يتعطّل عند الإغلاق.',
  keys_en: 'The count runs on its own and the action disables at closing.',
  build: function(stage){
    var el = mk('<div class="d-panel cdl">' +
      '<b class="cdl-t">' + T('تقديم على المنحة', 'Grant application') + '</b>' +
      '<span class="cdl-c"><bdi dir="ltr">0:45</bdi></span>' +
      '<span class="cdl-w"></span>' +
      '<button class="cdl-b" type="button"></button>' +
      '<span class="cdl-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var c = q(el,'.cdl-c bdi'), w = q(el,'.cdl-w'), b = q(el,'.cdl-b'), s = q(el,'.cdl-s');
    var left = 45, sent = false;
    function clockText(t){ var m = Math.floor(t/60), ss = t % 60; return m + ':' + (ss < 10 ? '0' + ss : ss); }
    function paint(){
      var state = left <= 0 ? 'closed' : (left <= 15 ? 'closing' : 'open');
      el.setAttribute('data-state', state);
      c.textContent = clockText(left);
      say(w, state === 'closed' ? 'أُغلق' : (state === 'closing' ? 'يُغلق بعد قليل' : 'مفتوح'), state === 'closed' ? 'Closed' : (state === 'closing' ? 'Closing soon' : 'Open'));
      b.disabled = state === 'closed';
      say(b, sent ? 'أُرسل' : (state === 'closed' ? 'أُغلق التقديم' : 'قدّم الآن'), sent ? 'Sent' : (state === 'closed' ? 'Applications closed' : 'Apply now'));
    }
    on(b,'click',function(){ if (left > 0) { sent = true; paint(); say(s, 'أُرسل الطلب قبل الإغلاق.', 'The application went before closing.'); } });
    paint();
    say(s, 'يُغلق التقديم بعد خمس وأربعين ثانية.', 'Applications close in forty-five seconds.');
    var t0 = 0;
    loop(el, function(now){
      if (!t0) { t0 = now; return; }
      var d = Math.floor((now - t0) / 1000);
      if (d < 1) return;
      if (d > 1) d = 1; /* a long gap means the card was out of view: count one second, not the gap */
      t0 = now;
      left = Math.max(0, left - d);
      paint();
      if (left === 15) say(s, 'بقي خمس عشرة ثانية.', 'Fifteen seconds are left.');
      if (left === 0) say(s, 'أُغلق التقديم.', 'Applications are closed.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'card-drill', cat: 'card', accent: 'graphite', form: 'square',
  ar: 'بطاقة تنزل درجة واحدة', en: 'A card that goes one level down',
  ar_note: 'القائمة والتفصيل في البطاقة نفسها: الضغط ينزل إلى السطر، وزرّ الرجوع يصعد. لا صفحة تُفتح ولا موضع يُفقد.',
  en_note: 'The list and the detail live in the same card: a press goes down into the row, and a back button comes up again. No page opens and no place is lost.',
  tags: 'card drill detail back list nested level',
  keys_ar: 'الأسطر أزرار، والرجوع يعيد القائمة.',
  keys_en: 'The rows are buttons and back returns the list.',
  build: function(stage){
    var rowsAr = ['الفاتورة ٤٨٢', 'الفاتورة ٤٨٣', 'الفاتورة ٤٨٤'], rowsEn = ['Invoice 482','Invoice 483','Invoice 484'];
    var amtAr = ['٤٢٠ ج.م، مدفوعة', '١٨٠ ج.م، معلّقة', '٩٦٠ ج.م، مدفوعة'], amtEn = ['420 EGP, paid','180 EGP, pending','960 EGP, paid'];
    var el = mk('<div class="d-panel cdr">' +
      '<div class="cdr-v" data-v="1"><b class="cdr-t">' + T('فواتير الشهر', 'This month') + '</b>' +
        rowsAr.map(function(r,i){ return '<button type="button" class="cdr-r" data-i="' + i + '">' + T(r, rowsEn[i]) + '<span aria-hidden="true">›</span></button>'; }).join('') + '</div>' +
      '<div class="cdr-v" data-v="2" hidden><button type="button" class="cdr-b">' + T('رجوع', 'Back') + '</button><b class="cdr-h"></b><span class="cdr-d"></span></div>' +
      '<span class="cdr-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var v1 = el.querySelector('[data-v="1"]'), v2 = el.querySelector('[data-v="2"]'), h = q(el,'.cdr-h'), d = q(el,'.cdr-d'), s = q(el,'.cdr-s');
    function show(i){
      v1.hidden = true; v2.hidden = false;
      say(h, rowsAr[i], rowsEn[i]);
      say(d, amtAr[i], amtEn[i]);
      el.setAttribute('data-level', '2');
      say(s, 'داخل ' + rowsAr[i] + '.', 'Inside ' + rowsEn[i] + '.');
    }
    function back(){
      v2.hidden = true; v1.hidden = false; el.setAttribute('data-level','1');
      say(s, 'عدت إلى القائمة.', 'Back at the list.');
    }
    [].slice.call(el.querySelectorAll('.cdr-r')).forEach(function(r){ on(r,'click',function(){ show(+r.getAttribute('data-i')); }); });
    on(q(el,'.cdr-b'),'click',back);
    el.setAttribute('data-level','1');
    say(s, 'ثلاث فواتير في القائمة.', 'Three invoices in the list.');
    stage.appendChild(el);
  }
});
})();
