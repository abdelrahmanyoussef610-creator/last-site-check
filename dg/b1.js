/* Buttons and fields. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later, lang = K.lang;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

/* --- buttons ------------------------------------------------------------ */
piece({
  id: 'btn-hold', cat: 'btn', accent: 'vermilion', form: 'frame',
  ar: 'زر يُضغط مطوّلًا', en: 'A hold to confirm',
  ar_note: 'زر لا يعمل بالنقر. تضغط فيمتلئ شريط داخله، فإن رفعت يدك قبل أن يكتمل أُلغي الإرسال وارتد الزر. الشريط يقول كم بقي، والزر لا يرسل شيئًا قبل أن يكتمل.',
  en_note: 'A button that ignores a click. Press and a ring fills around it; lift early and the send is cancelled with a nudge back. The bar tells you how much is left, and nothing is sent before it closes.',
  tags: 'hold confirm delete send progress press long',
  keys_ar: 'المسافة أو Enter تبدأ الإمساك، ورفعهما يلغي.',
  keys_en: 'Space or Enter starts the hold; releasing cancels.',
  build: function(stage){
    var el = mk('<div class="d-panel bh">' +
      '<div class="x-hd"><span class="x-t">' + T('إرسال التقرير', 'Send the report') + '</span><span class="x-k">1.2s</span></div>' +
      '<button class="bh-b" type="button"><span class="bh-f" aria-hidden="true"></span><span class="bh-l"></span></button>' +
      '<p class="bh-st"></p>' +
    '</div>');
    var btn = q(el, '.bh-b'), rg = q(el, '.bh-f'), lab = q(el, '.bh-l'), st = q(el, '.bh-st');
    var HOLD = 1200, t0 = 0, holding = false, done = false;
    function setP(p){ rg.style.width = (p * 100).toFixed(1) + '%'; }
    function ready(){ say(lab, 'اضغط واستمر', 'Press and hold'); say(st, 'لن يُرسل شيء قبل أن يكتمل الشريط.', 'Nothing is sent until the bar fills.'); }
    function start(){
      if (done || holding) return;
      holding = true; t0 = performance.now();
      el.setAttribute('data-on', '1'); btn.classList.add('on');
      say(st, 'أمسك…', 'Holding…');
    }
    function cancel(){
      if (!holding) return;
      holding = false; btn.classList.remove('on');
      el.removeAttribute('data-on');
      setP(0);
      el.setAttribute('data-nudge', '1');
      later(function(){ el.removeAttribute('data-nudge'); }, 320);
      say(lab, 'أُلغي', 'Cancelled');
      say(st, 'رفعت يدك قبل أن يكتمل الشريط.', 'You lifted before the bar filled.');
      later(ready, 1400);
    }
    function finish(){
      holding = false; done = true; setP(1);
      btn.classList.remove('on'); btn.classList.add('ok');
      el.setAttribute('data-ok', '1');
      var d = new Date();
      say(lab, 'تم الإرسال', 'Sent');
      say(st, 'أُرسل الساعة ' + K.pad2(d.getHours()) + ':' + K.pad2(d.getMinutes()) + '.', 'Sent at ' + K.pad2(d.getHours()) + ':' + K.pad2(d.getMinutes()) + '.');
    }
    on(btn, 'pointerdown', function(e){ e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch(err){} start(); });
    on(btn, 'pointerup', function(){ if (holding) cancel(); });
    on(btn, 'pointercancel', function(){ if (holding) cancel(); });
    on(btn, 'keydown', function(e){
      if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); if (!e.repeat) start(); }
    });
    on(btn, 'keyup', function(e){ if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); if (holding) cancel(); } });
    on(btn, 'click', function(){ if (done){ done = false; setP(0); btn.classList.remove('ok'); el.removeAttribute('data-ok'); ready(); } });
    loop(el, function(now){
      if (!holding) return;
      var p = clamp((now - t0) / HOLD, 0, 1);
      setP(p);
      if (p >= 1) finish();
    });
    ready();
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-split', cat: 'btn', accent: 'plum', form: 'square',
  ar: 'زر منشقّ', en: 'A split action',
  ar_note: 'الفعل الأساسي في النصف الأول، والبدائل خلف السهم. اختيار بديل يغيّر نص الزر نفسه، فلا يبقى الفعل مخفيًا بعد اختياره.',
  en_note: 'The main action takes the left half and the alternatives hide behind the caret. Picking one rewrites the button, so the action on the button is always the one you chose.',
  tags: 'split button menu caret actions dropdown',
  keys_ar: 'السهم لأسفل يفتح القائمة، والأسهم تنتقل، وEnter يختار، وEsc يغلق.',
  keys_en: 'Down opens the menu, arrows move, Enter picks, Escape closes.',
  build: function(stage){
    var acts = [['publish', 'نشر الآن', 'Publish now'], ['schedule', 'جدولة', 'Schedule'], ['draft', 'حفظ كمسودّة', 'Save as draft']];
    var el = mk('<div class="d-panel bs">' +
      '<div class="bs-g">' +
        '<button class="bs-go" type="button"></button>' +
        '<button class="bs-c" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="' + TA('بدائل', 'Alternatives') + '">' +
          '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
      '</div>' +
      '<ul class="bs-m" role="menu"></ul>' +
      '<p class="bs-o"></p>' +
    '</div>');
    var go = q(el, '.bs-go'), car = q(el, '.bs-c'), menu = q(el, '.bs-m'), out = q(el, '.bs-o');
    var pick = 0, items = [];
    acts.forEach(function(a, i){
      var li = mk('<li role="none"><button class="bs-i" role="menuitem" type="button">' + T(a[1], a[2]) + '</button></li>');
      menu.appendChild(li);
      var b = q(li, '.bs-i');
      items.push(b);
      on(b, 'click', function(){ choose(i); });
    });
    function setLabel(){ say(go, acts[pick][1], acts[pick][2]); }
    function open(v){
      el.setAttribute('data-open', v ? '1' : '0');
      car.setAttribute('aria-expanded', v ? 'true' : 'false');
      if (v){ items[pick].focus(); }
    }
    function choose(i){
      pick = i; setLabel(); open(false);
      say(out, 'الفعل الحالي: ' + acts[i][1] + '.', 'Current action: ' + acts[i][2] + '.');
      go.focus();
    }
    on(car, 'click', function(){ open(el.getAttribute('data-open') !== '1'); });
    on(car, 'keydown', function(e){ if (e.key === 'ArrowDown'){ e.preventDefault(); open(true); } });
    on(menu, 'keydown', function(e){
      var i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown'){ e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Escape'){ e.preventDefault(); open(false); car.focus(); }
    });
    on(go, 'click', function(){ say(out, 'نُفّذ: ' + acts[pick][1] + '.', 'Ran: ' + acts[pick][2] + '.'); });
    on(el, 'focusout', function(e){ if (!el.contains(e.relatedTarget)) open(false); });
    setLabel();
    say(out, 'اختر الفعل من السهم.', 'Pick an action from the caret.');
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-vote', cat: 'btn', accent: 'teal', form: 'pill',
  ar: 'زر تصويت يعدّ', en: 'A vote that counts',
  ar_note: 'الرقم جزء من الزر لا بجانبه. الضغط يزيده واحدًا ويملأ الزر، والضغط مرة أخرى يسحب الصوت ويعيده كما كان، فما من حالة تُترك في الوسط.',
  en_note: 'The number lives inside the button, not beside it. A press adds one and fills the button; a second press takes the vote back and returns the count, so the piece never sits in a half state.',
  tags: 'vote like count toggle heart poll',
  keys_ar: 'المسافة أو Enter تصوّت وتسحب الصوت.',
  keys_en: 'Space or Enter votes and unvotes.',
  build: function(stage){
    var el = mk('<div class="d-panel bv">' +
      '<button class="bv-b" type="button" aria-pressed="false">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 20.3l-1.5-1.35C5.4 14.36 2.5 11.73 2.5 8.5A4.5 4.5 0 0 1 7 4c1.9 0 3.5 1.1 5 2.9C13.5 5.1 15.1 4 17 4a4.5 4.5 0 0 1 4.5 4.5c0 3.23-2.9 5.86-8 10.45z"/></svg>' +
        '<span class="bv-n">128</span>' +
      '</button>' +
      '<span class="bv-c"></span>' +
    '</div>');
    var b = q(el, '.bv-b'), n = q(el, '.bv-n'), c = q(el, '.bv-c');
    var base = 128, on_ = false;
    function paint(anim){
      n.textContent = String(base + (on_ ? 1 : 0));
      b.setAttribute('aria-pressed', on_ ? 'true' : 'false');
      el.setAttribute('data-on', on_ ? '1' : '0');
      if (anim){ n.setAttribute('data-pop', '1'); later(function(){ n.removeAttribute('data-pop'); }, 260); }
      say(c, on_ ? 'صوتك مسجّل' : '١٢٨ صوتًا', on_ ? 'Your vote is in' : '128 votes');
    }
    on(b, 'click', function(){ on_ = !on_; paint(true); });
    paint(false);
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-ripple', cat: 'btn', accent: 'olive', form: 'round',
  ar: 'قرص يمتلئ بالضغط', en: 'A plate that fills as you press',
  ar_note: 'القرص ليس وعاءً فارغًا حول زر: حلقة داخله تمتلئ باثنتي عشرة ضغطة، والرقم في وسطها هو عدّها. عند الثانية عشرة تكتمل الحلقة وتعود إلى الصفر، فتعرف أنك بلغت النهاية.',
  en_note: 'The plate is not an empty holder around a button: a ring inside it fills over twelve presses, and the number in the middle is the count. On the twelfth the ring closes and returns to zero, so you know you reached the end.',
  tags: 'ripple round press counter ring fill twelve plate',
  keys_ar: 'Enter يضيف ضغطة، ومفتاح Backspace يمسح العدّ.',
  keys_en: 'Enter adds a press; Backspace clears the count.',
  build: function(stage){
    var FULL = 12;
    var el = mk('<div class="d-panel brp">' +
      '<button class="brp-b" type="button" aria-label="' + TA('اضغط', 'Press') + '">' +
        '<span class="brp-ring" aria-hidden="true"></span>' +
        '<span class="brp-n">0</span><span class="brp-l"></span>' +
      '</button>' +
    '</div>');
    var b = q(el, '.brp-b'), ring = q(el, '.brp-ring'), n = q(el, '.brp-n'), l = q(el, '.brp-l');
    var count = 0, holdT = null;
    function paint(){
      n.textContent = String(count);
      ring.style.setProperty('--p', String(Math.round(count / FULL * 100)));
      el.setAttribute('data-full', count >= FULL ? '1' : '0');
      say(l, count >= FULL ? 'اكتملت' : 'من ١٢', count >= FULL ? 'Complete' : 'of 12');
      b.setAttribute('aria-label', TA('اضغط', 'Press') + ' ' + count + ' / ' + FULL);
    }
    function wave(x, y){
      var r = b.getBoundingClientRect();
      var old = b.querySelectorAll('.brp-w');
      for (var k = 0; k < old.length; k++) old[k].parentNode.removeChild(old[k]);
      var s = document.createElement('span');
      s.className = 'brp-w';
      s.style.left = (x - r.left) + 'px';
      s.style.top = (y - r.top) + 'px';
      b.appendChild(s);
      later(function(){ if (s.parentNode) s.parentNode.removeChild(s); }, 620);
    }
    function hit(x, y){
      wave(x, y);
      count = count >= FULL ? 0 : count + 1;
      paint();
      if (count >= FULL){ later(function(){ count = 0; paint(); }, 900); }
    }
    on(b, 'pointerdown', function(e){
      hit(e.clientX, e.clientY);
      holdT = later(function(){ count = 0; paint(); }, 700);
    });
    on(b, 'pointerup', function(){ if (holdT) holdT(); });
    on(b, 'pointerleave', function(){ if (holdT) holdT(); });
    on(b, 'keydown', function(e){
      if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        var r = b.getBoundingClientRect();
        hit(r.left + r.width / 2, r.top + r.height / 2);
      } else if (e.key === 'Backspace'){ e.preventDefault(); count = 0; paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-danger', cat: 'btn', accent: 'rose', form: 'bare',
  ar: 'زر خطر يسأل مرتين', en: 'A destructive button that asks twice',
  ar_note: 'الضغطة الأولى لا تحذف، بل تسلّح الزر ويعود وحده بعد أربع ثوان. بعد الحذف يبقى التراجع في مكانه، فما من طريق مسدود.',
  en_note: 'The first press deletes nothing: it arms the button, and the arming falls away on its own after four seconds. After the delete the undo stays put, so there is no dead end.',
  tags: 'delete destructive confirm undo danger',
  keys_ar: 'Enter تسلّح ثم تحذف، وEsc تلغي التسليح.',
  keys_en: 'Enter arms then deletes; Escape disarms.',
  build: function(stage){
    var el = mk('<div class="bdg">' +
      '<button class="bdg-b" type="button"><span class="bdg-l"></span></button>' +
      '<span class="bdg-bar" aria-hidden="true"></span>' +
      '<p class="bdg-h"></p>' +
      '<button class="bdg-u" type="button"></button>' +
    '</div>');
    var b = q(el, '.bdg-b'), l = q(el, '.bdg-l'), bar = q(el, '.bdg-bar'), h = q(el, '.bdg-h'), u = q(el, '.bdg-u');
    var armed = false, gone = false, timer = null;
    function paint(){
      if (gone){
        say(l, 'حُذف ١٤ ملفًا', '14 files deleted');
        el.setAttribute('data-s', 'gone');
        say(h, 'يمكنك التراجع عن الحذف.', 'You can undo the delete.');
        say(u, 'تراجع', 'Undo');
        return;
      }
      if (armed){
        say(l, 'متأكد؟ اضغط مرة أخرى', 'Sure? Press again');
        el.setAttribute('data-s', 'armed');
        say(h, 'يسقط التسليح بعد أربع ثوان.', 'The arming falls away in four seconds.');
        say(u, '', '');
        u.style.display = 'none';
        return;
      }
      say(l, 'حذف ١٤ ملفًا', 'Delete 14 files');
      el.removeAttribute('data-s');
      say(h, 'لن يُحذف شيء بالضغطة الأولى.', 'Nothing is deleted by the first press.');
      u.style.display = 'none';
    }
    function arm(){
      armed = true; paint();
      bar.setAttribute('data-run', '1');
      timer = later(function(){ armed = false; bar.removeAttribute('data-run'); paint(); }, 4000);
    }
    on(b, 'click', function(){
      if (gone) return;
      if (!armed){ arm(); return; }
      if (timer) timer();
      armed = false; gone = true;
      bar.removeAttribute('data-run');
      paint();
    });
    on(b, 'keydown', function(e){ if (e.key === 'Escape' && armed){ e.preventDefault(); armed = false; if (timer) timer(); bar.removeAttribute('data-run'); paint(); } });
    on(u, 'click', function(){ gone = false; armed = false; paint(); });
    paint();
    stage.appendChild(el);
  }
});

/* --- fields ------------------------------------------------------------- */
piece({
  id: 'field-otp', cat: 'field', accent: 'plum', form: 'square',
  ar: 'رمز من أربعة أرقام', en: 'A four digit code',
  ar_note: 'الرقم ينقلك إلى الخانة التالية، والحذف يعود بك، ولصق أربعة أرقام يملأ الخانات كلها مرة واحدة. لا حاجة إلى النقر على كل خانة.',
  en_note: 'A digit moves you on, backspace walks you back, and pasting four digits fills every box at once. You never have to click each box.',
  tags: 'otp code pin input verify digits',
  keys_ar: 'الأرقام تملأ، وBackspace يمسح ويعود، والسهمان ينتقلان.',
  keys_en: 'Digits fill, Backspace clears and steps back, arrows move.',
  build: function(stage){
    var el = mk('<div class="d-panel otp">' +
      '<div class="x-hd"><span class="x-t">' + T('رمز التحقق', 'Verification code') + '</span><span class="x-k">4</span></div>' +
      '<div class="otp-b" role="group" aria-label="' + TA('رمز من أربعة أرقام', 'Four digit code') + '"></div>' +
      '<p class="otp-s" role="status" aria-live="polite"></p>' +
    '</div>');
    var box = q(el, '.otp-b'), st = q(el, '.otp-s'), ins = [];
    for (var i = 0; i < 4; i++){
      var inp = mk('<input class="otp-i" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="' + TA('رقم', 'Digit') + ' ' + (i + 1) + '">');
      box.appendChild(inp); ins.push(inp);
    }
    function val(){ return ins.map(function(x){ return x.value; }).join(''); }
    function check(){
      var v = val(), full = v.length === 4;
      el.setAttribute('data-full', full ? '1' : '0');
      say(st, full ? 'الرمز كامل: ' + v : (v.length ? v.length + ' من 4' : 'أدخل الأربعة أرقام.'), full ? 'Complete: ' + v : (v.length ? v.length + ' of 4' : 'Enter all four digits.'));
    }
    ins.forEach(function(inp, i){
      on(inp, 'input', function(){
        inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
        if (inp.value && i < 3) ins[i + 1].focus();
        check();
      });
      on(inp, 'keydown', function(e){
        if (e.key === 'Backspace' && !inp.value && i > 0){ e.preventDefault(); ins[i - 1].focus(); ins[i - 1].value = ''; check(); }
        else if (e.key === 'ArrowLeft' && i > 0){ e.preventDefault(); ins[i - 1].focus(); }
        else if (e.key === 'ArrowRight' && i < 3){ e.preventDefault(); ins[i + 1].focus(); }
      });
      on(inp, 'paste', function(e){
        var t = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 4);
        if (!t) return;
        e.preventDefault();
        for (var j = 0; j < 4; j++) ins[j].value = t[j] || '';
        ins[Math.min(t.length, 3)].focus();
        check();
      });
      on(inp, 'focus', function(){ inp.select(); });
    });
    check();
    stage.appendChild(el);
  }
});

piece({
  id: 'field-amount', cat: 'field', accent: 'teal', form: 'frame',
  ar: 'حقل مبلغ يحسب معك', en: 'An amount that keeps up',
  ar_note: 'الأرقام تُفصل بالآلاف أثناء الكتابة، والزرّان يزيدان مئة، والشريط تحته يقول كم استهلكت من ميزانية ألفين قبل أن تصل إلى الحد.',
  en_note: 'Thousands separate as you type, the two buttons move it by a hundred, and the bar underneath shows how much of a two thousand budget is gone before you reach the limit.',
  tags: 'money amount currency input number budget',
  keys_ar: 'الأرقام تكتب، والسهمان لأعلى وأسفل يزيدان أو ينقصان مئة.',
  keys_en: 'Type digits; up and down arrows move it by a hundred.',
  build: function(stage){
    var el = mk('<div class="d-panel fa">' +
      '<div class="x-hd"><span class="x-t">' + T('المبلغ', 'Amount') + '</span><span class="x-k">' + T('ج.م', 'EGP') + '</span></div>' +
      '<div class="fa-r">' +
        '<button class="fa-s" type="button" data-d="-100" aria-label="' + TA('أنقص مئة', 'Minus a hundred') + '">−</button>' +
        '<div class="fa-w"><input class="fa-i" type="text" inputmode="numeric" value="1250" aria-label="' + TA('المبلغ', 'Amount') + '"><span class="fa-u">' + T('ج.م', 'EGP') + '</span></div>' +
        '<button class="fa-s" type="button" data-d="100" aria-label="' + TA('زد مئة', 'Plus a hundred') + '">+</button>' +
      '</div>' +
      '<div class="fa-b"><span class="fa-f"></span></div>' +
      '<p class="fa-e"></p>' +
    '</div>');
    var inp = q(el, '.fa-i'), fill = q(el, '.fa-f'), echo = q(el, '.fa-e'), BUD = 2000;
    function num(){ return parseInt(String(inp.value).replace(/[^\d]/g, ''), 10) || 0; }
    function paint(){
      var v = num();
      inp.value = v ? v.toLocaleString('en-US') : '';
      var p = clamp(v / BUD, 0, 1);
      fill.style.width = (p * 100).toFixed(1) + '%';
      el.setAttribute('data-over', v > BUD ? '1' : '0');
      var left = BUD - v;
      say(echo, v > BUD ? 'تجاوزت الميزانية بـ ' + ar(Math.abs(left).toLocaleString('en-US')) + ' ج.م.' : 'بقي ' + ar(left.toLocaleString('en-US')) + ' ج.م من ' + ar(BUD.toLocaleString('en-US')) + '.',
        v > BUD ? 'Over budget by ' + Math.abs(left).toLocaleString('en-US') + ' EGP.' : left.toLocaleString('en-US') + ' EGP left of ' + BUD.toLocaleString('en-US') + '.');
    }
    on(inp, 'input', paint);
    on(inp, 'keydown', function(e){
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){
        e.preventDefault();
        inp.value = String(clamp(num() + (e.key === 'ArrowUp' ? 100 : -100), 0, 999999));
        paint();
      }
    });
    qa(el, '.fa-s').forEach(function(b){
      on(b, 'click', function(){ inp.value = String(clamp(num() + parseInt(b.getAttribute('data-d'), 10), 0, 999999)); paint(); });
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'field-autogrow', cat: 'field', accent: 'olive', form: 'square',
  ar: 'حقل يكبر حتى حدّ ثم يتحوّل إلى تمرير',
  en: 'A field that grows to a limit, then scrolls',
  ar_note: 'الحقل يطول مع كل سطر تكتبه، ويقول كم سطرًا وكم حرفًا. عند السطر السابع يتوقّف عن الطول ويبدأ التمرير داخله، والسطر تحته يعلن ذلك صريحًا بدل أن يختفي النص.',
  en_note: 'The field grows with every line you write and says how many lines and characters. At the seventh line it stops growing and starts scrolling inside itself, and the line beneath says so plainly instead of quietly hiding the text.',
  tags: 'textarea autogrow grow lines limit scroll counter',
  keys_ar: 'اكتب أسطرًا أو الصق نصًّا طويلًا لترى الانتقال عند السادس.',
  keys_en: 'Type lines or paste a long text to see the switch at the sixth.',
  build: function(stage){
    var MAXL = 6;
    var el = mk('<div class="d-panel fag"><div class="x-hd"><span class="x-t">' + T('ملاحظة', 'Note') + '</span><span class="x-k fag-k"></span></div>' +
      '<textarea class="fag-i" rows="1" aria-label="' + TA('ملاحظة', 'Note') + '"></textarea>' +
      '<p class="fag-s" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.fag-i'), k = q(el, '.fag-k'), s = q(el, '.fag-s');
    function lines(){ return i.value.split('\n').length; }
    function paint(){
      var l = lines(), n = i.value.length;
      function w(x, one, two, few, many){ return x === 1 ? one : x === 2 ? two : x <= 10 ? ar(x) + ' ' + few : ar(x) + ' ' + many; }
      say(k, w(l, 'سطر', 'سطران', 'أسطر', 'سطرًا') + ' · ' + w(n, 'حرف', 'حرفان', 'أحرف', 'حرفًا'), l + (l === 1 ? ' line · ' : ' lines · ') + n + (n === 1 ? ' character' : ' characters'));
      i.style.height = 'auto';
      var h = i.scrollHeight;
      if (l <= MAXL){ if (h > 34) i.style.height = h + 'px'; i.style.overflowY = 'hidden'; }
      else { i.style.height = '132px'; i.style.overflowY = 'auto'; }
      el.setAttribute('data-scroll', l > MAXL ? '1' : '0');
      if (l > MAXL) say(s, 'تجاوزت ' + ar(MAXL) + ' أسطر، فصار الحقل يتمرّر داخله.', 'Past ' + MAXL + ' lines, so the field scrolls inside itself.');
      else say(s, 'يكبر مع الكتابة، ويبدأ التمرير عند ' + ar(MAXL + 1) + ' أسطر.', 'It grows as you type and scrolls from line ' + (MAXL + 1) + '.');
    }
    on(i, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'field-pastelimit', cat: 'field', accent: 'rose', form: 'frame',
  ar: 'حقل يرفض ما يزيد عن حدّه ويقول ما فعل',
  en: 'A field that refuses what is over its limit and says what it did',
  ar_note: 'ملاحظة بحدّ مئتين وثمانين حرفًا. اكتب أو ألصق أكثر من ذلك فيُقطع الزائد، ويقول السطر تحته كم حرفًا أُلصق وكم بقي، والعدّاد بجانب العنوان يتبع.',
  en_note: 'A note with a hard limit of two hundred and eighty characters. Type or paste more and the extra is cut, the line under it says how much was pasted and how much was kept, and the counter beside the title follows.',
  tags: 'limit maxlength counter textarea paste truncate characters',
  keys_ar: 'الصق نصًّا طويلًا لترى القطع والعدّاد معًا.',
  keys_en: 'Paste a long text to see the cut and the counter together.',
  build: function(stage){
    var MAX = 280, pasted = 0;
    var el = mk('<div class="d-panel fpl"><div class="x-hd"><span class="x-t">' + T('ملاحظة قصيرة', 'A short note') + '</span><span class="x-k fpl-c"></span></div>' +
      '<textarea class="fpl-i" rows="3" aria-label="' + TA('ملاحظة', 'Note') + '"></textarea>' +
      '<p class="fpl-s" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.fpl-i'), c = q(el, '.fpl-c'), s = q(el, '.fpl-s');
    function paint(){
      var n = i.value.length;
      say(c, ar(n) + ' / ' + ar(MAX), n + ' / ' + MAX);
      el.setAttribute('data-over', n >= MAX ? '1' : '0');
      if (pasted > MAX){
        say(s, 'لصقت ' + ar(pasted) + ' حرفًا، احتُفظ بـ ' + ar(n) + ' من ' + ar(MAX) + '.', 'You pasted ' + pasted + ', kept ' + n + ' of ' + MAX + '.');
        pasted = 0;
      } else if (n >= MAX){
        say(s, 'بلغت الحدّ، ولن يقبل الحقل حرفًا آخر.', 'The limit is reached, and the field will take no more.');
      } else {
        say(s, 'بقي ' + ar(MAX - n) + ' حرفًا.', (MAX - n) + ' characters left.');
      }
    }
    on(i, 'paste', function(e){
      var t = (e.clipboardData && e.clipboardData.getData('text')) || '';
      pasted = i.value.length - (i.selectionEnd - i.selectionStart) + t.length;
    });
    on(i, 'input', function(){
      if (i.value.length > MAX) i.value = i.value.slice(0, MAX);
      paint();
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'field-suggest', cat: 'field', accent: 'graphite', form: 'frame',
  ar: 'بحث يقترح قبل أن تكمل', en: 'Search that suggests',
  ar_note: 'الحرف الواحد يرشّح القائمة ويُظهر موضعه في الكلمة. الأسهم تنتقل بين الاقتراحات، وEnter يختار، وEsc يعيدك إلى ما كتبت.',
  en_note: 'One letter filters the list and marks where it matched. The arrows walk the suggestions, Enter takes one, and Escape puts back what you had typed.',
  tags: 'search suggestions autocomplete filter keyboard',
  keys_ar: 'الأسهم تنتقل، وEnter يختار، وEsc يغلق القائمة.',
  keys_en: 'Arrows move, Enter picks, Escape closes the list.',
  build: function(stage){
    var items = ['الإحصائيات', 'الأدوات', 'التصاميم', 'الفحص العميق', 'تقارير الفحص', 'سجل الزيارات'];
    var en = ['Statistics', 'Tools', 'Designs', 'Deep scan', 'Scan reports', 'Visit log'];
    var el = mk('<div class="d-panel fs">' +
      '<div class="fs-w"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="11" cy="11" r="6.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M16 16l4.4 4.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>' +
      '<input class="fs-i" type="text" placeholder="' + TA('ابحث…', 'Search…') + '" aria-label="' + TA('ابحث', 'Search') + '" role="combobox" aria-expanded="true"></div>' +
      '<ul class="fs-l" role="listbox"></ul>' +
    '</div>');
    var inp = q(el, '.fs-i'), list = q(el, '.fs-l'), at = 0;
    inp.setAttribute('data-ph-ar', 'ابحث…'); inp.setAttribute('data-ph-en', 'Search…');
    function rows(){
      var v = inp.value.trim();
      return items.map(function(a, i){ return [a, en[i]]; }).filter(function(p){
        return !v || p[0].indexOf(v) >= 0 || p[1].toLowerCase().indexOf(v.toLowerCase()) >= 0;
      });
    }
    function paint(){
      var r = rows();
      at = clamp(at, 0, Math.max(0, r.length - 1));
      list.innerHTML = r.map(function(p, i){
        return '<li class="fs-o' + (i === at ? ' at' : '') + '" role="option" aria-selected="' + (i === at) + '">' +
          '<span class="fs-m"></span>' + T(p[0], p[1]) + '</li>';
      }).join('') || '<li class="fs-e">' + T('لا نتيجة', 'No match') + '</li>';
    }
    function pick(){
      var r = rows();
      if (!r.length) return;
      inp.value = lang() === 'en' ? r[at][1] : r[at][0];
      say(q(el, '.fs-i'), r[at][0], r[at][1]);
      paint();
    }
    on(inp, 'input', function(){ at = 0; paint(); });
    on(inp, 'keydown', function(e){
      var r = rows().length;
      if (e.key === 'ArrowDown'){ e.preventDefault(); at = (at + 1) % Math.max(1, r); paint(); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); at = (at - 1 + r) % Math.max(1, r); paint(); }
      else if (e.key === 'Enter'){ e.preventDefault(); pick(); }
      else if (e.key === 'Escape'){ inp.value = ''; at = 0; paint(); }
    });
    on(list, 'pointerdown', function(e){
      var li = e.target.closest ? e.target.closest('.fs-o') : null;
      if (!li) return;
      e.preventDefault();
      at = qa(list, '.fs-o').indexOf(li);
      pick();
    });
    paint();
    stage.appendChild(el);
  }
});
})();
