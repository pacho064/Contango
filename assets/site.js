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

  // Brent in the nav: the EIA spot value with its own date (never presented as live)
  var slot=document.getElementById('sn-brent');
  if(slot && window.fetch){
    fetch('data/prices.json?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(p){
      var b=p&&p.benchmarks&&p.benchmarks.brent; if(!b||typeof b.price!=='number') return;
      var d=new Date(String(b.updated)+'T00:00:00Z'), when=isNaN(d)?'':d.toLocaleDateString('en-US',{day:'numeric',month:'short',timeZone:'UTC'});
      slot.textContent='Brent $'+b.price.toFixed(2)+(when?' · '+when:'');
      slot.title='EIA Europe Brent spot, '+(b.updated||'');
    }).catch(function(){});
  }
})();
