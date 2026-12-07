/* UUID v4 generator. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var countEl = document.getElementById('count');
  var outEl = document.getElementById('out');
  var st = document.getElementById('status');
  var upper = document.getElementById('upper');
  var nohyphen = document.getElementById('nohyphen');
  var braces = document.getElementById('braces');

  function v4(){
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var s = '';
    for (var i = 0; i < 16; i++) {
      s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
      if (i === 3 || i === 5 || i === 7 || i === 9) s += '-';
    }
    return s;
  }

  function gen(){
    var n = parseInt(countEl.value, 10);
    if (!isFinite(n) || n < 1) n = 1;
    if (n > 100) n = 100;
    countEl.value = String(n);
    var list = [];
    for (var i = 0; i < n; i++) {
      var u = v4();
      if (nohyphen.checked) u = u.replace(/-/g, '');
      if (upper.checked) u = u.toUpperCase();
      if (braces.checked) u = '{' + u + '}';
      list.push(u);
    }
    outEl.value = list.join('\n');
    L.status(st, 'ok', t('تم إنشاء ' + n + ' معرّفًا.', 'Generated ' + n + ' UUID(s).'));
  }

  document.getElementById('go').addEventListener('click', gen);
  var copy = document.getElementById('copy');
  copy.addEventListener('click', function(){ L.copy(outEl.value, copy); });
  var dl = document.getElementById('dl');
  dl.addEventListener('click', function(){
    if (!outEl.value) return;
    L.save(new Blob([outEl.value + '\n'], { type: 'text/plain' }), 'uuids.txt');
  });
  [upper, nohyphen, braces].forEach(function(c){ c.addEventListener('change', function(){ if (outEl.value) gen(); }); });
  L.onLang(function(){ L.status(st, '', ''); });
  gen();
})();
