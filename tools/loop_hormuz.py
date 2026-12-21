#!/usr/bin/env python3
"""Renders media/hormuz-transits.mp4 (+ .gif): daily vessel transits through the Strait of Hormuz, bars grow in, light theme.
Data: data/chokepoints-live.json (IMF PortWatch). Re-run to refresh the loop from the latest data."""
import json,datetime as dt,subprocess,os,sys
import numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.dates as md
from matplotlib import font_manager as fm
for f in fm.findSystemFonts():
    if 'Inter-' in f or '/Inter' in f: fm.fontManager.addfont(f)
plt.rcParams['font.family']='Inter'
BG,INK,MUTE,GRID='#f7f5f0','#2b241c','#8a7f70','#e4dfd3'
BR,WT='#b5541c','#1f7a72'
c=json.load(open('data/chokepoints-live.json'))['chokepoints']['hormuz']
S=c['series'];ref=c['avg7_year_earlier_computed']['value'];last=S[-1]['date']
xs=np.arange(len(S));ys=np.array([r['n_total'] for r in S])
FPS=30;T_DRAW=7.0;T_HOLD=3.0;N=int(FPS*(T_DRAW+T_HOLD));ND=int(FPS*T_DRAW)
fig=plt.figure(figsize=(12.8,7.2),dpi=100,facecolor=BG)
ax=fig.add_axes([.075,.17,.84,.60],facecolor=BG)
for s_ in ('top','right','left'): ax.spines[s_].set_visible(False)
ax.spines['bottom'].set_color(GRID);ax.set_xlim(-1,len(S));ax.set_ylim(0,80)
ax.yaxis.grid(True,color=GRID,lw=1);ax.set_axisbelow(True);ax.tick_params(length=0,labelcolor=MUTE,labelsize=12)
tk=[i for i,r in enumerate(S) if r['date'][8:]=='01' or i==0 or i==len(S)-1]
ax.set_xticks(tk);ax.set_xticklabels([dt.date.fromisoformat(S[i]['date']).strftime('%-d %b') for i in tk])
bars=ax.bar(xs,np.zeros(len(S)),width=.72,color=BR)
ax.axhline(ref,color=WT,lw=2,ls=(0,(5,4)));ax.text(0.2,ref+2,f'Same week a year earlier: {ref:.0f} a day (7-day average)',color=WT,fontsize=13,fontweight='bold')
cnt=fig.text(.90,.70,'',fontsize=34,color=BR,fontweight='bold',ha='right')
fig.text(.075,.90,'Vessels crossing the Strait of Hormuz',fontsize=28,color=INK,fontweight='bold')
fig.text(.075,.855,'Daily transits, all vessel types',fontsize=14,color=MUTE)
fig.text(.075,.06,'Source: IMF PortWatch (AIS-derived, published with a lag). Latest day '+last+'. Contango Energy, contango-energy.com',fontsize=11,color=MUTE,style='italic')
def draw(i):
    f=min(1,i/ND);f=1-(1-f)**2;n=max(1,int(len(S)*f))
    for k,b in enumerate(bars): b.set_height(ys[k] if k<n else 0)
    cnt.set_text(str(int(ys[n-1]))+(' vessel, ' if ys[n-1]==1 else ' vessels, ')+dt.date.fromisoformat(S[n-1]['date']).strftime('%-d %b'))
os.makedirs('/tmp/loop',exist_ok=True)
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r',str(FPS),'-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','media/hormuz-transits.tmp.mp4'],stdin=subprocess.PIPE)
for i in range(N):
    draw(i);fig.canvas.draw();p.stdin.write(np.asarray(fig.canvas.buffer_rgba()).tobytes())
p.stdin.close();p.wait()
if p.returncode==0:
    os.replace('media/hormuz-transits.tmp.mp4','media/hormuz-transits.mp4')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','media/hormuz-transits.mp4','-vf','fps=15,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','media/hormuz-transits.gif'],check=True)
    print('ok',N,'frames')
