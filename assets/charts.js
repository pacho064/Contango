/* Contango charts: small dependency-free SVG charts (works offline, no CDN).
   ContangoCharts.line(el, opts)   time series with optional range band, hover readout
   ContangoCharts.hbars(el, opts)  ranked horizontal bars
   All text is set with textContent; values come from our own JSON files. */
(function(){
  'use strict';
  var NS='http://www.w3.org/2000/svg';
  function S(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
  function css(name,fallback){var v=getComputedStyle(document.documentElement).getPropertyValue(name).trim();return v||fallback;}
  function ok(v){return typeof v==='number'&&isFinite(v);}
  function niceStep(range,n){var raw=range/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;return(f<1.5?1:f<3?2:f<7?5:10)*p;}
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function fmtDate(t,withYear){var d=new Date(t);return d.getUTCDate()+' '+MON[d.getUTCMonth()]+(withYear?' '+d.getUTCFullYear():'');}

  var TH=[[0,[10,8,24]],[.2,[59,15,111]],[.4,[165,28,80]],[.6,[232,84,26]],[.8,[249,178,28]],[1,[255,243,166]]];
  function thermal(t){t=Math.max(0,Math.min(1,t));for(var i=1;i<TH.length;i++){if(t<=TH[i][0]){var a=TH[i-1],b=TH[i],u=(t-a[0])/(b[0]-a[0]);return 'rgb('+[0,1,2].map(function(k){return Math.round(a[1][k]+(b[1][k]-a[1][k])*u);}).join(',')+')';}}return 'rgb(255,243,166)';}
  var gid=0;
  function line(host,o){
    host.textContent='';host.style.height='auto';
    var wrap=document.createElement('div');wrap.style.position='relative';host.appendChild(wrap);
    var tip=document.createElement('div');tip.className='cc-tip';wrap.appendChild(tip);
    var st={zoom:null,iso:null},uid='ccg'+(++gid);
    var rs=document.createElement('button');rs.type='button';rs.className='cc-reset';rs.textContent='Reset zoom';rs.style.display='none';wrap.appendChild(rs);
    var hint=document.createElement('div');hint.className='cc-hint';hint.textContent='Drag across the chart to zoom. Click a value tag to isolate that line.';wrap.appendChild(hint);
    rs.addEventListener('click',function(){st.zoom=null;draw();});

    function draw(){
      var old=wrap.querySelector('svg');if(old)wrap.removeChild(old);
      var W=Math.max(280,Math.round(host.clientWidth||600)),H=o.height||260,m={l:46,r:o.pills===false?14:58,t:12,b:26};
      var ink=css('--ink','#111'),ink3=css('--ink-3','#777'),grid=css('--border','#ddd'),bg=css('--bg','#fff');
      var svg=S('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',role:'img','aria-label':o.label||'chart'},null);
      svg.style.display='block';wrap.insertBefore(svg,tip);
      var Z=st.zoom,inZ=function(p){return !Z||(p.x>=Z[0]&&p.x<=Z[1]);};
      var vis=o.series.filter(function(s){return !st.iso||s.name===st.iso;});
      var xs=[],ys=[];
      vis.forEach(function(s){s.points.forEach(function(p){if(ok(p.y)&&inZ(p)){xs.push(p.x);ys.push(p.y);}});});
      if(o.band&&!st.iso){o.band.forEach(function(p){if(ok(p.lo)&&ok(p.hi)&&inZ(p)){xs.push(p.x);ys.push(p.lo,p.hi);}});}
      if(!xs.length){var t=S('text',{x:W/2,y:H/2,'text-anchor':'middle',fill:ink3},svg);t.textContent='No data';return;}
      var x0=Z?Z[0]:Math.min.apply(null,xs),x1=Z?Z[1]:Math.max.apply(null,xs);
      var y0=ok(o.yMin)&&!Z&&!st.iso?o.yMin:Math.min.apply(null,ys),y1=ok(o.yMax)&&!Z&&!st.iso?o.yMax:Math.max.apply(null,ys);
      var pad=(y1-y0||1)*.08;if(!(ok(o.yMin)&&!Z&&!st.iso))y0-=pad;if(!(ok(o.yMax)&&!Z&&!st.iso))y1+=pad;
      var step=niceStep(y1-y0,4);y0=Math.floor(y0/step)*step;y1=Math.ceil(y1/step)*step;
      var X=function(x){return m.l+(x-x0)/((x1-x0)||1)*(W-m.l-m.r);};
      var Y=function(y){return H-m.b-(y-y0)/((y1-y0)||1)*(H-m.t-m.b);};
      var defs=S('defs',{},svg);var cp=S('clipPath',{id:uid+'c'},defs);S('rect',{x:m.l,y:m.t-4,width:W-m.l-m.r,height:H-m.t-m.b+8},cp);
      for(var v=y0;v<=y1+1e-9;v+=step){
        S('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),stroke:grid,'stroke-width':1,'stroke-opacity':v===y0?.9:.55,'stroke-dasharray':v===y0?'none':'2 4'},svg);
        var tl=S('text',{x:m.l-6,y:Y(v)+3,'text-anchor':'end','font-size':10,fill:ink3,'font-family':css('--mono','monospace')},svg);
        tl.textContent=(o.yFormat?o.yFormat(v):String(Math.round(v*100)/100));
      }
      var span=(x1-x0)/86400000,dstep=span>500?91:span>200?61:span>90?30:span>40?14:span>14?7:2;
      var d=new Date(x0);d.setUTCHours(0,0,0,0);
      if(span>90){d.setUTCDate(1);if(d.getTime()<x0)d.setUTCMonth(d.getUTCMonth()+1);}
      var last=-1e9;
      for(var t=d.getTime();t<=x1;){
        var px=X(t);
        if(px-last>58){
          S('line',{x1:px,x2:px,y1:H-m.b,y2:H-m.b+4,stroke:ink3},svg);
          var xt=S('text',{x:px,y:H-8,'text-anchor':'middle','font-size':10,fill:ink3,'font-family':css('--mono','monospace')},svg);
          xt.textContent=o.xFormat?o.xFormat(t):span>200?MON[new Date(t).getUTCMonth()]+' '+String(new Date(t).getUTCFullYear()).slice(2):fmtDate(t);
          last=px;
        }
        if(span>90){var nd=new Date(t);nd.setUTCMonth(nd.getUTCMonth()+(span>500?3:span>200?2:1));t=nd.getTime();}else t+=dstep*86400000;
      }
      (o.marks||[]).forEach(function(mk){if(mk.x<x0||mk.x>x1)return;S('line',{x1:X(mk.x),x2:X(mk.x),y1:m.t,y2:H-m.b,stroke:css('--red','#b33000'),'stroke-width':1,'stroke-dasharray':'4 4','stroke-opacity':.6},svg);var ml=S('text',{x:X(mk.x)+4,y:m.t+10,'font-size':10,fill:css('--red','#b33000'),'font-family':css('--mono','monospace')},svg);ml.textContent=mk.label;});
      var g=S('g',{'clip-path':'url(#'+uid+'c)'},svg);
      if(o.band&&o.band.length>1&&!st.iso){
        var top=[],bot=[];
        o.band.forEach(function(p){if(ok(p.lo)&&ok(p.hi)){top.push(X(p.x).toFixed(1)+','+Y(p.hi).toFixed(1));bot.unshift(X(p.x).toFixed(1)+','+Y(p.lo).toFixed(1));}});
        if(top.length>1)S('polygon',{points:top.concat(bot).join(' '),fill:css('--ink-4','#999'),'fill-opacity':.22,stroke:'none'},g);
      }
      vis.forEach(function(s,si){
        var pts=s.points.filter(function(p){return ok(p.y);});
        if(pts.length<2)return;
        var dstr=pts.map(function(p,i){return(i?'L':'M')+X(p.x).toFixed(1)+','+Y(p.y).toFixed(1);}).join(' ');
        if(s.area||(s.area!==false&&vis.length===1)||(st.iso&&vis.length===1)){
          var gr=S('linearGradient',{id:uid+'a'+si,x1:0,y1:0,x2:0,y2:1},defs);S('stop',{offset:'0%','stop-color':s.color,'stop-opacity':.28},gr);S('stop',{offset:'100%','stop-color':s.color,'stop-opacity':0},gr);
          S('path',{d:dstr+' L'+X(pts[pts.length-1].x).toFixed(1)+','+Y(y0)+' L'+X(pts[0].x).toFixed(1)+','+Y(y0)+' Z',fill:'url(#'+uid+'a'+si+')'},g);
        }
        if(s.dots){pts.forEach(function(p){S('circle',{cx:X(p.x).toFixed(1),cy:Y(p.y).toFixed(1),r:3.2,fill:p.color||s.color},g);});}
        var ln=S('path',{d:dstr,fill:'none',stroke:s.color,'stroke-width':s.width||2,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':s.dash||'none',class:'cc-line'},g);ln.style.filter='drop-shadow(0 0 5px '+s.color+')';
        if(!window.matchMedia||!matchMedia('(prefers-reduced-motion: reduce)').matches){try{var L=ln.getTotalLength();if(!st.drawn){ln.style.strokeDasharray=s.dash?s.dash:L+' '+L;if(!s.dash){ln.style.strokeDashoffset=L;ln.getBoundingClientRect();ln.style.transition='stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)';ln.style.strokeDashoffset=0;}}}catch(e){}}
      });
      st.drawn=true;
      // value tags at the line ends: click to isolate
      if(o.pills!==false)vis.forEach(function(s){
        var pts=s.points.filter(function(p){return ok(p.y)&&inZ(p);});if(!pts.length)return;var lp=pts[pts.length-1];
        var txt=(o.yFormat?o.yFormat(lp.y):String(lp.y));var w=Math.max(34,txt.length*6.4+10),yy=Math.max(m.t+7,Math.min(H-m.b-7,Y(lp.y)));
        var gg=S('g',{style:'cursor:pointer'},svg);var halo=S('circle',{cx:X(lp.x),cy:Y(lp.y),r:3.5,fill:s.color,class:'cc-halo'},svg);S('circle',{cx:X(lp.x),cy:Y(lp.y),r:3.5,fill:s.color},svg);
        S('rect',{x:W-m.r+4,y:yy-8,width:w,height:16,rx:8,fill:s.color,'fill-opacity':st.iso===s.name?1:.92},gg);
        var tx=S('text',{x:W-m.r+4+w/2,y:yy+3.5,'text-anchor':'middle','font-size':10,'font-weight':600,fill:'#fff','font-family':css('--mono','monospace')},gg);tx.textContent=txt;
        var ti=S('title',{},gg);ti.textContent=(st.iso===s.name?'Show all lines':'Isolate '+s.name);
        gg.addEventListener('click',function(){st.iso=st.iso===s.name?null:s.name;draw();});
      });
      // hover + brush
      var cross=S('line',{y1:m.t,y2:H-m.b,stroke:ink3,'stroke-width':1,'stroke-dasharray':'3 3',visibility:'hidden'},svg);
      var dots=vis.map(function(s){return S('circle',{r:3.8,fill:s.color,stroke:bg,'stroke-width':1.5,visibility:'hidden'},svg);});
      var sel=S('rect',{y:m.t,height:H-m.t-m.b,fill:css('--navy','#1d4480'),'fill-opacity':.14,stroke:css('--navy','#1d4480'),'stroke-opacity':.5,visibility:'hidden'},svg);
      var ov=S('rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,fill:'transparent',style:'cursor:crosshair'},svg);
      var drag=null;
      function px2x(clientX){var r=svg.getBoundingClientRect(),px=(clientX-r.left)*(W/r.width);return {px:px,x:x0+(px-m.l)/(W-m.l-m.r)*(x1-x0),r:r};}
      function move(ev){
        var q=px2x(ev.clientX),r=q.r,xv=q.x;
        if(drag){var a=Math.max(m.l,Math.min(drag.px,q.px)),bb=Math.min(W-m.r,Math.max(drag.px,q.px));sel.setAttribute('x',a);sel.setAttribute('width',bb-a);sel.setAttribute('visibility','visible');return;}
        var ref=vis[0],best=null,bd=1e18;
        ref.points.forEach(function(p){if(!ok(p.y))return;var dd=Math.abs(p.x-xv);if(dd<bd){bd=dd;best=p;}});
        if(!best)return;
        cross.setAttribute('x1',X(best.x));cross.setAttribute('x2',X(best.x));cross.setAttribute('visibility','visible');
        var rows=[o.xFormat?o.xFormat(best.x,true):fmtDate(best.x,true)];
        vis.forEach(function(s,i){
          var qq=null,qd=1e18;s.points.forEach(function(p){if(!ok(p.y))return;var dd=Math.abs(p.x-best.x);if(dd<qd){qd=dd;qq=p;}});
          if(qq&&qd<=(o.matchWithin||5*86400000)){dots[i].setAttribute('cx',X(qq.x));dots[i].setAttribute('cy',Y(qq.y));dots[i].setAttribute('visibility','visible');rows.push({c:s.color,t:s.name+': '+(o.yFormat?o.yFormat(qq.y):qq.y)});}
          else dots[i].setAttribute('visibility','hidden');
        });
        if(o.delta){var f=ref.points.filter(function(p){return ok(p.y)&&inZ(p);})[0];if(f&&ok(best.y)&&f.y){var ch=(best.y/f.y-1)*100;rows.push({c:'transparent',t:(ch>=0?'+':'')+ch.toFixed(1)+'% since '+fmtDate(f.x,true)+' (computed)'});}}
        if(o.band&&!st.iso){var bp=null,bdd=1e18;o.band.forEach(function(p){var dd=Math.abs(p.x-best.x);if(ok(p.lo)&&dd<bdd){bdd=dd;bp=p;}});if(bp&&bdd<=5*86400000)rows.push({c:ink3,t:(o.bandName||'Range')+': '+(o.yFormat?o.yFormat(bp.lo):bp.lo)+' to '+(o.yFormat?o.yFormat(bp.hi):bp.hi)});}
        tip.textContent='';
        rows.forEach(function(r2,i){var l=document.createElement('div');if(i===0){l.textContent=r2;l.style.fontWeight='500';}else{var sw=document.createElement('i');sw.style.background=r2.c;l.appendChild(sw);l.appendChild(document.createTextNode(r2.t));}tip.appendChild(l);});
        tip.style.display='block';
        var left=(X(best.x)/W)*r.width,tw=tip.offsetWidth;
        tip.style.left=Math.max(0,Math.min(r.width-tw,left-tw/2))+'px';tip.style.top='6px';
      }
      function leave(){if(drag)return;cross.setAttribute('visibility','hidden');dots.forEach(function(d2){d2.setAttribute('visibility','hidden');});tip.style.display='none';}
      ov.addEventListener('mousedown',function(ev){drag=px2x(ev.clientX);ev.preventDefault();});
      window.addEventListener('mouseup',function up(ev){if(!drag)return;var q=px2x(ev.clientX),a=Math.min(drag.x,q.x),b2=Math.max(drag.x,q.x),wpx=Math.abs(q.px-drag.px);drag=null;sel.setAttribute('visibility','hidden');window.removeEventListener('mouseup',up);if(wpx>14&&(b2-a)>3*86400000){st.zoom=[a,b2];tip.style.display='none';draw();}});
      ov.addEventListener('dblclick',function(){if(st.zoom){st.zoom=null;draw();}});
      ov.addEventListener('mousemove',move);ov.addEventListener('touchmove',function(e){if(e.touches[0])move(e.touches[0]);},{passive:true});
      ov.addEventListener('mouseleave',leave);ov.addEventListener('touchend',leave);
      rs.style.display=(st.zoom||st.iso)?'block':'none';rs.textContent=st.iso&&!st.zoom?'Show all lines':'Reset view';
      rs.onclick=function(){st.zoom=null;st.iso=null;draw();};
      hint.style.display=(st.zoom||st.iso)?'none':'';
    }
    draw();
    var tm;
    if(window.ResizeObserver){new ResizeObserver(function(){clearTimeout(tm);tm=setTimeout(draw,60);}).observe(host);}
    else window.addEventListener('resize',function(){clearTimeout(tm);tm=setTimeout(draw,100);});
    new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    return {redraw:draw,reset:function(){st.zoom=null;st.iso=null;draw();}};
  }


  /* columns: vertical bars. o.items=[{label,value,color,note,est}], o.series2=[{label,value}] optional overlay (outlined) */
  function columns(host,o){
    host.textContent='';host.style.height='auto';
    var wrap=document.createElement('div');wrap.style.position='relative';host.appendChild(wrap);
    var tip=document.createElement('div');tip.className='cc-tip';wrap.appendChild(tip);
    function draw(){
      var old=wrap.querySelector('svg');if(old)wrap.removeChild(old);
      var W=Math.max(260,Math.round(host.clientWidth||600)),H=o.height||220,m={l:42,r:10,t:10,b:o.rot?44:(o.items.some(function(i){return i.sub;})?38:26)};
      var ink3=o.ink3||css('--ink-3','#777'),grid=o.grid||css('--border','#ddd');
      var svg=S('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',role:'img','aria-label':o.label||'chart'},null);svg.style.display='block';wrap.insertBefore(svg,tip);
      var all=o.items.map(function(i){return i.value;}).filter(ok).concat((o.items2||[]).map(function(i){return i.value;}).filter(ok));
      var y0=ok(o.yMin)?o.yMin:Math.min(0,Math.min.apply(null,all)),y1=ok(o.yMax)?o.yMax:Math.max.apply(null,all);
      var step=niceStep(y1-y0,4);if(!ok(o.yMax))y1=Math.ceil(y1/step)*step;if(!ok(o.yMin))y0=Math.floor(y0/step)*step;
      var Y=function(v){return H-m.b-(v-y0)/((y1-y0)||1)*(H-m.t-m.b);};
      for(var v=y0;v<=y1+1e-9;v+=step){S('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),stroke:grid,'stroke-opacity':v===y0?.9:.55,'stroke-dasharray':v===y0?'none':'2 4'},svg);var tl=S('text',{x:m.l-6,y:Y(v)+3,'text-anchor':'end','font-size':10,fill:ink3,'font-family':css('--mono','monospace')},svg);tl.textContent=o.yFormat?o.yFormat(v):String(v);}
      var n=o.items.length,bw=(W-m.l-m.r)/n,zero=Y(0),defs=S('defs',{},svg),bars=[],uid='cb'+(++gid);
      var hi=S('rect',{y:m.t,height:H-m.t-m.b,fill:o.hiFill||css('--ink-4','#999'),'fill-opacity':.12,visibility:'hidden'},svg);
      o.items.forEach(function(it,i){
        var g2=!!o.items2,cx=m.l+bw*(i+.5),w=g2?Math.min(30,bw*.36):Math.min(46,bw*.62),narrow=bw<30;
        if(it.sub){var sb=S('text',{x:cx,y:H-6,'text-anchor':'middle','font-size':9,fill:ink3,'fill-opacity':.7,'font-family':css('--mono','monospace')},svg);sb.textContent=(narrow&&i%2)||bw<it.sub.length*5.4?'':it.sub;}
        var lab=S('text',{x:cx,y:H-(o.rot?m.b-14:(it.sub?20:8)),'text-anchor':o.rot?'end':'middle','font-size':10,fill:ink3,'font-family':css('--mono','monospace')},svg);lab.textContent=(narrow&&i%2)?'':it.label;if(o.rot)lab.setAttribute('transform','rotate(-40 '+cx+' '+(H-m.b+14)+')');
        function bar(item,outl){if(!item||!ok(item.value))return;var top=Y(item.value),bx=g2?(outl?cx+1.5:cx-w-1.5):cx-w/2,col=outl?(item.color||'#4a7c6f'):(o.heat?thermal(Math.max(0,item.value)/(o.heatMax||y1)*.85+.1):(item.color||'#1d4480')),fillv=col;
          if(!outl&&!item.est){var gid2=uid+'b'+i+(outl?'o':'');var lg=S('linearGradient',{id:gid2,x1:0,y1:0,x2:0,y2:1},defs);S('stop',{offset:'0%','stop-color':col,'stop-opacity':1},lg);S('stop',{offset:'100%','stop-color':col,'stop-opacity':.62},lg);fillv='url(#'+gid2+')';}
          var hh=Math.max(1.5,Math.abs(zero-top)),r=S('rect',{x:bx,width:w,y:Math.min(top,zero),height:hh,rx:Math.min(4,w/3,hh/2),fill:fillv,'fill-opacity':outl?.35:(item.est?.5:1),stroke:outl||item.est?col:'none','stroke-dasharray':item.est&&!outl?'3 2':'none','stroke-width':1.5,class:'cc-bar'},svg);r.style.animationDelay=(i*45)+'ms';if(!outl)bars.push({el:r,col:col,i:i});
          if(!o.noValue&&!narrow){var vt=S('text',{x:bx+w/2,y:top-5,'text-anchor':'middle','font-size':9.5,fill:ink3,'font-family':css('--mono','monospace'),class:'cc-val'},svg);vt.style.animationDelay=(i*45+250)+'ms';vt.textContent=o.yFormat?o.yFormat(item.value).replace(/^\+?\$?/,function(m2){return m2;}):item.value;if(item.value<0)vt.setAttribute('y',top+12);}}
        bar(o.items2&&o.items2[i],true);bar(it,false);
        var ov=S('rect',{x:m.l+bw*i,width:bw,y:m.t,height:H-m.t-m.b,fill:'transparent'},svg);
        ov.addEventListener('mouseenter',function(){hi.setAttribute('x',m.l+bw*i);hi.setAttribute('width',bw);hi.setAttribute('visibility','visible');bars.forEach(function(b){b.el.style.opacity=b.i===i?1:.4;b.el.style.filter=b.i===i?'drop-shadow(0 0 7px '+b.col+')':'none';});tip.textContent='';
          var r0=document.createElement('div');r0.textContent=it.full||it.label;r0.style.fontWeight='500';tip.appendChild(r0);
          [[o.name||'Value',it],[o.name2,o.items2&&o.items2[i]]].forEach(function(p){if(!p[1]||!ok(p[1].value))return;var l=document.createElement('div');l.textContent=p[0]+': '+(o.tipFormat||o.yFormat||String)(p[1].value)+(p[1].est?' (estimate)':'');tip.appendChild(l);});
          if(it.note){var nn=document.createElement('div');nn.textContent=it.note;nn.style.fontStyle='italic';tip.appendChild(nn);}
          tip.style.display='block';var cxp=(cx/W)*svg.getBoundingClientRect().width,tw=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(svg.getBoundingClientRect().width-tw,cxp-tw/2))+'px';tip.style.top='4px';});
        ov.addEventListener('mouseleave',function(){hi.setAttribute('visibility','hidden');bars.forEach(function(b){b.el.style.opacity='';b.el.style.filter='';});tip.style.display='none';});
      });
    }
    draw();var tm;if(window.ResizeObserver)new ResizeObserver(function(){clearTimeout(tm);tm=setTimeout(draw,60);}).observe(host);
    new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  }
  function hbars(host,o){
    host.textContent='';
    var max=o.max||Math.max.apply(null,o.items.map(function(i){return ok(i.value)?i.value:0;}).concat([1]));
    o.items.forEach(function(it){
      var row=document.createElement('div');row.className='hb-row';row.style.setProperty('--d',(host.children.length*50)+'ms');
      var l=document.createElement('div');l.className='hb-l';l.textContent=it.label;if(it.sub){var s=document.createElement('small');s.textContent=it.sub;l.appendChild(s);}
      var bar=document.createElement('div');bar.className='hb-bar';
      var f=document.createElement('i');var wv=(ok(it.value)?Math.max(0,Math.min(100,it.value/max*100)):0);f.style.width=wv+'%';if(o.heat&&ok(it.value))f.style.background=thermal(Math.min(1,Math.abs(it.value)/(o.heatMax||max)));else if(it.color)f.style.background=it.color;bar.appendChild(f);if(it.tip){row.title=it.tip;}if(o.onClick){row.style.cursor='pointer';row.addEventListener('click',function(){o.onClick(it);});}
      var v=document.createElement('div');v.className='hb-v';v.textContent=ok(it.value)?(o.format?o.format(it.value):String(it.value)):'n/a';
      row.appendChild(l);row.appendChild(bar);row.appendChild(v);host.appendChild(row);
    });
  }

  window.ContangoCharts={line:line,hbars:hbars,columns:columns,thermal:thermal};
})();
