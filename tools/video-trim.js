/* Cut a video down to one part. Copies the original stream when it can, so nothing is re-encoded. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var startEl = document.getElementById('start'), endEl = document.getElementById('end');
  var preciseEl = document.getElementById('precise');
  var file = null, info = null;

  function fail(err){
    var m = String(err && err.message || err);
    if (m.indexOf('no_encoder') >= 0) L.status(st, 'err', t('هذا المتصفح لا يستطيع ترميز الفيديو. جرّب Chrome أو Edge حديثًا.', 'This browser cannot encode video. Try a current Chrome or Edge.'));
    else if (m.indexOf('no_video') >= 0) L.status(st, 'err', t('هذا الملف ليس فيديو يمكن قراءته هنا.', 'This file is not a video this page can read.'));
    else L.status(st, 'err', t('تعذّر قص الفيديو. جرّب ملفًا آخر.', 'The trim could not finish. Try another file.'));
  }

  var p = M.pick({
    input: document.getElementById('file'), drop: document.getElementById('drop'),
    name: document.getElementById('fname'), go: go,
    onFile: function(f){
      file = f; info = null; out.textContent = '';
      if (!f) return;
      L.status(st, 'busy', t('جارٍ قراءة الفيديو…', 'Reading the video…'));
      M.probe(f).then(function(i){
        info = i;
        startEl.value = '0';
        endEl.value = i.duration.toFixed(2);
        startEl.max = endEl.max = i.duration.toFixed(2);
        L.status(st, 'ok', t('المدة ' + i.duration.toFixed(1) + ' ثانية، ' + i.width + '×' + i.height + '.', 'Length ' + i.duration.toFixed(1) + ' s, ' + i.width + '×' + i.height + '.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!file || !info) return;
    var a = parseFloat(startEl.value), b = parseFloat(endEl.value);
    if (!isFinite(a) || a < 0) a = 0;
    if (!isFinite(b) || b <= a){ L.status(st, 'err', t('حدّد نهاية بعد البداية.', 'Set an end after the start.')); return; }
    var precise = !!(preciseEl && preciseEl.checked);
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ القص…', 'Trimming…'));
    var opts = { trim: { start: a, end: b } };
    if (precise) opts.bitrate = 2500000; else opts.copy = true;
    M.video(file, opts).then(function(res){
      var name = 'trimmed.' + res.ext;
      L.save(res.blob, name);
      var kept = (b - a).toFixed(1);
      L.status(st, 'ok', t('قصصت من ' + a.toFixed(1) + ' إلى ' + b.toFixed(1) + ' ثانية: ' + kept + ' ثانية، ملف ' + res.ext.toUpperCase() + ' بحجم ' + L.bytes(res.blob.size) + (precise ? ' (أُعيد ترميزه ليكون القص دقيقًا).' : ' (نُسخ دون إعادة ترميز، فقد ينزاح القص إلى أقرب إطار مفتاحي).'),
        'Trimmed ' + a.toFixed(1) + ' s to ' + b.toFixed(1) + ' s: ' + kept + ' s, a ' + res.ext.toUpperCase() + ' file of ' + L.bytes(res.blob.size) + (precise ? ' (re-encoded so the cut is exact).' : ' (copied without re-encoding, so the cut can land on the nearest keyframe).')));
      out.textContent = '';
      var row = L.el('div', 'dlrow');
      var btn = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
      btn.type = 'button';
      btn.addEventListener('click', function(){ L.save(res.blob, name); });
      row.appendChild(btn);
      out.appendChild(row);
    }).catch(fail).then(function(){ go.disabled = !p.get(); });
  });
})();
