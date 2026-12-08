/* Lists. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later, drag = K.drag;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'list-command', cat: 'list', accent: 'plum', form: 'frame',
  ar: 'لوحة أوامر بمفاتيحها', en: 'A command list with its keys',
  ar_note: 'كل أمر مكتوب بجانبه مفتاحه، فمن يتردّد في الاسم يجد المفتاح. الترشيح يعمل على العربي والإنجليزي، والسهمان ينتقلان والـEsc يمسح.',
  en_note: 'Every command carries its key beside it, so someone unsure of the name can use the key. Filtering works in both languages, the arrows move and Escape clears.',
  tags: 'list command palette keyboard shortcut filter search',
  keys_ar: 'السهمان ينتقلان، وEnter ينفّذ، وEsc يمسح ما كتبت.',
  keys_en: 'Arrows move, Enter runs, Escape clears what you typed.',
  build: function(stage){
    var cmds = [
      ['افحص هذا الرابط', 'Scan this link', 'S'], ['افحص بعمق', 'Deep scan', 'D'],
      ['افتح الإحصائيات', 'Open the statistics', 'I'], ['انسخ التقرير', 'Copy the report', 'C'],
      ['أعد الفحص', 'Run it again', 'R']
    ];
    var el = mk('<div class="d-panel lc">' +
      '<div class="lc-w"><input class="lc-i" type="text" placeholder="' + TA('اكتب أمرًا…', 'Type a command…') + '" role="combobox" aria-expanded="true" aria-label="' + TA('أوامر', 'Commands') + '"></div>' +
      '<ul class="lc-l" role="listbox"></ul>' +
      '<p class="lc-s"></p>' +
    '</div>');
    var inp = q(el, '.lc-i'), list = q(el, '.lc-l'), s = q(el, '.lc-s'), at = 0, ran = '';
    inp.setAttribute('data-ph-ar', 'اكتب أمرًا…'); inp.setAttribute('data-ph-en', 'Type a command…');
    function rows(){
      var v = inp.value.trim().toLowerCase();
      return cmds.filter(function(c){ return !v || c[0].indexOf(v) >= 0 || c[1].toLowerCase().indexOf(v) >= 0; });
    }
    function paint(){
      var r = rows();
      at = clamp(at, 0, Math.max(0, r.length - 1));
      list.innerHTML = r.map(function(c, i){
        return '<li class="lc-o' + (i === at ? ' at' : '') + '" role="option" aria-selected="' + (i === at) + '">' +
          '<span class="lc-n">' + T(c[0], c[1]) + '</span><kbd class="lc-k">' + c[2] + '</kbd></li>';
      }).join('') || '<li class="lc-e">' + T('لا أمر بهذا الاسم', 'No command by that name') + '</li>';
      var n = r.length, tot = cmds.length;
      var cAr = n === 0 ? 'لا أمر مطابق من ' + ar(tot) + '.' : n === 1 ? 'أمر واحد من ' + ar(tot) + '.' :
                n === 2 ? 'أمران من ' + ar(tot) + '.' : ar(n) + ' من ' + ar(tot) + ' أوامر.';
      var cEn = n + ' of ' + tot + (n === 1 ? ' command.' : ' commands.');
      say(s, ran ? 'نُفّذ: ' + ran + '.' : cAr + ' السهمان ينتقلان.',
             ran ? 'Ran: ' + ran + '.' : cEn + ' The arrows move.');
    }
    function run(){
      var r = rows();
      if (!r.length) return;
      ran = K.lang() === 'en' ? r[at][1] : r[at][0];
      paint();
    }
    on(inp, 'input', function(){ at = 0; paint(); });
    on(inp, 'keydown', function(e){
      var n = rows().length;
      if (e.key === 'ArrowDown'){ e.preventDefault(); at = (at + 1) % Math.max(1, n); paint(); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); at = (at - 1 + n) % Math.max(1, n); paint(); }
      else if (e.key === 'Enter'){ e.preventDefault(); run(); }
      else if (e.key === 'Escape'){ inp.value = ''; at = 0; ran = ''; paint(); }
    });
    on(list, 'pointerdown', function(e){
      var li = e.target.closest ? e.target.closest('.lc-o') : null;
      if (!li) return;
      e.preventDefault();
      at = qa(list, '.lc-o').indexOf(li);
      run();
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'list-reorder', cat: 'list', accent: 'vermilion', form: 'square',
  ar: 'قائمة تُرتّب بالسحب', en: 'A list you put in order',
  ar_note: 'الصفّ الذي تسحبه يرتفع عن غيره، والصفوف الأخرى تنزاح لتصنع له مكانًا. الترتيب يُرى أثناء السحب لا بعده.',
  en_note: 'The row you drag lifts off the others, and the rest move aside to make room for it. The new order is visible while you drag rather than after.',
  tags: 'list reorder drag sort rows order',
  keys_ar: 'السهمان لأعلى وأسفل ينقلان الصفّ المختار.',
  keys_en: 'Up and down arrows move the selected row.',
  build: function(stage){
    var items = [['الفحص', 'Scan'], ['الإحصائيات', 'Statistics'], ['التصاميم', 'Designs'], ['عن الموقع', 'About']];
    var el = mk('<div class="d-panel lr"><div class="lr-b"></div><p class="lr-s"></p></div>');
    var box = q(el, '.lr-b'), s = q(el, '.lr-s'), order = [0, 1, 2, 3], H = 46, dragging = -1;
    var rows = items.map(function(it, i){
      var r = mk('<div class="lr-r" data-i="' + i + '"><span class="lr-g" aria-hidden="true">⋮⋮</span><span class="lr-t">' + T(it[0], it[1]) + '</span></div>');
      box.appendChild(r);
      return r;
    });
    box.style.height = (items.length * H) + 'px';
    function paint(anim){
      order.forEach(function(idx, pos){
        var r = rows[idx];
        r.style.transform = 'translateY(' + (pos * H) + 'px)';
        r.style.zIndex = String(idx === dragging ? 5 : 1);
        r.setAttribute('data-drag', idx === dragging ? '1' : '0');
        r.style.transition = anim && idx !== dragging ? 'transform .18s cubic-bezier(.22,1,.36,1)' : 'none';
      });
      say(s, 'الترتيب: ' + order.map(function(i){ return items[i][0]; }).join('، ') + '.',
        'Order: ' + order.map(function(i){ return items[i][1]; }).join(', ') + '.');
    }
    var startY = 0, startPos = 0;
    rows.forEach(function(r, i){
      on(r, 'pointerdown', function(e){
        dragging = i; startY = e.clientY; startPos = order.indexOf(i);
        try { r.setPointerCapture(e.pointerId); } catch(err){}
        r.setAttribute('data-grab', '1');
        e.preventDefault();
        paint(false);
      });
      on(r, 'pointermove', function(e){
        if (dragging !== i) return;
        var dy = e.clientY - startY;
        var pos = clamp(Math.round(startPos + dy / H), 0, order.length - 1);
        var cur = order.indexOf(i);
        if (pos !== cur){
          order.splice(cur, 1);
          order.splice(pos, 0, i);
          paint(true);
        }
      });
      on(r, 'pointerup', function(){ dragging = -1; r.removeAttribute('data-grab'); paint(true); });
      on(r, 'pointercancel', function(){ dragging = -1; r.removeAttribute('data-grab'); paint(true); });
      r.setAttribute('tabindex', '0');
      on(r, 'keydown', function(e){
        var cur = order.indexOf(i);
        if (e.key === 'ArrowUp' && cur > 0){ e.preventDefault(); order.splice(cur, 1); order.splice(cur - 1, 0, i); paint(true); }
        else if (e.key === 'ArrowDown' && cur < order.length - 1){ e.preventDefault(); order.splice(cur, 1); order.splice(cur + 1, 0, i); paint(true); }
      });
    });
    paint(false);
    stage.appendChild(el);
  }
});

piece({
  id: 'list-check', cat: 'list', accent: 'olive', form: 'pill',
  ar: 'قائمة تُشطب', en: 'A list you strike through',
  ar_note: 'الخطّ يُرسم على السطر بعد أن تُعلّمه، فيقول إنه أُنجز لا إنه اختفى. العدّاد فوق يقول كم بقي لا كم مضى فقط.',
  en_note: 'The line is drawn across the item after you tick it, saying it is done rather than that it is gone. The count above says what is left as well as what is done.',
  tags: 'list checklist todo check strike done count',
  keys_ar: 'المسافة أو Enter تعلّم السطر وتلغيه.',
  keys_en: 'Space or Enter ticks and unticks the line.',
  build: function(stage){
    var items = [['افحص الرئيسية', 'Scan the home page'], ['أصلح التباين', 'Fix the contrast'], ['اقرأ التقرير', 'Read the report']];
    var el = mk('<div class="d-panel lk"><div class="lk-h"><span class="lk-t">' + T('قبل النشر', 'Before shipping') + '</span><span class="lk-c"></span></div><div class="lk-l"></div></div>');
    var list = q(el, '.lk-l'), c = q(el, '.lk-c'), done = [0, 0, 0];
    var rows = items.map(function(it, i){
      var b = mk('<button class="lk-i" type="button" aria-pressed="false"><span class="lk-x" aria-hidden="true"></span><span class="lk-n">' + T(it[0], it[1]) + '</span></button>');
      list.appendChild(b);
      on(b, 'click', function(){ done[i] = done[i] ? 0 : 1; paint(); });
      return b;
    });
    function paint(){
      rows.forEach(function(b, i){
        b.setAttribute('aria-pressed', done[i] ? 'true' : 'false');
        b.setAttribute('data-done', done[i] ? '1' : '0');
      });
      var n = done.filter(Boolean).length;
      say(c, ar(n) + ' من ٣', n + ' of 3');
      el.setAttribute('data-all', n === 3 ? '1' : '0');
    }
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'list-hidden', cat: 'list', accent: 'plum', form: 'pill',
  ar: 'قائمة مطويّة تقول كم سطرًا تخفي',
  en: 'A folded list that says how many rows it hides',
  ar_note: 'ثلاثة أقسام، كل قسم مطويّ يقول كم بندًا يخفي قبل أن تفتحه، ويقول كم بندًا أظهر بعد الفتح. والعدّاد في العنوان يجمع ما هو ظاهر الآن.',
  en_note: 'Three sections, each folded one saying how many rows it hides before you open it, and how many it shows after. The counter in the header adds up what is visible now.',
  tags: 'list accordion fold hidden count rows disclosure',
  keys_ar: 'Enter أو المسافة يفتح القسم، والعدّاد في العنوان يتبع.',
  keys_en: 'Enter or space opens a section, and the counter in the header follows.',
  build: function(stage){
    var SEC = [
      [['تقرير آذار', 'March report'], ['فاتورة الكهرباء', 'Electricity bill'], ['عقد الإيجار', 'Lease contract']],
      [['ملاحظات الاجتماع', 'Meeting notes'], ['خطة الربع', 'Quarter plan']],
      [['إيصال الشراء', 'Purchase receipt']]
    ];
    var el = mk('<div class="d-panel lhd"><div class="x-hd"><span class="x-t">' + T('المستندات', 'Documents') + '</span><span class="x-k lhd-k"></span></div>' +
      '<div class="lhd-l"></div><p class="lhd-s" role="status" aria-live="polite"></p></div>');
    var l = q(el, '.lhd-l'), k = q(el, '.lhd-k'), s = q(el, '.lhd-s'), open = SEC.map(function(){ return false; });
    function paint(){
      l.innerHTML = '';
      var shown = 0;
      SEC.forEach(function(rows, i){
        var b = mk('<button class="lhd-b" type="button" aria-expanded="' + (open[i] ? 'true' : 'false') + '"><span class="lhd-t">' +
          T('القسم ' + ar(i + 1), 'Section ' + (i + 1)) + '</span><span class="lhd-n">' +
          (open[i] ? T('يُظهر ' + ar(rows.length), 'showing ' + rows.length) : T('يخفي ' + ar(rows.length), 'hiding ' + rows.length)) + '</span></button>');
        on(b, 'click', function(){ open[i] = !open[i]; paint(); });
        l.appendChild(b);
        var box = mk('<div class="lhd-x" data-open="' + (open[i] ? '1' : '0') + '"></div>');
        rows.forEach(function(r){ box.appendChild(mk('<span class="lhd-r">' + T(r[0], r[1]) + '</span>')); });
        l.appendChild(box);
        shown += open[i] ? rows.length : 0;
      });
      var hidden = SEC.reduce(function(a, r){ return a + r.length; }, 0) - shown;
      say(k, 'ظاهر ' + ar(shown) + ' · مخفي ' + ar(hidden), shown + ' shown · ' + hidden + ' hidden');
      say(s, hidden ? 'الأقسام المطويّة تخفي ' + ar(hidden) + '.' : 'كل الأقسام مفتوحة.', hidden ? 'The folded sections hide ' + hidden + '.' : 'Every section is open.');
    }
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'list-swipe', cat: 'list', accent: 'rose', form: 'frame',
  ar: 'سطر يُسحب ليُحذف', en: 'A row you pull to delete',
  ar_note: 'الحذف لا يقع بالخطأ: تحتاج أن تسحب أكثر من ثلث السطر. وإن وقع، بقي التراجع في مكانه تحته مباشرة.',
  en_note: 'A delete does not happen by accident: you have to pull more than a third of the row. And if it does, the undo stays right underneath it.',
  tags: 'list swipe delete row undo gesture',
  keys_ar: 'زرّ الحذف يعمل بالمسافة، والسهم الأيسر يسحب السطر.',
  keys_en: 'The delete button takes Space; the left arrow pulls the row.',
  build: function(stage){
    var el = mk('<div class="d-panel lw">' +
      '<div class="lw-w"><div class="lw-z" aria-hidden="true">' + T('احذف', 'Delete') + '</div>' +
        '<div class="lw-r"><span class="lw-t">' + T('مسودّة قديمة', 'An old draft') + '</span><span class="lw-d">' + T('١٢ نوفمبر', '12 Nov') + '</span></div>' +
      '</div>' +
      '<div class="lw-a"><button class="lw-b" type="button">' + T('حذف', 'Delete') + '</button><span class="lw-s"></span></div>' +
    '</div>');
    var row = q(el, '.lw-r'), b = q(el, '.lw-b'), s = q(el, '.lw-s'), gone = false;
    function paint(){
      el.setAttribute('data-gone', gone ? '1' : '0');
      say(s, gone ? 'حُذفت المسودّة. اضغط الزر لعودتها.' : 'اسحب السطر، أو اضغط الزر.', gone ? 'The draft is gone. Press the button to bring it back.' : 'Pull the row, or press the button.');
      say(b, gone ? 'تراجع' : 'حذف', gone ? 'Undo' : 'Delete');
    }
    drag(row, {
      move: function(e, p){
        if (gone) return;
        var f = Math.abs(p.f - 0.5) * 2;
        row.style.transform = 'translateX(' + (-f * 78) + '%)';
        el.setAttribute('data-armed', f > 0.34 ? '1' : '0');
      },
      up: function(e, p){
        if (gone) return;
        var f = Math.abs(p.f - 0.5) * 2;
        if (f > 0.34){ gone = true; }
        row.style.transform = '';
        el.removeAttribute('data-armed');
        paint();
      }
    });
    on(b, 'click', function(){ gone = !gone; paint(); });
    paint();
    stage.appendChild(el);
  }
});
})();
