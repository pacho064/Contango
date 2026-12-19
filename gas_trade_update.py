#!/usr/bin/env python3
"""
gas_trade_update.py - who buys gas from whom, from UN Comtrade importer reports.

Writes data/gas-trade.json for the Gas page buyer matrix.

For each gas product (HS 6-digit) and each major importer that reports to Comtrade it
records the importer's imports by origin country for the latest available year
(2025, else 2024; the year is stored per importer). Mirror data: exporters such as
Qatar, UAE and Oman publish little to Comtrade, so buyer-side reports are used.

Only reported figures and plain arithmetic (shares, sums). Derived fields end in
_computed. Importers that do not report are listed, not estimated. Quantities are
net weight, reported in kg (LNG and LPG are not given in energy units).

Env: COMTRADE_API_KEY optional (public preview works), COMTRADE_SLEEP between calls.
"""
import json, os, sys, time
from datetime import datetime, timezone
import comtrade_update as ct

OUT = "data/gas-trade.json"
PRODUCTS = [
    ("271111", "LNG", "Natural gas, liquefied"),
    ("271121", "Pipeline gas", "Natural gas, gaseous"),
    ("271112", "Propane", "Propane, liquefied"),
    ("271113", "Butanes", "Butanes, liquefied"),
]
IMPORTERS = [(392, "Japan"), (410, "South Korea"), (156, "China"), (490, "Taiwan"), (356, "India"),
             (251, "France"), (724, "Spain"), (380, "Italy"), (528, "Netherlands"), (826, "United Kingdom"),
             (276, "Germany"), (56, "Belgium"), (792, "Türkiye"), (616, "Poland"), (842, "United States"),
             (764, "Thailand"), (702, "Singapore"), (50, "Bangladesh"), (586, "Pakistan"), (76, "Brazil")]
YEARS = [2025, 2024]
TOP = 8


def importer_rows(hs, code):
    for y in YEARS:
        rows, trunc = ct.fetch("A", [str(y)], reporterCode=code, flowCode="M", cmdCode=hs)
        rs = [r for r in rows if ct.year_of(r) == y and ct.value(r)]
        world = next((r for r in rs if int(r["partnerCode"]) == 0), None)
        parts = [r for r in rs if int(r["partnerCode"]) not in ct.EXCLUDE_CODES]
        if world and parts:
            return y, world, parts
    return None, None, []


def main():
    prev = {}
    try:
        prev = json.load(open(OUT))
    except Exception:
        pass
    out_products, errors, ok = [], [], 0
    for hs, short, desc in PRODUCTS:
        rows_out, silent = [], []
        for code, name in IMPORTERS:
            try:
                y, world, parts = importer_rows(hs, code)
            except ct.ApiError as e:
                errors.append("%s %s: %s" % (hs, name, str(e)[:200]))
                continue
            if not parts:
                silent.append(name)
                continue
            ok += 1
            total = ct.value(world)
            parts.sort(key=lambda r: ct.value(r), reverse=True)
            top = [{"origin": ct.name_of(r, "partner"), "origin_code": int(r["partnerCode"]),
                    "usd": int(ct.value(r)),
                    "tonnes": int(r["netWgt"]) if isinstance(r.get("netWgt"), (int, float)) and r["netWgt"] > 0 else None,
                    "share_pct_computed": ct.pct(ct.value(r), total)} for r in parts[:TOP]]
            rows_out.append({"importer": name, "importer_code": code, "year": y,
                             "total_usd": int(total),
                             "total_tonnes": int(world["netWgt"]) if isinstance(world.get("netWgt"), (int, float)) and world["netWgt"] > 0 else None,
                             "top_origins": top})
        agg = {}
        for r in rows_out:
            for o in r["top_origins"]:
                agg[o["origin"]] = agg.get(o["origin"], 0) + o["usd"]
        rows_out.sort(key=lambda r: r["total_usd"], reverse=True)
        out_products.append({"hs": hs, "short": short, "desc": desc, "importers": rows_out,
                             "not_reporting": silent,
                             "origin_totals_usd_computed": dict(sorted(agg.items(), key=lambda kv: -kv[1])[:12])})
        ct.log("%s %s: %d importers, silent: %s" % (hs, short, len(rows_out), ", ".join(silent)))
    if ok == 0:
        ct.log("Nothing fetched; leaving %s untouched. %s" % (OUT, errors[:3]))
        return 1
    out = {"generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "source": "UN Comtrade (comtradeapi.un.org), HS 6-digit, importer reports (mirror data), all modes of transport",
           "mode": "authenticated" if ct.KEY else "preview",
           "note": "Origins are as reported by each importer. Exporters that do not report to Comtrade (e.g. Qatar, UAE, Oman) appear only through their buyers. Values are customs values in USD; the "tonnes" fields hold net weight in kilograms (divide by 1e9 for million tonnes).",
           "products": out_products, "errors": errors}
    os.makedirs("data", exist_ok=True)
    json.dump(out, open(OUT + ".tmp", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(OUT + ".tmp", OUT)
    ct.log("Wrote %s (%d importer-products, %d errors)" % (OUT, ok, len(errors)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
