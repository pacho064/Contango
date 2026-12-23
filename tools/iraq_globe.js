/* Iraq globe: Mapbox GL globe (satellite flyover hero + routes atlas), same look as the gas atlas.
   Routes are schematic lanes, never surveyed pipeline or vessel tracks. Falls back silently to the canvas FlowMap. */
(function(){
"use strict";
var TOKEN="pk.eyJ1IjoicGFydGg3MyIsImEiOiJjbXhuZnJjcGQwMXpzMzBvazhlcnUzM2t5In0.A9xmxi3d1BucxJ1IlONhrQ"; // public token (pk.), URL-restrict it in the Mapbox account
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var STY={dark:"mapbox://styles/mapbox/dark-v11",sat:"mapbox://styles/mapbox/satellite-streets-v12",ter:"mapbox://styles/mapbox/outdoors-v12"};
var INK="#e8eef6";
// place name -> [lon,lat]
var PL={abot:[48.81,29.68],bsr:[47.8,30.5],hzm:[56.3,26.55],kir:[44.39,35.47],erb:[44.01,36.19],cey:[35.93,36.88],had:[42.38,34.12],ban:[35.95,35.18],bag:[44.4,33.3],ind:[69.8,22.4],chn:[121.9,29.9],kor:[129.0,35.1]};
// schematic lanes, lon/lat waypoints
var LN={
 hz:[[PL.abot,[49.9,28.9],[51.6,27.8],[54.0,26.7],PL.hzm]],
 hzo:[[PL.hzm,[58.6,25.6],[62,23.8],PL.ind],[PL.hzm,[58.6,25.6],[63,22.5],[70,14],[77,7.2],[83,5.5],[92,5.6],[98,4.8],[101.5,2.6],[104,1.3],[109,4.5],[113,10],[118,17],[121,23.5],PL.chn],[[121,23.5],[124,30],PL.kor]],
 kc:[[PL.kir,[43.2,36.1],[41.6,36.8],[39.5,37.1],[37.4,37.0],PL.cey]],
 krg:[[PL.erb,[42.6,37.05],[40.8,37.2],[38.6,37.15],[36.8,37.0],PL.cey]],
 tr:[[PL.bsr,[46.2,31.9],PL.bag,[44.2,34.4],PL.kir]],
 bb:[[PL.bsr,[45.2,32.4],[43.6,33.4],PL.had,[40.2,34.4],[38,34.8],PL.ban]],
 hf:[[PL.bsr,[44.9,32.5],[43.7,33.4],PL.had]]
};
var PTS=[["Basra Oil Terminal",PL.abot,"#e4513f",1],["Basra",PL.bsr,"#e8eef6",0],["Hormuz",PL.hzm,"#e4513f",1],["Kirkuk",PL.kir,"#3fb8af",0],["Erbil",PL.erb,"#3fb8af",0],["Ceyhan",PL.cey,"#3fb8af",1],["Haditha",PL.had,"#6fa8e6",0],["Baniyas",PL.ban,"#6fa8e6",0]];
function lenOf(l){var s=0,c=[0];for(var i=1;i<l.length;i++){s+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);c.push(s);}return{l:l,c:c,s:s};}
function at(p,f){var d=f*p.s,i=1;while(i<p.c.length-1&&p.c[i]<d)i++;var t=(d-p.c[i-1])/Math.max(1e-9,p.c[i]-p.c[i-1]),a=p.l[i-1],b=p.l[i];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
// Chaikin smoothing so lanes read as curves on the globe
function smooth(l,n){for(var k=0;k<n;k++){var o=[l[0]];for(var i=0;i<l.length-1;i++){var a=l[i],b=l[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}o.push(l[l.length-1]);l=o;}return l;}
function sq(c,d,h,col){return{type:"Feature",properties:{h:h,c:col},geometry:{type:"Polygon",coordinates:[[[c[0]-d,c[1]-d],[c[0]+d,c[1]-d],[c[0]+d,c[1]+d],[c[0]-d,c[1]+d],[c[0]-d,c[1]-d]]]}};}

function make(el,o){
  if(!window.mapboxgl||!el)return null;
  var R=o.routes,ST={style:o.style||"sat",sel:null,run:true},map,ships=[],self={},t0=performance.now(),raf=0,tour=0,tourT=0,idle=0;
  var lanes=[];
  R.forEach(function(r){(LN[r.id]||[]).forEach(function(l){lanes.push({id:r.id,col:r.col,w:1.4+Math.sqrt(r.mb)*1.5,planned:r.kind==="planned",mb:r.mb,p:lenOf(smooth(l,3))});});});
  (o.onward?LN.hzo:[]).forEach(function(l){lanes.push({id:"hz",col:"#e4513f",w:1.2,planned:false,mb:.8,onward:true,p:lenOf(smooth(l,3))});});
  lanes.forEach(function(L){var n=L.planned?0:Math.max(1,Math.round(L.mb*(L.onward?1.6:2.4)));for(var i=0;i<n;i++)ships.push({L:L,off:i/n,sp:(L.onward?.018:.03)/(1+L.p.s/60)*(L.id==="tr"?.7:1)});});
  try{mapboxgl.accessToken=TOKEN;map=new mapboxgl.Map({container:el,style:STY[ST.style],projection:"globe",center:o.center||[48,30],zoom:o.zoom||4.2,pitch:o.pitch||40,bearing:o.bearing||0,interactive:!!o.interactive,attributionControl:!!o.interactive,fadeDuration:0});if(o.pad)map.setPadding(o.pad);}catch(e){return null;}
  if(o.interactive){map.addControl(new mapboxgl.NavigationControl({showCompass:true,visualizePitch:true}),"bottom-right");map.addControl(new mapboxgl.FullscreenControl(),"bottom-right");map.scrollZoom.disable();map.on("click",function(){map.scrollZoom.enable();});}
  function lineFC(){return{type:"FeatureCollection",features:lanes.map(function(L,i){return{type:"Feature",properties:{id:L.id,col:L.col,w:L.w,pl:L.planned?1:0,on:L.onward?1:0},geometry:{type:"LineString",coordinates:L.p.l}};})};}
  function shipFC(t){return{type:"FeatureCollection",features:ships.map(function(s){var f=((t*s.sp)+s.off)%1;return{type:"Feature",properties:{id:s.L.id,col:s.L.col},geometry:{type:"Point",coordinates:at(s.L.p,f)}};})};}
  function opAx(op){return["case",["==",ST.sel===null?"":ST.sel,""],op,["==",["get","id"],ST.sel||""],op,.1];}
  function addAll(){
    var sat=ST.style!=="dark";
    try{map.setFog({color:"rgb(14,20,32)","high-color":"rgb(36,64,112)","horizon-blend":.06,"space-color":"rgb(5,7,11)","star-intensity":.35});}catch(e){}
    if(sat){try{if(!map.getSource("dem"))map.addSource("dem",{type:"raster-dem",url:"mapbox://mapbox.mapbox-terrain-dem-v1",tileSize:512,maxzoom:14});map.setTerrain({source:"dem",exaggeration:1.5});}catch(e){}}
    // Iraq highlight
    map.addSource("cb",{type:"vector",url:"mapbox://mapbox.country-boundaries-v1"});
    map.addLayer({id:"iq-fill",type:"fill",source:"cb","source-layer":"country_boundaries",filter:["==",["get","iso_3166_1"],"IQ"],paint:{"fill-color":"#3fb8af","fill-opacity":sat?.1:.16}});
    map.addLayer({id:"iq-line",type:"line",source:"cb","source-layer":"country_boundaries",filter:["==",["get","iso_3166_1"],"IQ"],paint:{"line-color":"#7fe0d6","line-width":1.4,"line-opacity":.85}});
    map.addSource("lanes",{type:"geojson",data:lineFC()});
    map.addLayer({id:"iq-glow",type:"line",source:"lanes",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":["get","col"],"line-width":["+",["get","w"],7],"line-blur":6,"line-opacity":opAx(.28)}});
    map.addLayer({id:"iq-lane",type:"line",source:"lanes",filter:["==",["get","pl"],0],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":["get","col"],"line-width":["get","w"],"line-opacity":opAx(.95)}});
    map.addLayer({id:"iq-plan",type:"line",source:"lanes",filter:["==",["get","pl"],1],layout:{"line-cap":"butt"},paint:{"line-color":["get","col"],"line-width":["get","w"],"line-dasharray":[1.6,1.6],"line-opacity":opAx(.9)}});
    // 3D columns: size scales with million b/d at the origin
    var cols=[];R.forEach(function(r){if(r.kind==="planned")return;var c=r.id==="hz"?PL.abot:r.id==="kc"?PL.kir:r.id==="krg"?PL.erb:null;if(c)cols.push(sq(c,r.id==="hz"?.1:.06,Math.max(8000,r.mb*95000),r.col));});
    map.addSource("cols",{type:"geojson",data:{type:"FeatureCollection",features:cols}});
    map.addLayer({id:"iq-col",type:"fill-extrusion",source:"cols",maxzoom:9,paint:{"fill-extrusion-height":["get","h"],"fill-extrusion-color":["get","c"],"fill-extrusion-opacity":.85,"fill-extrusion-vertical-gradient":true}});
    map.addSource("ships",{type:"geojson",data:shipFC(0)});
    map.addLayer({id:"iq-ship-g",type:"circle",source:"ships",paint:{"circle-radius":["interpolate",["linear"],["zoom"],1,3,6,8,10,14],"circle-color":["get","col"],"circle-blur":1,"circle-opacity":.55,"circle-pitch-alignment":"map"}});
    map.addLayer({id:"iq-ship",type:"circle",source:"ships",paint:{"circle-radius":["interpolate",["linear"],["zoom"],1,1.4,6,3.2,10,5.5],"circle-color":"#fff","circle-stroke-color":["get","col"],"circle-stroke-width":1.2,"circle-pitch-alignment":"map"}});
    map.addSource("pts",{type:"geojson",data:{type:"FeatureCollection",features:PTS.map(function(p){return{type:"Feature",properties:{n:p[0],c:p[2],k:p[3]},geometry:{type:"Point",coordinates:p[1]}};})}});
    map.addLayer({id:"iq-pt",type:"circle",source:"pts",paint:{"circle-radius":["case",["==",["get","k"],1],6,4],"circle-color":"#0a0d12","circle-stroke-color":["get","c"],"circle-stroke-width":2.2}});
    map.addLayer({id:"iq-pt-l",type:"symbol",source:"pts",layout:{"text-field":["get","n"],"text-size":["interpolate",["linear"],["zoom"],2,10,7,13],"text-offset":[0,1.2],"text-anchor":"top","text-font":["DIN Pro Medium","Arial Unicode MS Regular"],"text-allow-overlap":false},paint:{"text-color":INK,"text-halo-color":"#0a0d12","text-halo-width":1.5}});
  }
  function paintSel(){if(!map.getLayer("iq-lane"))return;["iq-glow","iq-lane","iq-plan"].forEach(function(id){map.setPaintProperty(id,"line-opacity",opAx(id==="iq-glow"?.28:.95));});}
  map.on("style.load",addAll);
  var shown=false;
  map.on("load",function(){shown=true;el.classList.add("on");if(o.onLoad)o.onLoad();frame();});
  map.on("error",function(e){if(!shown&&e&&e.error&&/token|401|403|Failed to fetch|style/i.test(String(e.error.message||e.error))){if(o.onFail)o.onFail();}});
  function frame(){
    raf=requestAnimationFrame(frame);
    if(!ST.run)return;var now=performance.now();
    if(now-(frame.l||0)<33)return;frame.l=now;
    var t=(now-t0)/1000;
    if(!reduce){var s=map.getSource("ships");if(s)s.setData(shipFC(t));}
    if(o.tour&&!reduce&&now>idle)stepTour(now);
  }
  function stepTour(now){
    if(now<tourT)return;var sc=o.tour[tour%o.tour.length];tour++;
    map.flyTo({center:sc.c,zoom:sc.z,pitch:sc.p,bearing:sc.b,duration:sc.d||6500,essential:true,curve:1.5});
    tourT=now+(sc.d||6500)+(sc.hold||1800);
  }
  if(o.tour&&o.interactive){["mousedown","touchstart","wheel"].forEach(function(ev){el.addEventListener(ev,function(){idle=performance.now()+12000;tourT=idle;},{passive:true});});}
  if("IntersectionObserver" in window)new IntersectionObserver(function(e){ST.run=e[0].isIntersecting;},{threshold:.01}).observe(el);
  self.map=map;
  self.setStyle=function(k){if(!STY[k]||k===ST.style)return;ST.style=k;map.setStyle(STY[k]);};
  self.select=function(id,view){ST.sel=id;paintSel();var l=lanes.filter(function(L){return L.id===id&&!L.onward;});if(!l.length)return;var b=new mapboxgl.LngLatBounds();l.forEach(function(L){L.p.l.forEach(function(p){b.extend(p);});});idle=performance.now()+9000;tourT=idle;try{map.fitBounds(b,{padding:{top:70,bottom:80,left:60,right:60},pitch:view&&view.pitch!=null?view.pitch:35,bearing:0,maxZoom:7.5,duration:reduce?0:2200,essential:true});}catch(e){}};
  self.overview=function(){ST.sel=null;paintSel();map.flyTo({center:o.center||[48,30],zoom:o.zoom||4.2,pitch:o.pitch||40,bearing:o.bearing||0,duration:reduce?0:1800,essential:true});};
  return self;
}
window.IraqGlobe={make:make};
})();
