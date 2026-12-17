# Contango on X

The bot drafts posts. You approve each one. Nothing goes out until you approve it.

## How it works

1. Every 2 hours, `x-draft.yml` runs `social/draft.py`. It opens a GitHub issue labelled **x-draft** for each item worth posting:
   - **News**: energy, oil, gas, LNG, refineries, chokepoints and critical minerals headlines. These come from Google News RSS (queries in `config.json`) plus the site's own `minerals-news.json` and `news-feed.json`. Each headline is scored by keywords and outlet. Claude rewrites the headline in house style and may not add facts. If its text contains a number the headline doesn't, the bot uses the headline as written instead.
   - **Movers**: one post after 22:00 UTC, listing the futures that moved past their thresholds that day (`free-prices.json`).
   - **Weekly data**: EU gas storage on Mondays (`gas-storage.json`) and chokepoint transits on Tuesdays (`chokepoints-live.json`).
   - **OSPs**: one post when a new monthly cycle lands in `osp.json`.
   - **Substack**: a thread for each new Geopolitics of Commodities piece. It has a hook, then 3 sentences quoted word for word from the piece (each quote is checked against the text), then the link. This needs `substack_feed` set in `config.json`.
2. You open the issue (the GitHub phone app works well for this) and comment:
   - **`/post`** publishes the text in the boxes. If you edited the issue first, your edits are what gets posted.
   - **`/skip`** closes the issue without posting.
   Only comments from the repo owner count. News drafts expire after 12 hours.
3. To write a post yourself, open a new issue and pick **New X post**. The template covers single posts, threads (one box per post), quote posts ("Quote post:" plus an x.com link) and reposts ("Repost:" plus a link, with the box left empty).

## Costs (X API pay-per-use, checked Dec 2026)

- A post costs $0.015. A post that contains a link costs $0.20.
- Drafts leave the link out by default and name the outlet instead. Tick "Add this link" to include it. Substack threads include the link by default.
- Expect a few dollars a month at 5 to 10 posts a day. Set a spending limit in the X Developer Console.

## One-time setup (owner)

1. Create the X account and put the handle in `config.json`.
2. At console.x.com, sign in as the Contango account and create an app. Under User authentication settings, choose **Read and write**. Then generate the API Key and Secret and the Access Token and Secret. The token must be generated *after* you set Read and write.
3. Buy credits and set a monthly spending limit.
4. In the GitHub repo, go to Settings → Secrets and variables → Actions and add `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN` and `X_ACCESS_SECRET`.
5. Until those secrets exist, `/post` does a dry run and replies with what it would have posted.

## Tuning

Everything lives in `config.json`: queries, keyword weights, outlet allow and block lists, price thresholds, drafts per run (5), the cap on open drafts (20) and the style prompt. `state.json` records which items have already been drafted, so the same item is never drafted twice. Test locally with `python3 social/draft.py --dry`.
