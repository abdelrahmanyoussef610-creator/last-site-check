/* JSON formatter / minifier / validator. Runs entirely in the page. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var inp = document.getElementById('in');
  var outEl = document.getElementById('out');
  var st = document.getElementById('status');
  var indentEl = document.getElementById('indent');
  var out = '';

  function posOf(text, err){
    var msg = String(err && err.message || '');
    var lc = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (lc) return { line: parseInt(lc[1], 10), col: parseInt(lc[2], 10) };
    var m = msg.match(/position\s+(\d+)/i);
    if (!m) return null;
    var pos = Math.min(parseInt(m[1], 10), text.length);
    var before = text.slice(0, pos);
    var line = before.split('\n').length;
    var col = pos - before.lastIndexOf('\n');
    return { line: line, col: col };
  }
  function run(kind){
    var text = inp.value;
    if (!text.trim()) { L.status(st, 'err', t('الصق نص JSON أولًا.', 'Paste some JSON first.')); return; }
    var parsed;
    try { parsed = JSON.parse(text); }
    catch (e) {
      var p = posOf(text, e);
      if (p) {
        L.status(st, 'err', t('JSON غير صحيح عند السطر ' + p.line + ' والعمود ' + p.col + '.', 'Invalid JSON at line ' + p.line + ', column ' + p.col + '.'));
      } else {
        /* Some V8 errors carry no position at all; show the browser's own words rather than invent one. */
        var msg = String(e && e.message || '').replace(/ is not valid JSON\.?$/, '');
        L.status(st, 'err', t('JSON غير صحيح: ' + msg, 'Invalid JSON: ' + msg));
      }
      outEl.value = ''; out = '';
      return;
    }
    if (kind === 'min') out = JSON.stringify(parsed);
    else if (kind === 'val') {
      out = '';
      var n = 0;
      (function walk(v){
        if (Array.isArray(v)) { n += v.length; v.forEach(walk); }
        else if (v && typeof v === 'object') { var k = Object.keys(v); n += k.length; k.forEach(function(x){ walk(v[x]); }); }
      })(parsed);
      L.status(st, 'ok', t('JSON صحيح. عدد العناصر والمفاتيح: ' + n + '.', 'Valid JSON. ' + n + ' keys and items in total.'));
      outEl.value = ''; return;
    } else {
      var ind = indentEl.value === 'tab' ? '\t' : parseInt(indentEl.value, 10);
      out = JSON.stringify(parsed, null, ind);
    }
    outEl.value = out;
    L.status(st, 'ok', t('تم. الحجم: ' + out.length + ' حرفًا.', 'Done. ' + out.length + ' characters.'));
  }
  document.getElementById('fmt').addEventListener('click', function(){ run('fmt'); });
  document.getElementById('min').addEventListener('click', function(){ run('min'); });
  document.getElementById('val').addEventListener('click', function(){ run('val'); });
  var copy = document.getElementById('copy');
  copy.addEventListener('click', function(){ L.copy(outEl.value, copy); });
  var dl = document.getElementById('dl');
  dl.addEventListener('click', function(){
    if (!outEl.value) return;
    L.save(new Blob([outEl.value], { type: 'application/json' }), 'formatted.json');
  });
  L.onLang(function(){ L.status(st, '', ''); });
})();
