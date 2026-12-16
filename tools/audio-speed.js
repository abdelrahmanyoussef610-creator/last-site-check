/* Change how fast a clip plays. This is the tape effect: pitch moves with speed. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var rateEl = document.getElementById('rate'), fmtEl = document.getElementById('fmt');
  var buf = null;

  function fail(err){
    out.textContent = '';
    var m = String(err && err.message || err);
    L.status(st, 'err', m.indexOf('decode') >= 0
      ? t('تعذّر فك ترميز هذا الملف: قد تكون صيغته غير مدعومة في هذا المتصفح.', 'This file could not be decoded: its format may not be supported in this browser.')
      : t('تعذّر تغيير السرعة. جرّب ملفًا آخر.', 'The speed change could not finish. Try another file.'));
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
        L.status(st, 'ok', t('المدة ' + b.duration.toFixed(1) + ' ثانية. اختر السرعة.', 'Length ' + b.duration.toFixed(1) + ' s. Pick a speed.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!buf) return;
    var rate = parseFloat(rateEl.value) || 1;
    var fmt = fmtEl.value;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تغيير السرعة…', 'Changing the speed…'));
    M.changeSpeed(buf, rate).then(function(res){
      return M.encodeAudio(res, fmt, 128).then(function(blob){
        var name = 'speed-' + String(rate).replace('.', '-') + '.' + (fmt === 'wav' ? 'wav' : 'mp3');
        L.save(blob, name);
        L.status(st, 'ok', t('صارت المدة ' + res.duration.toFixed(1) + ' ثانية بدل ' + buf.duration.toFixed(1) + ' عند ' + rate + '×، والحجم ' + L.bytes(blob.size) + '.', 'Now ' + res.duration.toFixed(1) + ' s instead of ' + buf.duration.toFixed(1) + ' s at ' + rate + '×, ' + L.bytes(blob.size) + '.'));
        out.textContent = '';
        var row = L.el('div', 'dlrow');
        var b = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
        b.type = 'button';
        b.addEventListener('click', function(){ L.save(blob, name); });
        row.appendChild(b);
        out.appendChild(row);
      });
    }).catch(fail).then(function(){ go.disabled = !p.get(); });
  });
})();
