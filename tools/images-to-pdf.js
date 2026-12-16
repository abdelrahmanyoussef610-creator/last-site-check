/* Images to PDF: pdf-lib. Images are decoded in the page, never uploaded. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var input = document.getElementById('imgs');
  var go = document.getElementById('go');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var sizeEl = document.getElementById('pagesize');

  var A4 = { w: 595.28, h: 841.89 };
  var list = L.fileList({
    list: document.getElementById('flist'), go: go, min: 1,
    accept: function(f){ return /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name); }
  });

  function take(fl){
    var r = list.add(fl);
    out.textContent = '';
    if (r.skipped) L.status(st, 'err', t('تجاهلت ' + r.skipped + ' ملفًا ليس صورة.', 'Skipped ' + r.skipped + ' file(s) that are not images.'));
    else L.status(st, '', '');
  }
  input.addEventListener('change', function(){ take(input.files); input.value = ''; });
  var drop = document.getElementById('drop');
  ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files); });
  L.onLang(function(){ list.render(); });

  /* Anything the PDF engine cannot embed directly is decoded and re-encoded as PNG. */
  function asPng(file){
    return createImageBitmap(file).then(function(bmp){
      var cv = document.createElement('canvas');
      cv.width = bmp.width; cv.height = bmp.height;
      cv.getContext('2d').drawImage(bmp, 0, 0);
      if (bmp.close) bmp.close();
      return new Promise(function(res, rej){
        cv.toBlob(function(b){ b ? b.arrayBuffer().then(function(ab){ res({ png: new Uint8Array(ab) }); }, rej) : rej(new Error('encode')); }, 'image/png');
      });
    });
  }

  go.addEventListener('click', function(){
    var files = list.items.map(function(it){ return it.file; });
    if (!files.length) return;
    var mode = sizeEl.value;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تحضير محرك PDF…', 'Preparing the PDF engine…'));
    L.load('/vendor/pdf-lib.min.js').then(async function(){
      var PDFLib = window.PDFLib;
      var doc = await PDFLib.PDFDocument.create();
      L.status(st, 'busy', t('جارٍ بناء الملف…', 'Building the file…'));
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        var img = null;
        if (f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name)) {
          img = await doc.embedJpg(new Uint8Array(await f.arrayBuffer()));
        } else if (f.type === 'image/png' || /\.png$/i.test(f.name)) {
          img = await doc.embedPng(new Uint8Array(await f.arrayBuffer()));
        } else {
          var conv = await asPng(f);
          img = await doc.embedPng(conv.png);
        }
        var iw = img.width, ih = img.height, page;
        if (mode === 'fit') {
          var cap = Math.min(1, 14400 / Math.max(iw, ih));
          page = doc.addPage([iw * cap, ih * cap]);
          page.drawImage(img, { x: 0, y: 0, width: iw * cap, height: ih * cap });
        } else {
          var pw = A4.w, ph = A4.h;
          if (mode === 'a4o' && iw > ih) { pw = A4.h; ph = A4.w; }
          page = doc.addPage([pw, ph]);
          var s = Math.min(pw / iw, ph / ih);
          var w = iw * s, h = ih * s;
          page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      doc.setProducer('Last Site Check');
      doc.setCreationDate(new Date());
      var bytes = await doc.save();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var name = (files.length === 1 ? files[0].name.replace(/\.[a-z0-9]+$/i, '') : 'images') + '.pdf';
      L.save(blob, name);
      L.status(st, 'ok', t('تم إنشاء ملف PDF من ' + files.length + ' صورة، بحجم ' + L.bytes(blob.size) + '.',
                           'Made a PDF from ' + files.length + ' image(s), ' + L.bytes(blob.size) + '.'));
      var row = L.el('div', 'dlrow');
      var again = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل مرة أخرى', 'Download again'));
      again.type = 'button';
      again.addEventListener('click', function(){ L.save(blob, name); });
      row.appendChild(again);
      out.textContent = ''; out.appendChild(row);
    }).catch(function(err){
      out.textContent = '';
      L.status(st, 'err', t('تعذّرت قراءة إحدى الصور أو بناؤها في ملف. تأكد أن الملفات صور صحيحة، ثم حاول مرة أخرى.',
                            'One of the images could not be read or placed. Check that the files are valid images, then try again.'));
    }).then(function(){ go.disabled = list.size() < 1; });
  });
})();
