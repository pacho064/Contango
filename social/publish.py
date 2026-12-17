"""Contango X bot, step 2: publish one approved draft.

Runs from .github/workflows/x-publish.yml when the repo owner comments on an
issue labelled x-draft (or opened from the "New X post" template):
  /post   publish the boxes in the issue as they are now (edits included)
  /skip   close without posting
Only comments by the repo owner count. Without the four X secrets it does a
dry run and says what it would have posted."""
import json, os, re, sys

from x_common import ensure_labels, gh, post_id_from, x_len, x_post, x_ready, x_repost

ISSUE = int(os.environ["ISSUE_NUMBER"])
CMD = os.environ.get("COMMENT_BODY", "").strip().lower()
WHO = os.environ.get("COMMENT_ASSOC", "")


def parse(body):
    posts = [p.strip("\n") for p in re.findall(r"```text\n(.*?)```", body, re.S)]
    posts = [p for p in posts if p.strip()]
    add_link = bool(re.search(r"-\s*\[[xX]\]\s*Add this link", body))
    link = (re.search(r"^Link:[ \t]*(\S*)", body, re.M) or [None, ""])[1]
    quote = post_id_from((re.search(r"^Quote post:[ \t]*(.*)$", body, re.M) or [None, ""])[1])
    repost = post_id_from((re.search(r"^Repost:[ \t]*(.*)$", body, re.M) or [None, ""])[1])
    return posts, add_link, link, quote, repost


def say(msg, close=None, label=None):
    gh("POST", f"/issues/{ISSUE}/comments", {"body": msg})
    if close:
        issue = gh("GET", f"/issues/{ISSUE}")
        labels = sorted({l["name"] for l in issue["labels"]} | ({label} if label else set()))
        gh("PATCH", f"/issues/{ISSUE}", {"state": "closed", "state_reason": close, "labels": labels})


def main():
    if WHO != "OWNER":
        print("ignored: comment not from repo owner"); return
    if not (CMD.startswith("/post") or CMD.startswith("/skip")):
        print("ignored: no command"); return
    ensure_labels()
    if CMD.startswith("/skip"):
        say("Skipped. Nothing was posted.", "not_planned", "x-skipped"); return

    issue = gh("GET", f"/issues/{ISSUE}")
    if issue["state"] != "open" or "x-posted" in {l["name"] for l in issue["labels"]}:
        print("already handled"); return
    posts, add_link, link, quote, repost = parse(issue.get("body") or "")

    if repost and not posts:
        if not x_ready():
            say(f"Dry run (X keys not set yet): would repost {repost}."); return
        x_repost(repost)
        say(f"Reposted https://x.com/i/status/{repost}", "completed", "x-posted"); return

    if not posts:
        say("I couldn't find any post text. Put each post inside a ```text box, then comment /post again."); return
    if add_link and link:
        posts[-1] = (posts[-1].rstrip() + "\n\n" + link).strip()
    too_long = [i + 1 for i, p in enumerate(posts) if x_len(p) > 280]
    if too_long:
        say(f"Post(s) {too_long} are over 280 characters as X counts them. Shorten them and comment /post again."); return

    if not x_ready():
        preview = "\n\n".join(f"> " + p.replace("\n", "\n> ") for p in posts)
        say("Dry run (X keys not set yet). This is what would go out" + (f", quoting {quote}" if quote else "") + ":\n\n" + preview)
        return

    ids, prev = [], None
    try:
        for i, p in enumerate(posts):
            prev = x_post(p, reply_to=prev, quote_id=quote if i == 0 else None)
            ids.append(prev)
    except Exception as e:
        done = "\n".join(f"- https://x.com/i/status/{i}" for i in ids)
        say(f"Posting failed after {len(ids)} of {len(posts)} post(s): `{e}`\n\n{done}\n\nFix and comment /post to retry"
            + (" (already-posted parts will be posted again, so delete them first)." if ids else "."), None)
        gh("POST", f"/issues/{ISSUE}/labels", {"labels": ["x-failed"]})
        sys.exit(1)
    links = "\n".join(f"- https://x.com/i/status/{i}" for i in ids)
    say(f"Posted ✅\n\n{links}", "completed", "x-posted")


if __name__ == "__main__":
    main()
