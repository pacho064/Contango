/* Price terminal: commodity heatmap, Brent/WTI history with event markers, daily-move calendar. Needs assets/country.js (window.CY). DOM via createElement/textContent only. */
(function(){
 var Y=window.CY,el=Y.el,sv=Y.sv,MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 function fd(s){return Y.fmtDate(s);}
 function sgn(v,d){return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d==null?1:d)+'%';}
 var UP='#5fb3a0',DN='#e0561f';
 function shade(p){var a=Math.abs(p),k=a<1?.14:a<2?.24:a<4?.36:a<8?.5:.62;return (p>=0?'rgba(95,179,160,':'rgba(224,86,31,')+k+')';}
 function section(wrap,h,sub){var s=el('section','tm-sec');s.appendChild(el('h2',null,h));if(sub)s.appendChild(el('p','tm-sub',sub));wrap.appendChild(s);return s;}
 function spark(vals,up){var W=120,H=34,mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals),r=mx-mn||1,svg=sv('svg',{viewBox:'0 0 '+W+' '+H,class:'tm-sp','aria-hidden':'true'});
  sv('path',{d:vals.map(function(v,i){return (i?'L':'M')+(i/(vals.length-1)*W).toFixed(1)+','+(H-3-(v-mn)/r*(H-6)).toFixed(1);}).join(''),fill:'none',stroke:up?UP:DN,'stroke-width':1.6,'stroke-linejoin':'round'},svg);return svg;}
 function heat(sec,FP){
  var Q=(FP&&FP.quotes||[]).filter(function(q){return q.spark_daily&&q.spark_daily.length>1;});
  if(!Q.length){sec.appendChild(el('p','cy-empty','Price data did not load.'));return;}
  var g=el('div','tm-heat');
  Q.forEach(function(q){var s=q.spark_daily,mo=(q.price/s[0]-1)*100,d=q.change_pct_computed,t=el('div','tm-tile');t.style.background=shade(typeof d==='number'?d:mo);
   t.appendChild(el('div','tm-tl',q.label.replace(', front month','')));t.appendChild(el('div','tm-tp',q.price.toFixed(q.price<20?3:2)));t.appendChild(el('div','tm-tu',q.unit));
   var r=el('div','tm-tc');r.appendChild(el('span',null,typeof d==='number'?sgn(d)+' day':'—'));r.appendChild(el('span',null,sgn(mo)+' '+s.length+'d'));t.appendChild(r);t.appendChild(spark(s,mo>=0));
   var a=el('a','tm-ts',q.source);a.href=q.url;a.target='_blank';a.rel='noopener';t.appendChild(a);g.appendChild(t);});
  sec.appendChild(g);sec.appendChild(el('p','cy-cn','Tile colour is the one-day change (teal up, orange down, darker means bigger). Equal tile sizes: we do not rank markets by size. Quotes are delayed about 15 minutes, as of '+fd((FP._updated||'').slice(0,10))+'. Source: Yahoo Finance.'));}
 function line(sec,H,EV){
  var B=H.brent,Wt=H.wti,n=B.length,show={brent:true,wti:false};
  var wrap=el('div','tm-lw'),bar=el('div','tm-bar');
  [['brent','Brent'],['wti','WTI']].forEach(function(k){var b=el('button','tm-tg'+(show[k[0]]?' on':''),k[1]);b.type='button';b.addEventListener('click',function(){show[k[0]]=!show[k[0]];if(!show.brent&&!show.wti)show[k[0]]=true;b.classList.toggle('on',show[k[0]]);draw();});bar.appendChild(b);});
  wrap.appendChild(bar);var box=el('div','tm-svgw'),tip=el('div','tm-tip');box.appendChild(tip);wrap.appendChild(box);sec.appendChild(wrap);
  var info=el('div','tm-ev');sec.appendChild(info);
  var W=1000,Hh=340,P={l:44,r:14,t:16,b:26};
  function draw(){box.querySelectorAll('svg').forEach(function(n){n.remove();});
   var series=[];if(show.brent)series.push(['brent',B,UP]);if(show.wti)series.push(['wti',Wt,'#d9a04a']);
   var all=[].concat.apply([],series.map(function(s){return s[1].map(function(r){return r[1];});})),mn=Math.floor(Math.min.apply(null,all)/10)*10,mx=Math.ceil(Math.max.apply(null,all)/10)*10;
   var svg=sv('svg',{viewBox:'0 0 '+W+' '+Hh,role:'img','aria-label':'Brent and WTI daily spot price, with dated events'});
   function X(i){return P.l+i/(n-1)*(W-P.l-P.r);}function Yy(v){return P.t+(1-(v-mn)/(mx-mn))*(Hh-P.t-P.b);}
   for(var v=mn;v<=mx;v+=10){sv('line',{x1:P.l,x2:W-P.r,y1:Yy(v),y2:Yy(v),stroke:'#25241f','stroke-width':1},svg);var t=sv('text',{x:P.l-6,y:Yy(v)+3,'text-anchor':'end',class:'cy-ax'},svg);t.textContent='$'+v;}
   var last='';B.forEach(function(r,i){var m=r[0].slice(0,7);if(m!==last&&(+m.slice(5)%3===1)){last=m;var tx=sv('text',{x:X(i),y:Hh-8,'text-anchor':'middle',class:'cy-ax'},svg);tx.textContent=MO[+m.slice(5)-1]+' '+m.slice(2,4);}});
   series.forEach(function(s){var d=s[1].map(function(r,i){return (i?'L':'M')+X(i).toFixed(1)+','+Yy(r[1]).toFixed(1);}).join('');sv('path',{d:d,fill:'none',stroke:s[2],'stroke-width':1.8,'stroke-linejoin':'round'},svg);});
   var cr=sv('line',{y1:P.t,y2:Hh-P.b,stroke:'#ece6d8','stroke-width':1,opacity:0,'pointer-events':'none'},svg),hit=sv('rect',{x:P.l,y:P.t,width:W-P.l-P.r,height:Hh-P.t-P.b,fill:'transparent'},svg);
   var idx={};B.forEach(function(r,i){idx[r[0]]=i;});
   EV.forEach(function(e,k){var i=idx[e.d];if(i==null){var c=B.findIndex(function(r){return r[0]>=e.d;});if(c<0)return;i=c;}
    var x=X(i),ln=sv('line',{x1:x,x2:x,y1:P.t,y2:Hh-P.b,stroke:'#9a9486','stroke-dasharray':'2 3','stroke-width':1,opacity:.7},svg),c=sv('circle',{cx:x,cy:Yy(B[i][1]),r:5,fill:'#0d0d0c',stroke:'#ece6d8','stroke-width':1.6,tabindex:0,role:'button','aria-label':fd(e.d)+': '+e.t,class:'tm-evc'},svg);
    var show1=function(){info.textContent='';info.appendChild(el('b',null,fd(e.d)+' · '));info.appendChild(document.createTextNode(e.t+' '));var a=Y.link(e.src,e.url);info.appendChild(a);};
    c.addEventListener('click',show1);c.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();show1();}});});
   function mv(ev){var r=svg.getBoundingClientRect(),px=(ev.clientX-r.left)/r.width*W,i=Math.max(0,Math.min(n-1,Math.round((px-P.l)/(W-P.l-P.r)*(n-1))));cr.setAttribute('x1',X(i));cr.setAttribute('x2',X(i));cr.setAttribute('opacity',.6);
    tip.textContent='';tip.appendChild(el('b',null,fd(B[i][0])));series.forEach(function(s){var row=s[1][i];if(row&&row[0]===B[i][0])tip.appendChild(el('div',null,(s[0]==='brent'?'Brent ':'WTI ')+'$'+row[1].toFixed(2)));else{var m=s[1].find(function(q){return q[0]===B[i][0];});if(m)tip.appendChild(el('div',null,(s[0]==='brent'?'Brent ':'WTI ')+'$'+m[1].toFixed(2)));}});
    if(i>0){var pc=(B[i][1]/B[i-1][1]-1)*100;tip.appendChild(el('div','tm-d',sgn(pc,1)+' on the day'));}
    tip.style.display='block';var left=(X(i)/W*r.width);tip.style.left=Math.min(left+12,r.width-150)+'px';}
   hit.addEventListener('mousemove',mv);hit.addEventListener('mouseleave',function(){tip.style.display='none';cr.setAttribute('opacity',0);});hit.addEventListener('touchmove',function(e){mv(e.touches[0]);},{passive:true});
   box.appendChild(svg);}
  draw();info.appendChild(document.createTextNode('Select a ringed point on the line to read the event.'));
  sec.appendChild(el('p','cy-cn','EIA daily spot prices, '+fd(B[0][0])+' to '+fd(B[n-1][0])+'. The EIA publishes with a lag of several days, so this is later than the tiles above. Events are marked only where we have a dated source.'));}
 function calendar(sec,H,EV){
  var B=H.brent.slice(-260),evd={};EV.forEach(function(e){evd[e.d]=e;});
  var cell=14,gap=3,top=16,left=30,cols=[],cur=-1,lastWk='';
  var rows=B.map(function(r,i){var d=new Date(r[0]+'T00:00:00Z'),dow=(d.getUTCDay()+6)%7,mon=new Date(d.getTime()-dow*864e5).toISOString().slice(0,10);if(mon!==lastWk){lastWk=mon;cur++;}return {d:r[0],c:cur,r:dow,pc:i?(r[1]/B[i-1][1]-1)*100:null,px:r[1]};});
  var W=left+(cur+1)*(cell+gap),Hh=top+5*(cell+gap)+4,svg=sv('svg',{viewBox:'0 0 '+W+' '+Hh,class:'tm-cal',role:'img','aria-label':'Daily percentage change in Brent spot, last 12 months'});
  ['Mon','Wed','Fri'].forEach(function(l,k){var t=sv('text',{x:0,y:top+(k*2)*(cell+gap)+10,class:'cy-ax'},svg);t.textContent=l;});
  var lm='',lc=-9;rows.forEach(function(c){var m=c.d.slice(0,7);if(m!==lm&&c.r<=1&&c.c-lc>=3){lm=m;lc=c.c;var t=sv('text',{x:left+c.c*(cell+gap),y:10,class:'cy-ax'},svg);t.textContent=MO[+m.slice(5)-1];}});
  var out=el('div','tm-ev');out.appendChild(document.createTextNode('Hover or focus a day to read it.'));
  rows.forEach(function(c){if(c.pc==null)return;var r=sv('rect',{x:left+c.c*(cell+gap),y:top+c.r*(cell+gap),width:cell,height:cell,rx:2,fill:shade(c.pc),tabindex:0,'aria-label':fd(c.d)+', '+sgn(c.pc)+', $'+c.px.toFixed(2)},svg);
   if(evd[c.d]){r.setAttribute('stroke','#ece6d8');r.setAttribute('stroke-width',1.6);}
   var say=function(){out.textContent='';out.appendChild(el('b',null,fd(c.d)+' · '+sgn(c.pc)+' · $'+c.px.toFixed(2)));var e=evd[c.d];if(e){out.appendChild(document.createTextNode(' · '+e.t+' '));out.appendChild(Y.link(e.src,e.url));}else if(Math.abs(c.pc)>=8)out.appendChild(document.createTextNode(' · A large move. We have not attached a cause.'));};
   r.addEventListener('mouseenter',say);r.addEventListener('focus',say);var t=sv('title',{},r);t.textContent=fd(c.d)+': '+sgn(c.pc);});
  var sc=el('div','tm-scroll');sc.appendChild(svg);sec.appendChild(sc);sec.appendChild(out);
  var lg=el('div','tm-lg');[-8,-4,-2,-1,1,2,4,8].forEach(function(v){var s=el('span',null,(v>0?'+':'−')+Math.abs(v)+'%');s.style.background=shade(v);lg.appendChild(s);});sec.appendChild(lg);
  sec.appendChild(el('p','cy-cn','Each square is one trading day, coloured by the percentage change in EIA Brent spot from the day before. A white outline means we have a dated event for that day. Weekends and holidays are not shown.'));}
 window.renderTerminal=function(rootId){
  var root=document.getElementById(rootId);if(!root)return;
  Promise.all([Y.fj('data/free-prices.json'),Y.fj('data/history/oil-daily.json'),Y.fj('data/market-events.json')]).then(function(r){
   var FP=r[0],H=r[1],EV=(r[2]&&r[2].events)||[];root.textContent='';var wrap=el('div','cy-in');
   var h=el('header','cy-head');h.appendChild(el('p','cy-kick','Price terminal · futures delayed about 15 minutes · EIA history'));h.appendChild(el('h1',null,'Prices'));h.appendChild(el('p','cy-hl','Where oil, gas and metals stand, and how the last year got here.'));wrap.appendChild(h);
   heat(section(wrap,'Today','Eleven futures, one tile each.'),FP);
   if(H&&H.brent&&H.brent.length>30){line(section(wrap,'The last two years','Brent and WTI daily spot price. Rings mark dated events.'),H,EV);calendar(section(wrap,"The size of each day's move",'One square per trading day over the last year.'),H,EV);}
   else wrap.appendChild(el('p','cy-empty','Price history did not load.'));
   var f=section(wrap,'What is not here yet');f.appendChild(el('p','tm-sub','Forward curves (the price of each future month), the Dubai and Oman benchmarks in real time, and vessel positions. Each needs a paid licence or a source we have not yet shown works on a free feed.'));
   root.appendChild(wrap);
  });
 };
})();
