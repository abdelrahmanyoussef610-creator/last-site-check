/* PDF to images: pdf.js renders each page on a canvas inside the page. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var input = document.getElementById('pdf');
  var go = document.getElementById('go');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var prev = document.getElementById('prev');
  var nameEl = document.getElementById('fname');
  var rangeEl = document.getElementById('range');
  var scaleEl = document.getElementById('scale');
  var fmtEl = document.getElementById('fmt');
  var file = null;
  var MAX_PAGES = 100;

  var note = L.fileNote(nameEl);
  function pick(f){
    file = f || null;
    if (file && !(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      file = null;
      L.status(st, 'err', t('هذا الملف ليس PDF.', 'That file is not a PDF.'));
    } else { L.status(st, '', ''); }
    note(file ? file.name + ' · ' + L.bytes(file.size) : '');
    go.disabled = !file;
    out.textContent = ''; prev.textContent = '';
  }
  input.addEventListener('change', function(){ pick(input.files && input.files[0]); });
  var drop = document.getElementById('drop');
  ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });

  function blobOf(canvas, type){
    return new Promise(function(res, rej){
      canvas.toBlob(function(b){ b ? b.arrayBuffer().then(function(ab){ res(new Uint8Array(ab)); }, rej) : rej(new Error('encode')); },
                    type, type === 'image/jpeg' ? 0.92 : undefined);
    });
  }

  go.addEventListener('click', function(){
    if (!file) return;
    var scale = parseFloat(scaleEl.value) || 2;
    var type = fmtEl.value === 'jpeg' ? 'image/jpeg' : 'image/png';
    var ext = type === 'image/jpeg' ? 'jpg' : 'png';
    go.disabled = true;
    out.textContent = ''; prev.textContent = '';
    L.status(st, 'busy', t('جارٍ تحضير محرك العرض…', 'Preparing the renderer…'));
    L.load('/vendor/pdf.min.js').then(async function(){
      var pdfjs = window.pdfjsLib;
      if (!pdfjs) throw new Error('no_lib');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.js';
      var data = new Uint8Array(await file.arrayBuffer());
      var pdf;
      try {
        pdf = await pdfjs.getDocument({ data: data, isEvalSupported: false }).promise;
      } catch (e) {
        throw new Error(e && e.name === 'PasswordException'
          ? t('هذا الملف محمي بكلمة مرور، ولا يمكن تحويله.', 'This file is password protected and cannot be converted.')
          : t('تعذّر فتح الملف. قد يكون تالفًا أو ليس PDF صحيحًا.', 'Could not open the file. It may be damaged or not a valid PDF.'));
      }
      var n = pdf.numPages;
      var idx;
      try { idx = L.parsePages(rangeEl.value, n); }
      catch (e) { throw new Error(t('صيغة الصفحات غير صحيحة. اكتب مثلًا 1-3، أو اتركها فارغة لكل الصفحات.', 'That page list is not valid. Try 1-3, or leave it empty for every page.')); }
      if (idx.length > MAX_PAGES) throw new Error(t('الحد الأقصى ' + MAX_PAGES + ' صفحة في المرة الواحدة. قسّم الملف إلى نطاقات أصغر.', 'The limit is ' + MAX_PAGES + ' pages at a time. Split the file into smaller ranges.'));
      var base = file.name.replace(/\.pdf$/i, '');
      var made = [];
      for (var k = 0; k < idx.length; k++) {
        var num = idx[k] + 1;
        L.status(st, 'busy', t('جارٍ تحويل الصفحة ' + (k + 1) + ' من ' + idx.length + '…', 'Rendering page ' + (k + 1) + ' of ' + idx.length + '…'));
        var page = await pdf.getPage(num);
        var viewport = page.getViewport({ scale: scale });
        var cv = document.createElement('canvas');
        cv.width = Math.ceil(viewport.width); cv.height = Math.ceil(viewport.height);
        var ctx = cv.getContext('2d', { alpha: type === 'image/png' });
        if (type === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); }
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;
        var data2 = await blobOf(cv, type);
        made.push({ name: base + '-page-' + num + '.' + ext, data: data2 });
        if (k < 12) {
          var fig = document.createElement('figure');
          fig.appendChild(cv);
          var cap = document.createElement('figcaption');
          cap.textContent = t('صفحة ' + num, 'Page ' + num);
          fig.appendChild(cap);
          prev.appendChild(fig);
        }
        if (page.cleanup) page.cleanup();
      }
      var single = made.length === 1;
      var blob = single ? new Blob([made[0].data], { type: type }) : L.zip(made);
      var name = single ? made[0].name : base + '-' + ext + '.zip';
      L.save(blob, name);
      L.status(st, 'ok', t('تم تحويل ' + made.length + ' صفحة. ' + (single ? '' : 'الصور في أرشيف ZIP، ') + 'الحجم ' + L.bytes(blob.size) + '.',
                           'Rendered ' + made.length + ' page(s). ' + (single ? '' : 'Images packed in a ZIP archive, ') + 'size ' + L.bytes(blob.size) + '.'));
      var row = L.el('div', 'dlrow');
      var again = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل مرة أخرى', 'Download again'));
      again.type = 'button';
      again.addEventListener('click', function(){ L.save(blob, name); });
      row.appendChild(again);
      out.appendChild(row);
    }).catch(function(err){
      out.textContent = '';
      L.status(st, 'err', (err && err.message) ? err.message : t('حدثت مشكلة. حاول مرة أخرى.', 'Something went wrong. Try again.'));
    }).then(function(){ go.disabled = !file; });
  });
})();
