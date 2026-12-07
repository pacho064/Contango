/* Contango Energy shared behaviour: menu, active link, theme fallback, Brent in the nav. */
(function(){
  var nav=document.querySelector('.sn'); if(!nav) return;
  var file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  if(file==='') file='index.html';

  // mark the current page and its group
  nav.querySelectorAll('a[href]').forEach(function(a){
    var h=(a.getAttribute('href')||'').split('#')[0].toLowerCase();
    if(h===file){
      a.classList.add('on'); a.setAttribute('aria-current','page');
      var dd=a.closest('.sn-dd'); if(dd) dd.classList.add('on');
    }
  });

  // mobile menu
  var burger=nav.querySelector('.sn-burger');
  if(burger) burger.addEventListener('click',function(){
    var open=nav.classList.toggle('open'); burger.setAttribute('aria-expanded',open?'true':'false');
  });

  // one dropdown open at a time; close on outside click or Escape
  var dds=[].slice.call(nav.querySelectorAll('.sn-dd'));
  dds.forEach(function(d){ d.addEventListener('toggle',function(){ if(d.open) dds.forEach(function(o){ if(o!==d) o.open=false; }); }); });

  // hover opens a menu on desktop with a mouse; click, touch and keyboard still work
  if(window.matchMedia && window.matchMedia('(hover:hover) and (min-width:981px)').matches){
    dds.forEach(function(d){
      var t=null;
      d.addEventListener('mouseenter',function(){ clearTimeout(t); dds.forEach(function(o){ if(o!==d) o.open=false; }); d.open=true; });
      d.addEventListener('mouseleave',function(){ t=setTimeout(function(){ d.open=false; },180); });
    });
  }
  document.addEventListener('click',function(e){ if(!nav.contains(e.target)){ dds.forEach(function(d){ d.open=false; }); } });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ dds.forEach(function(d){ d.open=false; }); nav.classList.remove('open'); } });

  // theme: pages that already define toggleTheme keep their own; others get this one
  var stored=null; try{ stored=localStorage.getItem('theme'); }catch(e){}
  var btn=document.getElementById('theme-btn');
  function paint(isDark){ document.documentElement.setAttribute('data-theme',isDark?'dark':''); if(btn) btn.textContent=isDark?'Light':'Dark'; }
  if(stored==='dark') paint(true);
  if(typeof window.toggleTheme!=='function'){
    window.toggleTheme=function(){
      var isDark=document.documentElement.getAttribute('data-theme')!=='dark';
      try{ localStorage.setItem('theme',isDark?'dark':'light'); }catch(e){}
      paint(isDark);
    };
  }

  // Brent in the nav: delayed futures when fresh, otherwise EIA spot; always with its own date
  var slot=document.getElementById('sn-brent');
  if(slot && window.fetch){
    var JJ=function(u){return fetch(u+'?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});};
    Promise.all([JJ('data/free-prices.json'),JJ('data/prices.json')]).then(function(r){
      var f=null; ((r[0]&&r[0].quotes)||[]).forEach(function(q){ if(q.code==='BRENT_FUT') f=q; });
      var t=f&&Date.parse(f.as_of);
      if(f&&typeof f.price==='number'&&t&&Date.now()-t<4*86400000){
        var d1=new Date(t); slot.textContent='Brent $'+f.price.toFixed(2)+' · '+d1.toLocaleDateString('en-US',{day:'numeric',month:'short',timeZone:'UTC'});
        slot.title='ICE Brent front-month futures via Yahoo Finance, delayed, '+f.as_of; return;
      }
      var b=r[1]&&r[1].benchmarks&&r[1].benchmarks.brent; if(!b||typeof b.price!=='number') return;
      var d=new Date(String(b.updated)+'T00:00:00Z'), when=isNaN(d)?'':d.toLocaleDateString('en-US',{day:'numeric',month:'short',timeZone:'UTC'});
      slot.textContent='Brent $'+b.price.toFixed(2)+(when?' · '+when:'');
      slot.title='EIA Europe Brent spot, '+(b.updated||'');
    });
  }

  // ---------- ticker: every item carries its own date; nothing is shown if its file is missing ----------
  if(file!=='compute-atlas.html' && window.fetch){
    var tk=document.getElementById('tk');
    if(!tk){ tk=document.createElement('div'); tk.className='tk'; tk.id='tk'; tk.setAttribute('aria-label','Latest figures'); nav.insertAdjacentElement('afterend',tk); }
    var J=function(u){ return fetch(u+'?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}); };
    var num=function(v){ return typeof v==='number'&&isFinite(v); };
    var dshort=function(s){ var d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s+'T00:00:00Z':s); return isNaN(d)?'':d.toLocaleDateString('en-US',{day:'numeric',month:'short',timeZone:'UTC'}); };
    var tshort=function(s){ var d=new Date(s); return isNaN(d)?'':d.toLocaleString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'UTC'})+' UTC'; };
    function item(label,val,chg,date,href){
      var el=document.createElement(href?'a':'span'); el.className='tk-i'; if(href){ el.href=href; el.style.textDecoration='none'; }
      var b=document.createElement('b'); b.textContent=label; el.appendChild(b);
      var v=document.createElement('span'); v.className='v'; v.textContent=val; el.appendChild(v);
      if(chg){ var c=document.createElement('span'); c.className=chg.cls; c.textContent=chg.text; el.appendChild(c); }
      if(date){ var d=document.createElement('span'); d.className='d'; d.textContent=date; el.appendChild(d); }
      return el;
    }
    function pct(p){ return num(p)?{cls:p<0?'dn':'up',text:(p>0?'+':p<0?'\u2212':'')+Math.abs(p).toFixed(2)+'%'}:null; }
    Promise.all([J('data/prices.json'),J('data/live.json'),J('data/chokepoints-live.json'),J('data/gas-storage.json'),J('data/news-feed.json'),J('data/osp.json'),J('data/free-prices.json')]).then(function(r){
      var P=r[0],L=r[1]||{},C=r[2],G=r[3],N=r[4],O=r[5],F=r[6]||{},items=[];
      function fresh(e){ if(!e||e.stale||!num(e.price)) return false; var t=Date.parse(e.as_of); return !isNaN(t)&&(Date.now()-t)<5*86400000; }
      var seen={}; (Array.isArray(L.regional)?L.regional:[]).concat((Array.isArray(F.quotes)?F.quotes:[]).filter(function(q){return q.group==='gulf'&&!q.monthly;})).sort(function(a,b){return String(b.as_of).localeCompare(String(a.as_of));}).forEach(function(e){ if(!fresh(e)||seen[e.code]) return; seen[e.code]=1; if(/T00:00:00Z$/.test(e.as_of)){ var bd=/bunker/i.test(e.label||''); items.push(item(String(e.label||e.code).toUpperCase(),'$'+e.price.toFixed(2)+(bd?'/t':''),null,dshort(e.as_of),'index.html#gulf')); return; } var bunker=/bunker/i.test(e.label||''); items.push(item(String(e.label||e.code).toUpperCase(),'$'+e.price.toFixed(2)+(bunker?'/t':''),null,tshort(e.as_of),'index.html#gulf')); });
      if(O&&Array.isArray(O.entries)){ O.entries.forEach(function(e){ if(!num(e.diff)) return; items.push(item(e.grade.toUpperCase()+' OSP',(e.diff>0?'+':'\u2212')+Math.abs(e.diff).toFixed(2),null,'vs '+(e.basis==='dubai'?'Dubai':'Oman/Dubai'),'index.html#gulf')); }); }
      (Array.isArray(F.quotes)?F.quotes:[]).forEach(function(q){ if(q.group!=='futures'||!fresh(q)) return; var cp=q.change_pct_computed; items.push(item(q.label.replace(', front month','').toUpperCase(),(q.code==='TTF_FUT'?'\u20ac':'$')+q.price.toFixed(2),pct(cp),tshort(q.as_of),'index.html')); });
      [['brent','BRENT live'],['wti','WTI live']].forEach(function(x){ var e=L[x[0]]; if(e&&!e.stale&&num(e.price)) items.push(item(x[1],'$'+e.price.toFixed(2),null,tshort(e.as_of),'index.html')); });
      var B=P&&P.benchmarks;
      if(B){ [['brent','BRENT EIA'],['wti','WTI EIA']].forEach(function(x){ var e=B[x[0]]; if(e&&num(e.price)) items.push(item(x[1],'$'+e.price.toFixed(2),pct(e.change_pct),dshort(e.updated),'index.html')); }); }
      if(C&&C.chokepoints){ [['hormuz','HORMUZ'],['bab_el_mandeb','BAB EL-MANDEB'],['suez','SUEZ'],['cape','CAPE']].forEach(function(x){
        var d=C.chokepoints[x[0]]; if(!d||!d.latest||!num(d.latest.n_total)) return;
        var pc=d.change_vs_year_earlier_pct_computed, chg=num(pc)?{cls:pc<0?'dn':'up',text:(pc>0?'+':pc<0?'\u2212':'')+Math.abs(pc).toFixed(0)+'% y/y'}:null;
        items.push(item(x[1]+' ships/day',String(d.latest.n_total),chg,dshort(d.latest.date),'index.html#corridor')); }); }
      var g=G&&G.eu; if(g&&num(g.full_pct)){ var dd=g.vs_year_earlier_pts_computed; items.push(item('EU GAS STORAGE',g.full_pct.toFixed(1)+'% full',num(dd)?{cls:dd<0?'dn':'up',text:(dd>0?'+':'\u2212')+Math.abs(dd).toFixed(1)+' pts y/y'}:null,dshort(g.gas_day),'natural-gas.html')); }
      var ni=(N&&Array.isArray(N.items))?N.items.filter(function(i){return i&&i.title&&i.url&&/^https?:/.test(i.url);}).slice(0,4):[];
      ni.forEach(function(i){ var a=item((i.source_name||'NEWS').toUpperCase(),i.title,null,null,i.url); a.target='_blank'; a.rel='noopener noreferrer'; items.push(a); });
      if(!items.length){ tk.style.display='none'; return; }
      var track=document.createElement('div'); track.className='tk-track';
      items.forEach(function(e){ track.appendChild(e); });
      items.forEach(function(e){ var c=e.cloneNode(true); c.setAttribute('aria-hidden','true'); track.appendChild(c); });
      tk.textContent=''; tk.appendChild(track);
      track.style.animationDuration=Math.max(40,items.length*9)+'s';
    });
  }
})();

/* analysis pages: reveal on scroll and reading progress (pages that have .ph) */
(function(){
  if(!document.querySelector('.ph'))return;
  var bar=document.createElement('div');bar.id='rdbar';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
  var t=false;function upd(){t=false;var h=document.documentElement.scrollHeight-innerHeight;bar.style.width=(h>0?Math.min(100,scrollY/h*100):0)+'%';}
  addEventListener('scroll',function(){if(!t){t=true;requestAnimationFrame(upd);}},{passive:true});upd();
  if(!('IntersectionObserver' in window)||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches))return;
  var items=[].slice.call(document.querySelectorAll('.main .sec,.main .stat-row'));if(!items.length)return;
  document.documentElement.classList.add('rv-on');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.06,rootMargin:'0px 0px -4% 0px'});
  items.forEach(function(x){io.observe(x);});
})();
