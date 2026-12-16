/* Merge PDFs: pdf-lib, loaded only when the button is pressed. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var input = document.getElementById('pdfs');
  var go = document.getElementById('go');
  var st = document.getElementById('status');
  var out = document.getElementById('out');

  var list = L.fileList({
    list: document.getElementById('flist'), go: go, min: 2,
    accept: function(f){ return f.type === 'application/pdf' || /\.pdf$/i.test(f.name); }
  });

  function take(fl){
    var r = list.add(fl);
    out.textContent = '';
    if (r.skipped) L.status(st, 'err', t('تجاهلت ' + r.skipped + ' ملفًا ليس PDF.', 'Skipped ' + r.skipped + ' file(s) that are not PDF.'));
    else L.status(st, '', '');
  }
  input.addEventListener('change', function(){ take(input.files); input.value = ''; });

  var drop = document.getElementById('drop');
  ['dragenter', 'dragover'].forEach(function(ev){
    drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function(ev){
    drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files); });

  L.onLang(function(){ list.render(); });

  go.addEventListener('click', function(){
    var files = list.items.map(function(it){ return it.file; });
    if (files.length < 2) return;
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تحضير محرك PDF…', 'Preparing the PDF engine…'));
    L.load('/vendor/pdf-lib.min.js').then(async function(){
      var PDFLib = window.PDFLib;
      if (!PDFLib) throw new Error('no_lib');
      L.status(st, 'busy', t('جارٍ الدمج…', 'Merging…'));
      var merged = await PDFLib.PDFDocument.create();
      var pages = 0;
      for (var i = 0; i < files.length; i++) {
        var buf = await files[i].arrayBuffer();
        var doc;
        try {
          doc = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: false, updateMetadata: false });
        } catch (err) {
          throw new Error('bad:' + files[i].name + ':' + (err && err.name === 'EncryptedPDFError' ? 'enc' : 'corrupt'));
        }
        var copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach(function(p){ merged.addPage(p); });
        pages += copied.length;
      }
      merged.setProducer('Last Site Check');
      merged.setCreationDate(new Date());
      var bytes = await merged.save();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      L.save(blob, 'merged.pdf');
      L.status(st, 'ok', t('تم الدمج: ' + files.length + ' ملفات، ' + pages + ' صفحة، ' + L.bytes(blob.size) + '.',
                           'Merged ' + files.length + ' files into ' + pages + ' pages, ' + L.bytes(blob.size) + '.'));
      out.textContent = '';
      var row = L.el('div', 'dlrow');
      var again = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل الملف مرة أخرى', 'Download the file again'));
      again.type = 'button';
      again.addEventListener('click', function(){ L.save(blob, 'merged.pdf'); });
      row.appendChild(again);
      out.appendChild(row);
    }).catch(function(err){
      out.textContent = '';
      var m = String(err && err.message || '');
      if (m.indexOf('bad:') === 0) {
        var parts = m.split(':'), name = parts.slice(1, -1).join(':'), why = parts[parts.length - 1];
        L.status(st, 'err', why === 'enc'
          ? t('الملف «' + name + '» محمي بكلمة مرور، ولا يمكن دمجه.', 'The file "' + name + '" is password protected and cannot be merged.')
          : t('تعذّر قراءة الملف «' + name + '». قد يكون تالفًا أو ليس PDF صحيحًا.', 'Could not read "' + name + '". It may be damaged or not a valid PDF.'));
      } else {
        L.status(st, 'err', t('تعذّر تحميل محرك PDF. أعد تحميل الصفحة وحاول مرة أخرى.', 'The PDF engine could not load. Reload the page and try again.'));
      }
    }).then(function(){ go.disabled = list.size() < 2; });
  });
})();
