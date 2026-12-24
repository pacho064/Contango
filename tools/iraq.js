(function(){
"use strict";
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function $(i){return document.getElementById(i);}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function get(u){return fetch(u+'?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
function lnk(t,u){var a=h('a',null,t);if(u&&/^(https?:|[a-z0-9-]+\.html)/.test(u)){a.href=u;if(/^https?:/.test(u)){a.target='_blank';a.rel='noopener noreferrer';}}return a;}
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dstr(s){var p=String(s).split('-');if(p.length>=3)return +p[2]+' '+MON[+p[1]-1]+' '+p[0];if(p.length===2)return MON[+p[1]-1]+' '+p[0];return s;}
function srcline(host,src,url,d,pre){host.appendChild(document.createTextNode((pre||'Source: ')));host.appendChild(lnk(src,url));if(d)host.appendChild(document.createTextNode(', '+d));}
var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15}):null;
function reveal(el){if(!io||reduce){el.classList.add('in');return;}io.observe(el);}
document.querySelectorAll('.iq-card').forEach(reveal);

Promise.all([get('data/iraq.json'),get('data/osp.json'),get('data/free-prices.json'),get('data/chokepoints-live.json')]).then(function(r){
  var D=r[0],O=r[1],F=r[2],C=r[3];
  if(!D){$('iq-nums').appendChild(h('div','iq-n','Iraq data did not load.'));return;}
  $('iq-upd').textContent=dstr(D._updated);
  $('iq-title').textContent=D.hero.title;$('iq-sub').textContent=D.hero.sub;

  // hero numbers
  var N=$('iq-nums');
  function num(n){var d=h('div','iq-num '+(n.cls||''));d.appendChild(h('b',null,n.v));d.appendChild(h('span',null,n.u+' · '+n.l));d.appendChild(h('span',null,n.n));var s=h('span');s.appendChild(lnk(n.src,n.url));s.appendChild(document.createTextNode(', '+n.d));d.appendChild(s);N.appendChild(d);}
  D.nums.forEach(num);
  var hz=C&&C.chokepoints&&C.chokepoints.hormuz;
  if(hz&&hz.avg7_computed)num({v:String(Math.round(hz.avg7_computed.value*10)/10),u:'ships a day',l:'Through Hormuz, 7-day average',n:'A year earlier: '+Math.round(hz.avg7_year_earlier_computed.value)+' a day. Computed from daily counts.',src:'IMF PortWatch',url:'https://portwatch.imf.org/',d:dstr(hz.avg7_computed.to),cls:'dn'});

  // exports story (sticky chart + steps)
  var EX=D.exports,ST=D.story||[];
  $('iq-ex-lede').textContent='Monthly crude exports, February to November 2026, million barrels a day. Scroll through the five stages, or hover any bar for its source.';
  $('iq-ex-t').textContent='Iraq crude exports, 2026';
  var exBox=$('iq-ex-chart');
  function dim(c,a){var m=/rgb\((\d+),(\d+),(\d+)\)/.exec(c);return m?'rgba('+m[1]+','+m[2]+','+m[3]+','+a+')':c;}
  function drawEx(upto,hi){
    ContangoCharts.columns(exBox,{height:Math.max(260,Math.min(400,Math.round(innerHeight*.42))),yMin:0,yMax:4.5,name:'Exports',label:'Iraq crude exports by month, 2026',yFormat:function(v){return v.toFixed(1);},tipFormat:function(v){return v.toFixed(2)+' million b/d';},
      items:EX.bars.map(function(b,i){var on=hi.indexOf(i)>-1,c=ContangoCharts.thermal(Math.min(1,b.v/3.9)*.85+.1);return{label:b.l,full:b.l+' 2026',value:i<=upto?b.v:null,color:on?c:dim(c,.32),note:b.n+(b.est?' (estimate, southern loadings only)':''),est:!!b.est};}),
      ink3:'#8896ab',grid:'#1e2735',hiFill:'#e8eef6',noValue:true});}
  var stage=document.querySelector('.iq-stage'),bign=h('div','iq-bign'),bv=h('b'),bl2=h('span');bign.appendChild(bv);bign.appendChild(bl2);stage.insertBefore(bign,$('iq-rail'));
  var rail=$('iq-rail'),prog=h('i');rail.appendChild(prog);var dots=[];
  ST.forEach(function(st,i){var sp=h('span');sp.appendChild(h('b'));sp.appendChild(document.createTextNode(st.k.replace(/^\d+\s*/,'')));rail.appendChild(sp);dots.push(sp);});
  var stepEls=[];
  function setStep(i){var st=ST[i];if(!st)return;drawEx(st.upto,st.hi);bv.textContent=st.big;bl2.textContent=st.bl;prog.style.width=((i+.5)/ST.length*100)+'%';dots.forEach(function(d,k){d.classList.toggle('on',k===i);d.classList.toggle('done',k<i);});stepEls.forEach(function(e,k){e.classList.toggle('on',k===i);});}
  ST.forEach(function(st,i){var e=h('div','iq-st');e.appendChild(h('p','k',st.k));e.appendChild(h('h3',null,st.h));e.appendChild(h('div','big',st.big));e.appendChild(h('p','bl',st.bl));e.appendChild(h('p','t',st.t));var sr=h('div','src');sr.appendChild(document.createTextNode('Source: '));st.srcs.forEach(function(x,k){if(k)sr.appendChild(document.createTextNode('; '));sr.appendChild(lnk(x.t,x.u));sr.appendChild(document.createTextNode(', '+x.d));});e.appendChild(sr);$('iq-steps').appendChild(e);stepEls.push(e);});
  var curStep=-1;
  if(innerWidth<900||!('IntersectionObserver' in window)){drawEx(99,[ST.length?ST[ST.length-1].hi[0]:7]);stepEls.forEach(function(e){e.classList.add('on');});}
  else{setStep(0);curStep=0;var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var k=stepEls.indexOf(e.target);if(k!==curStep){curStep=k;setStep(k);}}});},{rootMargin:'-45% 0px -45% 0px'});stepEls.forEach(function(e){so.observe(e);});
    var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){if(innerWidth>=900&&curStep>-1)setStep(curStep);},200);});}
  var nn=$('iq-ex-note');nn.appendChild(document.createTextNode(EX.note+' '));srcline(nn,EX.src,'https://www.kurdistan24.net/en/story/959889','',' Sources: ');

  // routes + map
  var R=D.routes;$('iq-rt-lede').textContent='Almost everything still leaves from the Basra terminals inside the Gulf. The northern pipelines to Ceyhan and the trucks that feed them are the only working alternative, and the two proposed pipelines are not built. Pick a route to see what it carries. Lines are schematic, not surveyed paths.';
  var P=function(lon,lat){return FlowMap.project(lon,lat);};
  var PT={bas:P(48.8,29.7),bsr:P(47.8,30.5),hzm:P(56.3,26.5),kir:P(44.39,35.47),erb:P(44.0,36.2),cey:P(35.88,36.88),had:P(42.38,34.12),ban:P(35.95,35.18),ind:P(70.5,22.5),chn:P(121,30),kor:P(129,35.5),bag:P(44.4,33.3)};
  function mk(r){var w=1.2+Math.sqrt(r.mb)*1.7,A=[];
    if(r.id==='hz'){A.push({a:PT.bas,b:PT.hzm,lift:.12,np:3,speed:.14});A.push({a:PT.hzm,b:PT.ind,lift:.2,np:3,speed:.12});A.push({a:PT.hzm,b:PT.chn,lift:.2,np:2,speed:.09});A.push({a:PT.hzm,b:PT.kor,lift:.24,np:2,speed:.08});}
    else if(r.id==='kc')A.push({a:PT.kir,b:PT.cey,lift:.12,np:2,speed:.1});
    else if(r.id==='krg')A.push({a:PT.erb,b:PT.cey,lift:.2,np:2,speed:.1});
    else if(r.id==='tr')A.push({a:PT.bsr,b:PT.kir,lift:.16,np:2,speed:.08});
    else if(r.id==='bb'){A.push({a:PT.bsr,b:PT.had,lift:.1,np:2,speed:.07});A.push({a:PT.had,b:PT.ban,lift:.12,np:2,speed:.07});}
    else A.push({a:PT.bsr,b:PT.had,lift:.28,np:2,speed:.06});
    return A.map(function(a){a.col=r.col;a.w=w;a.p=1;a.a2=r.kind==='planned'?.55:.9;a.ph=Math.random();a.base=a.a2;a.rid=r.id;return a;});}
  var sel=null;
  function paint(map){var arcs=[];R.forEach(function(r){mk(r).forEach(function(a){if(sel&&sel!==r.id)a.a2=.12;else a.a2=a.base;arcs.push(a);});});map.arcs=arcs;}
  var theme={bg:'#0a0d12',dot:'#1c2738',dotHi:'#3d5a85',ink:'#e8eef6',teal:'#3fb8af',red:'#e4513f',amber:'#6fa8e6',navy:'#5b8def'};
  function pulses(){return [{x:PT.bsr[0],y:PT.bsr[1],col:'#e4513f',r:7,a:1},{x:PT.kir[0],y:PT.kir[1],col:'#5b8def',r:5,a:1},{x:PT.cey[0],y:PT.cey[1],col:'#3fb8af',r:6,a:1},{x:PT.hzm[0],y:PT.hzm[1],col:'#e4513f',r:6,a:1},{x:PT.had[0],y:PT.had[1],col:'#6fa8e6',r:4,a:.8},{x:PT.ban[0],y:PT.ban[1],col:'#6fa8e6',r:5,a:.8}];}
  function lbls(){return [['Basra',PT.bsr,-12,10],['Kirkuk',PT.kir,12,-6],['Ceyhan',PT.cey,-10,-10],['Hormuz',PT.hzm,12,0],['Haditha',PT.had,-12,-8],['Baniyas',PT.ban,-10,12]].map(function(l){return{x:l[1][0],y:l[1][1],t:l[0],a:1,dx:l[2],dy:l[3],col:'#e8eef6'};});}
  var maps=[];
  function mkmap(cv,view,instant){if(!window.FlowMap||!cv)return null;var m=new FlowMap(cv,{drift:reduce?0:3,theme:theme});m.pulses=pulses();m.labels=lbls();paint(m);m.go(view,instant);if(reduce){m.draw(performance.now());}else{m.start();}
    if('IntersectionObserver' in window&&!reduce)new IntersectionObserver(function(e){e[0].isIntersecting?m.start():m.stop();}).observe(cv);maps.push(m);return m;}
  var mc=P(46.5,32.2);
  var hero=null;
  var mc2=P(50.4,30.0),map=mkmap($('iq-mcv'),{cx:mc2[0],cy:mc2[1],k:5.4,sx:0,sy:0},true);
  var list=$('iq-rtlist'),det=$('iq-rtdetail'),btns={};
  function show(id){sel=(sel===id?null:id);Object.keys(btns).forEach(function(k){btns[k].classList.toggle('on',k===sel);btns[k].setAttribute('aria-pressed',k===sel?'true':'false');});maps.forEach(paint);if(GL){if(sel)GL.select(sel);else GL.overview();}if(map&&!reduce)map.dirty=true;if(map&&reduce)map.draw(performance.now());
    det.textContent='';var r=R.filter(function(x){return x.id===sel;})[0]||R[0];det.appendChild(h('h3',null,r.label));
    det.appendChild(h('p',null,(r.kind==='planned'?'Proposed, not built. ':'')+r.n));var s=h('div','iq-n');srcline(s,r.src,r.url,r.d);det.appendChild(s);}
  R.forEach(function(r){var b=h('button','iq-rt'+(r.kind==='planned'?' pl':''));b.type='button';b.setAttribute('aria-pressed','false');var d=h('i');d.style.background=r.col;b.appendChild(d);b.appendChild(h('span',null,r.label));b.appendChild(h('b',null,r.kind==='planned'?'plan':(r.mb>=1?r.mb.toFixed(1):Math.round(r.mb*1000)+'k')));b.addEventListener('click',function(){show(r.id);});list.appendChild(b);btns[r.id]=b;});
  show(R[0].id);sel=R[0].id;paint(map||{});if(map){maps.forEach(paint);}btns[R[0].id].classList.add('on');
  var cap=$('iq-mcap');[['#e4513f','Through Hormuz'],['#3fb8af','Northern pipelines'],['#d4a24a','Trucks'],['#6fa8e6','Proposed']].forEach(function(l){var s=h('span');var i=h('i');i.style.background=l[0];s.appendChild(i);s.appendChild(document.createTextNode(l[1]));cap.appendChild(s);});


  // Archive photos: shown only for files that exist (data/iraq.json photos[])
  (function(){var ph=D.photos||[];var grid=$('iq-ph');if(!ph.length||!grid)return;var n=0;
    ph.forEach(function(p,i){var im=new Image();im.onload=function(){var f=h('figure',i%3===0?'w':'');im.alt=p.alt;im.loading='lazy';f.appendChild(im);var c=h('figcaption');c.appendChild(document.createTextNode(p.caption+' '));c.appendChild(lnk(p.credit,p.url));c.appendChild(document.createTextNode(p.date?', '+p.date+'.':'. Free to use under the Unsplash licence.'));f.appendChild(c);grid.appendChild(f);if(!n++)$('photos').hidden=false;};im.src=p.file;});})();


  // Mapbox globe (hero flyover + routes atlas). Falls back to the canvas maps above if Mapbox cannot load.
  var GL=null;
  if(window.IraqGlobe&&window.mapboxgl&&(!window.mapboxgl.supported||mapboxgl.supported())){
    var mob=innerWidth<900;
    var mg=$('iq-mgl');
    GL=IraqGlobe.make(mg,{routes:R,onward:false,style:'dark',center:[45.5,32.8],zoom:mob?3.3:4.1,pitch:36,bearing:0,interactive:true,
      onLoad:function(){mg.classList.add('on');var tg=$('iq-mtog');tg.classList.add('on');var cv=$('iq-mcv');if(cv)cv.style.visibility='hidden';if(map)map.stop();},onFail:function(){}});
    var tg=$('iq-mtog');if(GL){[['dark','Dark'],['sat','Satellite'],['ter','Terrain']].forEach(function(s,i){var b=h('button',i===0?'on':'',s[1]);b.type='button';b.addEventListener('click',function(){GL.setStyle(s[0]);[].forEach.call(tg.children,function(x){x.classList.toggle('on',x===b);});});tg.appendChild(b);});}
  }


  // Scenic opening: pull the hero up under the header and hide the header until the first scroll
  (function(){var hd=document.querySelector('.iq-hero');if(!hd)return;var b=document.body;
    function fit(){hd.style.marginTop='0px';var t=hd.getBoundingClientRect().top+scrollY;hd.style.marginTop=(-t)+'px';}
    function chk(){b.classList.toggle('scenic-top',scrollY<4);}
    fit();chk();addEventListener('scroll',chk,{passive:true});addEventListener('resize',fit);addEventListener('load',fit);})();

  // Hero aerial video: plain, forward loop; a veil fades in as the text rises over it
  (function(){var v=$('iq-hvid'),vl=$('iq-hveil'),hd=document.querySelector('.iq-hero'),vs=document.querySelector('.iq-vstage');if(!v)return;
    if(!reduce){var go=function(){var p=v.play();if(p&&p.catch)p.catch(function(){});};go();
      if('IntersectionObserver' in window)new IntersectionObserver(function(e){if(e[0].isIntersecting)go();else v.pause();},{threshold:.02}).observe(vs);}
    var tick=0;function upd(){tick=0;var r=hd.getBoundingClientRect(),H=vs.offsetHeight||600;var t=Math.max(0,Math.min(1,(-r.top)/(H*.75)));vl.style.opacity=(t*.9).toFixed(3);}
    addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(upd);},{passive:true});upd();})();

  // Ceyhan composition
  var CY=D.ceyhan;$('iq-cy-t').textContent=CY.title;
  ContangoCharts.hbars($('iq-cy-bars'),{items:CY.items.map(function(i){return{label:i.l,value:i.v,color:i.col};}),format:function(v){return v+'k';}});
  var cn=$('iq-cy-note');cn.appendChild(document.createTextNode(CY.note+' '));srcline(cn,'Kurdistan24',CY.url,'2 Nov 2026');

  // OPEC
  var OP=D.opec;$('iq-op-lede').textContent='OPEC+ judges compliance on crude production as estimated by independent secondary sources, not on what a government reports or what it says it could pump. Iraq says its capacity is higher than the quota. OPEC+ ended its 29 November meeting without 2027 quotas.';
  $('iq-op-t').textContent=OP.title;
  ContangoCharts.columns($('iq-op-chart'),{height:220,name:'Output',yMin:0,yMax:5.5,yFormat:function(v){return v.toFixed(1);},tipFormat:function(v){return v.toFixed(2)+' million b/d';},label:'Four estimates of Iraq output',
    items:OP.bars.map(function(b){return{label:b.l,value:b.v,color:b.col,note:b.n,est:!!b.est};}),ink3:'#8896ab',grid:'#1e2735',hiFill:'#e8eef6'});
  var ofx=$('iq-op-facts');OP.bars.forEach(function(b){var r=h('div','iq-opf');r.appendChild(h('b',null,b.v.toFixed(2).replace(/0$/,'')));var sp=h('span',null,b.l);var em=h('em');em.appendChild(document.createTextNode(b.n+'. '));em.appendChild(lnk('Source',b.u));sp.appendChild(em);r.appendChild(sp);ofx.appendChild(r);});
  var on=$('iq-op-note');on.appendChild(document.createTextNode(OP.note+' Sources: '));
  [['Iraqi News','https://iraqinews.com/iraq/iraq-presses-opec-to-raise-oil-output'],['Gulf News','https://gulfnews.com/business/energy/opec-keeps-october-oil-output-quota-unchanged-from-september-levels-1.500665366'],['OilPrice.com','https://oilprice.com/Energy/Crude-Oil/Iraqs-5-Million-Bpd-Oil-Claim-Complicates-Its-OPEC-Quota-Push.html'],['Nation Thailand','https://nationthailand.com/news/world/40074080']].forEach(function(s,i){if(i)on.appendChild(document.createTextNode(', '));on.appendChild(lnk(s[0],s[1]));});

  // Price
  var PR=D.price;$('iq-pr-lede').textContent='Aramco, ADNOC and SOMO post monthly official prices against a benchmark. Basrah grades sit at a discount that has widened in each of the last two cycles. Buyers lifting from Basra have paid far less than the posted price because they carry the risk of loading inside the Gulf.';
  $('iq-pr-t').textContent=PR.title;
  var mx=30,box=$('iq-pr-rows');
  PR.rows.forEach(function(row){var v=row.v,note=row.n,src=row.src,url=row.url,d=row.d;
    if(row.live&&O&&O.entries){var e=O.entries.filter(function(x){return x.id===row.live;})[0];if(e&&typeof e.diff==='number'){v=e.diff;note='Against the '+(e.basis_label||'Oman/Dubai average')+(typeof e.prior_diff==='number'?'. Prior cycle '+e.prior_diff.toFixed(1)+'.':'.');d=e.reported;}}
    var r=h('div','iq-prrow');var l=h('div','l',row.l);var sm=h('small');sm.appendChild(document.createTextNode(note+' '));sm.appendChild(lnk(src,url));if(d)sm.appendChild(document.createTextNode(', '+d));l.appendChild(sm);
    var tr=h('div','tr');var i=h('i');i.style.width=Math.min(100,Math.abs(v)/mx*100)+'%';i.style.background=ContangoCharts.thermal(Math.min(1,.2+.65*Math.abs(v)/mx));tr.appendChild(i);
    r.appendChild(l);r.appendChild(tr);r.appendChild(h('div','v',(v<0?'\u2212':'+')+'$'+Math.abs(v).toFixed(1)));box.appendChild(r);});
  var pn=$('iq-pr-note');pn.textContent=PR.note;
  var br=F&&F.quotes&&F.quotes.filter(function(q){return q.code==='BRENT_FUT';})[0];if(br){pn.appendChild(document.createTextNode(' Brent futures for scale: $'+br.price.toFixed(2)+', '));pn.appendChild(lnk(br.source,br.url));pn.appendChild(document.createTextNode(', '+String(br.as_of).slice(0,10)+'.'));}

  // Money
  var MO=D.money;$('iq-mo-lede').textContent='More than nine-tenths of Iraq\u2019s budget is paid from oil. When exports stopped, oil revenue fell below $2.5 billion a month against a wage, pension and welfare bill of about $6.5 billion. The recovery to $8.8 billion in October covers the wage bill with room to spare; the 2027 draft budget assumes more.';
  $('iq-mo-t').textContent=MO.title;
  ContangoCharts.columns($('iq-mo-chart'),{height:230,name:'Oil revenue',yMin:0,yFormat:function(v){return '$'+v;},tipFormat:function(v){return '$'+v.toFixed(1)+' billion';},label:'Iraq monthly oil revenue',
    items:MO.bars.map(function(b){return{label:b.l,full:b.l+' 2026',value:b.v,color:ContangoCharts.thermal(.15+.75*b.v/9),note:b.n};}).concat([{label:'Wages',full:'Wages, pensions and welfare, per month',value:MO.wage,color:'#8896ab',note:'About $6.5 billion a month, Ministry of Finance'}]),ink3:'#8896ab',grid:'#1e2735',hiFill:'#e8eef6'});
  $('iq-mo-note').textContent=MO.note;
  var fb=$('iq-mo-facts');MO.facts.forEach(function(f){var d=h('div','iq-fact');d.appendChild(h('b',null,f.v));d.appendChild(h('span',null,f.l));var e=h('em');e.appendChild(lnk(f.src,f.url));d.appendChild(e);fb.appendChild(d);});

  // Buyers
  var BY=D.buyers;$('iq-by-t').textContent=BY.title;
  ContangoCharts.columns($('iq-by-chart'),{height:220,heat:true,heatMax:650,name:'Imports',yMin:0,yFormat:function(v){return String(Math.round(v));},tipFormat:function(v){return Math.round(v)+' thousand b/d';},label:'India imports of Iraqi crude',
    items:BY.bars.map(function(b){return{label:b.l,full:b.l+' 2026',value:b.v,note:b.n,est:!!b.est};}),ink3:'#8896ab',grid:'#1e2735',hiFill:'#e8eef6'});
  var bn=$('iq-by-note');srcline(bn,'Kpler via Enterprise',BY.url,'11 Dec 2026');
  BY.text.forEach(function(t){$('iq-by-text').appendChild(h('p',null,t));});

  // Attacks and timeline
  $('iq-at-lede').textContent='Iraq pays buyers to load inside the Gulf because the loading area is exposed. Three attacks in six days in December struck the ship-to-ship zone off the Basra Oil Terminal, the place nearly all of Iraq\u2019s exports are loaded. No group has been named responsible.';
  function tl(host,rows){rows.slice().sort(function(a,b){return a.d<b.d?1:-1;}).forEach(function(e){var d=h('div','iq-ev');d.appendChild(h('time',null,dstr(e.d)));d.appendChild(h('p',null,e.t));var m=h('em');m.appendChild(lnk(e.src,e.url));d.appendChild(m);host.appendChild(d);});}
  tl($('iq-at'),D.attacks);tl($('iq-tl'),D.timeline);$('iq-foot').textContent=D.foot;

});
})();
