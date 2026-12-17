"""Contango X bot, step 1: find things worth posting and open a draft for each
as a GitHub issue labelled x-draft. Nothing is posted here; publish.py posts a
draft only after the owner comments /post on it.

Sources
  news     Google News RSS (energy queries in config.json) + data/minerals-news.json
           + data/news-feed.json, filtered to energy and strategic commodities
  prices   data/free-prices.json day moves past the thresholds in config.json
  gas      data/gas-storage.json, weekly EU storage line
  chokes   data/chokepoints-live.json, weekly transit line
  osp      data/osp.json when a new monthly cycle appears
  substack the Geopolitics of Commodities RSS feed, a thread per new piece

Rules carried over from the site: every number comes from a file or a headline,
with its source and date. Claude only rewrites a headline; if its text has a
number that the headline does not, the plain template is used instead.
Run with --dry to print drafts without touching GitHub or state."""
import datetime as dt, html, json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

from x_common import CONFIG, MARK, ROOT, claude, ensure_labels, gh, x_len

DRY = "--dry" in sys.argv
STATE_F = ROOT / "social" / "state.json"
NOW = dt.datetime.now(dt.timezone.utc)
UA = {"User-Agent": "Mozilla/5.0 (compatible; ContangoBot/1.0; +https://contango-energy.com)"}
REL = re.compile(CONFIG["relevant_regex"], re.I)
EXC = re.compile(CONFIG["exclude_regex"], re.I)
FLAGS = {"saudi": "🇸🇦", "iraq": "🇮🇶", "iran": "🇮🇷", "uae": "🇦🇪", "qatar": "🇶🇦", "kuwait": "🇰🇼", "oman": "🇴🇲",
         "china": "🇨🇳", "india": "🇮🇳", "russia": "🇷🇺", "us ": "🇺🇸", "u.s.": "🇺🇸", "japan": "🇯🇵", "eu ": "🇪🇺",
         "europe": "🇪🇺", "congo": "🇨🇩", "indonesia": "🇮🇩", "australia": "🇦🇺", "norway": "🇳🇴", "venezuela": "🇻🇪",
         "kazakhstan": "🇰🇿", "nigeria": "🇳🇬", "libya": "🇱🇾", "canada": "🇨🇦", "brazil": "🇧🇷", "guyana": "🇬🇾"}


def iso(t): return t.strftime("%Y-%m-%dT%H:%M:%SZ")
def parse_t(s):
    try: return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception: return None
def norm(s): return re.sub(r"\W+", " ", s.lower()).strip()[:90]
def load_json(rel):
    try: return json.loads((ROOT / rel).read_text())
    except Exception as e: print("WARN read", rel, e); return {}


# ---------------- candidates ----------------
def news_candidates():
    rows = []
    for topic, q in CONFIG["energy_queries"]:
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:1d", "hl": "en-US", "gl": "US", "ceid": "US:en"})
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
                root = ET.fromstring(r.read())
        except Exception as e:
            print("WARN rss", topic, e); continue
        for it in root.iter("item"):
            title = html.unescape((it.findtext("title") or "").strip())
            src = it.find("source"); outlet = (src.text or "").strip() if src is not None else ""
            if outlet and title.endswith(" - " + outlet): title = title[: -len(outlet) - 3].strip()
            try: t = parsedate_to_datetime(it.findtext("pubDate")).astimezone(dt.timezone.utc)
            except Exception: continue
            rows.append({"title": title, "outlet": outlet, "url": (it.findtext("link") or "").strip(), "t": t, "topic": topic})
        time.sleep(1)
    for r in load_json("data/minerals-news.json").get("items", []):
        t = parse_t(r.get("published", ""))
        if t: rows.append({"title": r["title"], "outlet": r.get("outlet", ""), "url": r["url"], "t": t, "topic": "Critical minerals · " + r.get("topic", "")})
    for r in load_json("data/news-feed.json").get("items", []):
        t = parse_t(r.get("t", ""))
        if t: rows.append({"title": r["title"], "outlet": r.get("source_name", ""), "url": r["url"], "t": t, "topic": "Headlines"})

    max_age = dt.timedelta(hours=CONFIG["news_max_age_hours"])
    top = {o.lower() for o in CONFIG["top_outlets"]}
    block = {o.lower() for o in CONFIG["block_outlets"]}
    out = []
    for r in rows:
        if not (r["title"] and r["outlet"] and r["url"]): continue
        if NOW - r["t"] > max_age or r["t"] > NOW + dt.timedelta(minutes=10): continue
        if r["outlet"].lower() in block or EXC.search(r["title"]) or not REL.search(r["title"]): continue
        low = r["title"].lower()
        score = sum(w for term, w in CONFIG["boost_terms"].items() if term in low)
        score += 3 if r["outlet"].lower() in top else 0
        score += 1 if NOW - r["t"] < dt.timedelta(hours=CONFIG["breaking_max_age_hours"]) else 0
        if score < CONFIG["min_news_score"]: continue
        r["score"] = score
        r["key"] = "news:" + norm(r["title"])
        out.append(r)
    # one per near-identical story: keep the best-scored
    best = {}
    for r in sorted(out, key=lambda r: (-r["score"], r["t"])):
        stem = " ".join(norm(r["title"]).split()[:6])
        best.setdefault(stem, r)
    return sorted(best.values(), key=lambda r: (-r["score"], -r["t"].timestamp()))


def news_text(r):
    breaking = NOW - r["t"] < dt.timedelta(hours=CONFIG["breaking_max_age_hours"]) and r["score"] >= 7
    flag = next((f for k, f in FLAGS.items() if k in (" " + r["title"].lower() + " ")), "")
    plain = f"{'🚨 ' if breaking else ''}{flag + ' ' if flag else ''}{r['title']} ({r['outlet']})".strip()
    prompt = f"""{CONFIG['style']}

Rewrite this single headline as one X post of at most 250 characters.
Use ONLY facts in the headline. Do not add numbers, names, places, causes or context that are not in it.
{'It is breaking (under two hours old): start with 🚨.' if breaking else 'Do not use 🚨.'}
Reply with the post text only.

Headline: {r['title']}
Outlet: {r['outlet']}"""
    txt = claude(prompt, 200)
    if txt:
        txt = txt.strip().strip('"').strip()
        nums_in = set(re.findall(r"\d+(?:[.,]\d+)?", r["title"]))
        nums_out = set(re.findall(r"\d+(?:[.,]\d+)?", txt))
        if not nums_out <= nums_in or x_len(txt) > 270 or "http" in txt:
            print("INFO model text rejected, using headline:", txt[:120]); txt = None
    return txt or plain


def fmt_num(v):
    return f"{v:,.2f}" if abs(v) < 1000 else f"{v:,.0f}"


def price_candidates():
    """One end-of-day 'movers' post: every instrument past its threshold, biggest first.
    Drafted only after 22:00 UTC so the US settlement is in."""
    if NOW.hour < 22: return []
    fp = load_json("data/free-prices.json"); movers = []
    for q in fp.get("quotes", []):
        thr = CONFIG["price_alerts"].get(q.get("code"))
        ch = q.get("change_pct_computed")
        if thr is None or ch is None or q.get("price") is None or abs(ch) < thr: continue
        if (q.get("as_of") or "")[:10] != NOW.strftime("%Y-%m-%d"): continue
        cur, _, per = q["unit"].partition(" per ")
        sym = {"$": "$", "EUR": "€", "USD": "$"}.get(cur, cur + " ")
        per = {"barrel": "bbl", "troy ounce": "oz", "pound": "lb", "gallon": "gal"}.get(per, per)
        short = q["label"].replace(" futures, front month", "").replace(" futures", "")
        movers.append((abs(ch), f"{'🟢' if ch > 0 else '🔴'} {short} {ch:+.1f}% · {sym}{fmt_num(q['price'])}/{per}", q))
    if not movers: return []
    movers.sort(key=lambda m: -m[0])
    day = NOW.strftime("%d %b")
    head = f"📊 Commodity movers, {day}:\n\n"
    tail = "\n\nFront-month futures vs previous close. Yahoo Finance (delayed); changes computed by Contango."
    lines = []
    for m in movers:
        if x_len(head + "\n".join(lines + [m[1]]) + tail) > 280: break
        lines.append(m[1])
    return [{"key": "movers:" + NOW.strftime("%Y-%m-%d"), "kind": "data", "posts": [head + "\n".join(lines) + tail],
             "title": "Commodity movers " + day, "link": CONFIG["site"] + "/terminal.html",
             "source": "; ".join(f"{m[2]['source']} {m[2].get('as_of')}" for m in movers)}]


def gas_candidate():
    if NOW.isoweekday() != CONFIG["weekly_gas_storage_weekday"]: return []
    g = load_json("data/gas-storage.json").get("eu") or {}
    if not g.get("full_pct"): return []
    d5 = g.get("vs_avg_prior_5y_pts_computed"); dy = g.get("vs_year_earlier_pts_computed")
    text = (f"🔥🇪🇺 EU gas storage is {g['full_pct']:.1f}% full (gas day {g['gas_day']}).\n\n"
            f"{dy:+.1f} pts vs a year earlier\n{d5:+.1f} pts vs the prior five-year average\n\n"
            f"Source: GIE AGSI. Differences computed by Contango.")
    return [{"key": f"gas:{g['gas_day']}", "kind": "data", "posts": [text], "title": f"EU gas storage {g['full_pct']:.1f}%",
             "link": CONFIG["site"] + "/natural-gas.html", "source": "GIE AGSI · https://agsi.gie.eu/"}]


def choke_candidate():
    if NOW.isoweekday() != CONFIG["weekly_chokepoints_weekday"]: return []
    c = load_json("data/chokepoints-live.json").get("chokepoints") or {}
    lines, last = [], ""
    for k in ("hormuz", "bab_el_mandeb", "suez", "cape"):
        v = c.get(k) or {}; a = (v.get("avg7_computed") or {}); ch = v.get("change_vs_year_earlier_pct_computed")
        if a.get("value") is None: continue
        last = max(last, a.get("to", ""))
        lines.append(f"{v['label']}: {a['value']:.1f}/day" + (f" ({ch:+.0f}% y/y)" if ch is not None else ""))
    if not lines: return []
    text = ("🚢 Ship transits, 7-day average to " + last + ":\n\n" + "\n".join(lines) +
            "\n\nSource: IMF PortWatch (AIS). Averages and changes computed by Contango.")
    return [{"key": f"chokes:{last}", "kind": "data", "posts": [text], "title": "Weekly chokepoint transits",
             "link": CONFIG["site"] + "/tracker.html", "source": "IMF PortWatch · https://portwatch.imf.org/"}]


def osp_candidate():
    o = load_json("data/osp.json")
    rows = [e for e in o.get("entries", []) if e.get("diff") is not None]
    if not rows or not o.get("cycle"): return []
    lines = []
    for e in rows[:6]:
        chg = f" (prior {e['prior_diff']:+.2f})" if e.get("prior_diff") is not None else ""
        lines.append(f"{e['grade']}: {e['diff']:+.2f}{chg}")
    srcs = sorted({e["source_name"] for e in rows})
    text = (f"🛢️ Gulf official selling prices to Asia, {o.get('cycle_label', o['cycle'])} ($/bbl vs benchmark):\n\n" +
            "\n".join(lines) + "\n\nSources: " + "; ".join(srcs)[:90])
    if x_len(text) > 280:
        text = text[:text.rfind("\n\nSources:")] + "\n\nEach figure's source is listed on the Contango OSP page."
    return [{"key": f"osp:{o['cycle']}", "kind": "data", "posts": [text], "title": f"OSPs {o.get('cycle_label', o['cycle'])}",
             "link": CONFIG["site"] + "/osp-decoder.html", "source": "; ".join(srcs)}]


def substack_candidates():
    feed = CONFIG.get("substack_feed")
    if not feed: return []
    try:
        with urllib.request.urlopen(urllib.request.Request(feed, headers=UA), timeout=25) as r:
            root = ET.fromstring(r.read())
    except Exception as e:
        print("WARN substack", e); return []
    out = []
    for it in list(root.iter("item"))[:3]:
        try:
            if NOW - parsedate_to_datetime(it.findtext("pubDate")).astimezone(dt.timezone.utc) > dt.timedelta(days=7): continue
        except Exception: continue
        title = html.unescape(it.findtext("title") or "").strip(); link = (it.findtext("link") or "").strip()
        desc = html.unescape(re.sub("<[^>]+>", " ", it.findtext("description") or "")).strip()
        body = it.findtext("{http://purl.org/rss/1.0/modules/content/}encoded") or ""
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body))).strip()
        posts = None
        if text:
            js = claude(f"""This is my own analysis piece, titled "{title}". Make an X thread from it.
Return JSON only: {{"hook": "...", "quotes": ["...", "...", "..."]}}
- hook: up to 240 characters, states the piece's central claim plainly, starts with 🧵, no hype words.
- quotes: the 3 most important sentences, copied EXACTLY word for word from the text, each under 250 characters, ideally ones with a number.

Text:
{text[:12000]}""", 900)
            try:
                js = json.loads(js[js.find("{"): js.rfind("}") + 1])
                quotes = [q for q in js["quotes"] if q in text and x_len(q) <= 270][:4]
                posts = [js["hook"]] + [f"“{q}”" for q in quotes]
            except Exception as e:
                print("WARN substack thread", e)
        if not posts:
            posts = [f"🧵 New on Geopolitics of Commodities: {title}" + (f"\n\n{desc[:180]}" if desc else "")]
        posts.append("Read the full piece:")
        out.append({"key": "substack:" + link, "kind": "substack", "posts": posts, "title": "Substack: " + title,
                    "link": link, "link_default": True, "source": link})
    return out


# ---------------- issues ----------------
def issue_body(d):
    blocks = "\n\n".join(f"**Post {i + 1}** ({x_len(p)}/280)\n```text\n{p}\n```" for i, p in enumerate(d["posts"]))
    tick = "x" if d.get("link_default") else " "
    n = len(d["posts"]); link_cost = 0.20 if d.get("link_default") else 0.015
    cost = 0.015 * (n - 1) + link_cost
    return f"""{MARK} kind={d['kind']} key={json.dumps(d['key'])} created={iso(NOW)} -->
**Draft {d['kind']}** · found {NOW.strftime('%d %b %Y %H:%M UTC')}

Comment **`/post`** to publish, **`/skip`** to discard. To change the wording, edit this issue (⋯ → Edit) and change the text inside the boxes. Each box is one post; more than one box makes a thread.

{blocks}

**Options**
- [{tick}] Add this link to the last post (a post with a link costs $0.20 instead of $0.015)

Link: {d.get('link', '')}
Quote post:

_Paste an x.com post link after "Quote post:" to quote it instead of posting standalone._

**Source**: {d.get('source', '')}
**Estimated X API cost**: about ${cost:.3f}
"""


def main():
    state = json.loads(STATE_F.read_text()) if STATE_F.exists() else {"seen": {}}
    seen = state.setdefault("seen", {})
    cutoff = iso(NOW - dt.timedelta(days=30))
    for k in [k for k, v in seen.items() if v < cutoff]: del seen[k]

    if not DRY:
        ensure_labels()
        open_issues = gh("GET", "/issues?state=open&labels=x-draft&per_page=100")
        expiry = dt.timedelta(hours=CONFIG["news_draft_expiry_hours"])
        for i in open_issues:
            if "kind=news" in (i.get("body") or "") and NOW - parse_t(i["created_at"]) > expiry:
                gh("POST", f"/issues/{i['number']}/comments", {"body": "Expired: this news draft is older than %d hours." % CONFIG["news_draft_expiry_hours"]})
                gh("PATCH", f"/issues/{i['number']}", {"state": "closed", "state_reason": "not_planned", "labels": ["x-draft", "x-expired"]})
        n_open = len([i for i in gh("GET", "/issues?state=open&labels=x-draft&per_page=100")])
    else:
        n_open = 0

    drafts = []
    for fn in (substack_candidates, osp_candidate, price_candidates, gas_candidate, choke_candidate):
        try: drafts += fn()
        except Exception as e: print("WARN", fn.__name__, e)
    try:
        for r in news_candidates():
            drafts.append({"key": r["key"], "kind": "news", "r": r, "title": r["title"], "link": r["url"],
                           "source": f"{r['outlet']} · {r['t'].strftime('%d %b %H:%M UTC')} · score {r['score']} · {r['topic']}"})
    except Exception as e:
        print("WARN news", e)

    order = {"substack": 0, "data": 1, "news": 2}
    drafts.sort(key=lambda d: order.get(d["kind"], 3))
    budget = min(CONFIG["max_new_drafts_per_run"], max(0, CONFIG["max_open_drafts"] - n_open))
    made = 0
    for d in drafts:
        if made >= budget: break
        if d["key"] in seen: continue
        if d["kind"] == "news":
            d["posts"] = [news_text(d.pop("r"))]
        seen[d["key"]] = iso(NOW)
        title = ("X draft · " + d["title"])[:120]
        if DRY:
            print("=" * 70, "\n" + title, "\n" + issue_body(d))
        else:
            gh("POST", "/issues", {"title": title, "body": issue_body(d), "labels": ["x-draft"]})
        made += 1
    print(f"drafts opened: {made} (open before run: {n_open}, candidates: {len(drafts)})")
    if not DRY:
        STATE_F.write_text(json.dumps(state, indent=1, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
