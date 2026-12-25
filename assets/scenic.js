/* Scenic opening: a plain full-screen looping video, the site header hidden until the first scroll,
   a veil that darkens the video as the page content rises over it.
   Scenic.mount(host,{video,poster}). Host is the element whose first child becomes the video stage.
   Self-contained (injects its own CSS) so any generated page can use it. */
(function(){
  'use strict';
  var css='.sc-host{position:relative}.sc-stage{position:sticky;top:0;width:100vw;margin-left:calc(50% - 50vw);height:100vh;height:100svh;overflow:hidden;background:#0a0d12;z-index:0}'+
  '.sc-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sc-veil{position:absolute;inset:0;background:#0a0d12;opacity:0;will-change:opacity}'+
  '.sc-host>*:not(.sc-stage){position:relative;z-index:2}.sc-host.sc-solo{height:100vh;height:100svh}'+
  '.sc-host.sc-solo:after{content:"";position:absolute;left:0;right:0;bottom:0;height:140px;background:linear-gradient(transparent,#0a0d12);z-index:3;pointer-events:none}'+
  '.sn{transition:transform .35s ease,opacity .35s ease}body.scenic-top .sn{transform:translateY(-110%);opacity:0;pointer-events:none}'+
  '.sc-credit{background:#0a0d12;margin:0;padding:6px 20px 10px;text-align:right;font:italic 12px/1.4 "Source Serif 4",Georgia,serif;color:#6f7d92}.sc-credit a{color:#8896ab}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  function mount(host,o){
    if(!host||!o||!o.video)return;
    var stage=document.createElement('div');stage.className='sc-stage';stage.setAttribute('aria-hidden','true');
    var v=document.createElement('video');v.className='sc-vid';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';if(o.poster)v.poster=o.poster;
    var s=document.createElement('source');s.src=o.video;s.type='video/mp4';v.appendChild(s);
    var veil=document.createElement('div');veil.className='sc-veil';stage.appendChild(v);stage.appendChild(veil);
    host.insertBefore(stage,host.firstChild);host.classList.add('sc-host');if(o.solo)host.classList.add('sc-solo');
    var rd=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,b=document.body;
    function fit(){host.style.marginTop='0px';var t=host.getBoundingClientRect().top+scrollY;host.style.marginTop=(-t)+'px';}
    function chk(){b.classList.toggle('scenic-top',scrollY<4);}
    fit();chk();addEventListener('scroll',chk,{passive:true});addEventListener('resize',fit);addEventListener('load',fit);
    if(!rd){var go=function(){var p=v.play();if(p&&p.catch)p.catch(function(){});};go();
      if('IntersectionObserver' in window)new IntersectionObserver(function(e){if(e[0].isIntersecting)go();else v.pause();},{threshold:.02}).observe(stage);}
    var tick=0;function upd(){tick=0;var r=host.getBoundingClientRect(),H=stage.offsetHeight||600;veil.style.opacity=(Math.max(0,Math.min(1,(-r.top)/(H*(o.solo?1:.6))))*(o.solo?.6:.97)).toFixed(3);}
    addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(upd);},{passive:true});upd();
  }
  window.Scenic={mount:mount};
})();
