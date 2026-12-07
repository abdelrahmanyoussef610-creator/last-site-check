/* Toggles and sliders. */
(function(){
'use strict';
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later, drag = K.drag, arrows = K.arrows;
var P = window.DGP;
function piece(o){ P.push(o); }

/* --- toggles ------------------------------------------------------------ */
piece({
  id: 'toggle-permission', cat: 'toggle', accent: 'vermilion', form: 'frame',
  ar: 'إذن بثلاث حالات', en: 'A permission with three states',
  ar_note: 'المفتاح المعتاد حالتان فقط، وهذا الإذن يحتاج ثلاثًا: منع، أو سؤال في كل مرة، أو سماح. تُسحب الكبسة أو تُنقر، ويعمل السهمان، ويقول السطر تحتها ما ستراه بالضبط في الحالة المختارة.',
  en_note: 'A normal switch has two states; this permission needs three: block, ask every time, or allow. Drag the knob or tap a segment, the arrow keys work too, and the line underneath says exactly what the chosen state does.',
  tags: 'switch toggle permission privacy drag three states radiogroup',
  keys_ar: 'الأسهم تنتقل بين الحالات، والمسافة أو Enter تفتح الاختيار.',
  keys_en: 'Arrow keys move between states; Space or Enter opens the choice.',
  build: function(stage){
    var names = [['منع', 'Block'], ['سؤال', 'Ask'], ['سماح', 'Allow']];
    var desc = [
      ['الموقع لن يعرف مكانك إطلاقًا، ولا يسألك.', 'The site never learns where you are, and never asks.'],
      ['سيسألك المتصفح في كل مرة، ويمكنك الرفض حينها.', 'The browser asks every time, and you can refuse then.'],
      ['سيعرف الموقع مكانك دون أن يسأل مرة أخرى.', 'The site knows where you are without asking again.']
    ];
    var badge = [['ممنوع', 'Blocked'], ['بإذن', 'Asks'], ['مسموح', 'Allowed']];
    var el = mk('<div class="d-panel ps" data-v="1">' +
      '<div class="ps-hd">' +
        '<span class="ps-ic"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 21c0 0 6.5-5 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 16 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10.2" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>' +
        '<span class="ps-tt"><b>' + T('الموقع الجغرافي', 'Location') + '</b><small>' + T('إذن المتصفح', 'Browser permission') + '</small></span>' +
        '<span class="ps-badge"></span>' +
      '</div>' +
      '<div class="ps-ctl" role="radiogroup" tabindex="0" aria-label="' + TA('حالة الإذن', 'Permission state') + '">' +
        '<span class="ps-pill" aria-hidden="true"></span>' +
        '<button class="ps-sg" type="button" role="radio" data-v="0">' + T(names[0][0], names[0][1]) + '</button>' +
        '<button class="ps-sg" type="button" role="radio" data-v="1">' + T(names[1][0], names[1][1]) + '</button>' +
        '<button class="ps-sg" type="button" role="radio" data-v="2">' + T(names[2][0], names[2][1]) + '</button>' +
      '</div>' +
      '<p class="ps-d"></p>' +
    '</div>');
    var ctl = q(el, '.ps-ctl'), badgeEl = q(el, '.ps-badge'), d = q(el, '.ps-d'), segs = qa(el, '.ps-sg');
    var v = 1;
    function set(n){
      v = clamp(Math.round(n), 0, 2);
      el.setAttribute('data-v', v);
      el.style.setProperty('--i', v);
      segs.forEach(function(s, i){ s.setAttribute('aria-checked', i === v ? 'true' : 'false'); s.tabIndex = i === v ? 0 : -1; });
      say(badgeEl, badge[v][0], badge[v][1]);
      say(d, desc[v][0], desc[v][1]);
    }
    segs.forEach(function(s){
      on(s, 'click', function(){ set(parseInt(s.getAttribute('data-v'), 10)); });
      on(s, 'keydown', function(e){ if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); set(parseInt(s.getAttribute('data-v'), 10)); } });
    });
    drag(ctl, {
      down: function(e, p){ set(p.f * 2.999); },
      move: function(e, p){ set(p.f * 2.999); }
    });
    arrows(ctl, function(dir){ set(v + dir); });
    set(1);
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-morph', cat: 'toggle', accent: 'teal', form: 'pill',
  ar: 'مفتاح يغيّر وجهه', en: 'A switch that changes face',
  ar_note: 'الكبسة لا تنزلق فحسب: وجهها يصير علامة صح عند التشغيل وضربة عند الإيقاف، والسطر تحتها يذكر ما صار إليه الحال.',
  en_note: 'The knob does not just slide: its face becomes a tick when on and a cross when off, and the line underneath says what the state now is.',
  tags: 'switch toggle on off check cross label',
  keys_ar: 'المسافة أو Enter تقلب المفتاح.',
  keys_en: 'Space or Enter flips the switch.',
  build: function(phase){
    var el = mk('<div class="d-panel tm">' +
      '<div class="tm-r">' +
        '<span class="tm-t">' + T('الإشعارات', 'Notifications') + '</span>' +
        '<button class="tm-sw" type="button" role="switch" aria-checked="true" aria-label="' + TA('الإشعارات', 'Notifications') + '">' +
          '<span class="tm-k"><svg class="tm-y" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<svg class="tm-x" viewBox="0 0 24 24" width="10" height="10" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></span>' +
        '</button>' +
      '</div>' +
      '<p class="tm-s"></p>' +
    '</div>');
    var sw = q(el, '.tm-sw'), s = q(el, '.tm-s'), on_ = true;
    function paint(){
      sw.setAttribute('aria-checked', on_ ? 'true' : 'false');
      el.setAttribute('data-on', on_ ? '1' : '0');
      say(s, on_ ? 'ستصلك إشعارات هذا الحساب على هذا الجهاز.' : 'لن يصلك شيء من هذا الحساب على هذا الجهاز.', on_ ? 'This account will reach you on this device.' : 'Nothing from this account will reach this device.');
    }
    on(sw, 'click', function(){ on_ = !on_; paint(); });
    paint();
    phase.appendChild(el);
  }
});

piece({
  id: 'toggle-stack', cat: 'toggle', accent: 'plum', form: 'square',
  ar: 'مفتاح رئيسي وتوابعه', en: 'A master switch and its dependents',
  ar_note: 'إطفاء الرئيسي لا يطفئ التوابع فقط، بل يمنع لمسها ويقول لماذا. وإطفاء تابع واحد يجعل الرئيسي يقول إنه ليس على كل حال.',
  en_note: 'Turning the master off does not just turn the children off: it stops them being touched and says why. Turning one child off makes the master admit it is no longer fully on.',
  tags: 'master switch dependents disable group settings',
  keys_ar: 'كل مفتاح يعمل بالمسافة أو Enter.',
  keys_en: 'Each switch works with Space or Enter.',
  build: function(stage){
    var kids = [['الرسائل', 'Messages'], ['الصور', 'Photos'], ['الملفات', 'Files']];
    var el = mk('<div class="d-panel ts">' +
      '<div class="ts-row ts-m"><span class="ts-t">' + T('كل المشاركات', 'All sharing') + '</span>' +
        '<button class="ts-sw" type="button" role="switch" aria-checked="true" aria-label="' + TA('كل المشاركات', 'All sharing') + '"><i></i></button></div>' +
      '<div class="ts-kids"></div>' +
      '<p class="ts-s"></p>' +
    '</div>');
    var kidsBox = q(el, '.ts-kids'), s = q(el, '.ts-s'), master = q(el, '.ts-sw');
    var state = [true, true, true], mon = true;
    var rows = kids.map(function(k, i){
      var r = mk('<div class="ts-row"><span class="ts-t">' + T(k[0], k[1]) + '</span>' +
        '<button class="ts-sw" type="button" role="switch" aria-checked="true" aria-label="' + TA(k[0], k[1]) + '"><i></i></button></div>');
      kidsBox.appendChild(r);
      var sw = q(r, '.ts-sw');
      on(sw, 'click', function(){
        if (!mon) return;
        state[i] = !state[i];
        paint();
      });
      return {row: r, sw: sw};
    });
    function paint(){
      rows.forEach(function(o, i){
        o.sw.setAttribute('aria-checked', state[i] ? 'true' : 'false');
        o.row.setAttribute('data-on', state[i] ? '1' : '0');
        o.row.setAttribute('data-off', mon ? '0' : '1');
        o.sw.disabled = !mon;
        o.sw.tabIndex = mon ? 0 : -1;
      });
      master.setAttribute('aria-checked', mon ? 'true' : 'false');
      var n = state.filter(Boolean).length;
      el.setAttribute('data-mon', mon ? '1' : '0');
      if (!mon) say(s, 'الرئيسي مُطفأ، فلا يمكن لمس التوابع.', 'The master is off, so the children cannot be touched.');
      else if (n === 3) say(s, 'الثلاثة مفعّلة.', 'All three are on.');
      else if (n === 0) say(s, 'التوابع مطفأة كلها.', 'Every child is off.');
      else say(s, ar(n) + ' من ٣ مفعّلة، والرئيسي ليس على كل حال.', n + ' of 3 on, so the master is not fully on.');
    }
    on(master, 'click', function(){ mon = !mon; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-hold', cat: 'toggle', accent: 'olive', form: 'round',
  ar: 'مفتاح يُطفأ بالإمساك', en: 'A switch you hold to turn off',
  ar_note: 'التشغيل نقرة، والإطفاء إمساك: حلقة تدور حول الزر حتى تكتمل. الرفع قبل الاكتمال يعيد الحلقة إلى الصفر ولا يغيّر شيئًا.',
  en_note: 'On is a tap; off is a hold: a ring circles the button until it closes. Lifting before it closes sends the ring back to nothing and changes nothing.',
  tags: 'power hold switch ring off tap',
  keys_ar: 'Enter تشغّل، والضغط المستمر على Enter يطفئ.',
  keys_en: 'Enter turns it on; holding Enter turns it off.',
  build: function(stage){
    var el = mk('<div class="d-panel th">' +
      '<button class="th-b" type="button" aria-pressed="true" aria-label="' + TA('الطاقة', 'Power') + '">' +
        '<svg class="th-r" viewBox="0 0 100 100" aria-hidden="true"><circle class="th-tr" cx="50" cy="50" r="44"/><circle class="th-pr" cx="50" cy="50" r="44"/></svg>' +
        '<svg class="th-i" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 4v7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7.4 7.2a7.4 7.4 0 1 0 9.2 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
      '</button>' +
      '<p class="th-s"></p>' +
    '</div>');
    var b = q(el, '.th-b'), pr = q(el, '.th-pr'), s = q(el, '.th-s');
    var C = 2 * Math.PI * 44, HOLD = 800, t0 = 0, holding = false, on_ = true;
    pr.style.strokeDasharray = C; pr.style.strokeDashoffset = C;
    function paint(){
      b.setAttribute('aria-pressed', on_ ? 'true' : 'false');
      el.setAttribute('data-on', on_ ? '1' : '0');
      say(s, on_ ? 'يعمل. أمسك لتُطفئ.' : 'متوقف. انقر لتُشغّل.', on_ ? 'On. Hold to turn it off.' : 'Off. Tap to turn it on.');
    }
    function start(){ if (!on_) return; holding = true; t0 = performance.now(); }
    function stop(){ if (!holding) return; holding = false; pr.style.strokeDashoffset = C; }
    function done(){ holding = false; on_ = false; pr.style.strokeDashoffset = C; paint(); }
    on(b, 'pointerdown', function(e){ e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch(err){} start(); });
    on(b, 'pointerup', function(){ if (on_){ stop(); } });
    on(b, 'pointercancel', stop);
    on(b, 'keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); if (!e.repeat) start(); } });
    on(b, 'keyup', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); stop(); } });
    on(b, 'click', function(){ if (!on_){ on_ = true; paint(); } });
    loop(el, function(now){
      if (!holding) return;
      var p = clamp((now - t0) / HOLD, 0, 1);
      pr.style.strokeDashoffset = C * (1 - p);
      if (p >= 1) done();
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-chips', cat: 'toggle', accent: 'rose', form: 'bare',
  ar: 'اختيار متعدد بلا صندوق', en: 'A multi pick with no box',
  ar_note: 'أربع كلمات تُختار وتُلغى، والسطر تحتها يسمّي ما اخترته لا عدده فقط. لا إطار حول الشيء، فقط الكلمات.',
  en_note: 'Four words you turn on and off, and the line underneath names what you picked rather than only counting it. There is no frame around the thing, only the words.',
  tags: 'chips multi select tags filter bare',
  keys_ar: 'Tab ينتقل، والمسافة تختار أو تلغي.',
  keys_en: 'Tab moves, Space picks or unpicks.',
  build: function(stage){
    var opts = [['التصميم', 'Design'], ['الصوت', 'Sound'], ['الحركة', 'Motion'], ['الألوان', 'Colour']];
    var el = mk('<div class="tc"><div class="tc-r"></div><p class="tc-s"></p></div>');
    var row = q(el, '.tc-r'), s = q(el, '.tc-s'), pick = [0];
    var btns = opts.map(function(o, i){
      var b = mk('<button class="tc-c" type="button" aria-pressed="' + (i === 0) + '">' + T(o[0], o[1]) + '</button>');
      row.appendChild(b);
      on(b, 'click', function(){
        var at = pick.indexOf(i);
        if (at >= 0) pick.splice(at, 1); else pick.push(i);
        paint();
      });
      return b;
    });
    function paint(){
      btns.forEach(function(b, i){ b.setAttribute('aria-pressed', pick.indexOf(i) >= 0 ? 'true' : 'false'); });
      if (!pick.length){ say(s, 'لم تختر شيئًا.', 'Nothing picked.'); return; }
      var names = pick.slice().sort(function(a, b){ return a - b; }).map(function(i){ return K.lang() === 'en' ? opts[i][1] : opts[i][0]; });
      say(s, 'اخترت ' + names.join('، ') + '.', 'You picked ' + names.join(', ') + '.');
    }
    paint();
    stage.appendChild(el);
  }
});

/* --- sliders ------------------------------------------------------------ */
piece({
  id: 'range-trim', cat: 'range', accent: 'teal', form: 'frame',
  ar: 'شريط بنهايتين', en: 'A slider with two ends',
  ar_note: 'المقبضان لا يتقاطعان: بينهما ثمانية على الأقل، فإن جررت أحدهما نحو الآخر توقّف عنده. الشريط الملوّن هو ما اخترته، لا ما تركته.',
  en_note: 'The two handles cannot cross: eight points stay between them, so dragging one into the other stops it there. The coloured bar is what you chose, not what you left.',
  tags: 'range slider dual handle min max trim filter',
  keys_ar: 'كل مقبض يعمل بالسهمين، وHome وEnd يذهبان إلى الطرف.',
  keys_en: 'Each handle takes the arrows; Home and End go to the ends.',
  build: function(stage){
    var el = mk('<div class="d-panel rt">' +
      '<div class="x-hd"><span class="x-t">' + T('نطاق الميزانية', 'Budget range') + '</span><span class="x-k">' + T('فارق ٨', 'gap 8') + '</span></div>' +
      '<div class="rt-tr">' +
        '<span class="rt-bg" aria-hidden="true"></span><span class="rt-fill" aria-hidden="true"></span>' +
        '<button class="rt-h" type="button" role="slider" data-h="0" aria-label="' + TA('الحد الأدنى', 'Lower bound') + '"></button>' +
        '<button class="rt-h" type="button" role="slider" data-h="1" aria-label="' + TA('الحد الأعلى', 'Upper bound') + '"></button>' +
      '</div>' +
      '<div class="rt-l"><span class="rt-v0 x-n"></span><span class="rt-d">' + T('إلى', 'to') + '</span><span class="rt-v1 x-n"></span></div>' +
    '</div>');
    var tr = q(el, '.rt-tr'), fill = q(el, '.rt-fill'), hs = qa(el, '.rt-h'), v0 = q(el, '.rt-v0'), v1 = q(el, '.rt-v1');
    var a = 20, b = 78, GAP = 8, which = 0;
    function paint(){
      hs[0].style.insetInlineStart = a + '%';
      hs[1].style.insetInlineStart = b + '%';
      fill.style.insetInlineStart = a + '%';
      fill.style.width = (b - a) + '%';
      v0.textContent = String(a);
      v1.textContent = String(b);
      hs[0].setAttribute('aria-valuenow', a); hs[0].setAttribute('aria-valuemin', 0); hs[0].setAttribute('aria-valuemax', b - GAP);
      hs[1].setAttribute('aria-valuenow', b); hs[1].setAttribute('aria-valuemin', a + GAP); hs[1].setAttribute('aria-valuemax', 100);
    }
    function put(h, n){
      n = Math.round(clamp(n, 0, 100));
      if (h === 0) a = clamp(n, 0, b - GAP); else b = clamp(n, a + GAP, 100);
      paint();
    }
    drag(tr, {
      down: function(e, p){
        which = Math.abs(p.f * 100 - a) <= Math.abs(p.f * 100 - b) ? 0 : 1;
        put(which, p.f * 100);
      },
      move: function(e, p){ put(which, p.f * 100); }
    });
    hs.forEach(function(h, i){
      on(h, 'keydown', function(e){
        var step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); put(i, (i ? b : a) - step); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); put(i, (i ? b : a) + step); }
        else if (e.key === 'Home'){ e.preventDefault(); put(i, i ? a + GAP : 0); }
        else if (e.key === 'End'){ e.preventDefault(); put(i, i ? 100 : b - GAP); }
      });
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-ticks', cat: 'range', accent: 'plum', form: 'square',
  ar: 'شريط يثبت على العلامات', en: 'A slider that snaps to marks',
  ar_note: 'اثنتا عشرة علامة، والشريط لا يستقر بينها. العلامة المختارة تُسمّى باسمها لا برقمها، فتعرف ما اخترته دون ترجمة.',
  en_note: 'Twelve marks and no resting between them. The chosen mark is named rather than numbered, so you know what you picked without translating it.',
  tags: 'slider steps snap ticks discrete time',
  keys_ar: 'السهمان ينتقلان علامة، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows move one mark; Home and End go to the ends.',
  build: function(stage){
    var names = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    var el = mk('<div class="d-panel rk">' +
      '<div class="x-hd"><span class="x-t">' + T('موعد التذكير', 'Reminder at') + '</span></div>' +
      '<div class="rk-v"><span class="rk-n">6</span><span class="rk-u">' + T('مساءً', 'PM') + '</span></div>' +
      '<div class="rk-tr" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="11" aria-valuenow="6">' +
        '<span class="rk-fill" aria-hidden="true"></span><span class="rk-kn" aria-hidden="true"></span><span class="rk-tk" aria-hidden="true"></span>' +
      '</div>' +
      '<p class="rk-s"></p>' +
    '</div>');
    var tr = q(el, '.rk-tr'), fill = q(el, '.rk-fill'), kn = q(el, '.rk-kn'), n = q(el, '.rk-n'), u = q(el, '.rk-u'), s = q(el, '.rk-s');
    var at = 6, N = 12;
    for (var i = 0; i < N; i++){ var t = document.createElement('i'); t.className = 'rk-t'; tr.appendChild(t); }
    function paint(){
      var p = at / (N - 1) * 100;
      fill.style.width = p + '%';
      kn.style.insetInlineStart = p + '%';
      tr.setAttribute('aria-valuenow', at);
      tr.setAttribute('aria-valuetext', names[at] + ':00');
      var h = at + 12;
      n.textContent = String(h > 12 ? h - 12 : h);
      say(u, h < 12 ? 'صباحًا' : (h === 12 ? 'ظهرًا' : 'مساءً'), h < 12 ? 'AM' : (h === 12 ? 'noon' : 'PM'));
      say(s, 'سيرنّ المنبّه في الساعة ' + ar(h) + '.', 'The alarm rings at ' + h + '.');
    }
    function set(v){ at = clamp(Math.round(v), 0, N - 1); paint(); }
    drag(tr, { down: function(e, p){ set(p.f * (N - 1)); }, move: function(e, p){ set(p.f * (N - 1)); } });
    on(tr, 'keydown', function(e){
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(at - 1); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(at + 1); }
      else if (e.key === 'Home'){ e.preventDefault(); set(0); }
      else if (e.key === 'End'){ e.preventDefault(); set(N - 1); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-dial', cat: 'range', accent: 'olive', form: 'round',
  ar: 'قرص يُدار بالإصبع', en: 'A dial turned by finger',
  ar_note: 'القيمة تُقرأ بالزاوية لا بالطول. تدير حول القرص فيتبعك القوس، والرقم في الوسط يبقى في مكانه فلا يتحرك تحت عينك.',
  en_note: 'The value is read from the angle, not from a length. Turn around the ring and the arc follows, while the number in the middle stays put so it does not move under your eye.',
  tags: 'dial knob rotary angle circular ring',
  keys_ar: 'السهمان يزيدان وينقصان خمسًا، وPage Up وPage Down عشرًا.',
  keys_en: 'The arrows move five; Page Up and Page Down move ten.',
  build: function(stage){
    var el = mk('<div class="d-panel rd">' +
      '<div class="rd-d" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="35" aria-label="' + TA('الشدة', 'Intensity') + '">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rd-tr" cx="60" cy="60" r="50"/><circle class="rd-pr" cx="60" cy="60" r="50"/></svg>' +
        '<span class="rd-v"><b class="rd-n">35</b><i class="rd-u">%</i></span>' +
        '<span class="rd-k" aria-hidden="true"></span>' +
      '</div>' +
      '<p class="rd-s"></p>' +
    '</div>');
    var d = q(el, '.rd-d'), pr = q(el, '.rd-pr'), kn = q(el, '.rd-k'), n = q(el, '.rd-n'), s = q(el, '.rd-s');
    var C = 2 * Math.PI * 50, v = 35;
    pr.style.strokeDasharray = C;
    function paint(){
      pr.style.strokeDashoffset = C * (1 - v / 100);
      n.textContent = String(v);
      var a = (v / 100) * 360 - 90;
      kn.style.transform = 'rotate(' + a + 'deg) translateY(-50px)';
      d.setAttribute('aria-valuenow', v);
      say(s, v < 30 ? 'خفيفة.' : (v < 70 ? 'متوسطة.' : 'قوية.'), v < 30 ? 'Light.' : (v < 70 ? 'Medium.' : 'Strong.'));
    }
    function fromPoint(e){
      var r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var ang = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
      if (ang < 0) ang += 360;
      v = clamp(Math.round(ang / 360 * 100), 0, 100);
      paint();
    }
    on(d, 'pointerdown', function(e){ e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch(err){} d.setAttribute('data-grab', '1'); fromPoint(e); });
    on(d, 'pointermove', function(e){ if (d.getAttribute('data-grab') === '1') fromPoint(e); });
    on(d, 'pointerup', function(){ d.removeAttribute('data-grab'); });
    on(d, 'pointercancel', function(){ d.removeAttribute('data-grab'); });
    on(d, 'keydown', function(e){
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight'){ e.preventDefault(); v = clamp(v + 5, 0, 100); paint(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft'){ e.preventDefault(); v = clamp(v - 5, 0, 100); paint(); }
      else if (e.key === 'PageUp'){ e.preventDefault(); v = clamp(v + 10, 0, 100); paint(); }
      else if (e.key === 'PageDown'){ e.preventDefault(); v = clamp(v - 10, 0, 100); paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-bank', cat: 'range', accent: 'rose', form: 'pill',
  ar: 'مستوى يُسحب عليه', en: 'A level you drag across',
  ar_note: 'لا مقبض واحد بل أربعة عشر عمودًا: تمرّ بإصبعك عليها فتُضيء بالعدد الذي توقفت عنده. أسرع من مقبض حين تريد قيمة تقريبية.',
  en_note: 'Not one handle but fourteen bars: run your finger across and they light up to where you stopped. Faster than a handle when you want a rough value.',
  tags: 'level meter bars volume drag bank',
  keys_ar: 'السهمان يزيدان وينقصان عمودًا.',
  keys_en: 'The arrows move one bar.',
  build: function(stage){
    var N = 14;
    var el = mk('<div class="d-panel rb">' +
      '<span class="rb-l">' + T('مستوى', 'Level') + '</span>' +
      '<div class="rb-b" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="14" aria-valuenow="9"></div>' +
      '<span class="rb-n">9</span>' +
    '</div>');
    var box = q(el, '.rb-b'), n = q(el, '.rb-n'), bars = [], v = 9;
    for (var i = 0; i < N; i++){
      var b = document.createElement('i');
      b.className = 'rb-i';
      b.style.height = (34 + i * 4) + '%';
      box.appendChild(b); bars.push(b);
    }
    function paint(){
      bars.forEach(function(b, i){ b.setAttribute('data-on', i < v ? '1' : '0'); });
      n.textContent = String(v);
      box.setAttribute('aria-valuenow', v);
      box.setAttribute('aria-valuetext', v + ' / ' + N);
    }
    function set(p){ v = clamp(Math.round(p * N), 1, N); paint(); }
    drag(box, { down: function(e, p){ set(p.f); }, move: function(e, p){ set(p.f); } });
    on(box, 'keydown', function(e){
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); v = clamp(v - 1, 1, N); paint(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); v = clamp(v + 1, 1, N); paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'range-eq', cat: 'range', accent: 'graphite', form: 'bare',
  ar: 'شريطان أصليان', en: 'Two plain sliders',
  ar_note: 'هذا الشريط هو شريط المتصفح نفسه، بلا صندوق حوله ولا مقبض مرسوم. يعمل بالإصبع وبالسهم وبقارئ الشاشة دون سطر واحد من عندنا.',
  en_note: 'This is the browser\'s own slider, with no box around it and no drawn handle. It answers a finger, an arrow key and a screen reader without a line of our own.',
  tags: 'range native input equaliser bass treble plain',
  keys_ar: 'السهمان يحركان الشريط، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows move it; Home and End go to the ends.',
  build: function(stage){
    var el = mk('<div class="rq">' +
      '<div class="rq-r"><span class="rq-l">' + T('الجهير', 'Bass') + '</span><input class="rq-i" type="range" min="-12" max="12" step="1" value="4" aria-label="' + TA('الجهير', 'Bass') + '"><span class="rq-n">+4</span></div>' +
      '<div class="rq-r"><span class="rq-l">' + T('الحاد', 'Treble') + '</span><input class="rq-i" type="range" min="-12" max="12" step="1" value="-3" aria-label="' + TA('الحاد', 'Treble') + '"><span class="rq-n">-3</span></div>' +
      '<p class="rq-s"></p>' +
    '</div>');
    var ins = qa(el, '.rq-i'), ns = qa(el, '.rq-n'), s = q(el, '.rq-s');
    function paint(){
      ins.forEach(function(i, k){
        var v = parseInt(i.value, 10);
        ns[k].textContent = (v > 0 ? '+' : '') + v;
      });
      var b = parseInt(ins[0].value, 10), t = parseInt(ins[1].value, 10);
      say(s, 'الجهير ' + ar(b) + ' والحاد ' + ar(t) + ' ديسيبل.', 'Bass ' + b + ' and treble ' + t + ' decibels.');
    }
    ins.forEach(function(i){ on(i, 'input', paint); });
    paint();
    stage.appendChild(el);
  }
});
})();
