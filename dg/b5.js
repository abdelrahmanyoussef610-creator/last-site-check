/* Navigation and overlays. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'nav-tabs', cat: 'nav', accent: 'plum', form: 'square',
  ar: 'تبويبات بخطّ ينتقل', en: 'Tabs with a moving rule',
  ar_note: 'الخطّ تحت التبويب المختار ينتقل إليه ولا يظهر ويختفي، فتعرف من أين جاء. الأسهم تنقل التبويب، واللوحة تحته تتبدّل بلا إعادة تحميل.',
  en_note: 'The rule under the chosen tab travels to it rather than blinking out and back, so you see where it came from. The arrows move the choice, and the panel underneath changes without a reload.',
  tags: 'nav tabs underline panel tablist keyboard',
  keys_ar: 'السهمان ينتقلان بين التبويبات، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows move between tabs; Home and End go to the ends.',
  build: function(stage){
    var tabs = [['الملخّص', 'Summary'], ['التفاصيل', 'Details'], ['السجل', 'Log']];
    var body = [
      ['أربعة أقسام، وثلاثة منها مفتوحة.', 'Four sections, three of them open.'],
      ['الفحص يعمل على 21 فحصًا، والعميق على 17.', 'The scan runs 21 checks, the deep one 17.'],
      ['آخر زيارة كانت قبل ساعتين.', 'The last visit was two hours ago.']
    ];
    var el = mk('<div class="d-panel nt">' +
      '<div class="nt-t" role="tablist"></div>' +
      '<div class="nt-p" role="tabpanel"></div>' +
    '</div>');
    var list = q(el, '.nt-t'), panel = q(el, '.nt-p'), at = 0;
    var btns = tabs.map(function(t, i){
      var b = mk('<button class="nt-b" type="button" role="tab" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + T(t[0], t[1]) + '</button>');
      list.appendChild(b);
      on(b, 'click', function(){ set(i); });
      on(b, 'keydown', function(e){
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
          e.preventDefault();
          var d = e.key === 'ArrowRight' ? 1 : -1;
          var n = (at + d + tabs.length) % tabs.length;
          set(n); btns[n].focus();
        } else if (e.key === 'Home'){ e.preventDefault(); set(0); btns[0].focus(); }
        else if (e.key === 'End'){ e.preventDefault(); set(tabs.length - 1); btns[tabs.length - 1].focus(); }
      });
      return b;
    });
    var rule = mk('<span class="nt-rule" aria-hidden="true"></span>');
    list.appendChild(rule);
    function set(i){
      at = i;
      btns.forEach(function(b, k){ b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
      rule.style.width = (100 / tabs.length) + '%';
      rule.style.insetInlineStart = (i * 100 / tabs.length) + '%';
      say(panel, body[i][0], body[i][1]);
    }
    set(0);
    stage.appendChild(el);
  }
});

piece({
  id: 'nav-dock', cat: 'nav', accent: 'teal', form: 'pill',
  ar: 'شريط سفلي يتوسّع', en: 'A dock that opens',
  ar_note: 'الأيقونة المختارة تتوسّع وتُظهر اسمها، والباقي يبقى أيقونة. لا شيء يقفز: العرض هو الذي يتغيّر.',
  en_note: 'The chosen icon widens and shows its name while the rest stay icons. Nothing jumps: the width is what changes.',
  tags: 'nav dock icons bottom bar expand label',
  keys_ar: 'Tab ينتقل، وEnter يختار.',
  keys_en: 'Tab moves; Enter chooses.',
  build: function(stage){
    var items = [['الرئيسية', 'Home', 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z'],
      ['الفحص', 'Scan', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5L21 21'],
      ['التصاميم', 'Designs', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
      ['الحساب', 'Account', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.3 3.6-5 8-5s8 1.7 8 5']];
    var el = mk('<div class="d-panel nd"><div class="nd-d" role="tablist"></div><p class="nd-s"></p></div>');
    var dock = q(el, '.nd-d'), s = q(el, '.nd-s');
    var btns = items.map(function(it, i){
      var b = mk('<button class="nd-b" type="button" role="tab" aria-selected="' + (i === 0) + '">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="' + it[2] + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span class="nd-l">' + T(it[0], it[1]) + '</span></button>');
      dock.appendChild(b);
      on(b, 'click', function(){
        btns.forEach(function(o, k){ o.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
        say(s, items[i][0] + ' مفتوحة.', items[i][1] + ' is open.');
      });
      return b;
    });
    say(s, 'الرئيسية مفتوحة.', 'Home is open.');
    stage.appendChild(el);
  }
});

piece({
  id: 'nav-steps', cat: 'nav', accent: 'olive', form: 'frame',
  ar: 'خطوات بأربع محطات', en: 'Four steps',
  ar_note: 'الخطوة الماضية تُعلَّم بعلامة، والقادمة تُترك فارغة، والحالية ملوّنة. الضغط على أي محطة ينقلك إليها ويصفّر ما بعدها.',
  en_note: 'A finished step carries a tick, the next stays empty, and the current one takes the ink. Tapping any stop goes there and clears what comes after it.',
  tags: 'nav steps progress stepper wizard',
  keys_ar: 'Tab ينتقل بين المحطات، وEnter ينقلك إليها.',
  keys_en: 'Tab moves between stops; Enter goes there.',
  build: function(stage){
    var names = [['الرابط', 'Link'], ['الفحص', 'Scan'], ['النتيجة', 'Result'], ['التقرير', 'Report']];
    var el = mk('<div class="d-panel ns2">' +
      '<div class="ns2-l" role="list"></div>' +
      '<div class="ns2-b"><button class="ns2-n" type="button"></button><span class="ns2-t"></span></div>' +
    '</div>');
    var list = q(el, '.ns2-l'), next = q(el, '.ns2-n'), txt = q(el, '.ns2-t'), at = 1;
    var stops = names.map(function(n, i){
      var b = mk('<button class="ns2-s" type="button" role="listitem"><span class="ns2-d"></span><span class="ns2-n2">' + T(n[0], n[1]) + '</span></button>');
      list.appendChild(b);
      on(b, 'click', function(){ at = i; paint(); });
      return b;
    });
    function paint(){
      stops.forEach(function(b, i){
        b.setAttribute('data-st', i < at ? 'done' : (i === at ? 'now' : 'next'));
        b.setAttribute('aria-current', i === at ? 'step' : 'false');
      });
      say(txt, 'الخطوة ' + ar(at + 1) + ' من ٤', 'Step ' + (at + 1) + ' of 4');
      say(next, at === 3 ? 'تم' : 'التالي', at === 3 ? 'Done' : 'Next');
      next.disabled = at === 3;
    }
    on(next, 'click', function(){ if (at < 3){ at++; paint(); } });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'nav-depth', cat: 'nav', accent: 'rose', form: 'bare',
  ar: 'مسار يقول في أي عمق أنت وكم طوى',
  en: 'A path that says how deep you are and how much it folded',
  ar_note: 'ستّ درجات، والمسار يطوي الوسط حين يضيق ويقول كم درجة طوى. السطر تحته يقول المستوى الحالي وعدد ما بقي تحته، والنقر على درجة يعود إليها.',
  en_note: 'Six levels, and the path folds its middle when it runs short and says how many it folded. The line beneath gives the current level and what sits below it, and tapping a level goes back to it.',
  tags: 'nav breadcrumb depth level fold collapse path',
  keys_ar: 'الأسهم تنتقل بين الدرجات، وEnter ينزل إليها.',
  keys_en: 'The arrows move between the levels and Enter goes down to one.',
  build: function(stage){
    var LV = [['الرئيسية', 'Home'], ['المشاريع', 'Projects'], ['الموقع', 'Site'], ['المحتوى', 'Content'], ['المقالات', 'Articles'], ['هذا المقال', 'This article']];
    var at = 5, folded = true;
    var el = mk('<div class="d-panel nvd"><div class="nvd-p" role="navigation" aria-label="' + TA('المسار', 'Path') + '"></div>' +
      '<p class="nvd-s" role="status" aria-live="polite"></p>' +
      '<button class="nvd-f" type="button"></button></div>');
    var p = q(el, '.nvd-p'), s = q(el, '.nvd-s'), f = q(el, '.nvd-f');
    function paint(){
      p.innerHTML = '';
      var hide = folded && LV.length > 4;
      LV.forEach(function(lv, i){
        if (hide && i > 0 && i < LV.length - 2){
          if (i === 1){
            var m = mk('<button class="nvd-m" type="button" aria-label="' + TA('طوى ' + ar(LV.length - 3) + ' درجات', 'Folded ' + (LV.length - 3) + ' levels') + '">' + T('… ' + ar(LV.length - 3), '… ' + (LV.length - 3)) + '</button>');
            on(m, 'click', function(){ folded = false; paint(); });
            p.appendChild(m);
          }
          return;
        }
        var b = mk('<button class="nvd-l" type="button" data-at="' + (i === at ? '1' : '0') + '" aria-current="' + (i === at ? 'page' : 'false') + '">' + T(lv[0], lv[1]) + '</button>');
        on(b, 'click', function(){ at = i; paint(); });
        p.appendChild(b);
        if (i < LV.length - 1) p.appendChild(mk('<span class="nvd-d" aria-hidden="true">/</span>'));
      });
      say(f, folded ? 'أظهر المسار كله' : 'اطوِ وسط المسار', folded ? 'Show the whole path' : 'Fold the middle');
      f.setAttribute('aria-pressed', folded ? 'true' : 'false');
      var below = LV.length - 1 - at;
      say(s, 'المستوى ' + ar(at + 1) + ' من ' + ar(LV.length) + '، وتحته ' + ar(below) + '.', 'Level ' + (at + 1) + ' of ' + LV.length + ', with ' + below + ' below it.');
    }
    on(f, 'click', function(){ folded = !folded; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'nav-fan', cat: 'nav', accent: 'rose', form: 'round',
  ar: 'قائمة تفتح كالمروحة', en: 'A menu that fans open',
  ar_note: 'زرّ واحد في الوسط، والنقرة تُخرج أربعة حوله على قوس. الاختيار يعيدها إلى الوسط ويقول ما اخترته.',
  en_note: 'One button in the middle, and a tap brings four out around it on an arc. A choice sends them back and says what you chose.',
  tags: 'nav fan radial menu circle items',
  keys_ar: 'Enter يفتح ويغلق، والأسهم تنتقل بين العناصر.',
  keys_en: 'Enter opens and closes; the arrows move between the items.',
  build: function(stage){
    var items = [['قائمة', 'List'], ['صورة', 'Photo'], ['ملف', 'File'], ['رابط', 'Link']];
    var el = mk('<div class="d-panel nf"><button class="nf-c" type="button" aria-expanded="false" aria-label="' + TA('افتح', 'Open') + '">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>');
    var c = q(el, '.nf-c'), open = false, at = 0, chose = null;
    var kids = items.map(function(it, i){
      var b = mk('<button class="nf-i" type="button" tabindex="-1" data-i="' + i + '">' + T(it[0], it[1]) + '</button>');
      el.appendChild(b);
      on(b, 'click', function(e){
        e.stopPropagation();
        chose = it; open = false; paint();
      });
      return b;
    });
    var s = mk('<p class="nf-s"></p>');
    el.appendChild(s);
    function paint(){
      el.setAttribute('data-open', open ? '1' : '0');
      c.setAttribute('aria-expanded', open ? 'true' : 'false');
      kids.forEach(function(b, i){
        var a = -132 + i * 30;
        b.style.transform = open ? 'rotate(' + a + 'deg) translateY(-62px) rotate(' + (-a) + 'deg)' : 'translateY(0) scale(.8)';
        b.style.opacity = open ? '1' : '0';
        b.tabIndex = open ? 0 : -1;
      });
      if (open) say(s, 'أربعة خيارات خارج الزر.', 'Four choices out around the button.');
      else if (chose) say(s, 'اخترت: ' + chose[0] + '.', 'You chose: ' + chose[1] + '.');
      else say(s, 'افتح القائمة.', 'Open the menu.');
    }
    on(c, 'click', function(){ open = !open; paint(); });
    on(el, 'keydown', function(e){
      if (e.key === 'Escape' && open){ open = false; paint(); c.focus(); }
      else if (e.key === 'ArrowRight' && open){ at = (at + 1) % kids.length; kids[at].focus(); }
      else if (e.key === 'ArrowLeft' && open){ at = (at - 1 + kids.length) % kids.length; kids[at].focus(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'overlay-snap', cat: 'overlay', accent: 'teal', form: 'frame',
  ar: 'لوح يُسحب ويقول عند أي ارتفاع استقرّ',
  en: 'A sheet you drag that says where it settled',
  ar_note: 'اللوح ثلاث وقفات: نظرة عند الثلث، نصف عند الثلثين، وكامل. السحب يختار أقرب وقفة، والعنوان يقول النسبة وما تعنيه، والزرّ يفتحه ويغلقه.',
  en_note: 'The sheet has three stops: a peek at a third, a half at two thirds, and full. Dragging picks the nearest stop, the header gives the height and what it means, and the button opens and closes it.',
  tags: 'overlay sheet drawer drag snap height stops peek half full',
  keys_ar: 'الأسهم ترفع اللوح وتخفضه وقفة وقفة، وEnter يفتحه ويغلقه.',
  keys_en: 'The arrows move the sheet a stop at a time, and Enter opens and closes it.',
  build: function(stage){
    var STOPS = [0, 34, 68, 100], at = 1;
    var el = mk('<div class="osh"><div class="osh-s" data-at="1"><b class="osh-g" aria-hidden="true"></b>' +
      '<span class="osh-t">' + T('التفاصيل', 'Details') + '</span></div>' +
      '<div class="osh-r"><button class="osh-b" type="button" aria-expanded="true"></button>' +
      '<span class="osh-v" dir="ltr"></span></div>' +
      '<p class="osh-m" role="status" aria-live="polite"></p></div>');
    var sh = q(el, '.osh-s'), b = q(el, '.osh-b'), v = q(el, '.osh-v'), m = q(el, '.osh-m');
    function name(p){
      if (!p) return ['مغلق', 'Closed', 'closed'];
      if (p <= 40) return ['نظرة', 'A peek', 'peek'];
      if (p <= 75) return ['نصف', 'Half', 'half'];
      return ['كامل', 'Full', 'full'];
    }
    function paint(){
      var p = STOPS[at], nm = name(p);
      sh.style.height = (p ? p : 0) + '%';
      sh.setAttribute('data-at', String(at));
      sh.setAttribute('aria-hidden', p ? 'false' : 'true');
      v.textContent = TA(ar(p) + '٪', p + '%');
      b.setAttribute('aria-expanded', p ? 'true' : 'false');
      say(b, p ? 'أغلق اللوح' : 'افتح اللوح', p ? 'Close the sheet' : 'Open the sheet');
      m.innerHTML = p ? T('الارتفاع ' + ar(p) + '٪، والوقفة ' + nm[0] + '.', p + ' per cent, the ' + nm[2] + ' stop.')
                      : T('مغلق، ولا شيء ظاهر.', 'Closed, and nothing showing.');
    }
    on(b, 'click', function(){ at = at ? 0 : 1; paint(); });
    on(sh, 'pointerdown', function(e){
      var y0 = e.clientY, a0 = at, box = sh.parentNode.getBoundingClientRect();
      function move(ev){
        var d = (y0 - ev.clientY) / box.height * 100;
        var want = a0 ? STOPS[a0] + d : 0;
        var best = 0;
        STOPS.forEach(function(s){ if (Math.abs(s - want) < Math.abs(STOPS[best] - want)) best = STOPS.indexOf(s); });
        if (best !== at){ at = best; paint(); }
      }
      function up(){ document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'overlay-toast', cat: 'overlay', accent: 'teal', form: 'pill',
  ar: 'تنبيه فيه تراجع', en: 'A toast with an undo',
  ar_note: 'التنبيه يعدّ تنازليًا بالحلقة، فإن لم تلمس شيئًا مضى. التراجع في داخله لا في مكان آخر، فلا تبحث عنه قبل أن يختفي.',
  en_note: 'The toast counts down in its ring, and if you touch nothing it goes. The undo sits inside it rather than elsewhere, so you are not hunting for it before it vanishes.',
  tags: 'overlay toast snackbar undo timer notification',
  keys_ar: 'زرّ الإظهار ينشئ تنبيهًا، وTab يصل إلى التراجع.',
  keys_en: 'The show button raises a toast; Tab reaches the undo.',
  build: function(stage){
    var el = mk('<div class="d-panel ot">' +
      '<button class="ot-go" type="button">' + T('احذف ٣ عناصر', 'Delete 3 items') + '</button>' +
      '<div class="ot-t" data-on="0" role="status">' +
        '<svg class="ot-r" viewBox="0 0 28 28" aria-hidden="true"><circle class="ot-tr" cx="14" cy="14" r="11"/><circle class="ot-pr" cx="14" cy="14" r="11"/></svg>' +
        '<span class="ot-m"></span>' +
        '<button class="ot-u" type="button">' + T('تراجع', 'Undo') + '</button>' +
      '</div>' +
      '<p class="ot-s"></p>' +
    '</div>');
    var go = q(el, '.ot-go'), toast = q(el, '.ot-t'), pr = q(el, '.ot-pr'), m = q(el, '.ot-m'), u = q(el, '.ot-u'), s = q(el, '.ot-s');
    var C = 2 * Math.PI * 11, timer = null, tickT = null;
    pr.style.strokeDasharray = C;
    function hide(msg){
      toast.setAttribute('data-on', '0');
      say(m, msg || '', msg || '');
      if (timer) timer();
      if (tickT) tickT();
      pr.style.strokeDashoffset = 0;
    }
    function show(){
      toast.setAttribute('data-on', '1');
      say(m, 'حُذفت ٣ عناصر.', '3 items deleted.');
      say(s, 'يختفي بعد أربع ثوان.', 'It goes in four seconds.');
      var t0 = performance.now();
      if (tickT) tickT();
      tickT = loop(el, function(now){
        var p = clamp((now - t0) / 4000, 0, 1);
        pr.style.strokeDashoffset = C * (1 - p);
      });
      if (timer) timer();
      timer = later(function(){ hide('انتهى الوقت.'); say(s, 'انتهى الوقت.', 'The time ran out.'); }, 4000);
    }
    on(go, 'click', show);
    on(u, 'click', function(){ hide('أُعيدت العناصر.'); say(s, 'أُعيدت العناصر الثلاثة.', 'The three items are back.'); });
    say(s, 'اضغط الزر لترى التنبيه.', 'Press the button to raise the toast.');
    stage.appendChild(el);
  }
});

piece({
  id: 'overlay-confirm', cat: 'overlay', accent: 'rose', form: 'square',
  ar: 'تأكيد بالكتابة', en: 'A confirm you type',
  ar_note: 'الزرّ لا يعمل قبل أن تكتب الكلمة المطلوبة، والكلمة مكتوبة أمامك لا محفوظة في ذاكرتك. الخطأ هنا لا يُرجع بالضغط مرتين.',
  en_note: 'The button does nothing until you type the word asked for, and the word is written in front of you rather than left to memory. A mistake here is not undone by pressing twice.',
  tags: 'overlay confirm dialog destructive type verify modal',
  keys_ar: 'اكتب الكلمة ثم Enter.',
  keys_en: 'Type the word, then Enter.',
  build: function(stage){
    var el = mk('<div class="d-panel oc">' +
      '<p class="oc-t">' + T('حذف المساحة نهائيًا', 'Delete the space for good') + '</p>' +
      '<p class="oc-d">' + T('اكتب «حذف» لتُفتح لك الضغطة.', 'Type the word to unlock the press.') + '</p>' +
      '<div class="oc-w"><input class="oc-i" type="text" autocomplete="off" aria-label="' + TA('كلمة التأكيد', 'Confirm word') + '"></div>' +
      '<div class="oc-b"><button class="oc-x" type="button">' + T('إلغاء', 'Cancel') + '</button><button class="oc-g" type="button" disabled>' + T('احذف', 'Delete') + '</button></div>' +
      '<p class="oc-o"></p>' +
    '</div>');
    var inp = q(el, '.oc-i'), g = q(el, '.oc-g'), x = q(el, '.oc-x'), o = q(el, '.oc-o');
    var done = false;
    function check(){
      var v = inp.value.trim();
      var ok = v === 'حذف' || v.toLowerCase() === 'delete';
      g.disabled = !ok;
      el.setAttribute('data-ok', ok ? '1' : '0');
      if (done && !v) say(o, 'حُذفت المساحة، والضغطة أُغلقت من جديد.', 'The space is deleted, and the press is locked again.');
      else if (done) say(o, 'حُذفت المساحة، والكلمة ما زالت مكتوبة.', 'The space is deleted, and the word is still typed.');
      else say(o, ok ? 'الضغطة مفتوحة.' : 'الكلمة المطلوبة: حذف.', ok ? 'The press is unlocked.' : 'The word asked for: delete.');
    }
    on(inp, 'input', check);
    on(inp, 'keydown', function(e){ if (e.key === 'Enter' && !g.disabled) g.click(); });
    on(g, 'click', function(){ done = true; inp.value = ''; check(); });
    on(x, 'click', function(){ inp.value = ''; done = false; check(); });
    check();
    stage.appendChild(el);
  }
});

piece({
  id: 'overlay-delay', cat: 'overlay', accent: 'plum', form: 'square',
  ar: 'تلميح يقول كم انتظر قبل أن يظهر وأين وقف',
  en: 'A tip that says how long it waited and where it sat',
  ar_note: 'التلميح لا يظهر في الحال: له مهلة تضبطها بالشريط، ويقول كم انتظر وأين وقف بالنسبة للهدف وبأي فراغ. مهلة طويلة تُقرأ كما هي، ولا تُخفى.',
  en_note: 'The tip does not appear at once: it has a delay you set with the slider, and it says how long it waited, where it sat against the target, and with what gap. A long delay reads as it is, and is not hidden.',
  tags: 'overlay tooltip delay wait placement gap ms hover',
  keys_ar: 'مرّر على الزر أو ركّز عليه، والشريط يضبط المهلة.',
  keys_en: 'Hover or focus the button; the slider sets the delay.',
  build: function(stage){
    var el = mk('<div class="d-panel odl"><div class="odl-w"><button class="odl-b" type="button">' + T('مرّر عليّ', 'Hover me') + '</button>' +
      '<span class="odl-t" role="tooltip" hidden>' + T('هذا هو التلميح', 'This is the tip') + '</span></div>' +
      '<div class="odl-r"><input class="odl-i" type="range" min="0" max="1200" step="100" value="400" aria-label="' + TA('المهلة', 'Delay') + '"><span class="odl-n" dir="ltr"></span></div>' +
      '<p class="odl-s" role="status" aria-live="polite"></p></div>');
    var b = q(el, '.odl-b'), t = q(el, '.odl-t'), i = q(el, '.odl-i'), n = q(el, '.odl-n'), s = q(el, '.odl-s'), tm = 0;
    function paint(){
      var d = parseInt(i.value, 10);
      n.textContent = TA(ar(d) + ' ملّي', d + ' ms');
      el.setAttribute('data-gap', '8');
      say(s, d ? 'ينتظر ' + ar(d) + ' ملّي ثانية قبل الظهور، ويقف فوق الزر بفراغ ' + ar(8) + '.' : 'يظهر في الحال، وفوق الزر بفراغ ' + ar(8) + '.',
        d ? 'It waits ' + d + ' ms before showing, and sits 8 above the button.' : 'It shows at once, 8 above the button.');
    }
    function show(){ clearTimeout(tm); tm = setTimeout(function(){ t.hidden = false; el.setAttribute('data-shown', '1'); }, parseInt(i.value, 10)); }
    function hide(){ clearTimeout(tm); t.hidden = true; el.setAttribute('data-shown', '0'); }
    on(b, 'pointerenter', show); on(b, 'focus', show);
    on(b, 'pointerleave', hide); on(b, 'blur', hide);
    on(i, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'overlay-menu', cat: 'overlay', accent: 'plum', form: 'frame',
  ar: 'قائمة عند موضع النقر', en: 'A menu where you clicked',
  ar_note: 'القائمة تُفتح عند النقطة التي نقرتها لا في وسط الشاشة، وتُقلَب إلى الجهة الأخرى إن لم يبق لها مكان. الأسهم تنتقل، وEsc يغلق.',
  en_note: 'The menu opens at the point you clicked rather than the middle of the screen, and flips to the other side when there is no room. The arrows move; Escape closes it.',
  tags: 'overlay context menu right click position keyboard',
  keys_ar: 'انقر في المساحة، ثم الأسهم وEnter. Esc يغلق.',
  keys_en: 'Click the area, then arrows and Enter. Escape closes.',
  build: function(stage){
    var items = [['افتح', 'Open'], ['انسخ الرابط', 'Copy link'], ['أعد التسمية', 'Rename'], ['احذف', 'Delete']];
    var el = mk('<div class="d-panel om">' +
      '<div class="om-a"><span class="om-h">' + T('انقر في أي مكان هنا', 'Click anywhere here') + '</span></div>' +
      '<ul class="om-m" role="menu"></ul>' +
      '<p class="om-s"></p>' +
    '</div>');
    var area = q(el, '.om-a'), menu = q(el, '.om-m'), s = q(el, '.om-s'), rows = [];
    items.forEach(function(it){
      var li = mk('<li role="none"><button class="om-i" type="button" role="menuitem">' + T(it[0], it[1]) + '</button></li>');
      menu.appendChild(li);
      var b = q(li, '.om-i');
      rows.push(b);
      on(b, 'click', function(){ say(s, 'نُفّذ: ' + it[0] + '.', 'Ran: ' + it[1] + '.'); close(); });
    });
    function open(x, y){
      var box = area.getBoundingClientRect();
      var w = menu.offsetWidth || 140, h = menu.offsetHeight || 120;
      var left = clamp(x, 4, Math.max(4, box.width - w - 4));
      var top = y + h > box.height ? Math.max(4, y - h) : y;
      menu.style.insetInlineStart = left + 'px';
      menu.style.top = top + 'px';
      el.setAttribute('data-open', '1');
      rows[0].focus();
    }
    function close(){ el.setAttribute('data-open', '0'); }
    on(area, 'click', function(e){
      var r = area.getBoundingClientRect();
      open(e.clientX - r.left, e.clientY - r.top);
    });
    on(area, 'contextmenu', function(e){ e.preventDefault(); var r = area.getBoundingClientRect(); open(e.clientX - r.left, e.clientY - r.top); });
    on(el, 'keydown', function(e){
      var i = rows.indexOf(document.activeElement);
      if (e.key === 'Escape'){ e.preventDefault(); close(); area.focus(); }
      else if (e.key === 'ArrowDown' && i >= 0){ e.preventDefault(); rows[(i + 1) % rows.length].focus(); }
      else if (e.key === 'ArrowUp' && i >= 0){ e.preventDefault(); rows[(i - 1 + rows.length) % rows.length].focus(); }
    });
    say(s, 'لم تُنفّذ قائمة بعد.', 'No menu has run yet.');
    stage.appendChild(el);
  }
});
})();
