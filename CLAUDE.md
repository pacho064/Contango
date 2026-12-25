# Contango Energy: working notes

Static site on GitHub Pages. GitHub Actions write JSON into `data/`; pages render from that JSON with `textContent`/`createElement` only (no innerHTML with data).

## Rules
- Every figure shows its source and the date it describes. Derived numbers are labelled "computed".
- No fabricated or stale fallbacks on the homepage. Empty data shows an honest empty state.
- Stale rows are muted and marked "out of date".

## Design (v3, the original theme, refined)
- Cream `#f7f7f5`, card `#fbfbf9`, ink `#0f0f0e`, navy `#1d4480`, red `#b33000`, teal `#4a7c6f`, amber `#8a5a00`. Dark mode supported.
- Fonts: Cormorant Garamond (display), Source Serif 4 (body), IBM Plex Mono (data and labels).
- Shared layer: `assets/site.css` (tokens, nav, ticker, footer, chart styles), `assets/site.js` (nav behaviour, data ticker), `assets/charts.js` (`ContangoCharts.line`, `.hbars`), `assets/region-map.js` (older generated map of the Gulf, Red Sea and Suez, no longer used on the homepage), `assets/world-map.js` (Natural Earth 110m world paths plus port coordinates in the same projection, generated offline with world-atlas and d3-geo).
- Nav menus open on hover on desktop (site.js) and by click or keyboard everywhere. Nav and footer are generated: edit GROUPS in `tools/sync_shell.py`, then run `python3 tools/sync_shell.py`.

## Data pipelines
- `update-prices.yml`: EIA prices and `oil_history.py` (Brent/WTI daily history, `data/history/oil-daily.json`).
- `live_update.py` (hourly weekdays): Dubai, Murban, DME Oman, OPEC basket, Fujairah bunkers via OilPriceAPI into `data/live.json`.
- `data/osp.json`: monthly official selling price ledger (differentials, each row with source and report date). Refresh in the first days of each month; Gulf price board on the homepage reads it.
- `gie_update.py`: EU gas storage with `seasonal` (last year, five-year range). Uses `type=eu`.
- `minerals_news.py` (workflow `update-minerals-news.yml`, every 3 hours, no key): critical-minerals headlines from Google News RSS into `data/minerals-news.json` (outlet blocklist, per-outlet cap, keyword filter). `data/minerals-analysis.json` is hand-curated (headline numbers, watch list, controls by government, 11 minerals, agency outlooks, Contango analysis, companies, reading list); every entry needs `source`, `date` and a link; update it when China/Congo/Indonesia/US policy changes and at least monthly. The hub is `critical-minerals.html` (sections: news, watch, controls, analysis, minerals, outlook, companies, trade, reading); the homepage section reads the same two files.
- `comtrade_update.py`: critical minerals (`data/critical-minerals.json`), secret `COMTRADE_API_KEY`.
- PortWatch chokepoints: `data/chokepoints-live.json`. Headlines: `data/news-feed.json`.
- `free_prices_update.py` (in the hourly live workflow, no key): Brent/WTI/TTF futures (Yahoo, delayed), OPEC basket Fujairah VLSFO (Ship & Bunker public page, twice a day), Dubai monthly average (IMF via FRED) into `data/free-prices.json`. Failures are recorded in its `status` block; read workflow logs with `gh run view <id> --log`; dispatch with `gh api -X POST repos/pacho064/Contango/actions/workflows/<file>/dispatches -f ref=main`.

## Critical minerals atlas
- `tools/build_cm_atlas.py` builds `data/cm-atlas.json` (periodic table layers, USGS Figure 2 chart rows, non-element items). Edit values there, re-run, commit both.
- `critical-minerals.html` renders it: dark hero, pinned periodic table (scroll steps switch layers), import-reliance chart, "Beyond the elements" cards. Motion is IntersectionObserver plus a scroll handler; reduced-motion and under-900px layouts skip pinning.
- Limits: DOE 2023 per-material scores were not readable, so that layer shows classes only. The UNCTAD dataviewer is not read by the page.

## Homepage
- `index.html` is generated from a template (markers `<!--FONT-->`, `<!--NAV-->`, `<!--FOOTER-->`) through `tools/sync_shell.py`. v4 adds a dark hero and a "four desks" row (`renderDesks()` in the page script). Positioning: energy and strategic commodities, not Gulf crude only.
- Homepage flow map (`#corridor`, `renderMap()`/`flSet()`): a pinned scroll scene with five steps. Lane volumes come from the IEA Hormuz page (2025: crude 14.95 mb/d, China+India 44%, Europe about 0.6 mb/d, rest computed as the remainder); the split of China from India and the individual destinations are not published, so lanes are grouped. Routes are schematic, not vessel positions. Chokepoint markers use `data/chokepoints-live.json` (IMF PortWatch). If the IEA figures change, edit `FL_TOT`, `FL_LANES` and `FL_STEPS` in `tools/index_template.html`.
- Country briefs (`saudi-arabia.html`, `iraq.html`): the top block is rendered by `assets/country.js` (`renderCountry(rootId,key)`) from `data/countries.json`, which is curated by hand. Every figure has a source, link and date; update the file when a newer figure is published. Live Brent, OSP and Hormuz counts come from `free-prices.json`, `osp.json` and `chokepoints-live.json`. The older analysis sections stay below an "Earlier analysis" notice and keep their original dates. Route coordinates live in `assets/world-map.js` (regenerate with world-atlas + d3-geo).


## Current-figures blocks and data health
- `data/analysis.json` holds the dated, sourced numbers shown at the top of opec-compliance, spare-capacity, osp-decoder and buyer-exposure (keys `opec`, `spare`, `osp`, `buyers`). `assets/analysis.js` renders them via `renderAnalysis("an-root", key)` and needs `assets/country.js` loaded first (it exposes `window.CY`). Refresh after each IEA Oil Market Report (mid-month), Aramco OSP release (about the 5th) and OPEC+ meeting. The essay text below each block is older and carries a notice saying so.
- `tools/health.py` writes `data/health.json` (file age against expected refresh interval); `.github/workflows/update-health.yml` runs it daily; `sources.html` shows it. Add a row to FILES when adding a data file.

## Cinematic opening and global tracker
- `assets/flowmap.js` (shared): dotted world map on canvas with a smooth camera, flowing arcs, pulses and labels; tiles across the antimeridian. Uses `assets/world-map.js` paths; `FlowMap.project(lon,lat)` is a Natural Earth projection fitted to that file (scale 183, centre 500,260); `FlowMap.centre(name)` gives country centres in map units (add names to `C` / `ALIAS` when a source country is missing). Arcs are schematic, never vessel tracks.
- `critical-minerals.html` opens with `assets/cm-cine.js` + `assets/cine.css`: a pinned seven-scene film (title, China as largest source, reliance chart, source-country table, China licences, chokepoints, summary). Every number is computed from `data/cm-atlas.json` and `data/chokepoints-live.json`. Reduced motion shows the scenes stacked.
- `tracker.html` is generated by `tools/build_tracker.py` from `tools/tracker.{css,js}` and `tools/tracker_body.html` (do not hand-edit the html). Tabs: Elements (USGS ranked sources), Trade lines (Comtrade shares from `data/critical-minerals.json`), Chokepoints (PortWatch). Class prefix is `gt-` because `.tk` belongs to the ticker in `assets/site.js`.
- Homepage opening: `assets/home-cine.js` (five scenes: title with Gulf oil lanes and the freshness box, Brent price and history, chokepoints, EU gas storage against the five-year range, China as largest mineral source). Scenes appear only if their data file loads. `index.html` is built from `tools/index_template.html` with `python3 tools/build_index.py && python3 tools/sync_shell.py`; edit the template, not index.html.
- `tools/health.py` also tracks `data/chemicals.json` (static, rebuilt by hand once a year).

## Chart forms, tracker tabs (v4 visual pass)
- Palette on cinematic pages is cooler: ink `#e8eef6`, bg `#0a0d12`, red `#e4513f`, teal `#3fb8af`, blue `#5b8def`, light blue `#6fa8e6`. Warm cream/amber was removed from `.cine.dk` and `.gt.dk`.
- `assets/viz.js` (no libraries): `Viz.treemap`, `.ring`, `.donut`, `.radar`, `.strip`, `.spark`. Used instead of horizontal bars (minerals scenes 2 and 3, homepage tape scene, tracker Sources and Timeline). Load it before `cm-cine.js`, `home-cine.js` and `tracker.js`.
- `assets/flowmap.js` gained `drift` (idle camera sway), `lines` (schematic sea lanes), `markers` (terminals), `hit(x,y)` (country under pointer) and `FlowMap.norm(name)`.
- Tracker tabs: Elements, Trade, Chokes, Sources (choropleth by number of elements a country is the largest source of; legend bands filter; hover names; click opens a callout card with a leader line), Timeline (radar of China's share across the Comtrade lines 2021 to 2025, play/pause and scrubber). Layers: supply routes, source countries, chokepoints, sea lanes, terminals. Sea lanes and terminal positions are schematic/approximate and labelled so.
- Homepage opening has a sixth "tape" scene of sparkline tiles from `free-prices.json` (`spark_daily`).

## X account (social/)
- `social/draft.py` (workflow `x-draft.yml`, every 2 hours) opens one GitHub issue per draft, labelled `x-draft`: news headlines (Google News RSS + minerals-news + news-feed, scored by `config.json`), the daily futures movers post after 22:00 UTC, weekly EU gas storage and chokepoint posts, the new OSP cycle, and Substack threads (`substack_feed`). `state.json` records what has already been drafted.
- `social/publish.py` (workflow `x-publish.yml`, on issue comments) posts only when the repo OWNER comments `/post`, and closes the issue on `/skip`. The post text is read from the ```text boxes in the issue body as it stands, so the owner's edits are what gets posted. OAuth 1.0a is signed with the stdlib (checked against X's published example). Secrets: `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_SECRET`. Without them `/post` does a dry run.
- Claude may only rephrase a headline. Any number not in the headline makes the draft fall back to the headline as written. Data posts are templates built from data files, each with its source and "computed" labels. Links cost $0.20 a post compared with $0.015 without one, so links are off by default except in Substack threads. Bare domains in post text (e.g. contango-energy.com/x) are avoided because X turns them into links.

## Gas hub (natural-gas.html)
- Generated by `tools/build_gas.py` from `tools/gas.{css,js}` and `tools/gas_body.html` (do not hand-edit the html), then `python3 tools/sync_shell.py`. Nav label is "Gas" (natural gas, LNG, LPG).
- Scenic video openings: `assets/scenic.js` (`Scenic.mount(host,{video,poster,solo})`) gives a plain full-screen loop, header hidden until first scroll, credit line below (never on the video). Used on home, gas, critical minerals and critical chemicals; country pages take `media` in `data/countries.json`. Media come from the user's folder (Downloads/Media for Contango); encode 1080p, dissolve the tail into the head, cache-bust names (`-v1`).
- `iraq.html` is generated the same way: `tools/build_iraq.py` from `tools/iraq.{css,js}`, `tools/iraq_body.html` and `data/iraq.json` (hand-curated, every figure sourced and dated; refresh via the monthly task). The hero is a plain looping aerial clip in `media/iraq/` (credit sits below it, never on it); the exports section is a sticky-chart story driven by `story` in the JSON.
- Data: `data/gas-world.json` (hand-curated reference tables: LNG exporter shares 2025 from ACER/ICIS, producers 2024 and 2025 from the Energy Institute, LPG loadings from Hellenic Shipping News, LPG balance from Argus/WLGA, terminal positions approximate). Every block has source, URL and period; refresh when the Energy Institute (June), GIIGNL/IGU (summer) or Argus/WLGA (autumn) publish. Live: `gas-storage.json` (GIE AGSI+, seasonal series drives the line chart and the calendar heatmap), `free-prices.json` (TTF_FUT, HH_FUT), `countries.json` (Qatar figures).
- Map uses FlowMap highlights per tab (LNG share, Hormuz, LPG share). Buyer matrix: `data/gas-trade.json` from `gas_trade_update.py` (workflow update-gas-trade, monthly; importer-side Comtrade reports for HS 271111/271121/271112/271113, mirror data because Qatar/UAE/Oman barely report). Not yet built: refiners and gas-processing table, pipeline flows by route, Flourish and Mapbox gas views.
- Old natural-gas.html (July content with hard-coded 53.4% storage) was replaced; `commodities.html` still has older July text to refresh.
