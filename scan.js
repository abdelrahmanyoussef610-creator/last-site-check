(function(){
  'use strict';
  var form=document.getElementById('scanform'); if(!form) return;
  var root=document.documentElement, inp=document.getElementById('scanurl'), btn=document.getElementById('scanbtn'), out=document.getElementById('scanout');
  var CFG=window.CMS_CONFIG||{};
  var SITE=CFG.siteUrl||'';
  var SCAN=CFG.scanUrl||'';
  var last=null, picked={}, own=false, deepRes=null;   /* deepRes={host,x}: the last deep check, so a language switch redraws it instead of throwing it away */
  function ar(){return root.getAttribute('data-lang')==='ar'}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  var LAT=/[A-Za-z][A-Za-z0-9._\-\/=:;()'*+]*(?: [A-Za-z0-9][A-Za-z0-9._\-\/=:;()'*+]*)*/g;
  var CODE=/<[A-Za-z][^>]*>|[A-Za-z][A-Za-z0-9-]*(?:: ?|=)[^\u0600-\u06FF\n]*[A-Za-z0-9)'";=]/g;
  function bdw(s){var o='',i=0,m;LAT.lastIndex=0;while((m=LAT.exec(s))){o+=esc(s.slice(i,m.index))+'<bdi dir="ltr">'+m[0].split(' ').map(function(t){return '<span class="nb">'+esc(t)+'</span>'}).join(' ')+'</bdi>';i=m.index+m[0].length}return o+esc(s.slice(i))}
  function bd(s){s=String(s==null?'':s);if(!ar())return esc(s);var o='',i=0,m;CODE.lastIndex=0;while((m=CODE.exec(s))){if(m[0].length<30)continue;o+=bdw(s.slice(i,m.index))+'<code class="cd" dir="ltr">'+esc(m[0])+'</code>';i=m.index+m[0].length}return o+bdw(s.slice(i))}
  var SOFT={
    csp:{fail:['لا يوجد هيدر Content-Security-Policy. هذه طبقة حماية إضافية، وغيابها لا يعني أن الموقع مخترق.','No Content-Security-Policy header. This is an extra protective layer, not a sign the site is compromised.'],
         warn:['يوجد Content-Security-Policy لكنه يسمح بسكريبتات داخلية، فحمايته أضعف. هذا تحسين مطلوب وليس عيبًا خطيرًا.','A Content-Security-Policy exists but allows inline scripts, so it protects less. That is an improvement to make, not a serious fault.']},
    cors:{fail:['الـ CORS يسمح لأي موقع مع credentials. راجع الإعداد.','CORS allows any origin together with credentials. Worth reviewing.'],
          warn:['الـ CORS مفتوح لأي موقع (*). هذا مقبول إن كانت البيانات عامة، ولا يحتاج تقييدًا إلا إن وُجدت بيانات خاصة.','CORS is open to any origin (*). That is normal for public data and only needs tightening if the data is private.']}
  };
  function soft(x){var o=SOFT[x.id];if(o&&o[x.status]){var c={};for(var k in x)c[k]=x[k];c.ar=o[x.status][0];c.en=o[x.status][1];return c}return x}
  var NAMES={
    https:['يعمل على HTTPS','HTTPS in use'], http_redirect:['التحويل من HTTP إلى HTTPS','HTTP redirects to HTTPS'], hsts:['هيدر HSTS','HSTS header'],
    redirects:['عدد التحويلات','Number of redirects'], status:['كود حالة HTTP','HTTP status code'], speed:['وقت الاستجابة','Response time'],
    csp:['سياسة أمان المحتوى (CSP)','Content Security Policy'], framing:['منع فتح الموقع داخل إطار','Clickjacking protection'],
    nosniff:['منع تخمين نوع الملفات','No MIME sniffing'], referrer:['سياسة Referrer','Referrer policy'], permissions:['سياسة الصلاحيات','Permissions policy'],
    cors:['إعدادات CORS','CORS settings'], cookies:['إعدادات أمان الكوكيز','Cookie security flags'], banner:['إصدار السيرفر في الهيدرز','Server version in headers'],
    title:['عنوان الصفحة','Page title'], description:['وصف الصفحة (Meta)','Meta description'], viewport:['وسم Viewport للهاتف','Mobile viewport tag'], lang:['وسم لغة الصفحة','Page language tag'], content:['محتوى الصفحة','Page content'],
    securitytxt:['ملف security.txt','security.txt file'], legal:['روابط الشروط والخصوصية','Terms and privacy links'], cookienotice:['إشعار الكوكيز','Cookie notice']
  };
  var SECTIONS=[
    {ar:'الاتصال والشهادة',en:'Connection and response',ids:['https','http_redirect','hsts','redirects','status','speed']},
    {ar:'هيدرز الحماية',en:'Protective headers',ids:['csp','framing','nosniff','referrer','permissions']},
    {ar:'الكوكيز والمعلومات المكشوفة',en:'Cookies and exposure',ids:['cors','cookies','banner']},
    {ar:'السيو والموبايل',en:'SEO and mobile',ids:['title','description','viewport','lang','content']},
    {ar:'السياسات والتواصل',en:'Policies and contact',ids:['securitytxt','legal','cookienotice']}
  ];
  var HDRIDS=['csp','framing','nosniff','referrer','permissions'];
  /* what the fix pack can build, and what it can only name. Same lists as fixers.js. */
  var PICK={title:1,description:1,viewport:1,lang:1,legal:1,cookienotice:1,csp:1,framing:1,nosniff:1,referrer:1,permissions:1,hsts:1,http_redirect:1,securitytxt:1};
  var ONLYMANUAL={https:1,redirects:1,status:1,speed:1,cors:1,cookies:1,banner:1,content:1};
  if(window.LSCFix){PICK={};ONLYMANUAL={};var k;
    for(k in window.LSCFix.IN_HTML)PICK[k]=1;for(k in window.LSCFix.IN_HEADERS)PICK[k]=1;
    for(k in window.LSCFix.IN_REDIRECTS)PICK[k]=1;for(k in window.LSCFix.IN_FILE)PICK[k]=1;
    for(k in window.LSCFix.MANUAL)ONLYMANUAL[k]=1;}
  function canPick(x){return !!PICK[x.id]&&(x.status==='fail'||x.status==='warn')}
  function isManual(x){return !!ONLYMANUAL[x.id]&&(x.status==='fail'||x.status==='warn')}
  var NOHDR={
    'github.io':'GitHub Pages','gitlab.io':'GitLab Pages','codeberg.page':'Codeberg Pages','neocities.org':'Neocities',
    'blogspot.com':'Blogger','wordpress.com':'WordPress.com','carrd.co':'Carrd','notion.site':'Notion Sites',
    'wixsite.com':'Wix','webflow.io':'Webflow','readthedocs.io':'Read the Docs','surge.sh':'Surge',
    'tiiny.site':'Tiiny','000webhostapp.com':'000webhost','weebly.com':'Weebly','tumblr.com':'Tumblr','medium.com':'Medium'
  };
  var CAPID={}, FIXTXT=[];
  function hostBrand(h){
    h=String(h||'').toLowerCase().replace(/^www\./,'');
    for(var k in NOHDR){ if(h===k||h.slice(-(k.length+1))==='.'+k) return NOHDR[k]; }
    return '';
  }
  function ceiling(d){
    var byId={},app=0,earned=0;
    d.checks.forEach(function(c){byId[c.id]=c;if(c.status==='na')return;app+=c.weight;if(c.status==='pass')earned+=c.weight;else if(c.status==='warn')earned+=c.weight/2;});
    var allFail=HDRIDS.every(function(id){return byId[id]&&byId[id].status==='fail'});
    var brand=hostBrand(d.host), capped=allFail&&!!brand, imp=0, list=[];
    if(capped){HDRIDS.forEach(function(id){var c=byId[id];if(c&&c.status==='fail'){imp+=c.weight;list.push({id:id,w:c.weight})}})}
    var max=app-imp;
    return {capped:capped,brand:brand,hedged:allFail&&!brand,imp:imp,list:list,
      rel:max>0?Math.round(earned/max*100):0, cap:app>0?Math.round(max/app*100):0};
  }
  var CSPD="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
  var HDRLINES=[
    'Content-Security-Policy: '+CSPD,
    'X-Frame-Options: DENY',
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Strict-Transport-Security: max-age=31536000'
  ];
  function hdrText(){return HDRLINES.join('\n')}
  function headersFile(){return '/*\n'+HDRLINES.map(function(l){return '  '+l}).join('\n')+'\n'}
  function workerCode(){
    return [
      'export default {',
      '  async fetch(request) {',
      '    const res = await fetch(request);',
      '    const h = new Headers(res.headers);'
    ].concat(HDRLINES.map(function(l){
      var i=l.indexOf(': '); return '    h.set('+JSON.stringify(l.slice(0,i))+', '+JSON.stringify(l.slice(i+2))+');';
    })).concat([
      '    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });',
      '  }',
      '};'
    ]).join('\n');
  }
  function opt(i,title,body,code){
    FIXTXT[i]=code;
    return '<details'+(i===0?' open':'')+'><summary>'+esc(title)+'</summary>'+body+
      '<pre dir="ltr">'+esc(code)+'</pre>'+
      '<button class="btn btn-ghost btn-sm" type="button" data-copy="'+i+'">'+esc(ar()?'انسخ الكود':'Copy the code')+'</button></details>';
  }
  function fixPanel(brand,imp){
    FIXTXT=[];
    var ar_=ar();
    var t1=ar_?'نقل الاستضافة: الأسهل وبدون دومين':'Move the host: easiest, no domain needed';
    var b1='<p>'+esc(ar_?'يدعم Netlify وCloudflare Pages ملفًا باسم _headers في جذر الموقع، مجانًا. ارفع ملفات موقعك كما هي، وأضف هذا الملف في الجذر. وقد تحقق فاحصنا من ذلك فعليًا.':'Netlify and Cloudflare Pages support a file called _headers at the site root, for free. Upload the same files, add this file at the root, done. Our own check verified this on a real site.')+'</p>';
    var t2=ar_?'أبقِ الموقع على GitHub وأضف دومينًا على Cloudflare':'Keep GitHub Pages and put a Cloudflare domain in front';
    var b2='<p>'+esc(ar_?'تحتاج دومينًا تملكه. أضفه في Cloudflare، وأنشئ CNAME إلى GitHub Pages، ثم Rules ← Transform Rules ← Modify Response Header ← Add، وأضف هذه الهيدرز. لا حاجة إلى Worker.':'You need a domain you own. Add it to Cloudflare, CNAME it to GitHub Pages, then Rules - Transform Rules - Modify Response Header - Add, and set these headers. No Worker needed.')+'</p>';
    var t3=ar_?'Worker جاهز':'A ready Worker';
    var b3='<p>'+esc(ar_?'الفكرة نفسها، لكن بكود: Workers &amp; Pages ← Create Worker، الصق الكود، واربطه بمسار الدومين.':'Same domain route, but in code: Workers &amp; Pages - Create Worker, paste the code, attach it to a route on your domain.')+'</p>';
    return '<div class="fixbox"><h4>'+esc(ar_?'احصل على '+imp+' نقطة الآن':'Earn those '+imp+' points now')+'</h4>'+
      '<p class="fixlead">'+esc(ar_?brand+' لا يسمح بإضافة هيدرز الحماية، لذا يجب إضافتها من الخارج. ثلاث طرق، جميعها مجانية:':brand+' will not let you set protective headers, so put them in front. Three routes, all free:')+'</p>'+
      opt(0,t1,b1,headersFile())+
      opt(1,t2,b2,hdrText())+
      opt(2,t3,b3,workerCode())+
      '</div>';
  }
  function ceilBlock(ce,score){
    if(ce.capped){
      return '<div class="sc-ceil"><h4>'+esc(ar()?'السقف على هذه الاستضافة '+ce.cap+'%':'This host caps the score at '+ce.cap+'%')+'</h4>'+
        '<p>'+esc(ar()?'درجتك '+score+'% من 100. أما ما يمكن تحقيقه فعليًا على هذه الاستضافة فهو '+ce.rel+'%. والنقاط الـ'+ce.imp+' الناقصة هي هيدرز الحماية، و'+ce.brand+' لا يتيح إضافتها من الموقع نفسه.':'Your score is '+score+' out of 100. Against what this host allows: '+ce.rel+'%. The missing '+ce.imp+' points are the protective headers, and '+ce.brand+' does not let the site set them itself.')+'</p>'+
        fixPanel(ce.brand,ce.imp)+'</div>';
    }
    if(ce.hedged){
      return '<div class="sc-ceil"><h4>'+esc(ar()?'لا يوجد أي هيدر حماية في الاستجابة':'No protective headers at all')+'</h4><p>'+esc(ar()?'إذا كانت الاستضافة مجانية مثل GitHub Pages، فهذا هو السبب غالبًا: لا تتيح إضافتها. والحلول أدناه تعمل مع أي استضافة.':'If the host is a free one like GitHub Pages, that is usually why: it does not let you set them. The same fixes below work on any host.')+'</p>'+fixPanel(ar()?'الاستضافة':'The host',28)+'</div>';
    }
    return '';
  }
  var ERR={
    bad_url:['هذا ليس رابط موقع صحيح. راجعه وحاول مرة أخرى.','That does not look like a website link. Check it and try again.'],
    bad_scheme:['نفحص روابط http و https فقط.','Only http and https links can be checked.'],
    credentials:['لا يمكن فحص رابط يحتوي على اسم مستخدم وكلمة مرور.','Links with a username or password are not allowed.'],
    bad_port:['نفحص المنافذ القياسية فقط (80 و 443).','Only the standard ports (80 and 443) are allowed.'],
    bad_host:['اسم الموقع غير صحيح.','That site name is not valid.'],
    ip_literal:['لا نفحص عناوين IP، أدخل اسم موقع.','IP addresses are not checked. Enter a site name.'],
    internal_host:['نفحص المواقع العامة فقط. العناوين الخاصة وlocalhost غير مسموحة.','We can only check public websites. Private and local addresses are not allowed.'],
    private_address:['نفحص المواقع العامة فقط. العناوين الخاصة وlocalhost غير مسموحة.','We can only check public websites. Private and local addresses are not allowed.'],
    no_dns:['الموقع غير موجود (الدومين لا يُرجع عنوانًا).','That site was not found (the domain does not resolve).'],
    owner_site:['لا يُسمح بفحص مواقع مالك الأداة.','The tool owner\'s own sites cannot be checked.'],
    timeout:['تأخر الموقع في الاستجابة فأوقفنا الفحص. حاول مرة أخرى، أو تأكد أن الموقع يعمل.','The site took too long to answer, so we stopped. Try again, or check that the site is up.'],
    fetch_failed:['تعذّر الوصول إلى الموقع. قد يكون متوقفًا أو يمنع الطلبات الآلية. لا درجة لأننا لا نخمّن.','We could not reach this site. It may be down, or it may block automated requests. No score, because we do not guess.'],
    too_many_redirects:['الموقع يعيد التوجيه أكثر من 5 مرات. لا درجة.','The site redirects more than 5 times. No score.'],
    rate_limited:['عدد الفحوصات كبير في وقت قصير. انتظر قليلًا وحاول مرة أخرى.','Too many checks in a short time. Please wait a little and try again.'],
    daily_cap:['وصلت الأداة إلى الحد اليومي. حاول غدًا.','The tool hit its daily limit. Try tomorrow.'],
    origin:['تعمل الأداة من موقعها الرسمي فقط.','The tool only works from its own site.'],
    network:['تعذّر الوصول إلى خدمة الفحص. تحقق من اتصالك ثم أعد المحاولة.','We could not reach the checking service. Check your connection and try again.'],
    service_busy:['خدمة الفحص مشغولة الآن ولم تُكمل الطلب. أعد المحاولة بعد دقيقة.','The checking service is busy right now and did not finish the request. Try again in a minute.'],
    client_timeout:['استغرق الفحص وقتًا أطول من المعتاد فأوقفناه. أعد المحاولة، أو افحص صفحة أخف.','The check took longer than usual, so we stopped it. Try again, or check a lighter page.']
  };

  var FIXMAP={
    csp:['سياسة أمان المحتوى (CSP) سطر يخبر المتصفح بمصادر السكريبتات والأنماط والصور المسموح بها. تمنع أن ينفّذ المتصفح سكريبتًا أُقحم في الصفحة من مصدر غريب، وهو أشهر طريق لسرقة جلسة الزائر أو تحويله إلى موقع آخر. للإصلاح: أنشئ ملفًا باسم _headers في جذر المشروع على Cloudflare Pages أو Netlify، وأضف فيه سطر Content-Security-Policy: default-src \'self\'، ثم اسمح بالنطاقات التي تستخدمها فعلًا مثل الخطوط والمكتبات والإعلانات حتى لا تتعطل الصفحة. على سيرفر عادي يُضاف السطر نفسه في إعداد السيرفر.',
         'Content Security Policy is one line in which the page tells the browser which sources its scripts, styles and images may come from. It stops the browser running a script that was slipped into the page from elsewhere, the usual way a visitor session is stolen or a visitor is redirected. To fix it: create a file named _headers in the project root on Cloudflare Pages or Netlify and add Content-Security-Policy: default-src \'self\', then allow the hosts you actually use, such as fonts, libraries and ads, so the page keeps working. On a normal server the same line goes in the server configuration.'],
    framing:['سطر يمنع أي موقع آخر من فتح صفحتك داخل إطار مخفي. بدونه يستطيع أحدهم أن يضع صفحتك الشفافة فوق صفحته ويخدع الزائر لينقر ما لا يراه. للإصلاح: أضف في _headers السطر X-Frame-Options: SAMEORIGIN، أو frame-ancestors \'self\' داخل سياسة CSP.',
         'One line that stops another site from opening your page inside a hidden frame. Without it someone can lay your page invisibly over their own and trick a visitor into clicking what they cannot see. To fix it: add X-Frame-Options: SAMEORIGIN to _headers, or frame-ancestors \'self\' inside the CSP.'],
    nosniff:['سطر يمنع المتصفح من تخمين نوع الملف حين يرسل السيرفر نوعًا خاطئًا. بدونه قد ينفّذ المتصفح ملفًا على أنه سكريبت لأنه خمّن نوعه. للإصلاح: أضف في _headers السطر X-Content-Type-Options: nosniff.',
         'One line that stops the browser guessing a file type when the server sends the wrong one. Without it the browser can run a file as a script because it guessed what the file was. To fix it: add X-Content-Type-Options: nosniff to _headers.'],
    referrer:['سطر يحدد كم من عنوان صفحتك يُرسل مع الزائر حين ينتقل إلى موقع آخر. بدونه يصل العنوان كاملًا، بما فيه أي معرّف أو معلومة خاصة فيه. للإصلاح: أضف في _headers السطر Referrer-Policy: strict-origin-when-cross-origin.',
         'One line that decides how much of your page address travels with a visitor when they click through to another site. Without it the whole address arrives, including any identifier or private detail in it. To fix it: add Referrer-Policy: strict-origin-when-cross-origin to _headers.'],
    permissions:['سطر يحدد ما يُسمح للصفحة بطلبه من أجهزة الزائر: الكاميرا والميكروفون والموقع. بدونه يستطيع أي سكريبت داخل الصفحة أن يطلبها من الزائر. للإصلاح: أضف في _headers السطر Permissions-Policy: camera=(), microphone=(), geolocation=().',
         'One line that decides what the page may ask a visitor device for: camera, microphone and location. Without it any script on the page can ask for them. To fix it: add Permissions-Policy: camera=(), microphone=(), geolocation=() to _headers.'],
    hsts:['سطر يجعل المتصفح يستخدم HTTPS مع موقعك دائمًا، حتى لو كتب الزائر العنوان دون s. يمنع اعتراض أول طلب وتحويله إلى نسخة غير مشفرة. للإصلاح: أضف في _headers السطر Strict-Transport-Security: max-age=31536000; includeSubDomains، بعد التأكد أن كل صفحات الموقع تعمل على HTTPS.',
         'One line that makes the browser always use HTTPS with your site, even when a visitor types the address without the s. It stops the first request being intercepted and turned into an unencrypted one. To fix it: add Strict-Transport-Security: max-age=31536000; includeSubDomains to _headers, once every page on the site works over HTTPS.'],
    http_redirect:['تحويل يرسل من كتب العنوان دون s إلى النسخة المشفرة تلقائيًا. بدونه يبدأ بعض الزوار على نسخة غير مشفرة. للإصلاح: على Cloudflare Pages أو Netlify أضف في _redirects السطر http://example.com/* https://example.com/:splat 301! بعد استبدال example.com بدومينك؛ وعلى سيرفر عادي أضف إعادة توجيه 301 في إعداد السيرفر، وعلى Cloudflare مع دومين خاص فعّل Always Use HTTPS.',
         'A redirect that sends anyone who types the address without the s to the encrypted version. Without it some visitors start on an unencrypted copy. To fix it: on Cloudflare Pages or Netlify add http://example.com/* https://example.com/:splat 301! to _redirects, with your own domain in place of example.com; on a normal server add a 301 redirect in the server configuration; on Cloudflare with a custom domain, turn on Always Use HTTPS.'],
    cookies:['خصائص تُضاف إلى الكوكي عند إعداده في الكود: Secure وHttpOnly وSameSite. تمنع أن يقرأ سكريبت الكوكي، وتمنع إرسالها عبر اتصال غير مشفر، وتمنع استخدامها من موقع آخر. للإصلاح: في الكود الذي يضبط الكوكي أضف Secure وHttpOnly وSameSite=Lax، وتأكد أن الموقع يعمل على HTTPS أولًا.',
         'Three settings added where the cookie is created in code: Secure, HttpOnly and SameSite. They stop a script reading the cookie, stop it travelling over an unencrypted connection, and stop another site using it. To fix it: where your code sets the cookie add Secure, HttpOnly and SameSite=Lax, and make sure the site runs on HTTPS first.'],
    securitytxt:['ملف صغير يعرّف من وجد ثغرة بكيفية إبلاغك وبعنوان تواصل معتمد. بدونه لا يعرف الباحث إلى أين يكتب، وقد ينشر المشكلة بدلًا من إبلاغك. للإصلاح: أنشئ ملفًا في المسار /.well-known/security.txt يحتوي سطر Contact: mailto:بريدك وسطر Expires: بتاريخ لاحق.',
         'A small file that tells someone who finds a vulnerability how to report it and which contact is the official one. Without it a researcher does not know where to write and may publish the problem instead of telling you. To fix it: create /.well-known/security.txt with a Contact: mailto: line for your address and an Expires: line with a future date.'],
    cors:['إعداد يحدد أي المواقع يحق لها قراءة ردود موقعك من المتصفح. تركه مفتوحًا لأي موقع مقبول للبيانات العامة، وخطر إن كانت الردود خاصة. للإصلاح: على سيرفر تملكه استبدل النجمة في Access-Control-Allow-Origin بالنطاق المحدد الذي يحتاج القراءة.',
         'A setting that decides which other sites may read your responses in a browser. Leaving it open to any site is fine for public data and risky for private data. To fix it: on a server you control, replace the star in Access-Control-Allow-Origin with the exact domain that needs to read it.']
  };
  function fixOf(x){
    if(x.status!=='fail'&&x.status!=='warn')return '';
    var m=FIXMAP[x.id];
    if(m)return ar()?m[0]:m[1];
    return ar()?(x.fixAr||''):(x.fixEn||'');
  }
  var ST={pass:['✓','ناجح','Pass'],warn:['!','تحذير','Warning'],fail:['✕','فشل','Fail'],na:['–','غير منطبق','N/A']};
  var ORDER={fail:0,warn:1,na:2,pass:3};
  function col(p){return p>=80?'#59d98b':p>=60?'#ffc766':'#ff7a68'}
  function nm(id){var n=NAMES[id]||[id,id];return ar()?n[0]:n[1]}
  function showErr(code){var e=ERR[code]||ERR.network;out.innerHTML='<div class="sc-err">'+esc(ar()?e[0]:e[1])+'</div>'}
  function rowf(x){
    var s=ST[x.status]||ST.na;
    x=soft(x);
    return '<div class="chk '+x.status+'"><div class="ic" title="'+esc(ar()?s[1]:s[2])+'">'+s[0]+'</div><div><h3>'+esc(nm(x.id))+'</h3><p>'+bd(ar()?x.ar:x.en)+'</p></div><div class="wt">'+(x.status==='na'?'':esc((ar()?'الوزن ':'weight ')+x.weight))+'</div>'+
      (fixOf(x)?'<div class="fix" style="grid-column:1/-1">'+bd(ar()?'الحل: '+fixOf(x):'Fix: '+fixOf(x))+'</div>':'')+
      (CAPID[x.id]?'<div class="captag" style="grid-column:1/-1">'+esc(ar()?'غير متاح على هذه الاستضافة':'Not available on this host')+'</div>':'')+
      (canPick(x)?'<label class="pick"><input type="checkbox" class="pickbox" value="'+esc(x.id)+'"><span>'+esc(ar()?'أصلح دي':'Fix this')+'</span></label>':
       isManual(x)?'<div class="pick-manual">'+esc(ar()?'محتاجة السيرفر، مش بملف':'Needs the server, not a file')+'</div>':'')+'</div>';
  }
  function render(d){
    /* the consent belongs to the site it was given for: a different site starts clean */
    if(last&&last.host&&d.host&&last.host!==d.host) own=false;
    last=d; var c={pass:0,warn:0,fail:0,na:0};
    d.checks.forEach(function(x){if(c[x.status]!=null)c[x.status]++});
    var byId={}; d.checks.forEach(function(x){byId[x.id]=x});
    var used={};
    var ce=ceiling(d); CAPID={}; if(ce.capped)ce.list.forEach(function(o){CAPID[o.id]=1});
    var h='<div class="card"><div class="sc-top"><div class="sc-ring" style="--p:'+d.score+';--c:'+col(d.score)+'"><div><span><b>'+d.score+'%</b><small>'+esc(d.grade)+'</small></span></div></div>'+
      '<div class="sc-meta"><h2>'+esc(d.host)+'</h2><p>'+esc(ar()?'فُحص الآن، دون أي تخمين.':'Checked just now. Nothing is guessed.')+'</p><div class="sc-counts">'+
      '<span class="pill fail">'+esc(ar()?'فشل ':'fail ')+c.fail+'</span><span class="pill warn">'+esc(ar()?'تحذير ':'warn ')+c.warn+'</span><span class="pill pass">'+esc(ar()?'ناجح ':'pass ')+c.pass+'</span><span class="pill na">'+esc(ar()?'غير منطبق ':'n/a ')+c.na+'</span></div></div></div>'+
      '<p class="sc-gline">'+esc(ar()?'الحرف اختصار للدرجة من 100. ويغطي هذه الفحوصات الـ21 فقط، وليس حكمًا على أمان الموقع.':'The letter is the score out of 100 in short form. It covers these 21 checks only, and it is not a verdict on whether the site is safe.')+'</p>'+
      ceilBlock(ce,d.score)+
      '<div id="deepboxslot"></div>'+
      '<div class="fixbar" id="fixbar" hidden><div class="fixbar-t">'+esc(ar()?'المختار: ':'Selected: ')+'<b id="fixcount">0</b></div>'+
      '<button class="btn btn-ghost btn-sm" type="button" id="fixall">'+esc(ar()?'اختر الكل':'Select all')+'</button>'+
      '<button class="btn btn-gold btn-sm" type="button" id="fixgo" disabled>'+esc(ar()?'أصلح المختار':'Fix the selected')+'</button></div>'+
      '<p class="sc-sum">'+esc(ar()?'نعرض أولًا ما يحتاج إلى إصلاح، ثم ما نجح.':'What needs work comes first, then what passed.')+'</p>';

    SECTIONS.forEach(function(sec){
      var rows=sec.ids.map(function(id){if(byId[id]){used[id]=1;return byId[id]}return null}).filter(Boolean);
      if(!rows.length)return;
      rows.sort(function(a,b){return ORDER[a.status]-ORDER[b.status]||b.weight-a.weight});
      h+='<h2 class="sc-sec-h">'+esc(ar()?sec.ar:sec.en)+'</h2><div class="sc-list">'+rows.map(rowf).join('')+'</div>';
    });
    var extra=d.checks.filter(function(x){return !used[x.id]});
    if(extra.length){extra.sort(function(a,b){return ORDER[a.status]-ORDER[b.status]||b.weight-a.weight});h+='<div class="sc-list">'+extra.map(rowf).join('')+'</div>'}

    h+='<p class="note">'+esc(ar()?'الدرجة = أوزان الفحوصات الناجحة (والتحذير بنصف وزنه) مقسومة على أوزان الفحوصات المنطبقة. الفحص غير المنطبق لا يُحتسب.':'Score = the weight of the checks that passed (a warning counts half) divided by the weight of the checks that apply. A check that does not apply is left out.')+'</p>'+
      '<div class="sc-actions"><button class="btn btn-gold btn-sm" type="button" id="sh-img">'+esc(ar()?'نزّل صورة النتيجة':'Download result image')+'</button>'+
      '<button class="btn btn-ghost btn-sm" type="button" id="sh-link">'+esc(ar()?'انسخ رابط الفحص':'Copy check link')+'</button>'+
      '<button class="btn btn-ghost btn-sm" type="button" id="sh-txt">'+esc(ar()?'انسخ الملخص':'Copy summary')+'</button></div>'+
      '<div class="sc-src">'+esc(ar()?'فُحص بواسطة Last Site Check':'Checked with Last Site Check')+' · <a href="'+(SITE||'index.html')+'">'+esc(ar()?'افحص موقعًا آخر':'Check another site')+'</a></div>'+adSlot('result')+'</div>';
    out.innerHTML=h;
    document.getElementById('sh-img').addEventListener('click',function(){card(d)});
    document.getElementById('sh-link').addEventListener('click',function(){copy(shareLink(d),this)});
    document.getElementById('sh-txt').addEventListener('click',function(){copy(summary(d),this)});
    adLoad();
    wireFix(d);
    Array.prototype.forEach.call(out.querySelectorAll('[data-copy]'),function(b){b.addEventListener('click',function(){copy(FIXTXT[Number(b.getAttribute('data-copy'))]||'',b)})});
    var dk=document.getElementById('deepboxslot'); if(dk){dk.innerHTML=deepBlock(d.host);
      var cb=document.getElementById('ownchk'), db=document.getElementById('deepbtn');
      var need=document.getElementById('deepneed');
      /* the button stays live even when the box is unticked: a disabled button
         answers a click with nothing at all, and "nothing happened" is the
         worst thing a check can say */
      function clearNeed(){ if(need){need.textContent='';need.hidden=true;} }
      clearNeed();
      if(cb&&db){cb.addEventListener('change',function(){own=cb.checked;clearNeed()})}
      if(db){db.addEventListener('click',function(){
        if(!own){
          if(need){need.textContent=ar()?'قبل الفحص العميق، علّم المربع فوق لتؤكد أنك مالك الموقع أو لديك تصريح بفحصه.':'Before the deep check, tick the box above to confirm you own the site or have permission to check it.';need.hidden=false;try{need.scrollIntoView({block:'nearest'})}catch(e){}}
          return;
        }
        clearNeed();
        runDeep(d.host)})}
      /* a deep check already run for this site is drawn again in the new language,
         not rebuilt empty: the slow part of the page should not die on a toggle */
      if(deepRes&&deepRes.host===d.host)renderDeep(deepRes.x);
    }
  }
  function wireFix(d){
    var bar=document.getElementById('fixbar'); if(!bar)return;
    var boxes=Array.prototype.slice.call(out.querySelectorAll('.pickbox'));
    if(!boxes.length)return;
    bar.hidden=false;
    var go=document.getElementById('fixgo'), cnt=document.getElementById('fixcount'), all=document.getElementById('fixall');
    /* the language switch redraws the whole report; the ticks already made stay ticked */
    boxes.forEach(function(b){b.checked=!!picked[b.value]});
    function chosen(){return boxes.filter(function(b){return b.checked}).map(function(b){return b.value})}
    function sync(){
      var n=chosen().length; cnt.textContent=n;
      go.disabled=!n;
      all.textContent=ar()?(n===boxes.length?'ألغِ الكل':'اختر الكل'):(n===boxes.length?'Clear all':'Select all');
      picked={}; boxes.forEach(function(b){if(b.checked)picked[b.value]=1});
    }
    boxes.forEach(function(b){b.addEventListener('change',sync)});
    all.addEventListener('click',function(){
      var on=chosen().length!==boxes.length;
      boxes.forEach(function(b){b.checked=on}); sync();
    });
    go.addEventListener('click',function(){
      var url=(d.finalUrl||d.url||('https://'+d.host));
      location.href='fix?u='+encodeURIComponent(url)+'&ids='+encodeURIComponent(chosen().join(','));
    });
    sync();
  }
  function shareLink(d){return SITE+'?u='+encodeURIComponent(d.host)}
  function summary(d){
    var f=d.checks.filter(function(x){return x.status==='fail'}).map(function(x){return nm(x.id)});
    return (ar()?'فحص '+d.host+': '+d.score+'% ('+d.grade+')'+(f.length?'\nنواقص: '+f.join('، '):'')+'\nافحص موقعك: '+shareLink(d)
      :'Check of '+d.host+': '+d.score+'% ('+d.grade+')'+(f.length?'\nFailed: '+f.join(', '):'')+'\nCheck your site: '+shareLink(d));
  }
  function copy(t,b){
    function done(){var o=b.textContent;b.textContent=ar()?'تم النسخ ✓':'Copied ✓';setTimeout(function(){b.textContent=o},1600)}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){fb()})}else fb();
    function fb(){var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}a.remove()}
  }
  function card(d){
    var W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d');
    var rtl=ar();
    var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1B2240');g.addColorStop(1,'#12172B');x.fillStyle=g;x.fillRect(0,0,W,H);
    function draw(img){
      if(img){x.save();x.beginPath();x.roundRect?x.roundRect(60,60,96,96,24):x.rect(60,60,96,96);x.clip();x.drawImage(img,60,60,96,96);x.restore()}
      x.textBaseline='alphabetic';x.direction='ltr';x.textAlign='left';x.fillStyle='#E8EAF6';x.font='800 40px Cairo,Arial,sans-serif';x.fillText('Last Site Check',176,122);
      x.font='600 26px Cairo,Arial,sans-serif';x.fillStyle='#98A0C4';x.fillText(rtl?'فاحص المواقع':'Website checker',176,156);
      var cx=W/2,cy=520,r=230,p=d.score/100;
      x.lineWidth=40;x.strokeStyle='rgba(255,255,255,.1)';x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.stroke();
      x.strokeStyle=col(d.score);x.lineCap='round';x.beginPath();x.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*p);x.stroke();
      x.textAlign='center';x.fillStyle='#fff';x.font='900 150px Cairo,Arial,sans-serif';x.fillText(d.score+'%',cx,cy+30);
      x.fillStyle='#98A0C4';x.font='800 48px Cairo,Arial,sans-serif';x.fillText(d.grade,cx,cy+100);
      x.fillStyle='#E8EAF6';x.font='800 46px Cairo,Arial,sans-serif';x.fillText(d.host.slice(0,34),cx,880);
      var c={pass:0,warn:0,fail:0};d.checks.forEach(function(k){if(c[k.status]!=null)c[k.status]++});
      x.font='700 32px Cairo,Arial,sans-serif';
      var items=rtl?[['#59d98b',c.pass,'ناجح'],['#ffc766',c.warn,'تحذير'],['#ff7a68',c.fail,'فشل']]
                     :[['#ff7a68',c.fail,'fail'],['#ffc766',c.warn,'warn'],['#59d98b',c.pass,'pass']];
      items.forEach(function(it,i){x.fillStyle=it[0];x.fillText(it[2]+' '+it[1],W/2+(i-1)*260,950)});
      var fails=d.checks.filter(function(k){return k.status==='fail'}).slice(0,4).map(nm);
      x.fillStyle='#c3cbe6';x.font='600 30px Cairo,Arial,sans-serif';
      if(fails.length){x.fillText((rtl?'نواقص: ':'Missing: ')+fails.join(rtl?'، ':', ').slice(0,60),cx,1030)}
      x.fillStyle='#FFD54A';x.beginPath();x.roundRect?x.roundRect(240,1110,600,96,28):x.rect(240,1110,600,96);x.fill();
      x.fillStyle='#141A2E';x.font='900 40px Cairo,Arial,sans-serif';x.fillText(rtl?'افحص موقعك':'Check your site',cx,1172);
      x.fillStyle='#6E7799';x.font='600 24px Cairo,Arial,sans-serif';x.fillText((SITE||'').replace(/^https?:\/\//,'').replace(/\/$/,''),cx,1262);
      cv.toBlob(function(b){if(!b)return;var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='last-site-check-'+d.host+'.png';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)},'image/png');
    }
    var im=new Image();im.onload=function(){draw(im)};im.onerror=function(){draw(null)};im.src='mark.svg';
  }
  var DEEP=CFG.deepUrl||'';
  var SEVC={high:'#ff7a68',medium:'#ffc766',low:'#9aa4c8'};
  /* A link has to look like one before it costs a round trip: "asdfgh" is a
     typo, not a private site, and saying "public sites only" to it is wrong. */
  function looksLikeSite(v){
    var s=String(v||'').trim();
    if(!s)return false;
    s=s.replace(/^[a-z][a-z0-9+.\-]*:\/\//i,'');
    var host=s.split(/[/?#]/)[0].replace(/^[^@]*@/,'');
    host=host.split(':')[0];
    if(!host||/[\s]/.test(host))return false;
    if(host==='localhost')return true;
    return /^[a-z0-9\u00a1-\uffff]([a-z0-9\u00a1-\uffff-]*[a-z0-9\u00a1-\uffff])?(\.[a-z0-9\u00a1-\uffff]([a-z0-9\u00a1-\uffff-]*[a-z0-9\u00a1-\uffff])?)+$/i.test(host);
  }
  function deepBlock(host){
    return '<div class="deepbox"><h4>'+esc(ar()?'الفحوصات العميقة':'Deep checks')+'</h4>'+
      '<p class="deep-site" dir="ltr" style="margin:0 0 8px;font-weight:700">'+esc(host||'')+'</p>'+
      '<p>'+esc(ar()?'نبحث عن ملفات مكشوفة مثل .env و.git، ومفاتيح مسربة في الكود، وXSS، وتحويل مفتوح، ومكتبات قديمة. هذه فحوصات نشطة على الموقع، لذلك تعمل فقط بعد تأكيدك أنك مالكه.':'We look for exposed files like .env and .git, keys left in the source, reflected XSS, open redirects and old libraries. These are active checks against the site, so they run only after you confirm you own it.')+'</p>'+
      '<label class="ownchk"><input type="checkbox" id="ownchk"'+(own?' checked':'')+'><span>'+esc(ar()?'أنا مالك هذا الموقع أو لديّ تصريح بفحصه':'I own this site or have permission to check it')+'</span></label>'+
      '<button class="btn btn-gold btn-sm" type="button" id="deepbtn" aria-describedby="deepneed">'+esc(ar()?'افحص بعمق':'Run deep checks')+'</button>'+
      '<p class="deep-need" id="deepneed" hidden></p>'+
      '<div id="deepout"></div></div>';
  }
  function fndRow(f){
    var sev=SEVC[f.severity]||SEVC.low;
    var sevTxt=ar()?({high:'خطير',medium:'متوسط',low:'بسيط'}[f.severity]||'ملاحظة'):({high:'High',medium:'Medium',low:'Low'}[f.severity]||'Note');
    var sevcls='fnd-sev-'+String(f.severity||'info').toLowerCase().replace(/[^a-z]/g,'');
    return '<div class="fnd '+sevcls+'"><div class="fnd-top"><span class="sev" style="color:'+sev+';border-color:'+sev+'">'+esc(sevTxt)+'</span>'+
      (f.evidence?'<code class="ev" dir="ltr">'+esc(f.evidence)+'</code>':'')+'</div>'+
      '<p>'+bd(ar()?f.ar:f.en)+'</p>'+
      '<div class="fix">'+bd(ar()?'الحل: '+f.fixAr:'Fix: '+f.fixEn)+'</div></div>';
  }
  function renderDeep(x){
    var el=document.getElementById('deepout'); if(!el)return;
    if(!x||!x.ok){
      var code=x&&x.error;
      var msg=(code==='deep_scan_not_mounted'||code==='network'||code==='fetch_failed'||!code)
        ? (ar()?'الفحوصات العميقة غير متاحة على السيرفر بعد. ستعمل بمجرد ربطها.':'Deep checks are not live on the server yet. They will run as soon as it is connected.')
        : (ERR[code]?(ar()?ERR[code][0]:ERR[code][1]):(ar()?'حدثت مشكلة. حاول مرة أخرى.':'Something went wrong. Try again.'));
      el.innerHTML='<div class="sc-err">'+esc(msg)+'</div>'; return;
    }
    var fs=x.findings||[];
    var h='<div class="deep-top"><b>'+x.score+'%</b><span>'+esc(x.grade)+'</span><small>'+esc(ar()?'الفحوصات العميقة وحدها، منفصلة عن درجة الهيدرز.':'Deep checks only, separate from the header score.')+'</small></div>';
    if(!fs.length){
      h+='<p class="deep-ok">'+esc(ar()?'لم تظهر أي نتيجة من هذه الفحوصات. وهذا ليس ضمانًا أن الموقع آمن، بل يعني أن هذه الفحوصات لم تجد شيئًا.':'Nothing from these checks showed up. That is not a guarantee the site is safe, only that these checks found nothing.')+'</p>';
    } else {
      var n=fs.length, cnt;
      if(!ar()) cnt=n+(n===1?' finding':' findings')+', worst first:';
      else if(n===1) cnt='ملاحظة واحدة، الأخطر أولًا:';
      else if(n===2) cnt='ملاحظتان، الأخطر أولًا:';
      else if(n<=10) cnt=n+' ملاحظات، الأخطر أولًا:';
      else cnt=n+' ملاحظة، الأخطر أولًا:';
      h+='<p class="deep-lead">'+esc(cnt)+'</p>';
      h+='<div class="fnds">'+fs.map(fndRow).join('')+'</div>';
    }
    el.innerHTML=h;
  }
  function showDeep(host,x){deepRes={host:host,x:x};renderDeep(x)}
  function runDeep(host){
    var el=document.getElementById('deepout'), b=document.getElementById('deepbtn');
    if(!DEEP){showDeep(host,{ok:false,error:'deep_scan_not_mounted'});return}
    b.disabled=true;
    el.innerHTML='<div class="sc-load">'+esc(ar()?'جارٍ تنفيذ الفحوصات العميقة. قد يستغرق ذلك حتى 20 ثانية.':'Running the deep checks. This can take up to 20 seconds.')+'</div>';
    fetch(DEEP+'?url='+encodeURIComponent('https://'+host)+'&own=1',{method:'GET',mode:'cors',cache:'no-store'})
      .then(function(r){return r.json().catch(function(){return{ok:false,error:'network'}})})
      .then(function(x){b.disabled=false;showDeep(host,x)})
      .catch(function(){b.disabled=false;showDeep(host,{ok:false,error:'network'})});
  }
  function adSlot(where){
    if(!CFG.adsEnabled||!CFG.adsClient||!CFG[where==='result'?'adsSlotResult':'adsSlotPage'])return '';
    return '<div class="adslot" data-ad="'+where+'"><span class="adlabel">'+esc(ar()?'إعلان':'Advertisement')+'</span>'+
      '<ins class="adsbygoogle" style="display:block" data-ad-client="'+esc(CFG.adsClient)+'" data-ad-slot="'+esc(CFG[where==='result'?'adsSlotResult':'adsSlotPage'])+'" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';
  }
  function adLoad(){
    if(!CFG.adsEnabled||!CFG.adsClient)return;
    try{ (window.adsbygoogle=window.adsbygoogle||[]).push({}); }catch(e){}
  }
  function run(v){
    v=(v||'').trim(); if(!v)return;
    deepRes=null;   /* a fresh scan is a fresh page: the old deep result does not belong under it */
    if(!looksLikeSite(v)){showErr('bad_url');return}
    if(!SCAN){showErr('network');return}
    btn.disabled=true;
    out.innerHTML='<div class="sc-load">'+esc(ar()?'جارٍ جلب الصفحة وفحصها. قد يستغرق لحظة.':'Fetching the page and checking it. This can take a moment.')+'</div>';
    var aborted=false;
    var ctl=window.AbortController?new AbortController():null;
    var to=ctl?setTimeout(function(){aborted=true;try{ctl.abort()}catch(e){}},25000):null;
    fetch(SCAN+'?url='+encodeURIComponent(v),{method:'GET',mode:'cors',cache:'no-store',signal:ctl?ctl.signal:undefined})
      .then(function(r){
        var st=r.status;
        return r.text().then(function(t){
          var d=null;try{d=JSON.parse(t)}catch(e){}
          if(d&&typeof d==='object')return d;
          if(st===429)return{ok:false,error:'rate_limited'};
          if(st===503||st===504||st>=500)return{ok:false,error:'service_busy'};
          if(st===403)return{ok:false,error:'origin'};
          return{ok:false,error:'service_busy'};
        });
      })
      .then(function(d){if(to)clearTimeout(to);btn.disabled=false;if(d&&d.ok&&Array.isArray(d.checks))render(d);else showErr(d&&d.error)})
      .catch(function(){if(to)clearTimeout(to);btn.disabled=false;showErr(aborted?'client_timeout':'network')});
  }
  form.addEventListener('submit',function(e){e.preventDefault();run(inp.value)});
  var lb=document.getElementById('langbtn');if(lb)lb.addEventListener('click',function(){if(last)setTimeout(function(){render(last)},0)});
  try{var u=new URLSearchParams(location.search).get('u');if(u){inp.value=u;run(u)}}catch(e){}
})();
