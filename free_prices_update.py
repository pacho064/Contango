#!/usr/bin/env python3
"""
free_prices_update.py: prices that need no API key.

Writes data/free-prices.json. Each quote keeps the source's own timestamp, so the
website can say how old it is. A source that fails keeps its previous value (the
site drops anything too old) and the reason is written to `status`.

Sources (all public pages or endpoints):
  Yahoo Finance chart endpoint  Brent (BZ=F), WTI (CL=F) and Dutch TTF gas (TTF=F)
                                futures, delayed about 15 minutes. Unofficial endpoint.
  OPEC basket archive (opec.org) OPEC Reference Basket, daily, official.
  Ship & Bunker (public page)   Fujairah VLSFO, the latest two days shown to non-subscribers.
                                Fetched twice a day only.
  FRED / IMF                    Dubai crude, monthly average, one month behind.

Run:  python free_prices_update.py
Test: FREE_PRICES_FIXTURES=/path/to/dir python free_prices_update.py
      (reads yahoo_BZ=F.json, opec.xml, shipandbunker.html, fred.csv from that folder)
"""
import csv
import datetime
import io
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

OUT = Path("data/free-prices.json")
UA = "Mozilla/5.0 (compatible; ContangoEnergyBot/1.0; +https://contango-energy.com)"
FIX = os.environ.get("FREE_PRICES_FIXTURES")
NOW = datetime.datetime.now(datetime.timezone.utc)

YAHOO = [
    ("BZ=F", "BRENT_FUT", "Brent futures, front month", "$ per barrel", "ICE via Yahoo Finance", "futures"),
    ("CL=F", "WTI_FUT", "WTI futures, front month", "$ per barrel", "NYMEX via Yahoo Finance", "futures"),
    ("TTF=F", "TTF_FUT", "Dutch TTF gas futures", "EUR per MWh", "ICE Endex via Yahoo Finance", "futures"),
]


def iso(dt):
    return dt.astimezone(datetime.timezone.utc).replace(microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


BROWSER = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def get(url, fixture, browser=False):
    if FIX:
        p = Path(FIX) / fixture
        if not p.exists():
            raise RuntimeError(f"no fixture {fixture}")
        return p.read_text(encoding="utf-8")
    req = urllib.request.Request(url, headers=BROWSER if browser else {"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def num(v):
    try:
        f = float(v)
        return f if f == f and abs(f) != float("inf") else None
    except (TypeError, ValueError):
        return None


# ---------- Yahoo ----------
def yahoo(symbol, code, label, unit, source, group):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=5d&interval=1d"
    data = json.loads(get(url, f"yahoo_{symbol}.json"))
    res = (data.get("chart") or {}).get("result") or []
    if not res:
        raise RuntimeError(f"no result ({(data.get('chart') or {}).get('error')})")
    meta = res[0].get("meta") or {}
    price, ts = num(meta.get("regularMarketPrice")), meta.get("regularMarketTime")
    if price is None or not ts:
        raise RuntimeError("missing price or time")
    prev = num(meta.get("chartPreviousClose")) or num(meta.get("previousClose"))
    q = {"code": code, "label": label, "price": round(price, 2), "unit": unit,
         "as_of": iso(datetime.datetime.fromtimestamp(int(ts), datetime.timezone.utc)),
         "source": source, "url": f"https://finance.yahoo.com/quote/{symbol}", "group": group}
    if prev:
        q["change_pct_computed"] = round((price - prev) / prev * 100, 2)
    return q


# ---------- OPEC basket ----------
def opec():
    xml, errs = None, []
    for u in ("https://www.opec.org/basket/basketDayArchives.xml", "https://www.opec.org/opec_web/en/data_graphs/40.htm", "https://opec.org/basket/basketDayArchives.xml"):
        try:
            xml = get(u, "opec.xml", browser=True)
            break
        except Exception as e:  # noqa: BLE001
            errs.append(f"{u.split('/')[-1]}: {e}")
    if xml is None:
        raise RuntimeError("opec.org refused every URL (" + "; ".join(errs) + ")")
    rows = re.findall(r'data="(\d{4}-\d{2}-\d{2})"[^>]*?val="([\d.]+)"', xml)
    if not rows:                                    # attribute order the other way round
        rows = [(d, v) for v, d in re.findall(r'val="([\d.]+)"[^>]*?data="(\d{4}-\d{2}-\d{2})"', xml)]
    rows = [(d, num(v)) for d, v in rows if num(v)]
    if not rows:
        raise RuntimeError("no basket rows found in the archive")
    d, v = max(rows)
    return {"code": "OPEC_BASKET_USD", "label": "OPEC Reference Basket", "price": round(v, 2),
            "unit": "$ per barrel", "as_of": d + "T00:00:00Z", "source": "OPEC Secretariat",
            "url": "https://www.opec.org/opec_web/en/data_graphs/40.htm", "group": "gulf"}


# ---------- Ship & Bunker, Fujairah VLSFO ----------
MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}


def fujairah():
    html = get("https://shipandbunker.com/prices/emea/me/ae-fjr-fujairah", "shipandbunker.html", browser=True)
    html = re.sub(r"(?is)<(script|style|noscript)\b.*?</\1>", " ", html)
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"&nbsp;|&#160;", " ", text)
    text = re.sub(r"\s+", " ", text)
    i = text.find("Latest Prices")
    seg = text[i:i + 600] if i >= 0 else text
    m = re.search(r"\b(?:M|T|W|F|Th|Tu|Mo|We|Fr)\s+([A-Z][a-z]{2})\s+(\d{1,2})\s*\|?\s*(\d{3,4}(?:\.\d{1,2})?)", seg)
    if not m or m.group(1) not in MON:
        for k in [mm.start() for mm in re.finditer("VLSFO", text)][:3]:
            print(f"DEBUG shipandbunker near VLSFO @{k}: {text[max(0,k-150):k+350]!r}", file=sys.stderr)
        print(f"DEBUG shipandbunker: text starts: {text[:300]!r}", file=sys.stderr)
        raise RuntimeError("could not find the latest VLSFO row on the page")
    mon, day, price = MON[m.group(1)], int(m.group(2)), float(m.group(3))
    year = NOW.year
    d = datetime.date(year, mon, day)
    if d > NOW.date() + datetime.timedelta(days=1):
        d = datetime.date(year - 1, mon, day)
    if not 100 <= price <= 3000:
        raise RuntimeError(f"price {price} outside the plausible range")
    return {"code": "VLSFO_AEFUJ_USD", "label": "Fujairah VLSFO bunker", "price": price,
            "unit": "$ per tonne", "as_of": d.isoformat() + "T00:00:00Z", "source": "Ship & Bunker",
            "url": "https://shipandbunker.com/prices/emea/me/ae-fjr-fujairah", "group": "gulf"}


# ---------- FRED / IMF Dubai monthly ----------
def dubai_monthly():
    txt = get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=POILDUBUSDM", "fred.csv")
    last = None
    for row in csv.reader(io.StringIO(txt)):
        if len(row) >= 2 and re.match(r"\d{4}-\d{2}-\d{2}$", row[0]) and num(row[1]) is not None:
            last = (row[0], num(row[1]))
    if not last:
        raise RuntimeError("no monthly rows in the CSV")
    return {"code": "DUBAI_IMF_M", "label": "Dubai, monthly average", "price": round(last[1], 2),
            "unit": "$ per barrel", "as_of": last[0] + "T00:00:00Z", "source": "IMF via FRED",
            "url": "https://fred.stlouisfed.org/series/POILDUBUSDM", "group": "gulf", "monthly": True}


def hours_since(existing, code):
    for q in existing.get("quotes", []):
        if q.get("code") == code and q.get("fetched_utc"):
            try:
                t = datetime.datetime.strptime(q["fetched_utc"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
                return (NOW - t).total_seconds() / 3600
            except ValueError:
                pass
    return 1e9


def main():
    existing = {}
    if OUT.exists():
        try:
            existing = json.loads(OUT.read_text(encoding="utf-8"))
        except ValueError:
            existing = {}
    old = {q["code"]: q for q in existing.get("quotes", []) if q.get("code")}
    status = {}
    fresh = {}

    jobs = [(c, (lambda a=a: yahoo(*a)), 0) for a in YAHOO for c in [a[1]]]
    jobs.append(("OPEC_BASKET_USD", opec, 3))             # daily series: every 3 hours is plenty
    jobs.append(("VLSFO_AEFUJ_USD", fujairah, 11))        # polite: about twice a day
    jobs.append(("DUBAI_IMF_M", dubai_monthly, 20))       # monthly series

    for code, fn, min_hours in jobs:
        if not FIX and min_hours and hours_since(existing, code) < min_hours and code in old:
            status[code] = "ok (not due)"
            continue
        try:
            q = fn()
            q["fetched_utc"] = iso(NOW)
            fresh[code] = q
            status[code] = "ok"
            print(f"{code}: {q['price']} as_of={q['as_of']}")
        except Exception as e:  # noqa: BLE001 - report every failure, keep going
            status[code] = f"failed: {str(e)[:200]}"
            print(f"WARNING {code}: {status[code]}", file=sys.stderr)

    quotes = []
    for code in [j[0] for j in jobs]:
        q = fresh.get(code) or old.get(code)
        if q:
            quotes.append(q)

    body = {"quotes": quotes, "status": status}
    prev_body = {k: v for k, v in existing.items() if not k.startswith("_")}
    if body == prev_body:
        print("No change.")
        return 0
    out = {"_note": "Written by free_prices_update.py. Each quote carries the source's own timestamp (as_of) and our fetch time (fetched_utc).",
           "_updated": iso(NOW)}
    out.update(body)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {OUT} ({len(fresh)} fresh, {len(quotes)} total)")
    return 0 if (fresh or quotes) else 1


if __name__ == "__main__":
    sys.exit(main())
