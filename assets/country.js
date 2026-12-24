/* Country brief renderer. Reads data/countries.json (curated, sourced) plus live files. All DOM built with createElement/textContent. */
(function(){
 var NS='http://www.w3.org/2000/svg';
 function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
 function sv(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
 function ok(v){return typeof v==='number'&&isFinite(v);}
 function fj(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
 function fmtDate(s){if(!s)return '';var m=/^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(s);if(!m)return s;var mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1];return m[3]?(+m[3])+' '+mo+' '+m[1]:mo+' '+m[1];}
 function link(txt,url){var a=el('a',null,txt);a.href=url;a.rel='noopener';a.target='_blank';return a;}
 function curve(P){if(P.length<3)return 'M'+P.map(function(p){return p.join(',');}).join('L');var d='M'+P[0][0].toFixed(1)+','+P[0][1].toFixed(1);for(var i=0;i<P.length-1;i++){var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(P.length-1,i+2)];d+='C'+(b[0]+(c[0]-a[0])/6).toFixed(1)+','+(b[1]+(c[1]-a[1])/6).toFixed(1)+' '+(c[0]-(e[0]-b[0])/6).toFixed(1)+','+(c[1]-(e[1]-b[1])/6).toFixed(1)+' '+c[0].toFixed(1)+','+c[1].toFixed(1);}return d;}
 var COL={active:'#3fb8af',blocked:'#e4513f',planned:'#d4a24a',truck:'#6c9ad6',sts:'#6c9ad6'};

 function buildMap(box,panel,M,cfg,live){
  box.textContent='';
  if(!M){box.appendChild(el('div','cy-empty','Map data did not load.'));return;}
  var X=M.xy,V=M.view,s=cfg.focus[2],A=X[cfg.focus[0]],B=X[cfg.focus[1]],cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2,w=V[2]/s,h=V[3]/s;
  var svg=sv('svg',{viewBox:[cx-w/2,cy-h/2,w,h].join(' '),preserveAspectRatio:'xMidYMid slice',role:'img','aria-label':cfg.alt||'Route map'});
  sv('rect',{x:cx-w,y:cy-h,width:w*2,height:h*2,class:'cy-sea'},svg);
  M.countries.forEach(function(c){sv('path',{d:c.d,class:'cy-land'},svg);});
  var lanes=[],fs=4.4/s*1.6;
  cfg.flows.forEach(function(F){
   var P=F.via.map(function(k){return X[k];}),g=sv('g',{class:'cy-lane '+F.kind,tabindex:F.label?0:-1,role:F.label?'button':'presentation','aria-label':F.label||''},svg);
   var d=curve(P),wd=F.kind==='active'?1.9:F.kind==='blocked'?1.9:1.3;
   var base=sv('path',{d:d,fill:'none',stroke:COL[F.kind],'stroke-width':wd,'stroke-linecap':'round','stroke-linejoin':'round',class:'cy-base'},g);
   if(F.kind==='blocked')base.setAttribute('stroke-dasharray','3 2');
   if(F.kind==='planned'){base.setAttribute('stroke-dasharray','1.6 2.2');base.setAttribute('stroke-opacity','.9');}
   if(F.kind==='truck'||F.kind==='sts'){base.setAttribute('stroke-dasharray','.4 2');base.setAttribute('stroke-width','1.4');}
   if(F.kind==='active')sv('path',{d:d,fill:'none',stroke:'#fff','stroke-opacity':.7,'stroke-width':.35,'stroke-linecap':'round','stroke-dasharray':'.5 3.5',class:'cy-run'},g);
   if(F.label){var t=sv('title',{},g);t.textContent=F.label;
    var sel=function(){lanes.forEach(function(l){l.g.classList.toggle('sel',l===L);});showLane(panel,F);};
    var L={g:g,F:F};lanes.push(L);g.addEventListener('click',sel);g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();sel();}});}
  });
  (cfg.labels||[]).forEach(function(a){var p=X[a[1]];var t=sv('text',{x:p[0]+a[2]/s*1.6,y:p[1]+a[3]/s*1.6,class:'cy-tx','text-anchor':a[4]||'start'},svg);t.style.fontSize=fs+'px';t.style.strokeWidth=(fs*.3)+'px';t.textContent=a[0];sv('circle',{cx:p[0],cy:p[1],r:fs*.28,fill:'#e8eef6'},svg);});
  // chokepoint markers
  var pos={hormuz:'hormuz',bab_el_mandeb:'bab',suez:'suez'},lab={hormuz:'Hormuz',bab_el_mandeb:'Bab el-Mandeb',suez:'Suez'};
  Object.keys(pos).forEach(function(k){var d=live.ck&&live.ck.chokepoints&&live.ck.chokepoints[k],L=d&&d.latest&&ok(d.latest.n_total)?d.latest.n_total:null,pc=d&&ok(d.change_vs_year_earlier_pct_computed)?d.change_vs_year_earlier_pct_computed:null,p=X[pos[k]];
   var col=pc==null?'#7d7871':pc<=-20?'#e4513f':pc<0?'#d4a24a':'#3fb8af',r=(L==null?3:Math.min(8,2.5+Math.sqrt(L)*.5))/s*1.6;
   var m=sv('g',{class:'cy-mk',tabindex:0,role:'button','aria-label':lab[k]+(L==null?'':': '+L+' vessels')},svg);
   sv('circle',{cx:p[0],cy:p[1],r:r+fs*.3,fill:'none',stroke:col,'stroke-width':fs*.1,opacity:.5},m);sv('circle',{cx:p[0],cy:p[1],r:r,fill:col,'fill-opacity':.92},m);
   var t=sv('text',{x:p[0]+r+fs*.4,y:p[1]+fs*.35,class:'cy-tx'},m);t.style.fontSize=fs+'px';t.style.strokeWidth=(fs*.3)+'px';t.textContent=lab[k]+(L!=null?' · '+L+'/day':'');
   m.addEventListener('click',function(){showChoke(panel,k,d,lab[k]);});m.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();showChoke(panel,k,d,lab[k]);}});
  });
  box.appendChild(svg);
  var lg=el('div','cy-legend');
  [['active','Operating'],['blocked','Disrupted route'],['truck','Trucked'],['sts','Workaround, ship-to-ship'],['planned','Proposed or planned']].forEach(function(r){if(!cfg.flows.some(function(f){return f.kind===r[0];}))return;var d=el('div');var i=el('i');i.style.borderTopColor=COL[r[0]];i.className=r[0];d.appendChild(i);d.appendChild(document.createTextNode(r[1]));lg.appendChild(d);});
  var n=el('div','cy-lgn','Schematic routes, not vessel positions. Circles are daily vessel counts (IMF PortWatch).');lg.appendChild(n);box.appendChild(lg);
 }
 function head(panel,t,r){panel.textContent='';var h=el('h3');h.appendChild(document.createTextNode(t));h.appendChild(el('span',null,r||''));panel.appendChild(h);}
 function showLane(panel,F){head(panel,F.label,'Route');panel.appendChild(el('p','cy-pn',F.n));panel.appendChild(el('p','cy-pn cy-dim','Source and date for each figure are in the cards on the left.'));}
 function showChoke(panel,k,d,name){head(panel,name,'IMF PortWatch');
  if(!d||!d.latest||!ok(d.latest.n_total)){panel.appendChild(el('p','cy-pn','No count in the latest update.'));return;}
  var L=d.latest,a=d.avg7_computed,y=d.avg7_year_earlier_computed,pc=d.change_vs_year_earlier_pct_computed,dl=el('dl','cy-kv');
  function row(a,b){dl.appendChild(el('dt',null,a));dl.appendChild(el('dd',null,b));}
  row('Data day',fmtDate(L.date));row('Vessels',String(L.n_total)+(ok(L.n_tanker)?' ('+L.n_tanker+' tankers)':''));
  if(a&&ok(a.value))row('7-day average',a.value.toFixed(1));if(y&&ok(y.value))row('Year earlier',y.value.toFixed(1));
  if(ok(pc))row('Change',(pc>0?'+':'−')+Math.abs(pc).toFixed(0)+'%');
  panel.appendChild(dl);panel.appendChild(el('p','cy-pn cy-dim','Vessels counted by AIS, not barrels. PortWatch publishes several days late.'));}
 function figCard(f){var c=el('div','cy-fig');c.appendChild(el('div','cy-fl',f.l));var v=el('div','cy-fv');v.appendChild(document.createTextNode(f.v));if(f.u)v.appendChild(el('small',null,' '+f.u));c.appendChild(v);if(f.n)c.appendChild(el('p','cy-fn',f.n));
  var s=el('div','cy-fs');if(f.url)s.appendChild(link(f.src,f.url));else s.appendChild(document.createTextNode(f.src||''));if(f.d)s.appendChild(document.createTextNode(' · '+f.d));c.appendChild(s);return c;}
 function chart(C){
  var box=el('div','cy-chart');box.appendChild(el('h3',null,C.title));var host=el('div','cy-host');box.appendChild(host);
  var unit=C.unit||'million b/d';
  var draw=function(){if(!window.ContangoCharts){var sc=document.createElement('script');sc.src='assets/charts.js';sc.onload=draw;document.head.appendChild(sc);return;}ContangoCharts.columns(host,{height:230,yMin:0,heat:true,name:'Value',ink3:'#8896ab',grid:'#1e2735',hiFill:'#8896ab',label:C.title,
    yFormat:function(v){return v>=10?v.toFixed(0):v>=1?(Math.round(v*10)/10)+'':(Math.round(v*100)/100)+'';},tipFormat:function(v){return v+' '+unit;},
    items:C.bars.map(function(b){return{label:b.l,sub:b.n||'',full:b.l+(b.n?' ('+b.n+')':''),value:b.v,color:b.alt?'#d4a24a':null};})});};
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){draw();io.disconnect();}},{threshold:.2});io.observe(host);host.style.minHeight='230px';}else draw();
  var n=el('p','cy-cn',C.note+' ');n.appendChild(link(C.src,C.url));box.appendChild(n);
  return box;}
 function timeline(T){var box=el('div','cy-tl');box.appendChild(el('h3',null,'What has happened'));var ol=el('ol');T.forEach(function(e){var li=el('li','cy-r');li.appendChild(el('time',null,fmtDate(e.d)));var d=el('div');d.appendChild(el('p',null,e.t));var s=el('span');s.appendChild(link(e.src,e.url));d.appendChild(s);li.appendChild(d);ol.appendChild(li);});box.appendChild(ol);return box;}

 window.CY={timeline:timeline,el:el,sv:sv,fj:fj,link:link,fmtDate:fmtDate,figCard:figCard,chart:chart,ok:ok};
 window.renderCountry=function(rootId,key){
  var root=document.getElementById(rootId);if(!root)return;
  Promise.all([fj('data/countries.json'),fj('data/osp.json'),fj('data/free-prices.json'),fj('data/chokepoints-live.json')]).then(function(r){
   var C=r[0]&&r[0][key],osp=r[1],fp=r[2],ck=r[3];if(!C){root.appendChild(el('p','cy-empty','Country data did not load.'));return;}
   root.textContent='';
   var wrap=el('div','cy-in');
   var h=el('header','cy-head');h.appendChild(el('p','cy-kick',C.kick+' · as of '+fmtDate(C.asof)));h.appendChild(el('h1',null,C.name));h.appendChild(el('p','cy-hl',C.headline));h.appendChild(el('p','cy-lede',C.lede));wrap.appendChild(h);
   // live strip
   var strip=el('div','cy-live'),br=fp&&(fp.quotes||[]).filter(function(q){return q.code==='BRENT_FUT';})[0];
   function lv(l,v,u,n){var c=el('div','cy-lv');c.appendChild(el('span','cy-ll',l));var b=el('b',null,v);c.appendChild(b);if(u)c.appendChild(el('small',null,u));if(n)c.appendChild(el('em',null,n));strip.appendChild(c);}
   if(br&&ok(br.price))lv('Brent futures','$'+br.price.toFixed(2),'per barrel',(ok(br.change_pct_computed)?(br.change_pct_computed>0?'+':'−')+Math.abs(br.change_pct_computed).toFixed(1)+'% on the day · ':'')+'ICE via Yahoo, about 15 min delayed');
   ((C.live&&C.live.osp)||[]).forEach(function(g){var e=osp&&(osp.entries||[]).filter(function(x){return x.grade===g;})[0];if(e&&ok(e.diff))lv(g+' OSP',(e.diff>0?'+':'−')+'$'+Math.abs(e.diff).toFixed(2),'vs '+(e.basis_label||'benchmark'),(osp.cycle_label||'')+' · '+(e.source_name||'')+', '+fmtDate(e.reported));});
   var hz=ck&&ck.chokepoints&&ck.chokepoints.hormuz;if(hz&&hz.latest&&ok(hz.latest.n_total)){var pc=hz.change_vs_year_earlier_pct_computed;lv('Hormuz transits',String(hz.latest.n_total),'vessels on '+fmtDate(hz.latest.date),(ok(pc)?(pc>0?'+':'−')+Math.abs(pc).toFixed(0)+'% vs a year earlier (7-day average) · ':'')+'IMF PortWatch');}
   var M=C.media;
   if(M&&M.photos&&M.photos.length){var band=el('div','cy-ph');M.photos.forEach(function(ph,i){var f=el('figure',i===0?'w':null),im=document.createElement('img');im.src=ph.file;im.alt=ph.alt;im.loading='lazy';im.decoding='async';f.appendChild(im);var fc=el('figcaption',null,ph.caption+' ');fc.appendChild(document.createTextNode('Photo: '));var a=el('a',null,ph.credit);a.href=ph.url;a.target='_blank';a.rel='noopener noreferrer';fc.appendChild(a);fc.appendChild(document.createTextNode(', Pexels (free licence).'));f.appendChild(fc);band.appendChild(f);});wrap.appendChild(band);}
   wrap.appendChild(strip);
   // map + panel
   var mp=el('div','cy-map-wrap'),mbox=el('div','cy-map'),panel=el('aside','cy-panel');panel.setAttribute('aria-live','polite');mp.appendChild(mbox);mp.appendChild(panel);wrap.appendChild(mp);
   buildMap(mbox,panel,window.WORLD_MAP,C.map,{ck:ck});
   var first=C.map.flows.filter(function(f){return f.label;})[0];if(first)showLane(panel,first);
   // figures
   var fg=el('div','cy-figs');C.figs.forEach(function(f){fg.appendChild(figCard(f));});wrap.appendChild(fg);
   // chart + timeline
   var two=el('div','cy-two');if(C.chart)two.appendChild(chart(C.chart));else two.className='cy-two cy-one';two.appendChild(timeline(C.timeline));wrap.appendChild(two);
   wrap.appendChild(el('p','cy-foot','Figures are from the sources linked on each card and are as of the date shown. Live values refresh with the site data. Where sources differ we show both.'));
   root.appendChild(wrap);
   if(M&&M.video){(function(){
    var st=el('div','cy-vstage');st.setAttribute('aria-hidden','true');var v=document.createElement('video');v.className='cy-hvid';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.poster=M.poster;var so=document.createElement('source');so.src=M.video;so.type='video/mp4';v.appendChild(so);var vl=el('div','cy-hveil');st.appendChild(v);st.appendChild(vl);root.insertBefore(st,root.firstChild);root.classList.add('cy-scenic');
    var rd=matchMedia('(prefers-reduced-motion: reduce)').matches,b=document.body;
    function fit(){root.style.marginTop='0px';var t=root.getBoundingClientRect().top+scrollY;root.style.marginTop=(-t)+'px';}
    function chk(){b.classList.toggle('scenic-top',scrollY<4);}
    fit();chk();addEventListener('scroll',chk,{passive:true});addEventListener('resize',fit);addEventListener('load',fit);
    if(!rd){var go=function(){var p=v.play();if(p&&p.catch)p.catch(function(){});};go();if('IntersectionObserver' in window)new IntersectionObserver(function(e){if(e[0].isIntersecting)go();else v.pause();},{threshold:.02}).observe(st);}
    var tick=0;function upd(){tick=0;var r=root.getBoundingClientRect(),H=st.offsetHeight||600;vl.style.opacity=(Math.max(0,Math.min(1,(-r.top)/(H*.6)))*.97).toFixed(3);}
    addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(upd);},{passive:true});upd();})();}
   if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15});root.querySelectorAll('.cy-r').forEach(function(n){io.observe(n);});}else root.querySelectorAll('.cy-r').forEach(function(n){n.classList.add('in');});
  });
 };
})();
