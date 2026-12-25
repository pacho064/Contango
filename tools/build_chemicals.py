"""Build critical-chemicals.html from critical-minerals.html's shared head/shell plus tools/chemicals_*.
Run:  python3 tools/build_chemicals.py && python3 tools/sync_shell.py
Data comes from data/chemicals.json (US imports by supplier, UN Comtrade, 2024)."""
import re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src=open('critical-minerals.html',encoding='utf-8').read()
css=open('tools/chemicals.css',encoding='utf-8').read()
body=open('tools/chemicals_body.html',encoding='utf-8').read()
js=open('tools/chemicals.js',encoding='utf-8').read()
head,rest=src.split('</style>',1)
title='Critical chemicals: who supplies what the US imports — Contango Energy'
desc='The US lists critical minerals but no critical chemicals. A screen of 645 chemical import lines shows which depend on one supplier, by kind of country, and which trace to a listed mineral. UN Comtrade, 2024.'
head=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,head,flags=re.S)
head=re.sub(r'(<meta name="description" content=")[^"]*','\\g<1>'+desc,head)
head=re.sub(r'(<meta property="og:title" content=")[^"]*','\\g<1>'+title,head)
head=re.sub(r'(<meta property="og:description" content=")[^"]*','\\g<1>'+desc,head)
head=head.replace('critical-minerals.html','critical-chemicals.html')
head=re.sub(r'<!--.*?-->','<!-- Contango Energy · Critical chemicals atlas · data/chemicals.json built by tools/build_chemicals.py -->',head,count=1,flags=re.S)
fonts=re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">.*?\n',rest).group(0)
nav=re.search(r'<nav class="sn".*?</nav>',rest,flags=re.S).group(0)
foot=re.search(r'<footer class="sf">.*?</footer>',rest,flags=re.S).group(0)
theme="<script>(function(){var dark=false;try{dark=localStorage.getItem('theme')==='dark';}catch(e){}function apply(){document.documentElement.setAttribute('data-theme',dark?'dark':'');var b=document.getElementById('theme-btn');if(b)b.textContent=dark?'Light':'Dark';}window.toggleTheme=function(){dark=!dark;try{localStorage.setItem('theme',dark?'dark':'light');}catch(e){}apply();};apply();})();</script>"
out=head+css+'</style>\n'+fonts+'<body>\n'+nav+'\n'+body+'\n'+foot+'\n'+theme+'\n<script src="assets/scenic.js"></script>\n<script>Scenic.mount(document.getElementById("sc-open"),{video:"media/chemicals/hero-line-v1.mp4",poster:"media/chemicals/hero-line-v1.jpg",solo:true});</script>\n<script>\n'+js+'\n</script>\n<script src="assets/site.js" defer></script></body>\n</html>\n'
open('critical-chemicals.html','w',encoding='utf-8').write(out)
print('wrote critical-chemicals.html',len(out))
