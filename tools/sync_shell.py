"""Rewrite the shared nav and footer on every page from the GROUPS list below.
Edit GROUPS, then run:  python3 tools/sync_shell.py
(Only touches <nav class="sn"> and <footer class="sf">; page content is left alone.)"""
import re,glob,sys,os
GROUPS=[
 ("Countries",[("saudi-arabia.html","Saudi Arabia","Output, exports and the Yanbu reroute"),("iraq.html","Iraq","Basra exports and the shut-in"),("iran.html","Iran","Under the US blockade"),("uae.html","UAE","The Fujairah bypass"),("kuwait.html","Kuwait","No way around Hormuz"),("qatar.html","Qatar","LNG and Ras Laffan"),("oman.html","Oman","The Gulf's overflow"),("bahrain.html","Bahrain","Sitra refinery")]),
 ("Markets",[("terminal.html","Prices","Futures, history and daily moves"),("buyer-exposure.html","Buyer exposure","Who depends on Gulf crude"),("spare-capacity.html","Spare capacity","What can be switched on"),("opec-compliance.html","OPEC+ compliance","Quotas against output"),("osp-decoder.html","OSP decoder","Official selling prices"),("grades.html","Crude grades","Quality and pricing")]),
 ("Critical minerals",[("critical-minerals.html","Overview","The hub: all minerals, news, analysis"),("critical-minerals.html#atlas","Periodic table","Every critical element, five lenses"),("critical-chemicals.html","Chemicals","What sits between the ore and the product"),
  ("tracker.html","Global tracker","Supply routes and sea lanes on one map"),("tracker-satellite.html","Satellite tracker","Source countries on a satellite globe"),("critical-minerals.html#reliance","Import reliance chart","USGS Figure 2, sources by row"),("critical-minerals.html#beyond","Beyond the elements","Ores, alloys, compounds"),("critical-minerals.html#news","Latest news","Updated through the day"),("critical-minerals.html#controls","Export controls and policy","China, Congo, Indonesia, Washington"),("critical-minerals.html#minerals","Mineral by mineral","Supply, demand, price, risk"),("critical-minerals.html#outlook","Supply and demand outlook","IEA, World Bank, USGS"),("critical-minerals.html#companies","Companies","Producers, processors, magnet makers"),("critical-minerals.html#trade","US import dependence","UN Comtrade, China share"),("critical-minerals.html#reading","Think-tank reading list","CSIS, CFR, Atlantic Council, RFF")]),
 ("Commodities",[("commodities.html","Beyond crude","LNG, helium, naphtha, fertiliser"),("natural-gas.html","Gas","Natural gas, LNG and LPG"),("gas-satellite.html","Gas satellite","LNG terminals on a satellite globe")]),
 ("AI compute",[("ai-compute.html","Chokepoints","Where AI capacity is constrained"),("compute-atlas.html","Compute Atlas","33 assets on a map")]),
 ("About",[("methodology.html","Methodology","How figures are sourced"),("sources.html","Sources","Every data source"),("roadmap.html","Roadmap","What is next"),("about.html","About","Who runs this")]),
]
def nav_html():
    out=['<nav class="sn" aria-label="Main"><div class="sn-in">',
    '<a class="sn-brand" href="index.html"><i></i>Contango</a>',
    '<div class="sn-menu" id="sn-menu"><a class="sn-link" href="index.html">Today</a>']
    for g,items in GROUPS:
        out.append('<details class="sn-dd"><summary>%s</summary><div class="sn-panel">'%g)
        for h,t,d in items: out.append('<a href="%s">%s<small>%s</small></a>'%(h,t,d))
        out.append('</div></details>')
    out.append('</div><div class="sn-right"><span class="sn-brent" id="sn-brent"></span><button class="sn-btn" id="theme-btn" onclick="toggleTheme()">Dark</button><button class="sn-burger" aria-label="Menu" aria-expanded="false" aria-controls="sn-menu"><span></span></button></div></div></nav>')
    return ''.join(out)
def footer_html():
    cols=[('Explore',[g for g in GROUPS[:2]]),]
    def col(title,items): return '<div><h4>%s</h4>%s</div>'%(title,''.join('<a href="%s">%s</a>'%(h,t) for h,t,_ in items))
    f=['<footer class="sf"><div class="sf-in"><div><h4>Contango Energy</h4><p>Gulf oil, shipping and critical-mineral trade, tracked from named sources with the date on every figure.</p></div>']
    f.append(col('Countries and markets',GROUPS[0][1]+GROUPS[1][1]))
    f.append(col('Minerals, commodities, compute',GROUPS[2][1][:1]+GROUPS[3][1]+GROUPS[4][1]))
    f.append(col('About',GROUPS[5][1]))
    f.append('</div><div class="sf-base"><span>Not financial advice. Headlines are shown as published, with links to the original.</span><span id="data-updated" style="display:none">Live data refreshed: <span id="data-updated-date"></span></span></div></footer>')
    return ''.join(f)
FONT='<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">'

def main():
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
    for f in sorted(glob.glob('*.html')):
        if f=='Compute Atlas.html': continue
        s=open(f,encoding='utf-8').read()
        n=nav_html()
        if f=='compute-atlas.html': n=n.replace('<div class="sn-right">','<div class="sn-right"><span id="nav-stats" hidden></span>',1)
        s2=re.sub(r'<nav class="sn".*?</nav>',lambda m:n,s,count=1,flags=re.S)
        if f!='compute-atlas.html': s2=re.sub(r'<footer class="sf">.*?</footer>',lambda m:footer_html(),s2,count=1,flags=re.S)
        if s2!=s: open(f,'w',encoding='utf-8').write(s2); print('updated',f)
if __name__=='__main__': main()
