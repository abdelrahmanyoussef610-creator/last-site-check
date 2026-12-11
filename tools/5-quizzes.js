/* Lesson quizzes: a quiz per lesson, then a second quiz built from the points you missed.
   Everything runs in the page: the question bank is a local data file, there is no server
   call, no AI call, no storage and no account. */
(function(){
  'use strict';

  var L = window.LSC || {};
  var t = L.t || function(ar){ return ar; };
  var onLang = L.onLang || function(){};
  var BANK = window.QUIZ_BANK || { subjects: [] };

  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id){ return document.getElementById(id); }
  function rnd(n){ return Math.floor(Math.random() * n); }
  function shuffle(a){
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function num(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];

  /* ---------- the bank ---------- */
  var LESSONS = {};
  var SUBJECTS = BANK.subjects || [];
  SUBJECTS.forEach(function(s){
    s.lessons = s.lessons || [];
    s.quizLessons = 0;
    s.lessons.forEach(function(l){
      var qs = [];
      (l.qs || []).forEach(function(row, i){
        qs.push({ id: l.id + '/' + i, p: row[0], q: row[1], o: row[2], a: row[3], w: row[4] || '', lessonId: l.id });
      });
      l.qs = qs;
      if (qs.length) s.quizLessons++;
      LESSONS[l.id] = l;
    });
  });

  var state = {
    view: 'subjects',
    subjectId: null,
    lessonId: null,
    size: 8,
    quiz: null,
    idx: 0,
    picked: null,
    answers: [],
    asked: {},
    result: null
  };

  function subject(){ return SUBJECTS.filter(function(s){ return s.id === state.subjectId; })[0] || null; }
  function lesson(){ return state.lessonId ? LESSONS[state.lessonId] : null; }
  function askedSet(lid){
    if (!state.asked[lid]) state.asked[lid] = {};
    return state.asked[lid];
  }
  function pointLabel(l, p){
    if (l.points && l.points[p]) return l.points[p];
    return p;
  }

  /* ---------- picking questions ---------- */
  /* spread a quiz across the lesson's points: one from each point first, then a second,
     then a third, so a short bank still gives a varied quiz */
  function spread(pool, n){
    var byPoint = {};
    pool.forEach(function(q){ (byPoint[q.p] = byPoint[q.p] || []).push(q); });
    var points = shuffle(Object.keys(byPoint));
    points.forEach(function(p){ byPoint[p] = shuffle(byPoint[p]); });
    var out = [], cap = 1, guard = 0;
    while (out.length < n && guard++ < 200) {
      var added = false;
      for (var i = 0; i < points.length && out.length < n; i++) {
        var list = byPoint[points[i]];
        var taken = out.filter(function(q){ return q.p === points[i]; }).length;
        if (list.length && taken < cap) { out.push(list.shift()); added = true; }
      }
      if (!added) {
        if (cap >= 6) break;
        cap++;
      }
    }
    return shuffle(out).slice(0, n);
  }

  function firstQuiz(l, n){
    var asked = askedSet(l.id);
    var fresh = l.qs.filter(function(q){ return !asked[q.id]; });
    if (fresh.length < n) { state.asked[l.id] = {}; fresh = l.qs.slice(); }
    return spread(fresh, Math.min(n, fresh.length));
  }

  /* how long the missed-points quiz can be without breaking the three-quarters rule */
  function missedLength(l, n){
    var asked = askedSet(l.id);
    var wrong = (state.result && state.result.wrongPoints) || {};
    var fresh = l.qs.filter(function(q){ return !asked[q.id]; });
    var on = fresh.filter(function(q){ return wrong[q.p]; }).length;
    var gen = fresh.length - on;
    var len = Math.min(n, fresh.length);
    for (; len >= 3; len--) {
      var needOn = Math.ceil(len * 0.75);
      if (on >= needOn && gen >= len - needOn) return len;
    }
    return Math.min(n, fresh.length);
  }

  /* three quarters on the missed points, one quarter general, never a question already asked.
     If the fresh questions on those points cannot fill three quarters, the quiz gets shorter
     rather than breaking the ratio. */
  function missedQuiz(l, n){
    var asked = askedSet(l.id);
    var wrong = (state.result && state.result.wrongPoints) || {};
    var fresh = l.qs.filter(function(q){ return !asked[q.id]; });
    var on = fresh.filter(function(q){ return wrong[q.p]; });
    var gen = fresh.filter(function(q){ return !wrong[q.p]; });
    var len = missedLength(l, n), needOn = 0, needGen = 0, ok = false;
    for (var probe = len; probe >= 3; probe--) {
      needOn = Math.ceil(probe * 0.75);
      needGen = probe - needOn;
      if (on.length >= needOn && gen.length >= needGen) { len = probe; ok = true; break; }
    }
    if (!ok) {
      needOn = Math.min(on.length, Math.ceil(len * 0.75));
      needGen = len - needOn;
    }
    if (len < 3) return [];
    var picked = shuffle(on).slice(0, needOn).concat(shuffle(gen).slice(0, needGen));
    if (picked.length < len) {
      var rest = fresh.filter(function(q){ return picked.indexOf(q) < 0; });
      picked = picked.concat(shuffle(rest).slice(0, len - picked.length));
    }
    return shuffle(picked);
  }

  function markAsked(quiz){
    quiz.forEach(function(q){ askedSet(q.lessonId)[q.id] = true; });
  }

  /* ---------- views ---------- */
  function head(title, sub, backTo){
    var h = '<div class="qhead">';
    if (backTo) h += '<button class="btn btn-ghost btn-sm" type="button" data-act="' + backTo + '">' + esc(t('رجوع', 'Back')) + '</button>';
    h += '<div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="qsub">' + esc(sub) + '</div>' : '') + '</div>';
    h += '</div>';
    return h;
  }

  function renderSubjects(){
    var h = head(t('اختار المادة', 'Pick a subject'), t('كل مادة فيها دروسها، وكل درس فيه كويزه.', 'Each subject holds its lessons, and each lesson has its quiz.'));
    h += '<div class="qgrid">';
    SUBJECTS.forEach(function(s){
      var total = s.lessons.reduce(function(a, l){ return a + l.qs.length; }, 0);
      h += '<button class="qcard" type="button" data-sub="' + esc(s.id) + '">' +
           '<b>' + esc(t(s.ar, s.en || s.ar)) + '</b>' +
           '<small>' + esc(t(num(s.quizLessons) + ' دروس فيها كويز', s.quizLessons + ' lessons with a quiz')) + ' · ' +
           esc(t(num(total) + ' سؤال', total + ' questions')) + '</small></button>';
    });
    h += '</div>';
    if (!SUBJECTS.length) h += '<p class="qempty">' + esc(t('الأسئلة لسه ما وصلتش.', 'The questions are not here yet.')) + '</p>';
    return h;
  }

  function renderLessons(){
    var s = subject();
    if (!s) return renderSubjects();
    var h = head(t(s.ar, s.en || s.ar), t('اختار الدرس', 'Pick a lesson'), 'subjects');
    h += '<div class="qlessons">';
    s.lessons.forEach(function(l){
      var n = l.qs.length;
      h += '<button class="qlesson" type="button" data-lesson="' + esc(l.id) + '"' + (n ? '' : ' disabled') + '>' +
           '<span class="qtxt"><b>' + esc(t(l.ar, l.en || l.ar)) + '</b>' +
           '<small>' + esc(n ? t(num(n) + ' سؤال جاهز', n + ' questions ready') : t('لسه من غير أسئلة', 'No questions yet')) + '</small></span>' +
           (n ? '<span class="qgo">' + esc(t('ابدأ', 'Start')) + '</span>' : '') + '</button>';
    });
    h += '</div>';
    return h;
  }

  function renderSize(){
    var l = lesson();
    if (!l) return renderLessons();
    var h = head(t('اختار عدد الأسئلة', 'How many questions?'), t(l.ar, l.en || l.ar), 'lessons');
    h += '<div class="qask"><p>' + esc(t('الدرس ده فيه ' + num(l.qs.length) + ' سؤال. تختار كام؟', 'This lesson has ' + l.qs.length + ' questions. How many do you want?')) + '</p>' +
         '<div class="qnav">';
    [5, 8, 10].forEach(function(n){
      var has = l.qs.length >= n;
      h += '<button class="btn ' + (has ? 'btn-gold' : 'btn-ghost') + '" type="button" data-size="' + n + '"' + (has ? '' : ' disabled') + '>' +
           esc(t(num(n) + ' أسئلة', n + ' questions')) + '</button>';
    });
    h += '</div></div>';
    return h;
  }

  function renderQuiz(){
    var l = lesson(), q = state.quiz[state.idx];
    var pct = Math.round((state.idx / state.quiz.length) * 100);
    var h = '<div class="qhead"><div><h2>' + esc(t(l.ar, l.en || l.ar)) + '</h2>' +
            '<div class="qsub">' + esc(t('سؤال ' + num(state.idx + 1) + ' من ' + num(state.quiz.length), 'Question ' + (state.idx + 1) + ' of ' + state.quiz.length)) + '</div></div></div>';
    h += '<div class="qbar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    h += '<p class="qq">' + esc(q.q) + '</p>';
    h += '<div class="qopts" role="group">';
    q.o.forEach(function(opt, i){
      h += '<button class="qopt" type="button" data-opt="' + i + '" aria-pressed="' + (state.picked === i) + '">' +
           '<span class="qk">' + esc(LETTERS[i] || String(i + 1)) + '</span>' +
           '<span>' + esc(opt) + '</span></button>';
    });
    h += '</div>';
    var last = state.idx === state.quiz.length - 1;
    h += '<div class="qnav"><button class="btn btn-gold" type="button" data-act="next"' + (state.picked === null ? ' disabled' : '') + '>' +
         esc(last ? t('خلص', 'Finish') : t('التالي', 'Next')) + '</button>' +
         '<button class="btn btn-ghost btn-sm" type="button" data-act="lessons">' + esc(t('اقفل الكويز', 'Leave the quiz')) + '</button></div>';
    return h;
  }

  function renderResult(){
    var l = lesson(), r = state.result;
    var h = head(t(l.ar, l.en || l.ar), t('نتيجة الكويز', 'Your result'), 'lessons');
    h += '<div class="qscore"><b>' + esc(num(r.correct)) + '</b><span>' + esc(t('من ' + num(r.total), 'out of ' + r.total)) + '</span></div>';
    var msg;
    if (r.correct === r.total) msg = t('كله صح. مفيش نقطة غلطت فيها.', 'All correct. Nothing missed.');
    else if (r.correct >= Math.ceil(r.total * 0.75)) msg = t('كويس. غلطت في ' + num(r.wrong.length) + ' بس، والنقط تحت.', 'Good. You missed ' + r.wrong.length + ', the points are below.');
    else msg = t('محتاج مراجعة على النقط اللي تحت.', 'These points need a review.');
    h += '<p class="qmsg">' + esc(msg) + '</p>';

    if (r.wrong.length) {
      var pts = [];
      r.wrong.forEach(function(q){ if (pts.indexOf(q.p) < 0) pts.push(q.p); });
      h += '<ul class="qpoints">';
      pts.forEach(function(p){ h += '<li>' + esc(pointLabel(l, p)) + '</li>'; });
      h += '</ul>';
      h += '<ul class="qres">';
      r.wrong.forEach(function(q){
        h += '<li><p class="qrq">' + esc(q.q) + '</p>' +
             '<p class="qra"><span class="bad">' + esc(t('إجابتك: ', 'You: ')) + '</span>' + esc(q.o[q.picked]) + ' · ' +
             '<span class="good">' + esc(t('الصح: ', 'Right: ')) + '</span>' + esc(q.o[q.a]) + '</p>' +
             (q.w ? '<p class="qrw">' + esc(q.w) + '</p>' : '') + '</li>';
      });
      h += '</ul>';
    }

    h += '<div class="qnav">' +
         '<button class="btn btn-gold" type="button" data-act="again">' + esc(t('كويز جديد', 'New quiz')) + '</button>' +
         '<button class="btn btn-ghost" type="button" data-act="lessons">' + esc(t('اختار', 'Choose')) + '</button>' +
         '<button class="btn btn-ghost" type="button" data-act="subjects">' + esc(t('رجوع', 'Back')) + '</button>' +
         '</div>';
    return h;
  }

  function renderAsk(){
    var l = lesson(), r = state.result;
    var h = head(t('كويز جديد', 'New quiz'), t(l.ar, l.en || l.ar), 'result');
    h += '<div class="qask"><p>' + esc(t('عموماً على كله ولا على النقط اللي غلطت فيها بس؟', 'General on everything, or only on the points you missed?')) + '</p><div class="qnav">';
    h += '<button class="btn btn-gold" type="button" data-act="general">' + esc(t('عموماً على كله', 'Everything')) + '</button>';
    var canMissed = r && r.wrongPoints && Object.keys(r.wrongPoints).length > 0;
    var len = canMissed ? missedLength(l, state.size) : 0;
    var label = t('على النقط اللي غلطت فيها بس', 'Only the points I missed');
    if (canMissed && len) label += ' (' + t(num(len) + ' أسئلة', len + ' questions') + ')';
    h += '<button class="btn btn-ghost" type="button" data-act="missed"' + (canMissed ? '' : ' disabled') + '>' + esc(label) + '</button>';
    h += '</div></div>';
    return h;
  }

  function render(){
    var el = $('app');
    if (!el) return;
    var html;
    if (state.view === 'lessons') html = renderLessons();
    else if (state.view === 'size') html = renderSize();
    else if (state.view === 'quiz') html = renderQuiz();
    else if (state.view === 'result') html = renderResult();
    else if (state.view === 'ask') html = renderAsk();
    else html = renderSubjects();
    el.innerHTML = html;
    var opts = el.querySelector('.qopts');
    if (opts) opts.setAttribute('aria-label', t('الاختيارات', 'Options'));
  }

  /* ---------- starting and finishing a quiz ---------- */
  function startQuiz(list){
    if (!list || !list.length) return;
    state.quiz = list;
    state.idx = 0;
    state.picked = null;
    state.answers = [];
    state.view = 'quiz';
    markAsked(list);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function answerAndNext(){
    state.answers.push(state.picked);
    state.picked = null;
    if (state.idx + 1 < state.quiz.length) { state.idx++; render(); return; }
    finish();
  }

  function finish(){
    var wrong = [], wrongPoints = {}, correct = 0;
    state.quiz.forEach(function(q, i){
      q.picked = state.answers[i];
      if (q.picked === q.a) correct++;
      else { wrong.push(q); wrongPoints[q.p] = true; }
    });
    state.result = { correct: correct, total: state.quiz.length, wrong: wrong, wrongPoints: wrongPoints };
    state.view = 'result';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- events ---------- */
  function onClick(ev){
    var el = ev.target.closest ? ev.target.closest('[data-sub],[data-lesson],[data-size],[data-opt],[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (el.hasAttribute('data-sub')) {
      state.subjectId = el.getAttribute('data-sub');
      state.lessonId = null;
      state.view = 'lessons';
      render(); return;
    }
    if (el.hasAttribute('data-lesson')) {
      state.lessonId = el.getAttribute('data-lesson');
      state.result = null;
      state.view = 'size';
      render(); return;
    }
    if (el.hasAttribute('data-size')) {
      state.size = parseInt(el.getAttribute('data-size'), 10);
      startQuiz(firstQuiz(lesson(), state.size));
      return;
    }
    if (el.hasAttribute('data-opt')) {
      state.picked = parseInt(el.getAttribute('data-opt'), 10);
      var opts = el.parentNode.querySelectorAll('.qopt');
      for (var i = 0; i < opts.length; i++) opts[i].setAttribute('aria-pressed', String(opts[i] === el));
      var next = document.querySelector('[data-act="next"]');
      if (next) next.disabled = false;
      return;
    }
    if (act === 'next') { if (state.picked !== null) answerAndNext(); return; }
    if (act === 'subjects') { state.view = 'subjects'; state.lessonId = null; state.result = null; render(); return; }
    if (act === 'lessons') { state.view = 'lessons'; state.result = null; render(); return; }
    if (act === 'result') { state.view = 'result'; render(); return; }
    if (act === 'again') { state.view = 'ask'; render(); return; }
    if (act === 'general') { startQuiz(firstQuiz(lesson(), state.size)); return; }
    if (act === 'missed') {
      var list = missedQuiz(lesson(), state.size);
      if (!list.length) {
        var box = document.querySelector('.qask');
        if (box) box.insertAdjacentHTML('beforeend', '<p class="qmsg">' + esc(t('مفيش أسئلة جديدة كفاية على النقط دي. خد كويز عام على الدرس.', 'There are no new questions left on those points. Take a general quiz on the lesson instead.')) + '</p>');
        return;
      }
      startQuiz(list);
      return;
    }
  }

  function boot(){
    var el = $('app');
    if (!el) return;
    el.addEventListener('click', onClick);
    onLang(function(){ render(); });
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* the node test drives the picking functions directly */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      state: state, firstQuiz: firstQuiz, missedQuiz: missedQuiz, missedLength: missedLength, spread: spread,
      markAsked: markAsked, askedSet: askedSet, lessons: LESSONS, subjects: SUBJECTS
    };
  }
})();
