(function(){
  'use strict';
  var form=document.getElementById('scanform'); if(!form) return;
  var root=document.documentElement, inp=document.getElementById('scanurl'), btn=document.getElementById('scanbtn'), out=document.getElementById('scanout');
  var CFG=window.CMS_CONFIG||{};
  var SITE=CFG.siteUrl||'';
  var SCAN=CFG.scanUrl||'';
  var last=null;
  function ar(){return root.getAttribute('data-lang')==='ar'}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  var LAT=/[A-Za-z][A-Za-z0-9._\-\/=:;()'*+]*(?: [A-Za-z0-9][A-Za-z0-9._\-\/=:;()'*+]*)*/g;
  var CODE=/<[A-Za-z][^>]*>|[A-Za-z][A-Za-z0-9-]*(?:: ?|=)[^\u0600-\u06FF\n]*[A-Za-z0-9)'";=]/g;
  function bdw(s){var o='',i=0,m;LAT.lastIndex=0;while((m=LAT.exec(s))){o+=esc(s.slice(i,m.index))+'<bdi dir="ltr">'+m[0].split(' ').map(function(t){return '<span class="nb">'+esc(t)+'</span>'}).join(' ')+'</bdi>';i=m.index+m[0].length}return o+esc(s.slice(i))}
  function bd(s){s=String(s==null?'':s);if(!ar())return esc(s);var o='',i=0,m;CODE.lastIndex=0;while((m=CODE.exec(s))){if(m[0].length<30)continue;o+=bdw(s.slice(i,m.index))+'<code class="cd" dir="ltr">'+esc(m[0])+'</code>';i=m.index+m[0].length}return o+bdw(s.slice(i))}
  var SOFT={
    csp:{fail:['مفيش هيدر Content-Security-Policy. ده طبقة حماية إضافية، مش معناه إن الموقع مخترق.','No Content-Security-Policy header. This is an extra protective layer, not a sign the site is compromised.'],
         warn:['فيه Content-Security-Policy بس بيسمح بسكريبتات داخلية، فحمايته أضعف. ده تحسين مش عيب خطير.','A Content-Security-Policy exists but allows inline scripts, so it protects less. That is an improvement to make, not a serious fault.']},
    cors:{fail:['الـ CORS بيسمح لأي موقع مع credentials. راجع الإعداد.','CORS allows any origin together with credentials. Worth reviewing.'],
          warn:['الـ CORS مفتوح لأي موقع (*). ده عادي لو الداتا عامة، ومحتاج تقييد بس لو فيه بيانات خاصة.','CORS is open to any origin (*). That is normal for public data and only needs tightening if the data is private.']}
  };
  function soft(x){var o=SOFT[x.id];if(o&&o[x.status]){var c={};for(var k in x)c[k]=x[k];c.ar=o[x.status][0];c.en=o[x.status][1];return c}return x}
  var NAMES={
    https:['شغال على HTTPS','HTTPS in use'], http_redirect:['التحويل من HTTP لـ HTTPS','HTTP redirects to HTTPS'], hsts:['هيدر HSTS','HSTS header'],
    redirects:['عدد التحويلات','Number of redirects'], status:['كود حالة HTTP','HTTP status code'], speed:['وقت الرد','Response time'],
    csp:['سياسة أمان المحتوى (CSP)','Content Security Policy'], framing:['منع فتح الموقع جوه إطار','Clickjacking protection'],
    nosniff:['منع تخمين نوع الملفات','No MIME sniffing'], referrer:['سياسة Referrer','Referrer policy'], permissions:['سياسة الصلاحيات','Permissions policy'],
    cors:['إعدادات CORS','CORS settings'], cookies:['إعدادات أمان الكوكيز','Cookie security flags'], banner:['نسخة السيرفر في الهيدرز','Server version in headers'],
    title:['عنوان الصفحة','Page title'], description:['وصف الصفحة (Meta)','Meta description'], viewport:['تاج Viewport للموبايل','Mobile viewport tag'], lang:['تاج لغة الصفحة','Page language tag'], content:['محتوى الصفحة','Page content'],
    securitytxt:['ملف security.txt','security.txt file'], legal:['لينكات الشروط والخصوصية','Terms and privacy links'], cookienotice:['إشعار الكوكيز','Cookie notice']
  };
  var SECTIONS=[
    {ar:'الاتصال والشهادة',en:'Connection and response',ids:['https','http_redirect','hsts','redirects','status','speed']},
    {ar:'هيدرز الحماية',en:'Protective headers',ids:['csp','framing','nosniff','referrer','permissions']},
    {ar:'الكوكيز والمعلومات المكشوفة',en:'Cookies and exposure',ids:['cors','cookies','banner']},
    {ar:'السيو والموبايل',en:'SEO and mobile',ids:['title','description','viewport','lang','content']},
    {ar:'السياسات والتواصل',en:'Policies and contact',ids:['securitytxt','legal','cookienotice']}
  ];
  var HDRIDS=['csp','framing','nosniff','referrer','permissions'];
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
    var t1=ar_?'انقل الاستضافة: الأسهل ومن غير دومين':'Move the host: easiest, no domain needed';
    var b1='<p>'+esc(ar_?'Netlify وCloudflare Pages بيدعموا ملف اسمه _headers في جذر الموقع، مجانًا. ارفع نفس ملفات موقعك زي ما هي، وضيف الملف ده في الجذر، وخلاص. الفحص بتاعنا اتحقق من ده فعليًا.':'Netlify and Cloudflare Pages support a file called _headers at the site root, for free. Upload the same files, add this file at the root, done. Our own check verified this on a real site.')+'</p>';
    var t2=ar_?'سيب الموقع على GitHub وضيف دومين على Cloudflare':'Keep GitHub Pages and put a Cloudflare domain in front';
    var b2='<p>'+esc(ar_?'محتاج دومين تملكه. ضيفه في Cloudflare، واعمل CNAME لـ GitHub Pages، وبعدين Rules ← Transform Rules ← Modify Response Header ← Add، وحط الهيدرز دي. الـWorker مش لازم.':'You need a domain you own. Add it to Cloudflare, CNAME it to GitHub Pages, then Rules - Transform Rules - Modify Response Header - Add, and set these headers. No Worker needed.')+'</p>';
    var t3=ar_?'Worker جاهز':'A ready Worker';
    var b3='<p>'+esc(ar_?'نفس فكرة الدومين، بس بكود: Workers &amp; Pages ← Create Worker، الصق الكود، واربطه بمسار الدومين.':'Same domain route, but in code: Workers &amp; Pages - Create Worker, paste the code, attach it to a route on your domain.')+'</p>';
    return '<div class="fixbox"><h4>'+esc(ar_?'خد الـ'+imp+' نقطة دول دلوقتي':'Earn those '+imp+' points now')+'</h4>'+
      '<p class="fixlead">'+esc(ar_?brand+' مش بيسمح بإضافة هيدرز الحماية، فمحتاج تحطها من بره. تلات طرق، كلها مجانية:':brand+' will not let you set protective headers, so put them in front. Three routes, all free:')+'</p>'+
      opt(0,t1,b1,headersFile())+
      opt(1,t2,b2,hdrText())+
      opt(2,t3,b3,workerCode())+
      '</div>';
  }
  function ceilBlock(ce,score){
    if(ce.capped){
      return '<div class="sc-ceil"><h4>'+esc(ar()?'السقف على الاستضافة دي '+ce.cap+'%':'This host caps the score at '+ce.cap+'%')+'</h4>'+
        '<p>'+esc(ar()?'درجتك '+score+'% من 100. من اللي ممكن تحققه فعلاً على الاستضافة دي: '+ce.rel+'%. الـ'+ce.imp+' نقطة الناقصة هي هيدرز الحماية، و'+ce.brand+' مابيسمحش بإضافتها من الموقع نفسه.':'Your score is '+score+' out of 100. Against what this host allows: '+ce.rel+'%. The missing '+ce.imp+' points are the protective headers, and '+ce.brand+' does not let the site set them itself.')+'</p>'+
        fixPanel(ce.brand,ce.imp)+'</div>';
    }
    if(ce.hedged){
      return '<div class="sc-ceil"><h4>'+esc(ar()?'مفيش أي هيدر حماية في الرد':'No protective headers at all')+'</h4><p>'+esc(ar()?'لو الاستضافة مجانية زي GitHub Pages، دي غالبًا السبب: مابتسمحش بإضافتهم. نفس الحلول تحت بتشتغل مع أي استضافة.':'If the host is a free one like GitHub Pages, that is usually why: it does not let you set them. The same fixes below work on any host.')+'</p>'+fixPanel(ar()?'الاستضافة':'The host',28)+'</div>';
    }
    return '';
  }
  var ERR={
    bad_url:['ده مش شكل لينك موقع. راجعه وجرّب تاني.','That does not look like a website link. Check it and try again.'],
    bad_scheme:['بنفحص روابط http و https بس.','Only http and https links can be checked.'],
    credentials:['ماينفعش لينك فيه يوزر وباسورد.','Links with a username or password are not allowed.'],
    bad_port:['بنفحص المنافذ العادية بس (80 و 443).','Only the standard ports (80 and 443) are allowed.'],
    bad_host:['اسم الموقع مش صحيح.','That site name is not valid.'],
    ip_literal:['مابنفحصش عناوين IP، حط اسم موقع.','IP addresses are not checked. Enter a site name.'],
    internal_host:['بنفحص المواقع العامة بس. العناوين الخاصة وlocalhost مش مسموحة.','We can only check public websites. Private and local addresses are not allowed.'],
    private_address:['بنفحص المواقع العامة بس. العناوين الخاصة وlocalhost مش مسموحة.','We can only check public websites. Private and local addresses are not allowed.'],
    no_dns:['الموقع مش موجود (الدومين مابيرجعش عنوان).','That site was not found (the domain does not resolve).'],
    owner_site:['مش مسموح بفحص مواقع صاحب الأداة.','The tool owner\'s own sites cannot be checked.'],
    timeout:['الموقع اتأخر في الرد فوقفنا. جرّب تاني، أو اتأكد إن الموقع شغال.','The site took too long to answer, so we stopped. Try again, or check that the site is up.'],
    fetch_failed:['ماقدرناش نوصل للموقع ده. ممكن يكون واقع، أو بيمنع الطلبات الآلية. مفيش درجة لأننا مش بنخمّن.','We could not reach this site. It may be down, or it may block automated requests. No score, because we do not guess.'],
    too_many_redirects:['الموقع بيحوّل أكتر من 5 مرات. مفيش درجة.','The site redirects more than 5 times. No score.'],
    rate_limited:['الفحوصات كتير في وقت قصير. استنى شوية وجرّب تاني.','Too many checks in a short time. Please wait a little and try again.'],
    daily_cap:['الأداة وصلت للحد اليومي. جرّب بكرة.','The tool hit its daily limit. Try tomorrow.'],
    origin:['الأداة بتشتغل من موقعها الرسمي بس.','The tool only works from its own site.'],
    network:['حصلت مشكلة من عندنا. جرّب تاني.','Something went wrong on our side. Try again.']
  };
  var ST={pass:['✓','نجح','Pass'],warn:['!','تحذير','Warning'],fail:['✕','فشل','Fail'],na:['–','مش مطبق','N/A']};
  var ORDER={fail:0,warn:1,na:2,pass:3};
  function col(p){return p>=80?'#59d98b':p>=60?'#ffc766':'#ff7a68'}
  function nm(id){var n=NAMES[id]||[id,id];return ar()?n[0]:n[1]}
  function showErr(code){var e=ERR[code]||ERR.network;out.innerHTML='<div class="sc-err">'+esc(ar()?e[0]:e[1])+'</div>'}
  function rowf(x){
    var s=ST[x.status]||ST.na;
    x=soft(x);
    return '<div class="chk '+x.status+'"><div class="ic" title="'+esc(ar()?s[1]:s[2])+'">'+s[0]+'</div><div><h3>'+esc(nm(x.id))+'</h3><p>'+bd(ar()?x.ar:x.en)+'</p>'+
      ((x.fixEn||x.fixAr)?'<div class="fix">'+bd(ar()?'الحل: '+x.fixAr:'Fix: '+x.fixEn)+'</div>':'')+
      (CAPID[x.id]?'<div class="captag">'+esc(ar()?'مش متاح على الاستضافة دي':'Not available on this host')+'</div>':'')+'</div><div class="wt">'+(x.status==='na'?'':esc((ar()?'الوزن ':'weight ')+x.weight))+'</div></div>';
  }
  function render(d){
    last=d; var c={pass:0,warn:0,fail:0,na:0};
    d.checks.forEach(function(x){if(c[x.status]!=null)c[x.status]++});
    var byId={}; d.checks.forEach(function(x){byId[x.id]=x});
    var used={};
    var ce=ceiling(d); CAPID={}; if(ce.capped)ce.list.forEach(function(o){CAPID[o.id]=1});
    var h='<div class="card"><div class="sc-top"><div class="sc-ring" style="--p:'+d.score+';--c:'+col(d.score)+'"><div><span><b>'+d.score+'%</b><small>'+esc(d.grade)+'</small></span></div></div>'+
      '<div class="sc-meta"><h2>'+esc(d.host)+'</h2><p>'+esc(ar()?'اتفحص دلوقتي، من غير أي تخمين.':'Checked just now. Nothing is guessed.')+'</p><div class="sc-counts">'+
      '<span class="pill fail">'+c.fail+' '+esc(ar()?'فشل':'fail')+'</span><span class="pill warn">'+c.warn+' '+esc(ar()?'تحذير':'warn')+'</span><span class="pill pass">'+c.pass+' '+esc(ar()?'نجح':'pass')+'</span><span class="pill na">'+c.na+' '+esc(ar()?'مش مطبق':'n/a')+'</span></div></div></div>'+
      '<p class="sc-gline">'+esc(ar()?'الحرف اختصار للدرجة من 100. بيغطي الـ21 فحص دول بس، ومش حكم على أمان الموقع.':'The letter is the score out of 100 in short form. It covers these 21 checks only, and it is not a verdict on whether the site is safe.')+'</p>'+
      ceilBlock(ce,d.score)+
      '<p class="sc-sum">'+esc(ar()?'بنعرض اللي محتاج شغل الأول، وبعده اللي نجح.':'What needs work comes first, then what passed.')+'</p>';

    SECTIONS.forEach(function(sec){
      var rows=sec.ids.map(function(id){if(byId[id]){used[id]=1;return byId[id]}return null}).filter(Boolean);
      if(!rows.length)return;
      rows.sort(function(a,b){return ORDER[a.status]-ORDER[b.status]||b.weight-a.weight});
      h+='<h2 class="sc-sec-h">'+esc(ar()?sec.ar:sec.en)+'</h2><div class="sc-list">'+rows.map(rowf).join('')+'</div>';
    });
    var extra=d.checks.filter(function(x){return !used[x.id]});
    if(extra.length){extra.sort(function(a,b){return ORDER[a.status]-ORDER[b.status]||b.weight-a.weight});h+='<div class="sc-list">'+extra.map(rowf).join('')+'</div>'}

    h+='<p class="note">'+esc(ar()?'الدرجة = أوزان الفحوصات اللي نجحت (والتحذير بنص وزنه) ÷ أوزان الفحوصات اللي بتنطبق. الفحص اللي مش بينطبق مابيتحسبش.':'Score = the weight of the checks that passed (a warning counts half) divided by the weight of the checks that apply. A check that does not apply is left out.')+'</p>'+
      '<div class="sc-actions"><button class="btn btn-gold btn-sm" type="button" id="sh-img">'+esc(ar()?'نزّل صورة النتيجة':'Download result image')+'</button>'+
      '<button class="btn btn-ghost btn-sm" type="button" id="sh-link">'+esc(ar()?'انسخ لينك الفحص':'Copy check link')+'</button>'+
      '<button class="btn btn-ghost btn-sm" type="button" id="sh-txt">'+esc(ar()?'انسخ الملخص':'Copy summary')+'</button></div>'+
      '<div id="deepboxslot"></div>'+
      '<div class="sc-src">'+esc(ar()?'اتفحص على Last Site Check':'Checked with Last Site Check')+' · <a href="'+(SITE||'index.html')+'">'+esc(ar()?'افحص موقع تاني':'Check another site')+'</a></div></div>';
    out.innerHTML=h;
    document.getElementById('sh-img').addEventListener('click',function(){card(d)});
    document.getElementById('sh-link').addEventListener('click',function(){copy(shareLink(d),this)});
    document.getElementById('sh-txt').addEventListener('click',function(){copy(summary(d),this)});
    Array.prototype.forEach.call(out.querySelectorAll('[data-copy]'),function(b){b.addEventListener('click',function(){copy(FIXTXT[Number(b.getAttribute('data-copy'))]||'',b)})});
    var dk=document.getElementById('deepboxslot'); if(dk){dk.innerHTML=deepBlock();
      var cb=document.getElementById('ownchk'), db=document.getElementById('deepbtn');
      if(cb&&db){cb.addEventListener('change',function(){db.disabled=!cb.checked})}
      if(db){db.addEventListener('click',function(){runDeep(d.host)})}
    }
  }
  function shareLink(d){return SITE+'?u='+encodeURIComponent(d.host)}
  function summary(d){
    var f=d.checks.filter(function(x){return x.status==='fail'}).map(function(x){return nm(x.id)});
    return (ar()?'فحص '+d.host+': '+d.score+'% ('+d.grade+')'+(f.length?'\nنواقص: '+f.join('، '):'')+'\nافحص موقعك: '+shareLink(d)
      :'Check of '+d.host+': '+d.score+'% ('+d.grade+')'+(f.length?'\nFailed: '+f.join(', '):'')+'\nCheck your site: '+shareLink(d));
  }
  function copy(t,b){
    function done(){var o=b.textContent;b.textContent=ar()?'اتنسخ ✓':'Copied ✓';setTimeout(function(){b.textContent=o},1600)}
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
      var items=[['#59d98b',c.pass,rtl?'نجح':'pass'],['#ffc766',c.warn,rtl?'تحذير':'warn'],['#ff7a68',c.fail,rtl?'فشل':'fail']];
      items.forEach(function(it,i){x.fillStyle=it[0];x.fillText(it[1]+' '+it[2],W/2+(i-1)*260,950)});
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
  function deepBlock(){
    return '<div class="deepbox"><h4>'+esc(ar()?'الفحوصات العميقة':'Deep checks')+'</h4>'+
      '<p>'+esc(ar()?'بندور على ملفات مكشوفة زي .env و .git، مفاتيح مسربة في الكود، XSS، تحويل مفتوح، ومكتبات قديمة. دي فحوصات نشطة على الموقع، فبتشتغل بس بعد ما تأكد إنك مالكه.':'We look for exposed files like .env and .git, keys left in the source, reflected XSS, open redirects and old libraries. These are active checks against the site, so they run only after you confirm you own it.')+'</p>'+
      '<label class="ownchk"><input type="checkbox" id="ownchk"><span>'+esc(ar()?'أنا مالك الموقع ده أو عندي تصريح بفحصه':'I own this site or have permission to check it')+'</span></label>'+
      '<button class="btn btn-gold btn-sm" type="button" id="deepbtn" disabled>'+esc(ar()?'افحص بعمق':'Run deep checks')+'</button>'+
      '<div id="deepout"></div></div>';
  }
  function fndRow(f){
    var sev=SEVC[f.severity]||SEVC.low;
    var sevTxt=ar()?({high:'خطير',medium:'متوسط',low:'بسيط'}[f.severity]||'ملاحظة'):({high:'High',medium:'Medium',low:'Low'}[f.severity]||'Note');
    return '<div class="fnd"><div class="fnd-top"><span class="sev" style="color:'+sev+';border-color:'+sev+'">'+esc(sevTxt)+'</span>'+
      (f.evidence?'<code class="ev" dir="ltr">'+esc(f.evidence)+'</code>':'')+'</div>'+
      '<p>'+bd(ar()?f.ar:f.en)+'</p>'+
      '<div class="fix">'+bd(ar()?'الحل: '+f.fixAr:'Fix: '+f.fixEn)+'</div></div>';
  }
  function renderDeep(x){
    var el=document.getElementById('deepout'); if(!el)return;
    if(!x||!x.ok){
      var code=x&&x.error;
      var msg=(code==='deep_scan_not_mounted'||code==='network'||code==='fetch_failed'||!code)
        ? (ar()?'الفحوصات العميقة لسه مش متاحة على السيرفر. هتشتغل أول ما تتوصّل.':'Deep checks are not live on the server yet. They will run as soon as it is connected.')
        : (ERR[code]?(ar()?ERR[code][0]:ERR[code][1]):(ar()?'حصلت مشكلة. جرّب تاني.':'Something went wrong. Try again.'));
      el.innerHTML='<div class="sc-err">'+esc(msg)+'</div>'; return;
    }
    var fs=x.findings||[];
    var h='<div class="deep-top"><b>'+x.score+'%</b><span>'+esc(x.grade)+'</span><small>'+esc(ar()?'الفحوصات العميقة بس، منفصلة عن درجة الهيدرز.':'Deep checks only, separate from the header score.')+'</small></div>';
    if(!fs.length){
      h+='<p class="deep-ok">'+esc(ar()?'مفيش حاجة من الفحوصات دي ظاهرة. ده مش ضمان إن الموقع آمن، بس الفحوصات دي مالقيتش حاجة.':'Nothing from these checks showed up. That is not a guarantee the site is safe, only that these checks found nothing.')+'</p>';
    } else {
      h+='<p class="deep-lead">'+esc(ar()?fs.length+' ملاحظة، الأخطر الأول:':fs.length+' finding(s), worst first:')+'</p>';
      h+='<div class="fnds">'+fs.map(fndRow).join('')+'</div>';
    }
    el.innerHTML=h;
  }
  function runDeep(host){
    var el=document.getElementById('deepout'), b=document.getElementById('deepbtn');
    if(!DEEP){renderDeep({ok:false,error:'deep_scan_not_mounted'});return}
    b.disabled=true;
    el.innerHTML='<div class="sc-load">'+esc(ar()?'بنعمل الفحوصات العميقة. ممكن تاخد لحد 20 ثانية.':'Running the deep checks. This can take up to 20 seconds.')+'</div>';
    fetch(DEEP+'?url='+encodeURIComponent('https://'+host)+'&own=1',{method:'GET',mode:'cors',cache:'no-store'})
      .then(function(r){return r.json().catch(function(){return{ok:false,error:'network'}})})
      .then(function(x){b.disabled=false;renderDeep(x)})
      .catch(function(){b.disabled=false;renderDeep({ok:false,error:'network'})});
  }
  function run(v){
    v=(v||'').trim(); if(!v)return;
    if(!SCAN){showErr('network');return}
    btn.disabled=true;
    out.innerHTML='<div class="sc-load">'+esc(ar()?'بنجيب الصفحة ونفحصها. ممكن ياخد لحظة.':'Fetching the page and checking it. This can take a moment.')+'</div>';
    var ctl=window.AbortController?new AbortController():null, to=ctl?setTimeout(function(){try{ctl.abort()}catch(e){}},15000):null;
    fetch(SCAN+'?url='+encodeURIComponent(v),{method:'GET',mode:'cors',cache:'no-store',signal:ctl?ctl.signal:undefined})
      .then(function(r){return r.json().catch(function(){return{ok:false,error:'fetch_failed'}})})
      .then(function(d){if(to)clearTimeout(to);btn.disabled=false;if(d&&d.ok&&Array.isArray(d.checks))render(d);else showErr(d&&d.error)})
      .catch(function(){if(to)clearTimeout(to);btn.disabled=false;showErr('network')});
  }
  form.addEventListener('submit',function(e){e.preventDefault();run(inp.value)});
  var lb=document.getElementById('langbtn');if(lb)lb.addEventListener('click',function(){if(last)setTimeout(function(){render(last)},0)});
  try{var u=new URLSearchParams(location.search).get('u');if(u){inp.value=u;run(u)}}catch(e){}
})();
