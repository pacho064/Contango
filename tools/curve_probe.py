"""One-off test: do per-month futures contracts work on Yahoo's free chart feed? Prints a table, writes nothing.
Run from GitHub Actions (Actions tab > Test forward curve > Run workflow). The sandbox this was written in cannot reach Yahoo."""
import json,urllib.request,datetime
M="FGHJKMNQUVXZ"
def probe(root,n=14):
    t=datetime.date.today();out=[]
    for k in range(1,n+1):
        m=(t.month-1+k)%12;y=t.year+((t.month-1+k)//12)
        sym="%s%s%02d.NYM"%(root,M[m],y%100)
        try:
            r=urllib.request.urlopen(urllib.request.Request("https://query1.finance.yahoo.com/v8/finance/chart/%s?range=5d&interval=1d"%sym,headers={"User-Agent":"Mozilla/5.0"}),timeout=20)
            j=json.load(r)["chart"];meta=(j.get("result") or [{}])[0].get("meta",{});out.append((sym,meta.get("regularMarketPrice"),meta.get("regularMarketTime")))
        except Exception as e: out.append((sym,"ERR "+str(e)[:40],None))
    return out
for root in ("BZ","CL"):
    print(root)
    for r in probe(root): print("  ",r)
