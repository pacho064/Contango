(function(){
var NS='http://www.w3.org/2000/svg';
function $(i){return document.getElementById(i);}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function E(t,a,p){var n=document.createElementNS(NS,t);for(var k in a)n.setAttribute(k,a[k]);if(p)p.appendChild(n);return n;}
function get(u){return fetch(u+'?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
function lnk(t,u){var a=h('a',null,t);if(u&&/^https?:/.test(u)){a.href=u;a.target='_blank';a.rel='noopener noreferrer';}return a;}
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var COL={'Qatar':'#e4513f','Australia':'#5b8def','United States':'#8fb2f5','Russia':'#9b8cf0','Malaysia':'#3fb8af','Algeria':'#d4a24a','Nigeria':'#a88f5a','Trinidad and Tobago':'#6fa8e6','Norway':'#56a39b','Other':'#46546a'};
function nm(o){return {'Russian Federation':'Russia','USA':'United States','United Arab Emirates':'UAE'}[o]||o;}
function cc(o){return COL[o]||'#7c8aa3';}
// thermal ramp (the classic heat-map: black, purple, crimson, orange, yellow, pale)
var TH=[[0,[10,8,24]],[.2,[59,15,111]],[.4,[165,28,80]],[.6,[232,84,26]],[.8,[249,178,28]],[1,[255,243,166]]];
window.gsThermal=function(t){t=Math.max(0,Math.min(1,t));for(var i=1;i<TH.length;i++){if(t<=TH[i][0]){var a=TH[i-1],b=TH[i],u=(t-a[0])/(b[0]-a[0]);return 'rgb('+[0,1,2].map(function(k){return Math.round(a[1][k]+(b[1][k]-a[1][k])*u);}).join(',')+')';}}return 'rgb(255,243,166)';};
window.gsThermalCSS='linear-gradient(90deg,'+[0,.2,.4,.6,.8,1].map(function(t){return window.gsThermal(t)+' '+t*100+'%';}).join(',')+')';
var tip=null;
function T(ev,head,sub,c){if(!tip){tip=h('div','gf-tip');document.body.appendChild(tip);}tip.textContent='';tip.appendChild(h('b',null,head));tip.appendChild(h('span',null,sub));tip.style.borderLeftColor=c||'#5b8def';tip.style.display='block';var w=tip.offsetWidth,x=ev.clientX+16,y=ev.clientY+16;if(x+w>innerWidth-8)x=ev.clientX-w-16;tip.style.left=x+'px';tip.style.top=y+'px';}
function TH0(){if(tip)tip.style.display='none';}
function srcLine(el,prefix,src,url,extra){el.textContent='';el.appendChild(document.createTextNode(prefix+' '));el.appendChild(lnk(src,url));if(extra)el.appendChild(document.createTextNode(' '+extra));}
function fmtB(v){return 'US$'+(v>=10?v.toFixed(1):v.toFixed(2))+' bn';}

get('data/gas-trade.json').then(function(TD){
  var root=$('gf-root');if(!root)return;
  if(!TD||!TD.products){root.textContent='Trade data did not load.';return;}
  var prods=TD.products,pi=0,view='overview',focus=null,
      tabs=$('gf-tabs'),stage=$('gf-stage'),src=$('gf-src');
  function rowsFor(P){return P.importers.filter(function(r){return r.total_usd>0&&!(r.top_origins.length===1&&/nes$/.test(r.top_origins[0].origin));}).map(function(r){var d={imp:r.importer,yr:r.year,basis:r.basis,tot:r.total_usd/1e9,o:{},raw:r},s=0;r.top_origins.forEach(function(o){var n=nm(o.origin);if(/nes$/.test(n))return;var v=o.usd/1e9;if(v<0.02)return;d.o[n]=(d.o[n]||0)+v;s+=v;});if(d.tot-s>0.02)d.o.Other=d.tot-s;return d;});}
  // keep legend colours stable across products
  function top8(rows){var t={};rows.forEach(function(r){for(var o in r.o)if(o!=='Other')t[o]=(t[o]||0)+r.o[o];});return Object.keys(t).sort(function(a,b){return t[b]-t[a];}).slice(0,8);}
  function label(r){return r.imp+(r.basis?' \u2020':'')+(r.yr&&r.yr!==2025?' ('+r.yr+')':'');}

  // ---------- overview: sankey + exposure strips ----------
  function sankey(svg,rows,o){
    var W=1100,Ht=o.h||620,x0=o.x0||190,x1=W-(o.x1pad||210),nw=14,gap=o.gap||10,keep=top8(rows);
    rows=rows.map(function(r){var d={imp:r.imp,yr:r.yr,basis:r.basis,tot:r.tot,o:{}},ot=0;for(var k in r.o){if(k==='Other'||keep.indexOf(k)<0){d.o.Other=(d.o.Other||0)+r.o[k];}else d.o[k]=r.o[k];}return d;});
    var ot={},it={};rows.forEach(function(r){it[r.imp]=r.tot;for(var k in r.o)ot[k]=(ot[k]||0)+r.o[k];});
    var os=Object.keys(ot).sort(function(a,b){if(a==='Other')return 1;if(b==='Other')return -1;return ot[b]-ot[a];}),is=rows.slice().sort(function(a,b){return b.tot-a.tot;}).map(function(r){return r.imp;}),tot=0;for(var k in ot)tot+=ot[k];
    var k=(Ht-40-gap*Math.max(os.length,is.length))/tot;
    function lay(ns,vs){var y=20,p={};ns.forEach(function(n){p[n]={y:y,h:vs[n]*k,off:0};y+=vs[n]*k+gap;});return p;}
    var L=lay(os,ot),R=lay(is,it),links=[];rows.forEach(function(r){os.forEach(function(oo){var v=r.o[oo];if(v>0.02)links.push({o:oo,i:r.imp,v:v});});});
    links.sort(function(a,b){return os.indexOf(a.o)-os.indexOf(b.o)||is.indexOf(a.i)-is.indexOf(b.i);});
    var ps=[];
    links.forEach(function(l){var hh=l.v*k,a=L[l.o],b=R[l.i],ya=a.y+a.off,yb=b.y+b.off;a.off+=hh;b.off+=hh;var m=(x0+x1)/2;
      var p=E('path',{d:'M'+(x0+nw)+' '+ya+'C'+(m+nw)+' '+ya+' '+m+' '+yb+' '+x1+' '+yb+'L'+x1+' '+(yb+hh)+'C'+m+' '+(yb+hh)+' '+(m+nw)+' '+(ya+hh)+' '+(x0+nw)+' '+(ya+hh)+'Z',fill:cc(l.o),'fill-opacity':l.o==='Qatar'?.62:.34,class:'gf-rib'},svg);ps.push(p);
      p.addEventListener('mousemove',function(ev){ps.forEach(function(q){q.setAttribute('fill-opacity',.08);});p.setAttribute('fill-opacity',.9);T(ev,l.o+' \u2192 '+l.i,fmtB(l.v)+', '+(l.v/it[l.i]*100).toFixed(1)+'% of its imports (computed). Click for the '+l.i+' view.',cc(l.o));});
      p.addEventListener('mouseleave',function(){ps.forEach(function(q,j){q.setAttribute('fill-opacity',links[j].o==='Qatar'?.62:.34);});TH0();});
      p.addEventListener('click',function(){go('buyer',l.i);});p.style.cursor='pointer';});
    os.forEach(function(oo){var n=L[oo],r=E('rect',{x:x0,y:n.y,width:nw,height:Math.max(1,n.h),rx:2,fill:cc(oo),class:'gf-node'},svg);r.addEventListener('mousemove',function(ev){T(ev,oo,fmtB(ot[oo])+' of the reporting buyers\' imports, '+(ot[oo]/tot*100).toFixed(1)+'% (computed). Click to focus.',cc(oo));});r.addEventListener('mouseleave',TH0);if(oo!=='Other'){r.style.cursor='pointer';r.addEventListener('click',function(){go('origin',oo);});}
      var t=E('text',{x:x0-10,y:n.y+n.h/2+4,'text-anchor':'end',class:'gf-lb'},svg);t.textContent=oo;if(oo!=='Other'){t.style.cursor='pointer';t.addEventListener('click',function(){go('origin',oo);});}});
    is.forEach(function(i){var n=R[i],r=E('rect',{x:x1,y:n.y,width:nw,height:Math.max(1,n.h),rx:2,fill:'#8896ab',class:'gf-node'},svg);r.style.cursor='pointer';r.addEventListener('mousemove',function(ev){T(ev,i,fmtB(it[i])+' of imports (reported). Click to focus.','#8896ab');});r.addEventListener('mouseleave',TH0);r.addEventListener('click',function(){go('buyer',i);});
      var rr=rows.filter(function(q){return q.imp===i;})[0];var t=E('text',{x:x1+nw+10,y:n.y+n.h/2+4,class:'gf-lb'},svg);t.textContent=label(rr);t.style.cursor='pointer';t.addEventListener('click',function(){go('buyer',i);});});
  }
  function strips(svg,rows,P){
    var q=function(r){return (r.o.Qatar||0)/r.tot;};var rs=rows.slice().sort(function(a,b){return q(b)-q(a)||b.tot-a.tot;}),x0=190,w=720,bh=22,g=12,keep=top8(rows).concat(['Other']);
    [0,25,50,75,100].forEach(function(v){var x=x0+w*v/100;E('line',{x1:x,x2:x,y1:6,y2:rs.length*(bh+g)+8,stroke:'#223044'},svg);var t=E('text',{x:x,y:rs.length*(bh+g)+24,'text-anchor':'middle',class:'gf-ax'},svg);t.textContent=v+'%';});
    rs.forEach(function(r,i){var y=14+i*(bh+g),x=x0;var t=E('text',{x:x0-10,y:y+bh/2+4,'text-anchor':'end',class:'gf-lb'},svg);t.textContent=label(r);t.style.cursor='pointer';t.addEventListener('click',function(){go('buyer',r.imp);});
      var ords=['Qatar'].concat(keep.filter(function(k){return k!=='Qatar';}));
      ords.forEach(function(o){var v=r.o[o];if(!v){if(o==='Other'){var s=0;for(var k in r.o)if(keep.indexOf(k)>=0)s+=r.o[k];v=r.tot-s;if(v<0.02)return;}else return;}var ww=v/r.tot*w;var rc=E('rect',{x:x,y:y,width:ww,height:bh,fill:cc(o),'fill-opacity':o==='Qatar'?1:.72,class:'gf-seg'},svg);(function(o,v,rc){rc.addEventListener('mousemove',function(ev){rc.setAttribute('fill-opacity',1);T(ev,r.imp+' buys from '+o,(v/r.tot*100).toFixed(1)+'% of its '+P.short+' import value (computed), '+fmtB(v)+'. Click for '+r.imp+'.',cc(o));});rc.addEventListener('mouseleave',function(){rc.setAttribute('fill-opacity',o==='Qatar'?1:.72);TH0();});rc.addEventListener('click',function(){go('buyer',r.imp);});rc.style.cursor='pointer';})(o,v,rc);x+=ww;});
      var qq=E('text',{x:x0+w+14,y:y+bh/2+4,class:'gf-lb',fill:q(r)>.2?'#e4513f':'#667389'},svg);qq.textContent=q(r)>0?Math.round(q(r)*100)+'% Qatar':'no Qatar';});
  }
  function legend(rows){var l=h('div','gs-leg');top8(rows).concat(['Other']).forEach(function(o){var s=h('span');var i=h('i');i.style.background=cc(o);s.appendChild(i);s.appendChild(document.createTextNode(o));l.appendChild(s);});return l;}

  function overview(){
    var P=prods[pi],rows=rowsFor(P);stage.textContent='';stage.className='gf-stage';
    var c1=h('div','gs-card');c1.appendChild(h('h3',null,'Who ships '+P.short+' to whom'));c1.appendChild(h('div','gf-sub','Import value, US$ bn, '+P.importers.length+' buyers. Ribbon width is value. Hover for the numbers; click any buyer or origin to zoom in on it.'));
    var s1=E('svg',{viewBox:'0 0 1100 '+Math.max(520,rows.length*30+120),class:'gs-svg',role:'img','aria-label':P.short+' trade flows from origin to buyer'});c1.appendChild(s1);stage.appendChild(c1);sankey(s1,rows,{h:Math.max(520,rows.length*30+120)});
    var c2=h('div','gs-card');c2.style.marginTop='18px';c2.appendChild(h('h3',null,'How exposed is each buyer'));c2.appendChild(h('div','gf-sub','Origin mix of each buyer\'s '+P.short+' imports, sorted by dependence on Qatar (Hormuz). Share of import value.'));
    var s2=E('svg',{viewBox:'0 0 1100 '+(rows.length*34+40),class:'gs-svg',role:'img','aria-label':'Origin mix per buyer'});c2.appendChild(s2);c2.appendChild(legend(rows));stage.appendChild(c2);strips(s2,rows,P);
    srcLine(src,'Source:','UN Comtrade','https://comtradeplus.un.org/','HS '+P.hs+' ('+P.desc+'). Importer-reported customs values; each buyer\'s top origins only, the rest grouped as Other. \u2020 = the buyer does not report, so its figures are the exporters\' reports of sales to it (partial). Shares are computed. Data generated '+String(TD.generated_utc).slice(0,10)+'.');
  }

  // ---------- focus: buyer ----------
  function findBuyer(P,name){return P.importers.filter(function(r){return r.importer===name;})[0];}
  function buyerView(name){
    stage.textContent='';stage.className='gf-stage gf-zoom';
    var back=h('button','gf-back','\u2190 All buyers');back.addEventListener('click',function(){go('overview');});stage.appendChild(back);
    var head=h('div','gf-head');head.appendChild(h('h3',null,name));stage.appendChild(head);
    // cross-product summary
    var sums=prods.map(function(P){var r=findBuyer(P,name);return r?{P:P,r:r}:null;}).filter(Boolean);
    if(!sums.length){head.appendChild(h('p','gf-sub','No import data for '+name+' in this dataset.'));return;}
    var cur=findBuyer(prods[pi],name)?pi:prods.indexOf(sums[0].P);pi=cur;syncTabs();
    var P=prods[cur],r=findBuyer(P,name),d=rowsFor({importers:[r]})[0];
    var kp=h('div','gf-kpis');
    function kpi(b,l){var d1=h('div','gf-kpi');d1.appendChild(h('b',null,b));d1.appendChild(h('span',null,l));kp.appendChild(d1);}
    kpi(fmtB(r.total_usd/1e9),P.short+' imports, '+r.year+(r.basis?' (exporters\' reports \u2020)':''));
    kpi(String(r.top_origins.length),'origins in the reported top list');
    var t1=r.top_origins[0];kpi(Math.round(t1.share_pct_computed)+'%',nm(t1.origin)+', its largest origin (computed)');
    var q=r.top_origins.filter(function(o){return /Qatar|United Arab/.test(o.origin);}).reduce(function(s,o){return s+o.share_pct_computed;},0);kpi(Math.round(q)+'%','from Gulf LNG exporters Qatar and UAE (computed, '+P.short+' only)');
    stage.appendChild(kp);
    // cross-product bars
    var cp=h('div','gs-card');cp.appendChild(h('h3',null,'What '+name+' buys'));cp.appendChild(h('div','gf-sub','Gas imports by product, US$ bn (importer-reported'+(sums.some(function(s){return s.r.basis;})?'; \u2020 where exporters report':'')+'). Click a bar to switch product below.'));
    var mx=Math.max.apply(null,sums.map(function(s){return s.r.total_usd;}));
    sums.forEach(function(s){var row=h('div','gs-bar gf-click'+(s.P===P?' on':''));row.appendChild(h('span',null,s.P.short));var tr=h('div','tr'),i=h('i');i.style.width=(s.r.total_usd/mx*100)+'%';i.style.background=s.P===P?'#d4a24a':'#5b8def';tr.appendChild(i);row.appendChild(tr);row.appendChild(h('span','v','$'+(s.r.total_usd/1e9>=1?(s.r.total_usd/1e9).toFixed(1):(s.r.total_usd/1e9).toFixed(2))+'bn'));row.addEventListener('click',function(){pi=prods.indexOf(s.P);syncTabs();buyerView(name);});cp.appendChild(row);});
    stage.appendChild(cp);
    // fan-in sankey for current product
    var c=h('div','gs-card');c.style.marginTop='18px';c.appendChild(h('h3',null,'Where '+name+'\'s '+P.short+' comes from'));c.appendChild(h('div','gf-sub','Origins on the left, '+name+' on the right. Click an origin to see everyone it supplies.'));
    var rows=[d],H=Math.max(300,Object.keys(d.o).length*44+60);var sv=E('svg',{viewBox:'0 0 1100 '+H,class:'gs-svg'});c.appendChild(sv);
    (function(){var ks=Object.keys(d.o).sort(function(a,b){if(a==='Other')return 1;if(b==='Other')return -1;return d.o[b]-d.o[a];}),k=(H-40-10*ks.length)/d.tot,x0=250,x1=830,y=20,yb=20;
      ks.forEach(function(o){var hh=d.o[o]*k,m=(x0+x1)/2;var p=E('path',{d:'M'+(x0+14)+' '+y+'C'+m+' '+y+' '+m+' '+yb+' '+x1+' '+yb+'L'+x1+' '+(yb+hh)+'C'+m+' '+(yb+hh)+' '+m+' '+(y+hh)+' '+(x0+14)+' '+(y+hh)+'Z',fill:cc(o),'fill-opacity':o==='Qatar'?.7:.45},sv);
        p.addEventListener('mousemove',function(ev){p.setAttribute('fill-opacity',.95);T(ev,o+' \u2192 '+name,fmtB(d.o[o])+', '+(d.o[o]/d.tot*100).toFixed(1)+'% of its '+P.short+' imports (computed)',cc(o));});p.addEventListener('mouseleave',function(){p.setAttribute('fill-opacity',o==='Qatar'?.7:.45);TH0();});
        E('rect',{x:x0,y:y,width:14,height:hh,rx:2,fill:cc(o)},sv);var t=E('text',{x:x0-10,y:y+hh/2+4,'text-anchor':'end',class:'gf-lb'},sv);t.textContent=o+'  '+(d.o[o]/d.tot*100).toFixed(0)+'%';if(o!=='Other'){t.style.cursor='pointer';t.addEventListener('click',function(){go('origin',o);});p.style.cursor='pointer';p.addEventListener('click',function(){go('origin',o);});}
        y+=hh+10;yb+=hh;});
      E('rect',{x:x1,y:20,width:14,height:yb-20,rx:2,fill:'#8896ab'},sv);var bt=E('text',{x:x1+24,y:20+(yb-20)/2+4,class:'gf-lb gf-big'},sv);bt.textContent=name;})();
    stage.appendChild(c);
    // table
    var tb=h('table','gf-tbl'),hd=h('tr');['Origin','Share of imports','US$ bn','Million tonnes'].forEach(function(x,i){hd.appendChild(h('th',i?'n':null,x));});tb.appendChild(hd);
    r.top_origins.forEach(function(o){var tr=h('tr'),n=nm(o.origin),th=h('td');var a=h('a','gf-lk',n);a.href='#';a.addEventListener('click',function(e){e.preventDefault();go('origin',n);});th.appendChild(a);tr.appendChild(th);var p=o.share_pct_computed||0;var td=h('td','n heat',p.toFixed(1)+'%');td.style.background=gsThermal(Math.min(p,70)/70);td.style.color=p/70>.55?'#111':'#fff';tr.appendChild(td);tr.appendChild(h('td','n',(o.usd/1e9).toFixed(2)));tr.appendChild(h('td','n',o.tonnes?(o.tonnes/1e9).toFixed(2):'\u2013'));tb.appendChild(tr);});
    var tc=h('div','gs-card');tc.style.marginTop='18px';tc.appendChild(h('h3',null,'The data behind it'));tc.appendChild(tb);stage.appendChild(tc);
    srcLine(src,'Source:','UN Comtrade','https://comtradeplus.un.org/','HS '+P.hs+' ('+P.desc+'), '+name+', '+r.year+'. '+(r.basis?'Exporter-reported flows (the buyer does not report), partial, marked \u2020. ':'Importer-reported customs value. ')+(r.basis_note?r.basis_note+' ':'')+'Top origins only; shares are computed from the values. Tonnes are net weight converted from kilograms.');
  }

  // ---------- focus: origin ----------
  function originView(name){
    stage.textContent='';stage.className='gf-stage gf-zoom';
    var back=h('button','gf-back','\u2190 All origins');back.addEventListener('click',function(){go('overview');});stage.appendChild(back);
    var head=h('div','gf-head');head.appendChild(h('h3',null,name));stage.appendChild(head);
    var P=prods[pi],B=[];P.importers.forEach(function(r){r.top_origins.forEach(function(o){if(nm(o.origin)===name)B.push({b:r.importer,yr:r.year,basis:r.basis,usd:o.usd,sh:o.share_pct_computed,t:o.tonnes,tot:r.total_usd});});});
    B.sort(function(a,b){return b.usd-a.usd;});
    if(!B.length){head.appendChild(h('p','gf-sub','No reporting buyer lists '+name+' as an origin of '+P.short+'.'));return;}
    var sum=B.reduce(function(s,x){return s+x.usd;},0),kp=h('div','gf-kpis');
    function kpi(b,l){var d1=h('div','gf-kpi');d1.appendChild(h('b',null,b));d1.appendChild(h('span',null,l));kp.appendChild(d1);}
    kpi(fmtB(sum/1e9),P.short+' sold to the buyers listed here');kpi(String(B.length),'buyers that list it as an origin');kpi(B[0].b,'its largest listed buyer, '+Math.round(sum?B[0].usd/sum*100:0)+'% (computed)');
    kpi(Math.round(B.filter(function(x){return x.sh>=25;}).length)+'','buyers that take 25% or more of their imports from it');stage.appendChild(kp);
    var c=h('div','gs-card');c.appendChild(h('h3',null,'Who buys '+P.short+' from '+name));c.appendChild(h('div','gf-sub','Bar length is import value, colour is the share of that buyer\'s imports (the heat scale). Click a buyer to zoom in on it.'));
    var mx=B[0].usd;B.forEach(function(x){var row=h('div','gs-bar gf-click');var lb=h('span',null,x.b+(x.basis?' \u2020':''));row.appendChild(lb);var tr=h('div','tr'),i=h('i');i.style.width=(x.usd/mx*100)+'%';i.style.background=gsThermal(Math.min(x.sh,70)/70);tr.appendChild(i);row.appendChild(tr);row.appendChild(h('span','v','$'+(x.usd/1e9).toFixed(1)+'bn \u00b7 '+Math.round(x.sh)+'%'));row.addEventListener('click',function(){go('buyer',x.b);});row.addEventListener('mousemove',function(ev){T(ev,x.b+' \u2190 '+name,fmtB(x.usd/1e9)+', '+x.sh.toFixed(1)+'% of its '+P.short+' imports (computed), '+x.yr,gsThermal(Math.min(x.sh,70)/70));});row.addEventListener('mouseleave',TH0);c.appendChild(row);});
    stage.appendChild(c);
    var gl=h('div','gf-grad');gl.appendChild(h('span',null,'0%'));var g=h('i');g.style.background=gsThermalCSS;gl.appendChild(g);gl.appendChild(h('span',null,'70% or more of the buyer\'s imports'));c.appendChild(gl);
    srcLine(src,'Source:','UN Comtrade','https://comtradeplus.un.org/','HS '+P.hs+'. Buyer-reported imports by origin; only the buyers in this dataset and only their top origins, so this is a partial view of '+name+'\'s sales, not its total exports. \u2020 = exporters\' reports. Shares computed.');
  }

  function syncTabs(){Array.prototype.forEach.call(tabs.children,function(b,k){b.classList.toggle('on',k===pi);});}
  function go(v,x){view=v;focus=x;try{history.replaceState(null,'','#flows'+(v==='overview'?'':'/'+v+'/'+encodeURIComponent(x)));}catch(e){}
    if(v==='overview')overview();else if(v==='buyer')buyerView(x);else originView(x);
    if(v!=='overview'){var top=root.getBoundingClientRect().top+scrollY-110;scrollTo({top:top,behavior:reduce?'auto':'smooth'});}}
  prods.forEach(function(P,i){var b=h('button','gs-tab',P.short);b.addEventListener('click',function(){pi=i;syncTabs();if(view==='buyer'&&!findBuyer(prods[pi],focus)){go('overview');}else go(view,focus);});tabs.appendChild(b);});
  syncTabs();
  var m=(location.hash||'').match(/^#flows\/(buyer|origin)\/(.+)$/);if(m)go(m[1],decodeURIComponent(m[2]));else overview();
});

// ---------- crude oil history (auto-updating from data/history/oil-daily.json) ----------
get('data/history/oil-daily.json').then(function(D){
  var host=$('gf-oil');if(!host)return;if(!D||!D.wti||!D.brent){host.textContent='Price history did not load.';return;}
  var ranges=[['3M',92],['6M',183],['1Y',365],['All',9999]],cur=2,tabs=$('gf-oil-tabs'),box=$('gf-oil-chart');
  function draw(){
    box.textContent='';var W=1100,Hh=380,px=56,py=20,pw=W-px-70,ph=Hh-py-40,last=new Date(D.wti[D.wti.length-1][0]+'T00:00:00Z').getTime(),from=last-ranges[cur][1]*864e5;
    var S={WTI:D.wti.filter(function(r){return new Date(r[0]+'T00:00:00Z').getTime()>=from;}),Brent:D.brent.filter(function(r){return new Date(r[0]+'T00:00:00Z').getTime()>=from;})};
    var all=S.WTI.concat(S.Brent),lo=Math.floor(Math.min.apply(null,all.map(function(r){return r[1];}))/5)*5,hi=Math.ceil(Math.max.apply(null,all.map(function(r){return r[1];}))/5)*5;
    var t0=new Date(all.reduce(function(m,r){return r[0]<m?r[0]:m;},all[0][0])+'T00:00:00Z').getTime();
    function X(d){return px+(new Date(d+'T00:00:00Z').getTime()-t0)/(last-t0)*pw;}function Y(v){return py+ph-(v-lo)/(hi-lo)*ph;}
    var svg=E('svg',{viewBox:'0 0 '+W+' '+Hh,class:'gs-svg',role:'img','aria-label':'WTI and Brent spot price history'});
    for(var v=lo;v<=hi;v+=(hi-lo>40?10:5)){E('line',{x1:px,x2:px+pw,y1:Y(v),y2:Y(v),stroke:'#1e2735'},svg);var t=E('text',{x:px-8,y:Y(v)+4,'text-anchor':'end',class:'gf-ax'},svg);t.textContent='$'+v;}
    var seen={};all.slice().sort().forEach(function(r){var m=r[0].slice(0,7);if(!seen[m]&&r[0].slice(8)<='07'){seen[m]=1;var t=E('text',{x:X(r[0]),y:Hh-14,'text-anchor':'middle',class:'gf-ax'},svg);t.textContent=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m.slice(5)-1]+(m.slice(5)==='01'?" '"+m.slice(2,4):'');}});
    var cols={WTI:'#d4a24a',Brent:'#e8eef6'};
    ['Brent','WTI'].forEach(function(k){var pts=S[k].map(function(r){return X(r[0])+','+Y(r[1]);}).join(' ');var p=E('polyline',{points:pts,fill:'none',stroke:cols[k],'stroke-width':k==='WTI'?2.4:1.8,'stroke-linejoin':'round'},svg);var l=S[k][S[k].length-1];var lt=E('text',{x:X(l[0])+8,y:Y(l[1])+4,class:'gf-lb',fill:cols[k]},svg);lt.textContent=k+' $'+l[1].toFixed(2);});
    var xh=E('line',{y1:py,y2:py+ph,stroke:'#e8eef6','stroke-opacity':.4,'stroke-dasharray':'3 3',style:'display:none'},svg),ov=E('rect',{x:px,y:py,width:pw,height:ph,fill:'transparent',style:'cursor:crosshair'},svg);
    ov.addEventListener('mousemove',function(ev){var r=svg.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width*W,tt=t0+(fx-px)/pw*(last-t0);var best=S.WTI.reduce(function(b,r2){var d=Math.abs(new Date(r2[0]+'T00:00:00Z').getTime()-tt);return d<b.d?{d:d,r:r2}:b;},{d:1e18}).r;var br=S.Brent.filter(function(x){return x[0]===best[0];})[0];xh.setAttribute('x1',X(best[0]));xh.setAttribute('x2',X(best[0]));xh.style.display='';T(ev,best[0],'WTI $'+best[1].toFixed(2)+(br?'  \u00b7  Brent $'+br[1].toFixed(2)+'  \u00b7  gap $'+(br[1]-best[1]).toFixed(2)+' (computed)':''),'#d4a24a');});
    ov.addEventListener('mouseleave',function(){xh.style.display='none';TH0();});
    box.appendChild(svg);
    var lw=S.WTI[S.WTI.length-1],fw=S.WTI[0];var ch=(lw[1]/fw[1]-1)*100;$('gf-oil-note').textContent='WTI is $'+lw[1].toFixed(2)+' on '+lw[0]+', '+(ch>=0?'+':'')+ch.toFixed(1)+'% over the window (computed).';
  }
  ranges.forEach(function(r,i){var b=h('button','gs-tab'+(i===cur?' on':''),r[0]);b.addEventListener('click',function(){cur=i;Array.prototype.forEach.call(tabs.children,function(x,k){x.classList.toggle('on',k===i);});draw();});tabs.appendChild(b);});
  draw();srcLine($('gf-oil-src'),'Source:','EIA spot prices (Cushing WTI RWTC, Europe Brent RBRTE)','https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm','Daily, US$ per barrel. Refreshed on weekdays by the Contango price workflow; last observation '+D.wti[D.wti.length-1][0]+'. EIA publishes with a short lag.');
});
})();
