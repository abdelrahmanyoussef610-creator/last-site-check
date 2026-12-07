/* Motion and cards. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp, lerp = K.lerp,
    say = K.say, loop = K.loop, later = K.later, drag = K.drag;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'motion-curve', cat: 'motion', accent: 'rose', form: 'frame',
  ar: 'منحنى الحركة بيدك', en: 'The motion curve, in your hand',
  ar_note: 'المقبضان يغيّران سرعة الحركة لا مسافتها: اسحبهما فترى النقطة تتباطأ أو تنطلق، والأرقام تحت المنحنى هي ما يُكتب في الشيفرة.',
  en_note: 'The two handles change the speed of the movement rather than its distance: drag them and the dot slows or launches, and the numbers under the curve are what goes into the code.',
  tags: 'motion easing bezier curve animation timing',
  keys_ar: 'اسحب المقبضين بالفأرة أو الإصبع، والزر يعيد تشغيل النقطة.',
  keys_en: 'Drag either handle with the mouse or finger; the button runs the dot again.',
  build: function(stage){
    var el = mk('<div class="d-panel mc">' +
      '<div class="x-hd"><span class="x-t">' + T('منحنى التسارع', 'Easing curve') + '</span><span class="x-k">cubic-bezier</span></div>' +
      '<svg class="mc-s" viewBox="0 0 200 124" aria-label="' + TA('محرر المنحنى', 'Curve editor') + '">' +
        '<path class="mc-g" d="M10 114 H190 M10 114 V10"/><path class="mc-c"/><path class="mc-l1"/><path class="mc-l2"/>' +
        '<circle class="mc-h" data-h="1" r="7" tabindex="0" role="slider" aria-label="' + TA('المقبض الأول', 'First handle') + '"/>' +
        '<circle class="mc-h" data-h="2" r="7" tabindex="0" role="slider" aria-label="' + TA('المقبض الثاني', 'Second handle') + '"/>' +
        '<circle class="mc-d" r="4"/>' +
      '</svg>' +
      '<div class="mc-r"><code class="mc-v">0.42, 0, 0.58, 1</code><button class="mc-b" type="button">' + T('أعد', 'Again') + '</button></div>' +
      '<p class="mc-t" role="status" aria-live="polite"></p>' +
    '</div>');
    var svg = q(el, '.mc-s'), path = q(el, '.mc-c'), l1 = q(el, '.mc-l1'), l2 = q(el, '.mc-l2'),
        dot = q(el, '.mc-d'), val = q(el, '.mc-v'), hs = qa(el, '.mc-h'), b = q(el, '.mc-b'), st = q(el, '.mc-t');
    var p1 = {x: .42, y: 0}, p2 = {x: .58, y: 1}, which = 1, t0 = 0, playing = false;
    function X(x){ return 10 + x * 180; }
    function Y(y){ return 114 - y * 104; }
    function paint(){
      path.setAttribute('d', 'M10 114 C' + X(p1.x) + ' ' + Y(p1.y) + ' ' + X(p2.x) + ' ' + Y(p2.y) + ' 190 10');
      l1.setAttribute('d', 'M10 114 L' + X(p1.x) + ' ' + Y(p1.y));
      l2.setAttribute('d', 'M190 10 L' + X(p2.x) + ' ' + Y(p2.y));
      hs[0].setAttribute('cx', X(p1.x)); hs[0].setAttribute('cy', Y(p1.y));
      hs[1].setAttribute('cx', X(p2.x)); hs[1].setAttribute('cy', Y(p2.y));
      val.textContent = p1.x.toFixed(2) + ', ' + p1.y.toFixed(2) + ', ' + p2.x.toFixed(2) + ', ' + p2.y.toFixed(2);
      var gap = Math.round((p2.y - p1.y) * 100), flat = Math.abs(gap) < 3;
      say(st, flat ? 'سرعة ثابتة: المقبضان على ارتفاع واحد، والمنحنى خطّ مستقيم.'
                   : gap > 0 ? 'تبدأ بطيئة وتنتهي سريعة، والفرق ' + ar(Math.abs(gap)) + '٪.'
                             : 'تبدأ سريعة وتنتهي بطيئة، والفرق ' + ar(Math.abs(gap)) + '٪.',
              flat ? 'Steady speed: both handles sit at the same height, so the curve is a straight line.'
                   : gap > 0 ? 'Starts slow and ends fast, a gap of ' + Math.abs(gap) + ' per cent.'
                             : 'Starts fast and ends slow, a gap of ' + Math.abs(gap) + ' per cent.');
    }
    function run(){ t0 = 0; playing = true; }
    function at(px){
      var lo = 0, hi = 1, t = 0, i, x;
      for (i = 0; i < 22; i++){
        t = (lo + hi) / 2;
        x = 3 * (1 - t) * (1 - t) * t * p1.x + 3 * (1 - t) * t * t * p2.x + t * t * t;
        if (x < px) lo = t; else hi = t;
      }
      return 3 * (1 - t) * (1 - t) * t * p1.y + 3 * (1 - t) * t * t * p2.y + t * t * t;
    }
    on(svg, 'pointerdown', function(e){
      var tg = e.target;
      if (tg.getAttribute && tg.getAttribute('data-h')){
        which = parseInt(tg.getAttribute('data-h'), 10);
        try { svg.setPointerCapture(e.pointerId); } catch(err){}
        svg.setAttribute('data-grab', '1');
        e.preventDefault();
      }
    });
    on(svg, 'pointermove', function(e){
      if (svg.getAttribute('data-grab') !== '1') return;
      var r = svg.getBoundingClientRect();
      var x = clamp(((e.clientX - r.left) / r.width * 200 - 10) / 180, 0, 1);
      var y = clamp((114 - (e.clientY - r.top) / r.height * 124) / 104, 0, 1);
      if (which === 1){ p1.x = x; p1.y = y; } else { p2.x = x; p2.y = y; }
      paint(); run();
    });
    on(svg, 'pointerup', function(){ svg.removeAttribute('data-grab'); });
    on(svg, 'pointercancel', function(){ svg.removeAttribute('data-grab'); });
    on(b, 'click', run);
    loop(el, function(now){
      if (!playing) return;
      if (!t0) t0 = now;
      var p = clamp((now - t0) / 1100, 0, 1);
      dot.setAttribute('cx', X(p));
      dot.setAttribute('cy', Y(at(p)));
      if (p >= 1) playing = false;
    });
    paint(); run();
    stage.appendChild(el);
  }
});

piece({
  id: 'motion-stagger', cat: 'motion', accent: 'teal', form: 'square',
  ar: 'تتابع لا دفعة واحدة', en: 'A stagger, not a block',
  ar_note: 'ثمانية أعمدة تنزل واحدة بعد أخرى، والشريط يضبط الفارق بينها. على صفر تنزل كلها معًا فتقرأ الفرق في الحال.',
  en_note: 'Eight bars drop one after another, and the slider sets the gap between them. At zero they drop together, so the difference is plain to see.',
  tags: 'motion stagger delay bars animation sequence',
  keys_ar: 'المسافة أو Enter تقلب الحال، والسهمان يضبطان الفارق.',
  keys_en: 'Space or Enter flips the state; the arrows set the gap.',
  build: function(stage){
    var el = mk('<div class="d-panel ms">' +
      '<div class="x-hd"><span class="x-t">' + T('تتابع', 'Stagger') + '</span><span class="x-k ms-n" role="status" aria-live="polite">40</span></div>' +
      '<div class="ms-g"></div>' +
      '<div class="ms-r"><input class="ms-i" type="range" min="0" max="140" step="10" value="40" aria-label="' + TA('الفارق', 'Gap') + '"><button class="ms-b" type="button" aria-pressed="true">' + T('اقلب', 'Flip') + '</button></div>' +
    '</div>');
    var grid = q(el, '.ms-g'), inp = q(el, '.ms-i'), n = q(el, '.ms-n'), b = q(el, '.ms-b');
    var bars = [], i, up = false, slow = K.reduce;
    for (i = 0; i < 8; i++){ var s = document.createElement('i'); s.className = 'ms-b2'; s.style.height = (34 + (i % 4) * 12) + '%'; grid.appendChild(s); bars.push(s); }
    function paint(){
      var d = parseInt(inp.value, 10);
      say(n, slow ? 'التسلسل موقوف · معًا'
                 : d === 0 ? 'أضيق فارق · الثمانية معًا'
                           : ar(d) + ' ملّي · آخرها ' + ar(d * 7),
             slow ? 'Stagger off · together'
                  : d === 0 ? 'Tightest gap · all eight at once'
                            : d + ' ms · last at ' + (d * 7));
      bars.forEach(function(x, k){
        x.style.transitionDelay = slow ? '0ms' : (k * d) + 'ms';
        x.style.transform = up ? 'translateY(0) scaleY(1)' : 'translateY(12px) scaleY(.55)';
        x.style.opacity = up ? '1' : '.45';
      });
    }
    on(inp, 'input', paint);
    on(b, 'click', function(){ up = !up; b.setAttribute('aria-pressed', up ? 'true' : 'false'); paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'motion-flip', cat: 'motion', accent: 'plum', form: 'square',
  ar: 'بطاقة تنقلب', en: 'A card that turns over',
  ar_note: 'الوجهان موجودان قبل النقرة، والنقرة تدير البطاقة في العمق لا تبدّل صورة. الوجه الخلفي لا يقرأه قارئ الشاشة إلا بعد أن يصير أمامك.',
  en_note: 'Both faces exist before the tap, and the tap turns the card in depth rather than swapping an image. The back is only read by a screen reader once it faces you.',
  tags: 'motion flip card 3d rotate back front',
  keys_ar: 'المسافة أو Enter تقلب البطاقة.',
  keys_en: 'Space or Enter turns the card.',
  build: function(stage){
    var el = mk('<div class="d-panel mf">' +
      '<button class="mf-c" type="button" aria-pressed="false" aria-label="' + TA('اقلب البطاقة', 'Turn the card') + '">' +
        '<span class="mf-in">' +
          '<span class="mf-f"><b>' + T('الوجه', 'Front') + '</b><i>' + T('انقر للقلب', 'Tap to turn') + '</i></span>' +
          '<span class="mf-k" aria-hidden="true"><b>' + T('الظهر', 'Back') + '</b><i>' + T('الحالة الأخرى', 'The other side') + '</i></span>' +
        '</span>' +
      '</button>' +
      '<p class="mf-t" role="status" aria-live="polite"></p>' +
    '</div>');
    var b = q(el, '.mf-c'), back = q(el, '.mf-k'), st = q(el, '.mf-t'), flipped = false;
    on(b, 'click', function(){
      flipped = !flipped;
      b.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      el.setAttribute('data-flip', flipped ? '1' : '0');
      back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
      say(st, flipped ? 'الظهر ظاهر، وقارئ الشاشة يقرأه الآن.' : 'الوجه ظاهر، والظهر مخفي عن قارئ الشاشة حتى يواجهك.',
             flipped ? 'The back is facing you, and the reader reads it now.' : 'The front is showing, and the back stays hidden from the reader until it faces you.');
    });
    say(st, 'الوجه ظاهر، والظهر مخفي عن قارئ الشاشة حتى يواجهك.',
           'The front is showing, and the back stays hidden from the reader until it faces you.');
    stage.appendChild(el);
  }
});

piece({
  id: 'motion-trail', cat: 'motion', accent: 'olive', form: 'bare',
  ar: 'ذيل يتبع المؤشر', en: 'A tail that follows',
  ar_note: 'تسع نقاط، كل واحدة تلحق التي قبلها ببطء، فتصير النقاط ذيلًا لا صفًّا. لا إطار: النقاط وحدها على الصفحة.',
  en_note: 'Nine dots, each chasing the one before it a little late, so the dots become a tail rather than a row. No frame: the dots alone on the page.',
  tags: 'motion trail pointer lag dots follow cursor',
  keys_ar: 'حرّك المؤشر فوق المساحة، أو المس بإصبعك.',
  keys_en: 'Move the pointer across the area, or use a finger.',
  build: function(stage){
    var el = mk('<div class="mt"><span class="mt-t">' + T('مرّر هنا', 'Move here') + '</span>' +
      '<div class="mt-r"><input class="mt-i" type="range" min="8" max="60" step="4" value="32" aria-label="' + TA('التتبّع', 'Follow') + '"><span class="mt-n" role="status" aria-live="polite"></span></div></div>');
    var dots = [], i, tx = 0, ty = 0, started = false, hint = q(el, '.mt-t'),
        inp = q(el, '.mt-i'), n = q(el, '.mt-n'), follow = 0.32;
    for (i = 0; i < 9; i++){
      var d = document.createElement('i');
      d.className = 'mt-d';
      d.style.opacity = String(1 - i * 0.09);
      d.style.width = d.style.height = (11 - i * 0.7) + 'px';
      el.appendChild(d); dots.push({el: d, x: 0, y: 0});
    }
    function move(e){
      var r = el.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!started){ started = true; dots.forEach(function(o){ o.x = tx; o.y = ty; }); hint.style.opacity = '0'; }
    }
    on(el, 'pointermove', move);
    on(el, 'pointerdown', move);
    function report(){
      follow = parseInt(inp.value, 10) / 100;
      var loose = follow >= 0.6;
      say(n, (loose ? 'أقصى تتبّع: ' : '') + ar(9) + ' نقاط، وكل واحدة تلحق التي قبلها بسرعة ' + ar(Math.round(follow * 100)) + '٪' + (loose ? '، والنقاط تكاد تتلاصق.' : '.'),
             (loose ? 'Widest follow: ' : '') + '9 dots, each one catching the one before at ' + Math.round(follow * 100) + ' per cent' + (loose ? ', and the dots nearly touch.' : '.'));
    }
    on(inp, 'input', report);
    report();
    loop(el, function(){
      if (!started) return;
      var px = tx, py = ty;
      dots.forEach(function(o){
        o.x = lerp(o.x, px, follow);
        o.y = lerp(o.y, py, follow);
        o.el.style.transform = 'translate(' + (o.x - 5) + 'px,' + (o.y - 5) + 'px)';
        px = o.x; py = o.y;
      });
    });
    stage.appendChild(el);
    var w0 = el.clientWidth || 300, h0 = el.clientHeight || 152;
    dots.forEach(function(o, k){
      o.x = 18 + k * (w0 - 36) / 8;
      o.y = h0 * 0.40 + Math.sin(k * 0.55) * 16;
      o.el.style.transform = 'translate(' + (o.x - 5) + 'px,' + (o.y - 5) + 'px)';
    });
  }
});

piece({
  id: 'motion-skeleton', cat: 'motion', accent: 'graphite', form: 'frame',
  ar: 'هيكل قبل المحتوى', en: 'A skeleton before the content',
  ar_note: 'الهيكل يقول ما سيأتي: صورة، وسطران، وسطر قصير. حين يصل المحتوى يحلّ في مكانه بلا قفزة، لأن الارتفاع محفوظ في الحالين.',
  en_note: 'The skeleton says what is coming: a picture, two lines and a short one. When the content arrives it lands in the same place with no jump, because the height is kept in both states.',
  tags: 'motion skeleton loading placeholder shimmer state',
  keys_ar: 'المسافة أو Enter تبدّل بين الانتظار والمحتوى.',
  keys_en: 'Space or Enter switches between waiting and loaded.',
  build: function(stage){
    var el = mk('<div class="d-panel mk">' +
      '<div class="mk-b">' +
        '<span class="mk-img"></span>' +
        '<span class="mk-l w1"></span><span class="mk-l w2"></span><span class="mk-l w3"></span>' +
      '</div>' +
      '<div class="mk-r"><button class="mk-go" type="button" aria-pressed="false"></button><span class="mk-s" role="status" aria-live="polite"></span></div>' +
    '</div>');
    var b = q(el, '.mk-go'), s = q(el, '.mk-s'), box = q(el, '.mk-b'), loaded = false;
    function paint(){
      el.setAttribute('data-done', loaded ? '1' : '0');
      box.innerHTML = loaded
        ? '<span class="mk-img mk-real">' + T('صورة', 'Image') + '</span><p class="mk-p">' + T('عنوان الخبر في سطرين، ثم سطر أقصر يكمله.', 'The headline over two lines, then a shorter line to finish it.') + '</p>'
        : '<span class="mk-img"></span><span class="mk-l w1"></span><span class="mk-l w2"></span><span class="mk-l w3"></span>';
      b.setAttribute('aria-pressed', loaded ? 'true' : 'false');
      say(b, loaded ? 'أعد الانتظار' : 'أوصل المحتوى', loaded ? 'Back to waiting' : 'Deliver the content');
      var h = Math.round(box.getBoundingClientRect().height);
      say(s, loaded ? 'المحتوى وصل في مكانه، والارتفاع ' + ar(h) + ' بكسل كما كان.' : 'الهيكل ينتظر، والارتفاع ' + ar(h) + ' بكسل محفوظ له.',
             loaded ? 'The content arrived in place, and the height held at ' + h + ' pixels.' : 'The skeleton is waiting, with ' + h + ' pixels kept for it.');
    }
    on(b, 'click', function(){ loaded = !loaded; paint(); });
    stage.appendChild(el);
    paint();
  }
});

piece({
  id: 'card-ticket', cat: 'card', accent: 'vermilion', form: 'square',
  ar: 'تذكرة تُفصل', en: 'A ticket that tears',
  ar_note: 'التذكرة نصفان بينهما خط تقطيع. الضغط يفصل النصف الصغير ويسقطه، فتبقى التذكرة بلا حجزها. لا حركة تُخفي ما حدث.',
  en_note: 'The ticket is two halves with a perforation between them. A press tears the small half away and it falls, leaving the ticket without its stub. Nothing is animated away to hide what happened.',
  tags: 'card ticket tear perforation stub detach',
  keys_ar: 'المسافة أو Enter تفصل النصف.',
  keys_en: 'Space or Enter tears the stub.',
  build: function(stage){
    var el = mk('<div class="d-panel ct">' +
      '<div class="ct-t">' +
        '<div class="ct-m"><span class="ct-k">' + T('الدخول', 'Entry') + '</span><b>' + T('مقعد ١٤', 'Seat 14') + '</b><i>' + T('القاعة الثانية', 'Hall two') + '</i></div>' +
        '<div class="ct-s"><span class="ct-k">' + T('الحجز', 'Stub') + '</span><b>#4821</b></div>' +
      '</div>' +
      '<button class="ct-b" type="button"></button>' +
      '<p class="ct-o"></p>' +
    '</div>');
    var b = q(el, '.ct-b'), o = q(el, '.ct-o'), torn = false;
    function paint(){
      el.setAttribute('data-torn', torn ? '1' : '0');
      b.disabled = torn;
      say(b, torn ? 'فُصل' : 'افصل النصف', torn ? 'Torn' : 'Tear the stub');
      say(o, torn ? 'فُصل النصف، والتذكرة صالحة بلا حجز.' : 'التذكرة كاملة.', torn ? 'The stub is off and the ticket is valid without it.' : 'The ticket is whole.');
    }
    on(b, 'click', function(){ torn = true; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-stack', cat: 'card', accent: 'teal', form: 'frame',
  ar: 'رزمة تُسحب', en: 'A stack you pull from',
  ar_note: 'ثلاث بطاقات فوق بعضها، والعليا تُسحب جانبًا فتذهب إلى الخلف ويظهر ما تحتها. العدّاد يقول كم بقيت، ولا تختفي بطاقة بلا أثر.',
  en_note: 'Three cards on top of each other; pull the top one aside and it goes to the back, showing what was underneath. The counter says how many are left, and no card vanishes without trace.',
  tags: 'card stack swipe drag pile deck',
  keys_ar: 'Enter تسحب البطاقة العليا إلى الخلف.',
  keys_en: 'Enter sends the top card to the back.',
  build: function(stage){
    var data = [['الأولى', 'First'], ['الثانية', 'Second'], ['الثالثة', 'Third']];
    var el = mk('<div class="d-panel cs">' +
      '<div class="cs-b"></div>' +
      '<div class="cs-r"><span class="cs-n"></span><button class="cs-x" type="button">' + T('اسحب', 'Pull') + '</button></div>' +
    '</div>');
    var box = q(el, '.cs-b'), n = q(el, '.cs-n'), b = q(el, '.cs-x'), order = [0, 1, 2];
    var cards = data.map(function(d, i){
      var c = mk('<div class="cs-c"><b>' + T(d[0], d[1]) + '</b><i>' + T('بطاقة', 'Card') + ' ' + (i + 1) + '</i></div>');
      box.appendChild(c);
      return c;
    });
    function paint(){
      order.forEach(function(idx, pos){
        var c = cards[idx];
        c.style.zIndex = String(3 - pos);
        c.style.transform = 'translateY(' + (pos * 9) + 'px) scale(' + (1 - pos * 0.045) + ')';
        c.style.opacity = String(1 - pos * 0.15);
      });
    }
    function paintN(){ say(n, 'أعلى بطاقة: ' + data[order[0]][0], 'Top card: ' + data[order[0]][1]); }
    function pull(){
      var top = cards[order[0]];
      top.style.transform = 'translateX(-118%) rotate(-8deg)';
      top.style.opacity = '0';
      order.push(order.shift());
      later(function(){ paint(); paintN(); }, 240);
    }
    on(b, 'click', pull);
    paint(); paintN();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-reveal', cat: 'card', accent: 'plum', form: 'round',
  ar: 'بطاقة تُكشف بالإمساك', en: 'A card you hold to open',
  ar_note: 'الرقم مخفي حتى تُمسك، ويعود مخفيًا حين ترفع. من يمرّ على الشاشة بلا لمس لا يرى شيئًا، وهذا هو الغرض.',
  en_note: 'The number stays hidden until you hold, and hides again when you let go. Someone passing the screen without touching sees nothing, which is the point.',
  tags: 'card reveal hold secret press hidden',
  keys_ar: 'اضغط Enter واستمر لتكشف، ورفعه يخفي.',
  keys_en: 'Hold Enter to reveal; releasing hides it.',
  build: function(stage){
    var el = mk('<div class="d-panel cr">' +
      '<button class="cr-c" type="button" aria-pressed="false">' +
        '<span class="cr-v">••••</span><span class="cr-l"></span>' +
      '</button>' +
    '</div>');
    var c = q(el, '.cr-c'), v = q(el, '.cr-v'), l = q(el, '.cr-l'), open = false;
    function paint(){
      el.setAttribute('data-open', open ? '1' : '0');
      c.setAttribute('aria-pressed', open ? 'true' : 'false');
      v.textContent = open ? '4821' : '••••';
      say(l, open ? 'الرمز ظاهر' : 'أمسك للكشف', open ? 'The code is showing' : 'Hold to reveal');
    }
    on(c, 'pointerdown', function(e){ e.preventDefault(); open = true; paint(); });
    on(c, 'pointerup', function(){ open = false; paint(); });
    on(c, 'pointerleave', function(){ if (open){ open = false; paint(); } });
    on(c, 'pointercancel', function(){ open = false; paint(); });
    on(c, 'keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open = true; paint(); } });
    on(c, 'keyup', function(e){ if (e.key === 'Enter' || e.key === ' '){ open = false; paint(); } });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-price', cat: 'card', accent: 'olive', form: 'pill',
  ar: 'سعر بين مدّتين', en: 'A price in two periods',
  ar_note: 'السعر نفسه لا يتغيّر مكانه حين تنتقل بين الشهر والسنة، فيمكنك المقارنة بالعين. الفرق مكتوب لا محسوب في رأسك.',
  en_note: 'The price stays in the same place when you switch between month and year, so the eye can compare. The difference is written down rather than worked out in your head.',
  tags: 'card price plan monthly yearly billing toggle',
  keys_ar: 'السهمان ينقلان بين المدّتين.',
  keys_en: 'The arrows move between the two periods.',
  build: function(stage){
    var el = mk('<div class="d-panel cp">' +
      '<div class="cp-s"><button class="cp-o" type="button" data-p="m" aria-pressed="true">' + T('شهري', 'Monthly') + '</button>' +
        '<button class="cp-o" type="button" data-p="y" aria-pressed="false">' + T('سنوي', 'Yearly') + '</button></div>' +
      '<div class="cp-p"><span class="cp-c">' + T('ج.م', 'EGP') + '</span><b class="cp-v">49</b><i class="cp-u"></i></div>' +
      '<p class="cp-n"></p>' +
    '</div>');
    var opts = qa(el, '.cp-o'), v = q(el, '.cp-v'), u = q(el, '.cp-u'), n = q(el, '.cp-n'), yearly = false;
    function paint(){
      opts[0].setAttribute('aria-pressed', yearly ? 'false' : 'true');
      opts[1].setAttribute('aria-pressed', yearly ? 'true' : 'false');
      v.textContent = yearly ? '39' : '49';
      say(u, yearly ? '/ شهر، تُدفع سنويًا' : '/ شهر', yearly ? '/ month, billed yearly' : '/ month');
      say(n, yearly ? 'توفّر ١٢٠ ج.م في السنة.' : 'الدفع السنوي يوفّر ١٢٠ ج.م.', yearly ? 'You save 120 EGP a year.' : 'Yearly billing saves 120 EGP.');
    }
    opts.forEach(function(o){ on(o, 'click', function(){ yearly = o.getAttribute('data-p') === 'y'; paint(); }); });
    on(el, 'keydown', function(e){
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); yearly = !yearly; paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'card-target', cat: 'card', accent: 'vermilion', form: 'frame',
  ar: 'بطاقة تقيس رقمها على هدفه',
  en: 'A card that measures its number against a target',
  ar_note: 'الرقم وحده لا يقول شيئًا، فالبطاقة تعرضه على هدفه: الشريط يقول كم قطع، والسطر يقول كم بقي، والزرّ يضيف دفعة واحدة فيتحرّك الشريط والكلام معًا.',
  en_note: 'A number alone says little, so the card sets it against its target: the bar says how far it has come, the line says how much is left, and the button adds a batch so the bar and the words move together.',
  tags: 'card target goal progress kpi remaining add',
  keys_ar: 'الزرّ يضيف مئة، وحين يبلغ الهدف يقول ذلك ويتوقّف.',
  keys_en: 'The button adds a hundred, and when it reaches the target it says so and stops.',
  build: function(stage){
    var TARGET = 2000, have = 1240;
    var el = mk('<div class="d-panel ctg"><div class="x-hd"><span class="x-t">' + T('هذا الشهر', 'This month') + '</span><span class="x-k ctg-p"></span></div>' +
      '<div class="ctg-n"><b class="ctg-v" dir="ltr"></b><span class="ctg-g" dir="ltr"></span></div>' +
      '<div class="ctg-b"><span class="ctg-f"></span></div>' +
      '<button class="ctg-a" type="button">' + T('أضف ١٠٠', 'Add 100') + '</button>' +
      '<p class="ctg-s" role="status" aria-live="polite"></p></div>');
    var v = q(el, '.ctg-v'), g = q(el, '.ctg-g'), f = q(el, '.ctg-f'), p = q(el, '.ctg-p'), b = q(el, '.ctg-a'), s = q(el, '.ctg-s');
    function paint(){
      var pct = Math.round((have / TARGET) * 100);
      say(v, ar(have.toLocaleString('en-US')).replace(/,/g, '٬'), have.toLocaleString('en-US'));
      say(g, '/ ' + ar(TARGET.toLocaleString('en-US')).replace(/,/g, '٬'), '/ ' + TARGET.toLocaleString('en-US'));
      say(p, ar(pct) + '٪', pct + '%');
      f.style.width = Math.min(100, pct) + '%';
      el.setAttribute('data-done', have >= TARGET ? '1' : '0');
      b.disabled = have >= TARGET;
      var left = TARGET - have;
      say(s, have >= TARGET ? 'بلغت الهدف، والزيادة ' + ar(have - TARGET) + '.' : 'بقي ' + ar(left.toLocaleString('en-US')).replace(/,/g, '٬') + ' من ' + ar(TARGET.toLocaleString('en-US')).replace(/,/g, '٬') + '.',
        have >= TARGET ? 'The target is met, and the surplus is ' + (have - TARGET) + '.' : left.toLocaleString('en-US') + ' left of ' + TARGET.toLocaleString('en-US') + '.');
    }
    on(b, 'click', function(){ have += 100; paint(); });
    paint();
    stage.appendChild(el);
  }
});
})();
