"""Build natural-gas.html (the gas hub) from critical-minerals.html's head/shell plus tools/gas_*.
Run:  python3 tools/build_gas.py && python3 tools/sync_shell.py
Data: data/gas-world.json (hand-curated, sourced), data/gas-storage.json, data/free-prices.json, data/countries.json."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=open('tools/gas.css',encoding='utf-8').read()
body=open('tools/gas_body.html',encoding='utf-8').read()
js=open('tools/gas.js',encoding='utf-8').read()
flows=open('tools/gas_flows.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Gas: natural gas, LNG and LPG, who produces and who can ship — Contango Energy'
desc='Natural gas, LNG and LPG in one place: the biggest producers and exporters, the share that passes the Strait of Hormuz, EU storage against the five-year range, TTF and Henry Hub. Every figure sourced and dated.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','natural-gas.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Gas hub · built by tools/build_gas.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="assets/scenic.js"></script>\n<script src="assets/world-map.js"></script>\n<script src="assets/flowmap.js"></script>\n<script src="assets/viz.js"></script>\n<script>\n'+flows+'\n</script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('natural-gas.html','w',encoding='utf-8').write(out)
print('wrote natural-gas.html',len(out))
