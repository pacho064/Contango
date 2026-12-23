#!/usr/bin/env python3
"""Renders media/iraq-exports.mp4 (+ .gif, poster): Iraq monthly crude exports 2026, bars grow in, light theme.
Data: data/iraq.json (exports.bars, hand-curated with sources)."""
import json,subprocess,os
import numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for f in fm.findSystemFonts():
    if 'Inter-' in f or '/Inter' in f: fm.fontManager.addfont(f)
plt.rcParams['font.family']='Inter'
BG,INK,MUTE,GRID='#f7f5f0','#2b241c','#8a7f70','#e4dfd3'
BR,WT='#b5541c','#1f7a72'
D=json.load(open('data/iraq.json'))['exports']['bars']
L=[b['l'] for b in D];V=np.array([b['v'] for b in D]);E=[bool(b.get('est')) for b in D]
FPS=30;ND=int(FPS*6.5);N=int(FPS*10)
fig=plt.figure(figsize=(12.8,7.2),dpi=100,facecolor=BG)
ax=fig.add_axes([.075,.17,.85,.60],facecolor=BG)
for s in ('top','right','left'): ax.spines[s].set_visible(False)
ax.spines['bottom'].set_color(GRID);ax.set_ylim(0,4.2);ax.set_xlim(-.6,len(V)-.4)
ax.yaxis.grid(True,color=GRID,lw=1);ax.set_axisbelow(True);ax.tick_params(length=0,labelcolor=MUTE,labelsize=13)
ax.set_xticks(range(len(L)));ax.set_xticklabels(L);ax.set_yticks([0,1,2,3,4]);ax.set_yticklabels(['0','1','2','3','4'])
bars=ax.bar(range(len(V)),np.zeros(len(V)),width=.62,color=[WT if v>=3 else BR for v in V])
for b,e in zip(bars,E):
    if e: b.set_hatch('///');b.set_edgecolor(BG)
txt=[ax.text(i,0,'',ha='center',va='bottom',fontsize=15,fontweight='bold',color=INK) for i in range(len(V))]
fig.text(.075,.90,"Iraq's crude exports, 2026",fontsize=28,color=INK,fontweight='bold')
fig.text(.075,.855,'Million barrels a day. Hatched bars are southern Basrah loadings only',fontsize=14,color=MUTE)
fig.text(.075,.06,'Sources: Kpler, Reuters, The National, Kurdistan24, as cited on contango-energy.com/iraq. Mar and Jun not shown: no reliable figure.',fontsize=11,color=MUTE,style='italic')
def draw(i):
    for k,b in enumerate(bars):
        f=min(1,max(0,(i-k*10)/(ND*0.45)));f=1-(1-f)**2.4
        b.set_height(V[k]*f);txt[k].set_position((k,V[k]*f+.06));txt[k].set_text(f'{V[k]*f:.2f}' if f>.02 else '')
os.makedirs('media',exist_ok=True)
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r',str(FPS),'-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','media/iraq-exports.tmp.mp4'],stdin=subprocess.PIPE)
for i in range(N):
    draw(i);fig.canvas.draw();p.stdin.write(np.asarray(fig.canvas.buffer_rgba()).tobytes())
p.stdin.close();p.wait()
if p.returncode==0:
    os.replace('media/iraq-exports.tmp.mp4','media/iraq-exports.mp4')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','8','-i','media/iraq-exports.mp4','-frames:v','1','media/iraq-exports-poster.jpg'],check=True)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','media/iraq-exports.mp4','-vf','fps=15,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','media/iraq-exports.gif'],check=True)
    print('ok')
