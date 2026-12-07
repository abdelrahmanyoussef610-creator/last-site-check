/* Cards, fourth batch: five that change what they are showing. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, TA = D.TA, T = D.T, loop = D.loop;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'card-media', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'بطاقة تختار كيف تُقصّ', en: 'A card that chooses how it crops',
  ar_note: 'الصورة نفسها في المساحة نفسها: مرة تملأ الإطار وتُقصّ، ومرة تُحتوى كاملة ويظهر الفراغ حولها. الفرق يُرى ولا يُوصف.',
  en_note: 'The same picture in the same space: once it fills the frame and is cropped, once it fits whole and the space around it shows. The difference is seen, not described.',
  tags: 'card media image crop fit cover contain ratio',
  keys_ar: 'الزر يبدّل بين الملء والاحتواء.',
  keys_en: 'The button switches between filling and fitting.',
  build: function(stage){
    var el = mk('<div class="d-panel cmx">' +
      '<b class="cmx-t">' + T('صورة الغلاف', 'The cover picture') + '</b>' +
      '<div class="cmx-box" data-fit="cover" role="img" aria-label="' + TA('صورة تجريبية', 'A sample picture') + '"></div>' +
      '<button class="cmx-b" type="button"></button>' +
      '<span class="cmx-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var box = q(el,'.cmx-box'), b = q(el,'.cmx-b'), s = q(el,'.cmx-s'), fit = 'cover';
    function paint(){
      box.setAttribute('data-fit', fit);
      el.setAttribute('data-fit', fit);
      say(b, fit === 'cover' ? 'احتواء' : 'ملء', fit === 'cover' ? 'Fit' : 'Fill');
      say(s, fit === 'cover' ? 'الإطار مملوء، والحواف مقصوصة.' : 'الصورة كاملة، والفراغ حولها ظاهر.',
        fit === 'cover' ? 'The frame is filled and the edges are cropped.' : 'The picture is whole and the space around it shows.');
    }
    on(b,'click',function(){ fit = fit === 'cover' ? 'contain' : 'cover'; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-queue', cat: 'card', accent: 'olive', form: 'square',
  ar: 'بطاقة تُقدّم ما بعدها', en: 'A card that promotes what is next',
  ar_note: 'ثلاثة أعمال في انتظارها. الضغط ينقل الأول إلى «تم» ويصعد بالثاني، حتى تفرغ القائمة وتقول ذلك بصراحة.',
  en_note: 'Three jobs are waiting. A press marks the first done and lifts the second, until the list empties and says so plainly.',
  tags: 'card queue next done promote order list',
  keys_ar: 'الزر ينهي الأول ويقدّم الثاني.',
  keys_en: 'The button finishes the first and promotes the second.',
  build: function(stage){
    var itemsAr = ['مراجعة العقد', 'إرسال الفاتورة', 'تحديث الفهرس'], itemsEn = ['Review the contract','Send the invoice','Update the index'];
    var rows = itemsAr.map(function(t,i){
      return '<div class="cqx-i" data-i="' + i + '" data-done="0"><span>' + T(t, itemsEn[i]) + '</span><em>' + T(i === 0 ? 'الآن' : 'في الانتظار', i === 0 ? 'Now' : 'Waiting') + '</em></div>';
    }).join('');
    var el = mk('<div class="d-panel cqx">' +
      '<b class="cqx-t">' + T('قائمة العمل', 'The worklist') + '</b>' +
      '<div class="cqx-r">' + rows + '</div>' +
      '<button class="cqx-b" type="button"></button>' +
      '<span class="cqx-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var all = [].slice.call(el.querySelectorAll('.cqx-i')), b = q(el,'.cqx-b'), s = q(el,'.cqx-s'), at = 0;
    function paint(){
      all.forEach(function(r,i){
        var done = i < at, now = i === at;
        r.setAttribute('data-done', done ? '1' : '0');
        var em = r.querySelector('em');
        say(em, done ? 'تم' : (now ? 'الآن' : 'في الانتظار'), done ? 'Done' : (now ? 'Now' : 'Waiting'));
      });
      b.disabled = at >= all.length;
      say(b, at >= all.length ? 'انتهت القائمة' : 'أنهِ الحالي', at >= all.length ? 'The list is done' : 'Finish this one');
      el.setAttribute('data-at', String(at));
    }
    on(b,'click',function(){
      if (at >= all.length) return;
      at++; paint();
      var leftN = all.length - at;
      say(s, at >= all.length ? 'لا شيء في الانتظار.' : (leftN === 1 ? 'بقي عمل واحد.' : (leftN === 2 ? 'بقي عملان.' : 'بقيت ' + ar(leftN) + ' أعمال.')),
        at >= all.length ? 'Nothing is waiting.' : (leftN === 1 ? 'One job is left.' : (leftN === 2 ? 'Two jobs are left.' : leftN + ' jobs are left.')));
    });
    paint();
    say(s, 'ثلاثة أعمال في الانتظار.', 'Three jobs are waiting.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-notice', cat: 'card', accent: 'rose', form: 'frame',
  ar: 'بطاقة تتغيّر نبرتها', en: 'A card that changes its tone',
  ar_note: 'النبرة الثلاثية ليست لونًا فقط: النص نفسه يتغيّر معها، والحدّ الملوّن يقول أيها. لا تعتمد على اللون وحده لتعرف أن الأمر خطأ.',
  en_note: 'The three tones are not colour alone: the words change with them, and the coloured edge says which. You never have to read the colour to know something is wrong.',
  tags: 'card notice tone info warn error message severity',
  keys_ar: 'كل زر نبرة، والنص يتبعها.',
  keys_en: 'Each button is a tone and the words follow it.',
  build: function(stage){
    var tones = [
      {k:'info', ar:'معلومة', en:'Info', mar:'حُفظت التغييرات، ولا شيء يحتاج انتباهك.', men:'Changes are saved and nothing needs your attention.'},
      {k:'warn', ar:'تحذير', en:'Warning', mar:'تبقّى يومان على انتهاء الاشتراك.', men:'Two days are left on the subscription.'},
      {k:'bad', ar:'خطأ', en:'Error', mar:'لم يُحفظ شيء، وأعد المحاولة.', men:'Nothing was saved; try again.'}
    ];
    var el = mk('<div class="d-panel cnx" data-tone="info">' +
      '<b class="cnx-t">' + T('تنبيه', 'A notice') + '</b>' +
      '<div class="cnx-r">' + tones.map(function(t,i){ return '<button type="button" class="cnx-o" data-i="' + i + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + T(t.ar, t.en) + '</button>'; }).join('') + '</div>' +
      '<p class="cnx-m"></p>' +
      '<span class="cnx-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var os = [].slice.call(el.querySelectorAll('.cnx-o')), m = q(el,'.cnx-m'), s = q(el,'.cnx-s');
    function pick(i){
      var t = tones[i];
      el.setAttribute('data-tone', t.k);
      os.forEach(function(o,j){ o.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      say(m, t.mar, t.men);
      say(s, 'النبرة الآن: ' + t.ar + '.', 'The tone is now: ' + t.en.toLowerCase() + '.');
    }
    os.forEach(function(o,i){ on(o,'click',function(){ pick(i); }); });
    pick(0);
    stage.appendChild(el);
  }
});

piece({
  id: 'card-file', cat: 'card', accent: 'graphite', form: 'square',
  ar: 'بطاقة ترفع ملفًا', en: 'A card that uploads a file',
  ar_note: 'الشريط يمشي بالزمن الحقيقي، والكلمة تقول «يُرفع» ثم «اكتمل». لا قفزة إلى النهاية، ولا دوّارة بلا نهاية.',
  en_note: 'The bar moves in real time, and the word says uploading then done. No jump to the end, and no spinner that never stops.',
  tags: 'card file upload progress complete size bar',
  keys_ar: 'الزر يبدأ الرفع، ويعطّل نفسه بعده.',
  keys_en: 'The button starts the upload and disables itself after.',
  build: function(stage){
    var el = mk('<div class="d-panel cfx">' +
      '<b class="cfx-t">' + T('مستند العقد', 'The contract') + '</b>' +
      '<div class="cfx-bar"><i class="cfx-fill"></i></div>' +
      '<span class="cfx-n"></span>' +
      '<button class="cfx-b" type="button"></button>' +
      '<span class="cfx-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var fill = q(el,'.cfx-fill'), n = q(el,'.cfx-n'), b = q(el,'.cfx-b'), s = q(el,'.cfx-s');
    var pct = 0, t0 = 0, up = false;
    function paint(){
      fill.style.width = pct + '%';
      el.setAttribute('data-pct', String(pct));
      el.setAttribute('data-up', up ? '1' : '0');
      say(n, pct === 100 ? 'اكتمل، ' + ar(1) + '٫' + ar(2) + ' ميجابايت' : ar(pct) + '٪ من ' + ar(1) + '٫' + ar(2) + ' ميجابايت',
        pct === 100 ? 'Done, 1.2 MB' : pct + '% of 1.2 MB');
      b.disabled = up || pct === 100;
      say(b, up ? 'يُرفع' : (pct === 100 ? 'اكتمل' : 'ارفع'), up ? 'Uploading' : (pct === 100 ? 'Done' : 'Upload'));
    }
    on(b,'click',function(){
      if (up || pct === 100) return;
      up = true; t0 = 0; paint();
      say(s, 'بدأ الرفع.', 'The upload started.');
    });
    loop(el, function(now){
      if (!up) return;
      if (!t0) { t0 = now; return; }
      var next = Math.min(100, Math.round((now - t0) / 22));
      if (next === pct) return;
      pct = next; paint();
      if (pct === 100) { up = false; paint(); say(s, 'اكتمل الرفع.', 'The upload finished.'); }
    });
    paint();
    say(s, 'لم يبدأ الرفع بعد.', 'The upload has not started.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-meter', cat: 'card', accent: 'vermilion', form: 'frame',
  ar: 'بطاقة تعرف حدّها', en: 'A card that knows its limit',
  ar_note: 'الشريط يقترب من الحد، وعند بلوغه يقول «بلغت الحد»، وبعده يقول «تجاوزت». الحالة في الكلمة واللون معًا.',
  en_note: 'The bar nears the limit, says reached at the limit, and over after it. The state lives in the word and the colour together.',
  tags: 'card meter budget limit over full spend bar',
  keys_ar: 'أضف خمسين، وأفرغ يعيد الصفر.',
  keys_en: 'Add fifty, and clear returns to zero.',
  build: function(stage){
    var el = mk('<div class="d-panel cmz">' +
      '<b class="cmz-t">' + T('ميزانية الشهر', 'This month budget') + '</b>' +
      '<div class="cmz-bar"><i class="cmz-fill"></i></div>' +
      '<span class="cmz-n"></span>' +
      '<div class="cmz-a"><button class="cmz-b cmz-add" type="button"></button><button class="cmz-b cmz-clr" type="button"></button></div>' +
      '<span class="cmz-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var fill = q(el,'.cmz-fill'), n = q(el,'.cmz-n'), add = q(el,'.cmz-add'), clr = q(el,'.cmz-clr'), s = q(el,'.cmz-s');
    var spent = 0, cap = 500;
    say(add, 'أضف ' + ar(50), 'Add 50');
    say(clr, 'أفرغ', 'Clear');
    function paint(){
      var pct = Math.min(100, Math.round(spent / cap * 100));
      fill.style.width = pct + '%';
      el.setAttribute('data-over', spent > cap ? '1' : '0');
      el.setAttribute('data-full', spent === cap ? '1' : '0');
      el.setAttribute('data-spent', String(spent));
      var word = spent > cap ? 'تجاوزت الميزانية بـ ' + ar(spent - cap) + ' ج.م'
        : (spent === cap ? 'بلغت الحد'
        : (spent === 0 ? 'لم يُنفق شيء بعد' : 'أُنفق ' + ar(spent) + ' من ' + ar(cap)));
      say(n, word, spent > cap ? 'Over budget by ' + (spent - cap) + ' EGP' : (spent === cap ? 'At the limit' : (spent === 0 ? 'Nothing spent yet' : spent + ' of ' + cap + ' spent')));
      clr.disabled = spent === 0;
    }
    on(add,'click',function(){
      spent += 50; paint();
      say(s, spent > cap ? 'تجاوزت الميزانية.' : (spent === cap ? 'بلغت الحد بالضبط.' : 'بقي ' + ar(cap - spent) + ' ج.م.'),
        spent > cap ? 'The budget is over.' : (spent === cap ? 'Exactly at the limit.' : (cap - spent) + ' EGP left.'));
    });
    on(clr,'click',function(){ spent = 0; paint(); say(s, 'أُفرغت الميزانية.', 'The budget was cleared.'); });
    paint();
    say(s, 'الميزانية ' + ar(cap) + ' ج.م، ولم يُنفق منها شيء.', 'The budget is ' + cap + ' EGP and nothing is spent.');
    stage.appendChild(el);
  }
});
})();
