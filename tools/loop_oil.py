#!/usr/bin/env python3
"""Renders media/oil-2026.mp4 (+ .gif): Brent and WTI spot prices for 2026, drawn on, light theme.
Data: data/history/oil-daily.json (EIA). Re-run to refresh the loop from the latest data."""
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
h=json.load(open('data/history/oil-daily.json'))
def ser(k): return [(dt.date.fromisoformat(d),v) for d,v in h[k] if d>='2026-01-01']
B,W=ser('brent'),ser('wti')
xb=md.date2num([d for d,_ in B]);yb=np.array([v for _,v in B]);xw=md.date2num([d for d,_ in W]);yw=np.array([v for _,v in W])
FPS=30;T_DRAW=8.0;T_HOLD=3.0;N=int(FPS*(T_DRAW+T_HOLD));ND=int(FPS*T_DRAW)
fig=plt.figure(figsize=(12.8,7.2),dpi=100,facecolor=BG)
ax=fig.add_axes([.075,.17,.77,.60],facecolor=BG)
for s in ('top','right','left'): ax.spines[s].set_visible(False)
ax.spines['bottom'].set_color(GRID)
ax.set_xlim(xb[0],xb[-1]+12);ymax=max(yb.max(),yw.max());ax.set_ylim(40,np.ceil(ymax/20)*20)
ax.yaxis.grid(True,color=GRID,lw=1);ax.set_axisbelow(True)
ax.tick_params(length=0,labelcolor=MUTE,labelsize=12);ax.xaxis.set_major_locator(md.MonthLocator());ax.xaxis.set_major_formatter(md.DateFormatter('%b'))
ax.yaxis.set_major_formatter(lambda v,_:f'\\${v:.0f}')
lb,=ax.plot([],[],color=BR,lw=3.2,solid_capstyle='round');lw_,=ax.plot([],[],color=WT,lw=3.2,solid_capstyle='round')
db,=ax.plot([],[],'o',color=BR,ms=9);dw,=ax.plot([],[],'o',color=WT,ms=9)
tb=ax.text(0,0,'',color=BR,fontsize=17,fontweight='bold',va='center');tw=ax.text(0,0,'',color=WT,fontsize=17,fontweight='bold',va='center')
fig.text(.075,.90,'Brent and WTI spot prices, 2026',fontsize=28,color=INK,fontweight='bold')
fig.text(.075,.855,'US dollars per barrel, daily',fontsize=14,color=MUTE)
fig.text(.075,.06,'Source: US Energy Information Administration, spot prices (Europe Brent, Cushing WTI). Contango Energy, contango-energy.com',fontsize=11,color=MUTE,style='italic')
mk=md.date2num(dt.date(2026,3,2))
vl=ax.axvline(mk,color=MUTE,lw=1.2,ls=(0,(4,4)),alpha=0);note=ax.text(mk+3,43,'2 Mar: Brent jumps from \\$71 to \\$77',fontsize=12,color=INK,alpha=0,va='bottom')
def draw(i):
    f=min(1,i/ND);f=1-(1-f)**2.2
    nb=max(2,int(len(xb)*f));nw=max(2,int(len(xw)*f))
    lb.set_data(xb[:nb],yb[:nb]);lw_.set_data(xw[:nw],yw[:nw]);db.set_data([xb[nb-1]],[yb[nb-1]]);dw.set_data([xw[nw-1]],[yw[nw-1]])
    tb.set_position((xb[nb-1]+6,yb[nb-1]+(2.2 if yb[nb-1]>=yw[nw-1] else -2.2)));tb.set_text(f'Brent \\${yb[nb-1]:.2f}')
    tw.set_position((xw[nw-1]+6,yw[nw-1]+(2.2 if yw[nw-1]>yb[nb-1] else -2.2)));tw.set_text(f'WTI \\${yw[nw-1]:.2f}')
    a=1 if xb[nb-1]>=mk else 0;vl.set_alpha(.8*a);note.set_alpha(a)
os.makedirs('/tmp/loop',exist_ok=True)
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r',str(FPS),'-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','media/oil-2026.tmp.mp4'],stdin=subprocess.PIPE)
for i in range(N):
    draw(i);fig.canvas.draw();p.stdin.write(np.asarray(fig.canvas.buffer_rgba()).tobytes())
p.stdin.close();p.wait()
if p.returncode==0:
    os.replace('media/oil-2026.tmp.mp4','media/oil-2026.mp4')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','media/oil-2026.mp4','-vf','fps=15,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','media/oil-2026.gif'],check=True)
    print('ok',N,'frames')
