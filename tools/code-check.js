/* Code checker: finds the syntax errors a real parser can prove.
   Runs entirely in the page: no upload, no server, no third-party call.
   If something cannot be proved, it says so instead of guessing. */
(function(){
  'use strict';

  var ACORN = (typeof window !== 'undefined' && window.acorn) || null;
  function setAcorn(a){ ACORN = a; }

  /* ---------- small helpers ---------- */
  function lineStarts(code){
    var s = [0], i = code.indexOf('\n');
    while (i >= 0) { s.push(i + 1); i = code.indexOf('\n', i + 1); }
    return s;
  }
  function locAt(starts, pos){
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= pos) lo = mid; else hi = mid - 1;
    }
    return { line: lo + 1, column: pos - starts[lo] + 1 };
  }

  /* ---------- JavaScript, through acorn ---------- */
  var JS_RULES = [
    [/Unterminated string constant|Unterminated string/i,
      'في علامة تنصيص مفتوحة من غير قفلة.', 'اقفل علامة التنصيص اللي بدأت هنا.',
      'A string quote is opened and never closed.', 'Add the closing quote.'],
    [/Unterminated template/i,
      'علامة ` (backtick) مفتوحة من غير قفلة.', 'اقفل الـ ` في آخر النص.',
      'A template literal backtick is never closed.', 'Add the closing backtick.'],
    [/Unterminated comment/i,
      'تعليق /* مفتوح من غير قفلة.', 'اقفل التعليق بـ */.',
      'A /* comment is never closed.', 'Close it with */.'],
    [/Unterminated regular expression|Invalid regular expression/i,
      'تعبير نمطي (regex) فيه مشكلة: غالبًا / ناقصة أو محتواه مش صح.', 'راجع الـ / اللي حوالين النمط.',
      'The regular expression cannot be read.', 'Check the / marks around the pattern.'],
    [/Unexpected end of input/i,
      'الكود خلص وفيه حاجة لسه مفتوحة (قوس { أو ( أو [).', 'اقفل الأقواس الناقصة في آخر الكود.',
      'The code ends while a brace, bracket or parenthesis is still open.', 'Close the bracket that is missing at the end.'],
    [/Identifier '(.+)' has already been declared/i,
      'الاسم ده متعرّف مرتين في نفس المكان.', 'غيّر اسم واحد منهم، أو شيل التعريف التاني.',
      'The same name is declared twice in one scope.', 'Rename one of them, or remove the second declaration.'],
    [/Invalid left-hand side|Assigning to rvalue/i,
      'علامة = في مكان مش مسموح فيه.', 'اتأكد إن الحاجة اللي قبل = هي متغيّر.',
      'Something is assigned to a value that cannot hold one.', 'Put a variable on the left of the =.'],
    [/is a reserved word|Unexpected keyword/i,
      'كلمة محجوزة في اللغة مستخدمة كاسم.', 'غيّر الاسم لكلمة تانية.',
      'A reserved word is used as a name.', 'Use a different name.'],
    [/Duplicate __proto__|Redefinition of property/i,
      'نفس الخاصية متكررة في نفس الكائن.', 'شيل التكرار.',
      'The same property appears twice in one object.', 'Remove the duplicate.'],
    [/Unexpected token/i,
      'حرف مش متوقع في المكان ده.', 'بص على السطر اللي قبله: غالبًا ناقص ; أو ) أو }، أو فيه حرف زيادة.',
      'A token appears where the parser cannot accept it.', 'Check the line above: usually a missing ; ) or }, or an extra character.'],
    [/Invalid or unexpected token/i,
      'فيه حرف مش مسموح بيه هنا.', 'شيل الحرف الغريب أو استبدله بحرف عادي.',
      'A character is not allowed here.', 'Remove the stray character.'],
    [/Cannot use import statement outside a module/i,
      'import مستخدم في ملف عادي مش module.', 'استخدم <script type="module">.',
      'import is used in a plain script.', 'Load the file as a module.'],
    [/await is only valid in async functions/i,
      'await برّه دالة async.', 'حط الكود جوه دالة async أو استخدم .then.',
      'await is used outside an async function.', 'Wrap it in an async function or use .then.']
  ];
  function explainJS(msg){
    for (var i = 0; i < JS_RULES.length; i++) if (JS_RULES[i][0].test(msg)) {
      var r = JS_RULES[i];
      return { ar: r[1], arfix: r[2], en: r[3], enfix: r[4] };
    }
    return { ar: 'المحلّل مش قادر يقرا الكود هنا، والرسالة الأصلية تحت.', arfix: 'شوف الرسالة الأصلية وعدّل المكان ده.',
             en: 'The parser cannot read the code here; its own message is below.', enfix: 'Fix the spot using the original message.' };
  }
  function looksNotPlainJS(code){
    if (/\binterface\s+[A-Za-z_$][\w$]*\s*(<[^>]*>)?\s*\{/.test(code)) return 'ts';
    if (/^\s*(import|export)\s+type\s/m.test(code)) return 'ts';
    if (/^\s*(?:const|let|var)\s+\w+\s*:\s*[A-Za-z_$]/m.test(code)) return 'ts';
    if (/\b(?:enum|namespace)\s+[A-Za-z_$][\w$]*\s*\{/.test(code)) return 'ts';
    if (/<[A-Z][\w.]*(\s[^<>]*)?\/?>/.test(code) && /<\/[A-Z][\w.]*>/.test(code)) return 'jsx';
    if (/<[a-z][\w-]*(\s[^<>]*)?>[\s\S]{0,200}?<\/[a-z][\w-]*>/.test(code) && /=>|\breturn\s*\(/.test(code)) return 'jsx';
    return '';
  }
  function parseJS(code, sourceType){
    return ACORN.parse(code, {
      ecmaVersion: 'latest', sourceType: sourceType, locations: true,
      allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true
    });
  }
  /* Returns {errors:[], notes:[], module:bool}. off = lines before this code inside a bigger file. */
  function checkJS(code, off){
    off = off || 0;
    var out = { errors: [], notes: [], module: false };
    if (!code || !code.trim()) return out;
    if (!ACORN) { out.notes.push({ ar: 'المحلّل (acorn) مش محمّل، فمش قادرين نفحص JavaScript دلوقتي.', en: 'The parser (acorn) did not load, so JavaScript cannot be checked right now.' }); return out; }
    var eScript = null, eModule = null;
    try { parseJS(code, 'script'); return out; } catch (e1) { eScript = e1; }
    try { parseJS(code, 'module'); out.module = true; return out; } catch (e2) { eModule = e2; }
    var e = (eModule && eScript && eModule.pos > eScript.pos) ? eModule : eScript;
    var not = looksNotPlainJS(code);
    if (not) {
      out.notes.push(not === 'ts'
        ? { ar: 'الكود ده شكله TypeScript مش JavaScript عادي، فمش بنفحصه ومش بنقول فيه خطأ. حوّله لـ JavaScript الأول لو تحب نفحصه.', en: 'This looks like TypeScript rather than plain JavaScript, so we do not check it and do not call it wrong. Convert it to JavaScript first if you want it checked.' }
        : { ar: 'الكود ده شكله JSX (React) مش JavaScript عادي، فمش بنفحصه ومش بنقول فيه خطأ.', en: 'This looks like JSX (React) rather than plain JavaScript, so we do not check it and do not call it wrong.' });
      return out;
    }
    var loc = e.loc || locAt(lineStarts(code), e.pos || 0);
    var raw = String(e.message || '').replace(/\s*\(\d+:\d+\)\s*$/, '');
    var ex = explainJS(raw);
    var len = Math.max(1, Math.min(40, (e.raisedAt || 0) - (e.pos || 0)));
    out.errors.push({
      line: loc.line + off, col: loc.column, len: len,
      ar: ex.ar, arfix: ex.arfix, en: ex.en, enfix: ex.enfix, raw: raw, parser: 'acorn ' + (ACORN.version || '')
    });
    return out;
  }

  /* ---------- HTML, with the browser's own tag rules ---------- */
  var VOID = 'area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr'.split(' ');
  /* Elements whose end tag the HTML spec lets you leave out. We never flag those,
     so valid HTML can never be reported as broken. */
  var OPT = 'html head body li dt dd p rt rp optgroup option colgroup thead tbody tfoot tr td th caption'.split(' ');
  var RAWTEXT = 'script style textarea title xmp iframe noembed noframes plaintext'.split(' ');
  function isVoid(n){ return VOID.indexOf(n) >= 0; }
  function isOpt(n){ return OPT.indexOf(n) >= 0; }

  function checkHTML(code, off){
    off = off || 0;
    var errs = [], notes = [], blocks = [];
    if (!code || !code.trim()) return { errors: errs, notes: notes, blocks: blocks };
    if (/<%|<\?php|\{\{|\{%/.test(code)) {
      notes.push({ ar: 'الكود ده فيه وسوم قوالب (PHP أو {{ }} أو {% %}). القوالب مش HTML خالص، فمش بنفحصها.', en: 'This looks like a template (PHP, {{ }} or {% %}). Templates are not plain HTML, so we do not check them.' });
      return { errors: errs, notes: notes, blocks: blocks };
    }
    var starts = lineStarts(code), stack = [], i = 0, n = code.length;
    function loc(pos){ return locAt(starts, pos); }
    function add(pos, ar, arfix, en, enfix, len){
      var l = loc(pos);
      errs.push({ line: l.line + off, col: l.column, len: len || 1, ar: ar, arfix: arfix, en: en, enfix: enfix, raw: '', parser: 'HTML' });
    }
    while (i < n) {
      var lt = code.indexOf('<', i);
      if (lt < 0) break;
      i = lt;
      if (code.substr(i, 4) === '<!--') {
        var ce = code.indexOf('-->', i + 4);
        if (ce < 0) { add(i, 'تعليق <!-- مفتوح ومش مقفول لآخر الكود.', 'اقفل التعليق بـ -->.', 'A <!-- comment is never closed.', 'Close it with -->.', 4); break; }
        i = ce + 3; continue;
      }
      if (code.substr(i, 2) === '<!') {
        var de = code.indexOf('>', i);
        if (de < 0) { add(i, 'وسم <! مش مقفول بـ >.', 'كمّله لحد >.', 'A <! declaration never closes with >.', 'Finish it with >.', 2); break; }
        i = de + 1; continue;
      }
      if (code.substr(i, 2) === '</') {
        var em = /^<\/\s*([a-zA-Z][\w:.-]*)/.exec(code.slice(i, i + 90));
        if (!em) { i += 2; continue; }
        var en = em[1].toLowerCase();
        var gt = code.indexOf('>', i);
        if (gt < 0) { add(i, 'القفلة </' + en + ' مش مقفولة بـ >.', 'اقفلها بـ >.', 'The </' + en + ' tag never closes with >.', 'Add > to close it.', em[0].length); break; }
        if (!isVoid(en) && !isOpt(en)) {
          var idx = -1, k;
          for (k = stack.length - 1; k >= 0; k--) if (stack[k].name === en) { idx = k; break; }
          if (idx < 0) {
            add(i, 'فيه </' + en + '> من غير ما يكون فيه <' + en + '> مفتوح.', 'شيل القفلة دي، أو ضيف <' + en + '> قبلها لو ناقص.', 'There is a </' + en + '> with no <' + en + '> open.', 'Remove it, or add the opening <' + en + '> if it is missing.', em[0].length);
          } else {
            for (k = idx + 1; k < stack.length; k++) {
              if (!isOpt(stack[k].name)) {
                add(i, 'القفلة </' + en + '> جاية و<' + stack[k].name + '> اللي بدأ في سطر ' + stack[k].line + ' لسه مفتوح.', 'قفل <' + stack[k].name + '> قبل القفلة دي.', 'The </' + en + '> arrives while <' + stack[k].name + '> from line ' + stack[k].line + ' is still open.', 'Close <' + stack[k].name + '> before this tag.', em[0].length);
                break;
              }
            }
            stack.length = idx;
          }
        }
        i = gt + 1; continue;
      }
      if (!/[a-zA-Z]/.test(code.charAt(i + 1))) { i++; continue; }
      var tm = /^<([a-zA-Z][\w:.-]*)/.exec(code.slice(i, i + 90));
      if (!tm) { i++; continue; }
      var name = tm[1].toLowerCase();
      /* the tag tokenizer follows the HTML spec states, so a / inside an unquoted
         attribute value is part of the value and never makes the tag self-closing */
      var j = i + tm[0].length, selfClose = false, closed = false, state = 'before';
      while (j < n) {
        var c = code.charAt(j), sp = /\s/.test(c);
        if (state === 'unquoted') {
          if (c === '>') { closed = true; break; }
          if (sp) { state = 'before'; }
          j++; continue;
        }
        if (sp) { j++; continue; }
        if (c === '>') { closed = true; break; }
        if (c === '/' && code.charAt(j + 1) === '>') { selfClose = true; closed = true; j++; break; }
        if (state === 'beforevalue') {
          if (c === '"' || c === "'") {
            var q = code.indexOf(c, j + 1);
            if (q < 0) { add(j, 'علامة تنصيص ' + c + ' في الوسم مش مقفولة.', 'قفل علامة التنصيص ' + c + '.', 'A ' + c + ' quote inside this tag is never closed.', 'Add the closing ' + c + '.', 1); j = n; break; }
            j = q + 1; state = 'aftervalue'; continue;
          }
          state = 'unquoted'; j++; continue;
        }
        if (c === '=') { state = 'beforevalue'; j++; continue; }
        if (state === 'name' || state === 'aftername') { j++; continue; }
        if (state === 'aftervalue') { state = 'before'; continue; }
        state = 'name'; j++;
      }
      if (!closed) { add(i, 'الوسم <' + name + '> مش مقفول بـ >.', 'كمّل الوسم لحد >.', 'The tag <' + name + '> never closes with >.', 'Finish the tag with >.', tm[0].length); break; }
      var attrs = code.slice(i + tm[0].length, j);
      i = j + 1;
      if (RAWTEXT.indexOf(name) >= 0) {
        var closeRe = new RegExp('</\\s*' + name + '\\s*>', 'i');
        var rest = code.slice(i), cm = closeRe.exec(rest);
        if (!cm) { add(lt, '<' + name + '> مفتوح ومش مقفول لآخر الكود.', 'ضيف </' + name + '> بعد المحتوى.', 'The <' + name + '> is never closed.', 'Add </' + name + '> after its content.', tm[0].length); i = n; break; }
        blocks.push({ name: name, attrs: attrs, start: i, end: i + cm.index });
        i = i + cm.index + cm[0].length; continue;
      }
      if (!selfClose && !isVoid(name)) stack.push({ name: name, line: loc(lt).line + off, pos: lt });
    }
    var shown = 0;
    for (var s = 0; s < stack.length; s++) {
      if (isOpt(stack[s].name)) continue;
      if (shown++ >= 8) { errs.push({ line: stack[s].line, col: 1, len: 1, ar: 'وفيه ' + (stack.length - s) + ' وسم تاني مفتوح ومش مقفول.', arfix: 'اقفل الوسوم اللي فاضلة.', en: 'And ' + (stack.length - s) + ' more tags are left open.', enfix: 'Close the tags that are still open.', raw: '', parser: 'HTML' }); break; }
      errs.push({ line: stack[s].line, col: loc(stack[s].pos).column, len: stack[s].name.length + 1, ar: '<' + stack[s].name + '> مفتوح ومش مقفول لآخر الكود.', arfix: 'ضيف </' + stack[s].name + '> في المكان اللي المفروض يقفل فيه.', en: 'The <' + stack[s].name + '> is never closed.', enfix: 'Add </' + stack[s].name + '> where it should end.', raw: '', parser: 'HTML' });
    }
    return { errors: errs, notes: notes, blocks: blocks };
  }

  /* ---------- CSS: only what the grammar makes certain ---------- */
  function cssChunk(code, from, to){
    /* first colon and whether the chunk carries a block, ignoring strings and parens */
    var depth = 0, colon = -1, hasBrace = false, i = from;
    while (i < to) {
      var c = code.charAt(i);
      if (c === '"' || c === "'") { var q = i + 1; while (q < to && code.charAt(q) !== c) { if (code.charAt(q) === '\\') q++; q++; } i = q + 1; continue; }
      if (c === '(') depth++;
      else if (c === ')') { if (depth > 0) depth--; }
      else if (c === '{' || c === '}') hasBrace = true;
      else if (c === ':' && depth === 0 && colon < 0) colon = i;
      i++;
    }
    return { colon: colon, hasBrace: hasBrace };
  }
  function checkCSS(code, off){
    off = off || 0;
    var errs = [], notes = [];
    if (!code || !code.trim()) return { errors: errs, notes: notes };
    if (/\$[A-Za-z_-]+\s*:|@mixin\b|@include\b|@extend\b|@if\b|@each\b|@for\b|#\{/.test(code)) {
      notes.push({ ar: 'الكود ده شكله Sass أو Less مش CSS عادي، فمش بنفحصه ومش بنقول فيه خطأ.', en: 'This looks like Sass or Less rather than plain CSS, so we do not check it and do not call it wrong.' });
      return { errors: errs, notes: notes };
    }
    var starts = lineStarts(code), n = code.length, i = 0;
    var braces = [], parens = [], depth = 0, declStart = 0;
    function loc(pos){ return locAt(starts, pos); }
    function add(pos, ar, arfix, en, enfix, len){
      var l = loc(pos);
      errs.push({ line: l.line + off, col: l.column, len: len || 1, ar: ar, arfix: arfix, en: en, enfix: enfix, raw: '', parser: 'CSS' });
    }
    function checkDecl(a, b){
      if (depth < 1) return;
      var chunk = code.slice(a, b), trimmed = chunk.trim();
      if (!trimmed || trimmed.charAt(0) === '@') return;
      var info = cssChunk(code, a, b);
      if (info.hasBrace) return;
      var startPos = a + chunk.indexOf(trimmed);
      if (info.colon < 0) {
        add(startPos, 'في تعريف من غير : (زي "color red").', 'اكتب الخاصية بعدها : بعدها القيمة.', 'A declaration has no colon (as in "color red").', 'Write property: value.', trimmed.split(/[\s;]/)[0].length);
        return;
      }
      var prop = code.slice(a, info.colon).trim(), val = code.slice(info.colon + 1, b).trim();
      if (!prop) { add(startPos, 'في : من غير اسم خاصية قبله.', 'اكتب اسم الخاصية قبل :.', 'There is a : with no property before it.', 'Put the property name before the :.', 1); return; }
      if (!val && prop.indexOf('--') !== 0) { add(info.colon, 'الخاصية ' + prop + ' من غير قيمة بعد :.', 'اكتب القيمة بعد : أو شيل التعريف.', 'The property ' + prop + ' has no value after the colon.', 'Write a value, or remove the declaration.', 1); }
    }
    while (i < n) {
      var c = code.charAt(i);
      if (c === '/' && code.charAt(i + 1) === '*') {
        var ce = code.indexOf('*/', i + 2);
        if (ce < 0) { add(i, 'تعليق /* مفتوح ومش مقفول.', 'اقفل التعليق بـ */.', 'A /* comment is never closed.', 'Close it with */.', 2); break; }
        i = ce + 2; continue;
      }
      if (c === '"' || c === "'") {
        var q = i + 1;
        while (q < n && code.charAt(q) !== c) { if (code.charAt(q) === '\\') q++; q++; }
        if (q >= n) { add(i, 'علامة تنصيص ' + c + ' مفتوحة ومش مقفولة.', 'اقفل علامة التنصيص.', 'A ' + c + ' quote is never closed.', 'Add the closing quote.', 1); break; }
        i = q + 1; continue;
      }
      if (c === '(') { parens.push(i); i++; continue; }
      if (c === ')') {
        if (!parens.length) add(i, 'في ) من غير ( قبلها.', 'شيل الـ ) الزيادة.', 'There is a ) with no ( before it.', 'Remove the extra ).', 1);
        else parens.pop();
        i++; continue;
      }
      if (c === '{') { braces.push(i); depth++; i++; declStart = i; continue; }
      if (c === '}') {
        if (!braces.length) { add(i, 'في } من غير { قبلها.', 'شيل الـ } الزيادة أو ضيف { قبلها.', 'There is a } with no { before it.', 'Remove it, or add the { that should open the block.', 1); i++; continue; }
        checkDecl(declStart, i);
        braces.pop(); depth--; i++; declStart = i; continue;
      }
      if (c === ';' && !parens.length) { checkDecl(declStart, i); declStart = i + 1; i++; continue; }
      i++;
    }
    checkDecl(declStart, n);
    for (var b = 0; b < braces.length; b++) add(braces[b], 'الـ { دي مفتوحة ومش مقفولة لآخر الكود.', 'ضيف } في آخر البلوك.', 'This { is never closed.', 'Add } at the end of the block.', 1);
    for (var p = 0; p < parens.length; p++) add(parens[p], 'الـ ( دي مفتوحة ومش مقفولة.', 'ضيف ) بعد القيمة.', 'This ( is never closed.', 'Add ) after the value.', 1);
    return { errors: errs, notes: notes };
  }

  /* ---------- pick the language, then check ---------- */
  function detect(code){
    var s = String(code || '').replace(/^\uFEFF/, '').replace(/^\s+/, '');
    if (!s) return { lang: '', why: 'empty' };
    if (/^<!doctype/i.test(s) || /^<html[\s>]/i.test(s)) return { lang: 'html' };
    if (/^<!--/.test(s) || /^<[a-zA-Z][\w:-]*(\s[^<>]*)?>/.test(s)) return { lang: 'html' };
    if (/(^|[^\w$.'"`])(function|const|let|var|return|if|for|while|switch|class|import|export|async|await|new|typeof|document|window|console|require)\b/.test(s) || /=>/.test(s)) return { lang: 'js' };
    if (/^@(media|import|charset|font-face|keyframes|supports|layer|namespace|page|property)\b/i.test(s)) return { lang: 'css' };
    if (/<\/[a-zA-Z][\w:-]*\s*>/.test(s)) return { lang: 'html' };
    if (/[^{};]*\{[^{}]*:[^{}]*\}/.test(s)) return { lang: 'css' };
    return { lang: 'js' };
  }

  /* The one call the page makes: check(code, forcedLang) -> result. */
  function check(code, forced){
    var lang = forced && forced !== 'auto' ? forced : detect(code).lang;
    var res = { lang: lang, errors: [], notes: [] };
    if (!String(code || '').trim()) { res.notes.push({ ar: 'الصق كود الأول.', en: 'Paste some code first.' }); return res; }
    if (lang === 'html') {
      var h = checkHTML(code);
      res.errors = h.errors; res.notes = h.notes;
      /* the JS and CSS written inside the page are checked too, with their real line numbers */
      var starts = lineStarts(code);
      h.blocks.forEach(function(b){
        var body = code.slice(b.start, b.end);
        if (!body.trim()) return;
        var lineOff = locAt(starts, b.start).line - 1;
        if (b.name === 'style') {
          var cs = checkCSS(body, lineOff);
          res.errors = res.errors.concat(cs.errors);
          cs.notes.forEach(function(nt){ res.notes.push({ ar: 'جوه <style>: ' + nt.ar, en: 'Inside <style>: ' + nt.en }); });
        } else if (b.name === 'script') {
          if (/\bsrc\s*=/i.test(b.attrs)) return;
          var type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(b.attrs) || [])[1] || '';
          if (type && !/^(text\/javascript|application\/javascript|module|text\/ecmascript)$/i.test(type)) return;
          var js = checkJS(body, lineOff);
          res.errors = res.errors.concat(js.errors);
          js.notes.forEach(function(nt){ res.notes.push({ ar: 'جوه <script>: ' + nt.ar, en: 'Inside <script>: ' + nt.en }); });
        }
      });
    } else if (lang === 'css') {
      var c2 = checkCSS(code);
      res.errors = c2.errors; res.notes = c2.notes;
    } else {
      var j2 = checkJS(code);
      res.errors = j2.errors; res.notes = j2.notes;
      res.module = j2.module;
    }
    res.errors.sort(function(a, b){ return a.line - b.line || a.col - b.col; });
    return res;
  }

  var API = { check: check, detect: detect, checkJS: checkJS, checkHTML: checkHTML, checkCSS: checkCSS, setAcorn: setAcorn };
  if (typeof window !== 'undefined') window.LSCCheck = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /* ---------- the page ---------- */
  function boot(){
    var L = window.LSC || {};
    var t = L.t || function(ar){ return ar; };
    var $ = function(id){ return document.getElementById(id); };
    var ta = $('code'), go = $('go'), clearBtn = $('clear'), st = $('status'), out = $('out');
    if (!ta || !go || !out) return;
    var last = null;

    var SAMPLES = {
      html: '<!doctype html>\n<html lang="ar">\n<head>\n  <meta charset="utf-8">\n  <title>صفحة تجربة</title>\n</head>\n<body>\n  <h1>مرحبا</h1>\n  <div class="card">\n    <p>نص عادي</p>\n  </span>\n</body>\n</html>\n',
      css: '.card {\n  color: red;\n  background #fff;\n  padding: 8px;\n}\n\n.box {\n  width: 10px;\n}}\n',
      js: 'function greet(name) {\n  const msg = "أهلا " + name;\n  console.log(msg;\n}\n'
    };
    ['html', 'css', 'js'].forEach(function(k){
      var b = $('s-' + k);
      if (b) b.addEventListener('click', function(){
        ta.value = SAMPLES[k];
        var r = document.querySelector('input[name="lang"][value="auto"]');
        if (r) r.checked = true;
        run();
      });
    });

    function esc(s){
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    function langName(l){
      return l === 'html' ? 'HTML' : l === 'css' ? 'CSS' : l === 'js' ? 'JavaScript' : '';
    }

    function renderCode(code, errors){
      var lines = code.split('\n'), byLine = {}, MAX = 3000;
      errors.forEach(function(e){ (byLine[e.line] = byLine[e.line] || []).push(e); });
      var box = L.el ? L.el('div', 'codeview') : document.createElement('div');
      var shown = Math.min(lines.length, MAX);
      for (var idx = 0; idx < shown; idx++) {
        var ln = idx + 1, txt = lines[idx];
        var row = document.createElement('div');
        row.className = 'cl';
        row.id = 'ccl-' + ln;
        var num = document.createElement('span');
        num.className = 'cln';
        num.textContent = ln;
        var cell = document.createElement('span');
        cell.className = 'clt';
        var hits = byLine[ln];
        if (hits && hits.length) {
          row.className += ' bad';
          var parts = [], cur = 0;
          hits.slice().sort(function(a, b){ return a.col - b.col; }).forEach(function(h){
            var col = Math.max(0, (h.col || 1) - 1);
            if (col < cur || col > txt.length) return;
            parts.push(esc(txt.slice(cur, col)));
            var len = Math.max(1, Math.min(h.len || 1, txt.length - col));
            var piece = txt.substr(col, len);
            parts.push('<mark class="caret">' + esc(piece || ' ') + '</mark>');
            cur = col + len;
          });
          parts.push(esc(txt.slice(cur)));
          cell.innerHTML = parts.join('') || '&nbsp;';
        } else {
          cell.textContent = txt === '' ? ' ' : txt;
        }
        row.appendChild(num);
        row.appendChild(cell);
        box.appendChild(row);
      }
      if (lines.length > MAX) {
        var more = document.createElement('div');
        more.className = 'cl more';
        more.textContent = t('… الكود أطول من كده، بنعرض أول ' + MAX + ' سطر بس.', '… the file is longer than that; only the first ' + MAX + ' lines are shown.');
        box.appendChild(more);
      }
      return box;
    }

    function render(){
      out.textContent = '';
      if (!last) return;
      var res = last;
      var head = document.createElement('p');
      head.className = 'resline ' + (res.errors.length ? 'bad' : 'ok');
      var langTxt = langName(res.lang);
      if (res.errors.length) {
        head.textContent = t('لقينا ' + res.errors.length + (res.errors.length === 1 ? ' خطأ' : ' أخطاء') + ' في كود ' + langTxt + '.', 'Found ' + res.errors.length + (res.errors.length === 1 ? ' error' : ' errors') + ' in ' + langTxt + ' code.');
      } else {
        head.textContent = t('مفيش أخطاء نحو في كود ' + langTxt + '.', 'No syntax errors found in ' + langTxt + ' code.');
      }
      out.appendChild(head);

      if (res.notes.length) {
        var nb = document.createElement('div');
        nb.className = 'notebox';
        res.notes.forEach(function(nt){
          var p = document.createElement('p');
          p.textContent = t(nt.ar, nt.en);
          nb.appendChild(p);
        });
        out.appendChild(nb);
      }
      if (res.module) {
        var mb = document.createElement('p');
        mb.className = 'resline soft';
        mb.textContent = t('الكود ده بيتقرا كـ module (فيه import/export أو await في الأول).', 'This reads as an ES module (it uses import/export or top-level await).');
        out.appendChild(mb);
      }

      if (res.errors.length) {
        var ul = document.createElement('ul');
        ul.className = 'errlist';
        res.errors.forEach(function(e){
          var li = document.createElement('li');
          var top = document.createElement('div');
          top.className = 'errtop';
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'errline-btn';
          b.textContent = t('سطر ' + e.line + ' · عمود ' + e.col, 'line ' + e.line + ' · column ' + e.col);
          b.addEventListener('click', function(){
            var target = document.getElementById('ccl-' + e.line);
            if (!target) return;
            target.scrollIntoView({ block: 'center' });
            target.classList.add('flash');
            setTimeout(function(){ target.classList.remove('flash'); }, 1200);
          });
          top.appendChild(b);
          li.appendChild(top);
          var m = document.createElement('p');
          m.className = 'errmsg';
          m.textContent = t(e.ar, e.en);
          li.appendChild(m);
          var f = document.createElement('p');
          f.className = 'errfix';
          f.textContent = t('الإصلاح: ' + e.arfix, 'Fix: ' + e.enfix);
          li.appendChild(f);
          if (e.raw) {
            var raw = document.createElement('p');
            raw.className = 'errraw';
            raw.textContent = t('المحلّل بيقول: ', 'The parser says: ') + e.raw;
            li.appendChild(raw);
          }
          ul.appendChild(li);
        });
        out.appendChild(ul);
      }

      out.appendChild(renderCode(last.code, res.errors));

      if (res.errors.length && L.copyBtn) {
        var row = document.createElement('div');
        row.className = 'dlrow';
        row.appendChild(L.copyBtn(function(){
          return res.errors.map(function(e){ return 'line ' + e.line + ':' + e.col + ' — ' + e.en; }).join('\n');
        }));
        out.appendChild(row);
      }
    }

    function run(){
      var code = ta.value;
      var forced = (document.querySelector('input[name="lang"]:checked') || {}).value || 'auto';
      var d = detect(code);
      if (!code.trim()) {
        last = null;
        out.textContent = '';
        if (L.status) L.status(st, 'err', t('الصق كود الأول.', 'Paste some code first.'));
        return;
      }
      if (forced === 'auto' && !d.lang) {
        last = null; out.textContent = '';
        if (L.status) L.status(st, 'err', t('مش عارفين ده إيه، اختار النوع بنفسك.', 'We cannot tell what this is; pick the language yourself.'));
        return;
      }
      var res = check(code, forced);
      res.code = code;
      last = res;
      if (L.status) {
        if (res.errors.length) L.status(st, 'err', t('لقينا ' + res.errors.length + ' خطأ.', 'Found ' + res.errors.length + '.'));
        else L.status(st, 'ok', t('تمام، مفيش أخطاء نحو.', 'Fine, no syntax errors.'));
      }
      render();
    }

    go.addEventListener('click', run);
    if (clearBtn) clearBtn.addEventListener('click', function(){
      ta.value = ''; last = null; out.textContent = '';
      if (L.status) L.status(st, '', '');
      ta.focus();
    });
    ta.addEventListener('keydown', function(ev){
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); run(); }
    });
    if (L.onLang) L.onLang(function(){ render(); });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
