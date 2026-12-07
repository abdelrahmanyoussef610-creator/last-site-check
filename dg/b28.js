/* Cards, sixth batch: three that finish the category. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'card-share', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'بطاقة تُرسل من نفسها', en: 'A card that sends from itself',
  ar_note: 'ثلاث جهات، والضغط على واحدة يقول إلى أين ذهب الرابط. لا نافذة تُفتح فوق الصفحة ولا عودة إلى موضع مفقود.',
  en_note: 'Three destinations, and a press says where the link went. No window opens over the page, and no place is lost on the way back.',
  tags: 'card share send link targets inline',
  keys_ar: 'كل جهة زر، والحالة تقول أين ذهب.',
  keys_en: 'Each destination is a button and the status says where it went.',
  build: function(stage){
    var tg = [{ar:'رسالة', en:'Message'}, {ar:'بريد', en:'Mail'}, {ar:'نسخ الرابط', en:'Copy link'}];
    var el = mk('<div class="d-panel csh">' +
      '<b class="csh-t">' + T('شارك التقرير', 'Share the report') + '</b>' +
      '<div class="csh-r">' + tg.map(function(t,i){ return '<button type="button" class="csh-o" data-i="' + i + '">' + T(t.ar, t.en) + '</button>'; }).join('') + '</div>' +
      '<span class="csh-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var os = [].slice.call(el.querySelectorAll('.csh-o')), s = q(el,'.csh-s');
    os.forEach(function(o,i){
      on(o,'click',function(){
        os.forEach(function(x,j){ x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        el.setAttribute('data-to', String(i));
        say(s, i === 2 ? 'نُسخ الرابط.' : 'أُرسل إلى ' + tg[i].ar + '.', i === 2 ? 'The link was copied.' : 'Sent to ' + tg[i].en.toLowerCase() + '.');
      });
    });
    say(s, 'لم يُرسل شيء بعد.', 'Nothing has been sent yet.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-bulk', cat: 'card', accent: 'olive', form: 'square',
  ar: 'بطاقة تحدّد الكل', en: 'A card that selects all',
  ar_note: 'خمسة صفوف ومفتاح واحد يحدّدها كلها أو يفرغها، والعدد مكتوب. المفتاح يعرف حالته الثلاث: لا شيء، بعضها، كلها.',
  en_note: 'Five rows and one key that selects them all or clears them, with the count written. The key knows its three states: none, some, all.',
  tags: 'card bulk select all checkbox count indeterminate',
  keys_ar: 'المفتاح الأعلى يحدّد الكل، وكل صف خانته.',
  keys_en: 'The top key selects all and each row has its own box.',
  build: function(stage){
    var rowsAr = ['الفاتورة ٤٨٢', 'الفاتورة ٤٨٣', 'الفاتورة ٤٨٤', 'الفاتورة ٤٨٥'], rowsEn = ['Invoice 482','Invoice 483','Invoice 484','Invoice 485'];
    var el = mk('<div class="d-panel cbk">' +
      '<label class="cbk-all"><input type="checkbox" class="cbk-k"><span>' + T('حدّد الكل', 'Select all') + '</span></label>' +
      rowsAr.map(function(t,i){ return '<label class="cbk-r"><input type="checkbox" class="cbk-k2"><span>' + T(t, rowsEn[i]) + '</span></label>'; }).join('') +
      '<span class="cbk-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var all = q(el,'.cbk-k'), ks = [].slice.call(el.querySelectorAll('.cbk-k2')), s = q(el,'.cbk-s');
    function paint(){
      var n = ks.filter(function(k){ return k.checked; }).length;
      all.checked = n === ks.length;
      all.indeterminate = n > 0 && n < ks.length;
      el.setAttribute('data-n', String(n));
      el.setAttribute('data-partial', all.indeterminate ? '1' : '0');
      say(s, n === 0 ? 'لا شيء محدَّد.' : (n === ks.length ? 'الكل محدَّد.' : (n === 1 ? 'صف واحد محدَّد.' : ar(n) + ' صفوف محدَّدة.')),
        n === 0 ? 'Nothing is selected.' : (n === ks.length ? 'All are selected.' : (n === 1 ? 'One row is selected.' : n + ' rows are selected.')));
    }
    on(all,'change',function(){ ks.forEach(function(k){ k.checked = all.checked; }); paint(); });
    ks.forEach(function(k){ on(k,'change',paint); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-slot', cat: 'card', accent: 'rose', form: 'frame',
  ar: 'بطاقة تحجز موعدًا', en: 'A card that takes a slot',
  ar_note: 'ثلاثة مواعيد، والضغط يثبّت واحدًا ويخفت الباقي، ثم تقول البطاقة ما سُجّل بالضبط. تغيير الرأي ممكن قبل التأكيد.',
  en_note: 'Three times, and a press settles one and dims the rest, then the card says exactly what was taken. You can change your mind before confirming.',
  tags: 'card slot time pick appointment choose dim confirm',
  keys_ar: 'اختر موعدًا، ثم أكّد أو بدّل.',
  keys_en: 'Pick a time, then confirm or change it.',
  build: function(stage){
    var slots = [{ar:'١٠:٠٠ صباحًا', en:'10:00 AM'}, {ar:'١٢:٣٠ بعد الظهر', en:'12:30 PM'}, {ar:'٤:٠٠ عصرًا', en:'4:00 PM'}];
    var el = mk('<div class="d-panel cwn">' +
      '<b class="cwn-t">' + T('موعد الاستلام', 'Pickup time') + '</b>' +
      '<div class="cwn-r">' + slots.map(function(t,i){ return '<button type="button" class="cwn-o" data-i="' + i + '" aria-pressed="false">' + T(t.ar, t.en) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="cwn-ok"></button>' +
      '<span class="cwn-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var os = [].slice.call(el.querySelectorAll('.cwn-o')), ok = q(el,'.cwn-ok'), s = q(el,'.cwn-s'), pick = -1, done = false;
    say(ok, 'أكّد الموعد', 'Confirm the time');
    function paint(){
      os.forEach(function(o,i){
        o.setAttribute('aria-pressed', i === pick ? 'true' : 'false');
        o.setAttribute('data-dim', pick >= 0 && i !== pick ? '1' : '0');
        o.disabled = done;
      });
      ok.disabled = pick < 0 || done;
      el.setAttribute('data-pick', String(pick));
      el.setAttribute('data-done', done ? '1' : '0');
    }
    os.forEach(function(o,i){ on(o,'click',function(){
      if (done) return;
      pick = i; paint();
      say(s, 'اخترت ' + slots[i].ar + '، ولم يُؤكَّد بعد.', 'You picked ' + slots[i].en + ' and it is not confirmed yet.');
    }); });
    on(ok,'click',function(){
      if (pick < 0 || done) return;
      done = true; paint();
      say(s, 'سُجّل موعد ' + slots[pick].ar + '.', 'The pickup is set for ' + slots[pick].en + '.');
    });
    paint();
    say(s, 'لم تختر موعدًا بعد.', 'No time is chosen yet.');
    stage.appendChild(el);
  }
});
})();
