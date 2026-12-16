/* Trim an audio clip. Decoded by the browser, re-encoded in the page. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var startEl = document.getElementById('start'), endEl = document.getElementById('end');
  var fmtEl = document.getElementById('fmt'), brEl = document.getElementById('br');
  var buf = null;

  function fail(err){
    out.textContent = '';
    var m = String(err && err.message || err);
    if (m.indexOf('decode') >= 0 || m === 'decode_failed' || m.indexOf('EncodingError') >= 0){
      L.status(st, 'err', t('تعذّر فك ترميز هذا الملف: قد تكون صيغته غير مدعومة في هذا المتصفح.', 'This file could not be decoded: its format may not be supported in this browser.'));
    } else {
      L.status(st, 'err', t('تعذّرت المعالجة. جرّب ملفًا آخر.', 'The work could not finish. Try another file.'));
    }
  }

  function again(blob, name){
    out.textContent = '';
    var row = L.el('div', 'dlrow');
    var b = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
    b.type = 'button';
    b.addEventListener('click', function(){ L.save(blob, name); });
    row.appendChild(b);
    out.appendChild(row);
  }

  var p = M.pick({
    input: document.getElementById('file'), drop: document.getElementById('drop'),
    name: document.getElementById('fname'), go: go,
    onFile: function(f){
      buf = null; out.textContent = '';
      if (!f) return;
      L.status(st, 'busy', t('جارٍ قراءة الملف…', 'Reading the file…'));
      M.decode(f).then(function(b){
        buf = b;
        startEl.value = '0';
        endEl.value = b.duration.toFixed(2);
        startEl.max = endEl.max = b.duration.toFixed(2);
        L.status(st, 'ok', t('المدة ' + b.duration.toFixed(1) + ' ثانية، ' + b.sampleRate + ' هرتز، ' + b.numberOfChannels + ' قناة.', 'Length ' + b.duration.toFixed(1) + ' s, ' + b.sampleRate + ' Hz, ' + b.numberOfChannels + ' channel(s).'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!buf) return;
    var a = parseFloat(startEl.value), b = parseFloat(endEl.value);
    if (!isFinite(a) || a < 0) a = 0;
    if (!isFinite(b) || b <= a){ L.status(st, 'err', t('حدّد نهاية بعد البداية.', 'Set an end after the start.')); return; }
    var fmt = fmtEl.value, br = parseInt(brEl.value, 10) || 128;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ القص…', 'Trimming…'));
    var part = M.slice(buf, a, b);
    M.encodeAudio(part, fmt, br).then(function(blob){
      var name = 'trimmed.' + (fmt === 'wav' ? 'wav' : 'mp3');
      L.save(blob, name);
      L.status(st, 'ok', t('قصصت من ' + a.toFixed(1) + ' إلى ' + b.toFixed(1) + ' ثانية: ملف ' + fmt.toUpperCase() + ' مدته ' + part.duration.toFixed(1) + ' ثانية وحجمه ' + L.bytes(blob.size) + '.', 'Trimmed ' + a.toFixed(1) + ' s to ' + b.toFixed(1) + ' s: a ' + fmt.toUpperCase() + ' file of ' + part.duration.toFixed(1) + ' s, ' + L.bytes(blob.size) + '.'));
      again(blob, name);
    }).catch(fail).then(function(){ go.disabled = !p.get(); });
  });
})();
