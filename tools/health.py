"""Data freshness report. Reads each data file's own timestamp, compares it with how often it should update,
and writes data/health.json (shown on sources.html). Run: python3 tools/health.py"""
import json,os,datetime as dt
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
# file, label, timestamp key(s), max age in hours before it counts as stale, how it is updated
FILES=[
 ("iraq.json","Iraq country page (hand-curated, sourced)",["_updated"],24*45,"Hand-updated monthly by the scheduled task"),
 ("free-prices.json","Futures, bunker fuel and Dubai benchmark",["_updated"],72,"Automatic, weekdays every 15 minutes"),
 ("prices.json","EIA benchmarks, production, chokepoint list",["_updated"],96,"Automatic, weekdays. Some fields inside are hand-typed"),
 ("chokepoints-live.json","Ship counts at chokepoints (IMF PortWatch)",["_updated","generated"],72,"Automatic, daily"),
 ("gas-storage.json","EU gas storage",["_updated"],72,"Automatic, daily"),
 ("news-feed.json","Latest headlines",["_updated"],12,"Automatic, every 2 hours"),
 ("minerals-news.json","Critical-minerals headlines",["generated_utc"],12,"Automatic, every 3 hours"),
 ("critical-minerals.json","US import dependence (UN Comtrade)",["generated_utc"],24*45,"Automatic, monthly"),
 ("gas-trade.json","Gas buyer matrix (UN Comtrade)",["generated_utc"],24*45,"Automatic, monthly"),
 ("osp.json","Official selling prices ledger",["_updated"],24*40,"By hand, monthly (Aramco publishes about the 5th)"),
 ("analysis.json","Current figures on the four analysis pages",["_updated"],24*35,"By hand, after each IEA report"),
 ("countries.json","Country briefs",["_updated"],24*35,"By hand, monthly"),
 ("minerals-analysis.json","Critical-minerals analysis",["as_of"],24*60,"By hand"),
 ("cm-atlas.json","Critical-minerals atlas",["built"],24*60,"Built by script"),
 ("gas-world.json","Gas reference tables (LNG, producers, LPG)",["_updated"],24*120,"By hand, when EI, GIIGNL or Argus publish"),
 ("chemicals.json","Critical chemicals screen (UN Comtrade 2024)",["built"],24*400,"By hand, yearly when new Comtrade data is complete"),
]
def parse(s):
    s=str(s).replace('Z','+00:00')
    try:
        d=dt.datetime.fromisoformat(s)
    except ValueError:
        d=dt.datetime.fromisoformat(s[:10])
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
now=dt.datetime.now(dt.timezone.utc);out=[]
for f,label,keys,maxh,how in FILES:
    row={"file":"data/"+f,"label":label,"how":how,"max_age_hours":maxh}
    try:
        d=json.load(open('data/'+f)); ts=next((d[k] for k in keys if k in d),None)
        if ts is None: row.update(status="no timestamp",stamp=None)
        else:
            age=(now-parse(ts)).total_seconds()/3600
            row.update(stamp=str(ts),age_hours=round(age,1),status="fresh" if age<=maxh else "stale")
    except Exception as e: row.update(status="unreadable",stamp=None,error=str(e)[:80])
    out.append(row)
json.dump({"_updated":now.strftime("%Y-%m-%dT%H:%M:%SZ"),"files":out},open('data/health.json','w'),indent=1)
for r in out: print(r['status'].ljust(10),r['file'],r.get('age_hours',''))
