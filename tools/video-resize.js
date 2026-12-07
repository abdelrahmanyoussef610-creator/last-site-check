/* Change the frame size of a video, keeping its shape. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var widthEl = document.getElementById('width');
  var file = null, info = null;
  function setPh(){ widthEl.placeholder = t('نفس الفيديو', 'Same as video'); }
  setPh(); L.onLang(setPh);

  function fail(err){
    var m = String(err && err.message || err);
    if (m.indexOf('no_encoder') >= 0) L.status(st, 'err', t('هذا المتصفح لا يستطيع ترميز الفيديو بهذا المقاس. جرّب مقاسًا أصغر.', 'This browser cannot encode video at that size. Try a smaller one.'));
    else L.status(st, 'err', t('تعذّر تغيير المقاس. جرّب ملفًا آخر.', 'The resize could not finish. Try another file.'));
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
        widthEl.value = i.width;
        L.status(st, 'ok', t('المقاس الحالي ' + i.width + '×' + i.height + '، والمدة ' + i.duration.toFixed(1) + ' ثانية.', 'Now ' + i.width + '×' + i.height + ', ' + i.duration.toFixed(1) + ' s long.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!file || !info) return;
    var w = parseInt(widthEl.value, 10);
    if (!isFinite(w) || w < 16 || w > 7680){ L.status(st, 'err', t('اكتب عرضًا بين 16 و7680 بكسل.', 'Enter a width between 16 and 7680 pixels.')); return; }
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تغيير المقاس…', 'Resizing…'));
    M.video(file, {
      width: w,
      onProgress: function(pr){ L.status(st, 'busy', t('جارٍ تغيير المقاس… ' + Math.round(pr * 100) + '٪', 'Resizing… ' + Math.round(pr * 100) + '%')); }
    }).then(function(res){
      var name = 'resized-' + res.width + 'x' + res.height + '.' + res.ext;
      L.save(res.blob, name);
      L.status(st, 'ok', t('صار المقاس ' + res.width + '×' + res.height + ' بدل ' + info.width + '×' + info.height + '، والحجم ' + L.bytes(res.blob.size) + '.', 'Now ' + res.width + '×' + res.height + ' instead of ' + info.width + '×' + info.height + ', ' + L.bytes(res.blob.size) + '.'));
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
