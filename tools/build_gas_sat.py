"""Build gas-satellite.html (satellite gas globe) from critical-minerals.html's shared head/shell plus tools/tracker_*.
Run:  python3 tools/build_gas_sat.py && python3 tools/sync_shell.py
Reads at runtime: data/cm-atlas.json, data/critical-minerals.json, data/chokepoints-live.json."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=''
body=open('tools/gas_sat_body.html',encoding='utf-8').read()
js=open('tools/gas_sat.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Satellite view: LNG terminals worldwide — Contango Energy'
desc='A satellite globe of LNG export terminals and exporter shares, with the route through the Strait of Hormuz. ACER, each figure dated.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','gas-satellite.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Gas satellite · built by tools/build_gas_sat.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n<link href="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.css" rel="stylesheet">\n<style>'+open('tools/gas_sat.css',encoding='utf-8').read()+'</style>\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.js"></script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('gas-satellite.html','w',encoding='utf-8').write(out)
print('wrote gas-satellite.html',len(out))
