/* Hashes: SHA-1/256/384/512 from the browser's crypto, MD5 computed here. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var inp = document.getElementById('in');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var fileEl = document.getElementById('file');
  var fname = document.getElementById('fname');
  var fileRow = document.getElementById('filerow');
  var last = {};

  function hex(u8){ var s = ''; for (var i = 0; i < u8.length; i++) s += (u8[i] < 16 ? '0' : '') + u8[i].toString(16); return s; }

  function md5(u8){
    var S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
             5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
             4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
             6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
    var K = new Int32Array(64);
    for (var i = 0; i < 64; i++) K[i] = (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296)) | 0;
    var len = u8.length;
    var total = (((len + 8) >> 6) + 1) * 64;
    var buf = new Uint8Array(total);
    buf.set(u8);
    buf[len] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, (len * 8) >>> 0, true);
    dv.setUint32(total - 4, Math.floor(len / 536870912) >>> 0, true);
    var a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
    var M = new Int32Array(16);
    for (var off = 0; off < total; off += 64) {
      for (var j = 0; j < 16; j++) M[j] = dv.getInt32(off + j * 4, true);
      var A = a0, B = b0, C = c0, D = d0, F, g;
      for (i = 0; i < 64; i++) {
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[g]) | 0;
        A = D; D = C; C = B;
        B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) | 0;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    var words = [a0, b0, c0, d0], s = '';
    for (var w = 0; w < 4; w++) for (var k = 0; k < 4; k++) {
      var b = (words[w] >>> (k * 8)) & 0xff;
      s += (b < 16 ? '0' : '') + b.toString(16);
    }
    return s;
  }

  /* Web Crypto takes the names with hyphens; 'SHA1' throws. */
  var ALGS = [
    { id: 'md5', name: 'MD5' },
    { id: 'sha1', name: 'SHA-1', alg: 'SHA-1' },
    { id: 'sha256', name: 'SHA-256', alg: 'SHA-256' },
    { id: 'sha384', name: 'SHA-384', alg: 'SHA-384' },
    { id: 'sha512', name: 'SHA-512', alg: 'SHA-512' }
  ];

  function render(){
    out.textContent = '';
    var table = L.el('table', 'kv');
    var tb = L.el('tbody');
    ALGS.forEach(function(a){
      var row = L.el('tr');
      var th = L.el('th', null, a.name);
      var td = L.el('td');
      var code = L.el('code', null, last[a.id] || '—');
      td.appendChild(code);
      if (last[a.id]) {
        var b = L.el('button', 'iconbtn', '⧉');
        b.type = 'button'; b.title = t('نسخ', 'Copy');
        b.style.marginInlineStart = '8px';
        b.addEventListener('click', function(){ L.copy(last[a.id], b); });
        td.appendChild(b);
      }
      row.appendChild(th); row.appendChild(td);
      tb.appendChild(row);
    });
    table.appendChild(tb);
    out.appendChild(table);
  }

  function compute(u8){
    last = {};
    last.md5 = md5(u8);
    var jobs = ALGS.filter(function(a){ return a.id !== 'md5'; }).map(function(a){
      return crypto.subtle.digest(a.alg, u8).then(function(d){ last[a.id] = hex(new Uint8Array(d)); });
    });
    return Promise.all(jobs).then(render);
  }

  document.getElementById('go').addEventListener('click', function(){
    var f = fileEl.files && fileEl.files[0];
    if (f) {
      L.status(st, 'busy', t('جارٍ الحساب…', 'Computing…'));
      f.arrayBuffer().then(function(ab){ return compute(new Uint8Array(ab)); })
        .then(function(){ L.status(st, 'ok', t('تم حساب البصمات للملف: ' + f.name + ' (' + L.bytes(f.size) + ').', 'Hashes for ' + f.name + ' (' + L.bytes(f.size) + ').')); })
        .catch(function(){ L.status(st, 'err', t('تعذّر حساب البصمات لهذا الملف.', 'Could not hash this file.')); });
      return;
    }
    var bytes = new TextEncoder().encode(inp.value);
    if (!bytes.length) { L.status(st, 'err', t('اكتب نصًا أو اختر ملفًا.', 'Type some text or choose a file.')); return; }
    L.status(st, 'busy', t('جارٍ الحساب…', 'Computing…'));
    compute(bytes).then(function(){
      L.status(st, 'ok', t('تم الحساب لنص من ' + bytes.length + ' بايت.', 'Done for ' + bytes.length + ' bytes of text.'));
    }).catch(function(){
      L.status(st, 'err', t('تعذّر حساب البصمات. تأكد أن المتصفح يسمح بذلك على اتصال آمن.', 'Could not compute the hashes in this browser.'));
    });
  });
  fileEl.addEventListener('change', function(){
    var f = fileEl.files && fileEl.files[0];
    fname.textContent = f ? (f.name + ' · ' + L.bytes(f.size)) : t('لم يتم اختيار ملف', 'No file chosen');
  });
  document.getElementById('clearfile').addEventListener('click', function(){
    fileEl.value = '';
    fname.textContent = t('لم يتم اختيار ملف', 'No file chosen');
  });
  L.onLang(render);
})();
