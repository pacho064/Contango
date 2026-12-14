(function(){
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function $(i){return document.getElementById(i);}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
var KIND={rival:['Strategic rival','#d9531e'],neighbour:['Neighbour','#3f9b86'],hub:['Trade hub','#8d6bc8'],ally:['Ally','#4a82cf'],other:['Other supplier','#cf9a2e']};
var GOLD='#d4a24a',NEUT='#2a3547',CREAM='#e8eef6';
function usd(m){if(m>=1000){var b=m/1000;return '$'+(b>=100?Math.round(b):b.toFixed(1))+'bn';}return '$'+Math.round(m)+'m';}
function pct(v,d){return v.toFixed(d==null?0:d)+'%';}
function sum(a,f){var s=0;for(var i=0;i<a.length;i++)s+=f(a[i]);return s;}
function label(n){var p=n.split(';').map(function(s){return s.trim();});var s;if(p.length===1)s=p[0];else{var d=p[p.length-1];s=(p[0].length<=26&&d.length>2)?p[0]+': '+d:p[0];}s=s.charAt(0).toUpperCase()+s.slice(1);return s.length>62?s.slice(0,60)+'…':s;}
function top(x){return x.t[0][1];}

// reveal
var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
[].forEach.call(document.querySelectorAll('.rv'),function(el){if(!io||reduce){el.classList.add('in');return;}io.observe(el);});

// hero tile background
(function(){
  var bg=$('h2-bg'),hero=$('top');if(!bg)return;
  var cols=18,rows=Math.ceil((window.innerHeight||900)/(window.innerWidth/cols))+2,N=cols*rows,tiles=[];
  for(var i=0;i<N;i++){var t=document.createElement('i');bg.appendChild(t);tiles.push(t);}
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  var cl=['on','lit'];for(var k=0;k<N*.34;k++){var t=tiles[Math.floor(rnd()*N)];t.className=rnd()<.28?'lit':'on';}
  if(!reduce){setInterval(function(){var a=tiles[Math.floor(Math.random()*N)];a.className=a.className?'':(Math.random()<.3?'lit':'on');},260);}
  window.addEventListener('scroll',function(){var y=window.scrollY;if(y<(hero.offsetHeight||800)){bg.style.transform='translateY('+(y*.18)+'px)';var inn=$('h2-in');if(inn&&!reduce){inn.style.opacity=clamp(1-y/(hero.offsetHeight*.75),0,1);inn.style.transform='translateY('+(y*-.08)+'px)';}}},{passive:true});
})();

fetch('data/chemicals.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(init).catch(function(e){var p=$('ch-p');if(p)p.textContent='The chemicals data did not load ('+e.message+').';});

function init(D){
var L=D.lines,N=L.length,TOT=sum(L,function(x){return x.v;});
var c50=L.filter(function(x){return top(x)>=50;}),c70=L.filter(function(x){return top(x)>=70;}),c90=L.filter(function(x){return top(x)>=90;});
var mins=L.filter(function(x){return x.m;}),m70=c70.filter(function(x){return x.m;});
var cn70=L.filter(function(x){return x.cn>=70;});
var V50=sum(c50,function(x){return x.v;}),V70=sum(c70,function(x){return x.v;}),V90=sum(c90,function(x){return x.v;});
var chinaSup=D.sup.filter(function(s){return s[0]==='China';})[0];

// hero numbers
var hn=$('h2-nums');
[[String(N),'chemical product lines the US imported in 2024','UN Comtrade, HS chapters 28, 29 and 38'],[usd(V50),'of '+usd(TOT)+' sits in lines where one country supplies at least half','computed from import values by supplier'],[String(c70.length),'lines where a single country supplies 70% or more','computed; see method']].forEach(function(r){var d=h('div','h2-n');d.appendChild(h('b',null,r[0]));d.appendChild(h('span',null,r[1]));d.appendChild(h('small',null,r[2]));hn.appendChild(d);});

// ---- wall ----
var wall=$('ch-wall'),tiles=[];
var lvmin=Math.log(Math.min.apply(null,L.map(function(x){return x.v;}))),lvmax=Math.log(Math.max.apply(null,L.map(function(x){return x.v;})));
function wcols(){return matchMedia('(max-width:900px)').matches?27:43;}
L.forEach(function(x,i){var b=h('button','ch-t');b.type='button';b.tabIndex=-1;b.setAttribute('aria-label',label(x.n)+', '+usd(x.v));b.dataset.i=i;wall.appendChild(b);tiles.push(b);});
function layoutWall(){var c=wcols();wall.style.setProperty('--cols',c);wall.style.setProperty('--rows',Math.ceil(N/c));}
layoutWall();window.addEventListener('resize',layoutWall);

var lenses=[
 {k:'Every line',h:function(){return N+' chemical lines. '+usd(TOT)+'.';},p:function(){return 'Each tile is one product line the US imported in 2024, ordered by value; the largest sit top left. Hover or tap a tile for its suppliers.';},
  leg:function(){return [['linear-gradient(90deg,rgba(232,238,246,.15),#e8eef6)','Brighter = larger import value (lines ranked by value)']];},
  paint:function(x,i){var n=Math.pow(1-i/N,1.6);return [CREAM,.1+.9*n];}},
 {k:'Top supplier',h:function(){return 'Who supplies each line.';},p:function(){return 'Colour shows the kind of country that supplies most of each line. The groupings are ours; see the method.';},
  leg:function(){return Object.keys(KIND).map(function(k){return [KIND[k][1],KIND[k][0]];});},
  paint:function(x){return [KIND[x.ty][1],.95];}},
 {k:'Concentration',h:function(){return c70.length+' lines have one country above 70%.';},p:function(){return usd(V70)+', '+pct(V70/TOT*100)+' of the value. Dimmed tiles have no country above 70%. In '+c90.length+' lines one country supplies 90% or more.';},
  leg:function(){return Object.keys(KIND).map(function(k){return [KIND[k][1],KIND[k][0]];}).concat([[NEUT,'Below 70%']]);},
  paint:function(x){return top(x)>=70?[KIND[x.ty][1],.98]:[NEUT,.3];}},
 {k:'Mineral link',h:function(){return 'Few trace back to a listed mineral.';},p:function(){return mins.length+' lines ('+usd(sum(mins,function(x){return x.v;}))+') are made from a USGS-listed mineral, matched by product description. Only '+m70.length+' of the '+c70.length+' concentrated lines are among them ('+usd(sum(m70,function(x){return x.v;}))+').';},
  leg:function(){return [[GOLD,'Mineral-linked, one country above 70%'],['rgba(217,160,74,.5)','Mineral-linked, less concentrated'],[NEUT,'No listed mineral']];},
  paint:function(x){return x.m?(top(x)>=70?[GOLD,1]:[GOLD,.5]):[NEUT,.28];}},
 {k:'China',h:function(){return 'China leads '+cn70.length+' lines at 70% or more.';},p:function(){return 'China supplies '+pct(chinaSup[1]/TOT*100,0)+' of all chemical import value, so its hold sits in smaller lines such as vitamins and amino acids: '+usd(sum(cn70,function(x){return x.v;}))+' in total.';},
  leg:function(){return [[KIND.rival[1],'China supplies 70% or more'],['rgba(217,83,30,.5)','China supplies 50–70%'],[NEUT,'Less than 50%']];},
  paint:function(x){return x.cn>=70?[KIND.rival[1],1]:x.cn>=50?[KIND.rival[1],.5]:[NEUT,.26];}}
];
var cur=-1,stepEl=$('ch-step');
function setLens(i){
  if(i===cur)return;cur=i;var ln=lenses[i];
  $('ch-h').textContent=ln.h();$('ch-p').textContent=ln.p();
  if(!reduce){stepEl.classList.remove('swap');void stepEl.offsetWidth;stepEl.classList.add('swap');}
  for(var j=0;j<L.length;j++){var c=ln.paint(L[j],j);tiles[j].style.backgroundColor=c[0].indexOf('gradient')>-1?CREAM:c[0];tiles[j].style.opacity=c[1];}
  var lg=$('ch-leg');lg.textContent='';ln.leg().forEach(function(r){var s=h('span');var sw=h('i');sw.style.background=r[0];s.appendChild(sw);s.appendChild(document.createTextNode(r[1]));lg.appendChild(s);});
  [].forEach.call($('ch-lay').children,function(b,k){b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i);});
}
var lay=$('ch-lay');
lenses.forEach(function(ln,i){var b=h('button','lay',ln.k);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',function(){var pin=$('wall');var span=pin.offsetHeight-window.innerHeight+91;var y=pin.getBoundingClientRect().top+window.scrollY-91+span*((i+.5)/lenses.length);window.scrollTo({top:y,behavior:reduce?'auto':'smooth'});setLens(i);});lay.appendChild(b);});
// detail
var det=$('ch-det'),selT=null;
function show(i,sel){
  var x=L[i];det.textContent='';
  var g=h('div','ch-det');
  var a=h('div');a.appendChild(h('div','hsc','HS '+x.h));a.appendChild(h('h3',null,label(x.n)));
  var b=h('div','kv');b.appendChild(h('b',null,'US imports, 2024'));b.appendChild(document.createTextNode(usd(x.v)));
  b.appendChild(h('b',null,'Main supplier kind'));var pl=h('span','ch-pill',KIND[x.ty][0]);pl.style.background=KIND[x.ty][1];b.appendChild(pl);
  if(x.m){b.appendChild(h('b',null,'USGS mineral'));b.appendChild(document.createTextNode(x.m));}
  var c=h('div');x.t.forEach(function(s){var r=h('div','ch-sup');r.appendChild(h('span',null,s[0]));var tr=h('span');var bar=h('i');bar.style.width=s[1]+'%';bar.style.background=KIND[x.ty][1];bar.style.opacity=s===x.t[0]?1:.55;tr.appendChild(bar);r.appendChild(tr);r.appendChild(h('em',null,s[1].toFixed(0)+'%'));c.appendChild(r);});
  g.appendChild(a);g.appendChild(b);g.appendChild(c);det.appendChild(g);
  if(selT)selT.classList.remove('sel');if(sel){selT=tiles[i];selT.classList.add('sel');}
}
wall.addEventListener('mouseover',function(e){var t=e.target.closest&&e.target.closest('.ch-t');if(t)show(+t.dataset.i,true);});
wall.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('.ch-t');if(t)show(+t.dataset.i,true);});
show(0,false);
$('ch-asrc').appendChild(document.createTextNode('Source: UN Comtrade, US imports by partner, 2024; supplier groupings and mineral links by Contango (see method).'));
// scroll -> lens
var pin=$('wall'),tick=false;
function onScroll(){tick=false;var r=pin.getBoundingClientRect();var span=pin.offsetHeight-window.innerHeight+91;var p=clamp((91-r.top)/span,0,.9999);setLens(Math.floor(p*lenses.length));}
window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(onScroll);}},{passive:true});
setLens(0);onScroll();

// ---- suppliers ----
$('su-lede').textContent='Ireland leads by value, driven by '+(function(){var t=L[0];return 'one line, '+label(t.n).toLowerCase()+' ('+usd(t.v)+')';})()+'. China is second at '+pct(chinaSup[1]/TOT*100,0)+'. Value and concentration tell different stories: the largest flows are not the most concentrated.';
var sb=$('su-bars'),mx=D.sup[0][1];
D.sup.forEach(function(s){var r=h('div','ch-bar');r.appendChild(h('span',null,s[0]));var tr=h('span','tr');var b=h('i');b.style.width=(s[1]/mx*100)+'%';b.style.background=KIND[s[2]][1];tr.appendChild(b);r.appendChild(tr);r.appendChild(h('span','v',usd(s[1])+' · '+pct(s[1]/TOT*100,0)));sb.appendChild(r);});
$('su-note').textContent='Top 12 of all named supplier countries, summed across 645 lines. Source: UN Comtrade, 2024.';
var bands=[[0,30,'Under 30%','#3f9b86'],[30,50,'30–50%','#7aa85a'],[50,70,'50–70%','#cf9a2e'],[70,90,'70–90%','#d9531e'],[90,101,'90% and above','#a8321a']];
var cb=$('co-bars');
bands.forEach(function(b){var ls=L.filter(function(x){return top(x)>=b[0]&&top(x)<b[1];});var v=sum(ls,function(x){return x.v;});var r=h('div','ch-bar');r.appendChild(h('span',null,b[2]));var tr=h('span','tr');var bar=h('i');bar.style.width=(v/TOT*100)+'%';bar.style.background=b[3];tr.appendChild(bar);r.appendChild(tr);r.appendChild(h('span','v',usd(v)+' · '+ls.length+' lines'));cb.appendChild(r);});
$('co-note').textContent='Top supplier\'s share of each line, then lines grouped. '+pct(V50/TOT*100)+' of value sits in lines where one country supplies at least half.';

// ---- kinds ----
var kg=$('kinds-g');
var defs={rival:['Strategic rival','China, Hong Kong, Russia or Iran supplies most of the line.','Supply can be cut for political reasons.'],neighbour:['Neighbour','Canada or Mexico supplies most of the line.','Failure comes from rail, pipelines and plant outages more than politics.'],hub:['Trade hub','Ireland, Singapore or Switzerland supplies most of the line.','The country shown may be a trading or tax hub, not the maker.']};
['rival','neighbour','hub'].forEach(function(k){
  var ls=c70.filter(function(x){return x.ty===k;});var v=sum(ls,function(x){return x.v;});
  var c=h('div','ch-kind');c.style.setProperty('--kc',KIND[k][1]);
  c.appendChild(h('h3',null,defs[k][0]));c.appendChild(h('p','def',defs[k][1]+' '+defs[k][2]));
  var big=h('div','big',String(ls.length));big.appendChild(h('small',null,'lines · '+usd(v)));c.appendChild(big);
  ls.slice(0,3).forEach(function(x){var e=h('div','ch-ex');e.appendChild(h('b',null,label(x.n)));e.appendChild(h('span',null,x.t[0][0]+' '+x.t[0][1].toFixed(0)+'% · '+usd(x.v)));c.appendChild(e);});
  kg.appendChild(c);
});
var ao=c70.filter(function(x){return x.ty==='ally'||x.ty==='other';});
$('kinds-n').textContent='Allies and other suppliers lead another '+ao.length+' of the '+c70.length+' concentrated lines ('+usd(sum(ao,function(x){return x.v;}))+'). Lines shown are ranked by import value. Groupings are ours.';

// ---- gap ----
$('gap-p').textContent='No US list ranks chemicals. This atlas screens '+N+' import lines worth '+usd(TOT)+'; '+c70.length+' are held by one country at 70% or more, and only '+m70.length+' of those trace to a listed mineral.';
$('gap-eg').textContent=[0,1,2].map(function(i){return label(c70.filter(function(x){return x.ty==='rival';})[i].n);}).join(' · ');

// ---- lines table ----
$('ln-lede').textContent=c70.length+' lines, ranked by import value. Filter by kind, or by the mineral link.';
var filt='all',showAll=false,body=$('ln-body');
var chips=[['all','All'],['rival','Strategic rival'],['neighbour','Neighbour'],['hub','Trade hub'],['ally','Ally or other'],['mineral','Mineral-linked']];
var cw=$('ln-chips');
chips.forEach(function(c){var b=h('button','ch-chip',c[1]);b.type='button';b.addEventListener('click',function(){filt=c[0];showAll=false;[].forEach.call(cw.children,function(q){q.classList.toggle('on',q===b);});render();});if(c[0]==='all')b.classList.add('on');cw.appendChild(b);});
function render(){
  var rows=c70.filter(function(x){return filt==='all'||(filt==='mineral'?!!x.m:filt==='ally'?(x.ty==='ally'||x.ty==='other'):x.ty===filt);});
  var vis=showAll?rows:rows.slice(0,20);body.textContent='';
  vis.forEach(function(x){var tr=h('tr');var a=h('td');a.appendChild(h('span',null,label(x.n)));a.appendChild(h('span','hsc','HS '+x.h));tr.appendChild(a);
    tr.appendChild(h('td','n',usd(x.v)));
    var s=h('td');s.appendChild(document.createTextNode(x.t[0][0]+' '+x.t[0][1].toFixed(0)+'%'));var sh=h('span','sh');sh.style.width=Math.round(x.t[0][1]*.6)+'px';sh.style.background=KIND[x.ty][1];s.appendChild(sh);tr.appendChild(s);
    var k=h('td','kc2');var pl=h('span','ch-pill',KIND[x.ty][0]);pl.style.background=KIND[x.ty][1];k.appendChild(pl);tr.appendChild(k);
    var m=h('td','mc');if(x.m)m.appendChild(h('span','ch-tag',x.m));tr.appendChild(m);body.appendChild(tr);});
  var mb=$('ln-more');mb.style.display=rows.length>20?'':'none';mb.textContent=showAll?'Show the top 20':'Show all '+rows.length+' lines';
}
$('ln-more').addEventListener('click',function(){showAll=!showAll;render();});
render();

// hub-sub spy
var links=[].slice.call(document.querySelectorAll('#hub-sub a'));
function spy(){var y=window.scrollY+300,cur=null;links.forEach(function(a){var s=document.querySelector(a.getAttribute('href'));if(s&&s.getBoundingClientRect().top+window.scrollY<=y)cur=a;});links.forEach(function(a){a.classList.toggle('on',a===cur);});}
window.addEventListener('scroll',spy,{passive:true});spy();
}
})();
