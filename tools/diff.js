/* Text diff: line by line, with what was added and what was removed. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var aEl = document.getElementById('a');
  var bEl = document.getElementById('b');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var wsEl = document.getElementById('ignorews');
  var caseEl = document.getElementById('ignorecase');
  var LIMIT = 1200;

  function norm(line){
    var s = line;
    if (wsEl.checked) s = s.replace(/[ \t]+/g, ' ').trim();
    if (caseEl.checked) s = s.toLowerCase();
    return s;
  }

  function run(){
    out.textContent = '';
    var a = aEl.value.split('\n'), b = bEl.value.split('\n');
    if (a.length > LIMIT || b.length > LIMIT) {
      L.status(st, 'err', t('الحد الأقصى ' + LIMIT + ' سطرًا في كل نص.', 'The limit is ' + LIMIT + ' lines on each side.'));
      return;
    }
    var A = a.map(norm), B = b.map(norm);
    var n = A.length, m = B.length;
    var W = m + 1;
    var dp = new Int32Array((n + 1) * W);
    for (var i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i * W + j] = A[i] === B[j] ? dp[(i + 1) * W + j + 1] + 1
                                      : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
      }
    }
    var rows = [], ai = 0, bi = 0, added = 0, removed = 0;
    while (ai < n && bi < m) {
      if (A[ai] === B[bi]) { rows.push({ k: 'ctx', la: ai + 1, lb: bi + 1, text: a[ai] }); ai++; bi++; }
      else if (dp[(ai + 1) * W + bi] >= dp[ai * W + bi + 1]) { rows.push({ k: 'del', la: ai + 1, text: a[ai] }); ai++; removed++; }
      else { rows.push({ k: 'add', lb: bi + 1, text: b[bi] }); bi++; added++; }
    }
    while (ai < n) { rows.push({ k: 'del', la: ai + 1, text: a[ai] }); ai++; removed++; }
    while (bi < m) { rows.push({ k: 'add', lb: bi + 1, text: b[bi] }); bi++; added++; }

    if (!added && !removed) {
      L.status(st, 'ok', t('النصان متطابقان سطرًا بسطر.', 'The two texts match line by line.'));
      return;
    }
    var box = L.el('div', 'diff');
    rows.forEach(function(r){
      var row = L.el('div', 'dl ' + r.k);
      var num = L.el('span', 'n', r.k === 'add' ? String(r.lb) : String(r.la));
      var mark = L.el('span', 'm', r.k === 'add' ? '+ ' : r.k === 'del' ? '− ' : '  ');
      row.appendChild(num);
      row.appendChild(mark);
      row.appendChild(document.createTextNode(r.text === '' ? ' ' : r.text));
      box.appendChild(row);
    });
    out.appendChild(box);
    L.status(st, 'ok', t('أُضيف ' + added + ' سطرًا وحُذف ' + removed + '.', added + ' line(s) added, ' + removed + ' removed.'));
  }

  document.getElementById('go').addEventListener('click', run);
  document.getElementById('swap').addEventListener('click', function(){
    var v = aEl.value; aEl.value = bEl.value; bEl.value = v;
    L.status(st, '', '');
  });
  L.onLang(function(){ L.status(st, '', ''); });
})();
