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

/* ---- saved pieces, and the copy choice ---------------------------------- */
var SKEY = 'dg-saved', CKEY = 'dg-copy-mode', shownN = 0;
function readList(k){ try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch(e){ return []; } }
var SAVED = readList(SKEY), copyMode = 'link';
try { var cm = localStorage.getItem(CKEY); if (cm === 'code' || cm === 'link') copyMode = cm; } catch(e){}
function isSaved(id){ return SAVED.indexOf(id) > -1; }
/* The one place dg-saved is ever written, and it is only ever called from the
   bookmark on a card. The filter and the search read the list; they never write
   it. The guard is the belt to that brace: a write that would empty the list is
   dropped unless the click that asked for it was an actual removal, because a
   visitor who lost every saved piece has no way to get them back. */
var removedNow = false;
function persistSaved(){
  if (!SAVED.length && !removedNow) return;
  try { localStorage.setItem(SKEY, JSON.stringify(SAVED)); } catch(e){}
}
function num(n){
  var s = String(n);
  return K.lang() === 'en' ? s : s.replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; });
}
function numEl(el, n){
  el.textContent = num(n);
  if (K.lang() === 'en') el.removeAttribute('data-num'); else el.setAttribute('data-num', '1');
}
function saveLabel(on){
  var en = K.lang() === 'en';
  if (en) return on ? 'Saved, press to remove' : 'Save this piece';
  return on ? 'محفوظة، اضغط للإزالة' : 'احفظ هذا التصميم';
}
function savedCount(){ var b = chips.querySelector('.dg-chip-saved b'); if (b){ b.setAttribute('data-n', String(SAVED.length)); numEl(b, SAVED.length); } }
function markCard(card){
  var id = card.getAttribute('data-id'), on = isSaved(id);
  card.setAttribute('data-saved', on ? '1' : '0');
  var b = card.querySelector('.dg-save');
  if (b){ b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', saveLabel(on)); }
  var f = card.querySelector('.dg-sflag');
  if (f) f.innerHTML = on ? K.T('محفوظة', 'Saved') : '';
}
function paintCopy(card){
  var l = card.querySelector('.dg-cl');
  if (l) l.innerHTML = copyMode === 'code' ? K.T('انسخ الكود', 'Copy code') : K.T('انسخ الرابط', 'Copy link');
  var items = card.querySelectorAll('.dg-mi');
  for (var i = 0; i < items.length; i++) items[i].setAttribute('aria-checked', items[i].getAttribute('data-mode') === copyMode ? 'true' : 'false');
}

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
    '<div class="dg-tools">' +
      '<button class="dg-tb dg-save" type="button" aria-pressed="false" data-la="save">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M7 4.6h10v15l-5-3.6-5 3.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<span class="dg-cw">' +
        '<button class="dg-tb dg-copy" type="button" data-la="copy"><span class="dg-cl"></span></button>' +
        '<button class="dg-tb dg-chev" type="button" aria-expanded="false" aria-haspopup="menu" data-la="chev">' +
          '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
        '<span class="dg-menu" role="menu" hidden>' +
          '<button class="dg-mi" type="button" role="menuitemradio" data-mode="link" aria-checked="true">' + K.T('انسخ الرابط', 'Copy link') + '</button>' +
          '<button class="dg-mi" type="button" role="menuitemradio" data-mode="code" aria-checked="false">' + K.T('انسخ الكود', 'Copy code') + '</button>' +
        '</span>' +
      '</span>' +
    '</div>' +
    '<div class="dg-meta">' +
      '<span class="dg-idx">' + ('00' + (n + 1)).slice(-3) + '</span>' +
      '<span class="dg-name">' + K.T(p.ar, p.en) + '</span>' +
      '<span class="dg-cat">' + K.T(c[1], c[2]) + '</span>' +
      '<span class="dg-sflag" role="status" aria-live="polite"></span>' +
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
  markCard(card); paintCopy(card);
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
             K.T('الكل', 'All') + '<b data-n="' + ALL.length + '"' + (K.lang() === 'en' ? '' : ' data-num="1"') + '>' + num(ALL.length) + '</b></button>';
  CATS.forEach(function(c){
    if (!counts[c[0]]) return;
    html += '<button class="dg-chip" type="button" data-cat="' + c[0] + '" aria-pressed="false">' +
            K.T(c[1], c[2]) + '<b data-n="' + counts[c[0]] + '"' + (K.lang() === 'en' ? '' : ' data-num="1"') + '>' + num(counts[c[0]]) + '</b></button>';
  });
  html += '<button class="dg-chip dg-chip-saved" type="button" data-cat="__saved" aria-pressed="false">' +
          K.T('محفوظة', 'Saved') + '<b data-n="' + SAVED.length + '"' + (K.lang() === 'en' ? '' : ' data-num="1"') + '>' + num(SAVED.length) + '</b></button>';
  chips.innerHTML = html;
  chips.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('.dg-chip') : null;
    if (!b) return;
    cat = b.getAttribute('data-cat');
    /* the saved filter shows what is stored on this device, read fresh, so it
       can never show a list that some other code path emptied by accident */
    if (cat === '__saved') SAVED = readList(SKEY);
    leaveSolo();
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
    var c = cards[i], ok = (cat === 'all' || (cat === '__saved' ? isSaved(c.getAttribute('data-id')) : c.getAttribute('data-cat') === cat));
    if (ok && toks.length){
      for (j = 0; j < toks.length; j++){
        if (c._hay.indexOf(toks[j]) < 0){ ok = false; break; }
      }
    }
    c.hidden = !ok;
    if (ok) shown++;
  }
  shownN = shown;
  countEl.textContent = num(shown) + ' / ' + num(cards.length);
  if (K.lang() === 'en') countEl.removeAttribute('data-num'); else countEl.setAttribute('data-num', '1');
  emptyEl.hidden = shown > 0;
  if (shown === 0 && cat === '__saved'){
    emptyEl.innerHTML = K.T('لا شيء محفوظ بعد. احفظ تصميمًا بالعلامة في زاويته.', 'Nothing saved yet. Save a piece with the bookmark in its corner.');
  } else {
    emptyEl.innerHTML = K.T('لا تصميم بهذا الاسم. جرّب كلمة أعمّ.', 'No piece by that name. Try a broader word.');
  }
  /* an empty result with the reason off the top of the screen reads as a page
     that did nothing, so the message is brought into view when it is out of it */
  if (shown === 0 && emptyEl.getBoundingClientRect){
    var er = emptyEl.getBoundingClientRect();
    if (er.top < 0 || er.bottom > (window.innerHeight || 0)){
      try { emptyEl.scrollIntoView({block: 'nearest', behavior: 'auto'}); } catch(e){}
    }
  }
  savedCount();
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
  var sv = e.target.closest ? e.target.closest('.dg-save') : null;
  if (sv){
    var sc = sv.closest('.dg-card'), sid = sc ? sc.getAttribute('data-id') : '';
    if (!sid) return;
    var at = SAVED.indexOf(sid);
    removedNow = at > -1;
    if (at > -1) SAVED.splice(at, 1); else SAVED.push(sid);
    persistSaved(); markCard(sc); savedCount();
    if (cat === '__saved'){ reset(); apply(); }
    return;
  }
  var mi = e.target.closest ? e.target.closest('.dg-mi') : null;
  if (mi){
    var mc = mi.closest('.dg-card');
    copyMode = mi.getAttribute('data-mode');
    try { localStorage.setItem(CKEY, copyMode); } catch(err){}
    paintCopy(mc);
    var mm = mc.querySelector('.dg-menu'), ch = mc.querySelector('.dg-chev');
    if (mm) mm.hidden = true;
    if (ch) ch.setAttribute('aria-expanded', 'false');
    return;
  }
  var chv = e.target.closest ? e.target.closest('.dg-chev') : null;
  if (chv){
    var cc = chv.closest('.dg-card'), menu = cc.querySelector('.dg-menu'), open = menu.hidden;
    menu.hidden = !open;
    chv.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) paintCopy(cc);
    return;
  }
  var cp = e.target.closest ? e.target.closest('.dg-copy') : null;
  if (cp){
    var kc = cp.closest('.dg-card'), kid = kc.getAttribute('data-id');
    doCopy(kc, kid);
    return;
  }
  var b = e.target.closest ? e.target.closest('.dg-more') : null;
  if (!b) return;
  var card = b.closest('.dg-card'), open = card.getAttribute('data-open') === '1';
  card.setAttribute('data-open', open ? '0' : '1');
  b.setAttribute('aria-expanded', open ? 'false' : 'true');
});

/* ---- copy: a link to the piece, or a file that runs on its own --------- */
var BASE_CSS = 'body{margin:0;padding:26px;background:var(--sf-bg,#fff);color:var(--sf-ink,#111);' +
  'font-family:var(--font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif)}' +
  '.dg-stage{display:flex;align-items:center;justify-content:center;min-height:170px}' +
  '.t-en{display:none}html[lang="en"] .t-ar{display:none}html[lang="en"] .t-en{display:inline}';
var PREAMBLE = 'var K=window.DGK,T=K.T,TA=K.TA,mk=K.mk,q=K.q,qa=K.qa,on=K.on,clamp=K.clamp,lerp=K.lerp,' +
  'say=K.say,loop=K.loop,later=K.later,drag=K.drag,arrows=K.arrows,begin=K.begin,end=K.end,' +
  'player=K.player,levels=K.levels,pad2=K.pad2,lang=K.lang,frac=K.frac,clock=K.clock,reduce=K.reduce;' +
  'function ar(n){return String(n).replace(/[0-9]/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[+d];});}';
function tokensOf(card){
  var cs = getComputedStyle(card), out = [], i, p, v;
  for (i = 0; i < cs.length; i++){
    p = cs[i];
    if (p && p.indexOf('--') === 0){ v = cs.getPropertyValue(p).trim(); if (v) out.push(p + ':' + v); }
  }
  return ':root{' + out.join(';') + '}';
}
function buildExport(card, id){
  var p = byId[id], stage = card.querySelector('.dg-stage'), css = window.DGP_CSS || {};
  var en = K.lang() === 'en';
  var theme = document.documentElement.getAttribute('data-theme') || 'light';
  var body = '<div class="dg-card" data-id="' + id + '" data-a="' + (p.accent || 'graphite') +
    '" data-f="' + (p.form || 'frame') + '" data-s="' + (card.getAttribute('data-s') || 'ink') +
    '"><div class="dg-stage dg-on">' + stage.innerHTML + '</div></div>';
  var kit = window.DGP_KIT_SRC || '';
  return '<!doctype html>\n<html lang="' + (en ? 'en' : 'ar') + '" data-lang="' + (en ? 'en' : 'ar') + '" data-theme="' + theme + '" dir="' + (en ? 'ltr' : 'rtl') + '">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + (en ? p.en : p.ar) + '</title>\n<style>\n' + tokensOf(card) + '\n' + BASE_CSS + '\n' +
    (css.__shared || '') + '\n' + (css[id] || '') + '\n</style>\n</head>\n<body>\n' + body + '\n' +
    '<script>\n' + kit + '\n</' + 'script>\n<script>\n' + PREAMBLE + '\nvar __build = ' + p.build.toString() +
    ';\nvar __st = document.querySelector(".dg-stage"); __st.innerHTML = ""; __build(__st);\n</' + 'script>\n</body>\n</html>\n';
}
function copyText(txt){
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
  var ta = document.createElement('textarea');
  ta.value = txt; ta.setAttribute('readonly', '');
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch(e){}
  document.body.removeChild(ta);
  return Promise.resolve();
}
function doCopy(card, id){
  var txt = copyMode === 'code' ? buildExport(card, id) : location.origin + location.pathname + '#p=' + id;
  var label = card.querySelector('.dg-copy');
  copyText(txt).then(function(){
    card.setAttribute('data-copied', '1');
    if (label) label.setAttribute('data-done', '1');
    setTimeout(function(){ card.removeAttribute('data-copied'); if (label) label.removeAttribute('data-done'); }, 1400);
  }, function(){});
}

/* ---- one piece on its own, from a hash --------------------------------- */
function leaveSolo(){
  grid.classList.remove('is-solo');
  for (var i = 0; i < cards.length; i++) cards[i].classList.remove('is-target');
}
function focusHash(){
  var m = /#p=([\w-]+)/.exec(location.hash || '');
  if (!m) { leaveSolo(); return false; }
  var card = document.querySelector('.dg-card[data-id="' + m[1] + '"]');
  if (!card) return false;
  leaveSolo();
  grid.classList.add('is-solo');
  card.classList.add('is-target');
  card.hidden = false;
  if (card.getAttribute('data-mounted') !== '1') mount(card);
  var go = function(){ try { card.scrollIntoView({block: 'center', behavior: 'auto'}); } catch(e){ card.scrollIntoView(); } };
  go();
  setTimeout(go, 90);
  return true;
}
window.addEventListener('hashchange', function(){ focusHash(); });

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
  var tb = grid.querySelectorAll('.dg-tb[data-la]');
  for (var j = 0; j < tb.length; j++){
    var k = tb[j].getAttribute('data-la'), card2 = tb[j].closest('.dg-card');
    var on2 = card2 ? isSaved(card2.getAttribute('data-id')) : false;
    tb[j].setAttribute('aria-label', k === 'save' ? saveLabel(on2) : k === 'copy' ? (en ? 'Copy' : 'انسخ') : (en ? 'Copy options' : 'خيارات النسخ'));
  }
  savedCount();
  var cb = chips.querySelectorAll('.dg-chip b[data-n]');
  for (var m2 = 0; m2 < cb.length; m2++) numEl(cb[m2], +cb[m2].getAttribute('data-n') || 0);
  countEl.textContent = num(shownN) + ' / ' + num(cards.length);
  if (en) countEl.removeAttribute('data-num'); else countEl.setAttribute('data-num', '1');
  if (window.LSC_MARK_LANG) window.LSC_MARK_LANG(en ? 'en' : 'ar');
}
try {
  new MutationObserver(function(){ localize(); })
    .observe(document.documentElement, {attributes: true, attributeFilter: ['data-lang', 'lang', 'dir']});
} catch(err){}

/* ---- layout ------------------------------------------------------------ */
function fitBar(){ if (bar && hdr) bar.style.top = hdr.offsetHeight + 'px'; }
window.addEventListener('load', function(){ setTimeout(focusHash, 60); });fitBar();
window.addEventListener('resize', fitBar);
window.addEventListener('load', fitBar);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBar);

apply();
focusHash();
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
