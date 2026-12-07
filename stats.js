/* Last Site Check - the numbers page.
   Renders exactly what the /stats endpoint returns, and says "not available" for anything it does not.
   No inline script and no inline style: the site's CSP allows only files it already serves. */
(function(){
  'use strict';
  var form=document.getElementById('statsform'); if(!form) return;
  var root=document.documentElement,
      inp=document.getElementById('statsurl'),
      btn=document.getElementById('statsbtn'),
      out=document.getElementById('statsout');
  var CFG=window.CMS_CONFIG||{};
  var STATS=CFG.statsUrl||String(CFG.scanUrl||'').replace(/\/scan\/?$/,'/stats');
  var last=null;

  function ar(){return root.getAttribute('data-lang')==='ar'}
  function T(a,e){return ar()?a:e}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  function ltr(s){return '<bdi dir="ltr">'+esc(s)+'</bdi>'}
  function has(v){return v!==null&&v!==undefined&&v!==''}
  function NA(){return '<span class="st-na">'+esc(T('غير متاح','Not available'))+'</span>'}
  function num(v){return (has(v)&&!isNaN(v))?ltr(String(Number(v))):NA()}

  /* The worker sends one short sentence per field in notes{}. English uses its own words,
     Arabic uses the same sentence in formal Arabic; unknown keys fall back to the worker text. */
  var NOTES={
    sizeBytes:['المستند وحده، لا وزن الصفحة كاملًا.','the HTML document only, not the whole page weight'],
    requestCount:['محسوبة من HTML الذي أرجعه الخادم، لا مما يحمّله المتصفح فعلًا.','counted from the HTML the server returned, not what a browser actually loads'],
    elapsedMs:['زمن استجابة الخادم حتى أول بايت من المستند، مقيسًا من حافة Cloudflare.','server response time to first byte of the document, measured from the Cloudflare edge'],
    country:['موقع حافة Cloudflare التي نفّذت الطلب، وليس موقع سيرفر الموقع.','the Cloudflare edge location that ran the lookup, not the site server location'],
    tls:['مقروءة من سجلات الشهادات العامة، لا من اتصال الزائر بالموقع؛ وحين لا يتوفر سجل تُترك الجهة والتاريخ فارغين.','from public certificate records, not from the connection the visitor makes to the site; when no record is available the issuer and the date are left empty'],
    lastModified:['التاريخ الذي تعلنه الصفحة نفسها، ولا دليل على وقت تغيّرها فعلًا؛ فقد يذكر الخادم تاريخًا غير دقيق.','the date the page itself declares, not proof of when it really changed: a server can claim any date'],
    platform:['تُستنتج من عنوان الموقع وما أرجعه، وتُترك فارغة حين لا يذكر الموقع منصّته.','worked out from the site address and what the site sent back; empty when the site does not say which platform it uses']
  };
  function note(d,k){
    var n=NOTES[k], worker=d&&d.notes&&typeof d.notes[k]==='string'?d.notes[k]:'';
    if(!ar())return worker||(n?n[1]:'');
    return n?n[0]:worker;
  }

  function bytes(v,floor){
    if(!has(v)||isNaN(v))return NA();
    var n=Number(v),s;
    if(n<1024)s=n+' B';
    else if(n<1048576){var k=n/1024;s=(k<100?k.toFixed(1):Math.round(k))+' KB';}
    else s=(n/1048576).toFixed(2)+' MB';
    return ltr((floor?'\u2265 ':'')+s);
  }
  function dur(v){
    if(!has(v)||isNaN(v))return NA();
    var n=Number(v);
    return ltr(n<1000?Math.round(n)+' ms':(n/1000).toFixed(2)+' s');
  }
  function day(v){
    if(!has(v))return NA();
    var d=new Date(v); if(isNaN(d.getTime()))return ltr(v);
    var s='';
    try{s=d.toISOString().slice(0,10)}catch(e){return ltr(v)}
    var left=Math.round((d.getTime()-Date.now())/86400000);
    var rel=isNaN(left)?'':(left>=0?T('بعد '+left+' يومًا','in '+left+' days'):T('انتهت منذ '+Math.abs(left)+' يومًا','expired '+Math.abs(left)+' days ago'));
    return ltr(s)+(rel?' <span class="st-fact-s">'+esc(rel)+'</span>':'');
  }
  /* A declared date, with how long ago it was. The row shows the claim, not a fact. */
  function arUnit(n,one,two,few,many){n=Math.floor(n);if(n===1)return one;if(n===2)return two;return n+' '+(n<=10?few:many)}
  function when(v){
    if(!has(v))return NA();
    var d=new Date(v); if(isNaN(d.getTime()))return ltr(v);
    var s; try{s=d.toISOString().slice(0,10)}catch(e){return ltr(v)}
    var ms=Date.now()-d.getTime(), a=Math.abs(ms), past=ms>=0, rel;
    if(a<3600000){
      var m=Math.max(1,Math.round(a/60000));
      rel=past?T('قبل '+arUnit(m,'دقيقة واحدة','دقيقتين','دقائق','دقيقة'),m===1?'1 minute ago':m+' minutes ago')
              :T('بعد '+arUnit(m,'دقيقة واحدة','دقيقتين','دقائق','دقيقة'),m===1?'in 1 minute':'in '+m+' minutes');
    } else if(a<86400000){
      var hh=Math.round(a/3600000);
      rel=past?T('قبل '+arUnit(hh,'ساعة واحدة','ساعتين','ساعات','ساعة'),hh===1?'1 hour ago':hh+' hours ago')
              :T('بعد '+arUnit(hh,'ساعة واحدة','ساعتين','ساعات','ساعة'),hh===1?'in 1 hour':'in '+hh+' hours');
    } else {
      var n=Math.round(a/86400000);
      rel=past?T('قبل '+arDays(n),n===1?'1 day ago':n+' days ago')
              :T('بعد '+arDays(n),n===1?'in 1 day':'in '+n+' days');
    }
    return ltr(s)+' <span class="st-fact-s">'+esc(rel)+'</span>';
  }
  function hostOf(d){
    var raw=String(d.finalUrl||d.url||'');
    try{return new URL(raw).hostname}catch(e){}
    return raw.replace(/^[a-z]+:\/\//i,'').split('/')[0];
  }

  function fact(l,v,s){
    return '<div class="st-fact"><span class="st-fact-l">'+esc(l)+'</span><span class="st-fact-v">'+v+'</span>'+
      (s?'<span class="st-fact-s">'+esc(s)+'</span>':'')+'</div>';
  }
  function row(l,v,s){
    return '<div class="st-row"><b>'+esc(l)+'</b><span>'+v+(s?'<span class="st-fact-s">'+esc(s)+'</span>':'')+'</span></div>';
  }

  var ERR={
    bad_url:['هذا ليس رابط موقع صحيح. اكتب اسم الموقع أو رابطه الكامل، مثل example.com.','That is not a valid website link. Enter a site name or its full address, like example.com.'],
    bad_scheme:['نقرأ روابط http و https فقط.','Only http and https links can be read.'],
    credentials:['لا يمكن قراءة رابط يحتوي على اسم مستخدم وكلمة مرور.','Links with a username or password are not allowed.'],
    bad_port:['نقرأ المنافذ القياسية فقط (80 و 443).','Only the standard ports (80 and 443) are allowed.'],
    bad_host:['اسم الموقع غير صحيح.','That site name is not valid.'],
    ip_literal:['لا نقرأ عناوين IP. اكتب اسم الموقع.','IP addresses are not read. Enter the site name.'],
    internal_host:['نقرأ المواقع العامة فقط. العناوين الخاصة وlocalhost غير مسموحة.','We can only read public websites. Private and local addresses are not allowed.'],
    private_address:['نقرأ المواقع العامة فقط. العناوين الخاصة وlocalhost غير مسموحة.','We can only read public websites. Private and local addresses are not allowed.'],
    no_dns:['هذا الموقع غير موجود، فالدومين لا يُرجع عنوانًا.','That site does not exist: the domain does not resolve.'],
    owner_site:['لا تُقرأ إحصاءات مواقع مالك الأداة.','The tool owner\'s own sites are not read here.'],
    timeout:['تأخر الموقع في الاستجابة فأوقفنا الطلب. حاول مرة أخرى، أو تأكد أن الموقع يعمل.','The site took too long to answer, so we stopped. Try again, or check that the site is up.'],
    fetch_failed:['تعذّر الوصول إلى الموقع. قد يكون متوقفًا أو يمنع الطلبات الآلية.','We could not reach this site. It may be down, or it may block automated requests.'],
    too_many_redirects:['الموقع يعيد التوجيه أكثر من خمس مرات، فأوقفنا الطلب.','The site redirects more than five times, so we stopped.'],
    rate_limited:['عدد الطلبات كبير في وقت قصير: لكل زائر 10 عمليات كل 10 دقائق، تُحسب في مركز بيانات Cloudflare الذي يخدمه، ويتوقف الفاحص للجميع بعد 3000 عملية في اليوم، تُحسب عالميًا. انتظر قليلًا ثم أعد المحاولة.','Too many lookups in a short time: each visitor can run 10 per 10 minutes, counted in the Cloudflare datacenter serving them, and the checker stops for everyone after 3000 lookups a day, counted globally. Wait a little and try again.'],
    daily_cap:['وصلت الأداة إلى حدها اليومي. حاول غدًا.','The tool reached its daily limit. Try tomorrow.'],
    origin:['تعمل هذه الصفحة من موقع Last Site Check الرسمي فقط.','This page only works from the official Last Site Check site.'],
    network:['تعذّر الوصول إلى خدمة الإحصاءات. تحقق من اتصالك ثم أعد المحاولة.','We could not reach the stats service. Check your connection and try again.'],
    service_busy:['خدمة الإحصاءات مشغولة الآن ولم تُكمل الطلب. أعد المحاولة بعد دقيقة.','The stats service is busy right now and did not finish the request. Try again in a minute.'],
    client_timeout:['استغرق الطلب وقتًا أطول من المعتاد فأوقفناه. أعد المحاولة.','The request took longer than usual, so we stopped it. Try again.']
  };
  function errMsg(code){
    if(code&&ERR[code])return ar()?ERR[code][0]:ERR[code][1];
    if(typeof code==='string'&&/\s/.test(code))return code;
    return T('تعذّر قراءة إحصاءات هذا الموقع. أعد المحاولة بعد قليل.','The stats for this site could not be read. Try again in a moment.');
  }
  function showErr(code){out.innerHTML='<div class="sc-err">'+esc(errMsg(code))+'</div>'}

  /* The grade: a judgement on the numbers this page already has - speed, size,
     requests, redirects, HTTPS and the certificate. It says nothing about security;
     the check page does that. The bands read like a school report. */
  var BANDS=[['ممتاز','Excellent'],['جيد جدًا','Very good'],['جيد','Good'],['مقبول','Acceptable'],['سيئ','Poor']];
  var BANDKEYS=['excellent','verygood','good','acceptable','poor'];
  function mb(v){var m=Number(v)/1048576;return m>=10?m.toFixed(0):m.toFixed(1)}
  /* Arabic counts agree with the number: 2 dual, 3-10 plural, 11 and up singular accusative. */
  function arDays(n){
    n=Math.floor(n);
    if(n===1)return 'يوم واحد';
    if(n===2)return 'يومين';
    return n+' '+(n<=10?'أيام':'يومًا');
  }
  function arHops(n){
    n=Math.floor(n);
    if(n===2)return 'بتحويلين';
    return 'بـ'+n+' '+(n<=10?'تحويلات':'تحويلًا');
  }
  function gradeOf(d){
    var https=!!d.https, capped=d.sizeBytesCapped===true;
    var tls=(d.tls&&typeof d.tls==='object')?d.tls:null;
    var st=has(d.status)?Number(d.status):null;
    var parts=[];

    var ms=Number(d.elapsedMs);
    if(has(d.elapsedMs)&&!isNaN(ms)){
      var tp=ms<=200?25:ms<=500?20:ms<=1000?14:ms<=2000?7:0;
      parts.push({k:'time',p:tp,loss:25-tp,n:ms});
    } else parts.push({k:'time',p:25,loss:0});

    var b=Number(d.sizeBytes);
    if(has(d.sizeBytes)&&!isNaN(b)){
      var sp=b<=307200?20:b<=819200?15:b<=1572864?10:b<=3145728?5:0;
      parts.push({k:'size',p:sp,loss:20-sp,n:b});
    } else parts.push({k:'size',p:20,loss:0});

    var rc=Number(d.requestCount);
    if(has(d.requestCount)&&!isNaN(rc)){
      var rp=rc<=30?20:rc<=60?15:rc<=100?9:rc<=150?4:0;
      parts.push({k:'requests',p:rp,loss:20-rp,n:rc});
    } else parts.push({k:'requests',p:20,loss:0});

    var rd=Number(d.redirects);
    if(has(d.redirects)&&!isNaN(rd)){
      var dp=rd===0?5:rd===1?3:0;
      parts.push({k:'redirects',p:dp,loss:5-dp,n:rd});
    } else parts.push({k:'redirects',p:5,loss:0});

    parts.push({k:'https',p:https?20:0,loss:https?0:20});

    /* A missing certificate is unknown, not bad: it keeps half the points. */
    var cert={k:'cert',p:5,loss:5,why:'unknown'};
    if(tls&&has(tls.expiresAt)){
      var exp=new Date(tls.expiresAt);
      if(!isNaN(exp.getTime())){
        var days=(exp.getTime()-Date.now())/86400000;
        if(days<0)cert={k:'cert',p:0,loss:10,why:'expired'};
        else if(days>30)cert={k:'cert',p:10,loss:0};
        else cert={k:'cert',p:5,loss:5,why:'soon',n:days};
      }
    }
    parts.push(cert);

    var score=0; parts.forEach(function(x){score+=x.p});
    if(st!==null&&st>=400)score=0;

    var bi=score>=90?0:score>=80?1:score>=65?2:score>=50?3:4;
    if(!https&&bi<3)bi=3;

    var worst=null;
    parts.forEach(function(x){if(x.loss>0&&(!worst||x.loss>worst.loss))worst=x});

    var line;
    if(st!==null&&st>=400){
      line=T('أهم نقص: الخادم رد بحالة '+st+'.','Biggest gap: the server answered with status '+st+'.');
    } else if(!worst){
      line=T('لا خصم: كل عنصر مقيس في أفضل نطاق.','No deduction: every measured item is in the best band.');
    } else if(worst.k==='time'){
      line=T('أبطأ عنصر: زمن استجابة الخادم '+Math.round(worst.n)+' مللي ثانية.','Slowest item: server response time '+Math.round(worst.n)+' ms.');
    } else if(worst.k==='size'){
      line=capped
        ?T('أثقل عنصر: حجم صفحة HTML يتجاوز '+mb(worst.n)+' ميغابايت.','Heaviest item: HTML page size above '+mb(worst.n)+' MB.')
        :T('أثقل عنصر: حجم صفحة HTML '+mb(worst.n)+' ميغابايت.','Heaviest item: HTML page size '+mb(worst.n)+' MB.');
    } else if(worst.k==='requests'){
      line=T('أكبر عدد: الصفحة تطلب '+worst.n+' ملفًا.','Highest count: the page requests '+worst.n+' files.');
    } else if(worst.k==='https'){
      line=T('أهم نقص: الموقع لا يستخدم HTTPS.','Biggest gap: the site does not use HTTPS.');
    } else if(worst.k==='cert'){
      if(worst.why==='expired')line=T('أهم نقص: شهادة الموقع منتهية.','Biggest gap: the site\'s certificate has expired.');
      else if(worst.why==='soon'){
        line=worst.n<1
          ?T('أهم نقص: شهادة الموقع تنتهي خلال أقل من يوم.','Biggest gap: the site\'s certificate expires in less than a day.')
          :T('أهم نقص: شهادة الموقع تنتهي خلال '+arDays(worst.n)+'.','Biggest gap: the site\'s certificate expires in '+Math.floor(worst.n)+' days.');
      } else line=T('أهم نقص: تعذّر التحقق من شهادة الموقع.','Biggest gap: the site\'s certificate could not be verified.');
    } else {
      line=T('أهم نقص: الصفحة تمر '+arHops(worst.n)+' قبل الوصول.','Biggest gap: the page goes through '+worst.n+' redirects before it arrives.');
    }
    return {score:Math.floor(score),band:T(BANDS[bi][0],BANDS[bi][1]),key:BANDKEYS[bi],deduct:line};
  }

  function render(d){
    last=d;
    var host=hostOf(d), https=!!d.https, res=(d.resources&&typeof d.resources==='object')?d.resources:{};
    var capped=d.sizeBytesCapped===true;
    var h='<div class="card">';

    h+='<div class="st-top"><h2 class="st-host" dir="ltr">'+esc(host)+'</h2>'+
       '<p class="st-sub">'+esc(T('من استجابة الخادم الآن','From the server response, just now'))+'</p>'+
       '<div class="st-counts">'+
         '<span class="pill '+(https?'pass':'fail')+'">'+esc(https?'HTTPS':'HTTP')+'</span>'+
         (has(d.status)?'<span class="pill '+((Number(d.status)>=200&&Number(d.status)<400)?'pass':'fail')+'">'+esc(T('كود ','status ')+d.status)+'</span>':'')+
       '</div>'+
       (d.finalUrl&&String(d.finalUrl).indexOf('//'+host)<0?'<p class="st-final">'+esc(T('ينتهي إلى ','Ends at '))+' '+ltr(d.finalUrl)+'</p>':'')+
       '</div>';

    var g=gradeOf(d);
    h+='<div class="st-grade" data-band="'+g.key+'"><div class="st-grade-main">'+
       '<span class="st-grade-band">'+esc(g.band)+'</span>'+
       '<span class="st-grade-score"><bdi dir="ltr">'+g.score+' / 100</bdi></span>'+
       '</div><p class="st-grade-deduct">'+esc(g.deduct)+'</p></div>'+
       '<p class="st-grade-note">'+esc(T('التقييم على السرعة وحجم الصفحة وعدد الطلبات والشهادة، وليس على الأمان. الأمان في صفحة الفحص.','This grade is about speed, page size, request count and the certificate, not security. Security is on the check page.'))+'</p>';

    h+='<div class="st-facts">'+
      fact(T('حجم صفحة HTML','HTML page size'),bytes(d.sizeBytes,capped),note(d,'sizeBytes'))+
      fact(T('زمن الاستجابة','Response time'),dur(d.elapsedMs),note(d,'elapsedMs'))+
      fact(T('طلبات الصفحة','Requests the page makes'),num(d.requestCount),note(d,'requestCount'))+
      fact(T('التحويلات','Redirects'),num(d.redirects),T('الانتقالات قبل الصفحة الأخيرة.','Hops before the final page.'))+
      fact(T('كود الحالة','Status code'),num(d.status),T('آخر استجابة.','The final response.'))+
      fact(T('حافة Cloudflare','Cloudflare edge'),has(d.country)?ltr(d.country):NA(),note(d,'country'))+
    '</div>';
    if(capped){
      h+='<p class="st-note">'+esc(T('المستند أكبر من حد القراءة، فالرقم حدّ أدنى وليس الحجم الكامل.','The document is larger than the read cap, so the number is a floor, not the full size.'))+'</p>';
    }

    h+='<h2 class="sc-sec-h">'+esc(T('الملفات التي تطلبها الصفحة','Files requested'))+'</h2>'+
       '<div class="st-facts st-odd">'+
         fact(T('سكريبتات','Scripts'),num(res.scripts))+
         fact(T('أنماط','Stylesheets'),num(res.styles))+
         fact(T('صور','Images'),num(res.images))+
         fact(T('خطوط','Fonts'),num(res.fonts))+
         fact(T('أخرى','Other'),num(res.other))+
       '</div>'+
       '<p class="st-note">'+esc(note(d,'requestCount')||T('محسوبة من HTML الذي أرجعه الخادم.','Counted from the HTML the server returned.'))+'</p>';

    var tech=Array.isArray(d.tech)?d.tech.filter(function(t){return has(t)}):[];
    h+='<h2 class="sc-sec-h">'+esc(T('التقنية','Technology'))+'</h2>'+
       (tech.length?'<div class="st-tech">'+tech.map(function(t){return '<span class="st-chip">'+esc(t)+'</span>'}).join('')+'</div>'
         :'<p class="st-note">'+esc(T('لم تُرجِع الخدمة تقنية معروفة لهذا الموقع.','The service returned no known technology for this site.'))+'</p>');

    var tls=(d.tls&&typeof d.tls==='object')?d.tls:null;
    h+='<h2 class="sc-sec-h">'+esc(T('السيرفر والملف والشهادة','Server, document and certificate'))+'</h2><div class="st-rows">'+
       row(T('السيرفر','Server'),has(d.server)?ltr(d.server):NA())+
       row(T('المنصة','Platform'),has(d.platform)?ltr(d.platform):(has(d.poweredBy)?ltr(d.poweredBy):NA()),note(d,'platform'))+
       row(T('آخر تعديل','Last modified'),when(d.lastModified),note(d,'lastModified'))+
       (has(d.lastModified)?row(T('مصدر التاريخ','Date source'),'<span class="st-quiet">'+esc(T('إعلان الصفحة نفسها','the page\'s own declaration'))+'</span>'):'');
    h+=row(T('جهة إصدار الشهادة','Certificate issuer'),has(tls&&tls.issuer)?ltr(tls.issuer):NA())+
       row(T('تاريخ الانتهاء','Expires on'),has(tls&&tls.expiresAt)?day(tls.expiresAt):NA());
    if(tls&&has(tls.source))h+=row(T('مصدر تاريخ الشهادة','Certificate date source'),'<span class="st-quiet" dir="ltr">'+esc(tls.source)+'</span>');
    h+='</div>';
    if(tls){
      h+='<p class="st-note">'+esc(note(d,'tls'))+'</p>';
    } else {
      h+='<p class="st-note">'+esc(T('لم تُرجِع الخدمة بيانات الشهادة لهذا الموقع، فلا نحكم عليها.','The service returned no certificate data for this site, so we do not judge it.'))+'</p>';
    }

    var hd=(d.headers&&typeof d.headers==='object')?d.headers:{};
    var keys=Object.keys(hd);
    if(keys.length){
      var lines=keys.map(function(k){return k+': '+hd[k]}).join('\n');
      h+='<details class="st-hdrs"><summary>'+esc(T('الهيدرز المستلمة (','Headers received ('))+keys.length+')</summary>'+
         '<pre class="st-pre" dir="ltr">'+esc(lines)+'</pre></details>'+
         '<p class="st-note">'+esc(T('ما أرجعه الخادم في هذه الاستجابة. قد تكون القائمة ناقصة.','What the server sent in this response. The list may be partial.'))+'</p>';
    } else {
      h+='<p class="st-note">'+esc(T('لم تُرجِع الخدمة قائمة هيدرز لهذا الموقع.','The service returned no header list for this site.'))+'</p>';
    }

    h+='<div class="sc-src">'+esc(T('إحصاءات من Last Site Check','Stats from Last Site Check'))+' · <a href="./">'+esc(T('افحص موقعًا آخر','Check another site'))+'</a></div></div>';
    out.innerHTML=h;
  }

  function run(v){
    v=(v||'').trim(); if(!v)return;
    if(!STATS){showErr('network');return}
    btn.disabled=true;
    out.innerHTML='<div class="sc-load">'+esc(T('جارٍ جلب الإحصاءات. قد يستغرق لحظة.','Fetching the stats. This can take a moment.'))+'</div>';
    var aborted=false, ctl=window.AbortController?new AbortController():null;
    var to=ctl?setTimeout(function(){aborted=true;try{ctl.abort()}catch(e){}},20000):null;
    fetch(STATS+'?url='+encodeURIComponent(v),{method:'GET',mode:'cors',cache:'no-store',signal:ctl?ctl.signal:undefined})
      .then(function(r){
        var st=r.status;
        return r.text().then(function(t){
          var d=null;try{d=JSON.parse(t)}catch(e){}
          if(d&&typeof d==='object')return d;
          if(st===429)return{ok:false,error:'rate_limited'};
          if(st===403)return{ok:false,error:'origin'};
          if(st===400)return{ok:false,error:'bad_url'};
          if(st>=500)return{ok:false,error:'service_busy'};
          return{ok:false,error:'network'};
        });
      })
      .then(function(d){
        if(to)clearTimeout(to); btn.disabled=false;
        if(d&&d.ok!==false&&(d.url||d.finalUrl))render(d);
        else showErr(d&&d.error);
      })
      .catch(function(){if(to)clearTimeout(to);btn.disabled=false;showErr(aborted?'client_timeout':'network')});
  }

  form.addEventListener('submit',function(e){e.preventDefault();run(inp.value)});
  var lb=document.getElementById('langbtn');
  if(lb)lb.addEventListener('click',function(){if(last)setTimeout(function(){render(last)},0)});
  try{var u=new URLSearchParams(location.search).get('u');if(u){inp.value=u;run(u)}}catch(e){}
})();
