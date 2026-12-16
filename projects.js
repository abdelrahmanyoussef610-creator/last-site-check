/* The projects list: the category filter and the star ratings.
   The cards are in the HTML, so the page reads fine without this file; this only
   filters them and adds the ratings. */
(function () {
  'use strict';
  var grid = document.getElementById('pj-grid');
  if (!grid) return;

  /* ---------- category filter ---------- */
  var chips = [].slice.call(document.querySelectorAll('.pj-chip'));
  var cards = [].slice.call(grid.querySelectorAll('.pj-card'));

  function counts() {
    var n = { all: cards.length };
    cards.forEach(function (c) {
      var k = c.getAttribute('data-cat');
      n[k] = (n[k] || 0) + 1;
    });
    return n;
  }
  var n = counts();
  [].forEach.call(document.querySelectorAll('.pj-n'), function (b) {
    var k = b.getAttribute('data-n');
    if (k === 'all') b.textContent = n.all;
    else if (n[k]) b.textContent = n[k];
    else {
      b.textContent = '0';
      var chip = b.closest('.pj-chip');
      if (chip) { chip.disabled = true; chip.classList.add('pj-empty'); }
    }
  });

  function pick(cat) {
    chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cat') === cat); });
    cards.forEach(function (c) {
      var show = cat === 'all' || c.getAttribute('data-cat') === cat;
      c.hidden = !show;
    });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      if (!c.disabled) pick(c.getAttribute('data-cat'));
    });
  });

  /* ---------- ratings ---------- */
  var KEY = 'lsc_device';
  function device() {
    try {
      var d = localStorage.getItem(KEY);
      if (d && /^[A-Za-z0-9_-]{8,64}$/.test(d)) return d;
      d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, '')
        : 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(KEY, d);
      return d;
    } catch (e) { return ''; }
  }
  var dev = device();
  var state = { ratings: {}, mine: {} };

  var L = {
    rate: ['قيّم', 'Rate'],
    star: ['نجمة', 'star'],
    none: ['لسه مفيش تقييم', 'no ratings yet'],
    one: ['تقييم واحد', '1 rating'],
    many: ['تقييمات', 'ratings'],
    saved: ['اتحفظ تقييمك', 'Your rating is saved'],
    failed: ['مقدرتش أحفظ التقييم', 'Could not save the rating']
  };
  function lang() {
    return (document.documentElement.getAttribute('data-lang') === 'en') ? 1 : 0;
  }
  function T(k) { return L[k][lang()]; }

  function paint(rate) {
    var id = rate.getAttribute('data-id');
    var stars = rate.querySelector('.pj-stars');
    var avgv = rate.querySelector('.pj-avgv');
    var avgc = rate.querySelector('.pj-avgc');
    var r = state.ratings[id] || { count: 0, avg: 0 };
    var mine = state.mine[id] || 0;

    stars.innerHTML = '';
    for (var i = 1; i <= 5; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pj-star' + (i <= Math.round(mine || r.avg) ? ' on' : '') + (i <= mine ? ' mine' : '');
      b.setAttribute('aria-label', i + ' ' + T('star'));
      b.setAttribute('aria-pressed', String(i === mine));
      b.dataset.v = String(i);
      b.textContent = '★';
      stars.appendChild(b);
    }
    if (!r.count) {
      avgv.textContent = '—';
      avgc.textContent = T('none');
    } else {
      avgv.textContent = '★ ' + r.avg.toFixed(1);
      /* one rating already carries its own number in both languages ("1 rating",
         "تقييم واحد"), so the count is only put in front of the plural */
      avgc.textContent = '· ' + (r.count === 1 ? T('one') : (r.count + ' ' + T('many')));
    }
    rate.setAttribute('data-mine', String(mine));
  }

  function paintAll() {
    [].forEach.call(document.querySelectorAll('.pj-rate'), paint);
  }

  grid.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.pj-star') : null;
    if (!b) return;
    var rate = b.closest('.pj-rate');
    var id = rate.getAttribute('data-id');
    var stars = Number(b.dataset.v);
    if (!dev) return;
    b.disabled = true;
    fetch('/api/ratings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device': dev },
      body: JSON.stringify({ id: id, stars: stars })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error('bad');
        state.ratings = j.ratings || state.ratings;
        state.mine[id] = stars;
        paint(rate);
        note(T('saved'), true);
      })
      .catch(function () { b.disabled = false; note(T('failed'), false); });
  });

  var noteEl = null;
  function note(text, ok) {
    if (!noteEl) {
      noteEl = document.createElement('p');
      noteEl.className = 'pj-toast';
      noteEl.setAttribute('role', 'status');
      document.body.appendChild(noteEl);
    }
    noteEl.textContent = text;
    noteEl.classList.toggle('bad', !ok);
    noteEl.classList.add('show');
    clearTimeout(note._t);
    note._t = setTimeout(function () { noteEl.classList.remove('show'); }, 2200);
  }

  if (dev) {
    fetch('/api/ratings', { headers: { 'x-device': dev }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.ok) { state.ratings = j.ratings || {}; state.mine = j.mine || {}; }
        paintAll();
      })
      .catch(function () { paintAll(); });
  } else {
    paintAll();
  }

  /* the language button rewrites the page; repaint so the labels follow it */
  var lb = document.getElementById('langbtn');
  if (lb) lb.addEventListener('click', function () { setTimeout(paintAll, 60); });
})();
