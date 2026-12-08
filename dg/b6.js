/* Data and type. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later, drag = K.drag;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'data-included', cat: 'data', accent: 'teal', form: 'frame',
  ar: 'أعمدة تُحسب لك مجموع ما اخترته',
  en: 'Bars that total what you include',
  ar_note: 'سبعة أعمدة، والنقر على عمود يُخرجه من الحساب أو يعيده. العنوان يقول المجموع المختار من الكل، والعمود المستبعد يبهت ويُشطب اسمه في السطر تحته.',
  en_note: 'Seven bars, and tapping one takes it out of the sum or puts it back. The header gives the included total against the whole, and an excluded bar fades with its name struck out in the line beneath.',
  tags: 'data bars total include exclude sum selection chart',
  keys_ar: 'الأسهم تنتقل بين الأعمدة، والمسافة تُخرج العمود أو تعيده.',
  keys_en: 'The arrows move between the bars, and space takes one out or puts it back.',
  build: function(stage){
    var VALS = [240, 180, 320, 140, 260, 90, 130];
    var NAMES = [['كانون', 'Jan'], ['شباط', 'Feb'], ['آذار', 'Mar'], ['نيسان', 'Apr'], ['أيار', 'May'], ['حزيران', 'Jun'], ['تموز', 'Jul']];
    var on_ = VALS.map(function(){ return true; });
    var el = mk('<div class="d-panel dbi"><div class="x-hd"><span class="x-t">' + T('المجموع المختار', 'Included total') + '</span><span class="x-k dbi-t" dir="ltr"></span></div>' +
      '<div class="dbi-w" role="group" aria-label="' + TA('أعمدة الأشهر', 'Month bars') + '"></div>' +
      '<p class="dbi-s" role="status" aria-live="polite"></p></div>');
    var w = q(el, '.dbi-w'), t = q(el, '.dbi-t'), s = q(el, '.dbi-s');
    var max = Math.max.apply(null, VALS), bars = [];
    VALS.forEach(function(v, i){
      var b = mk('<button class="dbi-b" type="button" aria-pressed="true" data-i="' + i + '" aria-label="' + TA(NAMES[i][0], NAMES[i][1]) + '"><i class="dbi-f" style="height:' + Math.round((v / max) * 100) + '%"></i><span class="dbi-n">' + T(NAMES[i][0], NAMES[i][1]) + '</span></button>');
      on(b, 'click', function(){ on_[i] = !on_[i]; paint(); });
      w.appendChild(b); bars.push(b);
    });
    function paint(){
      var sum = 0, all = 0, dropped = [];
      VALS.forEach(function(v, i){
        all += v;
        if (on_[i]) sum += v; else dropped.push(NAMES[i][0] + '|' + NAMES[i][1]);
        bars[i].setAttribute('aria-pressed', on_[i] ? 'true' : 'false');
        bars[i].setAttribute('data-off', on_[i] ? '0' : '1');
      });
      var tot = sum.toLocaleString('en-US') + ' / ' + all.toLocaleString('en-US');
      t.textContent = K.lang() === 'en' ? tot : ar(tot);
      var pct = Math.round((sum / all) * 100);
      if (!dropped.length) say(s, 'السبعة كلها محسوبة، والنسبة ' + ar(100) + '٪.', 'All seven counted, a hundred per cent.');
      else say(s, 'المحسوب ' + ar(pct) + '٪، والمستبعد ' + ar(dropped.length) + '.', pct + ' per cent counted, ' + dropped.length + ' left out.');
    }
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'data-cross', cat: 'data', accent: 'rose', form: 'square',
  ar: 'خطّ تقرأ عليه', en: 'A line you read with a rule',
  ar_note: 'الشعرة تتحرك على الرسم فتقول قيمة النقطة التي تحتها واسمها. لا تلميح يغطّي الرسم ولا رقم يختفي حين ترفع إصبعك.',
  en_note: 'The hairline runs along the drawing and names the point under it with its value. No tip covers the drawing, and no number disappears when you lift your finger.',
  tags: 'data sparkline crosshair line read value chart',
  keys_ar: 'السهمان يحركان الشعرة نقطة نقطة.',
  keys_en: 'The arrows move the rule one point at a time.',
  build: function(stage){
    var pts = [12, 18, 15, 26, 22, 31, 28, 36, 33, 41, 38, 46];
    var el = mk('<div class="d-panel dc">' +
      '<div class="x-hd"><span class="x-t">' + T('الاستجابة', 'Response') + '</span><span class="dc-v x-n">26 ms</span></div>' +
      '<svg class="dc-s" viewBox="0 0 200 62" aria-label="' + TA('رسم خطّي', 'Line chart') + '">' +
        '<path class="dc-a"/><path class="dc-l"/><line class="dc-x" y1="4" y2="58"/><circle class="dc-d" r="3.4"/>' +
      '</svg>' +
      '<p class="dc-n"></p>' +
    '</div>');
    var svg = q(el, '.dc-s'), line = q(el, '.dc-l'), area = q(el, '.dc-a'), cross = q(el, '.dc-x'), dot = q(el, '.dc-d'),
        val = q(el, '.dc-v'), n = q(el, '.dc-n');
    var at = 4;
    var max = Math.max.apply(null, pts), min = Math.min.apply(null, pts), span = Math.max(1, max - min);
    function xy(i){ return [10 + (i / (pts.length - 1)) * 180, 56 - ((pts[i] - min) / span) * 44]; }
    var dd = pts.map(function(p, i){ var c = xy(i); return (i ? 'L' : 'M') + c[0].toFixed(1) + ' ' + c[1].toFixed(1); }).join(' ');
    line.setAttribute('d', dd);
    area.setAttribute('d', dd + ' L190 58 L10 58 Z');
    function paint(){
      var c = xy(at);
      cross.setAttribute('x1', c[0]); cross.setAttribute('x2', c[0]);
      dot.setAttribute('cx', c[0]); dot.setAttribute('cy', c[1]);
      val.textContent = pts[at] + ' ms';
      say(n, 'القياس ' + ar(at + 1) + ' من ' + ar(pts.length) + '.', 'Reading ' + (at + 1) + ' of ' + pts.length + '.');
    }
    function fromX(x){
      var r = svg.getBoundingClientRect();
      var f = clamp((x - r.left) / r.width, 0, 1);
      at = clamp(Math.round(f * (pts.length - 1)), 0, pts.length - 1);
      paint();
    }
    on(svg, 'pointermove', function(e){ fromX(e.clientX); });
    on(svg, 'pointerdown', function(e){ fromX(e.clientX); });
    on(svg, 'keydown', function(e){
      if (e.key === 'ArrowLeft'){ e.preventDefault(); at = clamp(at - 1, 0, pts.length - 1); paint(); }
      else if (e.key === 'ArrowRight'){ e.preventDefault(); at = clamp(at + 1, 0, pts.length - 1); paint(); }
    });
    svg.setAttribute('tabindex', '0');
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'data-ring', cat: 'data', accent: 'olive', form: 'round',
  ar: 'حلقة تُضبط بالدوران', en: 'A ring you set by turning',
  ar_note: 'الحلقة تقرأ نسبة لا رقمًا مجرّدًا: ما امتلأ منها هو ما أنجزته. تديرها فتمتلئ، والرقم في الوسط لا يبرح مكانه.',
  en_note: 'The ring reads as a share rather than a bare number: what is filled is what is done. Turn it and it fills, while the number in the middle stays put.',
  tags: 'data ring donut progress percent circular',
  keys_ar: 'السهمان يزيدان وينقصان خمسًا.',
  keys_en: 'The arrows move it by five.',
  build: function(stage){
    var el = mk('<div class="d-panel dr">' +
      '<div class="dr-d" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="64" aria-label="' + TA('النسبة', 'Share') + '">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="dr-tr" cx="60" cy="60" r="46"/><circle class="dr-pr" cx="60" cy="60" r="46"/></svg>' +
        '<span class="dr-v"><b class="dr-n">64</b><i class="dr-u">%</i></span>' +
      '</div>' +
      '<p class="dr-s"></p>' +
    '</div>');
    var d = q(el, '.dr-d'), pr = q(el, '.dr-pr'), n = q(el, '.dr-n'), s = q(el, '.dr-s');
    var C = 2 * Math.PI * 46, v = 64;
    pr.style.strokeDasharray = C;
    function paint(){
      pr.style.strokeDashoffset = C * (1 - v / 100);
      n.textContent = String(v);
      d.setAttribute('aria-valuenow', v);
      say(s, v === 100 ? 'مكتمل.' : 'بقي ' + ar(100 - v) + ' من ١٠٠.', v === 100 ? 'Complete.' : (100 - v) + ' of 100 left.');
    }
    function fromPoint(e){
      var r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
      if (a < 0) a += 360;
      v = clamp(Math.round(a / 360 * 100), 0, 100); paint();
    }
    on(d, 'pointerdown', function(e){ e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch(err){} d.setAttribute('data-grab', '1'); fromPoint(e); });
    on(d, 'pointermove', function(e){ if (d.getAttribute('data-grab') === '1') fromPoint(e); });
    on(d, 'pointerup', function(){ d.removeAttribute('data-grab'); });
    on(d, 'keydown', function(e){
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight'){ e.preventDefault(); v = clamp(v + 5, 0, 100); paint(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft'){ e.preventDefault(); v = clamp(v - 5, 0, 100); paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'data-heat', cat: 'data', accent: 'plum', form: 'bare',
  ar: 'خريطة كثافة', en: 'A density map',
  ar_note: 'خمسة وثلاثون مربّعًا، وشدّة اللون هي الرقم. المربّع الذي تمرّ عليه يُقرأ في سطر تحت الشبكة لا في نافذة تطفو فوقها.',
  en_note: 'Thirty five squares where the strength of the ink is the number. The square under your pointer is read in a line below the grid rather than in a window floating over it.',
  tags: 'data heatmap grid density squares calendar',
  keys_ar: 'السهمان ينتقلان صفًّا صفًّا، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows move a square at a time; Home and End go to the ends.',
  build: function(stage){
    var days = [['س','Sat'], ['ح','Sun'], ['ن','Mon'], ['ث','Tue'], ['ر','Wed'], ['خ','Thu'], ['ج','Fri']];
    var el = mk('<div class="dh"><div class="dh-g" tabindex="0" role="grid" aria-label="' + TA('خريطة كثافة', 'Density map') + '"></div><p class="dh-s"></p></div>');
    var grid = q(el, '.dh-g'), s = q(el, '.dh-s'), cells = [], at = 10;
    var vals = [];
    for (var i = 0; i < 35; i++) vals.push(Math.round(Math.abs(Math.sin(i * 1.7)) * 9));
    vals.forEach(function(v, i){
      var c = mk('<span class="dh-c" role="gridcell" style="--k:' + (v / 9).toFixed(2) + '"></span>');
      grid.appendChild(c); cells.push(c);
    });
    function paint(){
      cells.forEach(function(c, i){ c.setAttribute('data-on', i === at ? '1' : '0'); });
      var dd = days[at % 7], n = vals[at];
      var cAr = n === 0 ? 'لا زيارات' : n === 1 ? 'زيارة واحدة' : n === 2 ? 'زيارتان' : n <= 10 ? ar(n) + ' زيارات' : ar(n) + ' زيارة';
      var cEn = n === 0 ? 'no visits' : n === 1 ? '1 visit' : n + ' visits';
      say(s, dd[0] + ': ' + cAr + '.', dd[1] + ': ' + cEn + '.');
    }
    on(grid, 'pointermove', function(e){
      var r = grid.getBoundingClientRect();
      var col = clamp(Math.floor(((e.clientX - r.left) / r.width) * 7), 0, 6);
      var row = clamp(Math.floor(((e.clientY - r.top) / r.height) * 5), 0, 4);
      at = row * 7 + col; paint();
    });
    on(grid, 'keydown', function(e){
      if (e.key === 'ArrowRight'){ e.preventDefault(); at = Math.min(34, at + 1); paint(); }
      else if (e.key === 'ArrowLeft'){ e.preventDefault(); at = Math.max(0, at - 1); paint(); }
      else if (e.key === 'ArrowDown'){ e.preventDefault(); at = Math.min(34, at + 7); paint(); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); at = Math.max(0, at - 7); paint(); }
      else if (e.key === 'Home'){ e.preventDefault(); at = 0; paint(); }
      else if (e.key === 'End'){ e.preventDefault(); at = 34; paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'data-count', cat: 'data', accent: 'vermilion', form: 'pill',
  ar: 'عدّاد بفرق واضح', en: 'A counter with its difference',
  ar_note: 'الرقم وحده لا يقول شيئًا: بجانبه فرق اليوم عن أمس، بالزيادة أو النقص، وبلون يدلّ عليه قبل أن تقرأ الإشارة.',
  en_note: 'A number alone says little: beside it sits today against yesterday, up or down, in a colour that tells you before you read the sign.',
  tags: 'data counter number delta trend kpi',
  keys_ar: 'السهمان لأعلى وأسفل يزيدان الرقم وينقصانه.',
  keys_en: 'Up and down arrows raise and lower the number.',
  build: function(stage){
    var el = mk('<div class="d-panel dk">' +
      '<div class="dk-w"><b class="dk-n">142</b><span class="dk-d"></span></div>' +
      '<div class="dk-b"><button class="dk-s" type="button" data-d="1" aria-label="' + TA('زد واحدًا', 'Add one') + '">+</button>' +
        '<button class="dk-s" type="button" data-d="-1" aria-label="' + TA('أنقص واحدًا', 'Take one') + '">−</button></div>' +
    '</div>');
    var n = q(el, '.dk-n'), d = q(el, '.dk-d'), base = 130, v = 142;
    function paint(){
      n.textContent = K.lang() === 'en' ? String(v) : ar(v);
      var diff = v - base;
      el.setAttribute('data-up', diff >= 0 ? '1' : '0');
      say(d, (diff >= 0 ? '+' : '') + ar(diff) + ' عن أمس', (diff >= 0 ? '+' : '') + diff + ' vs yesterday');
    }
    qa(el, '.dk-s').forEach(function(b){
      on(b, 'click', function(){ v = Math.max(0, v + parseInt(b.getAttribute('data-d'), 10)); paint(); });
    });
    on(el, 'keydown', function(e){
      if (e.key === 'ArrowUp'){ e.preventDefault(); v++; paint(); }
      else if (e.key === 'ArrowDown'){ e.preventDefault(); v = Math.max(0, v - 1); paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

/* --- type --------------------------------------------------------------- */
piece({
  id: 'type-scale', cat: 'type', accent: 'graphite', form: 'frame',
  ar: 'مقياس يُقاس أمامك', en: 'A scale you measure',
  ar_note: 'الحجم يتغيّر والسطر تحته يقول كم صار بالبكسل وبأي نسبة من السطر. الرقم مكتوب لا مقدّر بالعين.',
  en_note: 'The size changes and the line underneath says what it became in pixels and as a ratio to the line. The number is written rather than judged by eye.',
  tags: 'type scale size font specimen slider px',
  keys_ar: 'السهمان يزيدان الحجم وينقصانه.',
  keys_en: 'The arrows grow and shrink the size.',
  build: function(stage){
    var el = mk('<div class="d-panel ty">' +
      '<div class="x-hd"><span class="x-t">' + T('حجم النص', 'Type size') + '</span><span class="x-k" dir="ltr"><span class="ty-n">22</span> px</span></div>' +
      '<p class="ty-s">' + T('نصٌّ يُقاس', 'A measured line') + '</p>' +
      '<input class="ty-i" type="range" min="12" max="46" step="1" value="22" aria-label="' + TA('الحجم', 'Size') + '">' +
      '<p class="ty-o"></p>' +
    '</div>');
    var spec = q(el, '.ty-s'), inp = q(el, '.ty-i'), n = q(el, '.ty-n'), o = q(el, '.ty-o');
    function paint(){
      var v = parseInt(inp.value, 10);
      spec.style.fontSize = v + 'px';
      spec.style.lineHeight = '1.35';
      n.textContent = String(v);
      say(o, 'سطر بارتفاع ' + ar(Math.round(v * 1.35)) + ' بكسل.', 'A line of ' + Math.round(v * 1.35) + ' pixels.');
    }
    on(inp, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'type-weight', cat: 'type', accent: 'teal', form: 'square',
  ar: 'خمس درجات لا متّصل', en: 'Five weights, not a dial',
  ar_note: 'لا شريط متّصل هنا: خمس درجات حقيقية للخط، لكل واحدة اسمها. الشريط المتّصل يوهم بأن ما بينها موجود وهو ليس موجودًا.',
  en_note: 'No continuous slider here: five real weights of the face, each with its name. A continuous one would pretend that what lies between them exists, and it does not.',
  tags: 'type weight bold font face specimen steps',
  keys_ar: 'السهمان ينتقلان درجة.',
  keys_en: 'The arrows move one weight.',
  build: function(stage){
    var ws = [[400, 'عادي', 'Regular'], [600, 'متوسط', 'Medium'], [700, 'عريض', 'Bold'], [800, 'أعرض', 'Heavy'], [900, 'أسود', 'Black']];
    var el = mk('<div class="d-panel tw">' +
      '<p class="tw-s">' + T('نصٌّ بدرجات', 'A line in weights') + '</p>' +
      '<div class="tw-r"><input class="tw-i" type="range" min="0" max="4" step="1" value="1" aria-label="' + TA('الدرجة', 'Weight') + '"><span class="tw-n"></span></div>' +
    '</div>');
    var spec = q(el, '.tw-s'), inp = q(el, '.tw-i'), n = q(el, '.tw-n');
    function paint(){
      var k = parseInt(inp.value, 10);
      spec.style.fontWeight = ws[k][0];
      say(n, ws[k][1] + ' ' + ws[k][0], ws[k][2] + ' ' + ws[k][0]);
    }
    on(inp, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'type-track', cat: 'type', accent: 'vermilion', form: 'bare',
  ar: 'تباعد يكسر العربية', en: 'Spacing that breaks Arabic',
  ar_note: 'العربية حروفها متّصلة، فإذا باعدت بينها انقطعت الكلمة. هذا الشريط يبيّن الحدّ الذي يبدأ عنده الانقطاع، ولا يحاول أن يبدو جيدًا.',
  en_note: 'Arabic letters join, so spacing them apart breaks the word. This slider shows the point where the break starts, and does not try to look good doing it.',
  tags: 'type tracking letter spacing arabic join bidi',
  keys_ar: 'السهمان يزيدان التباعد.',
  keys_en: 'The arrows widen the spacing.',
  build: function(stage){
    var el = mk('<div class="tk">' +
      '<p class="tk-s">' + T('السلام عليكم', 'Hello there') + '</p>' +
      '<div class="tk-r"><span class="tk-l">' + T('التباعد', 'Spacing') + '</span><input class="tk-i" type="range" min="0" max="8" step="0.5" value="0" aria-label="' + TA('التباعد', 'Spacing') + '"><span class="tk-n" dir="ltr">0 px</span></div>' +
      '<p class="tk-o"></p>' +
    '</div>');
    var spec = q(el, '.tk-s'), inp = q(el, '.tk-i'), n = q(el, '.tk-n'), o = q(el, '.tk-o');
    function paint(){
      var v = parseFloat(inp.value);
      spec.style.letterSpacing = v + 'px';
      n.textContent = v + ' px';
      el.setAttribute('data-broken', v > 1.5 ? '1' : '0');
      say(o, v === 0 ? 'الحروف متّصلة كما كُتبت.' : (v > 1.5 ? 'الكلمة انقطعت.' : 'بدأت الفجوات تظهر.'),
        v === 0 ? 'The letters join as written.' : (v > 1.5 ? 'The word has come apart.' : 'Gaps are starting to show.'));
    }
    on(inp, 'input', paint);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'type-glyph', cat: 'type', accent: 'plum', form: 'round',
  ar: 'حرف واحد كبير', en: 'One large letter',
  ar_note: 'حرف في الوسط بحجم كبير، واسمه تحته. السهمان ينتقلان في أربعة حروف مختلفة الشكل لا في أبجدية كاملة، لأن الغرض إظهار الهيئة.',
  en_note: 'One letter, large, in the middle with its name underneath. The arrows move through four letters of different build rather than a whole alphabet, because the point is the shape.',
  tags: 'type glyph letter specimen large circle',
  keys_ar: 'السهمان ينتقلان بين الحروف.',
  keys_en: 'The arrows move between the letters.',
  build: function(stage){
    var set = [['ع', 'عين', 'Ain', 'A'], ['م', 'ميم', 'Mim', 'M'], ['ص', 'صاد', 'Sad', 'S'], ['و', 'واو', 'Waw', 'W']];
    var el = mk('<div class="d-panel tg">' +
      '<div class="tg-g" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1" aria-label="' + TA('الحرف', 'Letter') + '"><b class="tg-c">' + T('ع', 'A') + '</b></div>' +
      '<span class="tg-n"></span>' +
    '</div>');
    var g = q(el, '.tg-g'), c = q(el, '.tg-c'), n = q(el, '.tg-n'), at = 0;
    function paint(){
      say(c, set[at][0], set[at][3]);
      say(n, set[at][1], set[at][2]);
      g.setAttribute('aria-valuenow', at + 1);
      g.setAttribute('aria-valuetext', TA(set[at][1], set[at][2]));
    }
    on(g, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown'){ e.preventDefault(); at = (at + 1) % 4; paint(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp'){ e.preventDefault(); at = (at + 3) % 4; paint(); }
    });
    on(g, 'click', function(){ at = (at + 1) % 4; paint(); });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'type-bidi', cat: 'type', accent: 'olive', form: 'pill',
  ar: 'عربي وإنجليزي في سطر', en: 'Arabic and Latin in one line',
  ar_note: 'السطر يخلط اللغتين، والزرّ يقلب اتجاه الفقرة كلها. لاحظ أن الكلمة الإنجليزية تبقى مقروءة من اليسار وحدها، لأن الاتجاه للفقرة لا للحرف.',
  en_note: 'The line mixes both languages, and the button flips the direction of the whole paragraph. Notice the Latin word still reads left to right on its own, because direction belongs to the paragraph, not the letter.',
  tags: 'type bidi direction rtl ltr mixed paragraph',
  keys_ar: 'المسافة أو Enter تقلب الاتجاه.',
  keys_en: 'Space or Enter flips the direction.',
  build: function(stage){
    var el = mk('<div class="d-panel tb">' +
      '<p class="tb-s" dir="rtl">الفحص يعمل في <span class="tb-e">18.4 ms</span> لكل صفحة.</p>' +
      '<div class="tb-r"><button class="tb-b" type="button" aria-pressed="false"></button><span class="tb-n"></span></div>' +
    '</div>');
    var s = q(el, '.tb-s'), b = q(el, '.tb-b'), n = q(el, '.tb-n'), rtl = true;
    function paint(){
      s.setAttribute('dir', rtl ? 'rtl' : 'ltr');
      b.setAttribute('aria-pressed', rtl ? 'false' : 'true');
      say(b, rtl ? 'اجعلها يسارية' : 'اجعلها يمنية', rtl ? 'Make it left to right' : 'Make it right to left');
      say(n, rtl ? 'اتجاه الفقرة: يمين' : 'اتجاه الفقرة: يسار', rtl ? 'Paragraph direction: right' : 'Paragraph direction: left');
    }
    on(b, 'click', function(){ rtl = !rtl; paint(); });
    paint();
    stage.appendChild(el);
  }
});
})();
