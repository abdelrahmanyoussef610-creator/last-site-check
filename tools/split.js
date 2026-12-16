/* Split a PDF: one range in one file, every page separately, or one file per range. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var input = document.getElementById('pdf');
  var go = document.getElementById('go');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var nameEl = document.getElementById('fname');
  var rangeEl = document.getElementById('range');
  var rangeRow = document.getElementById('rangerow');
  var file = null;

  function mode(){
    var r = document.querySelector('input[name="mode"]:checked');
    return r ? r.value : 'each';
  }
  function sync(){
    rangeRow.style.display = mode() === 'each' ? 'none' : '';
    rangeEl.placeholder = mode() === 'single' ? '1-3' : '1-3,5,7-9';
    go.disabled = !file;
  }
  document.querySelectorAll('input[name="mode"]').forEach(function(r){ r.addEventListener('change', sync); });

  var note = L.fileNote(nameEl);

  function pick(f){
    file = f || null;
    if (file && !(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      file = null;
      L.status(st, 'err', t('هذا الملف ليس PDF.', 'That file is not a PDF.'));
    } else { L.status(st, '', ''); }
    out.textContent = '';
    note(file ? file.name + ' · ' + L.bytes(file.size) : '');
    go.disabled = !file;
  }
  input.addEventListener('change', function(){ pick(input.files && input.files[0]); });
  var drop = document.getElementById('drop');
  ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });

  go.addEventListener('click', function(){
    if (!file) return;
    var m = mode();
    go.disabled = true;
    L.status(st, 'busy', t('جارٍ تحضير محرك PDF…', 'Preparing the PDF engine…'));
    L.load('/vendor/pdf-lib.min.js').then(async function(){
      var PDFLib = window.PDFLib;
      var buf = await file.arrayBuffer();
      var src;
      try { src = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: false, updateMetadata: false }); }
      catch (e) {
        throw new Error(e && e.name === 'EncryptedPDFError'
          ? t('هذا الملف محمي بكلمة مرور، ولا يمكن تقسيمه.', 'This file is password protected and cannot be split.')
          : t('تعذّر قراءة الملف. قد يكون تالفًا.', 'Could not read the file. It may be damaged.'));
      }
      var n = src.getPageCount();
      var base = file.name.replace(/\.pdf$/i, '');
      var groups = [];
      if (m === 'each') {
        for (var i = 0; i < n; i++) groups.push({ idx: [i], name: base + '-page-' + (i + 1) + '.pdf' });
      } else {
        var spec = String(rangeEl.value || '').replace(/\s+/g, '');
        if (!spec) throw new Error(t('اكتب نطاق الصفحات أولًا، مثل 1-3.', 'Enter a page range first, like 1-3.'));
        var parts = spec.split(',').filter(Boolean);
        if (m === 'single' && parts.length !== 1) {
          throw new Error(t('في هذا الوضع اكتب نطاقًا واحدًا، مثل 1-3. استخدم «نطاقات متعددة» لأكثر من نطاق.',
                            'This mode takes one range, like 1-3. Use "Several ranges" for more than one.'));
        }
        parts.forEach(function(p){
          var idx;
          try { idx = L.parsePages(p, n); }
          catch (e) { throw new Error(t('النطاق «' + p + '» غير صحيح بالنسبة لملف فيه ' + n + ' صفحة.', 'The range "' + p + '" is not valid for a file with ' + n + ' pages.')); }
          groups.push({ idx: idx, name: base + '-pages-' + p.replace(/-/g, '_') + '.pdf' });
        });
      }
      L.status(st, 'busy', t('جارٍ التقسيم…', 'Splitting…'));
      var made = [];
      for (var g = 0; g < groups.length; g++) {
        var doc = await PDFLib.PDFDocument.create();
        var pages = await doc.copyPages(src, groups[g].idx);
        pages.forEach(function(p){ doc.addPage(p); });
        doc.setProducer('Last Site Check');
        var bytes = await doc.save();
        made.push({ name: groups[g].name, data: bytes });
      }
      var single = made.length === 1;
      var blob = single ? new Blob([made[0].data], { type: 'application/pdf' }) : L.zip(made);
      var name = single ? made[0].name : base + '-pages.zip';
      L.save(blob, name);
      L.status(st, 'ok', t('تم إنشاء ' + made.length + ' ملفًا من ' + n + ' صفحة. ' + (single ? '' : 'الملفات في أرشيف ZIP، ') + 'الحجم ' + L.bytes(blob.size) + '.',
                           'Made ' + made.length + ' file(s) from ' + n + ' pages. ' + (single ? '' : 'Packed in a ZIP archive, ') + 'size ' + L.bytes(blob.size) + '.'));
      var row = L.el('div', 'dlrow');
      var again = L.el('button', 'btn btn-ghost btn-sm', t('تنزيل مرة أخرى', 'Download again'));
      again.type = 'button';
      again.addEventListener('click', function(){ L.save(blob, name); });
      row.appendChild(again);
      out.textContent = ''; out.appendChild(row);
    }).catch(function(err){
      out.textContent = '';
      L.status(st, 'err', (err && err.message) ? err.message : t('حدثت مشكلة. حاول مرة أخرى.', 'Something went wrong. Try again.'));
    }).then(function(){ go.disabled = !file; });
  });
  L.onLang(sync);
  sync();
})();
