/* Re-encode a video at a lower bitrate, and optionally a smaller width.
   Short clips are the reliable case, so the page says where the edge is instead of hanging quietly. */
(function(){
  'use strict';
  var L = window.LSC, M = window.LSCMedia, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var brEl = document.getElementById('br');
  var wEl = document.getElementById('maxw');
  var file = null, info = null, plan = null;

  function fail(err){
    var m = String(err && err.message || err);
    if (m.indexOf('no_encoder') >= 0) L.status(st, 'err', t('هذا المتصفح لا يستطيع ترميز الفيديو. جرّب Chrome أو Edge حديثًا.', 'This browser cannot encode video. Try a current Chrome or Edge.'));
    else L.status(st, 'err', t('تعذّر الضغط. جرّب ملفًا آخر أو جودة أخرى، أو اقص المقطع أولًا.', 'The compression could not finish. Try another file or another setting, or trim the clip first.'));
  }

  /* What a phone can actually get through: a minute or so, and not a 4K file. */
  function limits(i, size){
    var notes = [];
    if (i.duration > 120) notes.push(t('المقطع طوله ' + Math.round(i.duration) + ' ثانية، وهذا فوق ما تعمله الأداة بثقة على الموبايل. اقصه أولًا بأداة قص الفيديو.',
                                          'This clip is ' + Math.round(i.duration) + ' s long, past what this tool does reliably on a phone. Trim it first with the trim tool.'));
    if (size > 200 * 1024 * 1024) notes.push(t('الملف أكبر من 200 ميجا، وقد ينفد ذاكرة المتصفح قبل أن يخلص.',
                                               'The file is over 200 MB, and the browser may run out of memory before it finishes.'));
    return notes;
  }

  function estimate(bitrate, dur){
    return Math.round(((bitrate + 96000) / 8) * dur);
  }

  function summary(){
    if (!file || !info) return;
    var line = t('المدة ' + info.duration.toFixed(1) + ' ثانية، ' + info.width + '×' + info.height + '، الحجم ' + L.bytes(file.size) + '.',
                 'Length ' + info.duration.toFixed(1) + ' s, ' + info.width + '×' + info.height + ', ' + L.bytes(file.size) + '.');
    line += ' ' + t('المتوقع بعد الضغط حوالي ' + L.bytes(estimate(parseInt(brEl.value, 10) || 1000000, info.duration)) + '.',
                    'About ' + L.bytes(estimate(parseInt(brEl.value, 10) || 1000000, info.duration)) + ' expected after compressing.');
    var warn = limits(info, file.size);
    line += ' ' + planLine();
    if (warn.length) L.status(st, 'warn', line + ' ' + warn.join(' '));
    else L.status(st, 'ok', line);
  }

  /* The output format, said before anything runs and said plainly when it is
     not the format that went in. An MP4 that comes back as WebM can be bigger
     and some players will not open it, and that is the visitor's call to make
     before they wait for the encode, not after. */
  function inExt(){
    var m = /\.([a-z0-9]+)$/i.exec(file && file.name || '');
    return m ? m[1].toLowerCase() : '';
  }
  function planLine(){
    if (!plan) return '';
    var out = plan.ext.toUpperCase() + ' (' + plan.videoCodec.toUpperCase() + ' + ' + plan.audioCodec.toUpperCase() + ')';
    var from = inExt();
    if (from && from !== plan.ext){
      return t('الملف يخرج ' + out + '، أي أنه يغيّر الصيغة من ' + from.toUpperCase() + ' إلى ' + plan.ext.toUpperCase() + ': قد يكون أكبر من الأصل، وبعض المشغلات والأجهزة القديمة قد لا تفتحه.',
               'The result is ' + out + ', so the format changes from ' + from.toUpperCase() + ' to ' + plan.ext.toUpperCase() + ': it may end up bigger than the original, and some players and older devices will not open it.');
    }
    return t('الملف يخرج ' + out + '.', 'The result is ' + out + '.');
  }

  var p = M.pick({
    input: document.getElementById('file'), drop: document.getElementById('drop'),
    name: document.getElementById('fname'), go: go,
    onFile: function(f){
      file = f; info = null; out.textContent = '';
      if (!f) return;
      L.status(st, 'busy', t('جارٍ قراءة الفيديو…', 'Reading the video…'));
      M.probe(f).then(function(i){
        info = i; plan = null; summary();
        var maxW = parseInt(wEl.value, 10) || 0;
        var dims = (maxW && i.width > maxW) ? { width: maxW, height: Math.round(maxW * i.height / i.width) } : {};
        M.videoPlan(f, dims).then(function(pl){ plan = pl; summary(); }).catch(function(){});
      }).catch(fail);
    }
  });

  brEl.addEventListener('change', summary);
  wEl.addEventListener('change', function(){
    if (!file) return;
    var maxW = parseInt(wEl.value, 10) || 0;
    var dims = (maxW && info && info.width > maxW) ? { width: maxW, height: Math.round(maxW * info.height / info.width) } : {};
    M.videoPlan(file, dims).then(function(pl){ plan = pl; summary(); }).catch(function(){});
  });

  go.addEventListener('click', function(){
    if (!file) return;
    var bitrate = parseInt(brEl.value, 10) || 1000000;
    var maxW = parseInt(wEl.value, 10) || 0;
    var opts = {
      bitrate: bitrate,
      onProgress: function(pr){ L.status(st, 'busy', t('جارٍ الضغط… ' + Math.round(pr * 100) + '٪', 'Compressing… ' + Math.round(pr * 100) + '%')); }
    };
    if (maxW && info && info.width > maxW) opts.width = maxW;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ الضغط…', 'Compressing…'));
    var before = file.size;
    M.video(file, opts).then(function(res){
      /* MediaBunny reports the extension with a leading dot (".webm"), so it is
         normalised once here: without this the file lands as "compressed..webm"
         and every result would look like a format change, even MP4 to MP4. */
      var outExt = String(res.ext || '').replace(/^\./, '').toLowerCase();
      var name = 'compressed.' + outExt;
      L.save(res.blob, name);
      var pct = Math.round((1 - res.blob.size / before) * 100);
      var changedFrom = inExt(), changed = changedFrom && changedFrom !== outExt;
      var head = changed ? t('انتبه: الصيغة تغيّرت من ' + changedFrom.toUpperCase() + ' إلى ' + outExt.toUpperCase() + '. ',
                             'Note: the format changed from ' + changedFrom.toUpperCase() + ' to ' + outExt.toUpperCase() + '. ') : '';
      L.status(st, 'ok', head + t('الملف الآن ' + L.bytes(res.blob.size) + ' بدل ' + L.bytes(before) + (pct > 0 ? '، أي أصغر بنسبة ' + pct + '٪' : '، ولم يصغر') + '. المقاس ' + res.width + '×' + res.height + '، والصيغة ' + outExt.toUpperCase() + ' بترميز ' + res.codec + (res.audio ? '، والصوت ' + res.audio : '، وبلا صوت') + '.',
        'The file is now ' + L.bytes(res.blob.size) + ' instead of ' + L.bytes(before) + (pct > 0 ? ', ' + pct + '% smaller' : ', no smaller') + '. ' + res.width + '×' + res.height + ', ' + outExt.toUpperCase() + ' with ' + res.codec + (res.audio ? ', audio ' + res.audio : ', no audio') + '.'));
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
