/* Take the sound out of a video and save it as MP3 or WAV. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var fmtEl = document.getElementById('fmt');
  var file = null;

  function fail(err){
    var m = String(err && err.message || err);
    L.status(st, 'err', m.indexOf('decode') >= 0
      ? t('هذا الفيديو بلا مسار صوتي يمكن قراءته، أو أن صيغة صوته غير مدعومة في هذا المتصفح.', 'This video has no readable audio track, or its audio format is not supported in this browser.')
      : t('تعذّر استخراج الصوت. جرّب ملفًا آخر.', 'The audio could not be extracted. Try another file.'));
  }

  var p = M.pick({
    input: document.getElementById('file'), drop: document.getElementById('drop'),
    name: document.getElementById('fname'), go: go,
    onFile: function(f){
      file = f; out.textContent = '';
      if (!f) return;
      L.status(st, 'busy', t('جارٍ قراءة الفيديو…', 'Reading the video…'));
      M.probe(f).then(function(info){
        if (!info.hasAudio) return L.status(st, 'err', t('هذا الملف بلا مسار صوتي.', 'This file has no audio track.'));
        L.status(st, 'ok', t('المدة ' + info.duration.toFixed(1) + ' ثانية، وفيه مسار صوتي. اختر الصيغة.', 'Length ' + info.duration.toFixed(1) + ' s, with an audio track. Pick a format.'));
      }).catch(function(){
        L.status(st, 'ok', t('اختر الصيغة ثم استخرج.', 'Pick a format, then extract.'));
      });
    }
  });

  go.addEventListener('click', function(){
    if (!file) return;
    var fmt = fmtEl.value;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ قراءة الصوت من الفيديو…', 'Reading the audio from the video…'));
    M.decode(file).then(function(buf){
      L.status(st, 'busy', t('جارٍ الترميز…', 'Encoding…'));
      return M.encodeAudio(buf, fmt, 192).then(function(blob){
        var name = 'audio-from-video.' + (fmt === 'wav' ? 'wav' : 'mp3');
        L.save(blob, name);
        L.status(st, 'ok', t('استخرجت الصوت: ملف ' + fmt.toUpperCase() + ' مدته ' + buf.duration.toFixed(1) + ' ثانية وحجمه ' + L.bytes(blob.size) + '.', 'Extracted the audio: a ' + fmt.toUpperCase() + ' file of ' + buf.duration.toFixed(1) + ' s, ' + L.bytes(blob.size) + '.'));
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
