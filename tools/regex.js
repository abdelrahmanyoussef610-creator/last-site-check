/* Regex tester: every match, its position and its capture groups. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var patEl = document.getElementById('pat');
  var textEl = document.getElementById('text');
  var st = document.getElementById('status');
  var box = document.getElementById('hl');
  var out = document.getElementById('out');
  var flagsEls = Array.prototype.slice.call(document.querySelectorAll('input[name="flag"]'));

  function flags(){
    return flagsEls.filter(function(c){ return c.checked; }).map(function(c){ return c.value; }).join('');
  }

  function run(){
    var src = patEl.value;
    var text = textEl.value;
    box.textContent = ''; out.textContent = '';
    if (!src) { L.status(st, 'err', t('اكتب النمط أولًا.', 'Type a pattern first.')); return; }
    var f = flags();
    var re;
    try { re = new RegExp(src, f); }
    catch (e) {
      L.status(st, 'err', t('النمط غير صحيح: ' + (e && e.message || ''), 'That pattern is not valid: ' + (e && e.message || '')));
      return;
    }
    var scan = re;
    if (f.indexOf('g') < 0) { try { scan = new RegExp(src, f + 'g'); } catch (e) { scan = re; } }
    var matches = [], m, guard = 0;
    if (scan.global) {
      while ((m = scan.exec(text)) !== null) {
        matches.push({ index: m.index, text: m[0], groups: m.slice(1), named: m.groups || null });
        if (m[0] === '') scan.lastIndex++;
        if (++guard > 5000) break;
      }
    } else {
      m = scan.exec(text);
      if (m) matches.push({ index: m.index, text: m[0], groups: m.slice(1), named: m.groups || null });
    }

    /* highlight by walking text nodes, never by injecting markup */
    var pos = 0;
    matches.forEach(function(mt){
      if (mt.index > pos) box.appendChild(document.createTextNode(text.slice(pos, mt.index)));
      var mark = L.el('mark', 'hl', mt.text === '' ? '∅' : mt.text);
      box.appendChild(mark);
      pos = mt.index + mt.text.length;
    });
    box.appendChild(document.createTextNode(text.slice(pos)));

    if (!matches.length) {
      L.status(st, 'ok', t('لا توجد مطابقة.', 'No match.'));
      return;
    }
    L.status(st, 'ok', t(matches.length + ' مطابقة.', matches.length + ' match(es).'));

    var table = L.el('table', 'kv');
    var thead = L.el('thead'), tr = L.el('tr');
    [t('الموضع', 'Position'), t('المطابقة', 'Match'), t('المجموعات', 'Groups')].forEach(function(h){
      tr.appendChild(L.el('th', null, h));
    });
    thead.appendChild(tr); table.appendChild(thead);
    var tb = L.el('tbody');
    matches.slice(0, 200).forEach(function(mt){
      var row = L.el('tr');
      row.appendChild(L.el('td', null, String(mt.index)));
      var c2 = L.el('td'); c2.appendChild(L.el('code', null, mt.text)); row.appendChild(c2);
      var gs = mt.groups.map(function(g, i){ return '$' + (i + 1) + '=' + (g === undefined ? '—' : g); });
      if (mt.named) Object.keys(mt.named).forEach(function(k){ gs.push(k + '=' + mt.named[k]); });
      var c3 = L.el('td'); c3.appendChild(L.el('code', null, gs.join('  ') || '—')); row.appendChild(c3);
      tb.appendChild(row);
    });
    table.appendChild(tb);
    out.appendChild(table);
    if (matches.length > 200) out.appendChild(L.el('p', 'tnote', t('تُعرض أول 200 مطابقة فقط.', 'Only the first 200 matches are listed.')));
  }

  document.getElementById('go').addEventListener('click', run);
  document.getElementById('clear').addEventListener('click', function(){
    patEl.value = ''; textEl.value = ''; box.textContent = ''; out.textContent = '';
    L.status(st, '', '');
  });
  patEl.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); run(); } });
  L.onLang(function(){ L.status(st, '', ''); });
})();
