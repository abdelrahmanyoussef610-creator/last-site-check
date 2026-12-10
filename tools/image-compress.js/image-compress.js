/* Compress images in the page: decode, scale on a canvas, re-encode at the chosen quality.
   Nothing is uploaded, nothing is stored. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var st = document.getElementById('status'), out = document.getElementById('out');
  var go = document.getElementById('go');
  var qEl = document.getElementById('q'), qv = document.getElementById('qv');
  var wEl = document.getElementById('maxw'), fmtEl = document.getElementById('fmt');
  var input = document.getElementById('imgs'), drop = document.getElementById('drop');

  var list = L.fileList({
    list: document.getElementById('flist'), go: go, min: 1, reorder: false,
    accept: function(f){ return /^image\//.test(f.type) || /\.(png|jpe?g|webp|avif|bmp|gif)$/i.test(f.name); }
  });

  function take(fl){
    var r = list.add(fl);
    out.textContent = '';
    if (r.skipped) L.status(st, 'err', t('تجاهلت ' + r.skipped + ' ملفًا ليس صورة.', 'Skipped ' + r.skipped + ' file(s) that are not images.'));
    else L.status(st, '', '');
  }
  input.addEventListener('change', function(){ take(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function(ev){
    drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function(ev){
    drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files); });

  qEl.addEventListener('input', function(){ qv.textContent = qEl.value; });

  /* A browser that will not give us a bitmap still gives us an <img>. */
  function viaImage(file){
    return new Promise(function(res, rej){
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function(){
        URL.revokeObjectURL(url);
        res({ w: img.naturalWidth, h: img.naturalHeight, draw: function(ctx, w, h){ ctx.drawImage(img, 0, 0, w, h); } });
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }

  function decode(file){
    if (!window.createImageBitmap) return viaImage(file);
    return createImageBitmap(file).then(function(bmp){
      return {
        w: bmp.width, h: bmp.height,
        draw: function(ctx, w, h){ ctx.drawImage(bmp, 0, 0, w, h); },
        close: function(){ if (bmp.close) bmp.close(); }
      };
    }, function(){ return viaImage(file); });
  }

  function encode(cv, type, quality){
    return new Promise(function(res, rej){
      cv.toBlob(function(b){ b ? res(b) : rej(new Error('encode')); }, type, quality);
    });
  }

  function outType(file){
    var v = fmtEl.value;
    if (v !== 'keep') return v;
    if (/png/i.test(file.type) || /\.png$/i.test(file.name)) return 'image/png';
    if (/webp/i.test(file.type) || /\.webp$/i.test(file.name)) return 'image/webp';
    return 'image/jpeg';
  }

  function extOf(type){
    if (type === 'image/webp') return 'webp';
    if (type === 'image/png') return 'png';
    return 'jpg';
  }

  function compressOne(file, quality, maxW){
    return decode(file).then(function(img){
      var srcW = img.w, srcH = img.h;
      var scale = (maxW && srcW > maxW) ? maxW / srcW : 1;
      var w = Math.max(1, Math.round(srcW * scale));
      var h = Math.max(1, Math.round(srcH * scale));
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d');
      var type = outType(file);
      /* JPEG has no transparency, so anything see-through would come out black without a floor. */
      if (type === 'image/jpeg'){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
      img.draw(ctx, w, h);
      if (img.close) img.close();
      return encode(cv, type, quality).then(function(blob){
        if (type === 'image/webp' && blob.type !== 'image/webp') return encode(cv, 'image/jpeg', quality);
        return blob;
      }).then(function(blob){
        return { blob: blob, w: w, h: h, srcW: srcW, srcH: srcH };
      });
    });
  }

  function rowFor(file, res, keptOriginal){
    var before = file.size, after = keptOriginal ? file.size : res.blob.size;
    var saved = before > 0 ? Math.round((1 - after / before) * 100) : 0;
    var row = L.el('div', 'fitem');
    row.appendChild(L.el('span', 'fname', file.name));
    row.appendChild(L.el('span', 'fsize', L.bytes(before) + ' → ' + L.bytes(after)));
    row.appendChild(L.el('span', 'fsize', keptOriginal ? t('مش أصغر', 'no smaller') : (saved > 0 ? saved + '٪' : '0٪')));
    row.appendChild(L.el('span', 'fsize', res.w + '×' + res.h));
    var a = document.createElement('a');
    a.className = 'btn btn-ghost btn-sm';
    a.href = URL.createObjectURL(keptOriginal ? file : res.blob);
    a.download = keptOriginal ? file.name : file.name.replace(/\.[a-z0-9]+$/i, '') + '-' + qEl.value + '.' + extOf(res.blob.type);
    a.textContent = t('تنزيل', 'Download');
    row.appendChild(a);
    return row;
  }

  go.addEventListener('click', function(){
    var files = list.items.map(function(it){ return it.file; });
    if (!files.length) return;
    var quality = Math.min(0.95, Math.max(0.4, parseInt(qEl.value, 10) / 100));
    var maxW = parseInt(wEl.value, 10) || 0;
    go.disabled = true;
    out.textContent = '';
    L.status(st, 'busy', t('جارٍ الضغط…', 'Compressing…'));

    var done = [], failed = 0, beforeTotal = 0, afterTotal = 0, i = 0;

    function step(){
      if (i >= files.length) return finish();
      var file = files[i];
      L.status(st, 'busy', t('جارٍ ضغط ' + (i + 1) + ' من ' + files.length + '…', 'Compressing ' + (i + 1) + ' of ' + files.length + '…'));
      compressOne(file, quality, maxW).then(function(res){
        var keptOriginal = res.blob.size >= file.size;
        beforeTotal += file.size;
        afterTotal += keptOriginal ? file.size : res.blob.size;
        done.push({ file: file, res: res, kept: keptOriginal });
      }, function(){ failed++; }).then(function(){ i++; step(); });
    }

    function finish(){
      var rows = L.el('div', 'flist');
      done.forEach(function(d){ rows.appendChild(rowFor(d.file, d.res, d.kept)); });
      out.appendChild(rows);

      var saved = beforeTotal > 0 ? Math.round((1 - afterTotal / beforeTotal) * 100) : 0;
      var msg = t(
        done.length + ' صورة: من ' + L.bytes(beforeTotal) + ' إلى ' + L.bytes(afterTotal) + (saved > 0 ? '، أي أصغر بنسبة ' + saved + '٪.' : '، ولم تصغر.'),
        done.length + ' image(s): ' + L.bytes(beforeTotal) + ' down to ' + L.bytes(afterTotal) + (saved > 0 ? ', ' + saved + '% smaller.' : ', no smaller.')
      );
      if (failed) msg += ' ' + t(failed + ' ملف تعذّرت قراءته.', failed + ' file(s) could not be read.');
      L.status(st, failed && !done.length ? 'err' : 'ok', msg);

      if (done.length > 1){
        var zipRow = L.el('div', 'dlrow');
        var zb = L.el('button', 'btn btn-ghost', t('تنزيل الكل في ملف ZIP', 'Download all as one ZIP'));
        zb.type = 'button';
        zb.addEventListener('click', function(){
          zb.disabled = true;
          Promise.all(done.map(function(d){
            var blob = d.kept ? d.file : d.res.blob;
            return blob.arrayBuffer().then(function(ab){
              return { name: blob === d.file ? d.file.name : d.file.name.replace(/\.[a-z0-9]+$/i, '') + '-' + qEl.value + '.' + extOf(d.res.blob.type), data: new Uint8Array(ab) };
            });
          })).then(function(files){
            L.save(L.zip(files), 'compressed-images.zip');
          }).then(function(){ zb.disabled = false; }, function(){ zb.disabled = false; });
        });
        zipRow.appendChild(zb);
        out.appendChild(zipRow);
      }
      go.disabled = list.size() < 1;
    }

    step();
  });
})();
