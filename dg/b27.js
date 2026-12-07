/* Cards, fifth batch: five that keep a state you can undo or count. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'card-settings', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'بطاقة تجمع إعداداتها', en: 'A card that totals its settings',
  ar_note: 'ثلاثة مفاتيح وسطر واحد يقول كم منها مفعّل. لا تُقرأ الحالة من مواضع المقابض، بل من عدد مكتوب.',
  en_note: 'Three switches and one line that says how many are on. The state is not read from the position of the knobs, it is written as a number.',
  tags: 'card settings switches rows summary count',
  keys_ar: 'المسافة تبدّل المفتاح، والعدد يتبعه.',
  keys_en: 'Space flips a switch and the count follows.',
  build: function(stage){
    var rowsAr = ['الإشعارات', 'الوضع الليلي', 'التحديث التلقائي'], rowsEn = ['Notifications','Dark mode','Automatic updates'];
    var el = mk('<div class="d-panel cst">' +
      '<b class="cst-t">' + T('الإعدادات', 'Settings') + '</b>' +
      rowsAr.map(function(t,i){
        return '<label class="cst-r"><span>' + T(t, rowsEn[i]) + '</span><input type="checkbox" class="cst-k"' + (i < 2 ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
      }).join('') +
      '<span class="cst-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var ks = [].slice.call(el.querySelectorAll('.cst-k')), s = q(el,'.cst-s');
    function paint(){
      var onN = ks.filter(function(k){ return k.checked; }).length;
      el.setAttribute('data-on', String(onN));
      say(s, onN === 0 ? 'كلها متوقفة.' : (onN === 1 ? 'واحد مفعّل من ثلاثة.' : (onN === 2 ? 'اثنان مفعّلان من ثلاثة.' : 'الثلاثة مفعّلة.')),
        onN === 0 ? 'All are off.' : (onN === 1 ? 'One of three is on.' : (onN === 2 ? 'Two of three are on.' : 'All three are on.')));
    }
    ks.forEach(function(k){ on(k,'change',paint); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-empty', cat: 'card', accent: 'olive', form: 'square',
  ar: 'بطاقة فارغة تملأ نفسها', en: 'An empty card that fills itself',
  ar_note: 'الفراغ ليس خطأ: البطاقة تقول ما ينقص وتعطي فعلًا واحدًا. الضغط يضيف أول عنصر، وزرّ الإفراغ يعيدها إلى ما كانت.',
  en_note: 'The emptiness is not an error: the card says what is missing and offers one action. A press adds the first item, and a clear button returns it to what it was.',
  tags: 'card empty state zero add first item clear',
  keys_ar: 'أضف أول عنصر، ثم أفرغ لتعود.',
  keys_en: 'Add a first item, then clear to return.',
  build: function(stage){
    var el = mk('<div class="d-panel cem">' +
      '<b class="cem-t">' + T('ملاحظات المشروع', 'Project notes') + '</b>' +
      '<div class="cem-body"></div>' +
      '<div class="cem-a"><button class="cem-add" type="button"></button><button class="cem-clr" type="button"></button></div>' +
      '<span class="cem-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var body = q(el,'.cem-body'), add = q(el,'.cem-add'), clr = q(el,'.cem-clr'), s = q(el,'.cem-s');
    var n = 0;
    say(add, 'أضف أول ملاحظة', 'Add the first note');
    say(clr, 'أفرغ', 'Clear');
    function paint(){
      el.setAttribute('data-n', String(n));
      if (!n) {
        body.innerHTML = '<div class="cem-zero"><span>' + T('لا ملاحظات بعد.', 'No notes yet.') + '</span><em>' + T('ابدأ بواحدة، وستظهر هنا.', 'Start with one and it will appear here.') + '</em></div>';
      } else {
        var rows = '';
        for (var i = 1; i <= n; i++) rows += '<div class="cem-r">' + T('ملاحظة ' + ar(i), 'Note ' + i) + '</div>';
        body.innerHTML = rows;
      }
      clr.disabled = n === 0;
      say(add, n ? 'أضف أخرى' : 'أضف أول ملاحظة', n ? 'Add another' : 'Add the first note');
    }
    on(add,'click',function(){ n++; paint(); say(s, 'صار في البطاقة ' + ar(n) + '.', 'The card now holds ' + n + '.'); });
    on(clr,'click',function(){ n = 0; paint(); say(s, 'أُفرغت البطاقة.', 'The card was cleared.'); });
    paint();
    say(s, 'البطاقة فارغة، والفعل واحد.', 'The card is empty and there is one action.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-cover', cat: 'card', accent: 'rose', form: 'frame',
  ar: 'بطاقة تختار غلافها', en: 'A card that picks its cover',
  ar_note: 'ثلاثة ألوان، والاختيار يبدّل الغلاف والسطر معه. اللون المختار مُعلَّم بحلقة لا باللون وحده.',
  en_note: 'Three colours, and the choice changes the cover and the line under it. The chosen one is marked with a ring, not by colour alone.',
  tags: 'card cover colour swatch pick theme ring',
  keys_ar: 'كل دائرة لون، والمختار مُعلَّم.',
  keys_en: 'Each dot is a colour and the chosen one is ringed.',
  build: function(stage){
    var cols = [{k:'teal', ar:'فيروزي', en:'Teal', c:'#1F4A44'}, {k:'olive', ar:'زيتوني', en:'Olive', c:'#4E5A1B'}, {k:'rose', ar:'وردي', en:'Rose', c:'#7A2B3A'}];
    var el = mk('<div class="d-panel ccv">' +
      '<div class="ccv-band"></div>' +
      '<b class="ccv-t">' + T('لون الغلاف', 'The cover colour') + '</b>' +
      '<div class="ccv-r">' + cols.map(function(c,i){
        return '<button type="button" class="ccv-o" data-i="' + i + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '" aria-label="' + TA(c.ar, c.en) + '" style="background:' + c.c + '"></button>';
      }).join('') + '</div>' +
      '<span class="ccv-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var band = q(el,'.ccv-band'), os = [].slice.call(el.querySelectorAll('.ccv-o')), s = q(el,'.ccv-s'), pick = 0;
    function paint(){
      band.style.background = cols[pick].c;
      os.forEach(function(o,i){ o.setAttribute('aria-pressed', i === pick ? 'true' : 'false'); });
      el.setAttribute('data-pick', String(pick));
    }
    os.forEach(function(o,i){ on(o,'click',function(){
      pick = i; paint();
      say(s, 'الغلاف ' + cols[i].ar + '.', 'The cover is ' + cols[i].en.toLowerCase() + '.');
    }); });
    paint();
    say(s, 'الغلاف فيروزي.', 'The cover is teal.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-legend', cat: 'card', accent: 'teal', form: 'square',
  ar: 'بطاقة تُخفي سلسلة', en: 'A card that hides a series',
  ar_note: 'أربعة أعمدة وأربعة مفاتيح: إطفاء مفتاح يُخفي عموده ويقول أي سلسلة أُخفيت. لا يُحذف الرقم، بل يخرج من الرسم.',
  en_note: 'Four bars and four keys: turning a key off hides its bar and names the series that left. The number is not deleted, it leaves the drawing.',
  tags: 'card legend chart series filter hide bars toggle',
  keys_ar: 'كل مفتاح يُظهر سلسلته أو يُخفيها.',
  keys_en: 'Each key shows or hides its series.',
  build: function(stage){
    var ser = [{ar:'السبت', en:'Sat', v:60}, {ar:'الأحد', en:'Sun', v:95}, {ar:'الاثنين', en:'Mon', v:45}, {ar:'الثلاثاء', en:'Tue', v:78}];
    var bars = ser.map(function(x,i){ return '<span class="clg-b" data-i="' + i + '" style="height:' + x.v + '%" title="' + TA(x.ar, x.en) + '"></span>'; }).join('');
    var keys = ser.map(function(x,i){ return '<button type="button" class="clg-k" data-i="' + i + '" aria-pressed="true">' + T(x.ar, x.en) + '</button>'; }).join('');
    var el = mk('<div class="d-panel clg">' +
      '<b class="clg-t">' + T('الزيارات هذا الأسبوع', 'Visits this week') + '</b>' +
      '<div class="clg-c">' + bars + '</div>' +
      '<div class="clg-l">' + keys + '</div>' +
      '<span class="clg-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var bs = [].slice.call(el.querySelectorAll('.clg-b')), ks = [].slice.call(el.querySelectorAll('.clg-k')), s = q(el,'.clg-s');
    var live = ser.map(function(){ return true; });
    function paint(){
      bs.forEach(function(b,i){ b.setAttribute('data-off', live[i] ? '0' : '1'); });
      ks.forEach(function(k,i){ k.setAttribute('aria-pressed', live[i] ? 'true' : 'false'); });
      el.setAttribute('data-shown', String(live.filter(Boolean).length));
    }
    ks.forEach(function(k,i){ on(k,'click',function(){
      live[i] = !live[i]; paint();
      say(s, (live[i] ? 'أُظهر ' : 'أُخفي ') + ser[i].ar + '، وبقي ' + ar(live.filter(Boolean).length) + ' من ' + ar(4) + '.',
        (live[i] ? 'Shown: ' : 'Hidden: ') + ser[i].en + ', ' + live.filter(Boolean).length + ' of 4 remain.');
    }); });
    paint();
    say(s, 'الأربعة ظاهرة.', 'All four are shown.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-undo', cat: 'card', accent: 'vermilion', form: 'frame',
  ar: 'بطاقة تسمح بالتراجع', en: 'A card that lets you take it back',
  ar_note: 'الإزالة لا تختفي في الصمت: يظهر سطر يقول ما أُزيل وفيه زرّ تراجع. الضغط يعيد البند إلى مكانه.',
  en_note: 'Removing something does not vanish quietly: a line says what was removed and carries an undo button. A press puts the item back where it was.',
  tags: 'card undo remove restore row delete toast',
  keys_ar: 'أزل البند، ثم تراجع ليعود.',
  keys_en: 'Remove a row, then undo to bring it back.',
  build: function(stage){
    var rowsAr = ['بند أول', 'بند ثان'], rowsEn = ['First row','Second row'];
    var el = mk('<div class="d-panel cun">' +
      '<b class="cun-t">' + T('المرفقات', 'Attachments') + '</b>' +
      rowsAr.map(function(t,i){ return '<div class="cun-r" data-i="' + i + '"><span>' + T(t, rowsEn[i]) + '</span><button type="button" class="cun-x" aria-label="' + TA('أزل ' + t, 'Remove ' + rowsEn[i]) + '">×</button></div>'; }).join('') +
      '<div class="cun-u" hidden><span class="cun-w"></span><button type="button" class="cun-back">' + T('تراجع', 'Undo') + '</button></div>' +
      '<span class="cun-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var rows = [].slice.call(el.querySelectorAll('.cun-r')), u = q(el,'.cun-u'), w = q(el,'.cun-w'), back = q(el,'.cun-back'), s = q(el,'.cun-s');
    var gone = -1;
    function paint(){
      rows.forEach(function(r,i){ r.hidden = i === gone; });
      u.hidden = gone < 0;
      el.setAttribute('data-gone', String(gone));
    }
    rows.forEach(function(r,i){
      on(q(r,'.cun-x'),'click',function(){
        if (gone >= 0) { say(s, 'تراجع عن الأول أولًا.', 'Undo the first removal first.'); return; }
        gone = i; paint();
        say(w, 'أُزيل ' + rowsAr[i] + '.', rowsEn[i] + ' was removed.');
        say(s, 'أُزيل بند، ويمكن التراجع.', 'A row was removed and can be undone.');
      });
    });
    on(back,'click',function(){
      if (gone < 0) return;
      var name = rowsAr[gone]; gone = -1; paint();
      say(s, 'أُعيد ' + name + ' إلى مكانه.', 'It was put back where it was.');
    });
    paint();
    say(s, 'بندان، ولا شيء أُزيل.', 'Two rows and nothing removed.');
    stage.appendChild(el);
  }
});
})();
