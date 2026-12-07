/* Toggles, third batch: five where two switches have to agree. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'toggle-inherit', cat: 'toggle', accent: 'teal', form: 'frame',
  ar: 'مفتاح يتبع أباه حتى يخالفه', en: 'A switch that follows its parent until it differs',
  ar_note: 'التابع يورث قيمة الرئيسي ويقول إنه يتبعه. أول مخالفة تكتب «مختلف» صريحة، فلا يُظن أنه ما زال تابعًا.',
  en_note: 'The child inherits the parent value and says it is following. The first disagreement writes "differs" plainly, so nobody thinks it is still following.',
  tags: 'inherit parent child override differs',
  keys_ar: 'Enter يخالف الرئيسي، و Enter على الرئيسي يعيد الجميع.',
  keys_en: 'Enter differs from the parent, and Enter on the parent resets the rest.',
  build: function(stage){
    var el = mk('<div class="dih"><div class="dih-row"><span class="dih-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('المزامنة', 'Sync') + '"><span class="dih-k"></span></span><span class="dih-l">' + T('المزامنة', 'Sync') + '</span></div><div class="dih-row dih-sub"><span class="dih-h2" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('الصور', 'Photos') + '"><span class="dih-k2"></span></span><span class="dih-l2">' + T('الصور', 'Photos') + '</span><span class="dih-tag"></span></div><span class="dih-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dih-h'), h2 = q(el,'.dih-h2'), tag = q(el,'.dih-tag'), s = q(el,'.dih-s');
    var parent = true, child = true, override = false;
    function paint(){
      h.setAttribute('aria-checked', parent ? 'true' : 'false');
      h2.setAttribute('aria-checked', child ? 'true' : 'false');
      el.setAttribute('data-p', parent ? '1' : '0');
      el.setAttribute('data-c', child ? '1' : '0');
      el.setAttribute('data-ov', override ? '1' : '0');
      say(tag, override ? 'مختلف' : 'يتبع الرئيسي', override ? 'Differs' : 'Following');
    }
    paint();
    function flipParent(){ parent = !parent; child = parent; override = false; paint(); say(s, parent ? 'فُتح الرئيسي وتابعه الفرعي.' : 'أُغلق الرئيسي وتابعه الفرعي.', parent ? 'The parent came on and the child followed.' : 'The parent went off and the child followed.'); }
    on(h,'click',flipParent);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipParent(); } });
    function flipChild(){ child = !child; override = child !== parent; paint(); say(s, override ? 'خالف الفرعي الرئيسي.' : 'عاد الفرعي يتبع الرئيسي.', override ? 'The child now differs from the parent.' : 'The child follows the parent again.'); }
    on(h2,'click',flipChild);
    on(h2,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipChild(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-timer', cat: 'toggle', accent: 'plum', form: 'square',
  ar: 'مفتاح يطفئ نفسه بعد حين', en: 'A switch that turns itself off after a while',
  ar_note: 'يفتح ويقول متى سيُطفأ، ويعدّ ما بقي. الحالة المؤقتة تُعلن مدتها، فلا يُفاجأ أحد بانطفائه.',
  en_note: 'It turns on and says when it will go off, counting what is left. A temporary state states its duration, so its ending is never a surprise.',
  tags: 'timer auto off duration countdown temporary',
  keys_ar: 'Enter يفتح ويبدأ العدّ، و Enter ثانية يطفئ.',
  keys_en: 'Enter opens and starts the count, and Enter again closes it.',
  build: function(stage){
    var el = mk('<div class="dtt"><div class="dtt-w"><span class="dtt-h" role="switch" aria-checked="false" tabindex="0" aria-label="' + TA('الوضع المؤقت', 'Temporary mode') + '"><span class="dtt-k"></span></span><span class="dtt-l"></span></div><span class="dtt-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dtt-h'), l = q(el,'.dtt-l'), s = q(el,'.dtt-s'), on1 = false, left = 0, iv = null;
    function paint(){
      h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0');
      say(l, on1 ? 'يُطفأ بعد ' + ar(left) + ' دقيقة' : 'الوضع المؤقت', on1 ? 'Off in ' + left + ' min' : 'Temporary mode');
    }
    paint();
    function stop(){ if (iv) { clearInterval(iv); iv = null; } }
    function flip(){
      if (on1) { stop(); on1 = false; paint(); say(s, 'أُطفئ بيدك.', 'You turned it off.'); return; }
      on1 = true; left = 3; paint(); say(s, 'سيُطفأ وحده بعد ثلاث دقائق.', 'It will go off by itself in three minutes.');
      iv = setInterval(function(){ left--; if (left <= 0) { stop(); on1 = false; paint(); say(s, 'انطفأ وحده.', 'It went off by itself.'); } else paint(); }, 1500);
    }
    on(h,'click',flip);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-exclusive', cat: 'toggle', accent: 'graphite', form: 'square',
  ar: 'مفتاحان لا يجتمعان', en: 'Two switches that cannot both be on',
  ar_note: 'تشغيل أحدهما يطفئ الآخر ويقول ذلك. لا يُترك المستخدم يظن أن الاثنين يعملان معًا.',
  en_note: 'Turning one on turns the other off and says so. Nobody is left believing the two are running together.',
  tags: 'exclusive either or mutual pair radio',
  keys_ar: 'Enter يشغّل واحدًا ويطفئ الآخر.',
  keys_en: 'Enter turns one on and the other off.',
  build: function(stage){
    var el = mk('<div class="dex"><div class="dex-row"><span class="dex-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('سريع', 'Fast') + '"><span class="dex-k"></span></span><span class="dex-l">' + T('سريع', 'Fast') + '</span></div><div class="dex-row"><span class="dex-h2" role="switch" aria-checked="false" tabindex="0" aria-label="' + TA('دقيق', 'Accurate') + '"><span class="dex-k2"></span></span><span class="dex-l2">' + T('دقيق', 'Accurate') + '</span></div><span class="dex-s" role="status" aria-live="polite"></span></div>');
    var a = q(el,'.dex-h'), b = q(el,'.dex-h2'), s = q(el,'.dex-s'), fast = true;
    function paint(){
      a.setAttribute('aria-checked', fast ? 'true' : 'false');
      b.setAttribute('aria-checked', fast ? 'false' : 'true');
      el.setAttribute('data-f', fast ? '1' : '0');
    }
    paint();
    function pick(v){ if (fast === v) return; fast = v; paint(); say(s, fast ? 'السريع يعمل، والدقيق توقف.' : 'الدقيق يعمل، والسريع توقف.', fast ? 'Fast is on and accurate is off.' : 'Accurate is on and fast is off.'); }
    on(a,'click',function(){ pick(true); });
    on(b,'click',function(){ pick(false); });
    [a,b].forEach(function(x){ on(x,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); x.click(); } }); });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-until', cat: 'toggle', accent: 'rose', form: 'bare',
  ar: 'مفتاح لا يُفتح قبل شرطه', en: 'A switch that will not open before its condition',
  ar_note: 'المفتاح مقفل حتى تكتب اسمًا، ويقول ما ينقصه. القفل هنا مؤقت وسببه في متناول اليد.',
  en_note: 'The switch stays locked until you type a name, and says what it is waiting for. Here the lock is temporary and its cause is within reach.',
  tags: 'until condition enable prerequisite locked',
  keys_ar: 'اكتب الاسم فيُفتح المفتاح.',
  keys_en: 'Type the name and the switch opens.',
  build: function(stage){
    var el = mk('<div class="dut"><label class="dut-w"><input class="dut-i" type="text" aria-label="' + TA('اسم الشبكة', 'Network name') + '" placeholder="' + TA('اسم الشبكة', 'Network name') + '"></label><div class="dut-row"><span class="dut-h" role="switch" aria-checked="false" aria-disabled="true" tabindex="0" aria-label="' + TA('النشر', 'Publishing') + '"><span class="dut-k"></span></span><span class="dut-l">' + T('النشر', 'Publishing') + '</span></div><span class="dut-s" role="status" aria-live="polite"></span></div>');
    var i = q(el,'.dut-i'), h = q(el,'.dut-h'), s = q(el,'.dut-s'), open = false, ready = false;
    say(s, 'اكتب اسمًا أولًا ليفتح المفتاح.', 'Type a name first and the switch will open.');
    on(i,'input',function(){
      var was = ready;
      ready = i.value.trim().length >= 3;
      h.setAttribute('aria-disabled', ready ? 'false' : 'true');
      el.setAttribute('data-ready', ready ? '1' : '0');
      if (ready && !was) say(s, 'فُتح المفتاح.', 'The switch is open.');
      if (!ready && was) { open = false; h.setAttribute('aria-checked','false'); el.removeAttribute('data-on'); say(s, 'أُقفل من جديد لأن الاسم قصير.', 'Locked again because the name is too short.'); }
    });
    on(h,'click',function(){
      if (!ready) { say(s, 'مقفل: اكتب اسمًا من ثلاثة أحرف.', 'Locked: type a name of three letters.'); return; }
      open = !open; h.setAttribute('aria-checked', open ? 'true' : 'false'); el.setAttribute('data-on', open ? '1' : '0');
      say(s, open ? 'النشر يعمل.' : 'النشر متوقف.', open ? 'Publishing is on.' : 'Publishing is off.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-swipe', cat: 'toggle', accent: 'olive', form: 'pill',
  ar: 'صف يُقلب بالسحب عليه', en: 'A row you flip by swiping it',
  ar_note: 'السحب على الصف يقلبه كاملًا، ويظهر ما سيحدث على الجانبين. الإيماءة تُغني عن زر صغير في زاوية بعيدة.',
  en_note: 'Swiping the row flips the whole row, with what will happen shown on both sides. The gesture replaces a small button in a far corner.',
  tags: 'swipe row gesture drag toggle',
  keys_ar: 'Enter يقلب الصف أيضًا.',
  keys_en: 'Enter flips the row as well.',
  build: function(stage){
    var el = mk('<div class="dsw"><div class="dsw-r"><span class="dsw-bg dsw-off" aria-hidden="true">' + T('إيقاف', 'Off') + '</span><span class="dsw-bg dsw-on" aria-hidden="true">' + T('تشغيل', 'On') + '</span><span class="dsw-k" tabindex="0" role="switch" aria-checked="false" aria-label="' + TA('الإشعارات', 'Notifications') + '"><span class="dsw-t">' + T('الإشعارات', 'Notifications') + '</span></span></div><span class="dsw-s" role="status" aria-live="polite"></span></div>');
    var r = q(el,'.dsw-r'), k = q(el,'.dsw-k'), s = q(el,'.dsw-s'), on1 = false, x0 = 0, drag = false, rtl = false, w = 0;
    function paint(){ k.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    function measure(){ rtl = getComputedStyle(el).direction === 'rtl'; w = r.offsetWidth - k.offsetWidth - 4; }
    paint(); measure(); setTimeout(measure, 60);
    on(k,'pointerdown',function(e){ drag = true; x0 = e.clientX; k.setPointerCapture(e.pointerId); });
    on(k,'pointermove',function(e){ if (!drag) return; var d = (e.clientX - x0) * (rtl ? -1 : 1); var p = Math.max(0, Math.min(1, (on1 ? 1 : 0) + d / Math.max(1, w)));
      k.style.transform = 'translateX(' + (rtl ? -1 : 1) * p * w + 'px)'; k.setAttribute('data-p', String(p)); });
    on(k,'pointerup',function(){
      if (!drag) return; drag = false; k.style.transform = '';
      var p = parseFloat(k.getAttribute('data-p') || '0');
      if (Math.abs(p - (on1 ? 1 : 0)) > 0.35) { on1 = !on1; paint(); say(s, on1 ? 'فُتح بالسحب على الصف.' : 'أُغلق بالسحب على الصف.', on1 ? 'Opened by swiping the row.' : 'Closed by swiping the row.'); }
    });
    on(k,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on1 = !on1; paint(); say(s, on1 ? 'فُتح.' : 'أُغلق.', on1 ? 'On.' : 'Off.'); } });
    stage.appendChild(el);
  }
});
})();
