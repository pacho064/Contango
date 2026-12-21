/* Commodities board: data/commodities.json (computed daily from futures) and data/commodities-notes.json (dated status lines). */
(function(){
 function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
 function link(t,u){var a=el('a',null,t);if(/^https?:\/\//.test(u)){a.href=u;a.target='_blank';a.rel='noopener noreferrer';}return a;}
 function day(s){var d=new Date(s);return isNaN(d)?'':d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+' '+d.getUTCFullYear();}
 function card(l,v,n,s){var c=el('div','cm-card');c.appendChild(el('div','cm-l',l));c.appendChild(el('div','cm-v',v));c.appendChild(el('div','cm-n',n));if(s){var x=el('div','cm-s');x.appendChild(link(s.t,s.u));c.appendChild(x);}return c;}
 var host=document.getElementById('cm-live');if(!host)return;
 Promise.all([fetch('data/commodities.json?_='+Date.now()).then(function(r){return r.json();}),fetch('data/commodities-notes.json?_='+Date.now()).then(function(r){return r.json();}),fetch('data/history/cracks.json?_='+Date.now()).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;})]).then(function(a){
  var D=a[0],N=a[1],H=a[2];host.textContent='';
  var g=el('div','cm-grid');host.appendChild(g);
  var C=D.cracks;
  if(C){g.appendChild(card('Diesel crack',(C.diesel>=0?'+':'\u2212')+'$'+Math.abs(C.diesel).toFixed(1),'$/bbl, computed · ULSD $'+C.ulsd_gal.toFixed(2)+'/gal vs Brent $'+C.brent.toFixed(2),{t:C.source+', '+day(C.asof),u:C.url}));
   g.appendChild(card('Gasoline crack','+$'+C.gasoline.toFixed(1),'$/bbl, computed · RBOB $'+C.rbob_gal.toFixed(2)+'/gal vs Brent',{t:C.source+', '+day(C.asof),u:C.url}));}
  if(D.ttf)g.appendChild(card('TTF gas','\u20ac'+D.ttf.price.toFixed(2),'per MWh'+(D.ttf.chg!=null?' · '+(D.ttf.chg>=0?'+':'')+D.ttf.chg.toFixed(1)+'% on the day (computed)':''),{t:D.ttf.source+', '+day(D.ttf.asof),u:D.ttf.url}));
  if(D.hh)g.appendChild(card('Henry Hub','$'+D.hh.price.toFixed(2),'per MMBtu',{t:D.hh.source+', '+day(D.hh.asof),u:D.hh.url}));
  if(D.mgo)g.appendChild(card('Fujairah MGO','$'+D.mgo.price.toLocaleString('en-US'),'per tonne · VLSFO $'+(D.vlsfo?D.vlsfo.price:'n/a')+', HSFO $'+(D.hsfo?D.hsfo.price:'n/a'),{t:D.mgo.source+', '+day(D.mgo.asof),u:D.mgo.url}));
  if(C&&window.ContangoCharts){var ch=el('div','cm-chart');host.appendChild(ch);var n=C.series.diesel.length;
   ContangoCharts.line(ch,{series:[{name:'Diesel crack',color:'#e8541a',points:C.series.diesel.map(function(v,i){return{x:i,y:v};}),width:2.4,endLabel:C.diesel.toFixed(1)},{name:'Gasoline crack',color:'#a51c50',points:C.series.gasoline.map(function(v,i){return{x:i,y:v};}),width:2.4,endLabel:C.gasoline.toFixed(1)}],height:240,yMin:0,yFormat:function(v){return'$'+Math.round(v);},xFormat:function(x){var k=Math.round(x)-(n-1);return k===0?'latest':String(k)+' sessions';},label:'Diesel and gasoline cracks, last '+n+' sessions',matchWithin:0.6});
   host.appendChild(el('div','cc-src','Computed: futures price per gallon \u00d7 42 minus Brent futures, last '+n+' trading sessions. Not a refiner margin. Source: ICE and NYMEX via Yahoo Finance. '+(H&&H.rows&&H.rows.length>=5?H.rows.length+' daily rows are saved in the history file.':'')));}
  var nl=el('div','cm-notes');host.appendChild(nl);nl.appendChild(el('h3',null,'Status by commodity, December 2026'));
  var age=Math.floor((Date.now()-Date.parse(N._updated))/864e5);
  if(age>40)nl.appendChild(el('div','cy-stale','Last reviewed '+age+' days ago. Newer reports may exist.'));
  N.items.forEach(function(it){var r=el('div','cm-note');r.appendChild(el('strong',null,it.h+'. '));r.appendChild(document.createTextNode(it.t+' '));if(it.src){var s=el('span','cm-ns');s.appendChild(link(it.src,it.url));s.appendChild(document.createTextNode(', '+it.d));r.appendChild(s);}nl.appendChild(r);});
 }).catch(function(){host.textContent='The board did not load.';});
})();
