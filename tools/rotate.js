/* Rotate PDF pages: pdf-lib. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var input = document.getElementById('pdf');
  var go = document.getElementById('go');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var nameEl = document.getElementById('fname');
  var angleEl = document.getElementById('angle');
  var pagesEl = document.getElementById('pages');
  var file = null;

  var note = L.fileNote(nameEl);
  function show(){
    note(file ? file.name + ' · ' + L.bytes(file.size) : '');
    go.disabled = !file;
  }
  function pick(f){
    file = f || null;
    if (file && !(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      file = null;
      L.status(st, 'err', t('هذا الملف ليس PDF.', 'That file is not a PDF.'));
    } else { L.status(st, '', ''); }
    out.textContent = '';
    show();
  }
  input.addEventListener('change', function(){ pick(input.files && input.files[0]); });
  var drop = document.getElementById('drop');
  ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });

  go.addEventListener('click', function(){
    if (!file) return;
    var delta = parseInt(angleEl.value, 10);
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تحضير محرك PDF…', 'Preparing the PDF engine…'));
    L.load('/vendor/pdf-lib.min.js').then(async function(){
      var PDFLib = window.PDFLib;
      var buf = await file.arrayBuffer();
      var doc;
      try { doc = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: false, updateMetadata: false }); }
      catch (e) {
        throw new Error(e && e.name === 'EncryptedPDFError'
          ? t('هذا الملف محمي بكلمة مرور، ولا يمكن تدويره.', 'This file is password protected and cannot be rotated.')
          : t('تعذّر قراءة الملف. قد يكون تالفًا.', 'Could not read the file. It may be damaged.'));
      }
      var n = doc.getPageCount();
      var idx;
      try { idx = L.parsePages(pagesEl.value, n); }
      catch (e) {
        throw new Error(t('صيغة الصفحات غير صحيحة. اكتب مثلًا 1-3,5، أو اتركها فارغة لكل الصفحات.',
                          'That page list is not valid. Try 1-3,5, or leave it empty for every page.'));
      }
      L.status(st, 'busy', t('جارٍ التدوير…', 'Rotating…'));
      var deg = PDFLib.degrees;
      idx.forEach(function(i){
        var page = doc.getPage(i);
        var cur = page.getRotation().angle || 0;
        page.setRotation(deg(((cur + delta) % 360 + 360) % 360));
      });
      doc.setProducer('Last Site Check');
      doc.setModificationDate(new Date());
      var bytes = await doc.save();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var base = file.name.replace(/\.pdf$/i, '');
      L.save(blob, base + '-rotated.pdf');
      L.status(st, 'ok', t('تم تدوير ' + idx.length + ' صفحة من ' + n + ' بمقدار ' + delta + ' درجة. حجم الملف ' + L.bytes(blob.size) + '.',
                           'Rotated ' + idx.length + ' of ' + n + ' pages by ' + delta + ' degrees. File size ' + L.bytes(blob.size) + '.'));
      var row = L.el('div', 'dlrow');
      var again = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
      again.type = 'button';
      again.addEventListener('click', function(){ L.save(blob, base + '-rotated.pdf'); });
      row.appendChild(again);
      out.textContent = ''; out.appendChild(row);
    }).catch(function(err){
      out.textContent = '';
      L.status(st, 'err', (err && err.message) ? err.message : t('حدثت مشكلة. حاول مرة أخرى.', 'Something went wrong. Try again.'));
    }).then(function(){ go.disabled = !file; });
  });
  L.onLang(function(){ show(); });
  show();
})();
