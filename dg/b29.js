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

/* 11 heart with a burst --------------------------------------------------- */
piece({
  id: 'heart-burst', cat: 'toggle', accent: 'vermilion', form: 'square',
  ar: 'قلب بانفجار', en: 'A heart that bursts',
  ar_note: 'زر إعجاب يقول مضغوط أو لا بـ aria-pressed، وحين يُضغط تخرج منه أشعة قصيرة. من يطلب تقليل الحركة يحصل على القلب وحده بلا أشعة.',
  en_note: 'A like button that says whether it is pressed with aria-pressed, and a short burst of rays when it is. Anyone who asked for less motion gets the heart alone, with no burst.',
  tags: 'like heart favourite burst toggle press',
  keys_ar: 'Enter أو المسافة تضغط وتُلغيه.',
  keys_en: 'Enter or Space presses and releases it.',
  build: function(stage){
    var el = mk('<div class="d-panel hb"><button class="hb-b" type="button" aria-pressed="false" aria-label="' + K.TA('إعجاب', 'Like') + '">' +
      '<svg class="hb-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.5 5c2 0 3.7 1.1 5.5 3 1.8-1.9 3.5-3 5.5-3C21 5 23 8.6 21.6 11.8 19.5 16.4 12 21 12 21z"/></svg>' +
      '<span class="hb-r" aria-hidden="true"></span></button>' +
      '<p class="hb-st" role="status" aria-live="polite"></p></div>');
    var b = q(el, '.hb-b'), rays = q(el, '.hb-r'), st = q(el, '.hb-st');
    for (var i = 0; i < 8; i++){
      var x = document.createElement('b');
      x.style.setProperty('--r', (i * 45) + 'deg');
      rays.appendChild(x);
    }
    function state(){
      var on = b.getAttribute('aria-pressed') === 'true';
      say(st, on ? 'أُعجب به.' : 'أُلغي الإعجاب.', on ? 'Liked.' : 'Like removed.');
      b.setAttribute('aria-label', on ? K.TA('إلغاء الإعجاب', 'Remove the like') : K.TA('إعجاب', 'Like'));
    }
    on(b, 'click', function(){
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && !reduce){
        el.removeAttribute('data-burst'); void el.offsetWidth; el.setAttribute('data-burst', '1');
        later(function(){ el.removeAttribute('data-burst'); }, 650);
      }
      state();
    });
    stage.appendChild(el);
  }
});

/* 12 star rating ---------------------------------------------------------- */
piece({
  id: 'star-rating', cat: 'range', accent: 'amber', form: 'square',
  ar: 'تقييم بالنجوم', en: 'A star rating',
  ar_note: 'خمس نجوم كمجموعة أزرار اختيار: كل نجمة تقول أي واحدة هي، والأسهم تنقل الاختيار، والمرور بالفأرة يعاين بلا أن يختار. التقييم يُعلن بكلمة ورقم.',
  en_note: 'Five stars as a radio group: each star says which one it is, the arrow keys move the choice, and hovering only previews. The rating is announced as a word and a number.',
  tags: 'stars rating radio review score',
  keys_ar: 'الأسهم تختار، وHome وEnd إلى الأولى والخامسة.',
  keys_en: 'Arrows choose; Home and End go to the first and the fifth.',
  build: function(stage){
    var words = [['ضعيف', 'Poor'], ['مقبول', 'Fair'], ['جيد', 'Good'], ['ممتاز', 'Very good'], ['رائع', 'Excellent']];
    var el = mk('<div class="d-panel sr"><div class="sr-g" role="radiogroup" aria-label="' + K.TA('التقييم', 'Rating') + '"></div><p class="sr-st" role="status" aria-live="polite"></p></div>');
    var box = q(el, '.sr-g'), st = q(el, '.sr-st'), bs = [], value = 0;
    for (var i = 1; i <= 5; i++){
      (function(n){
        var b = mk('<button class="sr-b" type="button" role="radio" aria-checked="false" tabindex="' + (n === 1 ? '0' : '-1') + '" aria-label="' + K.TA(n + ' من ٥', n + ' of 5') + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg></button>');
        on(b, 'mouseenter', function(){ paint(n); });
        on(b, 'focus', function(){ paint(n); });
        on(b, 'click', function(){ choose(n); });
        on(b, 'keydown', function(e){
          var next = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = n % 5 + 1;
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = (n + 3) % 5 + 1;
          else if (e.key === 'Home') next = 1;
          else if (e.key === 'End') next = 5;
          if (next > 0){ e.preventDefault(); choose(next); bs[next - 1].focus(); }
        });
        box.appendChild(b); bs.push(b);
      })(i);
    }
    function paint(k){ bs.forEach(function(x, j){ x.classList.toggle('on', j < k); }); }
    function choose(n){
      value = n;
      bs.forEach(function(x, j){
        x.setAttribute('aria-checked', j + 1 === n ? 'true' : 'false');
        x.setAttribute('tabindex', j + 1 === n ? '0' : '-1');
      });
      paint(n);
      say(st, 'تقييمك: ' + words[n - 1][0] + ' (' + n + ' من ٥).', 'Your rating: ' + words[n - 1][1] + ' (' + n + ' of 5).');
    }
    on(box, 'mouseleave', function(){ paint(value); });
    on(box, 'focusout', function(){ paint(value); });
    stage.appendChild(el);
  }
});

/* 13 plus and minus ------------------------------------------------------- */
piece({
  id: 'counter-stepper', cat: 'field', accent: 'teal', form: 'square',
  ar: 'عدّاد بالزيادة والنقص', en: 'A plus and minus counter',
  ar_note: 'العدد بين زرين، والحد الأدنى صفر والأقصى عشرون، والأزرار تتعطّل عند الطرفين بدل أن تصمت. الرقم يُعلن عند كل تغيير، ويمكن الكتابة داخل الصندوق.',
  en_note: 'The number sits between two buttons, from zero to twenty, and a button goes disabled at its end instead of doing nothing quietly. The number is announced on every change, and you can type into it too.',
  tags: 'counter stepper quantity number plus minus',
  keys_ar: 'Enter أو المسافة على الزر، أو اكتب الرقم مباشرة.',
  keys_en: 'Enter or Space on a button, or type the number in.',
  build: function(stage){
    var el = mk('<div class="d-panel cs"><div class="cs-w">' +
      '<button class="cs-b cs-m" type="button" aria-label="' + K.TA('أنقص', 'Decrease') + '">−</button>' +
      '<span class="cs-n" contenteditable="true" role="spinbutton" aria-valuemin="0" aria-valuemax="20" aria-valuenow="1" aria-live="polite">1</span>' +
      '<button class="cs-b cs-p" type="button" aria-label="' + K.TA('أزد', 'Increase') + '">+</button>' +
    '</div><p class="cs-st" role="status" aria-live="polite"></p></div>');
    var minus = q(el, '.cs-m'), plus = q(el, '.cs-p'), num = q(el, '.cs-n'), st = q(el, '.cs-st');
    var v = 1, MIN = 0, MAX = 20;
    function draw(announce){
      num.textContent = v;
      num.setAttribute('aria-valuenow', v);
      minus.disabled = v <= MIN;
      plus.disabled = v >= MAX;
      if (announce) say(st, 'العدد ' + v + '.', 'The number is ' + v + '.');
    }
    function set(n){
      n = Math.max(MIN, Math.min(MAX, n));
      if (n === v) return;
      v = n; draw(true);
    }
    on(plus, 'click', function(){ set(v + 1); });
    on(minus, 'click', function(){ set(v - 1); });
    on(num, 'blur', function(){
      var n = parseInt(String(num.textContent).replace(/[^\d-]/g, ''), 10);
      num.textContent = v;
      if (!isNaN(n)) set(n);
    });
    on(num, 'keydown', function(e){
      if (e.key === 'Enter'){ e.preventDefault(); num.blur(); }
      if (e.key === 'ArrowUp'){ e.preventDefault(); set(v + 1); }
      if (e.key === 'ArrowDown'){ e.preventDefault(); set(v - 1); }
    });
    draw(false);
    stage.appendChild(el);
  }
});

/* 14 ripple on press ------------------------------------------------------ */
piece({
  id: 'ripple-press', cat: 'btn', accent: 'blue', form: 'square',
  ar: 'تموّج عند الضغط', en: 'A ripple on press',
  ar_note: 'دائرة تخرج من موضع الإصبع نفسه وتتلاشى، وتُنظَّف بعدها. من يطلب تقليل الحركة لا يرى التموّج، والزر يعمل عاديًا.',
  en_note: 'A circle starts where the finger landed and fades out, then it is removed. Anyone who asked for less motion sees no ripple at all, and the button still works.',
  tags: 'ripple material press button touch',
  keys_ar: 'Enter أو المسافة تضغط.',
  keys_en: 'Enter or Space presses it.',
  build: function(stage){
    var el = mk('<div class="d-panel rp"><button class="rp-b" type="button">' + T('اضغط هنا', 'Press here') + '</button></div>');
    var b = q(el, '.rp-b');
    on(b, 'pointerdown', function(e){
      if (reduce) return;
      var r = b.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 2;
      var i = document.createElement('i');
      i.className = 'rp-i';
      i.style.width = i.style.height = size + 'px';
      i.style.left = (e.clientX - r.left - size / 2) + 'px';
      i.style.top = (e.clientY - r.top - size / 2) + 'px';
      b.appendChild(i);
      later(function(){ i.remove(); }, 650);
    });
    stage.appendChild(el);
  }
});

/* 15 swipe to confirm ----------------------------------------------------- */
piece({
  id: 'swipe-confirm', cat: 'motion', accent: 'teal', form: 'frame',
  ar: 'اسحب للتأكيد', en: 'Swipe to confirm',
  ar_note: 'مقبض يُسحب إلى الطرف الآخر فيتمّ الدفع، وإن تركته قبل التسعين بالمئة يرجع. لوحة المفاتيح تكفي: Enter أو المسافة تؤكد بلا سحب.',
  en_note: 'A thumb you drag to the far end to pay; let go before ninety percent and it slides back. The keyboard is enough too: Enter or Space confirms without dragging.',
  tags: 'swipe slide confirm pay gesture drag',
  keys_ar: 'Enter أو المسافة تؤكد.',
  keys_en: 'Enter or Space confirms.',
  build: function(stage){
    var el = mk('<div class="d-panel sw"><div class="sw-w">' +
      '<div class="sw-f" aria-hidden="true"></div>' +
      '<span class="sw-t">' + T('اسحب لإتمام الدفع', 'Swipe to pay') + '</span>' +
      '<button class="sw-h" type="button" aria-label="' + K.TA('اسحب أو اضغط Enter للتأكيد', 'Swipe, or press Enter, to confirm') + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
      '</div><p class="sw-st" role="status" aria-live="polite"></p></div>');
    var w = q(el, '.sw-w'), th = q(el, '.sw-h'), fill = q(el, '.sw-f'), tx = q(el, '.sw-t'), st = q(el, '.sw-st');
    var dragging = false, startX = 0, max = 0, x = 0;
    function set(v){
      x = Math.max(0, Math.min(max, v));
      th.style.transform = 'translateX(' + x + 'px)';
      fill.style.width = (x + 46) + 'px';
    }
    function done(){
      el.setAttribute('data-done', '1');
      say(tx, 'تم الدفع.', 'Paid.');
      say(st, 'تم الدفع.', 'Paid.');
      set(max);
      later(function(){
        el.removeAttribute('data-done');
        th.style.transition = fill.style.transition = reduce ? '' : 'transform .3s, width .3s';
        say(tx, 'اسحب لإتمام الدفع', 'Swipe to pay');
        say(st, '', '');
        set(0);
        later(function(){ th.style.transition = fill.style.transition = ''; }, 350);
      }, 1800);
    }
    on(th, 'pointerdown', function(e){
      if (el.getAttribute('data-done')) return;
      dragging = true; max = w.clientWidth - 52; startX = e.clientX - x;
      try { th.setPointerCapture(e.pointerId); } catch(err){}
    });
    on(th, 'pointermove', function(e){ if (dragging) set(e.clientX - startX); });
    function up(){
      if (!dragging) return;
      dragging = false;
      if (x > max * 0.9) done();
      else {
        th.style.transition = fill.style.transition = reduce ? '' : 'transform .3s, width .3s';
        set(0);
        later(function(){ th.style.transition = fill.style.transition = ''; }, 350);
      }
    }
    on(th, 'pointerup', up);
    on(th, 'pointercancel', up);
    on(th, 'keydown', function(e){
      if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        if (!el.getAttribute('data-done')){ max = w.clientWidth - 52; done(); }
      }
    });
    stage.appendChild(el);
  }
});

/* 16 card that tilts ------------------------------------------------------ */
piece({
  id: 'tilt-card', cat: 'card', accent: 'violet', form: 'square',
  ar: 'كارت يميل ثلاثي الأبعاد', en: 'A card that tilts in three dimensions',
  ar_note: 'الكارت يميل ناحية المؤشر بزاوية صغيرة، ولمعة تتحرك معه. من يطلب تقليل الحركة يراه ثابتًا تمامًا، ولا يفقد شيئًا لأن الميل زينة لا معلومة.',
  en_note: 'The card leans a few degrees toward the pointer, with a sheen that follows it. Anyone who asked for less motion sees it perfectly still, and loses nothing: the tilt is decoration, not information.',
  tags: 'tilt 3d card hover pointer depth',
  keys_ar: 'لا شيء يعتمد على الميل؛ المحتوى يُقرأ كما هو.',
  keys_en: 'Nothing depends on the tilt; the content reads the same.',
  build: function(stage){
    var el = mk('<div class="d-panel tl"><div class="tl-w"><div class="tl-c">' +
      '<span class="tl-k">' + T('عضوية', 'Membership') + '</span>' +
      '<b class="tl-n">' + T('سارة أحمد', 'Sara Ahmed') + '</b>' +
      '<span class="tl-s">' + T('صالح حتى ٢٠٢٧', 'Valid until 2027') + '</span>' +
    '</div></div></div>');
    var w = q(el, '.tl-w'), c = q(el, '.tl-c');
    on(w, 'pointermove', function(e){
      if (reduce) return;
      var r = c.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.transform = 'rotateY(' + ((px - .5) * 22).toFixed(2) + 'deg) rotateX(' + ((.5 - py) * 22).toFixed(2) + 'deg)';
      c.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      c.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    on(w, 'pointerleave', function(){ c.style.transform = ''; });
    stage.appendChild(el);
  }
});

/* 17 password with a strength meter --------------------------------------- */
piece({
  id: 'password-strength', cat: 'field', accent: 'vermilion', form: 'frame',
  ar: 'كلمة سر وقوتها', en: 'A password field with its strength',
  ar_note: 'حقل كلمة سر بزر يظهرها ويخفيها، وأربع خانات تقول كم هي قوية ولماذا. الزر موضوع بـ padding منطقي، فيقع في آخر الحقل في العربية والإنجليزية معًا.',
  en_note: 'A password field with a button that shows and hides it, and four marks that say how strong it is and why. The button is placed with logical padding, so it sits at the end of the field in Arabic and English alike.',
  tags: 'password strength show hide eye rtl meter',
  keys_ar: 'Tab إلى الزر ثم Enter لإظهار الكلمة أو إخفائها.',
  keys_en: 'Tab to the button, then Enter, to show or hide it.',
  build: function(stage){
    var cols = ['#FF5C7A', '#FFB84D', '#C9E04D', '#3DDC97'];
    var names = [['ضعيفة جدًا', 'Very weak'], ['ضعيفة', 'Weak'], ['جيدة', 'Good'], ['قوية', 'Strong']];
    var el = mk('<div class="d-panel pwx">' +
      '<div class="pw-f">' +
        '<input class="pw-i" type="password" autocomplete="new-password" placeholder="' + K.TA('كلمة السر', 'Password') + '" aria-label="' + K.TA('كلمة السر', 'Password') + '" aria-describedby="pw-st">' +
        '<button class="pw-e" type="button" aria-label="' + K.TA('إظهار كلمة السر', 'Show the password') + '" aria-pressed="false">' +
          '<svg class="pw-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="pw-bar" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<span class="pw-s" id="pw-st" role="status" aria-live="polite"></span>' +
    '</div>');
    var i = q(el, '.pw-i'), e = q(el, '.pw-e'), bars = [].slice.call(el.querySelectorAll('.pw-bar i')), st = q(el, '.pw-s');
    on(e, 'click', function(){
      var show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      e.setAttribute('aria-pressed', show ? 'true' : 'false');
      e.setAttribute('aria-label', show ? K.TA('إخفاء كلمة السر', 'Hide the password') : K.TA('إظهار كلمة السر', 'Show the password'));
      i.focus();
    });
    on(i, 'input', function(){
      var v = i.value, s = 0;
      if (v.length >= 8) s++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
      if (/\d/.test(v)) s++;
      if (/[^A-Za-z0-9]/.test(v) && v.length >= 10) s++;
      var lv = v ? Math.max(s, 1) : 0;
      bars.forEach(function(b, k){
        b.classList.toggle('on', k < lv);
        b.style.setProperty('--c', cols[Math.max(lv - 1, 0)]);
      });
      el.setAttribute('data-lv', String(lv));
      if (!v) { say(st, '', ''); return; }
      say(st, 'القوة: ' + names[lv - 1][0] + '.', 'Strength: ' + names[lv - 1][1] + '.');
    });
    stage.appendChild(el);
  }
});

/* 18 floating label field ------------------------------------------------- */
piece({
  id: 'float-label', cat: 'field', accent: 'blue', form: 'frame',
  ar: 'حقل بعنوان عائم', en: 'A field with a floating label',
  ar_note: 'العنوان يجلس داخل الحقل، ويصعد فوقه حين تبدأ الكتابة أو يصل التركيز إليه. العنوان مرتبط بالحقل بـ for، فيُقرأ مرة واحدة لا مرتين.',
  en_note: 'The label sits inside the field and rises above it once you type or focus. It is tied to the field with for, so it is read once and not twice.',
  tags: 'input label float focus form',
  keys_ar: 'Tab يصل إلى الحقل، والكتابة تُبقي العنوان فوق.',
  keys_en: 'Tab reaches the field; typing keeps the label up.',
  build: function(stage){
    var el = mk('<div class="d-panel flx"><div class="fl-f">' +
      '<input class="fl-i" type="text" id="fl-x" placeholder=" " autocomplete="off">' +
      '<label class="fl-l" for="fl-x">' + T('اسمك بالكامل', 'Your full name') + '</label>' +
    '</div><p class="fl-st" role="status" aria-live="polite"></p></div>');
    var i = q(el, '.fl-i'), st = q(el, '.fl-st');
    on(i, 'input', function(){
      el.setAttribute('data-has', i.value ? '1' : '0');
      say(st, i.value ? 'كتبت ' + i.value.length + ' حرفًا.' : '', i.value ? 'You have typed ' + i.value.length + ' characters.' : '');
    });
    stage.appendChild(el);
  }
});

/* 19 chips you can pick several of ---------------------------------------- */
piece({
  id: 'chips-multi', cat: 'list', accent: 'teal', form: 'square',
  ar: 'شرائح اختيار متعدد', en: 'Chips you can pick several of',
  ar_note: 'كل شريحة زر يقول مضغوط أو لا، وتُعلن المجموعة المختارة كلمةً. تعمل بالنقر وبالمسافة، والعلامة داخل الشريحة لا تعتمد على اللون وحده.',
  en_note: 'Each chip is a button that says whether it is pressed, and the chosen set is announced in words. It works by click and by Space, and the tick inside the chip does not rely on colour alone.',
  tags: 'chips tags multiselect filter press',
  keys_ar: 'Tab بين الشرائح، والمسافة تختار وتلغي.',
  keys_en: 'Tab between the chips; Space picks and unpicks.',
  build: function(stage){
    var items = [['تصميم', 'Design'], ['برمجة', 'Code'], ['موسيقى', 'Music'], ['سفر', 'Travel'], ['ألعاب', 'Games'], ['طبخ', 'Cooking']];
    var el = mk('<div class="d-panel ch"><div class="ch-w" role="group" aria-label="' + K.TA('اهتمامات', 'Interests') + '"></div><p class="ch-st" role="status" aria-live="polite"></p></div>');
    var box = q(el, '.ch-w'), st = q(el, '.ch-st');
    function announce(){
      var picked = [].slice.call(box.querySelectorAll('.ch-b[aria-pressed="true"]')).map(function(b){ return b.getAttribute('data-label'); });
      say(st, picked.length ? 'المختار: ' + picked.join('، ') + '.' : 'لم تختر شيئًا.', picked.length ? 'Chosen: ' + picked.join(', ') + '.' : 'Nothing chosen yet.');
    }
    items.forEach(function(it){
      var b = mk('<button class="ch-b" type="button" aria-pressed="false" data-label="' + it[1] + '">' +
        '<svg class="ch-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' +
        '<span>' + T(it[0], it[1]) + '</span></button>');
      on(b, 'click', function(){ b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); announce(); });
      box.appendChild(b);
    });
    announce();
    stage.appendChild(el);
  }
});

/* 20 notification bell ---------------------------------------------------- */
piece({
  id: 'bell-count', cat: 'overlay', accent: 'amber', form: 'square',
  ar: 'جرس إشعارات', en: 'A notification bell',
  ar_note: 'الجرس يحمل عدد الإشعارات، ويتوقف عند ٩+ بدل أن يتمدد، ويهتز عند وصول إشعار. العدد يُعلن في اسم الزر نفسه، والاهتزاز يُلغى لمن يطلب تقليل الحركة.',
  en_note: 'The bell carries the count, stops at 9+ instead of stretching, and rings when something arrives. The count is part of the button name, and the ring is dropped for anyone who asked for less motion.',
  tags: 'bell notification badge count alert',
  keys_ar: 'Enter أو المسافة تضيف إشعارًا.',
  keys_en: 'Enter or Space adds a notification.',
  build: function(stage){
    var el = mk('<div class="d-panel bl"><button class="bl-b" type="button" aria-label="' + K.TA('الإشعارات، لا شيء جديد', 'Notifications, nothing new') + '">' +
      '<svg class="bl-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/></svg>' +
      '<b class="bl-c" hidden>0</b></button>' +
      '<p class="bl-st" role="status" aria-live="polite"></p></div>');
    var b = q(el, '.bl-b'), c = q(el, '.bl-c'), st = q(el, '.bl-st'), k = 0;
    on(b, 'click', function(){
      k++;
      c.hidden = false;
      c.textContent = k > 9 ? '9+' : String(k);
      b.setAttribute('aria-label', K.TA('الإشعارات، ' + k + ' جديد', 'Notifications, ' + k + ' new'));
      say(st, k === 1 ? 'إشعار واحد.' : 'الإشعارات: ' + k + '.', k === 1 ? 'One notification.' : 'Notifications: ' + k + '.');
      if (!reduce){
        el.removeAttribute('data-ring'); void el.offsetWidth; el.setAttribute('data-ring', '1');
        later(function(){ el.removeAttribute('data-ring'); }, 700);
      }
    });
    stage.appendChild(el);
  }
});
})();
