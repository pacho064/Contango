"""Build terminal.html (price terminal). Run: python3 tools/build_terminal.py && python3 tools/sync_shell.py"""
import os,re,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
sys.path.insert(0,'tools'); import sync_shell as S
ref=open('iraq.html',encoding='utf-8').read()
style=re.search(r'<style>.*?</style>',ref,re.S).group(0)
d="Brent and WTI history with dated events, a calendar of daily moves, and a heatmap of eleven futures, each with its source and date."
h=f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Prices — Contango Energy</title>
<meta name="description" content="{d}">
<meta name="theme-color" content="#111110">
<link rel="canonical" href="https://contango-energy.com/terminal.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Contango Energy">
<meta property="og:title" content="Prices — Contango Energy">
<meta property="og:description" content="{d}">
<meta property="og:url" content="https://contango-energy.com/terminal.html">
{style}
{S.FONT}<link rel="stylesheet" href="assets/site.css"></head>
<body>
{S.nav_html()}
<section class="cy" id="tm-root" aria-label="Price terminal"><div class="cy-in"><p class="cy-empty">Loading prices…</p></div></section>
{S.footer_html()}
<script>
let dark=localStorage.getItem('theme')==='dark';
function initTheme(){{if(dark){{document.documentElement.setAttribute('data-theme','dark');document.getElementById('theme-btn').textContent='Light';}}}}
function toggleTheme(){{dark=!dark;document.documentElement.setAttribute('data-theme',dark?'dark':'');document.getElementById('theme-btn').textContent=dark?'Light':'Dark';localStorage.setItem('theme',dark?'dark':'light');}}
initTheme();
</script>
<script src="assets/site.js" defer></script><script src="assets/world-map.js"></script><script src="assets/country.js"></script><script src="assets/terminal.js"></script><script>renderTerminal("tm-root");</script>
</body>
</html>
'''
open('terminal.html','w',encoding='utf-8').write(h)
