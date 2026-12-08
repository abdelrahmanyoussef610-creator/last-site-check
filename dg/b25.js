/* Cards, third batch: five that hold a number or a position you can check. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'card-progress', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'بطاقة تعرف موضعك', en: 'A card that knows your place',
  ar_note: 'الشريط والعدد يقولان الشيء نفسه: ثلاث خطوات من سبع. الضغط يزيد خطوة واحدة، والبطاقة تخبرك حين تنتهي بدل أن تكرّر الزر.',
  en_note: 'The bar and the number say the same thing: three steps of seven. A press adds one step, and the card tells you when it is finished instead of repeating the button.',
  tags: 'card progress steps course continue bar count',
  keys_ar: 'الزر يتقدّم خطوة، ويتعطّل عند السابعة.',
  keys_en: 'The button advances a step and disables at seven.',
  build: function(stage){
    var el = mk('<div class="d-panel cpg">' +
      '<b class="cpg-t">' + T('مسار التعلّم', 'The course') + '</b>' +
      '<div class="cpg-bar"><i class="cpg-fill"></i></div>' +
      '<span class="cpg-n"></span>' +
      '<button class="cpg-b" type="button"></button>' +
      '<span class="cpg-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var fill = q(el,'.cpg-fill'), n = q(el,'.cpg-n'), b = q(el,'.cpg-b'), s = q(el,'.cpg-s');
    var step = 3, total = 7;
    function paint(){
      fill.style.width = Math.round(step / total * 100) + '%';
      el.setAttribute('data-step', String(step));
      say(n, 'الخطوة ' + ar(step) + ' من ' + ar(total), 'Step ' + step + ' of ' + total);
      b.disabled = step >= total;
      say(b, step >= total ? 'اكتمل' : 'أكمل الخطوة', step >= total ? 'Finished' : 'Do the next step');
    }
    on(b,'click',function(){
      if (step >= total) return;
      step++; paint();
      say(s, step >= total ? 'اكتمل المسار كله.' : 'أُنجزت الخطوة ' + ar(step - 1) + '، وبقيت ' + ar(total - step) + '.',
        step >= total ? 'The whole course is done.' : 'Step ' + (step-1) + ' is done, ' + (total-step) + ' left.');
    });
    paint();
    say(s, 'بقيت أربع خطوات.', 'Four steps are left.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-pin', cat: 'card', accent: 'graphite', form: 'square',
  ar: 'بطاقة تثبّت عنوانها', en: 'A card that pins its own title',
  ar_note: 'القائمة داخل البطاقة تُمرَّر، والعنوان يبقى في أعلاها. لا تحتاج أن تعود إلى أعلى القائمة لتعرف أين أنت.',
  en_note: 'The list inside the card scrolls, and the title stays at the top of it. You never scroll back up to remember where you are.',
  tags: 'card sticky header scroll list pin',
  keys_ar: 'مرّر داخل القائمة، والعنوان ثابت.',
  keys_en: 'Scroll inside the list; the header holds.',
  build: function(stage){
    var rows = '';
    for (var i = 1; i <= 8; i++) rows += '<div class="cpn-r">' + T('بند ' + ar(i), 'Item ' + i) + '</div>';
    var el = mk('<div class="d-panel cpn">' +
      '<div class="cpn-sc"><div class="cpn-h">' + T('قائمة الشهر', 'This month') + '</div>' + rows + '</div>' +
      '<span class="cpn-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var sc = q(el,'.cpn-sc'), h = q(el,'.cpn-h'), s = q(el,'.cpn-s');
    on(sc,'scroll',function(){
      say(s, sc.scrollTop > 4 ? 'القائمة تُمرَّر والعنوان ثابت.' : 'القائمة في أولها.', sc.scrollTop > 4 ? 'The list is scrolling and the header holds.' : 'The list is at the top.');
    });
    say(s, 'ثمانية بنود، والقائمة تُمرَّر وحدها.', 'Eight items, and the list scrolls on its own.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-compare', cat: 'card', accent: 'olive', form: 'bare',
  ar: 'بطاقتان تختار واحدة', en: 'Two cards, one choice',
  ar_note: 'الضغط على إحداهما يخفت الأخرى ويحسب الفرق في السطر الأخير. لا يُخفى الخيار الآخر، لكنه لا ينافس.',
  en_note: 'Pressing one dims the other and works out the difference in the last line. The other option is not hidden, it just stops competing.',
  tags: 'card compare choose select dim difference plan',
  keys_ar: 'كل خيار زر، والضغط الثاني يبدّل.',
  keys_en: 'Each option is a button, and a second press swaps.',
  build: function(stage){
    var el = mk('<div class="d-panel ccp">' +
      '<b class="ccp-t">' + T('طريقة الدفع', 'How to pay') + '</b>' +
      '<div class="ccp-r"><button type="button" class="ccp-o" data-i="0"><b>' + T('شهري', 'Monthly') + '</b><span>' + T(ar(120) + ' ج.م', '120 EGP') + '</span></button>' +
      '<button type="button" class="ccp-o" data-i="1"><b>' + T('سنوي', 'Yearly') + '</b><span>' + T(ar(1140) + ' ج.م', '1140 EGP') + '</span></button></div>' +
      '<span class="ccp-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var os = [].slice.call(el.querySelectorAll('.ccp-o')), s = q(el,'.ccp-s'), pick = -1;
    function paint(){
      os.forEach(function(o,i){
        var onIt = i === pick;
        o.setAttribute('aria-pressed', onIt ? 'true' : 'false');
        o.setAttribute('data-dim', pick >= 0 && !onIt ? '1' : '0');
      });
      el.setAttribute('data-pick', String(pick));
    }
    os.forEach(function(o,i){
      on(o,'click',function(){
        pick = i; paint();
        say(s, i === 0 ? 'الشهري، ويوفّر السنوي ' + ar(300) + ' ج.م في السنة.' : 'السنوي، ويوفّر ' + ar(300) + ' ج.م عن الشهري.',
          i === 0 ? 'Monthly, and yearly saves 300 EGP a year.' : 'Yearly, and that saves 300 EGP over monthly.');
      });
    });
    paint();
    say(s, 'لم تختر بعد.', 'Nothing chosen yet.');
    stage.appendChild(el);
  }
});

piece({
  id: 'card-invoice', cat: 'card', accent: 'vermilion', form: 'frame',
  ar: 'بطاقة تجمع بنفسها', en: 'A card that adds up',
  ar_note: 'كل بند خانة تُشطب، والمجموع يُحسب من المشطوب وحده. لا رقم ثابت يُكتب بجانب قائمة متغيّرة.',
  en_note: 'Each line is a box you can untick, and the total is worked out from the ticked lines alone. No fixed number sits beside a list that changes.',
  tags: 'card invoice total sum checkbox items money',
  keys_ar: 'المسافة تشطب البند، والمجموع يتبعه.',
  keys_en: 'Space unticks a line and the total follows.',
  build: function(stage){
    var itemsAr = ['الاشتراك الشهري', 'مساحة إضافية', 'دعم أولوية'], itemsEn = ['Monthly plan','Extra space','Priority support'];
    var price = [120, 80, 45];
    var el = mk('<div class="d-panel cin">' +
      '<b class="cin-t">' + T('فاتورة هذا الشهر', 'This month') + '</b>' +
      itemsAr.map(function(t,i){
        return '<label class="cin-i"><input type="checkbox" checked><span>' + T(t, itemsEn[i]) + '</span><b>' + T(ar(price[i]), String(price[i])) + '</b></label>';
      }).join('') +
      '<div class="cin-sum"><span>' + T('المجموع', 'Total') + '</span><b class="cin-tot"></b></div>' +
      '<span class="cin-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var boxes = [].slice.call(el.querySelectorAll('input')), tot = q(el,'.cin-tot'), s = q(el,'.cin-s');
    function paint(){
      var sum = 0, picked = 0;
      boxes.forEach(function(b,i){ if (b.checked) { sum += price[i]; picked++; } });
      el.setAttribute('data-sum', String(sum));
      say(tot, sum ? ar(sum) + ' ج.م' : 'صفر', sum ? sum + ' EGP' : 'Zero');
      say(s,
        picked === 0 ? 'لم تختر أي بند.' :
        picked === 1 ? 'بند واحد مختار من ثلاثة.' :
        picked === 2 ? 'بندان مختاران من ثلاثة.' :
        'ثلاثة بنود مختارة من ثلاثة.',
        picked === 0 ? 'No line is ticked.' :
        picked === 1 ? 'One of three lines is ticked.' :
        picked === 2 ? 'Two of three lines are ticked.' :
        'All three lines are ticked.');
    }
    boxes.forEach(function(b){ on(b,'change',paint); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-badge', cat: 'card', accent: 'rose', form: 'square',
  ar: 'بطاقة تعدّ ما فيها', en: 'A card that counts what it holds',
  ar_note: 'العدّاد في البطاقة يزيد بواحد عند كل إضافة، ويقف عند تسعة ويكتب «٩+». زرّ الإفراغ يعيده إلى الصفر، فتستطيع أن تجرّبه مرارًا.',
  en_note: 'The counter in the card goes up by one with each add, stops at nine and reads "9+". A clear button returns it to zero, so you can try it as often as you like.',
  tags: 'card badge count cart add clear cap',
  keys_ar: 'أضف يزيد، أفرغ يعيد الصفر.',
  keys_en: 'Add increments, clear returns to zero.',
  build: function(stage){
    var el = mk('<div class="d-panel cbd">' +
      '<b class="cbd-t">' + T('سلة المشتريات', 'The basket') + '</b>' +
      '<div class="cbd-r"><span class="cbd-badge" aria-hidden="true"></span><span class="cbd-w"></span></div>' +
      '<div class="cbd-a"><button type="button" class="cbd-add"></button><button type="button" class="cbd-clr"></button></div>' +
      '<span class="cbd-s" role="status" aria-live="polite"></span>' +
    '</div>');
    var badge = q(el,'.cbd-badge'), w = q(el,'.cbd-w'), add = q(el,'.cbd-add'), clr = q(el,'.cbd-clr'), s = q(el,'.cbd-s');
    var n = 0;
    function paint(){
      el.setAttribute('data-n', String(n));
      say(badge, n > 9 ? '٩+' : ar(n), n > 9 ? '9+' : String(n));
      badge.setAttribute('data-zero', n ? '0' : '1');
      say(w, n ? 'في السلة ' + (n > 9 ? 'أكثر من تسعة' : ar(n)) : 'السلة فارغة', n ? (n > 9 ? 'More than nine in the basket' : n + ' in the basket') : 'The basket is empty');
      clr.disabled = n === 0;
      say(clr, 'أفرغ', 'Clear');
    }
    on(add,'click',function(){ if (n < 10) { n++; paint(); say(s, n > 9 ? 'بلغ العدّاد حده، ويُكتب ٩+.' : (n === 1 ? 'أُضيف واحد، وصار في السلة واحد.' : (n === 2 ? 'أُضيف واحد، وصار في السلة اثنان.' : 'أُضيف واحد، وصار في السلة ' + ar(n) + '.')), n > 9 ? 'The counter reached its cap and reads 9+.' : (n === 1 ? 'One was added, and the basket holds one.' : 'One was added, and the basket holds ' + n + '.')); } });
    on(clr,'click',function(){ n = 0; paint(); say(s, 'أُفرغت السلة.', 'The basket was cleared.'); });
    paint();
    say(add, 'أضف', 'Add');
    say(s, 'السلة فارغة، والعدّاد صفر.', 'The basket is empty and the counter is zero.');
    stage.appendChild(el);
  }
});
})();
