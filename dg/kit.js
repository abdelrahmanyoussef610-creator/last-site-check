/* Shared helpers for the designs gallery. Written here, nothing from outside. */
(function(){
'use strict';
var bag = null, loops = [], raf = 0, reduced = false;
try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){}
function T(ar, en){ return '<span class="t-ar" lang="ar">' + ar + '</span><span class="t-en" lang="en">' + en + '</span>'; }
function mk(html){ var t = document.createElement('template'); t.innerHTML = String(html).trim(); return t.content.firstElementChild; }
function q(r, s){ return r.querySelector(s); }
function qa(r, s){ return Array.prototype.slice.call(r.querySelectorAll(s)); }
function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t){ return a + (b - a) * t; }
function pad(n){ return (n < 10 ? '0' : '') + n; }
function clock(sec){ sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + pad(sec % 60); }
function TA(ar, en){ return lang() === 'en' ? en : ar; }
function lang(){ return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
function say(el, ar, en){ el.setAttribute('data-ar', ar); el.setAttribute('data-en', en);
  var t = lang() === 'en' ? en : ar; el.textContent = t;
  if (lang() !== 'en' && /[\u0660-\u0669]/.test(t)) el.setAttribute('data-num','1'); else el.removeAttribute('data-num'); }
function on(el, ev, fn, opt){ el.addEventListener(ev, fn, opt); var off = function(){ el.removeEventListener(ev, fn, opt); }; if (bag) bag.push(off); return off; }
function tick(now){
  raf = 0;
  for (var i = 0; i < loops.length; i++){
    var o = loops[i], card = o.el.closest ? o.el.closest('.dg-card') : null;
    if (card && !card.classList.contains('is-live')) continue;
    try { o.fn(now); } catch(e){}
  }
  if (loops.length) raf = requestAnimationFrame(tick);
}
function loop(el, fn){
  var o = {el: el, fn: fn};
  loops.push(o);
  if (!raf) raf = requestAnimationFrame(tick);
  var stop = function(){ var i = loops.indexOf(o); if (i >= 0) loops.splice(i, 1); };
  if (bag) bag.push(stop);
  return stop;
}
function later(fn, ms){ var id = setTimeout(fn, ms); var stop = function(){ clearTimeout(id); }; if (bag) bag.push(stop); return stop; }
function frac(r, x, rtl){ var f = (x - r.left) / r.width; if (rtl) f = 1 - f; return clamp(f, 0, 1); }
function drag(el, h){
  var id = null, r = null, rtl = false, live = false;
  function info(e){ return {f: frac(r, e.clientX, rtl), x: e.clientX, y: e.clientY}; }
  function down(e){
    if (live) return;
    live = true; id = e.pointerId;
    r = el.getBoundingClientRect();
    rtl = getComputedStyle(el).direction === 'rtl';
    try { el.setPointerCapture(id); } catch(err){}
    if (h.down) h.down(e, info(e));
  }
  function move(e){ if (!live || e.pointerId !== id) return; if (h.move) h.move(e, info(e)); }
  function up(e){ if (!live) return; live = false; try { el.releasePointerCapture(id); } catch(err){} if (h.up) h.up(e, info(e)); }
  on(el, 'pointerdown', down);
  on(el, 'pointermove', move);
  on(el, 'pointerup', up);
  on(el, 'pointercancel', up);
}
function arrows(el, fn){
  on(el, 'keydown', function(e){
    var d = 0, rtl = getComputedStyle(el).direction === 'rtl';
    if (e.key === 'ArrowLeft') d = -1; else if (e.key === 'ArrowRight') d = 1;
    else if (e.key === 'ArrowUp') d = -1; else if (e.key === 'ArrowDown') d = 1;
    else if (e.key === 'Home'){ e.preventDefault(); fn(-2, e); return; }
    else if (e.key === 'End'){ e.preventDefault(); fn(2, e); return; }
    if (!d) return;
    e.preventDefault();
    fn(rtl ? -d : d, e);
  });
}
function begin(){ bag = []; return bag; }
function end(){ var b = bag; bag = null; return b; }

/* One voice for the audio pieces: an oscillator chain built on the first gesture,
   because a browser will not start audio before the visitor touches something. */
function player(opt){
  opt = opt || {};
  var A = window.AudioContext || window.webkitAudioContext;
  var ctx = null, ana = null, node = null, gain = null, filt = null;
  var type = opt.type || 'sine', freq = opt.freq || 220, vol = opt.vol == null ? 0.045 : opt.vol;
  var cutoff = opt.cutoff || 9000, playing = false;
  function ensure(){
    if (ctx) return true;
    if (!A) return false;
    ctx = new A();
    ana = ctx.createAnalyser(); ana.fftSize = 128; ana.connect(ctx.destination);
    return true;
  }
  function start(){
    if (!ensure()) return false;
    if (ctx.state === 'suspended'){ try { ctx.resume(); } catch(e){} }
    stopNode();
    node = ctx.createOscillator(); node.type = type; node.frequency.value = freq;
    filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = cutoff; filt.Q.value = 0.7;
    gain = ctx.createGain(); gain.gain.value = 0;
    node.connect(filt); filt.connect(gain); gain.connect(ana);
    node.start();
    gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.03);
    playing = true;
    return true;
  }
  function stopNode(){
    if (!node) return;
    try { gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); node.stop(ctx.currentTime + 0.12); } catch(e){}
    node = null;
  }
  function stop(){ stopNode(); playing = false; }
  function close(){ stop(); if (ctx){ try { ctx.close(); } catch(e){} ctx = null; ana = null; } }
  if (bag) bag.push(close);
  return {
    start: start, stop: stop, close: close,
    playing: function(){ return playing; },
    freq: function(v){ freq = v; if (node) node.frequency.setTargetAtTime(v, ctx.currentTime, 0.02); },
    type: function(v){ type = v; if (node) node.type = v; },
    gain: function(v){ vol = v; if (gain) gain.gain.setTargetAtTime(v, ctx.currentTime, 0.03); },
    cutoff: function(v){ cutoff = v; if (filt) filt.frequency.setTargetAtTime(v, ctx.currentTime, 0.03); },
    analyser: function(){ return ana; },
    ready: function(){ return !!A; }
  };
}
function levels(ana, out, n){
  var data = new Uint8Array(ana.frequencyBinCount);
  ana.getByteFrequencyData(data);
  for (var i = 0; i < n; i++){
    var at = Math.floor(Math.pow(i / n, 1.35) * (data.length - 1));
    var v = data[at] / 255;
    out[i].style.height = Math.max(6, Math.round(v * 100)) + '%';
  }
}
function pad2(n){ return (n < 10 ? '0' : '') + n; }

window.DGK = {reduce: reduced, T: T, mk: mk, q: q, qa: qa, clamp: clamp, lerp: lerp, clock: clock,
  lang: lang, TA: TA, say: say, on: on, loop: loop, later: later, frac: frac, drag: drag, arrows: arrows, begin: begin, end: end,
  player: player, levels: levels, pad2: pad2};
})();
