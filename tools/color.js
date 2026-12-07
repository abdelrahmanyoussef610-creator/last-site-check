/* Colour converter: HEX, RGB, HSL, and contrast against white and black. */
(function(){
  'use strict';
  var L = window.LSC, t = L.t;
  var inp = document.getElementById('in');
  var st = document.getElementById('status');
  var out = document.getElementById('out');
  var swatch = document.getElementById('swatch');

  function clamp(n, a, b){ return Math.min(b, Math.max(a, n)); }

  function parse(str){
    var s = String(str || '').trim().toLowerCase();
    var m;
    if ((m = s.match(/^#?([0-9a-f]{3,8})$/))) {
      var h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(function(c){ return c + c; }).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16),
               a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
    }
    if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
      var p = m[1].split(/[,/\s]+/).filter(Boolean).map(parseFloat);
      if (p.length < 3 || p.some(isNaN)) return null;
      return { r: clamp(Math.round(p[0]), 0, 255), g: clamp(Math.round(p[1]), 0, 255), b: clamp(Math.round(p[2]), 0, 255),
               a: p.length > 3 ? clamp(p[3], 0, 1) : 1 };
    }
    if ((m = s.match(/^hsla?\(([^)]+)\)$/))) {
      var q = m[1].split(/[,/\s]+/).filter(Boolean);
      if (q.length < 3) return null;
      var H = parseFloat(q[0]), S = parseFloat(q[1]) / 100, Lg = parseFloat(q[2]) / 100;
      if (isNaN(H) || isNaN(S) || isNaN(Lg)) return null;
      var c = rgbFromHsl(((H % 360) + 360) % 360, clamp(S, 0, 1), clamp(Lg, 0, 1));
      c.a = q.length > 3 ? clamp(parseFloat(q[3]), 0, 1) : 1;
      return c;
    }
    return null;
  }
  function rgbFromHsl(h, s, l){
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
  }
  function hslFromRgb(r, g, b){
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, h = 0, s = 0, d = max - min;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  }
  function lum(r, g, b){
    var f = [r, g, b].map(function(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  }
  function hex2(n){ var s = n.toString(16); return s.length < 2 ? '0' + s : s; }

  function run(){
    var c = parse(inp.value);
    out.textContent = '';
    if (!c) {
      swatch.style.background = 'transparent';
      L.status(st, 'err', t('لم أفهم اللون. جرّب ‎#FFD54A أو rgb(255,213,74) أو hsl(48,100%,64%).', 'That colour is not recognised. Try #FFD54A, rgb(255,213,74) or hsl(48,100%,64%).'));
      return;
    }
    var hexv = '#' + hex2(c.r) + hex2(c.g) + hex2(c.b) + (c.a < 1 ? hex2(Math.round(c.a * 255)) : '');
    var hsl = hslFromRgb(c.r, c.g, c.b);
    var l = lum(c.r, c.g, c.b);
    var cw = (1.05) / (l + 0.05);
    var cb = (l + 0.05) / 0.05;
    var rows = [
      ['HEX', hexv.toUpperCase()],
      ['RGB', c.a < 1 ? 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + c.a + ')' : 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'],
      ['HSL', 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)']
    ];
    swatch.style.background = 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')';
    var table = L.el('table', 'kv');
    var tb = L.el('tbody');
    rows.forEach(function(r){
      var tr = L.el('tr');
      tr.appendChild(L.el('th', null, r[0]));
      var td = L.el('td');
      td.appendChild(L.el('code', null, r[1]));
      var b = L.el('button', 'iconbtn', '⧉'); b.type = 'button'; b.title = t('نسخ', 'Copy');
      b.style.marginInlineStart = '8px';
      b.addEventListener('click', function(){ L.copy(r[1], b); });
      td.appendChild(b);
      tr.appendChild(td);
      tb.appendChild(tr);
    });
    [['contrast', t('التباين مع الأبيض', 'Contrast with white'), cw, '#FFFFFF'],
     ['contrast', t('التباين مع الأسود', 'Contrast with black'), cb, '#000000']].forEach(function(r){
      var tr = L.el('tr');
      tr.appendChild(L.el('th', null, r[1]));
      var td = L.el('td');
      var ratio = (Math.round(r[2] * 100) / 100).toFixed(2) + ':1  ';
      td.appendChild(L.el('code', null, ratio));
      var grade = r[2] >= 7 ? t('AAA للنص العادي', 'AAA for body text') : r[2] >= 4.5 ? t('AA للنص العادي', 'AA for body text') : r[2] >= 3 ? t('AA للنص الكبير فقط', 'AA for large text only') : t('لا يجتاز AA', 'below AA');
      td.appendChild(document.createTextNode(' ' + grade));
      tr.appendChild(td);
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    out.appendChild(table);
    L.status(st, 'ok', t('تم التحويل.', 'Converted.'));
  }

  document.getElementById('go').addEventListener('click', run);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); run(); } });
  L.onLang(function(){ L.status(st, '', ''); });
})();
