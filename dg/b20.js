/* Toggles, fourth batch: the last five, completing the category at 22. */
(function(){
'use strict';
var D = window.DGK, mk = D.mk, q = D.q, on = D.on, say = D.say, later = D.later, TA = D.TA, T = D.T;
var P = window.DGP;
function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
function piece(o){ P.push(o); }

piece({
  id: 'toggle-audit', cat: 'toggle', accent: 'graphite', form: 'square',
  ar: 'مفتاح يذكر من غيّره ومتى', en: 'A switch that remembers who changed it',
  ar_note: 'تحت المفتاح سطر يقول من قلبه وآخر مرة. في فريق، الحالة بلا تاريخها نصف معلومة.',
  en_note: 'A line under the switch says who flipped it and when. On a team, a state without its history is half the information.',
  tags: 'audit who when history changed by',
  keys_ar: 'Enter يقلب ويحدّث السطر باسمك.',
  keys_en: 'Enter flips it and updates the line with your name.',
  build: function(stage){
    var el = mk('<div class="dat"><div class="dat-row"><span class="dat-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('المشاركة الخارجية', 'External sharing') + '"><span class="dat-k"></span></span><span class="dat-l">' + T('المشاركة الخارجية', 'External sharing') + '</span></div><p class="dat-h2"></p><span class="dat-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dat-h'), line = q(el,'.dat-h2'), s = q(el,'.dat-s'), on1 = true;
    function stamp(){ var d = new Date(); var hh = d.getHours(), mm = d.getMinutes(); return (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm; }
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    say(line, 'غيّرها سارة أمس ١٦:٤٠', 'Sarah changed it yesterday at 16:40');
    paint();
    function flip(){
      on1 = !on1; paint();
      say(line, 'غيّرتها أنت الآن ' + stamp(), 'You changed it just now at ' + stamp());
      say(s, on1 ? 'فُتحت المشاركة، والتاريخ تحدّث.' : 'أُغلقت المشاركة، والتاريخ تحدّث.', on1 ? 'Sharing is on and the line was updated.' : 'Sharing is off and the line was updated.');
    }
    on(h,'click',flip);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-shortcut', cat: 'toggle', accent: 'teal', form: 'frame',
  ar: 'مفتاح يعلن اختصاره', en: 'A switch that announces its shortcut',
  ar_note: 'المفتاح يحمل حروف اختصاره، ويعمل بها من أي مكان في الصفحة. من يقلبه عشرين مرة في اليوم لا يريد أن يمسك الفأرة.',
  en_note: 'The switch carries its own key chord and answers to it from anywhere on the page. Someone flipping it twenty times a day does not want the mouse.',
  tags: 'shortcut keyboard chord switch key',
  keys_ar: 'Shift + N يقلبه من أي مكان.',
  keys_en: 'Shift + N flips it from anywhere.',
  build: function(stage){
    var el = mk('<div class="dks"><div class="dks-row"><span class="dks-h" role="switch" aria-checked="false" tabindex="0" aria-label="' + TA('الوضع الليلي', 'Dark mode') + '"><span class="dks-k"></span></span><span class="dks-l">' + T('الوضع الليلي', 'Dark mode') + '</span><kbd class="dks-kb" dir="ltr">Shift N</kbd></div><span class="dks-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dks-h'), kb = q(el,'.dks-kb'), s = q(el,'.dks-s'), on1 = false;
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    paint();
    function flip(){ on1 = !on1; paint(); say(s, on1 ? 'فُتح بالاختصار.' : 'أُغلق بالاختصار.', on1 ? 'Opened with the shortcut.' : 'Closed with the shortcut.'); }
    on(h,'click',function(){ on1 = !on1; paint(); say(s, on1 ? 'فُتح.' : 'أُغلق.', on1 ? 'On.' : 'Off.'); });
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on1 = !on1; paint(); } });
    on(document,'keydown',function(e){ if (e.shiftKey && (e.key === 'N' || e.key === 'n')) { var r = el.getBoundingClientRect(); if (r.width) { e.preventDefault(); flip(); kb.setAttribute('data-lit','1'); later(function(){ kb.removeAttribute('data-lit'); }, 400); } } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-shared', cat: 'toggle', accent: 'olive', form: 'frame',
  ar: 'مفتاح يقول كم شخصًا يشاركك إعداده',
  en: 'A switch that says how many others share the setting',
  ar_note: 'المفتاح لا يخصّك وحدك: تحته عدد من يسري عليهم الإعداد معك. تغييره يذكر العدد الذي سيتغيّر له، ثم يقول كم صار عليه.',
  en_note: 'The switch is not yours alone: under it sits the count of who the setting applies to with you. Changing it names how many others change with it, then says where it landed.',
  tags: 'shared setting count others team switch announcement',
  keys_ar: 'المسافة أو Enter تقلب المفتاح وتعلن العدد.',
  keys_en: 'Space or Enter flips it and announces the count.',
  build: function(stage){
    var OTHERS = 4;
    var el = mk('<div class="tsh"><label class="tsh-l"><input class="tsh-i" type="checkbox" checked><span class="tsh-t"><i class="tsh-k"></i></span></label>' +
      '<div class="tsh-x"><b class="tsh-n">' + T('الوضع الليلي', 'Night mode') + '</b><span class="tsh-c"></span></div>' +
      '<span class="tsh-s" role="status" aria-live="polite"></span></div>');
    var i = q(el, '.tsh-i'), c = q(el, '.tsh-c'), s = q(el, '.tsh-s');
    function paint(first){
      var on_ = i.checked;
      el.setAttribute('data-on', on_ ? '1' : '0');
      say(c, on_ ? 'مفتوح لك و' + ar(OTHERS) + ' آخرين' : 'مغلق لك و' + ar(OTHERS) + ' آخرين', on_ ? 'On for you and ' + OTHERS + ' others' : 'Off for you and ' + OTHERS + ' others');
      if (first) say(s, 'يشاركك الإعداد ' + ar(OTHERS) + '.', OTHERS + ' others share this setting.');
      else say(s, on_ ? 'صار مفتوحًا لك وللأربعة معك.' : 'صار مغلقًا لك وللأربعة معك.', on_ ? 'Now on for you and ' + OTHERS + ' others.' : 'Now off for you and ' + OTHERS + ' others.');
    }
    on(i, 'change', function(){ paint(false); });
    paint(true);
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-reveal', cat: 'toggle', accent: 'olive', form: 'square',
  ar: 'مفتاح يكشف ما تحته', en: 'A switch that reveals what sits under it',
  ar_note: 'المفتاح المفتوح يفتح معه تفاصيله، والمغلق يطويها. الحالة والتوابع في مكان واحد بلا صفحة أخرى.',
  en_note: 'An open switch opens its own details with it, and a closed one folds them away. State and its dependents in one place, with no second page.',
  tags: 'reveal children details progressive expand',
  keys_ar: 'Enter يفتح المفتاح وتفاصيله معًا.',
  keys_en: 'Enter opens the switch and its details together.',
  build: function(stage){
    var el = mk('<div class="drv2"><div class="drv2-row"><span class="drv2-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('التقارير الأسبوعية', 'Weekly reports') + '"><span class="drv2-k"></span></span><span class="drv2-l">' + T('التقارير الأسبوعية', 'Weekly reports') + '</span></div><div class="drv2-b"><label class="drv2-o"><input type="radio" name="drv2" checked>' + T(' صباح الاثنين', ' Monday morning') + '</label><label class="drv2-o"><input type="radio" name="drv2">' + T(' صباح الخميس', ' Thursday morning') + '</label></div><span class="drv2-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.drv2-h'), b = q(el,'.drv2-b'), s = q(el,'.drv2-s'), on1 = true;
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    paint();
    function flip(){ on1 = !on1; paint(); say(s, on1 ? 'فُتحت التقارير وظهر خياراها.' : 'أُغلقت التقارير وطُويت خياراها.', on1 ? 'Reports are on and their two choices appeared.' : 'Reports are off and their choices folded away.'); }
    on(h,'click',flip);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    stage.appendChild(el);
  }
});

piece({
  id: 'toggle-warning', cat: 'toggle', accent: 'vermilion', form: 'bare',
  ar: 'مفتاح يعرض تحذيره وهو مفتوح', en: 'A switch that shows its warning while it is on',
  ar_note: 'التحذير لا يظهر قبل القلب ولا بعده، بل يبقى ما دام المفتاح مفتوحًا. الخطر المستمر يحتاج تذكيرًا مستمرًا.',
  en_note: 'The warning does not appear before the flip or after it; it stays for as long as the switch is on. A lasting risk needs a lasting reminder.',
  tags: 'warning banner persistent risk on',
  keys_ar: 'Enter يقلب، والتحذير يبقى ما دام مفتوحًا.',
  keys_en: 'Enter flips it, and the warning stays while it is on.',
  build: function(stage){
    var el = mk('<div class="dwn"><div class="dwn-row"><span class="dwn-h" role="switch" aria-checked="true" tabindex="0" aria-label="' + TA('الوصول من أي شبكة', 'Access from any network') + '"><span class="dwn-k"></span></span><span class="dwn-l">' + T('الوصول من أي شبكة', 'Access from any network') + '</span></div><p class="dwn-w">' + T('مفتوح لأي شبكة. أغلقه إن لم تكن في مكان موثوق.', 'Open to any network. Close it unless you are somewhere trusted.') + '</p><span class="dwn-s" role="status" aria-live="polite"></span></div>');
    var h = q(el,'.dwn-h'), w = q(el,'.dwn-w'), s = q(el,'.dwn-s'), on1 = true;
    function paint(){ h.setAttribute('aria-checked', on1 ? 'true' : 'false'); el.setAttribute('data-on', on1 ? '1' : '0'); }
    paint();
    function flip(){ on1 = !on1; paint(); say(s, on1 ? 'فُتح الوصول، والتحذير ظاهر.' : 'أُغلق الوصول، وذهب التحذير.', on1 ? 'Access is open and the warning is showing.' : 'Access is closed and the warning is gone.'); }
    on(h,'click',flip);
    on(h,'keydown',function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    stage.appendChild(el);
  }
});
})();
