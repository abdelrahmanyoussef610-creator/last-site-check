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
    tls:['من سجلات شفافية الشهادات العامة (crt.sh، أو Cert Spotter عند تعذّر crt.sh)، وليست من الاتصال المباشر.','from public certificate transparency logs (crt.sh, or Cert Spotter when crt.sh is down), not from the live handshake']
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
    h+='<h2 class="sc-sec-h">'+esc(T('السيرفر والشهادة','Server and certificate'))+'</h2><div class="st-rows">'+
       row(T('السيرفر','Server'),has(d.server)?ltr(d.server):NA())+
       row(T('مُشغّل الموقع','Powered by'),has(d.poweredBy)?ltr(d.poweredBy):NA());
    if(tls){
      h+=row(T('جهة إصدار الشهادة','Certificate issuer'),has(tls.issuer)?ltr(tls.issuer):NA())+
         row(T('تاريخ الانتهاء','Expires on'),has(tls.expiresAt)?day(tls.expiresAt):NA());
      if(has(tls.source))h+=row(T('مصدر التاريخ','Date source'),'<span class="st-quiet" dir="ltr">'+esc(tls.source)+'</span>');
    } else {
      h+=row(T('الشهادة','Certificate'),NA());
    }
    h+='</div>';
    if(tls){
      h+='<p class="st-note">'+esc(note(d,'tls')||T('من سجلات شفافية الشهادات العامة، وليست من الاتصال المباشر.','From public certificate transparency logs, not from the live handshake.'))+
         (has(tls.issuer)?'':' '+esc(T('وجهة الإصدار غير متاحة لأن الفاحص لا يقرأ شهادة الاتصال.','The issuer is not available because the checker cannot read the handshake certificate.')))+'</p>';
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
