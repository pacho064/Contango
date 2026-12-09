#!/usr/bin/env python3
"""
free_prices_update.py: prices that need no API key.

Writes data/free-prices.json. Each quote keeps the source's own timestamp, so the
website can say how old it is. A source that fails keeps its previous value (the
site drops anything too old) and the reason is written to `status`.

Sources (all public pages or endpoints):
  Yahoo Finance chart endpoint  Brent (BZ=F), WTI (CL=F) and Dutch TTF gas (TTF=F)
                                futures, delayed about 15 minutes. Unofficial endpoint.
  (OPEC's own archive refuses requests from GitHub's servers with HTTP 403, so the
                                OPEC basket comes from OilPriceAPI when its key is set.)
  Ship & Bunker (public page)   Fujairah VLSFO, HSFO and MGO, latest trading day.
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
    ("NG=F", "HH_FUT", "Henry Hub gas futures", "$ per MMBtu", "NYMEX via Yahoo Finance", "futures"),
    ("HO=F", "ULSD_FUT", "NY Harbor ULSD futures", "$ per gallon", "NYMEX via Yahoo Finance", "futures"),
    ("RB=F", "RBOB_FUT", "RBOB gasoline futures", "$ per gallon", "NYMEX via Yahoo Finance", "futures"),
    ("HG=F", "COPPER_FUT", "Copper futures", "$ per pound", "COMEX via Yahoo Finance", "metals"),
    ("ALI=F", "ALUM_FUT", "Aluminium futures", "$ per tonne", "COMEX via Yahoo Finance", "metals"),
    ("PL=F", "PLAT_FUT", "Platinum futures", "$ per troy ounce", "NYMEX via Yahoo Finance", "metals"),
    ("PA=F", "PALL_FUT", "Palladium futures", "$ per troy ounce", "NYMEX via Yahoo Finance", "metals"),
    ("GC=F", "GOLD_FUT", "Gold futures", "$ per troy ounce", "COMEX via Yahoo Finance", "metals"),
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
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=1mo&interval=1d"
    data = json.loads(get(url, f"yahoo_{symbol}.json"))
    res = (data.get("chart") or {}).get("result") or []
    if not res:
        raise RuntimeError(f"no result ({(data.get('chart') or {}).get('error')})")
    meta = res[0].get("meta") or {}
    price, ts = num(meta.get("regularMarketPrice")), meta.get("regularMarketTime")
    if price is None or not ts:
        raise RuntimeError("missing price or time")
    closes = ((res[0].get("indicators") or {}).get("quote") or [{}])[0].get("close") or []
    daily = [round(c, 4) for c in closes if num(c) is not None]
    # Yahoo's chartPreviousClose is the close BEFORE THE WHOLE 1-month RANGE, not yesterday's close,
    # so it must not be used for a one-day change. Use the prior daily close instead: when the last
    # bar is today's (it matches the live price) the prior close is the bar before it; otherwise the
    # last bar is already the prior close.
    prev = None
    if daily:
        prev = daily[-2] if (len(daily) >= 2 and abs(daily[-1] - price) <= 0.005 * abs(price)) else daily[-1]
    q = {"code": code, "label": label, "price": round(price, 2), "unit": unit,
         "as_of": iso(datetime.datetime.fromtimestamp(int(ts), datetime.timezone.utc)),
         "source": source, "url": f"https://finance.yahoo.com/quote/{symbol}", "group": group}
    if prev:
        q["change_pct_computed"] = round((price - prev) / prev * 100, 2)
        q["prev_close"] = round(prev, 4)
    spark = daily[-30:]
    if len(spark) >= 5:
        q["spark_daily"] = spark
    return q


# ---------- Ship & Bunker, Fujairah bunker fuels ----------
MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
FUJ_URL = "https://shipandbunker.com/prices/emea/me/ae-fjr-fujairah"
FUJ_CODES = {"VLSFO": ("VLSFO_AEFUJ_USD", "Fujairah VLSFO bunker"),
             "HSFO": ("HSFO_AEFUJ_USD", "Fujairah HSFO bunker"),
             "MGO": ("MGO_AEFUJ_USD", "Fujairah MGO bunker")}


def fujairah():
    """Returns a list of quotes. The public table lists, for the latest trading day, each
    grade as: price, change, high - low, (spread)  i.e. five numbers per grade."""
    html = get(FUJ_URL, "shipandbunker.html", browser=True)
    html = re.sub(r"(?is)<(script|style|noscript)\b.*?</\1>", " ", html)
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"&nbsp;|&#160;", " ", text)
    text = re.sub(r"&(?:#9660|#9650);", lambda m: "v" if m.group(0) == "&#9660;" else "^", text)
    text = re.sub(r"\s+", " ", text)
    h = re.search(r"Date ((?:[A-Za-z]+\s+)+?)(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), ([A-Z][a-z]{2}) (\d{1,2})\b", text)
    if not h:
        for k in [m.start() for m in re.finditer("Latest Prices", text)][:2]:
            print(f"DEBUG shipandbunker near 'Latest Prices': {text[k:k+500]!r}", file=sys.stderr)
        raise RuntimeError("could not find the price table header and first row")
    cols = h.group(1).split()
    mon, day = h.group(2), int(h.group(3))
    if mon not in MON:
        raise RuntimeError(f"unrecognised month {mon!r}")
    row = text[h.end():]
    nxt = re.search(r"(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d{1,2}\b", row)
    row = row[:nxt.start()] if nxt else row[:400]
    nums = re.findall(r"[\d,]+\.\d{2}", row)
    nums = [float(n.replace(",", "")) for n in nums]
    grade_cols = [c for c in cols if c != "Scrubber" and c != "Spread"]
    if len(nums) < 5 * len(grade_cols):
        raise RuntimeError(f"expected {5 * len(grade_cols)} numbers for {grade_cols}, found {len(nums)}")
    d = datetime.date(NOW.year, MON[mon], day)
    if d > NOW.date() + datetime.timedelta(days=1):
        d = datetime.date(NOW.year - 1, MON[mon], day)
    down = {i: ("v" in seg) for i, seg in enumerate(re.split(r"[\d,]+\.\d{2}", row))}  # arrows sit between numbers
    out = []
    for i, c in enumerate(grade_cols):
        if c not in FUJ_CODES:
            continue
        price, chg = nums[i * 5], nums[i * 5 + 1]
        if not 100 <= price <= 4000:
            raise RuntimeError(f"{c} price {price} outside the plausible range")
        code, label = FUJ_CODES[c]
        q = {"code": code, "label": label, "price": price, "unit": "$ per tonne",
             "as_of": d.isoformat() + "T00:00:00Z", "source": "Ship & Bunker", "url": FUJ_URL, "group": "gulf"}
        arrow_seg = down.get(i * 5 + 1, False)
        q["change_abs"] = -chg if arrow_seg else chg
        out.append(q)
    if not out:
        raise RuntimeError("no recognised grades in the table")
    return out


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


# A quote that cannot be refreshed keeps its last value and is flagged, so the site can
# show "last known" with its own date instead of a blank.
def mark_carried(quotes, fresh):
    for q in quotes:
        if q["code"] not in fresh:
            q["carried"] = True
        else:
            q.pop("carried", None)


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
    jobs.append(("FUJAIRAH", fujairah, 11))               # polite: about twice a day
    jobs.append(("DUBAI_IMF_M", dubai_monthly, 20))       # monthly series

    for code, fn, min_hours in jobs:
        probe = "VLSFO_AEFUJ_USD" if code == "FUJAIRAH" else code
        if not FIX and min_hours and hours_since(existing, probe) < min_hours and probe in old:
            status[code] = "ok (not due)"
            continue
        try:
            res = fn()
            for q in (res if isinstance(res, list) else [res]):
                q["fetched_utc"] = iso(NOW)
                fresh[q["code"]] = q
                print(f"{q['code']}: {q['price']} as_of={q['as_of']}")
            status[code] = "ok"
        except Exception as e:  # noqa: BLE001 - report every failure, keep going
            status[code] = f"failed: {str(e)[:200]}"
            print(f"WARNING {code}: {status[code]}", file=sys.stderr)

    quotes, seen = [], set()
    for q in list(fresh.values()) + list(old.values()):
        if q["code"] not in seen:
            seen.add(q["code"])
            quotes.append(q)
    mark_carried(quotes, fresh)
    order = [a[1] for a in YAHOO] + ["VLSFO_AEFUJ_USD", "HSFO_AEFUJ_USD", "MGO_AEFUJ_USD", "DUBAI_IMF_M"]
    quotes.sort(key=lambda q: order.index(q["code"]) if q["code"] in order else 99)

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
