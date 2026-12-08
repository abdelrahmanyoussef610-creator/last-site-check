/* Fields, second batch: eight where the field does something a plain input cannot. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'field-phone', cat: 'field', accent: 'teal', form: 'square',
  ar: 'رقم يكتب نفسه بمسافاته', en: 'A number that spaces itself',
  ar_note: 'الرقم يُكتب متصلًا ويظهر مجموعات ٣ و٤ و٤، فلا يحتاج القارئ إلى عدّ الأرقام. البادئة ثابتة خارج الحقل، فلا يخطئ أحد فيها.',
  en_note: 'The number is typed straight through and appears in groups of three, four and four, so nobody has to count digits. The country prefix sits outside the field, where it cannot be mistyped.',
  tags: 'phone number format digits prefix mask',
  keys_ar: 'الكتابة تنسّق تلقائيًا، والحقل يقبل ١١ رقمًا فقط.',
  keys_en: 'Typing formats it as you go, and the field takes eleven digits only.',
  build: function(stage){
    var el = mk('<div class="dfn"><label class="dfn-w"><span class="dfn-p" dir="ltr">+20</span><input class="dfn-i" type="tel" inputmode="numeric" dir="ltr" autocomplete="tel" aria-label="' + TA('رقم الهاتف', 'Phone number') + '"></label><span class="dfn-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfn-i'), s = q(el,'.dfn-s');
    on(i,'input',function(){
      var d = i.value.replace(/\D/g,'').slice(0,11);
      var out = d.slice(0,3);
      if (d.length > 3) out += ' ' + d.slice(3,7);
      if (d.length > 7) out += ' ' + d.slice(7,11);
      i.value = out;
      if (d.length === 11) say(s, 'رقم كامل.', 'That is a full number.');
      else if (d.length) say(s, 'بقي ' + ar(11-d.length) + ' أرقام.', (11-d.length) + ' digits to go.');
      else say(s, 'أحد عشر رقمًا بعد البادئة.', 'Eleven digits after the prefix.');
    });
    say(s, 'أحد عشر رقمًا بعد البادئة.', 'Eleven digits after the prefix.');
    stage.appendChild(el);
  }
});

piece({
  id: 'field-strength', cat: 'field', accent: 'rose', form: 'frame',
  ar: 'حقل يقول ما ينقص كلمتك', en: 'A field that names what your password lacks',
  ar_note: 'لا يقول «قوية» أو «ضعيفة» فقط، بل يسمّي الشرط الناقص: الطول، أو الرقم، أو الرمز. النصيحة تصير قابلة للتنفيذ.',
  en_note: 'It does not just say strong or weak; it names the missing rule: length, a digit, a symbol. The advice becomes something you can act on.',
  tags: 'password strength rules meter missing',
  keys_ar: 'الكتابة تحدّث الشرط الناقص.',
  keys_en: 'Typing updates the missing rule.',
  build: function(stage){
    var el = mk('<div class="dfs"><label class="dfs-w"><input class="dfs-i" type="password" autocomplete="new-password" aria-label="' + TA('كلمة المرور', 'Password') + '"><span class="dfs-m" aria-hidden="true"><i></i><i></i><i></i><i></i></span></label><span class="dfs-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfs-i'), m = q(el,'.dfs-m'), s = q(el,'.dfs-s');
    var bars = m.querySelectorAll('i');
    on(i,'input',function(){
      var v = i.value;
      var rules = [v.length >= 8, /\d/.test(v), /[^A-Za-z0-9]/.test(v), /[A-Z]/.test(v) && /[a-z]/.test(v)];
      var n = rules.filter(Boolean).length;
      for (var k = 0; k < 4; k++) bars[k].setAttribute('data-on', k < n ? '1' : '0');
      el.setAttribute('data-n', String(n));
      var miss = [];
      if (!rules[0]) miss.push(['ثمانية أحرف على الأقل','at least eight characters']);
      if (!rules[1]) miss.push(['رقمًا','a digit']);
      if (!rules[2]) miss.push(['رمزًا','a symbol']);
      if (!rules[3]) miss.push(['حرفًا كبيرًا وصغيرًا','an upper and a lower case letter']);
      if (!v) say(s, '٠ من ٤ شروط مستوفاة.', '0 of 4 rules met.');
      else if (!miss.length) say(s, 'كل الشروط مستوفاة.', 'Every rule is met.');
      else say(s, 'ينقصك ' + miss[0][0] + (miss.length > 1 ? ' وغيره' : '') + '.', 'It needs ' + miss[0][1] + (miss.length > 1 ? ' and more' : '') + '.');
    });
        say(s, '٠ من ٤ شروط مستوفاة.', '0 of 4 rules met.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-groups', cat: 'field', accent: 'graphite', form: 'square',
  ar: 'حقل يجمع الحروف في مجموعات', en: 'A field that groups its characters',
  ar_note: 'الرقم الطويل يُكتب ويظهر في مجموعات من أربعة، فتصير مراجعته بالعين ممكنة. المسافات تُحذف عند النسخ فلا تصل إلى الخادم.',
  en_note: 'A long number is typed and shown in groups of four, so it can be checked by eye. The spaces are stripped before it is used, so they never reach the server.',
  tags: 'iban card groups four digits spacing',
  keys_ar: 'الكتابة تجمّع، والقيمة الفعلية بلا مسافات.',
  keys_en: 'Typing groups it, and the real value carries no spaces.',
  build: function(stage){
    var el = mk('<div class="dfg"><label class="dfg-w"><input class="dfg-i" type="text" dir="ltr" inputmode="text" spellcheck="false" autocomplete="off" aria-label="' + TA('رقم الحساب', 'Account number') + '"><span class="dfg-c" aria-hidden="true"></span></label><span class="dfg-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfg-i'), s = q(el,'.dfg-s'), c = q(el,'.dfg-c');
    var max = 16;
    on(i,'input',function(){
      var raw = i.value.replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,max);
      i.value = raw.replace(/(.{4})/g,'$1 ').trim();
      say(c, ar(raw.length) + '/' + ar(max), String(raw.length) + '/' + max);
      if (raw.length === max) say(s, 'مكتمل، ويُقرأ كذا: ' + raw, 'Complete, and it reads as ' + raw + '.');
      else if (raw.length) say(s, ar(raw.length) + ' من ١٦ حرفًا.', raw.length + ' of 16 characters.');
      else say(s, 'ستة عشر حرفًا أو رقمًا، تُقرأ في مجموعات من أربعة.', 'Sixteen characters or digits, read in groups of four.');
    });
        say(c, '٠/' + ar(max), '0/' + max);
    say(s, 'ستة عشر حرفًا أو رقمًا، تُقرأ في مجموعات من أربعة.', 'Sixteen characters or digits, read in groups of four.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-date', cat: 'field', accent: 'olive', form: 'frame',
  ar: 'تاريخ يضع شرطاته بنفسه', en: 'A date that places its own slashes',
  ar_note: 'تكتب الأرقام فقط فيظهر ٢٥/١٢/٢٠٢٦، والحقل يرفض الشهر الثالث عشر بدل أن يقبله ثم يشتكي عند الإرسال.',
  en_note: 'You type digits and 25/12/2026 appears, and the field refuses a thirteenth month instead of accepting it and complaining at submit.',
  tags: 'date slashes format validate month day',
  keys_ar: 'الأرقام فقط، والشرطات تُضاف وحدها.',
  keys_en: 'Digits only, and the slashes add themselves.',
  build: function(stage){
    var el = mk('<div class="dfd"><label class="dfd-w"><input class="dfd-i" type="text" inputmode="numeric" dir="ltr" placeholder="' + TA('يوم/شهر/سنة', 'dd/mm/yyyy') + '" aria-label="' + TA('التاريخ', 'Date') + '"><span class="dfd-h" dir="ltr">DD/MM/YYYY</span></label><span class="dfd-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfd-i'), s = q(el,'.dfd-s');
    var prev = '';
    on(i,'input',function(){
      var d = i.value.replace(/\D/g,'').slice(0,8);
      if (d.length >= 2) {
        var day = +d.slice(0,2);
        if (day < 1 || day > 31) { i.value = prev; el.setAttribute('data-bad','1'); say(s, 'اليوم لا يكون ' + ar(day) + '، فلم يُكتب.', 'There is no day ' + day + ', so it was not written.'); return; }
      }
      if (d.length >= 4) {
        var mo = +d.slice(2,4);
        if (mo < 1 || mo > 12) { i.value = prev; el.setAttribute('data-bad','1'); say(s, 'الشهر لا يكون ' + ar(mo) + '، فلم يُكتب.', 'There is no month ' + mo + ', so it was not written.'); return; }
      }
      var out = d.slice(0,2);
      if (d.length > 2) out += '/' + d.slice(2,4);
      if (d.length > 4) out += '/' + d.slice(4,8);
      i.value = out; prev = out;
      el.removeAttribute('data-bad');
      say(s, d.length === 8 ? 'تاريخ كامل.' : '', d.length === 8 ? 'That is a full date.' : '');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-tags', cat: 'field', accent: 'plum', form: 'square',
  ar: 'حقل يصنع وسمًا بكل Enter', en: 'A field that makes a tag on Enter',
  ar_note: 'كل Enter يحوّل ما كتبته إلى وسم يمكن حذفه وحده، و Backspace على حقل فارغ يحذف الأخير. الكلمات لا تبقى نصًا واحدًا طويلًا.',
  en_note: 'Each Enter turns what you typed into a tag that can be removed on its own, and Backspace in an empty field removes the last one. The words never stay one long string.',
  tags: 'tags chips enter backspace remove',
  keys_ar: 'Enter يضيف وسمًا، و Backspace على الفارغ يحذف الأخير.',
  keys_en: 'Enter adds a tag, and Backspace on an empty field removes the last.',
  build: function(stage){
    var el = mk('<div class="dft"><div class="dft-w"><span class="dft-c"></span><input class="dft-i" type="text" aria-label="' + TA('أضف وسمًا', 'Add a tag') + '"></div><span class="dft-s" role="status" aria-live="polite"></span></div>');
    var w = q(el,'.dft-w'), chips = q(el,'.dft-c'), i = q(el,'.dft-i'), s = q(el,'.dft-s');
    var tags = [];
    function paint(){
      chips.innerHTML = '';
      tags.forEach(function(t, k){
        var c = mk('<span class="dft-t"><span class="dft-n"></span><button class="dft-x" type="button" aria-label="' + TA('احذف الوسم', 'Remove the tag') + '"><span aria-hidden="true">×</span></button></span>');
        say(q(c,'.dft-n'), t, t);
        on(q(c,'.dft-x'),'click',function(){ tags.splice(k,1); paint(); say(s, 'حُذف وسم.', 'A tag was removed.'); });
        chips.appendChild(c);
      });
    }
    on(i,'keydown',function(e){
      if (e.key === 'Enter') {
        e.preventDefault();
        var v = i.value.trim();
        if (!v) return;
        if (tags.length >= 5) { say(s, 'خمسة وسوم هو الحد.', 'Five tags is the limit.'); return; }
        tags.push(v); i.value = ''; paint(); say(s, 'أُضيف وسم. ' + ar(tags.length) + ' من ٥.', 'Tag added. ' + tags.length + ' of 5.');
      }
      if (e.key === 'Backspace' && !i.value && tags.length) { tags.pop(); paint(); say(s, 'حُذف الأخير.', 'The last one was removed.'); }
    });
        say(s, 'لا وسوم بعد، وخمسة هو الحد.', 'No tags yet, and five is the limit.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-limit', cat: 'field', accent: 'vermilion', form: 'bare',
  ar: 'حقل يرفض أن يتجاوز حدّه', en: 'A field that refuses to go over its limit',
  ar_note: 'الحد مكتوب، واللصق الطويل يُقصّ ويُقال كم حرفًا سقط. الحقل لا يقبل ثم يعاقب، بل يمنع ويشرح.',
  en_note: 'The limit is written down, a long paste is cut and you are told how many characters fell away. The field does not accept and then punish; it stops and explains.',
  tags: 'limit counter paste max characters textarea',
  keys_ar: 'الكتابة تتوقف عند الحد، واللصق الطويل يُقصّ.',
  keys_en: 'Typing stops at the limit, and a long paste is cut.',
  build: function(stage){
    var el = mk('<div class="dfl2"><label class="dfl2-w"><textarea class="dfl2-i" rows="3" aria-label="' + TA('نبذة', 'Bio') + '"></textarea><span class="dfl2-c" aria-hidden="true"></span></label><span class="dfl2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dfl2-i'), c = q(el,'.dfl2-c'), s = q(el,'.dfl2-s'), max = 90;
    function paint(){
      var left = max - i.value.length;
      say(c, ar(left) + ' باقية', String(left) + ' left');
      el.setAttribute('data-low', left <= 10 ? '1' : '0');
    }
    paint();
    on(i,'input',function(){
      if (i.value.length > max) {
        var over = i.value.length - max;
        i.value = i.value.slice(0, max);
        say(s, 'سقط ' + ar(over) + ' حرفًا فوق الحد، والحد ' + ar(max) + '.', over + ' characters over the limit were refused; the limit is ' + max + '.');
      }
      paint();
    });
    on(i,'paste',function(e){
      var t = (e.clipboardData || window.clipboardData).getData('text') || '';
      var room = max - i.value.length;
      if (t.length > room) {
        e.preventDefault();
        i.value = (i.value + t.slice(0, Math.max(0, room))).slice(0, max);
        paint();
        say(s, 'سقط ' + ar(t.length - room) + ' حرفًا فوق الحد.', (t.length - room) + ' characters were dropped over the limit.');
      }
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-slug', cat: 'field', accent: 'teal', form: 'square',
  ar: 'حقل يعرض رابطه قبل أن يُنشأ', en: 'A field that shows its link before it exists',
  ar_note: 'كل حرف تكتبه يظهر في الرابط أسفل الحقل، والعربي يبقى كما هو بينما تتحول المسافات إلى شرطات. ترى ما سيُنشأ قبل أن تُنشئه.',
  en_note: 'Every character appears in the link under the field, with Arabic kept as it is and spaces turned into dashes. You see what will be created before creating it.',
  tags: 'slug url preview link address',
  keys_ar: 'الكتابة تحدّث الرابط المعروض.',
  keys_en: 'Typing updates the shown link.',
  build: function(stage){
    var el = mk('<div class="dsk"><label class="dsk-w"><input class="dsk-i" type="text" aria-label="' + TA('عنوان الصفحة', 'Page title') + '" value="' + TA('خطة الربع الأول', 'first quarter plan') + '"></label><span class="dsk-u" dir="ltr"></span><span class="dsk-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dsk-i'), u = q(el,'.dsk-u'), s = q(el,'.dsk-s');
    function slug(v){
      return v.trim().toLowerCase().replace(/[\s_]+/g,'-').replace(/[^\u0621-\u064Aa-z0-9-]/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'');
    }
    function paint(){
      var sl = slug(i.value);
      u.textContent = 'last-site-check.pages.dev/' + (sl || '…');
      say(s, sl ? 'رابط من ' + ar(sl.length) + ' حرفًا.' : 'اكتب عنوانًا.', sl ? 'A link of ' + sl.length + ' characters.' : 'Type a title.');
    }
    paint();
    on(i,'input',paint);
    stage.appendChild(el);
  }
});

piece({
  id: 'field-history', cat: 'field', accent: 'plum', form: 'square',
  ar: 'حقل يتذكّر آخر ثلاث قيم كتبتها',
  en: 'A field that keeps the last three things you typed',
  ar_note: 'اكتب قيمة واضغط Enter فتُحفظ. الحقل يحتفظ بثلاث فقط، والأقدم يسقط حين تصل إلى الرابعة، والنقر على واحدة يعيدها إلى الحقل.',
  en_note: 'Type a value and press Enter to keep it. The field holds three, the oldest falls away on the fourth, and tapping one puts it back in the field.',
  tags: 'history recent values remember autofill pick previous',
  keys_ar: 'Enter يحفظ القيمة، والنقر على المحفوظ يعيدها.',
  keys_en: 'Enter keeps the value, and tapping a kept one puts it back.',
  build: function(stage){
    var el = mk('<div class="d-panel fhs"><div class="x-hd"><span class="x-t">' + T('المدينة', 'City') + '</span><span class="x-k fhs-k"></span></div>' +
      '<input class="fhs-i" type="text" aria-label="' + TA('المدينة', 'City') + '">' +
      '<div class="fhs-r"></div><p class="fhs-s" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.fhs-i'), r = q(el, '.fhs-r'), s = q(el, '.fhs-s'), k = q(el, '.fhs-k');
    var hist = [];
    function paint(){
      say(k, ar(hist.length) + ' محفوظة', hist.length + ' kept');
      r.innerHTML = '';
      hist.forEach(function(v, n){
        var b = mk('<button class="fhs-b" type="button">' + v + '</button>');
        on(b, 'click', function(){ i.value = v; i.focus(); say(s, 'أُعيدت «' + v + '».', 'Put back "' + v + '".'); });
        r.appendChild(b);
        if (n < hist.length - 1) r.appendChild(mk('<span class="fhs-d" aria-hidden="true">·</span>'));
      });
    }
    on(i, 'keydown', function(e){
      if (e.key !== 'Enter') return;
      var v = i.value.trim();
      if (!v) return;
      hist = hist.filter(function(x){ return x !== v; });
      hist.push(v);
      if (hist.length > 3) hist.shift();
      say(s, 'حُفظت «' + v + '».', 'Kept "' + v + '".');
      i.value = '';
      paint();
    });
    paint();
    stage.appendChild(el);
  }
});
})();
