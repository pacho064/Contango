"""Build one page per country key in data/countries.json that has no bespoke page.
Run: python3 tools/build_countries.py   (then python3 tools/sync_shell.py)
Reuses the base <style> block from iraq.html so pages look the same."""
import json,re,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
sys.path.insert(0,'tools'); import sync_shell as S
BESPOKE={'saudi':'saudi-arabia.html','iraq':'iraq.html'}
D=json.load(open('data/countries.json',encoding='utf-8'))
ref=open('iraq.html',encoding='utf-8').read()
style=re.search(r'<style>.*?</style>',ref,re.S).group(0)
theme=re.search(r'<script>\s*let dark=.*?</script>',ref,re.S).group(0)
theme=theme[:theme.index('async function')]+'initTheme();</script>' if 'async function' in theme else theme
def esc(s): return s.replace('&','&amp;').replace('"','&quot;').replace('<','&lt;')
def build(key,c):
    slug=c['slug']; desc=esc(c['headline']+' '+c['lede'])[:300]
    title=c['name']+' — Contango Energy'
    h=f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#111110">
<link rel="canonical" href="https://contango-energy.com/{slug}.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Contango Energy">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://contango-energy.com/{slug}.html">
{style}
{S.FONT}<link rel="stylesheet" href="assets/site.css"></head>
<body>
{S.nav_html()}
<section class="cy" id="cy-root" aria-label="{esc(c['name'])} brief"><div class="cy-in"><p class="cy-empty">Loading the country brief…</p></div></section>
{S.footer_html()}
<script>
let dark=localStorage.getItem('theme')==='dark';
function initTheme(){{if(dark){{document.documentElement.setAttribute('data-theme','dark');document.getElementById('theme-btn').textContent='Light';}}}}
function toggleTheme(){{dark=!dark;document.documentElement.setAttribute('data-theme',dark?'dark':'');document.getElementById('theme-btn').textContent=dark?'Light':'Dark';localStorage.setItem('theme',dark?'dark':'light');}}
initTheme();
</script>
<script src="assets/site.js" defer></script><script src="assets/world-map.js"></script><script src="assets/country.js"></script><script>renderCountry("cy-root","{key}");</script>
</body>
</html>
'''
    open(slug+'.html','w',encoding='utf-8').write(h)
    return slug
out=[]
for k,c in D.items():
    if k.startswith('_') or k in BESPOKE: continue
    out.append(build(k,c))
print(out)
