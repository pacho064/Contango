#!/usr/bin/env python3
"""Computes refined-product cracks and gas prices from data/free-prices.json (Yahoo futures).
Writes data/commodities.json (current board + last-20-session series, all labelled computed)
and appends one row per UTC day to data/history/cracks.json so the history keeps growing."""
import json, os, datetime as dt
Q={q['code']:q for q in json.load(open('data/free-prices.json'))['quotes']}
def g(c): return Q.get(c)
GAL=42.0
def crack(p,b): return round(p*GAL-b,2)
out={'_note':'Cracks are computed: futures price per gallon x 42 minus Brent futures, per barrel. Not a refiner margin. Source: ICE and NYMEX via Yahoo Finance.','_updated':dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}
B,U,R=g('BRENT_FUT'),g('ULSD_FUT'),g('RBOB_FUT')
if B and U and R:
    n=min(len(B['spark_daily']),len(U['spark_daily']),len(R['spark_daily']))
    bs,us,rs=B['spark_daily'][-n:],U['spark_daily'][-n:],R['spark_daily'][-n:]
    out['cracks']={'asof':U['as_of'],'brent':B['price'],'ulsd_gal':U['price'],'rbob_gal':R['price'],
      'diesel':crack(U['price'],B['price']),'gasoline':crack(R['price'],B['price']),
      'series':{'diesel':[crack(u,b) for u,b in zip(us,bs)],'gasoline':[crack(r,b) for r,b in zip(rs,bs)]},
      'source':'ICE (Brent), NYMEX (ULSD, RBOB) via Yahoo Finance','url':'https://finance.yahoo.com/quote/HO=F'}
for k,c in (('ttf','TTF_FUT'),('hh','HH_FUT')):
    q=g(c)
    if q: out[k]={'price':q['price'],'unit':q['unit'],'asof':q['as_of'],'chg':q.get('change_pct_computed'),'series':q.get('spark_daily',[]),'source':q['source'],'url':q['url']}
for k,c in (('vlsfo','VLSFO_AEFUJ_USD'),('hsfo','HSFO_AEFUJ_USD'),('mgo','MGO_AEFUJ_USD')):
    q=g(c)
    if q: out[k]={'price':q['price'],'unit':q['unit'],'asof':q['as_of'],'source':q['source'],'url':q['url']}
json.dump(out,open('data/commodities.json','w'),indent=1)
if 'cracks' in out:
    p='data/history/cracks.json'
    h=json.load(open(p)) if os.path.exists(p) else {'_note':'Daily computed cracks, one row per UTC day (last write of the day wins).','rows':[]}
    day=out['_updated'][:10];row={'d':day,'diesel':out['cracks']['diesel'],'gasoline':out['cracks']['gasoline'],'brent':B['price']}
    h['rows']=[r for r in h['rows'] if r['d']!=day]+[row]
    json.dump(h,open(p,'w'),indent=1)
print('ok',out.get('cracks',{}).get('diesel'))
