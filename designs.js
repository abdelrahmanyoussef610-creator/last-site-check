/* The designs page. Six interactions, each one written here in plain DOM code.
   No library, no network, and nothing runs until the visitor touches the piece. */
(function(){
  'use strict';
  var root = document.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
  function t(ar, en){ return lang() === 'en' ? en : ar; }
  /* The page flips data-lang; anything this file wrote into the DOM is redrawn here. */
  var redraw = [];
  try {
    new MutationObserver(function(){
      for (var i = 0; i < redraw.length; i++) { try { redraw[i](); } catch (e) {} }
    }).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  } catch (e) {}

  /* 1. A button that leans toward the pointer, then springs back. */
  (function(){
    var wrap = document.getElementById('mg-wrap');
    var btn = document.getElementById('mg-btn');
    if (!wrap || !btn) return;
    var raf = 0, tx = 0, ty = 0;
    function apply(){
      raf = 0;
      btn.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)';
    }
    wrap.addEventListener('pointermove', function(e){
      if (reduce) return;
      var r = btn.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var max = 14;
      tx = Math.max(-max, Math.min(max, dx * 0.28));
      ty = Math.max(-max, Math.min(max, dy * 0.28));
      if (!raf) raf = requestAnimationFrame(apply);
    });
    wrap.addEventListener('pointerleave', function(){
      tx = 0; ty = 0; apply();
    });
  })();

  /* 2. A card that tilts under the pointer, with the light following it. */
  (function(){
    var card = document.getElementById('tl-card');
    if (!card) return;
    var box = card.parentNode;
    box.addEventListener('pointermove', function(e){
      if (reduce) return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.transform = 'rotateX(' + ((0.5 - py) * 16).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 16).toFixed(2) + 'deg)';
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    box.addEventListener('pointerleave', function(){
      card.style.transform = '';
    });
  })();

  /* 3. A switch you drag, not just click. */
  (function(){
    var pill = document.getElementById('dt-pill');
    var knob = document.getElementById('dt-knob');
    if (!pill || !knob) return;
    var dragging = false, moved = false;
    function setState(on){
      pill.setAttribute('data-on', on ? '1' : '0');
      pill.setAttribute('aria-checked', on ? 'true' : 'false');
      knob.textContent = on ? t('مفتوح', 'On') : t('مغلق', 'Off');
    }
    setState(false);
    redraw.push(function(){ setState(pill.getAttribute('data-on') === '1'); });
    pill.addEventListener('pointerdown', function(e){
      dragging = true; moved = false;
      try { pill.setPointerCapture(e.pointerId); } catch (err) {}
    });
    pill.addEventListener('pointermove', function(e){
      if (!dragging) return;
      var r = pill.getBoundingClientRect();
      var x = e.clientX - r.left;
      if (Math.abs(x - r.width / 2) > 6) moved = true;
      if (!moved) return;
      var on = x > r.width / 2;
      if (pill.getAttribute('data-on') !== (on ? '1' : '0')) setState(on);
    });
    pill.addEventListener('pointerup', function(){ dragging = false; });
    pill.addEventListener('click', function(){
      if (moved) { moved = false; return; }
      setState(pill.getAttribute('data-on') !== '1');
    });
    pill.addEventListener('keydown', function(e){
      if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); setState(pill.getAttribute('data-on') !== '1'); }
    });
  })();

  /* 4. A slider whose number and track fill follow the thumb. */
  (function(){
    var r = document.getElementById('sl-range');
    var v = document.getElementById('sl-val');
    if (!r || !v) return;
    function paint(){
      var pct = ((r.value - r.min) / (r.max - r.min)) * 100;
      r.style.setProperty('--p', pct.toFixed(1) + '%');
      v.textContent = r.value + ' ' + t('دقيقة', 'min');
    }
    r.addEventListener('input', paint);
    paint();
    redraw.push(paint);
  })();

  /* 5. A field that answers while you type, and says what is missing. */
  (function(){
    var box = document.getElementById('fd-box');
    var input = document.getElementById('fd-in');
    var msg = document.getElementById('fd-msg');
    if (!box || !input || !msg) return;
    var okRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function check(final){
      var val = input.value.trim();
      if (!val){ box.setAttribute('data-state', ''); msg.textContent = ''; return; }
      if (okRe.test(val)){
        box.setAttribute('data-state', 'ok');
        msg.textContent = t('يصلح كبريد إلكتروني.', 'That works as an email address.');
      } else {
        box.setAttribute('data-state', 'bad');
        msg.textContent = val.indexOf('@') < 0
          ? t('ينقصه @.', 'It is missing an @.')
          : t('ينقصه جزء بعد @.', 'It needs something after the @.');
        if (final && !reduce){
          box.classList.remove('shake');
          void box.offsetWidth;
          box.classList.add('shake');
        }
      }
    }
    input.addEventListener('input', function(){ check(false); });
    input.addEventListener('blur', function(){ check(true); });
  })();

  /* 6. A list you can open, arrow through and pick, with the keyboard working. */
  (function(){
    var btn = document.getElementById('cs-btn');
    var list = document.getElementById('cs-list');
    var label = document.getElementById('cs-label');
    if (!btn || !list || !label) return;
    var opts = Array.prototype.slice.call(list.querySelectorAll('.cs-opt'));
    var i = 0;
    function open(show){
      list.setAttribute('data-open', show ? '1' : '0');
      btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    }
    function pick(idx){
      i = idx;
      opts.forEach(function(o, n){ o.setAttribute('aria-selected', n === idx ? 'true' : 'false'); });
      label.textContent = opts[idx].querySelector('.cs-text').textContent;
      open(false);
      btn.focus();
    }
    btn.addEventListener('click', function(){
      open(list.getAttribute('data-open') !== '1');
    });
    opts.forEach(function(o, n){
      o.addEventListener('click', function(){ pick(n); });
      o.addEventListener('mousemove', function(){ i = n; });
    });
    btn.addEventListener('keydown', function(e){
      var isOpen = list.getAttribute('data-open') === '1';
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        e.preventDefault();
        if (!isOpen) { open(true); return; }
        i = (i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        opts[i].setAttribute('aria-selected', 'true');
        opts[i].focus && opts[i].focus();
      } else if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        if (isOpen) pick(i); else open(true);
      } else if (e.key === 'Escape'){ open(false); }
    });
    document.addEventListener('click', function(e){
      if (!list.contains(e.target) && e.target !== btn && !btn.contains(e.target)) open(false);
    });
    redraw.push(function(){
      opts.forEach(function(o){
        var sp = o.querySelector('.cs-text');
        if (sp) sp.textContent = lang() === 'en' ? sp.getAttribute('data-en') : sp.getAttribute('data-ar');
      });
      label.textContent = opts[i].querySelector('.cs-text').textContent;
    });
  })();

  /* Filters: show only the pieces of the kind that was pressed. */
  (function(){
    var chips = Array.prototype.slice.call(document.querySelectorAll('.dg-chip'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.dg-card'));
    if (!chips.length) return;
    chips.forEach(function(chip){
      chip.addEventListener('click', function(){
        var kind = chip.getAttribute('data-kind');
        chips.forEach(function(c){ c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        cards.forEach(function(card){
          card.hidden = kind !== 'all' && card.getAttribute('data-kind') !== kind;
        });
      });
    });
  })();
})();
