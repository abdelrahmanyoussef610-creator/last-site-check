/* Convert audio between the formats the page can write: MP3 and WAV. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var fmtEl = document.getElementById('fmt'), brEl = document.getElementById('br');
  var buf = null, srcName = '';

  function fail(err){
    out.textContent = '';
    var m = String(err && err.message || err);
    L.status(st, 'err', m.indexOf('decode') >= 0
      ? t('تعذّر فك ترميز هذا الملف: قد تكون صيغته غير مدعومة في هذا المتصفح.', 'This file could not be decoded: its format may not be supported in this browser.')
      : t('تعذّر التحويل. جرّب ملفًا آخر.', 'The conversion could not finish. Try another file.'));
  }

  var p = M.pick({
    input: document.getElementById('file'), drop: document.getElementById('drop'),
    name: document.getElementById('fname'), go: go,
    onFile: function(f){
      buf = null; out.textContent = ''; srcName = f ? f.name : '';
      if (!f) return;
      L.status(st, 'busy', t('جارٍ قراءة الملف…', 'Reading the file…'));
      M.decode(f).then(function(b){
        buf = b;
        L.status(st, 'ok', t('المدة ' + b.duration.toFixed(1) + ' ثانية، ' + b.sampleRate + ' هرتز، ' + b.numberOfChannels + ' قناة. اختر الصيغة ثم حوّل.', 'Length ' + b.duration.toFixed(1) + ' s, ' + b.sampleRate + ' Hz, ' + b.numberOfChannels + ' channel(s). Pick a format, then convert.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!buf) return;
    var fmt = fmtEl.value, br = parseInt(brEl.value, 10) || 128;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ التحويل إلى ' + fmt.toUpperCase() + '…', 'Converting to ' + fmt.toUpperCase() + '…'));
    M.encodeAudio(buf, fmt, br).then(function(blob){
      var name = 'converted.' + (fmt === 'wav' ? 'wav' : 'mp3');
      L.save(blob, name);
      L.status(st, 'ok', t('حوّلت «' + srcName + '» إلى ' + fmt.toUpperCase() + (fmt === 'mp3' ? ' بسرعة ' + br + ' كيلوبت' : '') + ': ' + L.bytes(blob.size) + '، مدة ' + buf.duration.toFixed(1) + ' ثانية.', 'Converted "' + srcName + '" to ' + fmt.toUpperCase() + (fmt === 'mp3' ? ' at ' + br + ' kbps' : '') + ': ' + L.bytes(blob.size) + ', ' + buf.duration.toFixed(1) + ' s long.'));
      out.textContent = '';
      var row = L.el('div', 'dlrow');
      var b = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
      b.type = 'button';
      b.addEventListener('click', function(){ L.save(blob, name); });
      row.appendChild(b);
      out.appendChild(row);
    }).catch(fail).then(function(){ go.disabled = !p.get(); });
  });
})();
