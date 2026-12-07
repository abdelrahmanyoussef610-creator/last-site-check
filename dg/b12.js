/* Buttons, sixth batch: nine where the button carries the work's state, not just its own. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'btn-drag', cat: 'btn', accent: 'vermilion', form: 'frame',
  ar: 'زر يُسحب إلى نهايته', en: 'A button you have to drag to the end',
  ar_note: 'مقبض داخل مسار، ولا يقع الفعل حتى يُسحب المقبض إلى الطرف الآخر. الحذف لا يقع بنقرة عابرة ولا بضغطة طويلة بالخطأ.',
  en_note: 'A handle sits inside a track, and nothing happens until the handle is dragged to the far end. A stray click cannot do it, and neither can a hold that was meant for something else.',
  tags: 'drag slide confirm handle track destructive',
  keys_ar: 'Enter ينقل المقبض خطوة بخطوة، والمسافة تكمله.',
  keys_en: 'Enter moves the handle a step at a time, and Space completes it.',
  build: function(stage){
    var el = mk('<div class="ddr"><div class="ddr-t"><span class="ddr-h" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="اسحب للتأكيد"><span class="ddr-a" aria-hidden="true"></span></span><span class="ddr-l"></span></div><span class="ddr-s" role="status" aria-live="polite"></span></div>');
    var t = q(el,'.ddr-t'), h = q(el,'.ddr-h'), l = q(el,'.ddr-l'), s = q(el,'.ddr-s');
    var rtl = false, w = 0, x0 = 0, p = 0, drag = false, done = false;
    say(l, 'اسحب للحذف', 'Drag to delete');
    function paint(v){
      p = Math.max(0, Math.min(100, v));
      h.style.insetInlineStart = p * 0.01 * (w - h.offsetWidth) + 'px';
      h.setAttribute('aria-valuenow', Math.round(p));
      if (drag && !done){
        var n = Math.round(p);
        el.setAttribute('data-drag','1');
        s.setAttribute('aria-live','off');
        if (n >= 82){ el.setAttribute('data-armed','1'); say(s, 'أفلت المقبض ليُحذف، ' + ar(n) + ' من ١٠٠.', 'Release to delete: ' + n + ' of 100.'); }
        else { el.removeAttribute('data-armed'); say(s, 'سُحب ' + ar(n) + ' من ١٠٠.', 'Dragged ' + n + ' of 100.'); }
      }
    }
    function finish(){
      if (done) return; done = true; el.setAttribute('data-done','1'); paint(100);
      say(l, 'حُذف', 'Deleted'); say(s, 'تم الحذف.', 'Deleted.');
    }
    function measure(){ rtl = getComputedStyle(el).direction === 'rtl'; w = t.offsetWidth; paint(p); }
    on(h,'pointerdown',function(e){ if (done) return; measure(); drag = true; x0 = e.clientX; h.setPointerCapture(e.pointerId); });
    on(h,'pointermove',function(e){ if (!drag || done) return; var dx = (e.clientX - x0) * (rtl ? -1 : 1); paint(dx / Math.max(1, w - h.offsetWidth) * 100); });
    on(h,'pointerup',function(){ if (!drag) return; drag = false; el.removeAttribute('data-drag'); el.removeAttribute('data-armed'); s.setAttribute('aria-live','polite');
      if (p > 82) finish(); else { paint(0); say(s, 'عاد المقبض إلى أوله، ولم يُحذف شيء.', 'The handle went back to the start, and nothing was deleted.'); } });
    on(h,'keydown',function(e){
      if (done) return;
      if (e.key === 'Enter' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); measure(); paint(p + 25); if (p >= 100) finish(); else say(s, 'المقبض عند ' + ar(Math.round(p)) + ' من ١٠٠.', 'The handle is at ' + Math.round(p) + ' of 100.'); }      if (e.key === ' ') { e.preventDefault(); finish(); }
    });
    measure(); setTimeout(measure, 60);
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-inline', cat: 'btn', accent: 'rose', form: 'bare',
  ar: 'زر يسأل سؤاله في مكانه', en: 'A button that asks its question in place',
  ar_note: 'الضغط لا ينفّذ، بل يبدّل الزر إلى سؤال بنعم ولا في نفس المساحة، والتركيز ينتقل إلى لا. لا نافذة تُفتح ولا يُفقد مكان القارئ.',
  en_note: 'Pressing does not act; it turns the button into a yes and no in the same space, and focus lands on no. Nothing opens over the page and the reader keeps their place.',
  tags: 'confirm inline yes no destructive replace',
  keys_ar: 'Enter يسأل، و Escape يلغي.',
  keys_en: 'Enter asks, and Escape cancels.',
  build: function(stage){
    var el = mk('<div class="dic"><div class="dic-r"><button class="dic-m" type="button"><span class="dic-t"></span></button><span class="dic-q" hidden><span class="dic-qt"></span><button class="dic-y" type="button"></button><button class="dic-n" type="button"></button></span></div><span class="dic-s" role="status" aria-live="polite"></span></div>');
    var m = q(el,'.dic-m'), t = q(el,'.dic-t'), box = q(el,'.dic-q'), qt = q(el,'.dic-qt'), y = q(el,'.dic-y'), n = q(el,'.dic-n'), s = q(el,'.dic-s');
    say(t, 'احذف المشروع', 'Delete the project');
    say(qt, 'متأكد؟', 'Sure?');
    say(y, 'نعم', 'Yes'); say(n, 'لا', 'No');
    on(m,'click',function(){ box.hidden = false; m.hidden = true; n.focus(); });
    on(n,'click',function(){ box.hidden = true; m.hidden = false; m.focus(); say(s, 'أُلغي.', 'Cancelled.'); });
    on(y,'click',function(){ box.hidden = true; m.hidden = false; m.focus(); el.setAttribute('data-gone','1');
      say(t, 'حُذف', 'Deleted'); say(s, 'حُذف المشروع.', 'The project was deleted.'); });
    on(el,'keydown',function(e){ if (e.key === 'Escape' && !box.hidden) { box.hidden = true; m.hidden = false; m.focus(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-save', cat: 'btn', accent: 'teal', form: 'square',
  ar: 'زر يقول لك أين وصل الحفظ', en: 'A button that tells you where the save got to',
  ar_note: 'ثلاث حالات في زر واحد: حفظ، ثم جارٍ الحفظ، ثم محفوظ مع الوقت. الزر لا يعود إلى حالته الأولى قبل أن تنتهي الحالة الثانية.',
  en_note: 'Three states in one button: save, saving, then saved with the time. It never falls back to its first state before the middle one has finished.',
  tags: 'save saving saved state async',
  keys_ar: 'Enter يحفظ، والحالة تُعلن في كل خطوة.',
  keys_en: 'Enter saves, and each state is announced.',
  build: function(stage){
    var el = mk('<div class="dsv"><button class="dsv-b" type="button"><span class="dsv-i" aria-hidden="true"></span><span class="dsv-t"></span></button><span class="dsv-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dsv-b'), t = q(el,'.dsv-t'), s = q(el,'.dsv-s'), i = q(el,'.dsv-i'), busy = false;
    say(t, 'احفظ', 'Save');
    on(b,'click',function(){
      if (busy) return; busy = true; el.setAttribute('data-st','saving');
      say(t, 'جارٍ الحفظ…', 'Saving…'); say(s, 'جارٍ الحفظ.', 'Saving.');
      later(function(){
        el.setAttribute('data-st','saved'); busy = false;
        say(t, 'محفوظ', 'Saved');
        var d = new Date(); var hh = d.getHours(), mm = d.getMinutes();
        var tm = (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;
        say(s, 'حُفظ في ' + tm + '.', 'Saved at ' + tm + '.');
        later(function(){ el.setAttribute('data-st','idle'); say(t, 'احفظ', 'Save'); }, 2600);
      }, 1300);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-queue', cat: 'btn', accent: 'graphite', form: 'square',
  ar: 'زر يقبل الطلب ويضعه في الصف', en: 'A button that takes the request and queues it',
  ar_note: 'الضغط يقبل الطلب فورًا ويقول رقمه في الصف، ثم يتحول إلى رابط للمتابعة. الزر لا يوهمك بأن العمل انتهى وهو لم يبدأ.',
  en_note: 'Pressing accepts the request at once, says its place in the queue, then becomes a link to follow it. The button never pretends the work is done when it has only been received.',
  tags: 'queue pending position async job',
  keys_ar: 'Enter يقبل الطلب، والرقم يُعلن.',
  keys_en: 'Enter accepts the request, and the number is announced.',
  build: function(stage){
    var el = mk('<div class="dqu"><button class="dqu-b" type="button"><span class="dqu-t"></span></button><span class="dqu-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dqu-b'), t = q(el,'.dqu-t'), s = q(el,'.dqu-s'), n = 0;
    say(t, 'اطلب المعالجة', 'Request processing');
    on(b,'click',function(){
      if (n) return; n = 4;
      el.setAttribute('data-q','1');
      say(t, 'في الصف · رقم ٤', 'Queued · number 4');
      say(s, 'طلبك رقم ٤ في الصف. سيبدأ بعد ثلاثة.', 'Your request is number 4. It starts after three.');
      var iv = setInterval(function(){
        n--; if (n > 0) { say(t, 'في الصف · رقم ' + n, 'Queued · number ' + n); }
        else { clearInterval(iv); el.setAttribute('data-q','2'); say(t, 'جارٍ الآن', 'Running now'); say(s, 'بدأت المعالجة.', 'Processing has started.'); }
      }, 1400);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-retry', cat: 'btn', accent: 'rose', form: 'square',
  ar: 'زر يعيد المحاولة ويقول كم مرة', en: 'A button that retries and counts its tries',
  ar_note: 'المحاولة تفشل مرتين ثم تنجح، والزر يكتب رقم المحاولة تحته. من ينظر إلى الشاشة يعرف أن النظام يحاول، لا أنه توقف.',
  en_note: 'The attempt fails twice and then succeeds, and the button writes the try number under itself. Whoever is watching knows the system is still trying, not that it stopped.',
  tags: 'retry error recovery attempt fail success',
  keys_ar: 'Enter يعيد المحاولة، والنتيجة تُعلن.',
  keys_en: 'Enter retries, and the result is announced.',
  build: function(stage){
    var el = mk('<div class="dry"><button class="dry-b" type="button"><span class="dry-t"></span></button><span class="dry-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dry-b'), t = q(el,'.dry-t'), s = q(el,'.dry-s'), tries = 0;
    say(t, 'أرسل مرة أخرى', 'Send again');
    on(b,'click',function(){
      tries++; el.setAttribute('data-st','trying'); say(t, 'جارٍ الإرسال…', 'Sending…');
      later(function(){
        if (tries < 3) {
          el.setAttribute('data-st','fail');
          say(t, 'فشلت المحاولة ' + ar(tries), 'Try ' + tries + ' failed');
          say(s, 'لم يصل. المحاولة ' + ar(tries) + ' من ٣.', 'It did not arrive. Try ' + tries + ' of 3.');
        } else {
          el.setAttribute('data-st','ok');
          say(t, 'وصل', 'Delivered');
          say(s, 'وصل بعد ' + ar(tries) + ' محاولات.', 'Delivered after ' + tries + ' tries.');
        }
      }, 1100);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-offline', cat: 'btn', accent: 'olive', form: 'pill',
  ar: 'زر يعمل بلا شبكة ويقول ذلك', en: 'A button that works offline and says so',
  ar_note: 'الضغط والشبكة مقطوعة لا يفقد الطلب: الزر يحفظه ويقول إنه سيُنفَّذ عند العودة، ثم ينفّذه وحده عندما تعود.',
  en_note: 'Pressing with no connection does not lose the request: the button keeps it, says it will go when the line returns, and sends it by itself when it does.',
  tags: 'offline queue retry network pending',
  keys_ar: 'Enter يحفظ الطلب، ويُنفَّذ عند العودة.',
  keys_en: 'Enter keeps the request, and it sends when the line returns.',
  build: function(stage){
    var el = mk('<div class="dof"><button class="dof-b" type="button"><span class="dof-d" aria-hidden="true"></span><span class="dof-t"></span></button><span class="dof-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dof-b'), t = q(el,'.dof-t'), s = q(el,'.dof-s'), d = q(el,'.dof-d');
    say(t, 'أرسل التقرير', 'Send the report');
    on(b,'click',function(){
      if (el.getAttribute('data-st') === 'sent') return;
      if (navigator.onLine) { el.setAttribute('data-st','sent'); say(t, 'أُرسل', 'Sent'); say(s, 'أُرسل الآن.', 'Sent now.'); return; }
      el.setAttribute('data-st','held'); say(t, 'محفوظ · بلا شبكة', 'Kept · offline');
      say(s, 'لا شبكة. سيُرسل تلقائيًا عند عودتها.', 'No connection. It will send by itself when the line returns.');
      var back = function(){ if (el.getAttribute('data-st') === 'held') { el.setAttribute('data-st','sent'); say(t, 'أُرسل', 'Sent'); say(s, 'عادت الشبكة وأُرسل.', 'The line returned and it sent.'); } window.removeEventListener('online', back); };
      window.addEventListener('online', back);
      later(back, 3200);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-permit', cat: 'btn', accent: 'plum', form: 'frame',
  ar: 'زر يطلب إذنًا ثم يتغيّر', en: 'A button that asks permission and then changes',
  ar_note: 'الضغط يطلب الإذن، وبين الطلب والجواب يقف الزر في حالة انتظار، ثم يصير زرًا آخر إن مُنح الإذن. لا يبقى نصّه يقول شيئًا لم يعد صحيحًا.',
  en_note: 'Pressing asks for permission; between the ask and the answer the button waits, and if permission is granted it becomes a different button. Its label never keeps saying something that is no longer true.',
  tags: 'permission request waiting granted state',
  keys_ar: 'Enter يطلب الإذن، والنتيجة تُعلن.',
  keys_en: 'Enter asks for permission, and the result is announced.',
  build: function(stage){
    var el = mk('<div class="dpm"><button class="dpm-b" type="button"><span class="dpm-t"></span></button><span class="dpm-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dpm-b'), t = q(el,'.dpm-t'), s = q(el,'.dpm-s');
    say(t, 'اسمح بالإشعارات', 'Allow notifications');
    on(b,'click',function(){
      if (el.getAttribute('data-st')) return;
      el.setAttribute('data-st','wait'); say(t, 'بانتظار الإذن…', 'Waiting for permission…'); say(s, 'بانتظار جوابك.', 'Waiting for your answer.');
      later(function(){
        el.setAttribute('data-st','granted'); say(t, 'الإشعارات مسموحة', 'Notifications are on');
        say(s, 'مُنح الإذن. غيّر رأيك من الإعدادات.', 'Permission granted. You can change your mind in settings.');
      }, 1600);
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-follow', cat: 'btn', accent: 'olive', form: 'pill',
  ar: 'زر يعدّ من انضمّ بعدك', en: 'A button that counts who joined after you',
  ar_note: 'الضغط يضيفك فيزيد العدد، والضغط الثاني يخرجك فينقص، ويبقى الزر يقول أي الحالين أنت فيها بلا كلمة زائدة.',
  en_note: 'Pressing adds you and the count rises; pressing again takes you out and it falls, and the button keeps saying which of the two you are in without an extra word.',
  tags: 'follow join count toggle member',
  keys_ar: 'Enter يتابع أو يلغي، والعدد يُعلن.',
  keys_en: 'Enter follows or unfollows, and the count is announced.',
  build: function(stage){
    var el = mk('<div class="dfl"><button class="dfl-b" type="button"><span class="dfl-t"></span><span class="dfl-c"></span></button><span class="dfl-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.dfl-b'), t = q(el,'.dfl-t'), c = q(el,'.dfl-c'), s = q(el,'.dfl-s'), n = 128, inIt = false;
    function paint(){
      if (inIt) { say(t, 'تتابع', 'Following'); } else { say(t, 'تابع', 'Follow'); }
      say(c, String(n), String(n));
      el.setAttribute('data-in', inIt ? '1' : '0');
    }
    paint();
    on(b,'click',function(){
      inIt = !inIt; n += inIt ? 1 : -1; paint();
      say(s, inIt ? 'صرت تتابع. ' + n + ' متابعًا.' : 'لم تعد تتابع. ' + n + ' متابعًا.', inIt ? 'You follow now. ' + n + ' followers.' : 'You no longer follow. ' + n + ' followers.');
    });
    stage.appendChild(el);
  }
});

piece({
  id: 'btn-download', cat: 'btn', accent: 'teal', form: 'round',
  ar: 'زر يتحوّل إلى شريط تنزيل', en: 'A button that turns into a download bar',
  ar_note: 'الضغط يبدأ التنزيل في الزر نفسه، ويصير الإلغاء متاحًا في منتصف الطريق. الزر لا يختفي ولا يفتح لوحة أخرى ليقول إنه يعمل.',
  en_note: 'Pressing starts the download inside the button, and cancel becomes available halfway. The button does not vanish and does not open another panel to say it is working.',
  tags: 'download progress cancel file bar',
  keys_ar: 'Enter يبدأ، و Escape يلغي.',
  keys_en: 'Enter starts, and Escape cancels.',
  build: function(stage){
    var el = mk('<div class="ddl"><button class="ddl-b" type="button"><span class="ddl-f" aria-hidden="true"></span><span class="ddl-t"></span></button><span class="ddl-s" role="status" aria-live="polite"></span></div>');
    var b = q(el,'.ddl-b'), f = q(el,'.ddl-f'), t = q(el,'.ddl-t'), s = q(el,'.ddl-s'), iv = null, p = 0;
    say(t, 'نزّل الملف', 'Download the file');
    function stop(msg){ if (iv) { clearInterval(iv); iv = null; } el.removeAttribute('data-run'); f.style.width = '0%'; }
    on(b,'click',function(){
      if (iv) { stop(); el.setAttribute('data-cancel','1'); say(t, 'أُلغي · أعد المحاولة', 'Cancelled · try again'); say(s, 'أُلغي التنزيل عند ' + ar(p) + '٪.', 'Cancelled at ' + p + '% of the way.'); return; }
      p = 0; el.setAttribute('data-run','1'); el.removeAttribute('data-cancel'); say(t, 'إلغاء', 'Cancel');
      iv = setInterval(function(){
        p += 7; f.style.width = Math.min(100, p) + '%';
        if (p >= 100) { stop(); el.setAttribute('data-done','1'); say(t, 'نُزّل', 'Downloaded'); say(s, 'نُزّل الملف، ٢٫٤ ميغابايت.', 'The file was downloaded, 2.4 megabytes.'); }
      }, 160);
    });
    stage.appendChild(el);
  }
});
})();
