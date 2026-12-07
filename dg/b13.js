/* Buttons, seventh batch: the last eight, each needing a second thing to be worth having. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'btn-double', cat: 'btn', accent: 'vermilion', form: 'bare',
  ar: 'زر يحتاج ضغطتين متقاربتين', en: 'A button that needs two presses close together',
  ar_note: 'الضغطة الأولى تفتح نافذة نصف ثانية، والثانية داخلها تنفّذ. إن تأخّرت تُلغى وتُعاد الحساب. أرخص من مربّع تأكيد وأسرع من ضغطة مطوّلة.',
  en_note: 'The first press opens a half-second window and a second press inside it acts. Wait longer and it cancels and starts over. Cheaper than a confirmation box and faster than a long press.',
  tags: 'double press confirm twice window',
  keys_ar: 'Enter مرتين متقاربتين.',
  keys_en: 'Enter twice, close together.',
  build: function(stage){
    var el = mk('<div class="ddb"><button class="ddb-b" type="button"><span class="ddb-t"></span></button><span class="ddb-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.ddb-b'), t = q(el,'.ddb-t'), s = q(el,'.ddb-s'), armed = false, tm = null, done = false;
    say(t, 'أغلق التذكرة', 'Close the ticket');
    on(b,'click',function(){
      if (done) return;
      if (!armed) {
        armed = true; el.setAttribute('data-armed','1'); say(t, 'اضغط مرة أخرى', 'Press again');
        say(s, 'اضغط ثانية خلال نصف ثانية.', 'Press again within half a second.');
        tm = later(function(){ armed = false; el.removeAttribute('data-armed'); say(t, 'أغلق التذكرة', 'Close the ticket'); say(s, 'انتهت المهلة.', 'The window closed.'); }, 500);
        return;
      }
      if (tm) tm(); armed = false; done = true;
      el.removeAttribute('data-armed'); el.setAttribute('data-done','1');
      say(t, 'أُغلقت', 'Closed'); say(s, 'أُغلقت التذكرة.', 'The ticket was closed.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-bulk', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر يقول على كم عنصرًا سيقع', en: 'A button that says how many it will act on',
  ar_note: 'الزر يعدّ ما اخترته ويكتب العدد في نصّه، ويتعطّل وحده إذا لم تختر شيئًا. لا سؤال «هل أنت متأكد» بعد الفعل، لأن العدد كان مكتوبًا قبل الضغط.',
  en_note: 'The button counts what you selected and writes the number into its own label, and disables itself when nothing is selected. There is no are you sure afterwards, because the number was on the button before you pressed.',
  tags: 'bulk selection count disabled act on many',
  keys_ar: 'الأسهم تحرّك التحديد، و Enter ينفّذ على المحدَّد.',
  keys_en: 'Arrow keys move the selection, and Enter acts on what is selected.',
  build: function(stage){
    var el = mk('<div class="dbk"><ul class="dbk-l"></ul><button class="dbk-b" type="button"><span class="dbk-t"></span></button><span class="dbk-s" role="status" aria-live="polite"></span></div>');
    var ul = q(el,'.dbk-l'), b = q(el,'.dbk-b'), t = q(el,'.dbk-t'), s = q(el,'.dbk-s');
    var names = [['ملف العقد','The contract'], ['صورة الواجهة','The cover shot'], ['جدول الأسعار','The price table']];
    var picked = [];
    names.forEach(function(nm){
      var li = mk('<li><button class="dbk-i" type="button" aria-pressed="false"><span class="dbk-x" aria-hidden="true"></span><span class="dbk-n"></span></button></li>');
      say(q(li,'.dbk-n'), nm[0], nm[1]);
      var ib = q(li,'.dbk-i');
      on(ib,'click',function(){
        var i = picked.indexOf(nm);
        if (i >= 0) picked.splice(i,1); else picked.push(nm);
        ib.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true');
        ib.parentNode.setAttribute('data-on', i >= 0 ? '0' : '1');
        paint();
      });
      ul.appendChild(li);
    });
    function paint(){
      b.disabled = picked.length === 0;
      if (!picked.length) say(t, 'احذف المحدَّد', 'Delete the selected');
      else say(t, 'احذف ' + ar(picked.length) + ' من ٣', 'Delete ' + picked.length + ' of 3');
    }
    paint();
    on(b,'click',function(){
      if (!picked.length) return;
      var n = picked.length; el.setAttribute('data-done','1'); b.disabled = true;
      say(t, 'حُذف ' + ar(n), 'Deleted ' + n);
      say(s, 'حُذف ' + ar(n) + ' من العناصر.', n + ' items were deleted.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-remind', cat: 'btn', accent: 'plum', form: 'pill',
  ar: 'زر يحوّل نفسه إلى موعد', en: 'A button that turns itself into a time',
  ar_note: 'الضغط لا يقول «تم»، بل يكتب متى سيقع التذكير. الزر يصير إقرارًا بوقت، فيمكن قراءته والاعتماد عليه.',
  en_note: 'Pressing does not say done; it writes when the reminder will happen. The button becomes a statement of time, so it can be read and relied on.',
  tags: 'remind schedule time later notify',
  keys_ar: 'Enter يجدول التذكير ويعلن الوقت.',
  keys_en: 'Enter schedules the reminder and announces the time.',
  build: function(stage){
    var el = mk('<div class="drm"><button class="drm-b" type="button"><span class="drm-t"></span></button><span class="drm-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.drm-b'), t = q(el,'.drm-t'), s = q(el,'.drm-s'), set = false;
    say(t, 'ذكّرني بعد ساعة', 'Remind me in an hour');
    function clock(min){ var d = new Date(Date.now() + min*60000); var h = d.getHours(), m = d.getMinutes(); return (h<10?'0':'')+h+':'+(m<10?'0':'')+m; }
    on(b,'click',function(){
      if (set) { set = false; el.removeAttribute('data-set'); say(t, 'ذكّرني بعد ساعة', 'Remind me in an hour'); say(s, 'أُلغي التذكير.', 'The reminder was cancelled.'); return; }
      set = true; el.setAttribute('data-set','1');
      var at = clock(60);
      say(t, 'سيذكّرك ' + at, 'Reminds you at ' + at);
      say(s, 'التذكير في ' + at + '. اضغط لإلغائه.', 'The reminder is at ' + at + '. Press to cancel it.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-quantity', cat: 'btn', accent: 'olive', form: 'round',
  ar: 'زرّان بحدّ أعلى وأدنى', en: 'Two buttons with a floor and a ceiling',
  ar_note: 'زر للنقص وزر للزيادة، وكل منهما يتعطّل عند حدّه: لا أقل من واحد ولا أكثر من خمسة. الحدّ يُرى في الزر لا في رسالة خطأ بعده.',
  en_note: 'One button down, one up, and each disables itself at its limit: never below one and never above five. The limit is visible on the button instead of arriving as an error afterwards.',
  tags: 'quantity stepper min max limit plus minus',
  keys_ar: 'Enter على أي زر يغيّر العدد، والحدّ يُعلن.',
  keys_en: 'Enter on either button changes the count, and the limit is announced.',
  build: function(stage){
    var el = mk('<div class="dqt"><button class="dqt-m" type="button" aria-label="' + TA('أنقص', 'Decrease') + '"><span aria-hidden="true">−</span></button><span class="dqt-v" aria-live="polite"></span><button class="dqt-p" type="button" aria-label="' + TA('زد', 'Increase') + '"><span aria-hidden="true">+</span></button><span class="dqt-s" role="status" aria-live="polite"></span></div>');
    var mi = q(el,'.dqt-m'), pl = q(el,'.dqt-p'), v = q(el,'.dqt-v'), s = q(el,'.dqt-s'), n = 1;
    var AR = ['٠','١','٢','٣','٤','٥'];
    function paint(){
      say(v, AR[n], String(n));
      mi.disabled = n <= 1; pl.disabled = n >= 5;
      el.setAttribute('data-n', String(n));
    }
    paint();
    on(mi,'click',function(){ if (n > 1) { n--; paint(); say(s, 'العدد ' + AR[n] + '.', 'Quantity ' + n + '.'); } });
    on(pl,'click',function(){ if (n < 5) { n++; paint(); say(s, 'العدد ' + AR[n] + '.', 'Quantity ' + n + '.'); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-priority', cat: 'btn', accent: 'rose', form: 'square',
  ar: 'زر يدور على ثلاث درجات', en: 'A button that cycles three levels',
  ar_note: 'كل ضغطة ترفع الدرجة: عادي، ثم مهم، ثم عاجل، ثم تعود. اللون والنص يتغيّران معًا، والدرجة تُعلن لمن لا يرى اللون.',
  en_note: 'Each press raises the level: normal, important, urgent, then back. Colour and word change together, and the level is announced for anyone who cannot see the colour.',
  tags: 'priority cycle level urgent colour announce',
  keys_ar: 'Enter يرفع الدرجة، والدرجة تُعلن.',
  keys_en: 'Enter raises the level, and the level is announced.',
  build: function(stage){
    var el = mk('<div class="dpr"><button class="dpr-b" type="button"><span class="dpr-d" aria-hidden="true"></span><span class="dpr-t"></span></button><span class="dpr-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dpr-b'), t = q(el,'.dpr-t'), s = q(el,'.dpr-s'), i = 0;
    var L = [['عادي','Normal','0'],['مهم','Important','1'],['عاجل','Urgent','2']];
    function paint(){
      say(t, 'الأولوية: ' + L[i][0], 'Priority: ' + L[i][1]);
      el.setAttribute('data-lv', L[i][2]);
    }
    paint();
    on(b,'click',function(){ i = (i + 1) % 3; paint(); say(s, 'صارت ' + L[i][0] + '.', 'It is now ' + L[i][1] + '.'); });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-loadmore', cat: 'btn', accent: 'teal', form: 'pill',
  ar: 'زر يقول كم بقي قبل أن تطلبه',
  en: 'A load-more button that says how much is left',
  ar_note: 'قائمة من مئة وثلاثة وأربعين سطرًا، والزرّ يعرض عشرين كل مرة ويقول كم بقي. حين يبقى أقل من عشرين يسمّي العدد الباقي، وحين تنتهي القائمة يقول ذلك ويتوقّف.',
  en_note: 'A list of a hundred and forty three rows where the button brings twenty at a time and says how many are left. When fewer than twenty remain it names that number, and when the list ends it says so and stops.',
  tags: 'load more pagination list remaining count disabled end',
  keys_ar: 'Enter أو المسافة تُظهر الدفعة التالية.',
  keys_en: 'Enter or space brings the next batch.',
  build: function(stage){
    var TOTAL = 143, STEP = 20, shown = 20;
    var el = mk('<div class="lmb"><ol class="lmb-l"></ol><button class="lmb-b" type="button"></button><span class="lmb-s" role="status" aria-live="polite"></span></div>');
    var list = q(el, '.lmb-l'), b = q(el, '.lmb-b'), s = q(el, '.lmb-s');
    function paint(){
      var left = TOTAL - shown;
      list.innerHTML = '';
      for (var i = 0; i < shown; i++){
        list.appendChild(mk('<li class="lmb-r"><span class="lmb-n">' + T(ar(i + 1), String(i + 1)) + '</span><span class="lmb-t">' + T('طلب رقم ' + ar(i + 1), 'Order ' + (i + 1)) + '</span></li>'));
      }
      list.setAttribute('data-shown', shown);
      if (left <= 0){
        b.disabled = true;
        say(b, 'عُرضت الـ' + ar(TOTAL) + ' كلها', 'All ' + TOTAL + ' are shown');
        say(s, 'انتهت القائمة.', 'The list ends here.');
      } else {
        b.disabled = false;
        if (left < STEP) say(b, 'أظهر الـ' + ar(left) + ' الباقية', 'Show the last ' + left);
        else say(b, 'أظهر ' + ar(STEP) + ' · بقي ' + ar(left), 'Show ' + STEP + ' more · ' + left + ' left');
        say(s, 'عُرض ' + ar(shown) + ' من ' + ar(TOTAL) + '.', shown + ' of ' + TOTAL + ' shown.');
      }
    }
    on(b, 'click', function(){ shown = Math.min(TOTAL, shown + STEP); paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-approve', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر يعرف أنه ليس الوحيد', en: 'A button that knows it is not the only one',
  ar_note: 'الزر يقول كم صادق قبلك وكم بقي، ويتحول بعد ضغطك إلى انتظار. من يوافق يعرف موقعه في السلسلة قبل أن يضغط.',
  en_note: 'The button says how many approved before you and how many are left, and after your press it becomes a wait. Whoever approves knows their place in the chain before pressing.',
  tags: 'approve quorum chain count wait signature',
  keys_ar: 'Enter يوافق، والحصيلة تُعلن.',
  keys_en: 'Enter approves, and the tally is announced.',
  build: function(stage){
    var el = mk('<div class="dap"><button class="dap-b" type="button"><span class="dap-t"></span></button><span class="dap-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dap-b'), t = q(el,'.dap-t'), s = q(el,'.dap-s'), yes = 2, need = 5, mine = false;
    function paint(){
      if (mine) say(t, 'بانتظار الباقين · ٣ من ٥', 'Waiting on the rest · 3 of 5');
      else say(t, 'وافق · ٢ من ٥', 'Approve · 2 of 5');
    }
    paint();
    on(b,'click',function(){
      if (mine) return;
      mine = true; yes++; el.setAttribute('data-mine','1'); paint();
      say(s, 'وافقت. بقي ' + (need - yes) + ' للموافقة النهائية.', 'You approved. ' + (need - yes) + ' more are needed.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-share', cat: 'btn', accent: 'olive', form: 'pill',
  ar: 'زر يشارك بما عنده من وسائل', en: 'A button that shares with whatever it has',
  ar_note: 'يستعمل مشاركة النظام إن وُجدت، وإلا نسخ الرابط وقال ذلك صراحةً. الزر لا يفتح قائمة فارغة ولا يوعد بمشاركة لم تحدث.',
  en_note: 'It uses the system share sheet when there is one, and otherwise copies the link and says so plainly. It never opens an empty menu or claims a share that did not happen.',
  tags: 'share copy link system fallback',
  keys_ar: 'Enter يشارك أو ينسخ، والنتيجة تُعلن.',
  keys_en: 'Enter shares or copies, and the result is announced.',
  build: function(stage){
    var el = mk('<div class="dsh"><button class="dsh-b" type="button"><span class="dsh-t"></span></button><span class="dsh-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dsh-b'), t = q(el,'.dsh-t'), s = q(el,'.dsh-s');
    say(t, 'شارك الصفحة', 'Share the page');
    on(b,'click',function(){
      var url = 'https://last-site-check.pages.dev/';
      if (navigator.share) {
        navigator.share({ title: 'Last Site Check', url: url }).then(function(){
          el.setAttribute('data-st','ok'); say(t, 'شوركت', 'Shared'); say(s, 'تمت المشاركة.', 'Shared.');
        })['catch'](function(err){
          var aborted = err && (err.name === 'AbortError' || /abort|cancel/i.test(String(err.message || '')));
          if (aborted){ el.setAttribute('data-st','cancel'); say(t, 'شارك الصفحة', 'Share the page'); say(s, 'أُلغيت المشاركة.', 'The share was cancelled.'); }
          else { el.setAttribute('data-st','fail'); say(s, 'لم تكتمل المشاركة.', 'The share did not complete.'); }
        });
        return;
      }
      var done = function(){
        el.setAttribute('data-st','ok'); say(t, 'نُسخ الرابط', 'Link copied');
        say(s, 'لا مشاركة نظام هنا، فنُسخ الرابط بدلًا منها.', 'No system share here, so the link was copied instead.');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done)['catch'](function(){ el.setAttribute('data-st','fail'); say(s, 'تعذّر النسخ.', 'Copying failed.'); });
      } else { el.setAttribute('data-st','fail'); say(s, 'تعذّر النسخ.', 'Copying failed.'); }
    });
    stage.appendChild(el);
  }
});
})();
