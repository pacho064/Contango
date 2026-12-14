"""Build tracker-satellite.html (global tracker) from critical-minerals.html's shared head/shell plus tools/tracker_*.
Run:  python3 tools/build_tracker.py && python3 tools/sync_shell.py
Reads at runtime: data/cm-atlas.json, data/critical-minerals.json, data/chokepoints-live.json."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=open('tools/tracker.css',encoding='utf-8').read()
body=open('tools/tracker_sat_body.html',encoding='utf-8').read()
js=open('tools/tracker_sat.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Satellite tracker: where critical minerals come from — Contango Energy'
desc='An interactive world map of US critical-mineral supply routes, trade lines and the sea chokepoints they pass. USGS, UN Comtrade and IMF PortWatch, each figure dated.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','tracker-satellite.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Global tracker · built by tools/build_tracker.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n<link href="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.css" rel="stylesheet">\n<style>.gm{position:relative;height:calc(100vh - 50px);min-height:560px;background:#0a0d12}#gm{position:absolute;inset:0}.gm .gt-p{z-index:3}.gm-d{display:none;position:absolute;z-index:4;right:14px;top:14px;width:290px;background:rgba(10,13,18,.94);border:1px solid rgba(232,238,246,.3);border-radius:8px;padding:14px 16px;color:#e8eef6}.gm-msg{display:none;position:absolute;z-index:5;left:50%;top:40%;transform:translateX(-50%);background:#0a0d12;color:#e8eef6;padding:16px 20px;border-radius:8px;border:1px solid rgba(232,238,246,.3);max-width:420px}.gm-msg a{color:#6fa8e6}.mapboxgl-popup-content{background:rgba(10,13,18,.95);color:#e8eef6;font-family:IBM Plex Mono,monospace;font-size:11px;padding:6px 10px}.mapboxgl-popup-tip{display:none}@media(max-width:900px){.gm{height:auto}#gm{position:relative;height:55vh}.gm-d{position:relative;right:auto;top:auto;width:auto;margin:10px 12px 0}}</style>\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.js"></script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('tracker-satellite.html','w',encoding='utf-8').write(out)
print('wrote tracker-satellite.html',len(out))
