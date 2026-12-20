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
# Exporters whose own reports are used for importers that stay silent (mirror of the mirror).
# Many big exporters (Qatar, UAE, Oman, Saudi Arabia) publish nothing, so results are partial.
EXPORTERS = [(842, "USA"), (36, "Australia"), (458, "Malaysia"), (360, "Indonesia"), (643, "Russian Federation"),
             (566, "Nigeria"), (12, "Algeria"), (579, "Norway"), (24, "Angola"), (598, "Papua New Guinea"),
             (780, "Trinidad and Tobago"), (124, "Canada"), (818, "Egypt"), (604, "Peru"), (508, "Mozambique"),
             (96, "Brunei Darussalam"), (31, "Azerbaijan"), (364, "Iran"), (795, "Turkmenistan"), (682, "Saudi Arabia"),
             (784, "United Arab Emirates"), (634, "Qatar"), (512, "Oman"), (414, "Kuwait"), (48, "Bahrain")]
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


SILENT_CODES = {356, 50, 792, 616}


def exporter_side_all(hs):
    """One pass over the exporters: {importer_code: {exporter_code: (name, row, year)}} for importers that stay silent.
    Each exporter is queried once per year (all partners) and the latest year with data is kept."""
    found = {}
    for ecode, ename in EXPORTERS:
        for y in YEARS:
            try:
                rows, _ = ct.fetch("A", [str(y)], reporterCode=ecode, flowCode="X", cmdCode=hs)
            except ct.ApiError:
                continue
            rs = [r for r in rows if ct.year_of(r) == y and int(r["partnerCode"]) in SILENT_CODES and ct.value(r)]
            if rs:
                for r in rs:
                    found.setdefault(int(r["partnerCode"]), {})[ecode] = (ename, r, y)
                break
    return found


def main():
    prev = {}
    try:
        prev = json.load(open(OUT))
    except Exception:
        pass
    out_products, errors, ok = [], [], 0
    prev_rows = {(pp.get("hs"), r.get("importer_code")): r for pp in prev.get("products", []) for r in pp.get("importers", [])}
    for hs, short, desc in PRODUCTS:
        rows_out, silent = [], []
        xs = exporter_side_all(hs)
        for code, name in IMPORTERS:
            try:
                y, world, parts = importer_rows(hs, code)
            except ct.ApiError as e:
                errors.append("%s %s: %s" % (hs, name, str(e)[:200]))
                old = prev_rows.get((hs, code))
                if old:
                    rows_out.append(old)  # keep the last good row (it carries its own year) rather than dropping the buyer
                continue
            if not parts:
                best = {ec: (v[0], v[1]) for ec, v in xs.get(code, {}).items()}
                years = {ec: v[2] for ec, v in xs.get(code, {}).items()}
                silent.append(name)
                if best and sum(ct.value(r) for _, r in best.values()) >= 10e6:
                    tot = sum(ct.value(r) for _, r in best.values())
                    top = sorted(({"origin": n2, "origin_code": ec, "usd": int(ct.value(r)),
                                   "tonnes": int(r["netWgt"]) if isinstance(r.get("netWgt"), (int, float)) and r["netWgt"] > 0 else None,
                                   "share_pct_computed": ct.pct(ct.value(r), tot), "year": years[ec]} for ec, (n2, r) in best.items()),
                                 key=lambda o: -o["usd"])[:TOP]
                    rows_out.append({"importer": name, "importer_code": code, "year": max(years.values()),
                                     "total_usd": int(tot), "total_tonnes": None, "basis": "exporter_reports",
                                     "basis_note": "Built from exporters' own reports; Qatar, UAE, Oman and others that do not report are missing, so this is a floor and shares are of the reported sum.",
                                     "top_origins": top})
                    ok += 1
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
           "note": "Origins are as reported by each importer. Exporters that do not report to Comtrade (e.g. Qatar, UAE, Oman) appear only through their buyers. Values are customs values in USD; the tonnes fields hold net weight in kilograms (divide by 1e9 for million tonnes).",
           "products": out_products, "errors": errors}
    os.makedirs("data", exist_ok=True)
    json.dump(out, open(OUT + ".tmp", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(OUT + ".tmp", OUT)
    ct.log("Wrote %s (%d importer-products, %d errors)" % (OUT, ok, len(errors)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
