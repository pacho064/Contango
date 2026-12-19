(function(){
"use strict";
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function $(i){return document.getElementById(i);}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function sv(t,a){var e=document.createElementNS('http://www.w3.org/2000/svg',t);for(var k in a)e.setAttribute(k,a[k]);return e;}
function get(u){return fetch(u+'?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
function f1(v){return (Math.round(v*10)/10).toFixed(1);}
var tipEl=null;
function gsTip(ev,lines,col){if(!tipEl){tipEl=h('div','gs-tipg');document.body.appendChild(tipEl);}tipEl.textContent='';tipEl.style.borderLeftColor=col||'#5b8def';lines.filter(Boolean).forEach(function(l,i){tipEl.appendChild(h(i?'span':'b',null,l));});tipEl.style.display='block';var w=tipEl.offsetWidth,x=ev.clientX+16,y=ev.clientY+16;if(x+w>innerWidth-8)x=ev.clientX-w-16;if(y+tipEl.offsetHeight>innerHeight-8)y=ev.clientY-tipEl.offsetHeight-16;tipEl.style.left=x+'px';tipEl.style.top=y+'px';}
function gsTipHide(){if(tipEl)tipEl.style.display='none';}
document.addEventListener('mousemove',function(ev){var t=ev.target&&ev.target.closest?ev.target.closest('[data-tip]'):null;if(!t){if(!(ev.target&&ev.target.closest&&ev.target.closest('svg.gs-svg')))gsTipHide();return;}gsTip(ev,t.getAttribute('data-tip').split('|'),t.getAttribute('data-c')||t.style.background||null);});
function lnk(txt,url){var a=h('a',null,txt);if(url&&/^https?:/.test(url)){a.href=url;a.target='_blank';a.rel='noopener noreferrer';}return a;}
function srcLine(el,prefix,src,url,extra){el.textContent='';el.appendChild(document.createTextNode(prefix+' '));el.appendChild(lnk(src,url));if(extra)el.appendChild(document.createTextNode(' '+extra));}
var BLUE='#5b8def',RED='#e4513f',TEAL='#3fb8af',GREY='#566277',AMB='#d4a24a';
var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15}):null;
function reveal(el){if(!io||reduce){el.classList.add('in');return;}io.observe(el);}

Promise.all([get('data/gas-world.json'),get('data/gas-storage.json'),get('data/free-prices.json'),get('data/countries.json')]).then(function(r){
  var W=r[0],G=r[1]&&r[1].eu,F=r[2],C=r[3];
  if(!W){$('gs-nums').appendChild(h('div','gs-n','Gas reference data did not load.'));return;}
  var Q=function(code){return F&&F.quotes?F.quotes.filter(function(q){return q.code===code;})[0]:null;};
  var hzShare=0;W.lng_exports.rows.forEach(function(x){if(x.hormuz)hzShare+=x.pct;});
  var top3=W.lng_exports.rows.slice(0,3).reduce(function(s,x){return s+x.pct;},0);
  var qt=W.qatar_test,qAvg=qt.annual_2025_mt/12,qPct=qt.nov_projected_mt/qAvg*100;

  // hero numbers
  var N=$('gs-nums');
  function num(cls,big,line1,line2){var d=h('div','gs-num '+cls);d.appendChild(h('b',null,big));d.appendChild(h('span',null,line1));if(line2)d.appendChild(h('span',null,line2));N.appendChild(d);}
  if(G&&G.full_pct!=null){var dd=G.vs_year_earlier_pts_computed;num(dd<0?'dn':'up',f1(G.full_pct)+'%','EU storage full, gas day '+G.gas_day,(dd<0?'':'+')+f1(dd)+' points against a year earlier (computed). GIE AGSI.');}
  var ttf=Q('TTF_FUT');if(ttf)num('',f1(ttf.price),'Dutch TTF, €/MWh, front month','Delayed. '+ttf.source+', '+String(ttf.as_of).slice(0,10)+'.');
  var hh=Q('HH_FUT');if(hh)num('',hh.price.toFixed(2),'Henry Hub, $/MMBtu, front month','Delayed. '+hh.source+', '+String(hh.as_of).slice(0,10)+'.');
  num('dn',f1(hzShare)+'%','of 2025 LNG exports ship through Hormuz','Qatar plus UAE, computed from the ACER/ICIS shares below.');
  num('dn',Math.round(qPct)+'%','Qatar November LNG vs its 2025 monthly average','Projection of 3.3 Mt against 6.8 Mt (computed).');



  // LNG exporters
  $('gs-lng-lede').textContent='The United States, Qatar and Australia shipped '+Math.round(top3)+'% of LNG in 2025 (computed from the ACER/ICIS shares). Global trade hit a record 56.3 Bcf/d, and the US supplied most of the growth.';
  var mx=W.lng_exports.rows[0].pct,bars=$('gs-lng-bars');
  W.lng_exports.rows.forEach(function(x){var row=h('div','gs-bar');row.appendChild(h('span',null,x.c));var tr=h('div','tr'),i=h('i');i.style.width=(x.pct/mx*100)+'%';i.style.background=x.hormuz?RED:(x.map?BLUE:GREY);tr.appendChild(i);row.appendChild(tr);row.appendChild(h('span','v',x.pct.toFixed(1)+'%'));bars.appendChild(row);});
  srcLine($('gs-lng-src'),'Source:',W.lng_exports.source,W.lng_exports.url,'· 2025 data, page updated '+W.lng_exports.source_updated+'. '+W.lng_exports.note);
  reveal(bars.parentNode.parentNode);
  if(window.Viz){var dn=Viz.donut([{value:hzShare,color:RED,label:'Through Hormuz'},{value:100-hzShare,color:'#2a3547',label:'Everything else'}],{size:190,stroke:30,center:f1(hzShare)+'%',label:'Share of LNG exports through Hormuz'});$('gs-donut').appendChild(dn.el);if(reduce)dn.reveal(1);else{var t0=null;(function st(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/1200);dn.reveal(p);if(p<1)requestAnimationFrame(st);})(performance.now());}}
  $('gs-hz-big').textContent=f1(hzShare)+'%';$('gs-hz-note').textContent='Qatar '+W.lng_exports.rows[1].pct+'% plus UAE '+W.lng_exports.rows[11].pct+'% of 2025 exports (computed). EIA puts the supply removed by the closure at about 20%.';
  var fx=$('gs-lng-facts');W.lng_facts.forEach(function(f){var d=h('div','gs-fact'),b=h('b',null,f.v);if(f.u)b.appendChild(h('small',null,f.u));d.appendChild(b);d.appendChild(h('span',null,f.l));var e=h('em');e.appendChild(lnk(f.src,f.url));e.appendChild(document.createTextNode(' · '+f.d));d.appendChild(e);fx.appendChild(d);});

  // Qatar
  var qb=C&&C.qatar&&C.qatar.figs?C.qatar.figs:[];var rl17=qb.filter(function(x){return x.l==='Ras Laffan capacity lost';})[0];
  $('gs-q-lede').textContent='Qatar normally sends out about '+f1(qAvg)+' million tonnes of LNG a month. The November projection in our Qatar brief is '+qt.nov_projected_mt+', or '+Math.round(qPct)+'% of that average.';
  var cs=sv('svg',{viewBox:'0 0 420 250',class:'gs-svg',role:'img','aria-label':'Qatar monthly LNG exports: 2025 average against November 2026 projection'});
  var bw=110,base=205,sc=150/qAvg;
  [[60,qAvg,'2025 monthly average',BLUE,'computed'],[240,qt.nov_projected_mt,'Nov 2026 projection',RED,'The National']].forEach(function(b){var hh2=b[1]*sc;var rc=sv('rect',{x:b[0],y:base,width:bw,height:0,rx:4,fill:b[3]});if(reduce){rc.setAttribute('y',base-hh2);rc.setAttribute('height',hh2);}else{rc.style.transition='all 1s cubic-bezier(.2,.7,.2,1)';setTimeout(function(){rc.setAttribute('y',base-hh2);rc.setAttribute('height',hh2);},200);}cs.appendChild(rc);
    var t=sv('text',{x:b[0]+bw/2,y:base-hh2-8,'text-anchor':'middle',fill:'#e8eef6','font-size':20});t.textContent=f1(b[1])+' Mt';cs.appendChild(t);var l=sv('text',{x:b[0]+bw/2,y:base+20,'text-anchor':'middle',fill:'#b6c2d4','font-size':11});l.textContent=b[2];cs.appendChild(l);var l2=sv('text',{x:b[0]+bw/2,y:base+36,'text-anchor':'middle',fill:'#667389','font-size':10});l2.textContent=b[4];cs.appendChild(l2);});
  $('gs-q-chart').appendChild(cs);
  var qf=$('gs-q-facts');
  [['81.5 Mt','Qatar LNG exports in 2025, 18.7% of world trade',W.qatar_test.annual_src,W.qatar_test.annual_url]].concat(rl17?[[rl17.v+' '+rl17.u,'Ras Laffan export capacity lost',rl17.src,rl17.url]]:[]).forEach(function(x){var d=h('div','gs-fact');d.appendChild(h('b',null,x[0]));d.appendChild(h('span',null,x[1]));var e=h('em');e.appendChild(lnk(x[2],x[3]));d.appendChild(e);qf.appendChild(d);});
  $('gs-q-note').appendChild(document.createTextNode(qt.note+' More in the '));$('gs-q-note').appendChild(lnk('Qatar brief','qatar.html'));$('gs-q-note').lastChild.removeAttribute('target');$('gs-q-note').appendChild(document.createTextNode('.'));
  reveal($('gs-q-chart').parentNode.parentNode);

  // producers
  var P=W.producers,rows=P.rows.slice(),sumTop=rows.reduce(function(s,x){return s+x.v;},0);
  $('gs-p-lede').textContent='The United States produced about '+Math.round(P.rows[0].v/P.world_total*100)+'% of the world\'s gas in 2024 (computed) and Russia 15%. Iran, China, Canada and Qatar follow. The US used 913 of its 1,074 bcm at home in 2025 (85%, computed from Energy Institute figures via Rigzone), and China, at 442 bcm of consumption, uses more than it produces.';
  var items=rows.map(function(x,i){return {label:x.c,value:x.v,color:['#5b8def','#6fa8e6','#9b8cf0','#d4a24a','#3fb8af','#e4513f'][i],sub:'bcm'};});
  items.push({label:'Rest of world (computed)',value:P.world_total-sumTop,color:'#566277',sub:'bcm'});
  if(window.Viz){var tm=Viz.treemap(items,600,380,{label:'Gas production by country, 2024'});$('gs-tree').appendChild(tm.el);if(reduce)tm.reveal(1);else{var t1=null;(function st2(ts){if(!t1)t1=ts;var p=Math.min(1,(ts-t1)/1400);tm.reveal(p);if(p<1)requestAnimationFrame(st2);})(performance.now());}}
  srcLine($('gs-p-src'),'Source:',P.source.split(',')[0],P.url,'. World total '+P.world_total+' bcm from Energy Institute via Industrial Info. Values in billion cubic metres.');
  var p25=$('gs-p25');P.y2025.rows.forEach(function(x){var d=h('div','gs-fact'),b=h('b',null,x.v.toLocaleString('en-US',{maximumFractionDigits:1}));b.appendChild(h('small',null,'bcm · '+(x.yoy>0?'+':'')+x.yoy+'% on 2024'));d.appendChild(b);d.appendChild(h('span',null,x.c+', 2025 production'));p25.appendChild(d);});
  var d25=h('div','gs-fact');d25.appendChild(h('b',null,P.y2025.world_total.toLocaleString('en-US',{maximumFractionDigits:1})));d25.firstChild.appendChild(h('small',null,'bcm world total, 2025'));d25.appendChild(h('span',null,'Russia fell as US output rose.'));p25.appendChild(d25);
  srcLine($('gs-p25-src'),'Source:',P.y2025.source,P.y2025.url,'. Only the top three countries are given for 2025 in this report.');
  reveal($('gs-tree').parentNode);

  // storage
  if(G&&G.seasonal&&G.seasonal.length){
    var S=G.seasonal,dd2=G.vs_year_earlier_pts_computed,hd=document.querySelector('#storage .gs-h');
    if(dd2!=null)hd.textContent=dd2<0?'Europe goes into winter '+Math.round(Math.abs(dd2))+' points behind last year.':'Europe goes into winter '+Math.round(dd2)+' points ahead of last year.';
    $('gs-s-lede').textContent='EU storage was '+f1(G.full_pct)+'% full on '+G.gas_day+', against '+f1(G.year_earlier.full_pct)+'% a year earlier and a five-year average of '+f1(G.avg_prior_5y_full_pct_computed)+'% (the last two are our arithmetic). On that day withdrawals were '+f1(G.withdrawal_gwh/1000)+' TWh against injections of '+f1(G.injection_gwh/1000)+' TWh.';
    var VW=1000,VH=320,px=44,py=14,pw=VW-px-16,ph=VH-py-34,lo=30,hi2=100;
    function X(i){return px+i/(S.length-1)*pw;}function Y(v){return py+ph-(v-lo)/(hi2-lo)*ph;}
    var cs2=sv('svg',{viewBox:'0 0 '+VW+' '+VH,class:'gs-svg',role:'img','aria-label':'EU gas storage over twelve months against a year earlier and the five-year range'});
    [40,60,80,100].forEach(function(v){cs2.appendChild(sv('line',{x1:px,x2:VW-16,y1:Y(v),y2:Y(v),stroke:'#1e2735'}));var t=sv('text',{x:px-8,y:Y(v)+4,'text-anchor':'end',fill:'#667389','font-size':11});t.textContent=v+'%';cs2.appendChild(t);});
    var up=S.map(function(s,i){return X(i)+','+Y(s.range_5y_max);}),dn2=S.map(function(s,i){return X(i)+','+Y(s.range_5y_min);}).reverse();
    cs2.appendChild(sv('polygon',{points:up.concat(dn2).join(' '),fill:'rgba(136,150,171,.22)'}));
    var df=sv('defs',{});var lg=sv('linearGradient',{id:'gsg',x1:0,y1:0,x2:0,y2:1});lg.appendChild(sv('stop',{offset:'0%','stop-color':'#e8eef6','stop-opacity':.22}));lg.appendChild(sv('stop',{offset:'100%','stop-color':'#e8eef6','stop-opacity':0}));df.appendChild(lg);cs2.appendChild(df);
    cs2.appendChild(sv('polygon',{points:S.map(function(s,i){return X(i)+','+Y(s.full_pct);}).join(' ')+' '+X(S.length-1)+','+Y(lo)+' '+X(0)+','+Y(lo),fill:'url(#gsg)'}));
    function pl(key,col,w,dash){var d=S.map(function(s,i){return s[key]==null?null:(X(i)+','+Y(s[key]));}).filter(Boolean).join(' ');var e=sv('polyline',{points:d,fill:'none',stroke:col,'stroke-width':w,'stroke-linejoin':'round'});if(dash)e.setAttribute('stroke-dasharray',dash);cs2.appendChild(e);return e;}
    pl('prior_year_pct','#6fa8e6',1.6,'4 4');var main=pl('full_pct','#e8eef6',2.6);
    var lastI=S.length-1;cs2.appendChild(sv('circle',{cx:X(lastI),cy:Y(S[lastI].full_pct),r:5,fill:RED}));
    var lt=sv('text',{x:X(lastI)-10,y:Y(S[lastI].full_pct)-34,'text-anchor':'end',fill:'#e8eef6','font-size':13});lt.textContent=f1(S[lastI].full_pct)+'% on '+S[lastI].gas_day;cs2.appendChild(lt);
    var seen={};S.forEach(function(s,i){var m=s.gas_day.slice(0,7);if(!seen[m]&&s.gas_day.slice(8)<='05'){seen[m]=1;var t=sv('text',{x:X(i),y:VH-10,'text-anchor':'middle',fill:'#667389','font-size':11});t.textContent=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m.slice(5)-1]+(m.slice(5)==='01'?" '"+m.slice(2,4):'');cs2.appendChild(t);}});
    var xh=sv('line',{y1:py,y2:py+ph,stroke:'#e8eef6','stroke-opacity':.5,'stroke-dasharray':'3 3',style:'display:none'}),dot=sv('circle',{r:5,fill:'#e8eef6',stroke:'#0a0d12','stroke-width':2,style:'display:none'});cs2.appendChild(xh);cs2.appendChild(dot);
    var ov=sv('rect',{x:px,y:py,width:pw,height:ph,fill:'transparent',style:'cursor:crosshair'});cs2.appendChild(ov);
    ov.addEventListener('mousemove',function(ev){var r=cs2.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width*VW,i=Math.max(0,Math.min(S.length-1,Math.round((fx-px)/pw*(S.length-1)))),s=S[i];xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';dot.setAttribute('cx',X(i));dot.setAttribute('cy',Y(s.full_pct));dot.style.display='';
      var d=s.full_pct-s.range_5y_mean_computed;gsTip(ev,[s.gas_day,'EU storage '+f1(s.full_pct)+'% full',s.prior_year_pct!=null?'A year earlier '+f1(s.prior_year_pct)+'%':'','Five-year average '+f1(s.range_5y_mean_computed)+'% ('+(d>=0?'+':'')+f1(d)+' points, computed)','Five-year range '+f1(s.range_5y_min)+' to '+f1(s.range_5y_max)+'%'],d<0?'#e4513f':'#5b8def');});
    ov.addEventListener('mouseleave',function(){xh.style.display='none';dot.style.display='none';gsTipHide();});
    $('gs-s-chart').appendChild(cs2);
    if(!reduce&&main.getTotalLength){var L=main.getTotalLength();main.style.strokeDasharray=L;main.style.strokeDashoffset=L;main.style.transition='stroke-dashoffset 2s ease';setTimeout(function(){main.style.strokeDashoffset=0;},300);}
    srcLine($('gs-s-src'),'Source:','GIE AGSI+','https://agsi.gie.eu/','. EU aggregate, gas days '+S[0].gas_day+' to '+S[lastI].gas_day+'. The five-year range is GIE\'s; the average is computed.');
    // calendar heatmap
    var cell=15,gap=3,cols=Math.ceil((S.length+6)/7)+1,hm=sv('svg',{viewBox:'0 0 '+(cols*(cell+gap)+30)+' '+(7*(cell+gap)+24),class:'gs-svg',role:'img','aria-label':'Daily EU storage against the five-year average'});
    var start=new Date(S[0].gas_day+'T00:00:00Z'),off=(start.getUTCDay()+6)%7;
    ['Mon','Wed','Fri'].forEach(function(d,i){var t=sv('text',{x:0,y:20+i*2*(cell+gap)+11,fill:'#667389','font-size':9});t.textContent=d;hm.appendChild(t);});
    function colr(v){var m=Math.max(-20,Math.min(20,v))/20;if(m<0){return 'rgba(228,81,63,'+(0.18+(-m)*0.82).toFixed(2)+')';}return 'rgba(91,141,239,'+(0.18+m*0.82).toFixed(2)+')';}
    var mnLast=-1;S.forEach(function(s,i){var idx=i+off,c=Math.floor(idx/7),r=idx%7,diff=s.full_pct-s.range_5y_mean_computed;var rc=sv('rect',{x:30+c*(cell+gap),y:20+r*(cell+gap),width:cell,height:cell,rx:3,fill:colr(diff)});var tt=sv('title',{});tt.textContent=s.gas_day+': '+f1(s.full_pct)+'% full, '+(diff>0?'+':'')+f1(diff)+' points vs five-year average (computed)';rc.appendChild(tt);hm.appendChild(rc);
      var mo=+s.gas_day.slice(5,7);if(mo!==mnLast&&r<=3){mnLast=mo;var t=sv('text',{x:30+c*(cell+gap),y:12,fill:'#667389','font-size':10});t.textContent=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][mo-1];hm.appendChild(t);}});
    [].forEach.call(hm.querySelectorAll('rect'),function(r,i){var s=S[i];if(!s)return;var d=s.full_pct-s.range_5y_mean_computed;r.setAttribute('data-tip',s.gas_day+'|'+f1(s.full_pct)+'% full|'+(d>=0?'+':'')+f1(d)+' points against the five-year average (computed)');r.setAttribute('data-c',d<0?'#e4513f':'#5b8def');});
    $('gs-heat').appendChild(hm);
    var hl=$('gs-heat-leg');[['rgba(228,81,63,1)','20 points below average or more'],['rgba(228,81,63,.4)','a little below'],['rgba(91,141,239,.4)','a little above'],['rgba(91,141,239,1)','20 points above or more']].forEach(function(x){var s=h('span');var i=h('i');i.style.background=x[0];s.appendChild(i);s.appendChild(document.createTextNode(x[1]));hl.appendChild(s);});
    reveal($('gs-s-chart').parentNode);
  }else{$('gs-s-lede').textContent='EU storage data did not load.';}

  // prices
  var pr=$('gs-prices');
  [['TTF_FUT','Dutch TTF, Europe\'s gas benchmark','€/MWh',BLUE],['HH_FUT','Henry Hub, the US benchmark','$/MMBtu',TEAL]].forEach(function(p){var q=Q(p[0]);if(!q)return;var d=h('div','gs-price');d.appendChild(h('div','l',p[1]));var b=h('b',null,p[0]==='HH_FUT'?q.price.toFixed(2):f1(q.price));b.appendChild(h('small',null,p[2]));d.appendChild(b);
    if(window.Viz&&q.spark_daily&&q.spark_daily.length>2){var s=h('div','s');var sp=Viz.spark(q.spark_daily,p[3],240,54);if(sp&&sp.nodeType)s.appendChild(sp.el||sp);d.appendChild(s);}
    var n=h('div','gs-n');n.appendChild(document.createTextNode('Front month, delayed. '+(q.change_pct_computed!=null?(q.change_pct_computed>0?'+':'')+q.change_pct_computed+'% on the day (computed). ':'')));n.appendChild(lnk(q.source,q.url));n.appendChild(document.createTextNode(' · '+String(q.as_of).slice(0,10)));d.appendChild(n);pr.appendChild(d);});
  $('gs-pr-lede').textContent='Both are delayed front-month futures. Europe and the US price gas in different currencies and units, so no ratio is computed here.';
  // LPG
  var L2=W.lpg;$('gs-l-lede').textContent='Loadings in the first half of 2025 were 77.3 million tonnes. The US took 45.1% of them and the Gulf producers 23.8%, according to a shipping report; Iran adds 6.1% outside the GCC.';
  var lb2=$('gs-lpg-bars'),lm=L2.rows[0].mt;L2.rows.forEach(function(x){var row=h('div','gs-bar');row.appendChild(h('span',null,x.c));var tr=h('div','tr'),i=h('i');i.style.width=(x.mt/lm*100)+'%';i.style.background=x.gulf?RED:BLUE;tr.appendChild(i);row.appendChild(tr);row.appendChild(h('span','v',x.mt+' Mt'));lb2.appendChild(row);});
  srcLine($('gs-lpg-src'),'Source:','Hellenic Shipping News',L2.loadings_url,'. Million tonnes of seaborne loadings, January to June 2025. Countries listed in the report only.');
  reveal(lb2.parentNode.parentNode);
  var bl=$('gs-lpg-bal');[[L2.supply_mt_2025+' Mt','Global LPG supply, 2025 (+2.7%)'],[L2.demand_mt_2025+' Mt','Global LPG demand, 2025 (+1.2%)'],[L2.us_production_mt_2025+' Mt','US LPG production, 2025 (+6.5%), '+Math.round(L2.us_production_mt_2025/L2.supply_mt_2025*100)+'% of world supply (computed)']].forEach(function(x){var d=h('div','gs-fact');d.appendChild(h('b',null,x[0]));d.appendChild(h('span',null,x[1]));bl.appendChild(d);});
  srcLine($('gs-lpg-bsrc'),'Source:','Argus for the World Liquid Gas Association',L2.balance_url,'· '+L2.balance_d+'. The article headline concerns EIA forecasts; the figures are from the Argus Q&A on the same page.');

  // buyers matrix (UN Comtrade importer reports)
  get('data/gas-trade.json').then(function(T){
    if(!T||!T.products){$('gs-b-lede').textContent='Trade data did not load.';return;}
    var GULF=/^(Qatar|United Arab|Oman|Kuwait|Saudi|Iran|Bahrain|Iraq)/;
    var tabs=$('gs-b-tabs'),cur=0;
    function show(i){
      cur=i;Array.prototype.forEach.call(tabs.children,function(b,k){b.classList.toggle('on',k===i);});
      var P=T.products[i],tot={};
      P.importers.forEach(function(r){r.top_origins.forEach(function(o){tot[o.origin]=(tot[o.origin]||0)+o.usd;});});
      var cols=Object.keys(tot).filter(function(k){return !/nes$/.test(k);}).sort(function(a,b){return tot[b]-tot[a];}).slice(0,10);
      var tb=h('table');var hd=h('tr');hd.appendChild(h('th','r','Buyer'));cols.forEach(function(c){hd.appendChild(h('th',null,c.replace('Russian Federation','Russia').replace('United Arab Emirates','UAE').replace('USA','US')));});tb.appendChild(hd);
      P.importers.forEach(function(r){var tr=h('tr');var th=h('th','r',r.importer);th.appendChild(h('span','yr',r.year));tr.appendChild(th);
        cols.forEach(function(c){var o=r.top_origins.filter(function(x){return x.origin===c;})[0];var td=h('td',o?null:'e');
          if(o){var p=o.share_pct_computed||0;var gulf=GULF.test(c);td.textContent=p>=1?Math.round(p):'<1';td.style.background=(gulf?'rgba(228,81,63,':'rgba(91,141,239,')+(0.12+Math.min(p,70)/70*0.85).toFixed(2)+')';
            td.title=r.importer+' from '+c+': '+f1(p)+'% of its '+P.short+' imports, US$'+(o.usd/1e9).toFixed(2)+' billion'+(o.tonnes?', '+(o.tonnes/1e6).toFixed(2)+' million tonnes':'');}
          else td.textContent='.';tr.appendChild(td);});tb.appendChild(tr);});
      var m=$('gs-mx');m.textContent='';m.appendChild(tb);
      srcLine($('gs-b-src'),'Source:','UN Comtrade','https://comtradeplus.un.org/','. HS '+P.hs+', importer reports, customs value; cells are each origin\'s share of that buyer\'s imports, computed. Only each buyer\'s top '+8+' origins are kept; a blank means outside that list. '+(P.not_reporting.length?'Not reporting in the data: '+P.not_reporting.join(', ')+'.':''));
      var tl=$('gs-b-tot');tl.textContent='';var ks=Object.keys(P.origin_totals_usd_computed).filter(function(k){return !/nes$/.test(k);}).slice(0,8),mx=P.origin_totals_usd_computed[ks[0]];
      ks.forEach(function(k){var v=P.origin_totals_usd_computed[k];var row=h('div','gs-bar');row.appendChild(h('span',null,k.replace('Russian Federation','Russia').replace('USA','United States')));var trk=h('div','tr'),b=h('i');b.style.width=(v/mx*100)+'%';b.style.background=GULF.test(k)?RED:BLUE;trk.appendChild(b);row.appendChild(trk);row.appendChild(h('em',null,'$'+(v/1e9).toFixed(1)+'bn'));tl.appendChild(row);});
      srcLine($('gs-b-tsrc'),'Source:','UN Comtrade','https://comtradeplus.un.org/','. Sum of the top origins named by the '+P.importers.length+' reporting buyers, US$ billion (computed). Pipeline gas includes re-exports between European countries, so the same molecule can appear twice.');
    }
    T.products.forEach(function(P,i){var b=h('button','gs-tab',P.short);b.type='button';b.setAttribute('role','tab');b.onclick=function(){show(i);};tabs.appendChild(b);});
    $('gs-b-lede').textContent='Exporters such as Qatar, the UAE and Oman publish little trade detail, so this page reads the buyers\' customs reports instead. It shows, for each major importer, where its gas or LPG came from in the latest year reported ('+T.products[0].importers[0].year+' for most). Data generated '+T.generated_utc.slice(0,10)+'.';
    show(0);
  });

  // tooltips: bars, svg titles, qatar columns
  [].forEach.call(document.querySelectorAll('.gs-bar'),function(r){var sp=r.querySelector('span'),em=r.lastElementChild;var v=em&&em!==sp?em.textContent:'';r.setAttribute('data-tip',(sp?sp.textContent:'')+'|'+v);});
  [].forEach.call(document.querySelectorAll('#gs-q-chart rect'),function(r,i){r.setAttribute('data-tip',(i?'Nov 2026 projection|'+qt.nov_projected_mt+' Mt, The National':'2025 monthly average|'+f1(qAvg)+' Mt (computed)'));});
  function conv(){[].forEach.call(document.querySelectorAll('svg title'),function(t){var p=t.parentNode;if(p&&!p.getAttribute('data-tip')){p.setAttribute('data-tip',t.textContent.replace(/: /,'|'));}t.parentNode.removeChild(t);});[].forEach.call(document.querySelectorAll('.viz-tile[title]'),function(t){t.setAttribute('data-tip',t.title.replace(/: /,'|'));t.removeAttribute('title');});}
  conv();setTimeout(conv,800);
});
})();
