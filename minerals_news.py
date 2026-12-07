"""Contango Energy: critical-minerals headlines -> data/minerals-news.json

Headlines only: title as the outlet wrote it, link, outlet name, publication time,
and the topic query that found it. No summaries, no rewriting, no AI.
Source: Google News RSS search (no key). Each item keeps the publisher Google reports.
Items without a parseable time are dropped. If every query fails the script exits
non-zero and the previous file is left untouched.
"""
import json, re, sys, html, time, datetime, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

OUT = Path("data/minerals-news.json")
WINDOW_DAYS = 10
MAX_ITEMS = 80
TOPICS = [
    ("Rare earths", 'rare earth OR "rare earths" magnets export controls'),
    ("Battery metals", 'cobalt OR lithium OR nickel export quota OR price OR ban'),
    ("Minor metals", 'gallium OR germanium OR antimony OR tungsten OR graphite'),
    ("Policy", '"critical minerals" stockpile OR "price floor" OR "Project Vault" OR tariff OR "Section 232"'),
    ("Supply chain", '"critical minerals" China OR Congo OR Indonesia OR Australia deal OR supply'),
]
RELEVANT = re.compile(r"critical mineral|rare.?earth|lithium|cobalt|nickel|graphite|gallium|germanium|antimony|tungsten|copper|magnet|manganese|vanadium", re.I)
EXCLUDE = re.compile(r"\b(ratio|per share|EBITDA|equity|liabilities|dividends?|photocatal\w*|enterprise value|book value)\b|stock price|company profile|quote &|\b(CSE|NEO|ASX|TSXV|NYSE|NASDAQ):", re.I)
BLOCK_OUTLETS = {"TradingView", "Facebook", "Bioengineer.org", "Dealroom", "Kalkine", "MarketScreener", "Investing.com", "Britannica", "Nature", "Wikipedia", "Yahoo! Finance Canada", "Simply Wall St"}
PER_OUTLET = 4
UA = {"User-Agent": "Mozilla/5.0 (compatible; ContangoBot/1.0; +https://contango-energy.com)"}

def fetch(q):
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:%dd" % WINDOW_DAYS, "hl": "en-US", "gl": "US", "ceid": "US:en"})
    last = None
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
                return r.read()
        except Exception as e:
            last = e; time.sleep(2 + a * 3)
    raise last

def parse(xml, topic):
    out = []
    root = ET.fromstring(xml)
    for it in root.iter("item"):
        title = html.unescape((it.findtext("title") or "").strip())
        link = (it.findtext("link") or "").strip()
        pub = it.findtext("pubDate")
        src = it.find("source")
        outlet = (src.text or "").strip() if src is not None else ""
        if outlet and title.endswith(" - " + outlet): title = title[: -len(outlet) - 3].strip()
        if not (title and link and pub and outlet): continue
        try: dt = parsedate_to_datetime(pub).astimezone(datetime.timezone.utc)
        except Exception: continue
        if outlet in BLOCK_OUTLETS or EXCLUDE.search(title) or not RELEVANT.search(title): continue
        out.append({"title": title, "url": link, "outlet": outlet, "published": dt.strftime("%Y-%m-%dT%H:%M:%SZ"), "topic": topic})
    return out

def main():
    now = datetime.datetime.now(datetime.timezone.utc)
    cutoff = now - datetime.timedelta(days=WINDOW_DAYS)
    items, status = {}, {}
    for topic, q in TOPICS:
        try:
            got = parse(fetch(q), topic); status[topic] = {"ok": True, "items": len(got)}
            for g in got:
                key = re.sub(r"\W+", " ", g["title"].lower())[:90]
                if key not in items: items[key] = g
        except Exception as e:
            status[topic] = {"ok": False, "error": str(e)[:120]}; print("WARN", topic, e, file=sys.stderr)
    if not any(s["ok"] for s in status.values()):
        print("all queries failed", file=sys.stderr); sys.exit(1)
    rows = [r for r in items.values() if r["published"] >= cutoff.strftime("%Y-%m-%dT%H:%M:%SZ") and r["published"] <= now.strftime("%Y-%m-%dT%H:%M:%SZ")]
    rows.sort(key=lambda r: r["published"], reverse=True)
    per, kept = {}, []
    for r in rows:
        per[r["outlet"]] = per.get(r["outlet"], 0) + 1
        if per[r["outlet"]] <= PER_OUTLET: kept.append(r)
    rows = kept[:MAX_ITEMS]
    if not rows:
        print("no items; leaving previous file", file=sys.stderr); sys.exit(1)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"generated_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "source": "Google News RSS search, publisher as reported by Google", "window_days": WINDOW_DAYS, "status": status, "items": rows}, indent=1, ensure_ascii=False))
    print("wrote", len(rows), "items")
if __name__ == "__main__": main()

