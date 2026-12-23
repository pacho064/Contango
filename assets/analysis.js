/* Current-figures block for the analysis pages. Reads data/analysis.json (curated, dated, sourced). Needs assets/country.js first. DOM built with createElement/textContent only. */
(function(){
 window.renderAnalysis=function(rootId,key){
  var root=document.getElementById(rootId),Y=window.CY;if(!root||!Y)return;
  Y.fj('data/analysis.json').then(function(all){
   var C=all&&all[key];if(!C){root.textContent='';root.appendChild(Y.el('p','cy-empty','Current figures did not load.'));return;}
   root.textContent='';var el=Y.el,wrap=el('div','cy-in');
   var h=el('header','cy-head cy-head-s');var age=Math.floor((Date.now()-Date.parse(C.asof))/864e5);var kk=el('p','cy-kick',C.kick+' · as of '+Y.fmtDate(C.asof));if(age>40){kk.appendChild(el('span','cy-stale',' · reviewed '+age+' days ago; newer reports may exist'));}h.appendChild(kk);var ph=document.getElementById('ph-label');if(ph)ph.textContent=C.kick+' · '+Y.fmtDate(C.asof);h.appendChild(el('p','cy-hl',C.headline));h.appendChild(el('p','cy-lede',C.lede));wrap.appendChild(h);
   var figs=el('div','cy-figs');C.figs.forEach(function(f){var c=Y.figCard(f);c.classList.add('cy-r');figs.appendChild(c);});wrap.appendChild(figs);
   if(C.table){var T=C.table,box=el('div','cy-tblw');box.appendChild(el('h3',null,T.title));var sc=el('div','cy-tscroll'),tb=el('table','cy-tbl'),hd=el('tr');
    T.cols.forEach(function(c,i){var th=el('th',null,c);if(i)th.className='n';hd.appendChild(th);});var th0=el('thead');th0.appendChild(hd);tb.appendChild(th0);
    var tbd=el('tbody');T.rows.forEach(function(r){var tr=el('tr');r.forEach(function(v,i){var s=typeof v==='number'?(i===3?(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2):v.toFixed(2)):String(v),td=el('td',i?'n':null,s);if(i===3)td.className='n '+(v>0.005?'up':v<-0.005?'dn':'');tr.appendChild(td);});tbd.appendChild(tr);});
    tb.appendChild(tbd);sc.appendChild(tb);box.appendChild(sc);var n=el('p','cy-cn',T.note+' ');n.appendChild(Y.link(T.src,T.url));box.appendChild(n);wrap.appendChild(box);}
   if(C.chart||C.timeline){var two=el('div','cy-two');if(C.chart)two.appendChild(Y.chart(C.chart));if(C.timeline)two.appendChild(Y.timeline(C.timeline));if(!(C.chart&&C.timeline))two.className='cy-two cy-one';wrap.appendChild(two);}
   if(C.sections){var sw=el('div','cy-secs');C.sections.forEach(function(S){var b=el('div','cy-sec cy-r');b.appendChild(el('h3',null,S.h));S.p.forEach(function(t){b.appendChild(el('p',null,t));});if(S.src){var q=el('p','cy-cn');q.appendChild(Y.link(S.src,S.url));b.appendChild(q);}sw.appendChild(b);});wrap.appendChild(sw);}
   if(C.foot)wrap.appendChild(el('p','cy-foot',C.foot));
   root.appendChild(wrap);
   var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15}):null;
   root.querySelectorAll('.cy-r').forEach(function(n){io?io.observe(n):n.classList.add('in');});
  });
 };
})();
