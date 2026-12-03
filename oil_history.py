#!/usr/bin/env python3
"""
oil_history.py - daily Brent and WTI spot history from the EIA, for the homepage chart.

Writes data/history/oil-daily.json:
  {"source": "...", "brent": [["YYYY-MM-DD", price], ...], "wti": [...], "_updated": "..."}
Dates are the EIA's own observation dates (not the day this script ran), oldest first.
Env: EIA_API_KEY (required), EIA_BASE (tests only).
If one series fails its previous values are kept; if both fail the file is left untouched
and the script exits 1.
"""
import json, os, re, sys, urllib.request, urllib.parse, urllib.error, datetime
from pathlib import Path

OUT = Path("data/history/oil-daily.json")
BASE = os.environ.get("EIA_BASE", "https://api.eia.gov").rstrip("/")
SERIES = {"brent": "PET.RBRTE.D", "wti": "PET.RWTC.D"}
KEEP = 500  # about two years of trading days


def fetch(series_id, key):
    q = urllib.parse.urlencode({"api_key": key, "data[0]": "value", "sort[0][column]": "period",
                                "sort[0][direction]": "desc", "offset": 0, "length": KEEP})
    url = "%s/v2/seriesid/%s?%s" % (BASE, series_id, q)
    req = urllib.request.Request(url, headers={"User-Agent": "contango-energy-bot (+https://github.com/pacho064/Contango)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.loads(r.read())
    rows = (data.get("response") or {}).get("data") or []
    out = {}
    for r_ in rows:
        p, v = str(r_.get("period", "")), r_.get("value")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", p):
            continue
        try:
            v = float(v)
        except (TypeError, ValueError):
            continue
        if v > 0:
            out[p] = round(v, 2)
    if not out:
        raise ValueError("no usable rows")
    return [[d, out[d]] for d in sorted(out)]


def main():
    key = os.environ.get("EIA_API_KEY", "").strip()
    if not key:
        print("ERROR: EIA_API_KEY not set", file=sys.stderr); return 1
    try:
        prev = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception:
        prev = {}
    res, ok = {}, 0
    for name, sid in SERIES.items():
        try:
            res[name] = fetch(sid, key); ok += 1
            print("%s: %d rows, latest %s" % (name, len(res[name]), res[name][-1][0]))
        except (urllib.error.URLError, ValueError, TimeoutError, OSError) as e:
            print("WARNING %s failed: %s" % (name, type(e).__name__), file=sys.stderr)
            res[name] = prev.get(name, [])
    if ok == 0:
        print("ERROR: nothing fetched; file left untouched", file=sys.stderr); return 1
    body = {"source": "EIA spot prices (Europe Brent RBRTE, Cushing WTI RWTC), dates are EIA observation dates",
            "brent": res["brent"], "wti": res["wti"]}
    if all(prev.get(k) == body[k] for k in ("brent", "wti")):
        print("No change."); return 0
    body["_updated"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(body, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
