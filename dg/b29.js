/* Pieces ported from the single-file demo he pasted on 16 December.
   Same house rules as every other piece: mk() for markup, q() for lookups,
   on() for handlers (so unmount cleans up), say() for anything a screen reader
   should hear, and both languages everywhere. Class names are prefixed per
   piece because the gallery mounts many pieces in one document. */
(function(){
'use strict';
var K = window.DGK, T = K.T, say = K.say, mk = K.mk, q = K.q, on = K.on, later = K.later, reduce = K.reduce;
var P = window.DGP;
function piece(o){ P.push(o); }
function copyText(t){
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
  return new Promise(function(ok, no){
    var a = document.createElement('textarea');
    a.value = t; a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a); a.select();
    try { document.execCommand('copy') ? ok() : no(); } catch(e){ no(e); }
    a.remove();
  });
}

/* 01 hold to delete ------------------------------------------------------- */
piece({
  id: 'ring-delete', cat: 'btn', accent: 'vermilion', form: 'frame',
  ar: 'حذف بالضغط المطوّل', en: 'Delete by holding',
  ar_note: 'حلقة تُملأ أثناء الضغط، ولا يُحذف شيء قبل أن تكتمل. ترفع إصبعك فترجع الحلقة إلى أولها، ويكفي لوحة المفاتيح أيضًا: المسافة أو Enter تُمسك، ورفعهما تُلغي.',
  en_note: 'A ring fills while you hold, and nothing is deleted until it closes. Lift your finger and the ring returns to the start. The keyboard works too: Space or Enter holds, releasing cancels.',
  tags: 'hold delete ring confirm long press keyboard',
  keys_ar: 'المسافة أو Enter تُمسك، ورفعهما تُلغي.',
  keys_en: 'Space or Enter holds; releasing cancels.',
  build: function(stage){
    var el = mk('<div class="d-panel rd">' +
      '<button class="rd-b" type="button">' +
        '<svg class="rd-r" viewBox="0 0 80 80" aria-hidden="true"><circle class="rd-bg" cx="40" cy="40" r="36"/><circle class="rd-fg" cx="40" cy="40" r="36"/></svg>' +
        '<svg class="rd-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>' +
      '</button>' +
      '<p class="rd-st" role="status" aria-live="polite"></p>' +
    '</div>');
    var btn = q(el, '.rd-b'), fg = q(el, '.rd-fg'), st = q(el, '.rd-st');
    var C = 226, D = 1200, holding = false, done = false, t0 = 0, raf = 0;
    fg.style.strokeDasharray = C;
    fg.style.strokeDashoffset = C;
    function idle(){ say(st, 'اضغط مطولًا (أو المسافة) للحذف.', 'Hold (or press Space) to delete.'); btn.setAttribute('aria-label', K.TA('اضغط مطولًا للحذف', 'Hold to delete')); }
    function frame(t){
      if (!holding) return;
      var p = Math.min((t - t0) / D, 1);
      fg.style.strokeDashoffset = C * (1 - p);
      if (p >= 1){ holding = false; finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function start(){
      if (holding || done) return;
      holding = true; t0 = performance.now();
      el.setAttribute('data-on', '1');
      say(st, 'أمسك…', 'Holding…');
      if (reduce){ fg.style.strokeDashoffset = 0; later(function(){ if (holding){ holding = false; finish(); } }, D); return; }
      raf = requestAnimationFrame(frame);
    }
    function stop(){
      if (!holding) return;
      holding = false; cancelAnimationFrame(raf);
      fg.style.strokeDashoffset = C;
      el.removeAttribute('data-on');
      el.setAttribute('data-back', '1');
      later(function(){ el.removeAttribute('data-back'); }, 320);
      say(st, 'أُلغي. لم يُحذف شيء.', 'Cancelled. Nothing was deleted.');
    }
    function finish(){
      done = true; cancelAnimationFrame(raf);
      fg.style.strokeDashoffset = 0;
      el.setAttribute('data-done', '1');
      say(st, 'تم الحذف.', 'Deleted.');
      later(function(){ done = false; el.removeAttribute('data-done'); fg.style.strokeDashoffset = C; idle(); }, 2000);
    }
    on(btn, 'pointerdown', function(e){ try { btn.setPointerCapture(e.pointerId); } catch(err){} start(); });
    on(btn, 'pointerup', stop);
    on(btn, 'pointercancel', stop);
    on(btn, 'pointerleave', function(){ if (holding) stop(); });
    on(btn, 'keydown', function(e){
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat){ e.preventDefault(); start(); }
    });
    on(btn, 'keyup', function(e){ if (e.key === ' ' || e.key === 'Enter') stop(); });
    on(btn, 'contextmenu', function(e){ e.preventDefault(); });
    idle();
    stage.appendChild(el);
  }
});

/* 02 magnetic button ------------------------------------------------------ */
piece({
  id: 'magnet-btn', cat: 'motion', accent: 'blue', form: 'square',
  ar: 'زر مغناطيسي', en: 'A magnetic button',
  ar_note: 'الزر ينجذب قليلًا نحو المؤشر وأنت قريب منه، ويرجع إلى مكانه حين يخرج. من يطلب تقليل الحركة لا يرى الانجذاب أصلًا، والزر يعمل بالنقر وحده.',
  en_note: 'The button leans a little toward the pointer as it comes near, and settles back when the pointer leaves. Anyone who asked for less motion never sees the pull at all, and a plain click works on its own.',
  tags: 'magnet hover pointer motion button',
  keys_ar: 'Tab ينقل التركيز إليه، وEnter أو المسافة ينقرانه.',
  keys_en: 'Tab reaches it; Enter or Space presses it.',
  build: function(stage){
    var el = mk('<div class="d-panel mg">' +
      '<div class="mg-w"><button class="mg-b" type="button">' + T('اقترب', 'Come closer') + '</button></div>' +
      '<p class="mg-st" role="status" aria-live="polite"></p>' +
    '</div>');
    var wrap = q(el, '.mg-w'), btn = q(el, '.mg-b'), st = q(el, '.mg-st');
    say(st, reduce ? 'الانجذاب موقوف لأن نظامك يطلب تقليل الحركة.' : 'حرّك المؤشر حول الزر.', reduce ? 'The pull is off because your system asks for less motion.' : 'Move the pointer near the button.');
    on(wrap, 'pointermove', function(e){
      if (reduce) return;
      var r = btn.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      btn.style.transform = 'translate(' + (x * 0.35).toFixed(1) + 'px,' + (y * 0.35).toFixed(1) + 'px)';
    });
    on(wrap, 'pointerleave', function(){ btn.style.transform = ''; });
    on(btn, 'click', function(){ el.setAttribute('data-ok', '1'); later(function(){ el.removeAttribute('data-ok'); }, 700); });
    stage.appendChild(el);
  }
});

/* 03 copy with a tick ----------------------------------------------------- */
piece({
  id: 'copy-check', cat: 'btn', accent: 'teal', form: 'frame',
  ar: 'نسخ مع علامة صح', en: 'Copy, then a tick',
  ar_note: 'زر نسخ يعطي علامة صح لثانيتين ثم يرجع. إن منع المتصفح النسخ يقول ذلك بصراحة بدل أن يدّعي النجاح.',
  en_note: 'A copy button that turns into a tick for two seconds and then goes back. If the browser refuses the clipboard it says so plainly instead of pretending it worked.',
  tags: 'copy clipboard tick button',
  keys_ar: 'Enter أو المسافة ينسخان.',
  keys_en: 'Enter or Space copies.',
  build: function(stage){
    var el = mk('<div class="d-panel cp">' +
      '<div class="cp-row"><code class="cp-code" dir="ltr">npm i fancy-ui</code>' +
      '<button class="cp-b" type="button" aria-label="' + K.TA('انسخ الأمر', 'Copy the command') + '">' +
        '<svg class="cp-i cp-copy" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a1 1 0 0 0-1 1v9"/></svg>' +
        '<svg class="cp-i cp-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' +
      '</button></div>' +
      '<p class="cp-st" role="status" aria-live="polite"></p>' +
    '</div>');
    var btn = q(el, '.cp-b'), st = q(el, '.cp-st'), t = 0;
    on(btn, 'click', function(){
      clearTimeout(t);
      copyText('npm i fancy-ui').then(function(){
        el.setAttribute('data-ok', '1');
        say(st, 'تم النسخ.', 'Copied.');
      }, function(){
        say(st, 'المتصفح منع النسخ. انسخه يدويًا.', 'The browser blocked the clipboard. Copy it by hand.');
      });
      t = setTimeout(function(){ el.removeAttribute('data-ok'); say(st, '', ''); }, 2000);
    });
    stage.appendChild(el);
  }
});

/* 04 download with progress ----------------------------------------------- */
piece({
  id: 'dl-progress', cat: 'data', accent: 'blue', form: 'frame',
  ar: 'زر تحميل بتقدّم', en: 'A download button with progress',
  ar_note: 'الشريط داخل الزر نفسه يمتلئ حتى يكتمل، ثم يقول تم التحميل ويرجع. الزر لا يقبل نقرة ثانية أثناء العمل.',
  en_note: 'The bar inside the button fills as the file comes down, then it says it is done and resets. A second click is refused while it is working.',
  tags: 'download progress button state',
  keys_ar: 'Enter أو المسافة يبدآن التحميل.',
  keys_en: 'Enter or Space starts it.',
  build: function(stage){
    var el = mk('<div class="d-panel dp">' +
      '<button class="dp-b" type="button" style="--p:0"><span class="dp-f" aria-hidden="true"></span><span class="dp-l">' + T('تحميل الملف', 'Download the file') + '</span></button>' +
      '<p class="dp-st" role="status" aria-live="polite"></p>' +
    '</div>');
    var btn = q(el, '.dp-b'), fill = q(el, '.dp-f'), lab = q(el, '.dp-l'), st = q(el, '.dp-st');
    var running = false, pct = 0, id = 0;
    function label(p){ lab.textContent = K.TA('جارٍ التحميل ' + p + '٪', 'Downloading ' + p + '%'); }
    on(btn, 'click', function(){
      if (running) return;
      running = true; pct = 0; el.setAttribute('data-run', '1'); btn.setAttribute('aria-busy', 'true');
      id = setInterval(function(){
        pct += Math.random() * 12 + 4;
        if (pct >= 100){
          pct = 100; clearInterval(id);
          el.setAttribute('data-done', '1'); el.removeAttribute('data-run');
          btn.removeAttribute('aria-busy');
          lab.textContent = K.TA('تم التحميل', 'Downloaded');
          say(st, 'اكتمل التحميل.', 'The download finished.');
          later(function(){
            el.removeAttribute('data-done'); fill.style.width = '0%';
            lab.textContent = K.TA('تحميل الملف', 'Download the file');
            say(st, '', ''); running = false;
          }, 1800);
        } else {
          label(Math.round(pct));
          fill.style.width = pct + '%';
        }
      }, 180);
    });
    stage.appendChild(el);
  }
});

/* 05 tabs with a sliding background --------------------------------------- */
piece({
  id: 'tabs-slide', cat: 'nav', accent: 'violet', form: 'frame',
  ar: 'تبويبات بخلفية منزلقة', en: 'Tabs with a sliding background',
  ar_note: 'خلفية واحدة تنزلق بين التبويبات. كل تبويب مرتبط بلوحته: aria-controls على التبويب، وaria-labelledby على اللوحة، والأسهم تنقل بين التبويبات كما يتوقع قارئ الشاشة.',
  en_note: 'One background slides between the tabs. Each tab is tied to its panel: aria-controls on the tab, aria-labelledby on the panel, and the arrow keys move between tabs the way a screen reader expects.',
  tags: 'tabs tablist tabpanel aria keyboard nav',
  keys_ar: 'الأسهم تنتقل بين التبويبات، وHome وEnd إلى الأول والأخير.',
  keys_en: 'Arrows move between tabs; Home and End go to the first and last.',
  build: function(stage){
    var tabs = [
      ['all', 'الكل', 'All', 'كل الطلبات، الأحدث أولًا.', 'Every order, newest first.'],
      ['active', 'نشط', 'Active', 'الطلبات التي لم تُسلّم بعد.', 'The orders that have not been delivered yet.'],
      ['archived', 'مؤرشف', 'Archived', 'طلبات مكتملة أو ملغاة.', 'Orders that are finished or cancelled.']
    ];
    var html = '<div class="d-panel tb"><div class="tb-tl" role="tablist" aria-label="' + K.TA('حالة الطلبات', 'Order state') + '"><span class="tb-ind" aria-hidden="true"></span>';
    tabs.forEach(function(t, i){
      html += '<button class="tb-t" type="button" role="tab" id="tb-t-' + t[0] + '" aria-controls="tb-p-' + t[0] + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '">' + T(t[1], t[2]) + '</button>';
    });
    html += '</div>';
    tabs.forEach(function(t, i){
      html += '<div class="tb-p" role="tabpanel" id="tb-p-' + t[0] + '" aria-labelledby="tb-t-' + t[0] + '"' + (i === 0 ? '' : ' hidden') + '><p>' + T(t[3], t[4]) + '</p></div>';
    });
    html += '<p class="tb-st" role="status" aria-live="polite"></p></div>';
    var el = mk(html);
    var list = q(el, '.tb-tl'), ind = q(el, '.tb-ind'), st = q(el, '.tb-st');
    var btns = [].slice.call(el.querySelectorAll('.tb-t'));
    var panels = tabs.map(function(t){ return q(el, '#tb-p-' + t[0]); });
    function place(b){
      if (!b) return;
      ind.style.width = b.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + (b.offsetLeft - list.scrollLeft) + 'px)';
    }
    function select(i, focus){
      btns.forEach(function(b, j){
        var on = i === j;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
        panels[j].hidden = !on;
      });
      place(btns[i]);
      if (focus) btns[i].focus();
      say(st, 'المحدد: ' + tabs[i][1] + '.', 'Selected: ' + tabs[i][2] + '.');
    }
    btns.forEach(function(b, i){
      on(b, 'click', function(){ select(i, false); });
      on(b, 'keydown', function(e){
        var n = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % btns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = btns.length - 1;
        if (n >= 0){ e.preventDefault(); select(n, true); }
      });
    });
    select(0, false);
    if (!reduce) ind.style.transition = 'transform .22s ease, width .22s ease';
    later(function(){ place(btns[0]); }, 60);
    stage.appendChild(el);
  }
});

/* 06 slider with a floating value ----------------------------------------- */
piece({
  id: 'slider-value', cat: 'range', accent: 'violet', form: 'frame',
  ar: 'سلايدر بقيمة عائمة', en: 'A slider with a floating value',
  ar_note: 'القيمة تطفو فوق المقبض وتتحرك معه، ويُعلنها قارئ الشاشة عند كل تغيير. المسار من اليسار لليمين لأن الأرقام تُقرأ هكذا، والنص يبقى بلغة الصفحة.',
  en_note: 'The value floats above the thumb and travels with it, and a screen reader hears it on every change. The track runs left to right because numbers read that way, while the text stays in the page language.',
  tags: 'slider range value output floating',
  keys_ar: 'الأسهم تغيّر القيمة، وHome وEnd إلى الطرفين.',
  keys_en: 'Arrows change the value; Home and End jump to either end.',
  build: function(stage){
    var el = mk('<div class="d-panel sv">' +
      '<div class="sv-w" dir="ltr"><output class="sv-o" aria-hidden="true">50</output>' +
      '<input class="sv-i" type="range" min="0" max="100" value="50" aria-label="' + K.TA('القيمة', 'Value') + '"></div>' +
      '<p class="sv-st" role="status" aria-live="polite"></p>' +
    '</div>');
    var w = q(el, '.sv-w'), i = q(el, '.sv-i'), o = q(el, '.sv-o'), st = q(el, '.sv-st');
    function update(){
      var v = +i.value, p = (v - i.min) / (i.max - i.min) * 100;
      i.style.setProperty('--v', p + '%');
      o.style.insetInlineStart = 'calc(' + p + '% + ' + (12 - p * 0.24) + 'px)';
      o.textContent = v;
      say(st, 'القيمة ' + v + '.', 'Value ' + v + '.');
    }
    on(i, 'input', update);
    update();
    stage.appendChild(el);
  }
});

/* 07 one-time code -------------------------------------------------------- */
piece({
  id: 'otp-input', cat: 'field', accent: 'blue', form: 'frame',
  ar: 'رمز تحقق من ست خانات', en: 'A six-box one-time code',
  ar_note: 'ست خانات تنتقل تلقائيًا، وتقبل اللصق كاملًا، وBackspace يرجع للخانة السابقة، والأسهم تتنقل. كل خانة معلّمة برقمها لقارئ الشاشة، والرمز يُعلن عند اكتماله.',
  en_note: 'Six boxes that move on their own, take a whole pasted code, step back on Backspace and move with the arrows. Each box is labelled with its number for a screen reader, and the code is announced once it is complete.',
  tags: 'otp code verification input paste keyboard',
  keys_ar: 'اكتب أو الصق الرمز، وBackspace يرجع، والأسهم تتنقل.',
  keys_en: 'Type or paste the code; Backspace steps back and the arrows move.',
  build: function(stage){
    var el = mk('<div class="d-panel ot"><div class="ot-box" dir="ltr"></div><p class="ot-st" role="status" aria-live="polite"></p></div>');
    var box = q(el, '.ot-box'), st = q(el, '.ot-st'), ins = [];
    for (var k = 0; k < 6; k++){
      var e = mk('<input class="ot-i" type="text" inputmode="numeric" maxlength="1" autocomplete="' + (k ? 'off' : 'one-time-code') + '" aria-label="' + K.TA('الخانة ' + (k + 1) + ' من ٦', 'Box ' + (k + 1) + ' of 6') + '">');
      box.appendChild(e); ins.push(e);
    }
    function check(){
      var v = ins.map(function(x){ return x.value; }).join('');
      var ok = v.length === 6;
      el.setAttribute('data-ok', ok ? '1' : '0');
      say(st, ok ? 'الرمز ' + v + ' جاهز.' : 'اكتب أو الصق ستة أرقام.', ok ? 'The code ' + v + ' is ready.' : 'Type or paste six digits.');
    }
    ins.forEach(function(inp, idx){
      on(inp, 'input', function(){
        inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
        if (inp.value && ins[idx + 1]) ins[idx + 1].focus();
        check();
      });
      on(inp, 'keydown', function(ev){
        if (ev.key === 'Backspace' && !inp.value && ins[idx - 1]){ ins[idx - 1].focus(); ins[idx - 1].value = ''; check(); }
        if (ev.key === 'ArrowLeft' && ins[idx - 1]) ins[idx - 1].focus();
        if (ev.key === 'ArrowRight' && ins[idx + 1]) ins[idx + 1].focus();
      });
      on(inp, 'focus', function(){ inp.select(); });
      on(inp, 'paste', function(ev){
        ev.preventDefault();
        var d = (ev.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        d.split('').forEach(function(c, j){ ins[j].value = c; });
        (ins[Math.min(d.length, 5)]).focus(); check();
      });
    });
    check();
    stage.appendChild(el);
  }
});

/* 08 accordion ------------------------------------------------------------ */
piece({
  id: 'accordion-smooth', cat: 'list', accent: 'teal', form: 'frame',
  ar: 'أكورديون سلس', en: 'A smooth accordion',
  ar_note: 'كل عنوان زر يقول مفتوح أو مغلق، وكل لوحة مرتبطة بزرها بـ aria-controls، والفتح والغلق بحركة قصيرة تُلغى لمن يطلب تقليل الحركة.',
  en_note: 'Each heading is a button that says whether it is open, and each panel is tied to its button with aria-controls. The open and close animation is short, and it is dropped for anyone who asked for less motion.',
  tags: 'accordion disclosure expand collapse list',
  keys_ar: 'Enter أو المسافة تفتح وتغلق.',
  keys_en: 'Enter or Space opens and closes.',
  build: function(stage){
    var data = [
      ['ما هو الاشتراك؟', 'What is the subscription?', 'اشتراك شهري يمكن إلغاؤه في أي وقت.', 'A monthly plan you can cancel at any time.'],
      ['هل بياناتي آمنة؟', 'Is my data safe?', 'كل شيء يعمل داخل متصفحك ولا يُرفع.', 'Everything runs inside your browser and nothing is uploaded.'],
      ['كيف أتواصل معكم؟', 'How do I reach you?', 'من صفحة عن الموقع.', 'From the About page.']
    ];
    var el = mk('<div class="d-panel ac"></div>');
    data.forEach(function(d, i){
      var it = mk('<div class="ac-it">' +
        '<button class="ac-hd" type="button" aria-expanded="' + (i === 0 ? 'true' : 'false') + '" aria-controls="ac-b' + i + '">' +
          '<span>' + T(d[0], d[1]) + '</span>' +
          '<svg class="ac-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button>' +
        '<div class="ac-bd" id="ac-b' + i + '" role="region"><div><p>' + T(d[2], d[3]) + '</p></div></div>' +
      '</div>');
      el.appendChild(it);
      on(q(it, '.ac-hd'), 'click', function(){
        var open = this.getAttribute('aria-expanded') === 'true';
        this.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    });
    stage.appendChild(el);
  }
});

/* 09 toast with undo ------------------------------------------------------ */
piece({
  id: 'toast-undo', cat: 'overlay', accent: 'amber', form: 'frame',
  ar: 'توست مع تراجع', en: 'A toast with undo',
  ar_note: 'حذف يعطيك أربع ثوانٍ للتراجع، وشريط أسفل التوست يقول كم بقي. التراجع يلغي المؤقت ويقول إنه تم. من يطلب تقليل الحركة يرى التوست بدون حركة دخول.',
  en_note: 'A delete that gives you four seconds to take it back, with a bar under the toast showing what is left. Undo cancels the timer and says so. Anyone who asked for less motion gets the toast without the entrance animation.',
  tags: 'toast undo delete snackbar timer',
  keys_ar: 'Tab إلى زر التراجع ثم Enter.',
  keys_en: 'Tab to the undo button, then Enter.',
  build: function(stage){
    var el = mk('<div class="d-panel to">' +
      '<button class="to-del" type="button">' + T('احذف الرسالة', 'Delete the message') + '</button>' +
      '<div class="to-t" role="status" aria-live="polite" hidden><span class="to-m"></span><button class="to-u" type="button">' + T('تراجع', 'Undo') + '</button><i class="to-bar" aria-hidden="true"></i></div>' +
    '</div>');
    var del = q(el, '.to-del'), t = q(el, '.to-t'), msg = q(el, '.to-m'), undo = q(el, '.to-u'), bar = q(el, '.to-bar');
    var id = 0;
    function hide(){ t.hidden = true; }
    on(del, 'click', function(){
      clearTimeout(id);
      t.hidden = false; el.setAttribute('data-on', '1');
      say(msg, 'تم حذف الرسالة.', 'The message was deleted.');
      if (!reduce){ bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      id = later(hide, 4000);
    });
    on(undo, 'click', function(){
      clearTimeout(id);
      say(msg, 'تم التراجع.', 'Undone.');
      bar.style.animation = 'none';
      id = later(hide, 1200);
    });
    stage.appendChild(el);
  }
});

/* 10 skeleton while loading ----------------------------------------------- */
piece({
  id: 'skeleton-load', cat: 'data', accent: 'graphite', form: 'frame',
  ar: 'سكيليتون أثناء التحميل', en: 'A skeleton while it loads',
  ar_note: 'هيكل رمادي يقول إن شيئًا قادم بدل صفحة فارغة، ثم يحل مكانه المحتوى. الحركة اللامعة تُلغى لمن يطلب تقليل الحركة ويبقى الهيكل ثابتًا.',
  en_note: 'A grey shape that says something is coming instead of an empty page, then the real content replaces it. The shimmer is dropped for anyone who asked for less motion, and the skeleton simply sits still.',
  tags: 'skeleton loading placeholder shimmer',
  keys_ar: 'زر إعادة التحميل يعيد الحالة.',
  keys_en: 'The reload button starts it again.',
  build: function(stage){
    var el = mk('<div class="d-panel sk" data-load="1">' +
      '<div class="sk-row sk-fake"><div class="sk-av sk-sh"></div><div class="sk-lines"><div class="sk-ln sk-sh"></div><div class="sk-ln sk-sh" style="width:60%"></div></div></div>' +
      '<div class="sk-row sk-real"><div class="sk-av sk-me"></div><div><b class="sk-name"></b><div class="sk-role"></div></div></div>' +
      '<button class="sk-b" type="button">' + T('أعد التحميل', 'Load it again') + '</button>' +
    '</div>');
    var b = q(el, '.sk-b'), name = q(el, '.sk-name'), role = q(el, '.sk-role');
    say(name, 'سارة أحمد', 'Sara Ahmed');
    say(role, 'مهندسة واجهات', 'Interface engineer');
    var t = 0;
    function load(){
      clearTimeout(t);
      el.removeAttribute('data-loaded');
      t = later(function(){ el.setAttribute('data-loaded', '1'); }, 1800);
    }
    on(b, 'click', load);
    load();
    stage.appendChild(el);
  }
});
})();
