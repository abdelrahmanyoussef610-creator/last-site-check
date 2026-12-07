/* The designs gallery. One card per piece, built once and kept in the page;
   the piece itself is written into the card only when the card comes near the
   screen, and taken out again when it is far away. */
(function(){
'use strict';
var K = window.DGK, CATS = window.DG_CATS || [], ALL = window.DG_PIECES || [];
var grid = document.getElementById('dg-grid'), chips = document.getElementById('dg-chips'),
    search = document.getElementById('dg-search'), countEl = document.getElementById('dg-count'),
    emptyEl = document.getElementById('dg-empty'), bar = document.getElementById('dg-bar'),
    hdr = document.querySelector('.hdr');
if (!K || !grid || !ALL.length) return;

var MOUNT_ALL = /[?&]mount=all/.test(location.search);
var MAXMOUNT = MOUNT_ALL ? 999 : 34, cards = [], byId = {}, mounted = [], queue = [], draining = false, cat = 'all';

function norm(s){
  return String(s).toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
}
var catMap = {}, catAt = {};
CATS.forEach(function(c, i){ catMap[c[0]] = c; catAt[c[0]] = i; });
ALL = ALL.slice().sort(function(a, b){
  var d = (catAt[a.cat] == null ? 99 : catAt[a.cat]) - (catAt[b.cat] == null ? 99 : catAt[b.cat]);
  return d;
});

/* ---- cards ------------------------------------------------------------- */
var frag = document.createDocumentFragment();
ALL.forEach(function(p, n){
  var c = catMap[p.cat] || ['', '', ''];
  var card = K.mk('<article class="dg-card" data-id="' + p.id + '" data-cat="' + p.cat + '" data-s="' + (c[3] || 'ink') + '" data-a="' + (p.accent || 'graphite') + '" data-f="' + (p.form || 'frame') + '">' +
    '<div class="dg-stage"><span class="dg-hold" aria-hidden="true"></span></div>' +
    '<div class="dg-meta">' +
      '<span class="dg-idx">' + ('00' + (n + 1)).slice(-3) + '</span>' +
      '<span class="dg-name">' + K.T(p.ar, p.en) + '</span>' +
      '<span class="dg-cat">' + K.T(c[1], c[2]) + '</span>' +
      '<button class="dg-more" type="button" aria-expanded="false" aria-label="details">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 10.6v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7.7" r="1" fill="currentColor"/></svg>' +
      '</button>' +
    '</div>' +
    '<div class="dg-detail">' +
      '<p class="dg-note">' + K.T(p.ar_note, p.en_note) + '</p>' +
      (p.keys_ar ? '<p class="dg-keys"><span class="dg-keys-k">' + K.T('لوحة المفاتيح', 'Keyboard') + '</span>' +
        K.T(p.keys_ar, p.keys_en) + '</p>' : '') +
    '</div>' +
  '</article>');
  card._hay = norm(p.ar + ' ' + p.en + ' ' + p.ar_note + ' ' + p.en_note + ' ' + (p.tags || '') + ' ' + c[1] + ' ' + c[2]);
  cards.push(card);
  byId[p.id] = p;
  frag.appendChild(card);
});
grid.appendChild(frag);
if (MOUNT_ALL) cards.forEach(function(c){ c.classList.add('is-live'); mount(c); });

/* ---- chips ------------------------------------------------------------- */
(function(){
  var counts = {};
  ALL.forEach(function(p){ counts[p.cat] = (counts[p.cat] || 0) + 1; });
  var html = '<button class="dg-chip" type="button" data-cat="all" aria-pressed="true">' +
             K.T('الكل', 'All') + '<b>' + ALL.length + '</b></button>';
  CATS.forEach(function(c){
    if (!counts[c[0]]) return;
    html += '<button class="dg-chip" type="button" data-cat="' + c[0] + '" aria-pressed="false">' +
            K.T(c[1], c[2]) + '<b>' + counts[c[0]] + '</b></button>';
  });
  chips.innerHTML = html;
  chips.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('.dg-chip') : null;
    if (!b) return;
    cat = b.getAttribute('data-cat');
    var all = chips.querySelectorAll('.dg-chip');
    for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', all[i] === b ? 'true' : 'false');
    reset();
    apply();
  });
})();

/* ---- mount and release ------------------------------------------------- */
function mount(card){
  if (card.getAttribute('data-mounted') === '1' || card.hidden) return;
  var p = byId[card.getAttribute('data-id')];
  if (!p) return;
  var stage = card.querySelector('.dg-stage');
  card.setAttribute('data-mounted', '1');
  stage.innerHTML = '';
  stage.classList.add('dg-on');
  K.begin();
  try { p.build(stage); }
  catch(err){ stage.innerHTML = '<p class="dg-fail">' + K.T('هذا التصميم لا يعمل في هذا المتصفح.', 'This piece cannot run in this browser.') + '</p>'; }
  card._bag = K.end();
  mounted.push(card);
  trim();
}
function unmount(card){
  if (card.getAttribute('data-mounted') !== '1') return;
  var bag = card._bag || [], i;
  for (i = 0; i < bag.length; i++){ try { bag[i](); } catch(err){} }
  var stage = card.querySelector('.dg-stage');
  stage.innerHTML = '<span class="dg-hold" aria-hidden="true"></span>';
  stage.classList.remove('dg-on');
  card.removeAttribute('data-mounted');
  card._bag = null;
  var at = mounted.indexOf(card);
  if (at >= 0) mounted.splice(at, 1);
}
function trim(){
  var guard = 0;
  while (mounted.length > MAXMOUNT && guard++ < 80){
    var victim = null;
    for (var i = 0; i < mounted.length; i++){
      if (!mounted[i].classList.contains('is-live')){ victim = mounted[i]; break; }
    }
    if (!victim) break;
    unmount(victim);
  }
}
function drain(deadline){
  draining = false;
  var t0 = performance.now(), done = 0;
  while (queue.length && done < 3){
    var c = queue.shift();
    if (!c.hidden){ mount(c); done++; }
    var spent = performance.now() - t0;
    if (spent > 8 || (deadline && deadline.timeRemaining && deadline.timeRemaining() < 3)) break;
  }
  if (queue.length) schedule();
}
/* A card that reaches the viewport is mounted right away rather than waiting for
   an idle slot: at three or four pieces a frame that costs a few milliseconds,
   and it is the difference between a card arriving and a card arriving late. */
function mountNow(card){
  var at = queue.indexOf(card);
  if (at >= 0) queue.splice(at, 1);
  if (!card.hidden && card.getAttribute('data-mounted') !== '1') mount(card);
}
function schedule(){
  if (draining) return;
  draining = true;
  if (window.requestIdleCallback) requestIdleCallback(drain, {timeout: 400});
  else setTimeout(function(){ drain(null); }, 30);
}
function prime(){
  var vh = window.innerHeight || 800;
  for (var i = 0; i < cards.length; i++){
    var c = cards[i];
    if (c.hidden || c.getAttribute('data-mounted') === '1') continue;
    var r = c.getBoundingClientRect();
    if (r.top < vh + 400 && r.bottom > -400 && queue.indexOf(c) < 0) queue.push(c);
  }
  schedule();
}
if (window.IntersectionObserver){
  var ioMount = new IntersectionObserver(function(es){
    for (var i = 0; i < es.length; i++){
      var c = es[i].target;
      if (es[i].isIntersecting && !c.hidden && c.getAttribute('data-mounted') !== '1' && queue.indexOf(c) < 0){
        queue.push(c); schedule();
      }
    }
  }, {rootMargin: '380px 0px'});
  var ioLive = new IntersectionObserver(function(es){
    for (var i = 0; i < es.length; i++){
      var c = es[i].target;
      c.classList.toggle('is-live', es[i].isIntersecting);
      if (es[i].isIntersecting) mountNow(c);
    }
  }, {rootMargin: '0px'});
  var ioDrop = new IntersectionObserver(function(es){
    for (var i = 0; i < es.length; i++) if (!es[i].isIntersecting) unmount(es[i].target);
  }, {rootMargin: '1200px 0px'});
  for (var ci = 0; ci < cards.length; ci++){
    ioMount.observe(cards[ci]); ioLive.observe(cards[ci]);
    if (!MOUNT_ALL) ioDrop.observe(cards[ci]);
  }
} else {
  for (var cj = 0; cj < cards.length; cj++) mount(cards[cj]);
}

/* ---- search and filter -------------------------------------------------- */
function reset(){
  queue.length = 0;
  mounted.slice().forEach(unmount);
}
function apply(){
  var raw = search.value.trim(), qv = norm(raw), toks = qv ? qv.split(' ') : [], shown = 0, i, j;
  for (i = 0; i < cards.length; i++){
    var c = cards[i], ok = (cat === 'all' || c.getAttribute('data-cat') === cat);
    if (ok && toks.length){
      for (j = 0; j < toks.length; j++){
        if (c._hay.indexOf(toks[j]) < 0){ ok = false; break; }
      }
    }
    c.hidden = !ok;
    if (ok) shown++;
  }
  countEl.textContent = shown + ' / ' + cards.length;
  emptyEl.hidden = shown > 0;
  prime();
}
var tmr = 0;
search.addEventListener('input', function(){
  clearTimeout(tmr);
  tmr = setTimeout(function(){ reset(); apply(); }, 90);
});
search.addEventListener('keydown', function(e){
  if (e.key === 'Escape'){ search.value = ''; reset(); apply(); }
});
document.addEventListener('keydown', function(e){
  var tag = (document.activeElement && document.activeElement.tagName) || '';
  if (e.key === '/' && document.activeElement !== search && !/input|textarea/i.test(tag)){
    e.preventDefault(); search.focus();
  }
});
grid.addEventListener('click', function(e){
  var b = e.target.closest ? e.target.closest('.dg-more') : null;
  if (!b) return;
  var card = b.closest('.dg-card'), open = card.getAttribute('data-open') === '1';
  card.setAttribute('data-open', open ? '0' : '1');
  b.setAttribute('aria-expanded', open ? 'false' : 'true');
});

/* ---- language ---------------------------------------------------------- */
function localize(){
  var en = K.lang() === 'en';
  var els = grid.querySelectorAll('[data-ar]');
  for (var i = 0; i < els.length; i++){
    var e = els[i];
    if (e.getAttribute('data-en') != null) e.textContent = en ? e.getAttribute('data-en') : e.getAttribute('data-ar');
  }
  if (search) search.placeholder = en ? search.getAttribute('data-ph-en') : search.getAttribute('data-ph-ar');
  countEl.setAttribute('aria-label', en ? 'shown out of total' : 'المعروض من الإجمالي');
}
try {
  new MutationObserver(function(){ localize(); })
    .observe(document.documentElement, {attributes: true, attributeFilter: ['data-lang', 'lang', 'dir']});
} catch(err){}

/* ---- layout ------------------------------------------------------------ */
function fitBar(){ if (bar && hdr) bar.style.top = hdr.offsetHeight + 'px'; }
fitBar();
window.addEventListener('resize', fitBar);
window.addEventListener('load', fitBar);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBar);

apply();
localize();

/* Numbers for the test harness. */
window.DG_STATS = function(){
  return {
    total: cards.length,
    mounted: mounted.length,
    queued: queue.length,
    nodes: document.getElementsByTagName('*').length,
    live: grid.querySelectorAll('.dg-card.is-live').length
  };
};
})();
