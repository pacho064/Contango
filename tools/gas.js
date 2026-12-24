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
  (function(){var rows=W.lng_exports.rows,tot=rows.reduce(function(a,x){return a+x.pct;},0),alloc=rows.map(function(x){var q=x.pct/tot*100;return {x:x,n:Math.floor(q),r:q-Math.floor(q)};}),used=alloc.reduce(function(a,y){return a+y.n;},0);alloc.slice().sort(function(a,b){return b.r-a.r;}).slice(0,100-used).forEach(function(y){y.n++;});
    var pal=['#8fb2f5','#e4513f','#5b8def','#6fa8e6','#7f93d8','#9b8cf0','#3fb8af','#d4a24a','#6c7ea6','#56a39b','#a88f5a','#f08a78','#566277'],cell=18,gap=4,g=sv('svg',{viewBox:'0 0 '+(10*(cell+gap)-gap)+' '+(10*(cell+gap)-gap),class:'gs-svg gs-waffle',role:'img','aria-label':'One hundred squares, each one percent of 2025 LNG exports; red squares ship through the Strait of Hormuz'}),k=0;
    var order=alloc.filter(function(y){return !y.x.hormuz;}),hz=alloc.filter(function(y){return y.x.hormuz;});var seq=hz.concat(order);
    seq.forEach(function(y){var col=y.x.hormuz?RED:pal[(rows.indexOf(y.x))%pal.length];if(!y.x.hormuz)col=y.x.c==='Other'?'#3a465a':(y.x.map?pal[rows.indexOf(y.x)%pal.length]:'#3a465a');for(var j=0;j<y.n;j++,k++){var cx=(k%10)*(cell+gap),cy=Math.floor(k/10)*(cell+gap);var r=sv('rect',{x:cx,y:cy,width:cell,height:cell,rx:3,fill:col,class:'wf'});r.setAttribute('data-tip',y.x.c+'|'+y.x.pct.toFixed(1)+'% of 2025 LNG exports'+(y.x.hormuz?' (ships through Hormuz)':''));if(!reduce){r.style.opacity=0;r.style.transition='opacity .35s ease '+(k*14)+'ms';setTimeout(function(e){e.style.opacity=1;}.bind(null,r),30);}g.appendChild(r);}});
    $('gs-donut').appendChild(g);var lg=h('div','gs-wfl');lg.appendChild(h('span',null,'Each square is 1% of 2025 LNG exports. Red squares ship through Hormuz; blues and others are the remaining exporters (hover for names).'));$('gs-donut').appendChild(lg);})();
  $('gs-hz-big').textContent=f1(hzShare)+'%';$('gs-hz-note').textContent='Qatar '+W.lng_exports.rows[1].pct+'% plus UAE '+W.lng_exports.rows[11].pct+'% of 2025 exports (computed). EIA puts the supply removed by the closure at about 20%.';
  var fx=$('gs-lng-facts');W.lng_facts.forEach(function(f){var d=h('div','gs-fact'),b=h('b',null,f.v);if(f.u)b.appendChild(h('small',null,f.u));d.appendChild(b);d.appendChild(h('span',null,f.l));var e=h('em');e.appendChild(lnk(f.src,f.url));e.appendChild(document.createTextNode(' · '+f.d));d.appendChild(e);fx.appendChild(d);});

  // Qatar
  var qb=C&&C.qatar&&C.qatar.figs?C.qatar.figs:[];var rl17=qb.filter(function(x){return x.l==='Ras Laffan capacity lost';})[0];
  $('gs-q-lede').textContent='Qatar normally sends out about '+f1(qAvg)+' million tonnes of LNG a month. The November projection in our Qatar brief is '+qt.nov_projected_mt+', or '+Math.round(qPct)+'% of that average.';
  var cs=sv('svg',{viewBox:'0 0 520 250',class:'gs-svg',role:'img','aria-label':'Qatar monthly LNG exports: 2025 average against November 2026 projection'});
  var bw=110,base=205,sc=150/qAvg;
  [[60,qAvg,'2025 monthly average',BLUE,'computed'],[240,qt.nov_projected_mt,'Nov 2026 projection',RED,'The National']].forEach(function(b){var hh2=b[1]*sc;var rc=sv('rect',{x:b[0],y:base,width:bw,height:0,rx:4,fill:b[3]});if(reduce){rc.setAttribute('y',base-hh2);rc.setAttribute('height',hh2);}else{rc.style.transition='all 1s cubic-bezier(.2,.7,.2,1)';setTimeout(function(){rc.setAttribute('y',base-hh2);rc.setAttribute('height',hh2);},200);}cs.appendChild(rc);
    var t=sv('text',{x:b[0]+bw/2,y:base-hh2-8,'text-anchor':'middle',fill:'#e8eef6','font-size':20});t.textContent=f1(b[1])+' Mt';cs.appendChild(t);var l=sv('text',{x:b[0]+bw/2,y:base+20,'text-anchor':'middle',fill:'#b6c2d4','font-size':11});l.textContent=b[2];cs.appendChild(l);var l2=sv('text',{x:b[0]+bw/2,y:base+36,'text-anchor':'middle',fill:'#667389','font-size':10});l2.textContent=b[4];cs.appendChild(l2);});
  (function(){var yA=base-qAvg*sc,yN=base-qt.nov_projected_mt*sc;[2,4,6].forEach(function(v){var y=base-v*sc;var ln=sv('line',{x1:30,x2:500,y1:y,y2:y,stroke:'#223044','stroke-width':1});cs.insertBefore(ln,cs.firstChild);var t=sv('text',{x:26,y:y+3,'text-anchor':'end',fill:'#667389','font-size':9});t.textContent=v;cs.insertBefore(t,cs.firstChild);});
    var dl=sv('line',{x1:170,x2:380,y1:yA,y2:yA,stroke:'#8896ab','stroke-dasharray':'3 3','stroke-width':1});cs.appendChild(dl);
    var ar=sv('line',{x1:372,x2:372,y1:yA+2,y2:yN-2,stroke:'#e8eef6','stroke-width':1.5});cs.appendChild(ar);var hd=sv('path',{d:'M367 '+(yN-9)+' L372 '+(yN-2)+' L377 '+(yN-9),fill:'none',stroke:'#e8eef6','stroke-width':1.5});cs.appendChild(hd);
    var lb=sv('text',{x:388,y:(yA+yN)/2+4,'text-anchor':'start',fill:RED,'font-size':15,'font-weight':600});lb.textContent='\u2212'+f1(qAvg-qt.nov_projected_mt)+' Mt';cs.appendChild(lb);
    var lb2=sv('text',{x:388,y:(yA+yN)/2+20,'text-anchor':'start',fill:'#8896ab','font-size':10});lb2.textContent='\u2212'+Math.round(100-qPct)+'% (computed)';cs.appendChild(lb2);})();
  $('gs-q-chart').appendChild(cs);
  var qf=$('gs-q-facts');
  [['81.5 Mt','Qatar LNG exports in 2025, 18.7% of world trade',W.qatar_test.annual_src,W.qatar_test.annual_url]].concat(rl17?[[rl17.v+' '+rl17.u,'Ras Laffan export capacity lost',rl17.src,rl17.url]]:[]).forEach(function(x){var d=h('div','gs-fact');d.appendChild(h('b',null,x[0]));d.appendChild(h('span',null,x[1]));var e=h('em');e.appendChild(lnk(x[2],x[3]));d.appendChild(e);qf.appendChild(d);});
  $('gs-q-note').appendChild(document.createTextNode(qt.note+' More in the '));$('gs-q-note').appendChild(lnk('Qatar brief','qatar.html'));$('gs-q-note').lastChild.removeAttribute('target');$('gs-q-note').appendChild(document.createTextNode('.'));
  reveal($('gs-q-chart').parentNode.parentNode);

  // producers
  var P=W.producers,rows=P.rows.slice(),sumTop=rows.reduce(function(s,x){return s+x.v;},0);
  $('gs-p-lede').textContent='The United States produced about '+Math.round(P.rows[0].v/P.world_total*100)+'% of the world\'s gas in 2024 (computed) and Russia 15%. Iran, China, Canada and Qatar follow. The US used 913 of its 1,074 bcm at home in 2025 (85%, computed from Energy Institute figures via Rigzone), and China, at 442 bcm of consumption, uses more than it produces.';
  (function(){var PC=['#5b8def','#6fa8e6','#9b8cf0','#d4a24a','#3fb8af','#e4513f'],all=rows.map(function(x,k){return {c:x.c,v:x.v,col:PC[k]};});all.push({c:'Rest of world (computed)',v:P.world_total-sumTop,col:'#3a465a'});
    var W0=600,x0=0,sv0=sv('svg',{viewBox:'0 0 600 330',class:'gs-svg',role:'img','aria-label':'Gas production by country, 2024, as a share of the world total'}),x=0;
    var tt=sv('text',{x:0,y:12,fill:'#8896ab','font-size':10});tt.textContent='Share of 2024 world production ('+P.world_total.toLocaleString('en-US')+' bcm)';sv0.appendChild(tt);
    all.forEach(function(a){var w=a.v/P.world_total*W0;var r=sv('rect',{x:x,y:20,width:w,height:30,fill:a.col,class:'gs-seg'});r.setAttribute('data-tip',a.c+'|'+f1(a.v/P.world_total*100)+'% of world production (computed), '+a.v.toLocaleString('en-US',{maximumFractionDigits:0})+' bcm');sv0.appendChild(r);x+=w;});
    var mx=all[0].v,y=84;all.slice(0,6).forEach(function(a,k){var yy=y+k*38;var t=sv('text',{x:0,y:yy+5,fill:'#e8eef6','font-size':13,'font-family':"'Source Serif 4',Georgia,serif"});t.textContent=a.c;sv0.appendChild(t);
      var ln=sv('line',{x1:118,x2:118+a.v/mx*300,y1:yy,y2:yy,stroke:a.col,'stroke-width':3,'stroke-linecap':'round'});sv0.appendChild(ln);var dt=sv('circle',{cx:118+a.v/mx*300,cy:yy,r:8,fill:a.col,class:'gs-seg'});dt.setAttribute('data-tip',a.c+'|'+a.v.toLocaleString('en-US',{maximumFractionDigits:1})+' bcm in 2024, '+f1(a.v/P.world_total*100)+'% of the world (computed)');sv0.appendChild(dt);
      var v=sv('text',{x:118+a.v/mx*300+16,y:yy+4,fill:'#b6c2d4','font-size':12});v.textContent=a.v.toLocaleString('en-US',{maximumFractionDigits:0})+' bcm \u00b7 '+f1(a.v/P.world_total*100)+'%';sv0.appendChild(v);
      if(!reduce){dt.style.opacity=0;ln.style.opacity=0;setTimeout(function(){dt.style.transition=ln.style.transition='opacity .5s';dt.style.opacity=ln.style.opacity=1;},200+k*120);}});
    $('gs-tree').appendChild(sv0);})();
  srcLine($('gs-p-src'),'Source:',P.source.split(',')[0],P.url,'. World total '+P.world_total+' bcm from Energy Institute via Industrial Info. Values in billion cubic metres.');
  var p25=$('gs-p25');(function(){var Y=P.y2025,pr={},cs={};Y.rows.forEach(function(x){pr[x.c]=x;});Y.consumption.forEach(function(x){cs[x.c]=x.v;});var names=[];Y.rows.concat(Y.consumption).forEach(function(x){if(names.indexOf(x.c)<0)names.push(x.c);});
    var mx=1200,x0=128,w=260,g=sv('svg',{viewBox:'0 0 540 '+(names.length*58+54),class:'gs-svg',role:'img','aria-label':'2025 gas production against consumption'});function X(v){return x0+v/mx*w;}
    [0,400,800,1200].forEach(function(v){var l=sv('line',{x1:X(v),x2:X(v),y1:24,y2:names.length*58+10,stroke:'#223044'});g.appendChild(l);var t=sv('text',{x:X(v),y:names.length*58+26,'text-anchor':'middle',fill:'#667389','font-size':9});t.textContent=v;g.appendChild(t);});
    var PCOL='#3fb8af',UCOL='#d4a24a';
    names.forEach(function(n,k){var y=44+k*58,pv=pr[n]?pr[n].v:null,cv=cs[n]!=null?cs[n]:null;var t=sv('text',{x:x0-10,y:y+4,'text-anchor':'end',fill:'#e8eef6','font-size':13,'font-family':"'Source Serif 4',Georgia,serif"});t.textContent=n;g.appendChild(t);
      if(pv!=null&&cv!=null){var gap=pv-cv;var ln=sv('line',{x1:X(Math.min(pv,cv)),x2:X(Math.max(pv,cv)),y1:y,y2:y,stroke:gap>0?'#3fb8af':'#e4513f','stroke-width':4,'stroke-opacity':.5});g.appendChild(ln);var gt=sv('text',{x:X(Math.max(pv,cv))+14,y:y+4,fill:gap>0?'#3fb8af':'#e4513f','font-size':12});gt.textContent=(gap>0?'+':'\u2212')+Math.abs(Math.round(gap))+' bcm '+(gap>0?'surplus':'deficit');g.appendChild(gt);}
      [[pv,PCOL,'production'],[cv,UCOL,'consumption']].forEach(function(d){if(d[0]==null){return;}var c=sv('circle',{cx:X(d[0]),cy:y,r:8,fill:d[1],class:'gs-seg'});c.setAttribute('data-tip',n+'|'+d[0].toLocaleString('en-US',{maximumFractionDigits:1})+' bcm '+d[2]+', 2025'+(d[2]==='production'&&pr[n]?' ('+(pr[n].yoy>0?'+':'')+pr[n].yoy+'% on 2024)':''));g.appendChild(c);});
      if(pv==null||cv==null){var nt=sv('text',{x:X(pv==null?cv:pv)+14,y:y+4,fill:'#667389','font-size':10,'font-style':'italic'});nt.textContent=pv==null?'production not in the source':'consumption not in the source';g.appendChild(nt);}});
    p25.appendChild(g);var lg=h('div','gs-leg');[[PCOL,'Production, 2025'],[UCOL,'Consumption, 2025']].forEach(function(x){var s2=h('span'),i2=h('i');i2.style.background=x[0];s2.appendChild(i2);s2.appendChild(document.createTextNode(x[1]));lg.appendChild(s2);});p25.appendChild(lg);})();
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
    var mnLast=-1;S.forEach(function(s,i){var idx=i+off,c=Math.floor(idx/7),r=idx%7,diff=s.full_pct-s.range_5y_mean_computed;var rc=sv('rect',{x:30+c*(cell+gap),y:20+r*(cell+gap),width:cell,height:cell,rx:3,fill:window.gsThermal(s.full_pct/100)});var tt=sv('title',{});tt.textContent=s.gas_day+': '+f1(s.full_pct)+'% full, '+(diff>0?'+':'')+f1(diff)+' points vs five-year average (computed)';rc.appendChild(tt);hm.appendChild(rc);
      var mo=+s.gas_day.slice(5,7);if(mo!==mnLast&&r<=3){mnLast=mo;var t=sv('text',{x:30+c*(cell+gap),y:12,fill:'#667389','font-size':10});t.textContent=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][mo-1];hm.appendChild(t);}});
    [].forEach.call(hm.querySelectorAll('rect'),function(r,i){var s=S[i];if(!s)return;var d=s.full_pct-s.range_5y_mean_computed;r.setAttribute('data-tip',s.gas_day+'|'+f1(s.full_pct)+'% full|'+(d>=0?'+':'')+f1(d)+' points against the five-year average (computed)');r.setAttribute('data-c',window.gsThermal(s.full_pct/100));});
    $('gs-heat').appendChild(hm);
    var hl=$('gs-heat-leg');var gs=h('span','gf-grad');gs.appendChild(h('span',null,'empty'));var gi=h('i');gi.style.background=window.gsThermalCSS;gs.appendChild(gi);gs.appendChild(h('span',null,'full'));hl.appendChild(gs);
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
      var tb=h('table');var hd=h('tr');hd.appendChild(h('th','r','Buyer'));cols.forEach(function(c){hd.appendChild(h('th',null,(GULF.test(c)?'\u25c6 ':'')+c.replace('Russian Federation','Russia').replace('United Arab Emirates','UAE').replace('USA','US')));});tb.appendChild(hd);
      P.importers.forEach(function(r){var tr=h('tr');var th=h('th','r',r.importer+(r.basis?' †':''));th.appendChild(h('span','yr',r.year));tr.appendChild(th);
        cols.forEach(function(c){var o=r.top_origins.filter(function(x){return x.origin===c;})[0];var td=h('td',o?null:'e');
          if(o){var p=o.share_pct_computed||0;var gulf=GULF.test(c);td.textContent=p>=1?Math.round(p):'<1';var tt=Math.min(p,70)/70;td.style.background=window.gsThermal(tt);td.style.color=tt>.55?'#111':'#fff';
            td.title=r.importer+' from '+c+': '+f1(p)+'% of its '+P.short+' imports, US$'+(o.usd/1e9).toFixed(2)+' billion'+(o.tonnes?', '+(o.tonnes/1e9).toFixed(2)+' million tonnes':'');}
          else td.textContent='.';tr.appendChild(td);});tb.appendChild(tr);});
      var m=$('gs-mx');m.textContent='';m.appendChild(tb);
      srcLine($('gs-b-src'),'Source:','UN Comtrade','https://comtradeplus.un.org/','. HS '+P.hs+', importer reports, customs value; cells are each origin\'s share of that buyer\'s imports, computed. Only each buyer\'s top '+8+' origins are kept; a blank means outside that list. '+(P.not_reporting.length?'Not reporting in the data: '+P.not_reporting.join(', ')+'.':''));
      var tl=$('gs-b-tot');tl.textContent='';var ks=Object.keys(P.origin_totals_usd_computed).filter(function(k){return !/nes$/.test(k);}).slice(0,8),mx=P.origin_totals_usd_computed[ks[0]];
      ks.forEach(function(k){var v=P.origin_totals_usd_computed[k];var row=h('div','gs-bar');row.appendChild(h('span',null,k.replace('Russian Federation','Russia').replace('USA','United States')));var trk=h('div','tr'),b=h('i');b.style.width=(v/mx*100)+'%';b.style.background=GULF.test(k)?RED:BLUE;trk.appendChild(b);row.appendChild(trk);row.appendChild(h('em',null,'$'+(v/1e9).toFixed(1)+'bn'));tl.appendChild(row);});
      srcLine($('gs-b-tsrc'),'Source:','UN Comtrade','https://comtradeplus.un.org/','. Sum of the top origins named by the '+P.importers.length+' reporting buyers, US$ billion (computed). Pipeline gas includes re-exports between European countries, so the same molecule can appear twice.');
    }
    T.products.forEach(function(P,i){var b=h('button','gs-tab',P.short);b.type='button';b.setAttribute('role','tab');b.onclick=function(){show(i);};tabs.appendChild(b);});
    $('gs-b-lede').textContent='Exporters such as Qatar, the UAE and Oman publish little trade detail, so this page reads the buyers\' customs reports instead. It shows, for each major importer, where its gas or LPG came from in the latest year reported ('+T.products[0].importers[0].year+' for most). Data generated '+T.generated_utc.slice(0,10)+'.'+' † Built from exporters\' own reports; Qatar, the UAE and Oman are mostly absent, so these rows are a floor.';
    show(0);
  });

  // tooltips: bars, svg titles, qatar columns
  [].forEach.call(document.querySelectorAll('.gs-bar'),function(r){var sp=r.querySelector('span'),em=r.lastElementChild;var v=em&&em!==sp?em.textContent:'';r.setAttribute('data-tip',(sp?sp.textContent:'')+'|'+v);});
  [].forEach.call(document.querySelectorAll('#gs-q-chart rect'),function(r,i){r.setAttribute('data-tip',(i?'Nov 2026 projection|'+qt.nov_projected_mt+' Mt, The National':'2025 monthly average|'+f1(qAvg)+' Mt (computed)'));});
  function conv(){[].forEach.call(document.querySelectorAll('svg title'),function(t){var p=t.parentNode;if(p&&!p.getAttribute('data-tip')){p.setAttribute('data-tip',t.textContent.replace(/: /,'|'));}t.parentNode.removeChild(t);});[].forEach.call(document.querySelectorAll('.viz-tile[title]'),function(t){t.setAttribute('data-tip',t.title.replace(/: /,'|'));t.removeAttribute('title');});}

  // supply-chain story
  Promise.all([get('data/world-paths.json'),get('data/gas-trade.json')]).then(function(z){
    var M=z[0],T=z[1],S=W.story,P=W.producers.y2025,hz=Math.round(hzShare*10)/10;if(!M||!T||!S||!$('gs-steps'))return;
    var NS='http://www.w3.org/2000/svg',BL='#5b8def',RD='#e4513f',TL='#3fb8af',AM='#d4a24a',PU='#9b8cf0',K=183.533,CY=297.2205;
    function e(t,a,par){var n=document.createElementNS(NS,t);for(var k in a)n.setAttribute(k,a[k]);if(par)par.appendChild(n);return n;}
    function tx(par,x,y,t,sz,fill,anc){var n=e('text',{x:x,y:y,'font-size':sz||18,fill:fill||'#8896ab','font-family':'IBM Plex Mono,monospace','text-anchor':anc||'start'},par);n.textContent=t;return n;}
    function xy(lon,lat){var l=lon*Math.PI/180,p=lat*Math.PI/180,p2=p*p,p4=p2*p2;return [500+K*l*(0.8707-0.131979*p2+p4*(-0.013791+p4*(0.003971*p2-0.001529*p4))),CY-K*p*(1.007226+p2*(0.015085+p4*(-0.044475+0.028874*p2-0.005916*p4)))];}
    var NAME2={'Qatar':634,'Australia':36,'United States':842,'Russia':643,'Malaysia':458,'Indonesia':360,'Nigeria':566,'Oman':512,'Algeria':12,'Papua New Guinea':598,'Trinidad and Tobago':780,'UAE':784,'Norway':579,'Canada':124,'Angola':24,'Egypt':818,'Mozambique':508,'Brunei':96,'Peru':604,'Cameroon':120,'Equatorial Guinea':226,'Gabon':266};
    var GULF=[634,784,512,414,682,364,48,368];
    // returns {svg, shade(code,color,opacity,tip)}
    function scene(){var d=h('div','gs-scene'),sv=e('svg',{viewBox:'0 0 1000 800',preserveAspectRatio:'xMidYMid meet'},d);$('gs-scenes').appendChild(d);
      var g=e('g',{},sv),pa={};Object.keys(M.paths).forEach(function(c){pa[c]=e('path',{d:M.paths[c],fill:'#141c29',stroke:'#0a0d12','stroke-width':.6},g);});
      return {sv:sv,pa:pa,shade:function(c,col,o,tip){var n=pa[c];if(!n)return;n.setAttribute('fill',col);n.setAttribute('fill-opacity',o==null?1:o);if(tip)n.setAttribute('data-tip',tip);},
        ctr:function(c){var n=pa[c];if(!n)return null;var b=n.getBBox();return [b.x+b.width/2,b.y+b.height/2];}};}
    function bars(sv,rows,x0,y0,w,mx,fmt){rows.forEach(function(r,i){var y=y0+i*34;tx(sv,x0,y+16,r.l,17,'#b6c2d4');var bw=Math.max(2,r.v/mx*w),b=e('rect',{x:x0+190,y:y,width:bw,height:20,rx:2,fill:r.c||BL,class:'dr'},sv);b.style.opacity='.92';tx(sv,x0+198+bw,y+16,fmt(r.v),17,'#e8eef6');if(r.tip){b.setAttribute('data-tip',r.tip);}});}
    function arcs(sc,flows,col,maxv){flows.forEach(function(f){var a=sc.ctr(f.f),b=sc.ctr(f.t);if(!a||!b)return;var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2-Math.hypot(a[0]-b[0],a[1]-b[1])*0.22;var p=e('path',{d:'M'+a[0]+' '+a[1]+' Q'+mx+' '+my+' '+b[0]+' '+b[1],fill:'none',stroke:f.red?RD:col,'stroke-width':Math.max(1,10*Math.pow(f.v/maxv,.6)),'stroke-opacity':.75,'stroke-linecap':'round',pathLength:1,class:'dr'},sc.sv);p.setAttribute('data-tip',f.tip);});}
    function ctitle(sv,y,t,sub){tx(sv,24,y,t,20,'#e8eef6');if(sub)tx(sv,24,y+22,sub,14,'#667389');}
    var LNG=T.products[0],PRO=T.products[2],steps=[];
    // 1 wells: LNG exporters + terminals; production vs consumption bars
    var s1=scene();W.lng_exports.rows.forEach(function(r){var c=NAME2[r.c];s1.shade(c,r.hormuz?RD:BL,Math.min(.9,.3+r.pct/30),r.c+'|'+f1(r.pct)+'% of 2025 LNG exports');});
    W.terminals.forEach(function(t){var q=xy(t.lon,t.lat);e('circle',{cx:q[0],cy:q[1],r:4,fill:'#fff',stroke:'#0a0d12','stroke-width':1,'data-tip':t.n+'|'+t.c+(t.hormuz?', cargoes pass Hormuz':'')},s1.sv);});
    ctitle(s1.sv,560,'Producers and consumers, 2025 (bcm)',P.source);
    var pc=P.consumption||[];bars(s1.sv,P.rows.map(function(r){return {l:r.c+' output',v:r.v,c:BL,tip:r.c+'|'+Math.round(r.v)+' bcm produced, '+(r.yoy>0?'+':'')+r.yoy+'% on 2024'};}).concat(pc.map(function(r){return {l:r.c+' use',v:r.v,c:AM};})),24,610,600,1100,function(v){return Math.round(v);});
    steps.push({k:'1  Wells',t:'Gas starts as a wellhead stream.',big:Math.round(P.world_total).toLocaleString('en-US'),bl:'bcm produced worldwide in 2025',p:'Three producers (the United States, Russia and Iran) supply about '+Math.round((P.rows[0].v+P.rows[1].v+P.rows[2].v)/P.world_total*100)+'% of it. Wet gas also carries propane, butane and condensate, which are stripped out before sale. On the map, shaded countries export LNG; white dots are terminals.',chips:['Pipeline gas','Associated gas','Shale gas'],src:[P.source,P.url]});
    // 2 liquefaction: share bars
    var s2=scene();W.lng_exports.rows.forEach(function(r){s2.shade(NAME2[r.c],r.hormuz?RD:BL,Math.min(.95,.25+r.pct/22),r.c+'|'+f1(r.pct)+'% of 2025 LNG exports');});
    ctitle(s2.sv,560,'Share of 2025 LNG exports (%)',W.lng_exports.source);var rows=W.lng_exports.rows.slice(0,6);bars(s2.sv,rows.map(function(r){return {l:r.c,v:r.pct,c:r.hormuz?RD:BL,tip:r.c+'|'+f1(r.pct)+'% of world LNG exports'};}),24,610,600,rows[0].pct,function(v){return f1(v)+'%';});
    steps.push({k:'2  Liquefaction',t:'Cooled until it can sail.',big:S.lng_trade.mt+' Mt',bl:'LNG traded in 2025, '+S.lng_trade.exporters+' exporting and '+S.lng_trade.importers+' importing markets',p:'Chilling gas to about \u2212162 \u00b0C shrinks it roughly 600 times, so ships can carry it where no pipeline reaches. US exports were '+S.lng_record.us_share_pct+'% of world trade in 2025, and the IEA expects the US share to rise from about '+S.us_share_outlook.from_pct+'% to '+S.us_share_outlook.to_pct+'% by the end of the decade. Red marks Gulf exporters.',chips:['LNG','Pipeline gas','LPG: propane, butane','NGL and condensate'],src:[S.lng_trade.source,S.lng_trade.url]});
    // 3 transit: LNG flows into buyers, Gulf share
    var s3=scene(),gs=[];LNG.importers.forEach(function(r){if(r.basis)return;var g=0;r.top_origins.forEach(function(o){if(GULF.indexOf(o.origin_code)>=0)g+=o.share_pct_computed;});gs.push({l:r.importer,c:r.importer_code,g:g});s3.shade(r.importer_code,g>0?RD:TL,g>0?Math.min(.9,.25+g/60):.35,r.importer+'|'+f1(g)+'% of LNG imports from Gulf origins (computed, top 8 origins)');});
    var fl=[];LNG.importers.forEach(function(r){r.top_origins.forEach(function(o){if(o.origin_code!==r.importer_code)fl.push({f:o.origin_code,t:r.importer_code,v:o.usd,red:GULF.indexOf(o.origin_code)>=0,tip:o.origin+' to '+r.importer+'|US$'+(o.usd/1e9).toFixed(1)+' billion, '+f1(o.share_pct_computed)+'% of its LNG imports ('+r.year+')'});});});
    fl.sort(function(a,b){return b.v-a.v;});arcs(s3,fl.slice(0,26),BL,fl[0].v);
    ctitle(s3.sv,560,'Buyers most exposed to Gulf LNG (% of imports)','UN Comtrade importer reports, top 8 origins; computed');gs.sort(function(a,b){return b.g-a.g;});bars(s3.sv,gs.slice(0,6).map(function(r){return {l:r.l,v:r.g,c:RD,tip:r.l+'|'+f1(r.g)+'% from Gulf origins'};}),24,610,600,gs[0].g,function(v){return f1(v)+'%';});
    steps.push({k:'3  Transit',t:'Most routes have one narrow exit.',big:hz+'%',bl:'of 2025 LNG exports load inside the Gulf (computed from export shares)',p:'IEA expects LNG supply to fall about '+Math.abs(S.lng_supply_2026.pct)+'% in 2026, the steepest yearly drop on record. Spot-linked pricing, '+S.gog_share.pct+'% of LNG trade, passes every disruption straight to buyers. Line width is customs value; red lines start in the Gulf.',chips:['Strait of Hormuz','Bab el-Mandeb','Suez','Malacca'],src:[S.lng_supply_2026.source,S.lng_supply_2026.url]});
    // 4 storage: buyers by value + storage line
    var s4=scene(),im=LNG.importers.slice().sort(function(a,b){return b.total_usd-a.total_usd;});im.forEach(function(r){s4.shade(r.importer_code,TL,Math.min(.9,.2+r.total_usd/45e9*.7),r.importer+'|US$'+(r.total_usd/1e9).toFixed(1)+' billion LNG imports, '+r.year);});
    ctitle(s4.sv,560,G&&G.seasonal?'EU gas storage, % full':'EU storage',G?'Last 12 months against the 5-year mean (GIE AGSI, gas day '+G.gas_day+')':'did not load');
    if(G&&G.seasonal&&G.seasonal.length){var SS=G.seasonal,X0=70,X1=970,Y0=610,Y1=770;function px(i){return X0+(X1-X0)*i/(SS.length-1);}function py(v){return Y1-(Y1-Y0)*v/100;}
      [0,50,100].forEach(function(v){e('line',{x1:X0,x2:X1,y1:py(v),y2:py(v),stroke:'#1e2735'},s4.sv);tx(s4.sv,X0-8,py(v)+5,v,13,'#667389','end');});
      var up=SS.map(function(r,i){return px(i)+','+py(r.range_5y_max);}),dn=SS.map(function(r,i){return px(i)+','+py(r.range_5y_min);}).reverse();e('polygon',{points:up.concat(dn).join(' '),fill:'#26334a','fill-opacity':.55},s4.sv);
      e('polyline',{points:SS.map(function(r,i){return px(i)+','+py(r.range_5y_mean_computed);}).join(' '),fill:'none',stroke:'#8896ab','stroke-dasharray':'4 4'},s4.sv);
      var ln=e('polyline',{points:SS.map(function(r,i){return px(i)+','+py(r.full_pct);}).join(' '),fill:'none',stroke:TL,'stroke-width':3,pathLength:1,class:'dr'},s4.sv);tx(s4.sv,X1,py(SS[SS.length-1].full_pct)-10,f1(G.full_pct)+'%',18,'#e8eef6','end');tx(s4.sv,X0+4,Y1+18,'Grey band: 5-year min to max. Dashed: 5-year mean.',13,'#667389');}
    steps.push({k:'4  Regas and storage',t:'Back to gas, then held for winter.',big:G&&G.full_pct!=null?f1(G.full_pct)+'%':'\u2014',bl:G?'EU gas storage full, gas day '+G.gas_day:'EU storage data did not load',p:'Terminals warm LNG back to gas and feed grids and caverns; the map shades each reporting buyer by the value of its 2025 LNG imports. LPG goes to fractionators and bottle plants instead: supply was about '+W.lpg.supply_mt_2025+' Mt against demand of about '+W.lpg.demand_mt_2025+' Mt in 2025. A refinery and processing-plant capacity table is not on this page because no verified open dataset has been added.',chips:['Regas terminals','Storage','Fractionation'],src:['Live: GIE AGSI storage; LPG: '+W.lpg.balance_src,W.lpg.balance_url]});
    // 5 end users: propane flows + demand mix
    var s5=scene(),pf=[];PRO.importers.forEach(function(r){s5.shade(r.importer_code,AM,.35,r.importer+'|Propane importer, US$'+(r.total_usd/1e9).toFixed(1)+' billion ('+r.year+')');r.top_origins.forEach(function(o){if(o.origin_code!==r.importer_code)pf.push({f:o.origin_code,t:r.importer_code,v:o.usd,red:GULF.indexOf(o.origin_code)>=0,tip:o.origin+' to '+r.importer+'|US$'+(o.usd/1e9).toFixed(1)+' billion propane, '+f1(o.share_pct_computed)+'% of its imports ('+r.year+')'});});});
    pf.sort(function(a,b){return b.v-a.v;});arcs(s5,pf.slice(0,26),AM,pf[0].v);
    ctitle(s5.sv,560,'Where 2025 gas-demand growth came from','IEA Global Energy Review 2026');var by=S.buildings_growth.pct;e('rect',{x:24,y:610,width:950,height:30,rx:3,fill:'#1e2735'},s5.sv);e('rect',{x:24,y:610,width:950*by/100,height:30,rx:3,fill:AM,class:'dr'},s5.sv).setAttribute('data-tip','Buildings|about '+by+'% of 2025 demand growth (IEA)');tx(s5.sv,34,632,'Buildings ~'+by+'%',17,'#0a0d12');tx(s5.sv,24,676,'Industry: flat.  Power: under 1% growth.',17,'#b6c2d4');tx(s5.sv,24,716,'2026 outlook: global demand about '+f1(Math.abs(S.demand_2026.pct))+'% lower (IEA Gas Market Report Q3-2026).',15,'#e8eef6');
    steps.push({k:'5  End users',t:'Heating, factories and power stations.',big:'~'+by+'%',bl:'of 2025 gas-demand growth came from buildings',p:'Industry was flat and power grew under 1%. The IEA expects global demand to slip about '+f1(Math.abs(S.demand_2026.pct))+'% (about '+Math.abs(S.demand_2026.bcm)+' bcm) in 2026. The amber lines show the LPG variant: propane flows between reporting buyers.',chips:['Buildings','Industry','Power','Petrochemicals'],src:[S.buildings_growth.source,S.buildings_growth.url]});
    $('gs-ch-lede').textContent='Scroll through one molecule\u2019s journey. Every figure carries its source; hover the map and charts for detail.';
    var rail=$('gs-rail'),fill=h('i');rail.appendChild(fill);var scn=$('gs-scenes').children,dots=[],els=[];
    steps.forEach(function(st){var d=h('div','gs-st');d.appendChild(h('p','k',st.k));d.appendChild(h('h3',null,st.t));d.appendChild(h('div','big',st.big));d.appendChild(h('p','bl',st.bl));d.appendChild(h('p','t',st.p));var c=h('div','gs-chips');st.chips.forEach(function(x){c.appendChild(h('span',null,x));});d.appendChild(c);var sr=h('p','src','Source: ');var a=h('a',null,st.src[0]);a.href=st.src[1];a.target='_blank';a.rel='noopener';sr.appendChild(a);d.appendChild(sr);$('gs-steps').appendChild(d);els.push(d);
      var sp=h('span',null,st.k.replace(/^\d+\s+/,''));sp.insertBefore(h('b'),sp.firstChild);rail.appendChild(sp);dots.push(sp);});
    function show(n){[].forEach.call(scn,function(x,i){x.classList.toggle('on',i===n);});dots.forEach(function(x,i){x.classList.toggle('on',i===n);x.classList.toggle('done',i<n);});fill.style.width=(n/(steps.length-1)*100)*0.9+'%';els.forEach(function(x,i){x.classList.toggle('on',i===n);});}
    show(0);
    if('IntersectionObserver' in window){var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting)show(els.indexOf(x.target));});},{rootMargin:'-45% 0px -45% 0px'});els.forEach(function(x){io.observe(x);});}
  });
  conv();setTimeout(conv,800);
});
})();

;(function(){if(window.Scenic)Scenic.mount(document.getElementById("top"),{video:"media/gas/hero-refinery-v1.mp4",poster:"media/gas/hero-refinery-v1.jpg"});})();
