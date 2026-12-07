/* Remove the audio track from a video, keeping the picture untouched. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var file = null, info = null;

  function fail(err){
    var m = String(err && err.message || err);
    if (m.indexOf('no_encoder') >= 0) L.status(st, 'err', t('هذا المتصفح لا يستطيع ترميز الفيديو. جرّب Chrome أو Edge حديثًا.', 'This browser cannot encode video. Try a current Chrome or Edge.'));
    else L.status(st, 'err', t('تعذّرت إزالة الصوت. جرّب ملفًا آخر.', 'The audio could not be removed. Try another file.'));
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
        L.status(st, i.hasAudio ? 'ok' : 'err', i.hasAudio
          ? t('المدة ' + i.duration.toFixed(1) + ' ثانية، وفيه مسار صوتي يمكن إزالته.', 'Length ' + i.duration.toFixed(1) + ' s, with an audio track to remove.')
          : t('هذا الملف بلا مسار صوتي أصلًا.', 'This file has no audio track to begin with.'));
      }).catch(fail);
    }
  });

  go.addEventListener('click', function(){
    if (!file) return;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ إزالة الصوت…', 'Removing the audio…'));
    M.video(file, {
      discardAudio: true, copy: true,
      onProgress: function(pr){ L.status(st, 'busy', t('جارٍ إزالة الصوت… ' + Math.round(pr * 100) + '٪', 'Removing the audio… ' + Math.round(pr * 100) + '%')); }
    }).then(function(res){
      var name = 'muted.' + res.ext;
      L.save(res.blob, name);
      L.status(st, 'ok', t('أزلت الصوت: ملف ' + res.ext.toUpperCase() + ' بحجم ' + L.bytes(res.blob.size) + '، والصورة كما هي.', 'Removed the audio: a ' + res.ext.toUpperCase() + ' file of ' + L.bytes(res.blob.size) + ', with the picture untouched.'));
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
