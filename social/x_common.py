"""Shared helpers for the Contango X bot: X API (OAuth 1.0a user context),
GitHub issues API, Claude call, and X's weighted character count.
Standard library only, like the rest of the repo's pipelines."""
import base64, hashlib, hmac, json, os, re, secrets, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "social" / "config.json").read_text())
MARK = "<!-- contango-x"
X_API = "https://api.x.com/2"
URL_RE = re.compile(r"https?://\S+")


# ---------- character count (X weights most non-Latin chars and emoji as 2) ----------
def _w(ch):
    o = ord(ch)
    if o <= 4351 or 8192 <= o <= 8205 or 8208 <= o <= 8223 or 8242 <= o <= 8247:
        return 1
    return 2

def x_len(text):
    """Weighted length as X counts it; every URL counts as 23."""
    n = 0
    for part in re.split(r"(https?://\S+)", text):
        if URL_RE.fullmatch(part or ""):
            n += 23
        else:
            n += sum(_w(c) for c in part.replace("\ufe0f", ""))
    return n


# ---------- HTTP ----------
def http(method, url, headers=None, body=None, timeout=30):
    data = None
    h = {"User-Agent": "ContangoBot/1.0 (+https://contango-energy.com)"}
    h.update(headers or {})
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"error": raw.decode("utf-8", "replace")[:500]}


# ---------- X API ----------
def _pct(s):
    return urllib.parse.quote(str(s), safe="~-._")

def _oauth_header(method, url):
    ck, cs = os.environ["X_API_KEY"], os.environ["X_API_SECRET"]
    tk, ts = os.environ["X_ACCESS_TOKEN"], os.environ["X_ACCESS_SECRET"]
    u = urllib.parse.urlsplit(url)
    base_url = f"{u.scheme}://{u.netloc}{u.path}"
    o = {
        "oauth_consumer_key": ck, "oauth_nonce": secrets.token_hex(16),
        "oauth_signature_method": "HMAC-SHA1", "oauth_timestamp": str(int(time.time())),
        "oauth_token": tk, "oauth_version": "1.0",
    }
    params = dict(urllib.parse.parse_qsl(u.query)); params.update(o)
    pstr = "&".join(f"{_pct(k)}={_pct(v)}" for k, v in sorted(params.items()))
    base = "&".join([method.upper(), _pct(base_url), _pct(pstr)])
    key = f"{_pct(cs)}&{_pct(ts)}".encode()
    o["oauth_signature"] = base64.b64encode(hmac.new(key, base.encode(), hashlib.sha1).digest()).decode()
    return "OAuth " + ", ".join(f'{_pct(k)}="{_pct(v)}"' for k, v in sorted(o.items()))

def x_ready():
    return all(os.environ.get(k) for k in ("X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_SECRET"))

def x_call(method, path, body=None):
    url = X_API + path
    st, js = http(method, url, {"Authorization": _oauth_header(method, url)}, body)
    if st >= 300:
        raise RuntimeError(f"X API {method} {path} -> HTTP {st}: {json.dumps(js)[:400]}")
    return js

def x_post(text, reply_to=None, quote_id=None):
    body = {"text": text}
    if reply_to: body["reply"] = {"in_reply_to_tweet_id": reply_to}
    if quote_id: body["quote_tweet_id"] = quote_id
    return x_call("POST", "/tweets", body)["data"]["id"]

def x_repost(post_id):
    me = x_call("GET", "/users/me")["data"]["id"]
    x_call("POST", f"/users/{me}/retweets", {"tweet_id": post_id})

def post_id_from(s):
    m = re.search(r"(?:x|twitter)\.com/[^/\s]+/status(?:es)?/(\d+)", s or "") or re.fullmatch(r"\s*(\d{6,25})\s*", s or "")
    return m.group(1) if m else None


# ---------- GitHub issues ----------
def gh(method, path, body=None):
    repo = os.environ["GITHUB_REPOSITORY"]
    st, js = http(method, f"https://api.github.com/repos/{repo}{path}",
                  {"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"}, body)
    if st >= 300:
        raise RuntimeError(f"GitHub {method} {path} -> HTTP {st}: {json.dumps(js)[:300]}")
    return js

def ensure_labels():
    want = {"x-draft": "1d4480", "x-posted": "4a7c6f", "x-skipped": "8a8a8a", "x-expired": "c9b48a", "x-failed": "b33000"}
    have = {l["name"] for l in gh("GET", "/labels?per_page=100")}
    for name, colour in want.items():
        if name not in have:
            gh("POST", "/labels", {"name": name, "color": colour})


# ---------- Claude ----------
def claude(prompt, max_tokens=600):
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        return None
    st, js = http("POST", "https://api.anthropic.com/v1/messages",
                  {"x-api-key": key, "anthropic-version": "2023-06-01"},
                  {"model": CONFIG["model"], "max_tokens": max_tokens,
                   "messages": [{"role": "user", "content": prompt}]}, timeout=60)
    if st >= 300:
        print("WARN claude", st, str(js)[:200]); return None
    return "".join(b.get("text", "") for b in js.get("content", [])).strip()
