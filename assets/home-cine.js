/* Homepage opening: a pinned, scroll-driven film. Scenes appear only if their data loads.
   Data: free-prices.json (ICE/NYMEX via Yahoo, delayed), history/oil-daily.json, chokepoints-live.json (IMF PortWatch),
   gas-storage.json (GIE AGSI), cm-atlas.json (USGS). Routes and arcs are schematic, not vessel positions. */
(function () {
  "use strict";
  var root = document.getElementById("top"), cv = document.getElementById("cine-cv");
  if (!root || !cv || !window.FlowMap) return;
  var reduce = FlowMap.reduce;
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function get(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }).catch(function () { return null; }); }
  function svg(t, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  var MONO = "IBM Plex Mono,monospace";

  Promise.all([get("data/free-prices.json"), get("data/history/oil-daily.json"), get("data/chokepoints-live.json"), get("data/gas-storage.json"), get("data/cm-atlas.json")]).then(function (r) { build(r[0], r[1], r[2], r[3], r[4]); });

  function lineChart(opt) {
    // opt: w,h,series:[{pts:[y...],col,w,dash}],band:{lo:[],hi:[]},dots,xl:[l,r],yfmt,ymin,ymax,grid:[values]
    var W = opt.w, H = opt.h, pad = { l: 6, r: 6, t: 8, b: 20 }, n = opt.n;
    var all = []; opt.series.forEach(function (s) { all = all.concat(s.pts); }); if (opt.band) all = all.concat(opt.band.lo, opt.band.hi);
    var mn = opt.ymin != null ? opt.ymin : Math.min.apply(null, all), mx = opt.ymax != null ? opt.ymax : Math.max.apply(null, all);
    var sx = function (i) { return pad.l + i / Math.max(1, n - 1) * (W - pad.l - pad.r); }, sy = function (v) { return pad.t + (1 - (v - mn) / (mx - mn || 1)) * (H - pad.t - pad.b); };
    var g = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "hc-svg", role: "img", "aria-label": opt.label || "chart" }), parts = [];
    (opt.grid || []).forEach(function (v) { g.appendChild(svg("line", { x1: pad.l, x2: W - pad.r, y1: sy(v), y2: sy(v), stroke: "rgba(232,238,246,.14)" })); var t = svg("text", { x: W - pad.r, y: sy(v) - 3, "text-anchor": "end", fill: "#7f8da3", "font-size": "9.5", "font-family": MONO }); t.textContent = opt.yfmt ? opt.yfmt(v) : String(v); g.appendChild(t); });
    if (opt.band) { var d = "M" + opt.band.hi.map(function (v, i) { return sx(i).toFixed(1) + "," + sy(v).toFixed(1); }).join("L") + "L" + opt.band.lo.map(function (v, i) { return sx(i).toFixed(1) + "," + sy(v).toFixed(1); }).reverse().join("L") + "Z"; g.appendChild(svg("path", { d: d, fill: "rgba(63,184,175,.16)" })); }
    opt.series.forEach(function (s) {
      var pts = s.pts.map(function (v, i) { return sx(i).toFixed(1) + "," + sy(v).toFixed(1); }).join(" ");
      if (s.area) { g.appendChild(svg("polygon", { points: sx(0).toFixed(1) + "," + (H - pad.b) + " " + pts + " " + sx(s.pts.length - 1).toFixed(1) + "," + (H - pad.b), fill: s.col, opacity: ".12" })); }
      var pl = svg("polyline", { points: pts, fill: "none", stroke: s.col, "stroke-width": s.w || 2, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": s.dash || "" }); g.appendChild(pl); parts.push(pl);
      if (s.dot) { var lp = s.pts.length - 1; g.appendChild(svg("circle", { cx: sx(lp), cy: sy(s.pts[lp]), r: 4.2, fill: s.col })); }
    });
    (opt.xl || []).forEach(function (t, i) { var x = svg("text", { x: i ? W - pad.r : pad.l, y: H - 5, "text-anchor": i ? "end" : "start", fill: "#7f8da3", "font-size": "9.5", "font-family": MONO }); x.textContent = t; g.appendChild(x); });
    // draw-on: stroke-dash reveal controlled by caller
    g.reveal = function (p) { parts.forEach(function (pl) { if (pl.getAttribute("stroke-dasharray")) return; if (!pl._L) { try { pl._L = pl.getTotalLength(); } catch (e) { pl._L = 0; } } if (!pl._L) return; pl.style.strokeDasharray = pl._L; pl.style.strokeDashoffset = String(pl._L * (1 - p)); }); };
    return g;
  }

  function build(FP, OIL, K, GAS, ATL) {
    var map = new FlowMap(cv, { drift: 5 }); map.start();
    var ov = $("cine-ov"), scenes = [], US = [236, 136];
    var COL = { red: "#e4513f", amber: "#6fa8e6", teal: "#3fb8af", navy: "#5b8def", ink: "#e8eef6" };
    function scene(cls) { var el = h("div", "cs " + cls); ov.appendChild(el); return el; }
    function setArcs(l, p, a) { l.forEach(function (x) { x.p = p; x.a2 = a; }); }
    function setP(l, a) { l.forEach(function (x) { x.a = a; }); }
    function quote(code) { return FP && FP.quotes ? FP.quotes.filter(function (q) { return q.code === code; })[0] : null; }

    // shared map objects
    var HZ = FlowMap.project(56.3, 26.5);
    var dests = ["China", "India", "Japan", "South Korea", "Netherlands"], oilArcs = dests.map(function (d, i) { return { a: HZ, b: FlowMap.centre(d), col: i % 2 ? COL.amber : COL.red, w: 1.6 - i * 0.12, lift: 0.18 + i * 0.05, np: 3, ph: i * 0.2, speed: 0.12 + i * 0.015, p: 0, a2: 1 }; });
    var gulfP = ["Saudi Arabia", "Iraq", "Kuwait", "United Arab Emirates", "Iran", "Qatar", "Oman"].map(function (n) { var c = FlowMap.centre(n); return { x: c[0], y: c[1], col: COL.amber, r: 5, a: 0 }; });
    var CH = [["hormuz", "Strait of Hormuz", [56.3, 26.5], COL.red], ["bab_el_mandeb", "Bab el-Mandeb", [43.4, 12.6], COL.amber], ["suez", "Suez", [32.5, 30.2], COL.teal], ["cape", "Cape of Good Hope", [18.5, -34.4], COL.navy]];
    var chP = CH.map(function (c) { var q = FlowMap.project(c[2][0], c[2][1]); return { x: q[0], y: q[1], col: c[3], r: 9, a: 0 }; });
    var chL = CH.map(function (c, i) { return { x: chP[i].x, y: chP[i].y, t: c[1], a: 0, dx: 12, col: COL.ink }; });
    var eu = FlowMap.centre("Germany"), euP = { x: eu[0], y: eu[1], col: COL.teal, r: 12, a: 0 };
    // minerals arcs
    var chinaN = 0, nSrc = 0, cC = FlowMap.centre("China"), cArcs = [];
    if (ATL) { var usg = ATL.elements.filter(function (e) { return e.usgs && e.sources && e.sources.length; }); nSrc = usg.length; chinaN = usg.filter(function (e) { return /^China/.test(e.sources[0]); }).length; for (var i = 0; i < chinaN; i++) cArcs.push({ a: cC, b: US, col: COL.red, w: 1.1, lift: 0.14 + rnd(i) * 0.3, np: 2, ph: rnd(i + 9), speed: 0.1 + rnd(i + 3) * 0.1, p: 0, a2: 1 }); }
    var usP = { x: US[0], y: US[1], col: COL.navy, r: 8, a: 0 }, cP = { x: cC[0], y: cC[1], col: COL.red, r: 12, a: 0 };
    map.arcs = oilArcs.concat(cArcs); map.pulses = gulfP.concat(chP, [euP, usP, cP]); map.labels = chL;
    function reset() { setArcs(map.arcs, 0, 0); setP(gulfP, 0); setP(chP, 0); setP(chL, 0); euP.a = 0; usP.a = 0; cP.a = 0; map.hi = {}; }

    // ---- scene: title
    var s0 = scene("s0");
    s0.appendChild(h("p", "cs-kick", "Open tracker · oil, gas, shipping, minerals, compute"));
    var t0 = h("h1", "cs-big"); t0.appendChild(document.createTextNode("Energy and strategic")); t0.appendChild(h("br")); t0.appendChild(document.createTextNode("commodities, in the open.")); s0.appendChild(t0);
    s0.appendChild(h("p", "cs-sub", "Prices, ships, storage, minerals and compute supply chains. Every figure shows its source and date. Scroll."));
    var fr = $("fresh-box"); if (fr) { fr.parentNode.removeChild(fr); fr.classList.add("hc-fresh"); s0.appendChild(fr); }
    scenes.push({ el: s0, cam: { cx: 600, cy: 205, k: 1.25, sx: 0, sy: -0.06 }, cvo: 1, upd: function (u, v) { reset(); setArcs(oilArcs, 1, 0.55 * v); setP(gulfP, v); } });

    // ---- scene: oil
    var br = quote("BRENT_FUT"), hist = OIL && OIL.brent && OIL.brent.length ? OIL.brent : null;
    if (br) {
      var s1 = scene("s1"), sp = h("div", "cs-split"), L = h("div"), R = h("div", "cs-side cs-wide");
      var num = h("div", "cs-num"), nb = h("b", null, "0"); num.appendChild(h("small", null, "$")); num.appendChild(nb); L.appendChild(num);
      var chg = br.change_pct_computed;
      L.appendChild(h("p", "cs-cap", "Brent futures, per barrel" + (chg != null ? ", " + (chg > 0 ? "up " : "down ") + Math.abs(chg).toFixed(1) + "% on the day." : ".")));
      L.appendChild(h("p", "cs-src", br.source + ", delayed, as of " + br.as_of.replace("T", " ").slice(0, 16) + " UTC. Daily change computed from the previous close."));
      R.appendChild(h("p", "cs-h", "Brent, daily, last two years")); var ch1 = null;
      if (hist) { var pts = hist.slice(-500).map(function (p) { return p[1]; }); ch1 = lineChart({ w: 560, h: 190, n: pts.length, series: [{ pts: pts, col: COL.amber, w: 2.2, area: true, dot: true }], grid: [60, 80, 100, 120].filter(function (v) { return v > Math.min.apply(null, pts) - 5 && v < Math.max.apply(null, pts) + 5; }), yfmt: function (v) { return "$" + v; }, xl: [hist.slice(-500)[0][0], hist[hist.length - 1][0]], label: "Brent daily history" }); R.appendChild(ch1); R.appendChild(h("p", "cs-src", "History: " + OIL.source + " Last point " + hist[hist.length - 1][0] + ".")); }
      var sk = br.spark_daily; if (sk && sk.length > 3) { R.appendChild(h("p", "cs-h", "Futures, last " + sk.length + " sessions")); var ch2 = lineChart({ w: 560, h: 70, n: sk.length, series: [{ pts: sk, col: COL.red, w: 2, dot: true }], label: "Brent futures sparkline" }); R.appendChild(ch2); }
      sp.appendChild(L); sp.appendChild(R); s1.appendChild(sp);
      scenes.push({ el: s1, cam: { cx: 640, cy: 185, k: 1.9, sx: -0.16, sy: -0.02 }, cvo: 0.9, upd: function (u, v) { var q = sm(0.06, 0.55, u); nb.textContent = (br.price * q).toFixed(2); if (ch1) ch1.reveal(sm(0.12, 0.75, u)); reset(); setArcs(oilArcs, q, v); setP(gulfP, v); } });
    }

    // ---- scene: market tape (sparkline tiles)
    var tapeCodes = ["WTI_FUT", "TTF_FUT", "HH_FUT", "ULSD_FUT", "COPPER_FUT", "ALUM_FUT", "PLAT_FUT", "GOLD_FUT"].map(quote).filter(function (q) { return q && q.spark_daily && q.spark_daily.length > 5; });
    if (tapeCodes.length >= 4) {
      var s5 = scene("s5"); s5.appendChild(h("p", "cs-kick", "Beyond crude")); s5.appendChild(h("h2", "cs-big sm", "Energy and metals, last " + tapeCodes[0].spark_daily.length + " sessions."));
      var grid = h("div", "spk"); var tiles = tapeCodes.map(function (q) {
        var d = h("div"), ch = q.change_pct_computed, col = ch == null ? "#7f8da3" : ch >= 0 ? "#3fb8af" : "#e4513f";
        d.appendChild(h("small", null, q.label.replace(/ futures/i, "").replace(/ \(.*\)/, ""))); d.appendChild(h("b", null, q.price.toLocaleString("en-US", { minimumFractionDigits: q.price < 100 ? 2 : 0, maximumFractionDigits: q.price < 100 ? 2 : 0 })));
        var u = h("u", null, (ch == null ? "" : (ch > 0 ? "+" : "") + ch.toFixed(1) + "% on the day \u00b7 ") + q.unit); u.style.color = col; d.appendChild(u); d.appendChild(Viz.spark(q.spark_daily, col, 200, 34)); grid.appendChild(d); return d;
      });
      s5.appendChild(grid); s5.appendChild(h("p", "cs-src", "ICE, NYMEX, COMEX via Yahoo Finance, delayed; daily change computed from the previous close. As of " + tapeCodes[0].as_of.replace("T", " ").slice(0, 16) + " UTC."));
      scenes.push({ el: s5, cam: { cx: 560, cy: 190, k: 1, sx: 0, sy: -0.1 }, cvo: 0.3, upd: function (u, v) { reset(); tiles.forEach(function (t, i) { var q = sm(0.04 + i * 0.05, 0.3 + i * 0.05, u); t.style.opacity = String(q); t.style.transform = "translateY(" + (1 - q) * 18 + "px)"; }); } });
    }

    // ---- scene: chokepoints
    if (K && K.chokepoints) {
      var s2 = scene("s2"), sp2 = h("div", "cs-split"), L2 = h("div"), R2 = h("div", "cs-side");
      L2.appendChild(h("p", "cs-kick", "The sea lanes")); L2.appendChild(h("h2", "cs-big sm", "Where the ships are."));
      L2.appendChild(h("p", "cs-src", "Daily vessel transits, IMF PortWatch (AIS-derived, published with a lag of several days). Year-earlier comparison computed from the 7-day average."));
      R2.appendChild(h("p", "cs-h", "Daily transits, latest")); var cks = [];
      CH.forEach(function (c) { var d = K.chokepoints[c[0]]; if (!d || !d.latest) return; var row = h("div", "ck"); row.appendChild(h("b", null, c[1])); row.appendChild(h("div", "v", String(d.latest.n_total)));
        var sv = svg("svg", { viewBox: "0 0 86 28", preserveAspectRatio: "none" }), ser = (d.series || []).slice(-45), mx = Math.max.apply(null, ser.map(function (s) { return s.n_total; }).concat([1]));
        sv.appendChild(svg("polyline", { points: ser.map(function (s, k) { return (k / Math.max(1, ser.length - 1) * 86).toFixed(1) + "," + (26 - s.n_total / mx * 24).toFixed(1); }).join(" "), fill: "none", stroke: c[3], "stroke-width": "1.8", "stroke-linejoin": "round" })); row.appendChild(sv);
        var dd = h("div", "d"); dd.appendChild(document.createTextNode(d.latest.date + "  ·  vs a year earlier ")); var chg = d.change_vs_year_earlier_pct_computed; if (chg != null) { var u2 = h("u", null, (chg > 0 ? "+" : "") + Math.round(chg) + "%"); if (chg > 0) u2.style.color = COL.teal; dd.appendChild(u2); } row.appendChild(dd); R2.appendChild(row); cks.push(row); });
      L2.style.alignSelf = "flex-start"; sp2.appendChild(L2); sp2.appendChild(R2); s2.appendChild(sp2);
      scenes.push({ el: s2, cam: { cx: 585, cy: 235, k: 1.4, sx: -0.1, sy: -0.06 }, cvo: 1, upd: function (u, v) { cks.forEach(function (r, i) { r.classList.toggle("in", u > 0.1 + i * 0.1); }); reset(); setP(chP, v); setP(chL, v * sm(0.15, 0.4, u)); } });
    }

    // ---- scene: gas
    var eu0 = GAS && GAS.eu, ser = eu0 && eu0.seasonal;
    if (eu0 && ser && ser.length > 30) {
      var s3 = scene("s3"), sp3 = h("div", "cs-split"), L3 = h("div"), R3 = h("div", "cs-side cs-wide");
      var n3 = h("div", "cs-num"), nb3 = h("b", null, "0"); n3.appendChild(nb3); n3.appendChild(h("small", null, "%")); L3.appendChild(n3);
      var gap = eu0.vs_avg_prior_5y_pts_computed;
      L3.appendChild(h("p", "cs-cap", "of EU gas storage is full" + (gap != null ? ", " + Math.abs(gap).toFixed(1) + " points " + (gap < 0 ? "below" : "above") + " the five-year average." : ".")));
      L3.appendChild(h("p", "cs-src", "GIE AGSI, gas day " + eu0.gas_day + ". Five-year average and differences as computed in data/gas-storage.json."));
      R3.appendChild(h("p", "cs-h", "EU storage, last twelve months"));
      var ch3 = lineChart({ w: 560, h: 210, n: ser.length, ymin: 0, ymax: 100, grid: [25, 50, 75, 100], yfmt: function (v) { return v + "%"; }, band: { lo: ser.map(function (s) { return s.range_5y_min; }), hi: ser.map(function (s) { return s.range_5y_max; }) }, series: [{ pts: ser.map(function (s) { return s.range_5y_mean_computed; }), col: "#7f8da3", w: 1.4, dash: "4 3" }, { pts: ser.map(function (s) { return s.full_pct; }), col: COL.teal, w: 2.6, dot: true }], xl: [ser[0].gas_day, ser[ser.length - 1].gas_day], label: "EU gas storage against five-year range" });
      R3.appendChild(ch3);
      var lg = h("p", "cs-src", "Shaded band: five-year range. Dashed: five-year mean. Line: this year (storage year ends " + ser[ser.length - 1].gas_day + ")."); R3.appendChild(lg);
      sp3.appendChild(L3); sp3.appendChild(R3); s3.appendChild(sp3);
      scenes.push({ el: s3, cam: { cx: 520, cy: 110, k: 2.3, sx: -0.14, sy: 0.02 }, cvo: 0.9, upd: function (u, v) { nb3.textContent = (eu0.full_pct * sm(0.06, 0.5, u)).toFixed(0); ch3.reveal(sm(0.1, 0.7, u)); reset(); euP.a = v; map.hi = { Germany: { col: COL.teal, a: 0.3 * v }, France: { col: COL.teal, a: 0.2 * v }, Italy: { col: COL.teal, a: 0.2 * v }, Spain: { col: COL.teal, a: 0.16 * v }, Netherlands: { col: COL.teal, a: 0.2 * v } }; } });
    }

    // ---- scene: minerals
    if (chinaN) {
      var s4 = scene("s4"), n4 = h("div", "cs-num"), nb4 = h("b", null, "0"); n4.appendChild(nb4); n4.appendChild(h("small", null, "of " + nSrc));
      s4.appendChild(n4); s4.appendChild(h("p", "cs-cap", "critical minerals where China is the largest source of US imports."));
      s4.appendChild(h("p", "cs-src", "Computed from USGS Mineral Commodity Summaries 2026, Figure 2 (leading sources 2021–24). Arcs are schematic."));
      var a4 = h("a", "cs-src", "Open the critical minerals atlas →"); a4.href = "critical-minerals.html"; a4.style.cssText = "font-size:12px;color:var(--ink-2);text-decoration:none;letter-spacing:.08em;margin-top:10px;display:inline-block"; s4.appendChild(a4);
      scenes.push({ el: s4, cam: { cx: 510, cy: 150, k: 1.2, sx: 0.03, sy: -0.06 }, cvo: 1, last: true, upd: function (u, v) { var q = sm(0.08, 0.7, u); nb4.textContent = String(Math.round(chinaN * q)); reset(); setArcs(cArcs, q, v); usP.a = v; cP.a = v; map.hi = { China: { col: COL.red, a: 0.38 * v } }; } });
    }

    var N = scenes.length; root.style.setProperty("--n", String(N));
    var prog = $("cine-prog"), ticks = scenes.map(function () { var i = h("i"); prog.appendChild(i); return i; });
    var cur = -1, tick = false;
    function camFor(c) { if (innerWidth >= 700) return c; return { cx: c.cx, cy: c.cy, k: c.k > 1.5 ? c.k * 0.82 : Math.min(c.k, 1), sx: 0, sy: -0.3 }; }
    function vis(i, pos) { var u = clamp(pos - i, 0, 1), v = sm(0, 0.14, u) * (1 - sm(0.86, 1, u)); if (i === 0) v = 1 - sm(0.86, 1, u); if (scenes[i].last) v = sm(0, 0.14, u); return reduce ? 1 : v; }
    function onScroll() {
      tick = false;
      var rc = root.getBoundingClientRect(), total = Math.max(1, root.offsetHeight - (innerHeight - 50)), P = clamp(-rc.top / total, 0, 0.99999), pos = P * N, idx = reduce ? 0 : Math.min(N - 1, Math.floor(pos));
      if (idx !== cur) { cur = idx; map.go(camFor(scenes[idx].cam)); cv.style.opacity = String(scenes[idx].cvo); ticks.forEach(function (t, i) { t.classList.toggle("on", i === idx); }); }
      scenes.forEach(function (s, i) { var v = vis(i, pos), on = v > 0.01; s.el.style.visibility = on ? "visible" : "hidden"; s.el.style.opacity = String(v); s.el.style.transform = reduce ? "" : "translateY(" + ((1 - v) * (pos - i < 0.5 ? 26 : -26)) + "px)"; });
      scenes.map(function (s, i) { return [Math.abs(pos - i - 0.5), i]; }).sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { if (q[0] < 1.0) { var i = q[1]; scenes[i].upd(clamp(pos - i, 0, 1), vis(i, pos)); } });
      map.dirty = true;
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    map.go(camFor(scenes[0].cam), true); onScroll();
  }
})();
