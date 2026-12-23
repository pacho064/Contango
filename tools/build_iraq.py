"""Build iraq.html (the Iraq country page) from critical-minerals.html's head/shell plus tools/iraq_*.
Run:  python3 tools/build_iraq.py && python3 tools/sync_shell.py
Data: data/iraq.json (hand-curated, sourced), data/osp.json, data/free-prices.json, data/chokepoints-live.json."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=open('tools/iraq.css',encoding='utf-8').read()
body=open('tools/iraq_body.html',encoding='utf-8').read()
js=open('tools/iraq.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Iraq: exports, routes, revenue and the OPEC+ dispute, sourced and dated — Contango Energy'
desc='Iraq oil, rebuilt: monthly exports since February, the routes around Hormuz, Ceyhan flows, the OPEC+ quota dispute, buyers, the budget and the attacks off Basra. Every figure sourced and dated.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','iraq.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Iraq page · built by tools/build_iraq.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n<link href="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.css" rel="stylesheet">\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="assets/world-map.js"></script>\n<script src="assets/flowmap.js"></script>\n<script src="assets/viz.js"></script>\n<script src="assets/charts.js"></script>\n<script src="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.js"></script>\n<script>\n'+open('tools/iraq_globe.js',encoding='utf-8').read()+'\n</script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('iraq.html','w',encoding='utf-8').write(out)
print('wrote iraq.html',len(out))
