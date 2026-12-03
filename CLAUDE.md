# Contango Energy

Middle East crude + AI compute intelligence site. Pure HTML/CSS/JS on GitHub Pages, GitHub Actions automation. Owner is non-technical: give exact find-and-replace edits, explain the purpose first, prefer surgical edits over rewrites.

## Editorial rule (governs content AND automation)
Verifiable facts only, with named sources and dates. No opinions or forecasts attributed to Contango. Scripts must never invent, infer, or blend numbers from different dates.

## Structure and design layer
- Every page loads `assets/site.css` (design tokens, nav, footer, one container width, sentence-case labels, Bricolage Grotesque + Instrument Sans) AFTER its own inline <style>, and `assets/site.js` (menu, active link, theme fallback, Brent in nav). The shared layer overrides each page's old tokens (`--bg`, `--ink`, `--navy`, `--cg/--ss/--mono`), so change colours and fonts ONLY in `assets/site.css`.
- The nav (`<nav class="sn">`) and footer (`<footer class="sf">`) are generated: edit the GROUPS list in `tools/sync_shell.py`, then run `python3 tools/sync_shell.py`. Do not hand-edit nav/footer on single pages. compute-atlas.html keeps no footer (full-height app) and needs the hidden `#nav-stats` span the script adds.
- Nav groups: Today, Countries (saudi-arabia, iraq), Markets (buyer-exposure, spare-capacity, opec-compliance, osp-decoder, grades), Commodities (commodities, critical-minerals, natural-gas), AI compute (ai-compute, compute-atlas), About (methodology, sources, roadmap, about). `Compute Atlas.html` is a redirect stub.
- Theme: Dark/Light toggle (`#theme-btn`, localStorage `theme`); pages with their own `toggleTheme` keep it. Keep `body{animation:fadeIn}` off new pages (reduced-motion is respected globally).
- When adding a page: add it to GROUPS, run the sync tool, add to sitemap.xml and to the "Explore" list in index.html.
- Canonical domain is contango-energy.com, never pacho064.github.io.

## Data and automation
- `data/prices.json` — written weekdays 18:00 UTC by `updater.py` (EIA: Brent, WTI, Saudi/Iraq production, SPR). Appends `data/history/crude-daily.jsonl`.
- `data/events.json` — written daily 06:00 UTC by `news_update.py` (GDELT -> Claude Haiku extraction). Fields are `hl` and `src`; JS also accepts `text`/`headline` and `source`. Still used by other pages and the homepage timeline archive, but its newest timeline entry is 28 Jul 2026 (see open issue 4); the homepage no longer relies on it for current news.
- `data/compute-assets.json` — hand-maintained AI compute assets (33). `timeline` fields drive `getStatusAtYear()`.
- `data/live.json` — written on weekdays by `live_update.py` (workflow `update-live.yml`, OilPriceAPI free tier, 50 calls/day budget). Brent + WTI every 30 min (1 call). Regional grades (Dubai, OPEC basket, WCS, plus any in `EXTRA_CODES`) every 4 hours (1 call) — these move at business-day cadence. About 38 calls/day. Shown on the homepage: Brent/WTI as a "Live" line under the EIA tiles, regional grades in the "Regional crude grades" table (hidden until data exists). Every figure carries the API's own timestamp and source label. `synthetic` values are never published; `stale` values are hidden. The page re-checks live.json every 60 s while visible (`refreshLive`).
  - Regional values are reference prices, NOT Platts/Argus assessments and NOT official selling prices; real-time Dubai/Oman/Murban/Basrah do not exist on any free source. Keep that caveat on the page.
  - A code the API rejects (unknown or not on the plan) is remembered in `live.json` under `regional_unavailable` and skipped. `--retry-unavailable` re-tries them (e.g. after a plan change).
  - Commands: `OILPRICEAPI_KEY=... python3 live_update.py --all` (local test, forces regional), `--list-codes` (find codes for Urals, Bonny Light, Mars...), `EXTRA_CODES="CODE=Label,..."` to add grades without editing code.
  - Values from the API are put on the page with `textContent` only, never `innerHTML`. Keep it that way.
- `data/chokepoints-live.json` — written daily by `portwatch_update.py` (workflow `update-portwatch.yml`, IMF PortWatch ArcGIS feature service, free, no key). Strait of Hormuz, Bab el-Mandeb, Suez Canal, Cape of Good Hope. Each is found by NAME in PortWatch's table and must resolve to exactly one portid (Hormuz must be `chokepoint6`); anything unresolved is recorded under `unresolved` and left out, and Hormuz failing makes the run exit non-zero. Per chokepoint: latest day, 60-day series, a plain 7-day mean, the same 7 days a year earlier, and the percentage change between them (all labelled computed, null if a day is missing). PortWatch runs several days behind, so cards always show the data date. Counts are vessels, not barrels.
- `data/news-feed.json` — written every 2 hours by `news_feed.py` (workflow `update-news.yml`, free feeds, no keys). HEADLINES ONLY: title as the outlet wrote it, link, outlet, time; no summaries, no AI, no analysis (the site publishes no analysis). Sources: Al Jazeera and NYT (official RSS), Tasnim (official English RSS, CC BY 4.0), Reuters / Al Mayadeen / ISW-CTP (no public RSS found, so Google News RSS restricted to the outlet's domain; items whose publisher domain does not match are dropped). Each source lists candidate feeds in order and the first that works wins; per-source health is stored under `sources` and shown on the page. Items need a parseable time and a region/topic keyword in the title. `daily_updates` pins the latest ISW/CTP "Iran Update" posts. Iranian (Tasnim) and Lebanese (Al Mayadeen) outlets are shown with their origin and are not treated as verification. The Google News query syntax is unofficial and the direct-feed URLs for ISW/CTP and Al Mayadeen are unverified: after the first real run read the workflow log and the `sources` block, and fix the feed list in `news_feed.py` if a source shows `failed`.
- Homepage (`index.html`, rebuilt Dec 2026, self-contained inline CSS/JS): masthead with a "how current this page is" ledger; the corridor strip (Hormuz, Bab el-Mandeb, Suez, Cape: vessels per day from chokepoints-live.json with computed 7-day average vs a year earlier); Headlines (news-feed.json, ISW/CTP daily box, topic chips; shows a clear empty state plus outlet links until the first feed run); Oil prices ledger (live.json quotes, EIA spot, regional grades, OSPs; every row has its date and age, rows past their threshold are muted and marked "out of date", never hidden); EU gas storage (gas-storage.json); Explore links; a collapsed "Reference snapshots" block (events.json timeline, OPEC actuals) labelled as dated records. There is NO embedded fallback snapshot any more: if a file fails to load the section shows a plain message instead of stale numbers. The OSP is never compared with Brent across months. All external text is added with textContent only.
- `data/gas-storage.json` — written daily by `gie_update.py` (workflow `update-gas.yml`, GIE AGSI, free personal key in `GIE_API_KEY`, sent as `x-key`). EU aggregate: fill %, TWh, injection/withdrawal, point difference vs same day last year and vs the mean of the prior five years (computed from GIE's own values, null if a day is missing). Shown at the top of the storage section on natural-gas.html; the July 2026 block under it is a dated snapshot.
  - Both scripts were written from documented field names and tested against a fake server only (the build sandbox cannot reach either host). First real run: trigger each workflow from the Actions tab and read the log; if a field name differs, fix the parser, not the page.
- `osp_update.py` — run by hand monthly with OSP differentials.
- Secrets: `EIA_API_KEY`, `ANTHROPIC_API_KEY`, `OILPRICEAPI_KEY`, `GIE_API_KEY`. News and PortWatch need no secrets.
- Homepage tiles are labelled "(EIA spot)" because that is what they are (Europe Brent / Cushing WTI spot, lagged about a week). They were previously mislabelled "ICE Brent".

## Rendering pattern
Fetch the JSON files, render, and re-check quietly. Never leave "Loading…" or "—" as a resting state: show a plain message that says what is missing and why. (Older inner pages still render from built-in fallbacks first.) Guard any Chart.js call with try/catch so a blocked CDN cannot stop data from rendering (fixed on index and saudi-arabia; keep it that way).

## How to verify a change (important)
Do NOT judge rendering by fetching the HTML as text: the values are filled in by JavaScript, so a plain fetch shows "—" even when the site works. Load the page in a real browser or headless Chrome and read the rendered text. GitHub Pages caches hard: hard-refresh (Cmd+Shift+R) before concluding something is broken.

## Gotchas
- A `let` declared twice is a silent SyntaxError that kills the whole page script.
- Tab views that overlap: use `position:absolute;inset:0` + `display:block`, not `display:flex`.
- Never put `JSON.stringify()` in an onclick attribute; use `data-id` plus a lookup function.
- Init MapLibre (or any CDN library) inside `window.addEventListener('load', ...)`.
- Claude's artifact preview blocks CDNs; test maps on the deployed site.

## Known open issues (verified Nov 2026)
1. OSP spread mixes dates: `updater.py` recomputes `spread_vs_brent` from March 2026 OSP/Oman-Dubai vs current Brent (shows about -$40). Needs a rule: only compare same-month values, else show n/a.
2. History rows are keyed by the day the script ran, not the EIA observation date, so one stale Brent value repeats across many days. Key by observation period instead.
3. Stale manual values: Oman-Dubai, Urals, TTF, JKM (all 2026-03-21), OSP month (March 2026), chokepoint dates, "Crisis at a glance · July 2026" on the homepage. Brent/WTI now have live quotes (see data/live.json); the rest still need a source. EU gas storage and Hormuz transits are now automated (see data/gas-storage.json, data/chokepoints-live.json); the static July storage block and static chokepoint cards remain dated snapshots. For the rest, show the as-of date prominently.
4. News pipeline: `events.json` has no new timeline entries since 28 Jul 2026 and `_updated` is stale, though `_news_checked` advances daily. The script swallows API/fetch errors and still reports success. Check the Actions logs, then make it fail loudly (count errors, exit non-zero).
5. `README.md` documents a `core5.json` workflow that no longer exists. Rewrite or delete.
6. `news_update.py` user-agent still points at the old pacho064.github.io domain.
7. Content gaps: buyer-exposure (March 2026), OSP decoder (May-Oct missing), grades (API vs sulphur plot), no Iran page.

## Repo
github.com/pacho064/Contango, `gh` authenticated as pacho064. Local path `/Users/parthmulay/Contango`. Load nvm each session: `export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"`.
