"""Build tracker.html (global tracker) from critical-minerals.html's shared head/shell plus tools/tracker_*.
Run:  python3 tools/build_tracker.py && python3 tools/sync_shell.py
Reads at runtime: data/cm-atlas.json, data/critical-minerals.json, data/chokepoints-live.json."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=open('tools/tracker.css',encoding='utf-8').read()
body=open('tools/tracker_body.html',encoding='utf-8').read()
js=open('tools/tracker.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Global tracker: where critical minerals come from — Contango Energy'
desc='An interactive world map of US critical-mineral supply routes, trade lines and the sea chokepoints they pass. USGS, UN Comtrade and IMF PortWatch, each figure dated.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','tracker.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Global tracker · built by tools/build_tracker.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="assets/world-map.js"></script>\n<script src="assets/flowmap.js"></script>\n<script src="assets/viz.js"></script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('tracker.html','w',encoding='utf-8').write(out)
print('wrote tracker.html',len(out))
