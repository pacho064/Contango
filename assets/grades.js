/* Applies data/grades.json (current, dated, sourced status per crude grade) to the static grade cards. DOM built with createElement/textContent only. */
(function(){
 function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
 function rich(p,t){t.split('**').forEach(function(s,i){if(!s)return;if(i%2){var b=el('strong',null,s);p.appendChild(b);}else p.appendChild(document.createTextNode(s));});return p;}
 function link(t,u){var a=el('a',null,t);if(/^https?:\/\//.test(u)){a.href=u;a.target='_blank';a.rel='noopener noreferrer';}return a;}
 function money(v){return(v>=0?'+$':'\u2212$')+Math.abs(v).toFixed(2);}
 Promise.all([fetch('data/grades.json?_='+Date.now()).then(function(r){return r.json();}),fetch('data/osp.json?_='+Date.now()).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;})]).then(function(a){
  var G=a[0],O=a[1],H=G.header||{};
  var pl=document.querySelector('.ph-label'),ps=document.querySelector('.ph-sub'),pr=document.querySelector('.ph-src');
  if(pl&&H.label)pl.textContent=H.label;if(ps&&H.sub)ps.textContent=H.sub;if(pr&&H.src)pr.textContent=H.src;
  var age=Math.floor((Date.now()-Date.parse(G._updated))/864e5);
  if(age>40&&pl)pl.textContent+=' · reviewed '+age+' days ago, newer reports may exist';
  [].forEach.call(document.querySelectorAll('.gc'),function(card){
   var n=card.querySelector('.gc-name'),X=n&&G.grades[n.textContent.trim()];if(!X)return;
   if(X.spec){[].forEach.call(card.querySelectorAll('.gc-spec'),function(sp){var l=sp.querySelector('.gc-spec-label');if(l&&l.textContent.trim()!=='API gravity'&&l.textContent.trim()!=='Sulphur'){l.textContent=X.spec.label;sp.querySelector('.gc-spec-val').textContent=X.spec.v;sp.querySelector('.gc-spec-note').textContent=X.spec.n;}});}
   if(X.tagline){var tg=card.querySelector('.gc-tagline');if(tg)tg.textContent=X.tagline;}
   if(X.origin){var og=card.querySelector('.gc-origin');if(og)og.textContent=X.origin;}
   var osp=X.osp&&O&&(O.entries||[]).filter(function(e){return e.id===X.osp;})[0];
   if(X.body){var b=card.querySelector('.gc-body');if(b){b.textContent='';X.body.forEach(function(t){b.appendChild(rich(el('p'),t));});}}
   var st=card.querySelector('.gc-status');
   if(st&&X.status){st.className='gc-status s-'+X.status.state;var tx=st.querySelector('.status-text');tx.textContent='';tx.appendChild(document.createTextNode(X.status.text+' '));
    if(osp&&typeof osp.diff==='number'){var o=el('div','gc-osp');o.textContent='Latest monthly price: '+money(osp.diff)+' against the '+osp.basis_label+(typeof osp.prior_diff==='number'?' (was '+money(osp.prior_diff)+')':'')+'. ';o.appendChild(link(osp.source_name,osp.source_url));o.appendChild(document.createTextNode(', '+osp.reported));tx.appendChild(o);}
    var s=el('div','gc-src');s.appendChild(link(X.status.src,X.status.url));s.appendChild(document.createTextNode(' · '+X.status.d));tx.appendChild(s);}
  });
 }).catch(function(){var pl=document.querySelector('.ph-label');if(pl)pl.textContent+=' · current status did not load';});
})();
