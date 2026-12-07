/* Shared helpers for the tool pages. No dependencies, no network calls. */
(function(){
  'use strict';
  var root = document.documentElement;
  var listeners = [];

  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
  function t(ar, en){ return lang() === 'en' ? en : ar; }

  /* site.js flips data-lang; re-render any text this page built in JS. */
  try {
    new MutationObserver(function(){
      var l = lang();
      localizeOptions();
      for (var i = 0; i < listeners.length; i++) { try { listeners[i](l); } catch (e) {} }
    }).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  } catch (e) {}

  function onLang(fn){ if (typeof fn === 'function') listeners.push(fn); }

  /* <select> options cannot carry both languages in markup, so they carry data-ar / data-en. */
  function localizeOptions(){
    var opts = document.querySelectorAll('option[data-ar]');
    for (var i = 0; i < opts.length; i++) {
      var o = opts[i];
      o.textContent = lang() === 'en' ? o.getAttribute('data-en') : o.getAttribute('data-ar');
    }
  }

  /* Load a vendored library once, on demand, so a tool page costs nothing until it is used. */
  var loading = {};
  function load(src){
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = src;
      s.onload = function(){ resolve(true); };
      s.onerror = function(){ delete loading[src]; reject(new Error('load_failed')); };
      document.head.appendChild(s);
    });
    return loading[src];
  }

  function bytes(n){
    if (!isFinite(n) || n < 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB';
  }

  function save(blob, name){
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function status(el, kind, msg){
    if (!el) return;
    el.className = 'tstatus' + (kind ? ' ' + kind : '');
    el.textContent = msg || '';
  }

  function el(tag, cls, txt){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  function copy(text, btn){
    var done = function(ok){
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = ok ? t('تم النسخ', 'Copied') : t('تعذّر النسخ', 'Copy failed');
      setTimeout(function(){ btn.textContent = old; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ fallback(); });
    } else fallback();
    function fallback(){
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        ta.remove(); done(ok);
      } catch (e) { done(false); }
    }
  }

  function copyBtn(getText){
    var b = el('button', 'btn btn-ghost btn-sm', t('نسخ', 'Copy'));
    b.type = 'button';
    b.addEventListener('click', function(){ copy(String(getText() || ''), b); });
    return b;
  }

  /* ---- zip (stored, no compression): the only thing several tools need to hand back more than one file ---- */
  var CRC = null;
  function crcTable(){
    if (CRC) return CRC;
    CRC = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      CRC[n] = c >>> 0;
    }
    return CRC;
  }
  function crc32(u8){
    var tab = crcTable(), c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = tab[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dosTime(d){
    return { t: ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31),
             d: (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31) };
  }
  /* files: [{name, data: Uint8Array}] -> Blob */
  function zip(files){
    var enc = new TextEncoder(), now = dosTime(new Date());
    var parts = [], central = [], offset = 0, total = 0;
    files.forEach(function(f){
      var name = enc.encode(f.name), data = f.data, crc = crc32(data), size = data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, now.t, true); lh.setUint16(12, now.d, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, now.t, true); ch.setUint16(14, now.d, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size; total += size;
    });
    var cdSize = central.reduce(function(a, b){ return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  /* A file list with order controls, used by the PDF tools. */
  /* The "no file chosen" line is bilingual markup, so keep a copy of it and put it back
     rather than writing one language over both. The copy follows the language switch by itself. */
  function fileNote(el){
    if (!el) return function(){};
    var keep = el.cloneNode(true);
    return function(text){
      if (text){ el.textContent = text; return; }
      el.textContent = '';
      for (var i = 0; i < keep.childNodes.length; i++) el.appendChild(keep.childNodes[i].cloneNode(true));
    };
  }

  function fileList(opts){
    var items = [];
    var listEl = opts.list, goEl = opts.go;
    var onChange = opts.onChange || function(){};
    function render(){
      if (!listEl) return;
      listEl.textContent = '';
      items.forEach(function(it, i){
        var li = el('li', 'fitem');
        li.appendChild(el('span', 'fname', it.file.name));
        li.appendChild(el('span', 'fsize', bytes(it.file.size)));
        if (opts.reorder !== false) {
          var up = el('button', 'iconbtn', '↑'); up.type = 'button'; up.title = t('أعلى', 'Up');
          up.disabled = i === 0;
          up.addEventListener('click', function(){ var x = items.splice(i, 1)[0]; items.splice(i - 1, 0, x); render(); });
          var dn = el('button', 'iconbtn', '↓'); dn.type = 'button'; dn.title = t('أسفل', 'Down');
          dn.disabled = i === items.length - 1;
          dn.addEventListener('click', function(){ var x = items.splice(i, 1)[0]; items.splice(i + 1, 0, x); render(); });
          li.appendChild(up); li.appendChild(dn);
        }
        var rm = el('button', 'iconbtn', '✕'); rm.type = 'button'; rm.title = t('إزالة', 'Remove');
        rm.addEventListener('click', function(){ items.splice(i, 1); render(); });
        li.appendChild(rm);
        listEl.appendChild(li);
      });
      if (goEl) goEl.disabled = items.length < (opts.min || 1);
      onChange(items);
    }
    function add(fileList){
      var added = 0, skipped = 0;
      for (var i = 0; i < fileList.length; i++) {
        var f = fileList[i];
        if (opts.accept && !opts.accept(f)) { skipped++; continue; }
        if (opts.single) items.length = 0;
        items.push({ file: f }); added++;
      }
      render();
      return { added: added, skipped: skipped };
    }
    function reset(){ items.length = 0; render(); }
    return { add: add, reset: reset, items: items, render: render, size: function(){ return items.length; } };
  }

  /* "1-3,5" -> zero-based indexes. An empty spec means every page. */
  function parsePages(spec, n){
    spec = String(spec || '').replace(/\s+/g, '');
    if (!spec) { var all = []; for (var i = 0; i < n; i++) all.push(i); return all; }
    var picked = [], seen = {};
    spec.split(',').forEach(function(part){
      if (!part) return;
      var m = part.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) throw new Error('format');
      var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
      if (a < 1 || b > n || a > b) throw new Error('range');
      for (var p = a; p <= b; p++) if (!seen[p]) { seen[p] = 1; picked.push(p - 1); }
    });
    if (!picked.length) throw new Error('range');
    return picked.sort(function(x, y){ return x - y; });
  }

  try { document.addEventListener('DOMContentLoaded', localizeOptions); } catch (e) {}
  localizeOptions();

  window.LSC = {
    lang: lang, t: t, onLang: onLang, load: load, save: save, bytes: bytes,
    status: status, el: el, copy: copy, copyBtn: copyBtn, zip: zip, fileList: fileList,
    parsePages: parsePages, localizeOptions: localizeOptions, fileNote: fileNote
  };
})();
