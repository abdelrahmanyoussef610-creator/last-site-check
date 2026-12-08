/* Sound and shape. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp,
    say = K.say, loop = K.loop, later = K.later, drag = K.drag, levels = K.levels;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

/* --- audio -------------------------------------------------------------- */
piece({
  id: 'audio-pads', cat: 'audio', accent: 'vermilion', form: 'frame',
  ar: 'أربع لبِنات تُسمع', en: 'Four pads you can hear',
  ar_note: 'كل لبِنة نغمة، والصوت يستمر ما دام الإصبع عليها لا بعد رفعه. الأرقام 1 إلى 4 تعمل كذلك، فتُسمع الأربع من لوحة المفاتيح.',
  en_note: 'Each pad is a note, and the note lasts as long as your finger stays down rather than after you lift it. Keys 1 to 4 do the same, so all four can be heard from the keyboard.',
  tags: 'audio sound tone synth pads notes keyboard',
  keys_ar: 'المفاتيح 1 إلى 4 تُصوّت الأربع، ورفع المفتاح يُسكت.',
  keys_en: 'Keys 1 to 4 voice the four pads; releasing silences them.',
  build: function(stage){
    var notes = [[220, 'A3'], [277.18, 'C#4'], [329.63, 'E4'], [392, 'G4']];
    var el = mk('<div class="d-panel ap">' +
      '<div class="x-hd"><span class="x-t">' + T('لوحة نغمات', 'Tone pad') + '</span><span class="x-k">1-4</span></div>' +
      '<div class="ap-g"></div>' +
      '<p class="ap-s"></p>' +
    '</div>');
    var grid = q(el, '.ap-g'), s = q(el, '.ap-s');
    var p = K.player({ type: 'triangle', freq: 220, vol: 0.05 });
    var pads = notes.map(function(n, i){
      var b = mk('<button class="ap-p" type="button" data-i="' + i + '" aria-label="' + n[1] + '"><span class="ap-n">' + n[1] + '</span></button>');
      grid.appendChild(b);
      function down(){ if (!p.ready()){ say(s, 'لا صوت في هذا المتصفح.', 'No sound in this browser.'); return; } b.setAttribute('data-on', '1'); p.freq(n[0]); p.start(); say(s, n[1] + ' تعمل.', n[1] + ' sounding.'); }
      function up(){ b.removeAttribute('data-on'); p.stop(); say(s, 'اسكتت.', 'Silent.'); }
      on(b, 'pointerdown', function(e){ e.preventDefault(); down(); });
      on(b, 'pointerup', up);
      on(b, 'pointerleave', up);
      on(b, 'pointercancel', up);
      on(b, 'keydown', function(e){ if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); down(); } });
      on(b, 'keyup', function(e){ if (e.key === ' ' || e.key === 'Enter'){ up(); } });
      return b;
    });
    on(el, 'keydown', function(e){
      var i = '1234'.indexOf(e.key);
      if (i < 0) return;
      e.preventDefault();
      pads[i].setAttribute('data-on', '1');
      p.freq(notes[i][0]); p.start();
      say(s, notes[i][1] + ' تعمل.', notes[i][1] + ' sounding.');
    });
    on(el, 'keyup', function(e){
      var i = '1234'.indexOf(e.key);
      if (i < 0) return;
      pads[i].removeAttribute('data-on'); p.stop();
      say(s, 'اسكتت.', 'Silent.');
    });
    say(s, 'اضغط لبِنة أو مفتاحًا من 1 إلى 4.', 'Press a pad, or a key from 1 to 4.');
    stage.appendChild(el);
  }
});

piece({
  id: 'audio-tune', cat: 'audio', accent: 'teal', form: 'round',
  ar: 'مِفتاح دوزان', en: 'A tuning dial',
  ar_note: 'تدير القرص فتتغيّر النغمة، والاسم في الوسط هو اسم النغمة لا تردّدها فقط. زر التشغيل يبقى تحت إصبعك حتى تُسكت.',
  en_note: 'Turn the ring and the note changes; the name in the middle is the note, not only its frequency. The play button holds the tone until you stop it.',
  tags: 'audio tune pitch frequency note dial synth',
  keys_ar: 'السهمان يحركان النغمة نصف درجة، وEnter يُشغّل أو يُسكت.',
  keys_en: 'The arrows move it half a step; Enter starts or stops.',
  build: function(stage){
    var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    var el = mk('<div class="d-panel at">' +
      '<div class="at-d" tabindex="0" role="slider" aria-valuemin="48" aria-valuemax="84" aria-valuenow="60" aria-label="' + TA('النغمة', 'Note') + '">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="at-tr" cx="60" cy="60" r="50"/><circle class="at-pr" cx="60" cy="60" r="50"/></svg>' +
        '<span class="at-v"><b class="at-n">C4</b><i class="at-h">261</i></span>' +
        '<span class="at-k" aria-hidden="true"></span>' +
      '</div>' +
      '<button class="at-b" type="button" aria-pressed="false"></button>' +
    '</div>');
    var d = q(el, '.at-d'), pr = q(el, '.at-pr'), kn = q(el, '.at-k'), nm = q(el, '.at-n'), hz = q(el, '.at-h'), b = q(el, '.at-b');
    var C = 2 * Math.PI * 50, midi = 60, playing = false;
    var p = K.player({ type: 'sine', freq: 261.63, vol: 0.05 });
    pr.style.strokeDasharray = C;
    function freq(){ return 440 * Math.pow(2, (midi - 69) / 12); }
    function paint(){
      var f = freq();
      nm.textContent = names[midi % 12] + (Math.floor(midi / 12) - 1);
      hz.textContent = String(Math.round(f));
      pr.style.strokeDashoffset = C * (1 - (midi - 48) / 36);
      kn.style.transform = 'rotate(' + (((midi - 48) / 36) * 360 - 90) + 'deg) translateY(-50px)';
      d.setAttribute('aria-valuenow', midi);
      d.setAttribute('aria-valuetext', nm.textContent);
      b.setAttribute('aria-pressed', playing ? 'true' : 'false');
      el.setAttribute('data-on', playing ? '1' : '0');
      say(b, playing ? 'أسكت' : 'اسمع', playing ? 'Stop' : 'Play');
      if (playing) p.freq(f);
    }
    function set(v){ midi = clamp(Math.round(v), 48, 84); paint(); }
    function toggle(){ playing = !playing; if (playing){ p.freq(freq()); p.start(); } else p.stop(); paint(); }
    function fromPoint(e){
      var r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
      if (a < 0) a += 360;
      set(48 + a / 360 * 36);
    }
    on(d, 'pointerdown', function(e){ e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch(err){} d.setAttribute('data-grab', '1'); fromPoint(e); });
    on(d, 'pointermove', function(e){ if (d.getAttribute('data-grab') === '1') fromPoint(e); });
    on(d, 'pointerup', function(){ d.removeAttribute('data-grab'); });
    on(d, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(midi + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(midi - 1); }
      else if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); }
    });
    on(b, 'click', toggle);
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'audio-meter', cat: 'audio', accent: 'plum', form: 'square',
  ar: 'مقياس يرقص مع الصوت', en: 'A meter that follows the sound',
  ar_note: 'الأعمدة تقرأ ما يخرج فعلًا من الصوت لا مؤقتًا يتحرك وحده، فإن أسكتّ سكنت. أسفلها اسم الموجة التي تسمعها.',
  en_note: 'The bars read what actually leaves the sound rather than a timer pretending, so they stop when the sound stops. Underneath is the name of the wave you are hearing.',
  tags: 'audio meter analyser level bars visualiser',
  keys_ar: 'Enter يُشغّل أو يُسكت.',
  keys_en: 'Enter starts or stops.',
  build: function(stage){
    var el = mk('<div class="d-panel am">' +
      '<div class="x-hd"><span class="x-t">' + T('مقياس الخرج', 'Output meter') + '</span><span class="x-k" data-k="0">' + T('موجة مثلثة', 'Triangle') + '</span></div>' +
      '<div class="am-b"></div>' +
      '<div class="am-r"><button class="am-go" type="button" aria-pressed="false"></button><span class="am-s"></span></div>' +
    '</div>');
    var box = q(el, '.am-b'), go = q(el, '.am-go'), s = q(el, '.am-s'), kk = q(el, '.x-k');
    var p = K.player({ type: 'triangle', freq: 196, vol: 0.06 });
    var bars = [], i;
    for (i = 0; i < 12; i++){ var b = document.createElement('i'); b.className = 'am-i'; box.appendChild(b); bars.push(b); }
    var playing = false;
    function paint(){
      go.setAttribute('aria-pressed', playing ? 'true' : 'false');
      el.setAttribute('data-on', playing ? '1' : '0');
      say(go, playing ? 'أسكت' : 'اسمع', playing ? 'Stop' : 'Play');
      say(s, playing ? 'الأعمدة تقرأ الخرج الآن.' : 'لا صوت، فالأعمدة ساكنة.', playing ? 'The bars are reading the output now.' : 'No sound, so the bars are still.');
    }
    on(go, 'click', function(){
      playing = !playing;
      if (playing) p.start(); else { p.stop(); bars.forEach(function(x){ x.style.height = '6%'; }); }
      paint();
    });
    loop(el, function(){
      if (!playing) return;
      var a = p.analyser();
      if (a) levels(a, bars, 12);
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'audio-gain', cat: 'audio', accent: 'olive', form: 'pill',
  ar: 'مستوى صوت بحدّ', en: 'A volume with a ceiling',
  ar_note: 'الشريط يرفع الصوت ويخفضه، والنسبة تحته تقول أين أنت من الحد الآمن. فوق ثمانين يتحوّل اللون، فلا تعرف أنك تجاوزت بعد أن تتجاوز.',
  en_note: 'The slider raises and lowers the sound, and the number underneath says where you sit against a safe ceiling. Past eighty the colour turns, so you know you have gone too far before you get there.',
  tags: 'audio volume gain slider level safe',
  keys_ar: 'السهمان يحركان المستوى خمسًا.',
  keys_en: 'The arrows move the level by five.',
  build: function(stage){
    var el = mk('<div class="d-panel ag">' +
      '<button class="ag-go" type="button" aria-pressed="false" aria-label="' + TA('اسمع', 'Play') + '"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg></button>' +
      '<div class="ag-w"><input class="ag-i" type="range" min="0" max="100" step="5" value="45" aria-label="' + TA('مستوى الصوت', 'Volume') + '"></div>' +
      '<span class="ag-n">45%</span>' +
    '</div>');
    var inp = q(el, '.ag-i'), n = q(el, '.ag-n'), go = q(el, '.ag-go');
    var p = K.player({ type: 'sine', freq: 330, vol: 0.05 }), playing = false;
    function paint(){
      var v = parseInt(inp.value, 10);
      n.textContent = v + '%';
      el.setAttribute('data-hot', v > 80 ? '1' : '0');
      p.gain(0.005 + (v / 100) * 0.075);
    }
    on(inp, 'input', paint);
    on(go, 'click', function(){
      playing = !playing;
      if (playing) p.start(); else p.stop();
      go.setAttribute('aria-pressed', playing ? 'true' : 'false');
      el.setAttribute('data-on', playing ? '1' : '0');
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'audio-steps', cat: 'audio', accent: 'rose', form: 'bare',
  ar: 'مسلسل نغمات', en: 'A step sequencer',
  ar_note: 'أربعة أعمدة بأربع نغمات وستة عشر مربعًا. المربّع المضيء يُسمع حين يمرّ عليه المؤشر، وما لا يضيء يبقى صامتًا. لا إطار حول الشبكة، هي نفسها الشيء.',
  en_note: 'Four columns at four pitches and sixteen squares. A lit square sounds as the playhead passes it, and an unlit one stays quiet. There is no frame around the grid; the grid is the thing.',
  tags: 'audio sequencer steps rhythm loop grid synth',
  keys_ar: 'المسافة تُشغّل أو تُوقف، وTab ينتقل بين المربعات.',
  keys_en: 'Space starts or stops; Tab moves between squares.',
  build: function(stage){
    var freqs = [261.63, 329.63, 392, 523.25];
    var el = mk('<div class="as">' +
      '<div class="as-g" role="grid"></div>' +
      '<div class="as-f"><button class="as-go" type="button" aria-pressed="false"></button><span class="as-s"></span></div>' +
    '</div>');
    var grid = q(el, '.as-g'), go = q(el, '.as-go'), s = q(el, '.as-s');
    var cells = [], on_ = [1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0];
    for (var r = 0; r < 4; r++){
      for (var c = 0; c < 4; c++){
        var i = c * 4 + r;
        var b = mk('<button class="as-c" type="button" role="gridcell" data-i="' + i + '" aria-pressed="' + (on_[i] ? 'true' : 'false') + '" aria-label="' + TA('خطوة', 'Step') + ' ' + (i + 1) + '"></button>');
        grid.appendChild(b);
        cells.push(b);
        on(b, 'click', function(ev){
          var t = ev.currentTarget, k = parseInt(t.getAttribute('data-i'), 10);
          on_[k] = on_[k] ? 0 : 1;
          t.setAttribute('aria-pressed', on_[k] ? 'true' : 'false');
          paint();
        });
      }
    }
    var p = K.player({ type: 'square', freq: 330, vol: 0.035 });
    var playing = false, step = -1, nextAt = 0, stopAt = 0;
    function lit(){ var n = 0; for (var q2 = 0; q2 < on_.length; q2++) if (on_[q2]) n++; return n; }
    function paint(){
      go.setAttribute('aria-pressed', playing ? 'true' : 'false');
      say(go, playing ? 'أوقف' : 'شغّل', playing ? 'Stop' : 'Start');
      var n = lit(), cntAr = ar(n) + ' من ' + ar(16) + ' خطوة مضيئة.', cntEn = n + ' of 16 steps lit.';
      say(s, playing ? cntAr + ' الدورة كل 400 مِث.' : cntAr + ' اضغط تشغيل لتسمع الدورة.',
             playing ? cntEn + ' One pass every 400 ms.' : cntEn + ' Press start to hear the loop.');
      if (!playing){ cells.forEach(function(x){ x.removeAttribute('data-at'); }); }
    }
    on(go, 'click', function(){ playing = !playing; step = -1; nextAt = 0; if (!playing) p.stop(); paint(); });
    loop(el, function(now){
      if (!playing) return;
      if (stopAt && now > stopAt){ p.stop(); stopAt = 0; }
      if (now < nextAt) return;
      nextAt = now + 100;
      step = (step + 1) % 4;
      cells.forEach(function(x, i){ if (i % 4 === step) x.setAttribute('data-at', '1'); else x.removeAttribute('data-at'); });
      for (var r2 = 0; r2 < 4; r2++){
        if (on_[step * 4 + r2]){ p.freq(freqs[r2]); p.start(); stopAt = now + 90; break; }
      }
    });
    paint();
    stage.appendChild(el);
  }
});

/* --- shape -------------------------------------------------------------- */
piece({
  id: 'shape-blob', cat: 'shape', accent: 'teal', form: 'bare',
  ar: 'شكل يتنفّس', en: 'A shape that breathes',
  ar_note: 'ليس مستطيلًا مستديرًا: أربع زوايا بنسب مختلفة، والجرّ يغيّرها كلها معًا. النقرة العشوائية تعطي هيئة أخرى، لا لونًا آخر.',
  en_note: 'Not a rounded rectangle: four corners at different radii, and a drag moves them together. The random tap gives another body rather than another colour.',
  tags: 'shape blob radius morph organic random',
  keys_ar: 'السهمان يزيدان وينقصان، وEnter يعطي هيئة أخرى.',
  keys_en: 'The arrows open and close it; Enter gives another body.',
  build: function(stage){
    var el = mk('<div class="d-panel sb">' +
      '<div class="sb-r"><div class="sb-s" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="50" aria-valuenow="34" aria-label="' + TA('الاستدارة', 'Roundness') + '"></div></div>' +
      '<p class="sb-n">34%</p>' +
    '</div>');
    var sh = q(el, '.sb-s'), n = q(el, '.sb-n');
    var v = 34, seed = [1, .62, 1.35, .8];
    function paint(){
      var r = [v * seed[0], v * seed[1], v * seed[2], v * seed[3]];
      sh.style.borderRadius = r.map(function(x){ return Math.min(50, Math.round(x)) + '%'; }).join(' ');
      var rr = r.map(function(x){ return Math.min(50, Math.round(x)); });
      var wide = rr.indexOf(Math.max.apply(null, rr)) + 1, narrow = rr.indexOf(Math.min.apply(null, rr)) + 1;
      n.textContent = TA(ar(Math.round(v)) + '٪ · ' + rr.map(function(x){ return ar(x); }).join(' · '),
                         Math.round(v) + '% · ' + rr.join(' · '));
      sh.setAttribute('aria-valuenow', Math.round(v));
    }
    function set(x){ v = clamp(x, 0, 50); paint(); }
    drag(sh, { down: function(e, p){ set(p.f * 50); }, move: function(e, p){ set(p.f * 50); } });
    on(sh, 'dblclick', function(){ seed = [Math.random(), Math.random(), Math.random(), Math.random()]; paint(); });
    on(sh, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(v + 2); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(v - 2); }
      else if (e.key === 'Enter'){ e.preventDefault(); seed = [Math.random(), Math.random(), Math.random(), Math.random()]; paint(); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'shape-cut', cat: 'shape', accent: 'vermilion', form: 'square',
  ar: 'زاوية مقطوعة', en: 'A cut corner',
  ar_note: 'المربّع نفسه بزاوية واحدة مقصوصة، والقصّ يكبر بالسحب عليه. حين يبلغ النصف يصير مثلثًا، فتعرف أن الشكل تغيّر لا أن الظل تغيّر.',
  en_note: 'The square itself with one corner cut away, and the cut grows as you drag it. At half it is a triangle, so you can see the shape change rather than a shadow.',
  tags: 'shape clip corner cut square polygon',
  keys_ar: 'السهمان يكبران القصّ ويصغّرانه.',
  keys_en: 'The arrows grow and shrink the cut.',
  build: function(stage){
    var el = mk('<div class="d-panel sc">' +
      '<div class="sc-s" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="50" aria-valuenow="18" aria-label="' + TA('مقدار القصّ', 'Cut size') + '"><span class="sc-e" aria-hidden="true"></span></div>' +
      '<div class="sc-r"><span class="sc-l">' + T('القصّ', 'Cut') + '</span><span class="sc-n">18%</span></div>' +
      '<p class="sc-t" role="status" aria-live="polite"></p>' +
    '</div>');
    var sh = q(el, '.sc-s'), n = q(el, '.sc-n'), edge = q(el, '.sc-e'), st = q(el, '.sc-t');
    var v = 18;
    function paint(){
      var p = v;
      sh.style.clipPath = 'polygon(0 0, calc(100% - ' + p + '%) 0, 100% ' + p + '%, 100% 100%, 0 100%)';
      edge.style.clipPath = 'polygon(0 0, 100% 100%, 0 100%)';
      n.textContent = TA(ar(Math.round(v)) + '٪', Math.round(v) + '%');
      sh.setAttribute('aria-valuenow', Math.round(v));
      say(st, p >= 50 ? 'عند ٥٠٪ يصير مثلثًا، ولا يزيد القصّ بعدها.' : 'القصّ ' + ar(Math.round(p)) + '٪، ويبقى مربعًا حتى ٥٠٪.',
              p >= 50 ? 'At 50 per cent it is a triangle, and the cut stops there.' : 'The cut is ' + Math.round(p) + ' per cent, and the square holds until 50.');
    }
    function set(x){ v = clamp(x, 0, 50); paint(); }
    drag(sh, { down: function(e, p){ set(p.f * 100); }, move: function(e, p){ set(p.f * 100); } });
    on(sh, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(v + 2); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(v - 2); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'shape-dots', cat: 'shape', accent: 'plum', form: 'bare',
  ar: 'شبكة نقاط تقول عددها وفراغها',
  en: 'A dot field that counts its own rows',
  ar_note: 'الفراغ هو المتحكّم: كلّما ضاق دخل صفّ آخر، فيتغيّر العدد أمامك. السطر يقول العدد والصفوف والفراغ، وعند أضيق فراغ يقول إن الشبكة بلغت حدّها.',
  en_note: 'The gap is the control: the tighter it gets, the more rows fit, so the count changes as you drag. The line gives the count, the rows and the gap, and at the tightest gap it says the field has hit its limit.',
  tags: 'shape dots grid spacing count rows limit density field',
  keys_ar: 'الأسهم تضيّق الفراغ وتوسّعه، وHome وEnd إلى الطرفين.',
  keys_en: 'The arrows tighten or widen the gap, and Home and End go to the ends.',
  build: function(stage){
    var el = mk('<div class="sdc"><div class="sdc-g" tabindex="0" role="slider" aria-valuemin="2" aria-valuemax="10" aria-valuenow="6" aria-label="' + TA('الفراغ', 'Gap') + '"></div>' +
      '<p class="sdc-n" role="status" aria-live="polite"></p></div>');
    var g = q(el, '.sdc-g'), n = q(el, '.sdc-n');
    var DOT = 9, BOX = 110, v = 6;
    function paint(){
      var cols = Math.max(2, Math.floor((BOX + v) / (DOT + v)));
      var total = cols * cols;
      if (g.children.length !== total){
        var html = '';
        for (var i = 0; i < total; i++) html += '<i></i>';
        g.innerHTML = html;
      }
      g.style.gridTemplateColumns = 'repeat(' + cols + ', ' + DOT + 'px)';
      g.style.gap = v + 'px';
      g.setAttribute('aria-valuenow', v);
      var tight = v <= 2;
      say(n, (tight ? 'أضيق فراغ: ' : '') + ar(total) + ' نقطة في ' + ar(cols) + ' صفوف، والفراغ ' + ar(v) + ' بكسل' + (tight ? '، ولا يضيق أكثر.' : '.'),
             (tight ? 'Tightest gap: ' : '') + total + ' dots in ' + cols + ' rows, ' + v + ' pixels apart' + (tight ? ', and it goes no tighter.' : '.'));
    }
    function set(x){ v = clamp(Math.round(x), 2, 10); paint(); }
    drag(g, { down: function(e, p){ set(2 + p.f * 8); }, move: function(e, p){ set(2 + p.f * 8); } });
    on(g, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(v + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(v - 1); }
      else if (e.key === 'Home'){ e.preventDefault(); set(2); }
      else if (e.key === 'End'){ e.preventDefault(); set(10); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'shape-rings', cat: 'shape', accent: 'plum', form: 'frame',
  ar: 'حلقات متداخلة', en: 'Rings inside rings',
  ar_note: 'ثلاث حلقات لا مستطيل واحد، والفجوة بينها تُسحب فتُقرّبها أو تُباعدها. الشكل هنا خطوط دائرية لا صندوقًا مستديرًا.',
  en_note: 'Three rings rather than one rectangle, and the gap between them is dragged open or shut. The form here is drawn circles, not a rounded box.',
  tags: 'shape rings circles gap concentric drag',
  keys_ar: 'السهمان يفتحان الفجوة ويغلقانها.',
  keys_en: 'The arrows open and close the gap.',
  build: function(stage){
    var el = mk('<div class="d-panel sr">' +
      '<div class="sr-b" tabindex="0" role="slider" aria-valuemin="3" aria-valuemax="20" aria-valuenow="11" aria-label="' + TA('الفجوة', 'Gap') + '">' +
        '<span class="sr-r r1"></span><span class="sr-r r2"></span><span class="sr-r r3"></span>' +
      '</div>' +
      '<div class="sr-f"><span class="sr-l">' + T('الفجوة', 'Gap') + '</span><span class="sr-n">11</span></div>' +
      '<p class="sr-t" role="status" aria-live="polite"></p>' +
    '</div>');
    var box = q(el, '.sr-b'), rings = qa(el, '.sr-r'), n = q(el, '.sr-n'), st = q(el, '.sr-t');
    var v = 11;
    function paint(){
      rings.forEach(function(r, i){
        var d = 128 - i * (v * 2 + 6) * 1.35;
        r.style.width = Math.max(10, d) + 'px';
        r.style.height = Math.max(10, d) + 'px';
        r.style.opacity = String(1 - i * 0.22);
      });
      n.textContent = TA(ar(Math.round(v)), String(Math.round(v)));
      box.setAttribute('aria-valuenow', Math.round(v));
      var inner = Math.max(10, Math.round(128 - 2 * (v * 2 + 6) * 1.35));
      say(st, 'الفجوة ' + ar(Math.round(v)) + ' بين ثلاث حلقات، والداخلية ' + ar(inner) + ' بكسل.',
              'A gap of ' + Math.round(v) + ' between three rings, and the inner one is ' + inner + ' pixels.');
    }
    function set(x){ v = clamp(x, 3, 20); paint(); }
    drag(box, { down: function(e, p){ set(3 + p.f * 17); }, move: function(e, p){ set(3 + p.f * 17); } });
    on(box, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(v + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(v - 1); }
    });
    paint();
    stage.appendChild(el);
  }
});

piece({
  id: 'shape-orbit', cat: 'shape', accent: 'rose', form: 'pill',
  ar: 'ثلاث نقاط تدور', en: 'Three points in orbit',
  ar_note: 'ثلاث نقاط على ثلاثة مدارات بسرعات مختلفة، والجرّ يغيّر سرعتها كلها. من يطلب تقليل الحركة في نظامه يراها ساكنة، ويقول له السطر ذلك.',
  en_note: 'Three points on three orbits at three speeds, and a drag changes all three. Anyone who asked their system to reduce motion sees them still, and the line says so.',
  tags: 'shape orbit motion dots speed reduce',
  keys_ar: 'السهمان يغيّران السرعة.',
  keys_en: 'The arrows change the speed.',
  build: function(stage){
    var el = mk('<div class="d-panel so">' +
      '<div class="so-b" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-label="' + TA('السرعة', 'Speed') + '">' +
        '<span class="so-c"></span><span class="so-o o1"></span><span class="so-o o2"></span><span class="so-o o3"></span>' +
      '</div>' +
      '<span class="so-n">40</span><p class="so-t" role="status" aria-live="polite"></p>' +
    '</div>');
    var box = q(el, '.so-b'), n = q(el, '.so-n'), orbits = qa(el, '.so-o'), st = q(el, '.so-t');
    var v = 40, t = 0, r = K.reduce;
    function paint(){
      n.textContent = TA(ar(Math.round(v)), String(Math.round(v)));
      box.setAttribute('aria-valuenow', Math.round(v));
      say(st, r ? 'السرعة ' + ar(Math.round(v)) + '٪، والحركة متوقفة لأن النظام طلب تقليلها.' : 'السرعة ' + ar(Math.round(v)) + '٪ على ثلاثة مدارات، ولكل مدار سرعته.',
              r ? 'Speed ' + Math.round(v) + ', and the orbits hold still because the system asked for less motion.' : 'Speed ' + Math.round(v) + ' across three orbits, each at its own rate.');
    }
    function set(x){ v = clamp(x, 0, 100); paint(); }
    drag(box, { down: function(e, p){ set(p.f * 100); }, move: function(e, p){ set(p.f * 100); } });
    on(box, 'keydown', function(e){
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(v + 5); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(v - 5); }
    });
    if (r){ orbits.forEach(function(o, i){ o.style.transform = 'rotate(' + (i * 40) + 'deg) translateY(-' + (26 + i * 8) + 'px)'; }); }
    loop(el, function(now){
      if (r) return;
      if (!t) t = now;
      var d = (now - t) / 1000;
      orbits.forEach(function(o, i){
        var speed = (v / 100) * (0.4 + i * 0.22);
        o.style.transform = 'rotate(' + (d * speed * 360 + i * 120) + 'deg) translateY(-' + (26 + i * 8) + 'px)';
      });
    });
    paint();
    stage.appendChild(el);
  }
});
})();
