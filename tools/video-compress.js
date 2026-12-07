/* Re-encode a video at a lower bitrate. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var brEl = document.getElementById('br');
  var file = null, info = null;

  function fail(err){
    var m = String(err && err.message || err);
    if (m.indexOf('no_encoder') >= 0) L.status(st, 'err', t('هذا المتصفح لا يستطيع ترميز الفيديو. جرّب Chrome أو Edge حديثًا.', 'This browser cannot encode video. Try a current Chrome or Edge.'));
    else L.status(st, 'err', t('تعذّر الضغط. جرّب ملفًا آخر أو جودة أخرى.', 'The compression could not finish. Try another file or another setting.'));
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
        L.status(st, 'ok', t('المدة ' + i.duration.toFixed(1) + ' ثانية، ' + i.width + '×' + i.height + '، الحجم ' + L.bytes(f.size) + '.', 'Length ' + i.duration.toFixed(1) + ' s, ' + i.width + '×' + i.height + ', ' + L.bytes(f.size) + '.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!file) return;
    var bitrate = parseInt(brEl.value, 10) || 1000000;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ الضغط…', 'Compressing…'));
    var before = file.size;
    M.video(file, {
      bitrate: bitrate,
      onProgress: function(pr){ L.status(st, 'busy', t('جارٍ الضغط… ' + Math.round(pr * 100) + '٪', 'Compressing… ' + Math.round(pr * 100) + '%')); }
    }).then(function(res){
      var name = 'compressed.' + res.ext;
      L.save(res.blob, name);
      var pct = Math.round((1 - res.blob.size / before) * 100);
      L.status(st, 'ok', t('الملف الآن ' + L.bytes(res.blob.size) + ' بدل ' + L.bytes(before) + (pct > 0 ? '، أي أصغر بنسبة ' + pct + '٪' : '، ولم يصغر') + '. الصيغة ' + res.ext.toUpperCase() + ' بترميز ' + res.codec + '.',
        'The file is now ' + L.bytes(res.blob.size) + ' instead of ' + L.bytes(before) + (pct > 0 ? ', ' + pct + '% smaller' : ', no smaller') + '. ' + res.ext.toUpperCase() + ' with ' + res.codec + '.'));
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
