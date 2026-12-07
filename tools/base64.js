/* Base64 encode and decode, text and files. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var inp = document.getElementById('in');
  var outEl = document.getElementById('out');
  var st = document.getElementById('status');
  var fileEl = document.getElementById('file');
  var fname = document.getElementById('fname');
  var fileRow = document.getElementById('filerow');

  function mode(){
    var r = document.querySelector('input[name="mode"]:checked');
    return r ? r.value : 'enc';
  }
  function sync(){
    var m = mode();
    fileRow.style.display = m === 'file' ? '' : 'none';
    outEl.placeholder = m === 'dec' ? t('سيظهر النص المفكوك هنا', 'Decoded text appears here') : t('ستظهر النتيجة هنا', 'The result appears here');
    L.status(st, '', '');
  }
  document.querySelectorAll('input[name="mode"]').forEach(function(r){ r.addEventListener('change', sync); });

  function b64encode(u8){
    var s = '';
    for (var i = 0; i < u8.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }
  function b64decode(str){
    var s = atob(String(str).replace(/\s+/g, ''));
    var u8 = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }

  document.getElementById('go').addEventListener('click', function(){
    var m = mode();
    try {
      if (m === 'enc') {
        var bytes = new TextEncoder().encode(inp.value);
        var b = b64encode(bytes);
        outEl.value = b;
        L.status(st, 'ok', t('تم الترميز. ' + bytes.length + ' بايت إلى ' + b.length + ' حرفًا.', 'Encoded ' + bytes.length + ' bytes into ' + b.length + ' characters.'));
      } else if (m === 'dec') {
        var u8 = b64decode(inp.value);
        var txt;
        try { txt = new TextDecoder('utf-8', { fatal: true }).decode(u8); }
        catch (e) { throw new Error('utf8'); }
        outEl.value = txt;
        L.status(st, 'ok', t('تم فك الترميز. ' + u8.length + ' بايت.', 'Decoded ' + u8.length + ' bytes.'));
      } else {
        var f = fileEl.files && fileEl.files[0];
        if (!f) { L.status(st, 'err', t('اختر ملفًا أولًا.', 'Choose a file first.')); return; }
        f.arrayBuffer().then(function(ab){
          var b64 = b64encode(new Uint8Array(ab));
          outEl.value = b64;
          L.status(st, 'ok', t('تم ترميز الملف: ' + L.bytes(f.size) + ' إلى ' + b64.length + ' حرفًا.', 'Encoded the file: ' + L.bytes(f.size) + ' into ' + b64.length + ' characters.'));
        });
      }
    } catch (e) {
      outEl.value = '';
      if (e && e.message === 'utf8') L.status(st, 'err', t('هذا النص يفك إلى بايتات ليست نصًا UTF-8 صحيحًا.', 'That decodes to bytes that are not valid UTF-8 text.'));
      else L.status(st, 'err', t('هذا ليس Base64 صحيحًا. تأكد من النص وأنه كامل.', 'That is not valid Base64. Check the text and that it is complete.'));
    }
  });
  fileEl.addEventListener('change', function(){
    var f = fileEl.files && fileEl.files[0];
    fname.textContent = f ? (f.name + ' · ' + L.bytes(f.size)) : t('لم يتم اختيار ملف', 'No file chosen');
  });
  var copy = document.getElementById('copy');
  copy.addEventListener('click', function(){ L.copy(outEl.value, copy); });
  var swap = document.getElementById('swap');
  swap.addEventListener('click', function(){
    var v = outEl.value;
    if (!v) return;
    inp.value = v; outEl.value = '';
    var target = mode() === 'enc' ? 'dec' : 'enc';
    var r = document.querySelector('input[name="mode"][value="' + target + '"]');
    if (r) { r.checked = true; sync(); }
  });
  L.onLang(sync);
  sync();
})();
