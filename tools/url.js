/* URL encode and decode, plus a query-string breakdown. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var inp = document.getElementById('in');
  var outEl = document.getElementById('out');
  var st = document.getElementById('status');
  var parsed = document.getElementById('parsed');

  function mode(){
    var r = document.querySelector('input[name="mode"]:checked');
    return r ? r.value : 'component';
  }
  function setOut(v){ outEl.value = v; }

  document.getElementById('enc').addEventListener('click', function(){
    var v = inp.value;
    setOut(mode() === 'component' ? encodeURIComponent(v) : encodeURI(v));
    L.status(st, 'ok', t('تم الترميز.', 'Encoded.'));
  });
  document.getElementById('dec').addEventListener('click', function(){
    var v = inp.value;
    try {
      setOut(mode() === 'component' ? decodeURIComponent(v) : decodeURI(v));
      L.status(st, 'ok', t('تم فك الترميز.', 'Decoded.'));
    } catch (e) {
      setOut('');
      L.status(st, 'err', t('هذا النص فيه ترميز غير صحيح، مثل % متبوعة بحرفين غير سداسيين.', 'That text has an invalid escape, such as % without two hex digits.'));
    }
  });
  document.getElementById('parse').addEventListener('click', function(){
    var v = inp.value.trim().replace(/^[^?]*\?/, '');
    parsed.textContent = '';
    if (!v) { L.status(st, 'err', t('لا يوجد نص استعلام بعد علامة ?.', 'There is no query string after a ?.')); return; }
    var rows = v.split('&').filter(Boolean).map(function(pair){
      var i = pair.indexOf('=');
      var k = i < 0 ? pair : pair.slice(0, i);
      var val = i < 0 ? '' : pair.slice(i + 1);
      try { k = decodeURIComponent(k.replace(/\+/g, ' ')); val = decodeURIComponent(val.replace(/\+/g, ' ')); } catch (e) {}
      return [k, val];
    });
    var table = L.el('table', 'kv');
    var thead = L.el('thead'), tr = L.el('tr');
    var th1 = L.el('th', null, t('المعامل', 'Parameter'));
    var th2 = L.el('th', null, t('القيمة', 'Value'));
    tr.appendChild(th1); tr.appendChild(th2); thead.appendChild(tr); table.appendChild(thead);
    var tb = L.el('tbody');
    rows.forEach(function(r){
      var row = L.el('tr');
      var c1 = L.el('td'); c1.appendChild(L.el('code', null, r[0])); row.appendChild(c1);
      var c2 = L.el('td'); c2.appendChild(L.el('code', null, r[1])); row.appendChild(c2);
      tb.appendChild(row);
    });
    table.appendChild(tb);
    parsed.appendChild(table);
    L.status(st, 'ok', t(rows.length + ' معاملًا.', rows.length + ' parameter(s).'));
  });
  var copy = document.getElementById('copy');
  copy.addEventListener('click', function(){ L.copy(outEl.value, copy); });
  L.onLang(function(){ L.status(st, '', ''); });
})();
