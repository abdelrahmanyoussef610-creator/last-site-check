/* Fields, third batch: seven where the field checks the work while you type. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'field-money', cat: 'field', accent: 'teal', form: 'frame',
  ar: 'مبلغ يضع فواصله بنفسه', en: 'An amount that puts in its own commas',
  ar_note: 'تكتب الأرقام فتظهر ١٢٬٥٠٠٫٠٠، والوحدة خارج الحقل. القارئ يرى المبلغ كما سيقرأه في كشف الحساب، لا سلسلة أصفار.',
  en_note: 'You type digits and 12,500.00 appears, with the currency outside the field. You see the amount as it will appear on a statement, not a string of zeros.',
  tags: 'money amount thousands separator decimals currency',
  keys_ar: 'أرقام فقط، والفاصلة والأعشار تُضاف وحدها.',
  keys_en: 'Digits only, and the comma and decimals add themselves.',
  build: function(stage){
    var el = mk('<div class="dmn"><label class="dmn-w"><input class="dmn-i" type="text" inputmode="numeric" dir="ltr" aria-label="' + TA('المبلغ', 'Amount') + '"><span class="dmn-u">' + T('ج.م', 'EGP') + '</span></label><span class="dmn-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dmn-i'), s = q(el,'.dmn-s');
    on(i,'input',function(){
      var d = i.value.replace(/\D/g,'').slice(0,9);
      var n = d ? parseInt(d,10) : 0;
      i.value = d ? n.toLocaleString('en-US') + '.00' : '';
      el.setAttribute('data-has', d ? '1' : '0');
      if (!d) { say(s, '', ''); return; }
      say(s, 'المبلغ ' + n.toLocaleString('en-US') + ' جنيهًا.', 'That is ' + n.toLocaleString('en-US') + ' pounds.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-email', cat: 'field', accent: 'rose', form: 'bare',
  ar: 'حقل يعرف أشهر خطأ في البريد', en: 'A field that knows the usual email mistake',
  ar_note: 'يكتب «gmial.com» فيعرض التصحيح قبل أن ترسل، ويقبله بضغطة. الخطأ الشائع يُصحَّح لا يُشار إليه فقط.',
  en_note: 'Type gmial.com and it offers the correction before you send, and takes it on a press. The common mistake is fixed, not merely pointed at.',
  tags: 'email typo domain fix suggestion',
  keys_ar: 'Enter يقبل التصحيح المعروض.',
  keys_en: 'Enter accepts the offered correction.',
  build: function(stage){
    var el = mk('<div class="dem"><label class="dem-w"><input class="dem-i" type="email" dir="ltr" autocomplete="off" aria-label="' + TA('البريد الإلكتروني', 'Email address') + '" placeholder="name@example.com"></label><span class="dem-f" hidden><span class="dem-ft"></span><button class="dem-b" type="button"></button></span><span class="dem-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dem-i'), f = q(el,'.dem-f'), ft = q(el,'.dem-ft'), b = q(el,'.dem-b'), s = q(el,'.dem-s');
    var typos = {'gmial.com':'gmail.com','gmail.co':'gmail.com','hotmial.com':'hotmail.com','yahoo.co':'yahoo.com','outlok.com':'outlook.com'};
    var fix = null;
    on(i,'input',function(){
      var v = i.value.trim().toLowerCase();
      var at = v.indexOf('@');
      var dom = at >= 0 ? v.slice(at+1) : '';
      fix = typos[dom] || null;
      if (fix) {
        f.hidden = false;
        say(ft, 'هل تقصد ', 'Did you mean ');
        say(b, v.slice(0, at+1) + fix, v.slice(0, at+1) + fix);
        say(s, 'الخطأ في اسم النطاق.', 'The domain is misspelled.');
      } else { f.hidden = true; say(s, 'اكتب البريد، وأشهر خطأ في اسم النطاق يُصحَّح.', 'Type the address, and the usual domain mistake gets corrected.'); }
    });
    on(b,'click',function(){
      if (!fix) return;
      var v = i.value.trim();
      i.value = v.slice(0, v.indexOf('@')+1) + fix;
      f.hidden = true; fix = null;
      say(s, 'صُحّح النطاق.', 'The domain was corrected.');
    });
    on(i,'keydown',function(e){ if (e.key === 'Enter' && fix) { e.preventDefault(); b.click(); } });
        say(s, 'اكتب البريد، وأشهر خطأ في اسم النطاق يُصحَّح.', 'Type the address, and the usual domain mistake gets corrected.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-card', cat: 'field', accent: 'graphite', form: 'square',
  ar: 'حقل رقم يعرف نوع بطاقته', en: 'A number field that knows its card',
  ar_note: 'أول رقم يقول Visa أو Mastercard، وخانة التحقق تُحسب أثناء الكتابة. الحقل يسمّي الخطأ في آخر رقم بدل أن يتركه للإرسال.',
  en_note: 'The first digit says Visa or Mastercard, and the check digit is worked out as you type. The field names the error in the last digit instead of leaving it for submit.',
  tags: 'card number visa mastercard luhn check type',
  keys_ar: 'أرقام فقط، ويُعلن نوع البطاقة وصحتها.',
  keys_en: 'Digits only, and the card type and validity are announced.',
  build: function(stage){
    var el = mk('<div class="dcd2"><label class="dcd2-w"><input class="dcd2-i" type="text" inputmode="numeric" dir="ltr" maxlength="19" autocomplete="cc-number" aria-label="' + TA('رقم البطاقة', 'Card number') + '"><span class="dcd2-t" aria-hidden="true"></span></label><span class="dcd2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dcd2-i'), t = q(el,'.dcd2-t'), s = q(el,'.dcd2-s');
    function luhn(d){
      var sum = 0, alt = false;
      for (var k = d.length-1; k >= 0; k--) { var n = +d[k]; if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; }
      return sum % 10 === 0;
    }
    on(i,'input',function(){
      var d = i.value.replace(/\D/g,'').slice(0,16);
      i.value = d.replace(/(.{4})/g,'$1 ').trim();
      var kind = d[0] === '4' ? 'VISA' : (d[0] === '5' ? 'MC' : (d[0] === '3' ? 'AMEX' : ''));
      t.textContent = kind;
      el.setAttribute('data-kind', kind ? '1' : '0');
      if (!d) { say(s, '', ''); return; }
      if (d.length < 16) { say(s, 'بقي ' + ar(16-d.length) + ' أرقام.', (16-d.length) + ' digits to go.'); return; }
      if (luhn(d)) { el.setAttribute('data-ok','1'); el.removeAttribute('data-bad'); say(s, 'الرقم صحيح حسابيًا.', 'The number passes the check digit.'); }
      else { el.setAttribute('data-bad','1'); el.removeAttribute('data-ok'); say(s, 'الرقم الأخير لا يطابق الباقي.', 'The last digit does not match the rest.'); }
    });
        say(s, 'أول رقم يقول نوع البطاقة، وخانة التحقق تُحسب أثناء الكتابة.', 'The first digit names the card, and the check digit is worked out as you type.');
stage.appendChild(el);
  }
});

piece({
  id: 'field-unit', cat: 'field', accent: 'olive', form: 'frame',
  ar: 'حقل بوحدته بجانبه', en: 'A field with its unit beside it',
  ar_note: 'الرقم والوحدة في صف واحد، والوحدة تُبدَّل بضغطة فيتحول الرقم معها: ٢ مترًا تصير ٢٠٠ سنتيمتر. لا تحويل في الرأس.',
  en_note: 'Number and unit sit on one row, and pressing the unit changes both: 2 metres becomes 200 centimetres. No converting in your head.',
  tags: 'unit measure convert metre centimetre number',
  keys_ar: 'Enter على الوحدة يبدّلها ويحوّل الرقم.',
  keys_en: 'Enter on the unit switches it and converts the number.',
  build: function(stage){
    var el = mk('<div class="dun2"><label class="dun2-w"><input class="dun2-i" type="text" inputmode="decimal" dir="ltr" aria-label="' + TA('القيمة', 'Value') + '" value="2"><button class="dun2-u" type="button">' + T('متر', 'm') + '</button></label><span class="dun2-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dun2-i'), u = q(el,'.dun2-u'), s = q(el,'.dun2-s'), cm = false;
    on(u,'click',function(){
      var v = parseFloat(i.value.replace(/[^\d.]/g,'')) || 0;
      cm = !cm;
      var nv = cm ? v * 100 : v / 100;
      i.value = String(Math.round(nv * 100) / 100);
      say(u, cm ? 'سنتيمتر' : 'متر', cm ? 'centimetres' : 'metres');
      say(s, 'حوّل الرقم مع الوحدة.', 'The number was converted with the unit.');
    });
    on(i,'input',function(){ el.setAttribute('data-typed','1'); });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-required', cat: 'field', accent: 'vermilion', form: 'square',
  ar: 'حقل يعلن نقصه عند المحاولة', en: 'A field that declares itself missing on attempt',
  ar_note: 'الحقل فارغ ولا يصرخ قبل أن تحاول. عند الإرسال يُعلَّم الناقص ويُنتقل إليه التركيز، ويُقال كم بقي.',
  en_note: 'The field is empty and does not shout before you try. On submit the missing one is marked, focus moves to it, and you are told how many are left.',
  tags: 'required missing submit focus error form',
  keys_ar: 'Enter يرسل، فإن نقص شيء انتقل التركيز إليه.',
  keys_en: 'Enter submits, and if something is missing focus moves to it.',
  build: function(stage){
    var el = mk('<div class="drq"><label class="drq-w"><span class="drq-l">' + T('الاسم', 'Name') + '</span><input class="drq-i" type="text" aria-label="' + TA('الاسم', 'Name') + '"></label><label class="drq-w"><span class="drq-l">' + T('البريد', 'Email') + '</span><input class="drq-i" type="email" dir="ltr" aria-label="' + TA('البريد', 'Email') + '"></label><button class="drq-b" type="button">' + T('أرسل', 'Send') + '</button><span class="drq-s" role="status" aria-live="polite"></span></div>');
    var ins = el.querySelectorAll('.drq-i'), b = q(el,'.drq-b'), s = q(el,'.drq-s');
    on(b,'click',function(){
      var missing = [];
      Array.prototype.forEach.call(ins, function(x){ if (!x.value.trim()) missing.push(x); x.removeAttribute('data-miss'); });
      if (!missing.length) { say(s, 'أُرسل.', 'Sent.'); return; }
      missing.forEach(function(x){ x.setAttribute('data-miss','1'); });
      missing[0].focus();
      say(s, 'ينقص ' + ar(missing.length) + ' من ٢.', missing.length + ' of 2 are missing.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-trim', cat: 'field', accent: 'plum', form: 'pill',
  ar: 'حقل ينظّف المسافات ويقول', en: 'A field that cleans spaces and says so',
  ar_note: 'اللصق من مستند يجلب مسافات في الطرفين. الحقل يحذفها عند الخروج ويقول إنه فعل، فلا تصل إلى قاعدة البيانات صامتة.',
  en_note: 'Pasting from a document brings spaces at both ends. The field removes them on leaving and says it did, so they never reach the database silently.',
  tags: 'trim spaces paste clean whitespace',
  keys_ar: 'الخروج من الحقل ينظّف ويعلن.',
  keys_en: 'Leaving the field cleans it and announces it.',
  build: function(stage){
    var el = mk('<div class="dtr"><label class="dtr-w"><input class="dtr-i" type="text" aria-label="' + TA('اسم المستخدم', 'Username') + '" value="  عبدالرحمن  "></label><span class="dtr-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dtr-i'), s = q(el,'.dtr-s');
    say(s, 'فيه مسافات زائدة في الطرفين.', 'It has extra spaces at both ends.');
    on(i,'blur',function(){
      var before = i.value, after = before.trim();
      if (before !== after) {
        i.value = after; el.setAttribute('data-trim','1');
        var k = before.length - after.length;
        say(s, k === 1 ? 'أُزيلت مسافة واحدة.' : 'أُزيلت ' + ar(k) + ' مسافات.', k + ' spaces were removed.');
      } else { say(s, 'لا مسافات زائدة.', 'No extra spaces.'); }
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'field-zone', cat: 'field', accent: 'teal', form: 'square',
  ar: 'حقل يوقّت لك قبل أن تحفظ', en: 'A field that times it for you before you save',
  ar_note: 'تختار منطقة، فيظهر الوقت عندها الآن. الموعد الذي تكتبه لغيرك يُقرأ بوقته لا بوقتك.',
  en_note: 'You pick a zone and it shows the time there right now. An appointment you write for someone else reads in their time, not yours.',
  tags: 'timezone time local city clock',
  keys_ar: 'Enter على المدينة يعرض وقتها.',
  keys_en: 'Enter on a city shows its time.',
  build: function(stage){
    var el = mk('<div class="dzn"><label class="dzn-w"><select class="dzn-sel"><option value="Africa/Cairo">' + TA('القاهرة', 'Cairo') + '</option><option value="Europe/London">' + TA('لندن', 'London') + '</option><option value="Asia/Dubai">' + TA('دبي', 'Dubai') + '</option><option value="America/New_York">' + TA('نيويورك', 'New York') + '</option></select></label><span class="dzn-v" dir="ltr"></span><span class="dzn-s" role="status" aria-live="polite"></span></div>');
    var sel = q(el,'.dzn-sel'), v = q(el,'.dzn-v'), s = q(el,'.dzn-s');
    function paint(){
      var tz = sel.value;
      var now = new Date().toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
      v.textContent = now;
      say(s, 'الوقت الآن هناك ' + now + '.', 'The time there is ' + now + '.');
    }
    paint();
    on(sel,'change',paint);
    stage.appendChild(el);
  }
});
})();
