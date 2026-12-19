#!/usr/bin/env python3
"""
comtrade_update.py - critical-minerals trade flows from UN Comtrade.

Writes data/critical-minerals.json for critical-minerals.html.

For each HS 6-digit code in COMMODITIES it records:
  us_imports    US imports by origin: latest year top origins + 5-year China share
  world_exports reported exports by exporter, latest year (top exporters, China
                share, top-3 share, HHI)
  china_monthly China's monthly exports to the world, 36 months (key mode only)

Only reported figures and plain arithmetic on them (shares, sums, HHI, 12-month
vs prior 12-month change). Every derived field is named *_computed. Nothing is
estimated or filled in; a figure that cannot be computed is null.

Access:
  COMTRADE_API_KEY set   -> authenticated endpoint (free key from
                            comtradedeveloper.un.org, product "comtrade - v1").
                            Multi-period calls, names included, monthly series.
  no key                 -> public preview endpoint (no registration; 500-row
                            cap, one period per call, no monthly series).

Failure policy: a section that fails keeps its previous values, marked
retained=true. If nothing succeeds the script exits 1 and leaves the file alone.
The key is only ever sent as a header and is never printed.

Env (tests): COMTRADE_URL replaces https://comtradeapi.un.org, COMTRADE_SLEEP
seconds between calls (default 1.5).
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

OUT = "data/critical-minerals.json"
BASE = os.environ.get("COMTRADE_URL", "https://comtradeapi.un.org").rstrip("/")
KEY = os.environ.get("COMTRADE_API_KEY", "").strip()
SLEEP = float(os.environ.get("COMTRADE_SLEEP", "1.5"))
UA = "contango-energy-bot (+https://github.com/pacho064/Contango)"
PREVIEW_CAP = 500
US, CHINA, WORLD = 842, 156, 0
EXCLUDE_CODES = {0, 97}  # World (used as the total), EU aggregate

# (hs6, short name, group, caution shown on the page)
COMMODITIES = [
    ("280530", "Rare-earth metals, scandium, yttrium", "Rare earths & magnets",
     "Metals only. Individual elements (dysprosium, terbium...) are not separable at HS6."),
    ("284690", "Rare-earth compounds incl. oxides", "Rare earths & magnets",
     "Includes oxides; excludes cerium compounds (2846.10). Elements are not separable at HS6."),
    ("850511", "Permanent magnets, metal", "Rare earths & magnets",
     "All metal permanent magnets, not only NdFeB; the best HS proxy for rare-earth magnets."),
    ("250410", "Natural graphite, powder or flakes", "Battery materials", ""),
    ("283691", "Lithium carbonates", "Battery materials", ""),
    ("810520", "Cobalt unwrought, mattes, powders", "Battery materials", ""),
    ("282200", "Cobalt oxides and hydroxides", "Battery materials", ""),
    ("811292", "Gallium, germanium and others, unwrought", "Semiconductor & defence metals",
     "A basket (gallium, germanium, hafnium, indium, niobium, rhenium, vanadium...); not gallium alone."),
    ("811010", "Antimony, unwrought and powders", "Semiconductor & defence metals", ""),
    ("261710", "Antimony ores and concentrates", "Semiconductor & defence metals", ""),
    ("261100", "Tungsten ores and concentrates", "Semiconductor & defence metals", ""),
    ("810194", "Tungsten, unwrought", "Semiconductor & defence metals", ""),
]

# Fallback names when a response carries no descriptions (preview tier).
NAMES = {
    156: "China", 842: "United States", 344: "Hong Kong", 446: "Macao", 392: "Japan",
    410: "Rep. of Korea", 490: "Other Asia, nes", 276: "Germany", 251: "France",
    380: "Italy", 826: "United Kingdom", 124: "Canada", 484: "Mexico", 76: "Brazil",
    36: "Australia", 356: "India", 704: "Viet Nam", 458: "Malaysia", 764: "Thailand",
    360: "Indonesia", 608: "Philippines", 643: "Russian Federation", 710: "South Africa",
    180: "Dem. Rep. of the Congo", 894: "Zambia", 508: "Mozambique", 450: "Madagascar",
    104: "Myanmar", 418: "Lao People's Dem. Rep.", 496: "Mongolia", 398: "Kazakhstan",
    860: "Uzbekistan", 792: "Türkiye", 757: "Switzerland", 528: "Netherlands",
    56: "Belgium", 724: "Spain", 620: "Portugal", 616: "Poland", 203: "Czechia",
    752: "Sweden", 246: "Finland", 578: "Norway", 152: "Chile", 604: "Peru",
    32: "Argentina", 862: "Venezuela", 566: "Nigeria", 818: "Egypt", 682: "Saudi Arabia",
    784: "United Arab Emirates", 634: "Qatar", 376: "Israel", 702: "Singapore",
    554: "New Zealand", 233: "Estonia", 703: "Slovakia", 348: "Hungary", 642: "Romania",
    100: "Bulgaria", 40: "Austria", 208: "Denmark", 372: "Ireland", 300: "Greece",
}


def log(msg):
    print(msg, flush=True)


class ApiError(Exception):
    pass


def http_json(url, headers=None):
    last = None
    for attempt in range(1, 5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json", **(headers or {})})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            last = "HTTP %s" % e.code
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                wait = 5 * attempt
                ra = e.headers.get("Retry-After") if e.headers else None
                if ra and ra.isdigit():
                    wait = min(int(ra), 60)
                time.sleep(wait if SLEEP else 0)
                continue
            body = ""
            try:
                body = e.read().decode("utf-8", "replace")[:200]
            except Exception:
                pass
            raise ApiError("%s %s" % (last, body))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as e:
            last = type(e).__name__
            if attempt < 4:
                time.sleep(5 * attempt if SLEEP else 0)
                continue
            raise ApiError(last)
    raise ApiError(last or "failed")


def endpoint(freq):
    if KEY:
        return "%s/data/v1/get/C/%s/HS" % (BASE, freq)
    return "%s/public/v1/preview/C/%s/HS" % (BASE, freq)


def fetch(freq, periods, **params):
    """Return (rows, truncated). Chunks periods to the endpoint's per-call limit."""
    per = 12 if KEY else 1
    rows, truncated = [], False
    for i in range(0, len(periods), per):
        q = {
            "period": ",".join(periods[i:i + per]),
            "partner2Code": "0", "customsCode": "C00", "motCode": "0",
            "includeDesc": "true",
        }
        q.update({k: str(v) for k, v in params.items()})
        url = endpoint(freq) + "?" + urllib.parse.urlencode(q)
        headers = {"Ocp-Apim-Subscription-Key": KEY} if KEY else {}
        data = http_json(url, headers)
        if not isinstance(data, dict):
            raise ApiError("unexpected response")
        if data.get("error"):
            raise ApiError("api error: %s" % str(data["error"])[:150])
        got = data.get("data")
        if got is None:
            raise ApiError("no data field")
        if not KEY and len(got) >= PREVIEW_CAP:
            truncated = True
        rows.extend(got)
        time.sleep(SLEEP)
    return clean(rows), truncated


def clean(rows):
    """Keep only the all-modes / all-customs / world-second-partner aggregate rows."""
    out, seen = [], set()
    for r in rows:
        if r.get("motCode") not in (0, "0", None):
            continue
        if r.get("customsCode") not in ("C00", None):
            continue
        if r.get("partner2Code") not in (0, "0", None):
            continue
        key = (r.get("reporterCode"), r.get("partnerCode"), r.get("period") or r.get("refYear"), r.get("flowCode"))
        if key in seen:
            raise ApiError("duplicate rows for %s: breakdown not collapsed" % (key,))
        seen.add(key)
        out.append(r)
    return out


def value(r):
    v = r.get("primaryValue")
    if v is None:
        v = r.get("cifvalue") if r.get("flowCode") == "M" else r.get("fobvalue")
    if isinstance(v, (int, float)) and v >= 0:
        return float(v)
    return None


def name_of(r, who):
    code = int(r.get(who + "Code"))
    return r.get(who + "Desc") or NAMES.get(code) or r.get(who + "ISO") or ("Code %d" % code)


def is_aggregate_partner(r):
    return r.get("isAggregate") is True or int(r.get("partnerCode")) in EXCLUDE_CODES


def pct(a, b):
    if a is None or not b:
        return None
    return round(a / b * 100, 1)


def year_of(r):
    y = r.get("refYear") or r.get("period")
    try:
        return int(str(y)[:4])
    except (TypeError, ValueError):
        return None


# ---------- sections ----------

def section_us_imports(hs):
    now_y = datetime.now(timezone.utc).year
    years = [str(y) for y in range(now_y - 5, now_y)]
    rows, truncated = fetch("A", years, reporterCode=US, flowCode="M", cmdCode=hs)
    if truncated:
        raise ApiError("preview response truncated at %d rows" % PREVIEW_CAP)
    by_year = {}
    for r in rows:
        y = year_of(r)
        if y is not None and value(r) is not None:
            by_year.setdefault(y, []).append(r)
    series, latest = [], None
    for y in sorted(by_year):
        rs = by_year[y]
        world = [value(r) for r in rs if int(r["partnerCode"]) == WORLD]
        partners = [r for r in rs if not is_aggregate_partner(r)]
        total = world[0] if world else (sum(value(r) for r in partners) or None)
        if not total:
            continue
        cn = next((value(r) for r in partners if int(r["partnerCode"]) == CHINA), 0.0)
        series.append({"year": y, "total_usd": int(total), "china_usd": int(cn),
                       "china_share_pct_computed": pct(cn, total),
                       "total_from_world_row": bool(world)})
        latest = y
    if latest is None:
        raise ApiError("no US import data in %s-%s" % (years[0], years[-1]))
    rs = [r for r in by_year[latest] if not is_aggregate_partner(r)]
    rs.sort(key=lambda r: value(r), reverse=True)
    total = next(s["total_usd"] for s in series if s["year"] == latest)
    top = [{"partner": name_of(r, "partner"), "partner_code": int(r["partnerCode"]),
            "usd": int(value(r)), "share_pct_computed": pct(value(r), total)} for r in rs[:6]]
    return {"latest_year": latest, "total_usd": total, "top_origins": top, "series": series[-5:]}


MAJOR_REPORTERS = [156, 842, 344, 446, 392, 410, 490, 276, 251, 380, 826, 124, 484, 76, 36, 356, 704, 458,
                   764, 360, 608, 643, 710, 180, 894, 508, 450, 104, 418, 496, 398, 860, 792, 757, 528, 56,
                   724, 620, 616, 203, 752, 246, 578, 152, 604, 32, 566, 818, 682, 784, 702, 554, 40, 208,
                   372, 300, 100, 642, 348, 233, 703]


def exporter_rows(hs, year):
    """Exporter rows for one year. Tries (1) all reporters, (2) one call with an explicit
    list of major reporters, (3) the same list in chunks of 10. Returns (rows, label, problems)."""
    base = dict(flowCode="X", partnerCode=WORLD, cmdCode=hs)
    chunks = [MAJOR_REPORTERS[i:i + 10] for i in range(0, len(MAJOR_REPORTERS), 10)]
    attempts = [("all reporters", [{}]),
                ("major reporters", [{"reporterCode": ",".join(map(str, MAJOR_REPORTERS))}]),
                ("major reporters in chunks", [{"reporterCode": ",".join(map(str, c))} for c in chunks])]
    problems = []
    for label, extras in attempts:
        rows = []
        try:
            for extra in extras:
                got, truncated = fetch("A", [str(year)], **base, **extra)
                if truncated:
                    raise ApiError("preview response truncated at %d rows" % PREVIEW_CAP)
                rows.extend(got)
        except ApiError as e:
            problems.append("%s: %s" % (label, e))
            log("    %s %s (%s): %s" % (hs, year, label, e))
            continue
        rs = []
        for r in rows:
            if year_of(r) != year or value(r) is None:
                continue
            # The World-partner row is itself flagged isAggregate; only exclude aggregate reporters by code.
            if int(r["reporterCode"]) in EXCLUDE_CODES:
                continue
            if value(r) > 0:
                rs.append(r)
        log("    %s %s (%s): %d raw rows, %d usable" % (hs, year, label, len(rows), len(rs)))
        if rs:
            return rs, label, problems
        problems.append("%s: %d raw rows, none usable" % (label, len(rows)))
    return [], None, problems


def section_world_exports(hs, year):
    rs, how, notes = [], None, []
    for y in (year, year - 1):
        rs, how, problems = exporter_rows(hs, y)
        notes.append("%s -> %s" % (y, " | ".join(problems) or "no rows"))
        if rs:
            year = y
            break
    if not rs:
        raise ApiError("no exporter rows; " + " ; ".join(notes))
    rs.sort(key=lambda r: value(r), reverse=True)
    total = sum(value(r) for r in rs)
    shares = [value(r) / total * 100 for r in rs]
    cn = next((value(r) for r in rs if int(r["reporterCode"]) == CHINA), 0.0)
    return {
        "year": year, "reporters_count": len(rs),
        "coverage": how,
        "total_reported_usd_computed": int(total),
        "top_exporters": [{"reporter": name_of(r, "reporter"), "reporter_code": int(r["reporterCode"]),
                           "usd": int(value(r)), "share_pct_computed": round(s, 1)}
                          for r, s in zip(rs[:6], shares[:6])],
        "china_share_pct_computed": pct(cn, total),
        "top3_share_pct_computed": round(sum(shares[:3]), 1),
        "hhi_computed": int(round(sum(s * s for s in shares))),
    }


def month_list(n=36):
    t = datetime.now(timezone.utc)
    y, m = t.year, t.month - 1  # last complete calendar month
    out = []
    for _ in range(n):
        if m == 0:
            y, m = y - 1, 12
        out.append("%04d%02d" % (y, m))
        m -= 1
    return sorted(out)


def section_china_monthly(hs):
    periods = month_list(36)
    rows, _ = fetch("M", periods, reporterCode=CHINA, flowCode="X", partnerCode=WORLD, cmdCode=hs)
    got = {}
    for r in rows:
        p = str(r.get("period") or "")
        if p in periods and value(r) is not None:
            nw = r.get("netWgt")
            got[p] = (value(r), nw if isinstance(nw, (int, float)) and nw >= 0 else None)
    if not got:
        raise ApiError("no monthly China export rows")
    latest = max(got)
    idx = periods.index(latest)
    last12 = periods[idx - 11: idx + 1] if idx >= 11 else []
    prev12 = periods[idx - 23: idx - 11] if idx >= 23 else []
    l12 = sum(got[p][0] for p in last12) if last12 and all(p in got for p in last12) else None
    p12 = sum(got[p][0] for p in prev12) if prev12 and all(p in got for p in prev12) else None
    chg = round((l12 / p12 - 1) * 100, 1) if l12 is not None and p12 else None
    return {
        "latest_period": latest,
        "last12_usd_computed": int(l12) if l12 is not None else None,
        "prior12_usd_computed": int(p12) if p12 is not None else None,
        "change_pct_computed": chg,
        "series": [{"period": p, "usd": int(got[p][0]), "net_kg": got[p][1]} for p in sorted(got)],
    }


def load_previous():
    try:
        with open(OUT, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}


def main():
    log("Comtrade mode: %s" % ("authenticated" if KEY else "public preview (no key)"))
    prev = load_previous()
    prev_by_hs = {c.get("hs"): c for c in prev.get("commodities", [])}
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    errors, ok_sections, commodities = [], 0, []

    for hs, name, group, caution in COMMODITIES:
        old = prev_by_hs.get(hs, {})
        entry = {"hs": hs, "name": name, "group": group, "caution": caution}

        def run(label, fn, *args):
            nonlocal ok_sections
            try:
                res = fn(*args)
                entry[label] = res
                ok_sections += 1
                log("  %s %s ok" % (hs, label))
            except (ApiError, KeyError, ValueError, TypeError) as e:
                msg = "%s %s: %s" % (hs, label, str(e)[:600])
                errors.append(msg)
                log("  FAIL " + msg)
                if old.get(label):
                    kept = dict(old[label])
                    kept["retained"] = True
                    kept["retained_from_utc"] = prev.get("generated_utc")
                    entry[label] = kept

        run("us_imports", section_us_imports, hs)
        year = (entry.get("us_imports") or {}).get("latest_year")
        if year:
            run("world_exports", section_world_exports, hs, year)
        else:
            errors.append("%s world_exports: skipped (no US year)" % hs)
            if old.get("world_exports"):
                kept = dict(old["world_exports"])
                kept["retained"] = True
                kept["retained_from_utc"] = prev.get("generated_utc")
                entry["world_exports"] = kept
        if KEY:
            run("china_monthly", section_china_monthly, hs)
        commodities.append(entry)

    if ok_sections == 0:
        log("No section succeeded; leaving %s untouched." % OUT)
        for e in errors:
            log("  " + e)
        return 1

    out = {
        "generated_utc": now,
        "source": "UN Comtrade (comtradeapi.un.org), HS 6-digit, all modes of transport, world as second partner",
        "mode": "authenticated" if KEY else "preview",
        "commodities": commodities,
        "errors": errors,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(tmp, OUT)
    log("Wrote %s: %d sections ok, %d errors" % (OUT, ok_sections, len(errors)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
