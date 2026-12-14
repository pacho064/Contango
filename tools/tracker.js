(function () {
  "use strict";
  var cv = document.getElementById("gt-cv"); if (!cv || !window.FlowMap) return;
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function svg(t, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function get(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }); }
  function fmtN(n) { return n >= 1e9 ? (n / 1e9).toFixed(2) + "bn" : n >= 1e6 ? (n / 1e6).toFixed(1) + "m" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n)); }
  var FAMC = { re: "#4aa690", pgm: "#c9922f", bat: "#4f86c9", min: "#d6522a", str: "#8e5b95", non: "#6d7480" };
  var US = [236, 136];
  var narrow = function () { return innerWidth < 900; };

  Promise.all([get("data/cm-atlas.json"), get("data/critical-minerals.json").catch(function () { return null; }), get("data/chokepoints-live.json").catch(function () { return null; })])
    .then(function (r) { start(r[0], r[1], r[2]); })
    .catch(function (e) { $("gt-r").textContent = "The tracker data did not load (" + e.message + ")."; });

  function start(D, T, K) {
    var map = new FlowMap(cv); map.start();
    var E = D.elements.filter(function (e) { return e.usgs; }).sort(function (a, b) { return (b.nir || 0) - (a.nir || 0) || a.name.localeCompare(b.name); });
    var trade = T && T.commodities ? T.commodities : [];
    var CH = [["hormuz", "Strait of Hormuz", [56.3, 26.5], "#e0561f"], ["bab_el_mandeb", "Bab el-Mandeb", [43.4, 12.6], "#d9a04a"], ["suez", "Suez Canal", [32.5, 30.2], "#5fb3a0"], ["cape", "Cape of Good Hope", [18.5, -34.4], "#6c9ad6"]];
    var chP = CH.map(function (c) { var q = FlowMap.project(c[2][0], c[2][1]); return { x: q[0], y: q[1], col: c[3], r: 9, a: 1 }; });
    var chL = CH.map(function (c, i) { return { x: chP[i].x, y: chP[i].y, t: c[1], a: 1, dx: 12, col: "#ece6d8" }; });
    var usP = { x: US[0], y: US[1], col: "#6c9ad6", r: 8, a: 1 }, usL = { x: US[0], y: US[1], t: "United States", a: 1, dx: 12, col: "#9fbce0" };
    var srcP = [], srcL = [];
    var state = { tab: "el", filter: "all", q: "", sel: null, layers: { flows: true, choke: true, hi: true } };
    var tween = null;

    // ----- layers bar
    var bar = $("gt-bar");
    [["flows", "Supply routes"], ["hi", "Source countries"], ["choke", "Chokepoints"]].forEach(function (l) {
      var b = h("button", state.layers[l[0]] ? "on" : "", l[1]); b.type = "button"; b.setAttribute("aria-pressed", "true");
      b.onclick = function () { state.layers[l[0]] = !state.layers[l[0]]; b.classList.toggle("on", state.layers[l[0]]); b.setAttribute("aria-pressed", String(state.layers[l[0]])); compose(); };
      bar.appendChild(b);
    });

    // ----- tabs
    var tabs = $("gt-tabs");
    [["el", "Elements"], ["tr", "Trade lines"], ["ch", "Chokepoints"]].forEach(function (t) {
      var b = h("button", t[0] === "el" ? "on" : "", t[1]); b.type = "button"; b.setAttribute("role", "tab");
      b.onclick = function () { state.tab = t[0]; state.filter = "all"; state.q = ""; $("gt-q").value = ""; [].forEach.call(tabs.children, function (x) { x.classList.toggle("on", x === b); }); drawFilters(); drawList(); pickFirst(); };
      tabs.appendChild(b);
    });
    $("gt-q").addEventListener("input", function (e) { state.q = e.target.value.toLowerCase(); drawList(); });

    function drawFilters() {
      var f = $("gt-f"); f.textContent = "";
      var opts = state.tab === "el" ? [["all", "All"], ["china", "China largest source"], ["full", "100% imported"], ["lic", "China licensed"]] : [];
      opts.forEach(function (o) { var b = h("button", state.filter === o[0] ? "on" : "", o[1]); b.type = "button"; b.onclick = function () { state.filter = o[0]; drawFilters(); drawList(); }; f.appendChild(b); });
      f.style.display = opts.length ? "" : "none"; $("gt-q").parentNode.style.display = state.tab === "ch" ? "none" : "";
    }
    function elMatch(e) {
      if (state.q && (e.name + " " + e.sym).toLowerCase().indexOf(state.q) < 0) return false;
      if (state.filter === "china") return e.sources && /^China/.test(e.sources[0]);
      if (state.filter === "full") return e.nir != null && e.nir >= 100;
      if (state.filter === "lic") return e.china === "licensed" || e.china === "added";
      return true;
    }
    function drawList() {
      var L = $("gt-list"); L.textContent = "";
      if (state.tab === "el") E.filter(elMatch).forEach(function (e) {
        var b = h("button", "gt-it" + (state.sel === e ? " on" : "")); b.type = "button"; var s = h("b", null, e.sym); s.style.setProperty("--tc", FAMC[e.family] || "#6d7480"); b.style.setProperty("--tc", FAMC[e.family] || "#6d7480");
        var n = h("span", null, e.name); n.appendChild(h("small", null, e.sources && e.sources[0] ? "Largest source: " + e.sources[0] : "Source not listed"));
        var v = h("em", null, e.nir == null ? "n/a" : (e.nir_q || "") + e.nir + "%"); if (e.nir != null) { var i = h("i"); i.style.transform = "scaleX(" + e.nir / 100 + ")"; v.appendChild(i); }
        b.appendChild(s); b.appendChild(n); b.appendChild(v); b.onclick = function () { selectEl(e); }; L.appendChild(b);
      });
      else if (state.tab === "tr") trade.filter(function (c) { return !state.q || c.name.toLowerCase().indexOf(state.q) >= 0; }).forEach(function (c) {
        var b = h("button", "gt-it" + (state.sel === c ? " on" : "")); b.type = "button"; b.style.setProperty("--tc", "#d9a04a"); b.appendChild(h("b", null, c.hs.slice(0, 4)));
        var n = h("span", null, c.name); n.appendChild(h("small", null, "HS " + c.hs + " · " + (c.group || ""))); var o = c.us_imports.top_origins[0];
        b.appendChild(n); b.appendChild(h("em", null, o ? Math.round(o.share_pct_computed) + "%" : "")); b.onclick = function () { selectTrade(c); }; L.appendChild(b);
      });
      else CH.forEach(function (c, i) {
        var d = K && K.chokepoints && K.chokepoints[c[0]]; var b = h("button", "gt-it" + (state.sel === c ? " on" : "")); b.type = "button"; b.style.setProperty("--tc", c[3]); b.appendChild(h("b", null, String(i + 1)));
        var n = h("span", null, c[1]); n.appendChild(h("small", null, d && d.latest ? d.latest.date : "no data")); b.appendChild(n); b.appendChild(h("em", null, d && d.latest ? String(d.latest.n_total) : "")); b.onclick = function () { selectCh(c); }; L.appendChild(b);
      });
    }

    // ----- map composition
    function compose() {
      var list = [], hi = {}, pu = [], lb = [];
      if (state.sel && state.arcs) { if (state.layers.flows) list = state.arcs; }
      if (state.layers.hi && state.hiCountries) hi = state.hiCountries;
      if (state.layers.choke) { pu = pu.concat(chP); lb = lb.concat(chL); }
      if (state.sel && state.tab !== "ch") { pu = pu.concat(srcP, [usP]); lb = lb.concat(srcL, [usL]); }
      map.arcs = list; map.pulses = pu; map.labels = lb; map.hi = hi; map.dirty = true;
    }
    function fit(points, extra) {
      var xs = points.map(function (p) { return p[0] - US[0] > 500 ? p[0] - 1000 : (US[0] - p[0] > 500 ? p[0] + 1000 : p[0]); }), ys = points.map(function (p) { return p[1]; });
      var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs), miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
      var sx = Math.max(60, maxx - minx), sy = Math.max(40, maxy - miny), W = map.W, H = map.H, usable = narrow() ? 0.9 : 0.46;
      var k = clamp(Math.min(W * usable / (map.base * sx * 1.25), H * 0.62 / (map.base * sy * 1.9)) * 0.85, 0.9, 3.0);
      map.go({ cx: (minx + maxx) / 2, cy: (miny + maxy) / 2 + 8, k: k, sx: 0, sy: narrow() ? -0.02 : 0.03 });
    }
    function growArcs(arcs) {
      if (tween) cancelAnimationFrame(tween); var t0 = performance.now(); arcs.forEach(function (a) { a.p = 0; });
      (function f(now) { var u = clamp((now - t0) / 1100, 0, 1), e = 1 - Math.pow(1 - u, 3); arcs.forEach(function (a, i) { a.p = clamp((e - i * 0.05) / (1 - i * 0.05), 0, 1); }); map.dirty = true; if (u < 1) tween = requestAnimationFrame(f); })(t0);
    }
    function setRoutes(items, col) {
      // items: [{name, w}] ordered by rank
      var arcs = [], hi = {}, pts = [US]; srcP = []; srcL = [];
      items.forEach(function (it, i) {
        var c = FlowMap.centre(it.name); if (!c) return; pts.push(c);
        arcs.push({ a: c, b: US, col: it.name.indexOf("China") === 0 ? "#e0561f" : col, w: it.w, lift: 0.16 + (i % 4) * 0.06, np: 2 + (i === 0 ? 2 : 0), ph: i * 0.23, speed: 0.12 + i * 0.01, p: 0, a2: 1 });
        srcP.push({ x: c[0], y: c[1], col: it.name.indexOf("China") === 0 ? "#e0561f" : col, r: 5 + it.w * 1.6, a: 1 });
        srcL.push({ x: c[0], y: c[1], t: it.label || it.name, a: 1, dx: 10, dy: -12, col: "#ece6d8" });
        var key = (FlowMap.centre(it.name) && (function (n) { var A = { "Republic of Korea": "South Korea", "Rep. of Korea": "South Korea", "China (incl. Hong Kong)": "China", "China, Hong Kong SAR": "China", "Türkiye": "Turkey", "Viet Nam": "Vietnam", "Bolivia (Plurinational State of)": "Bolivia", "Bahrain": "Qatar", "Other Asia, nes": "Taiwan" }; return A[n] || n; })(it.name));
        hi[key] = { col: key === "China" ? "#e0561f" : col, a: key === "China" ? 0.34 : 0.22 };
      });
      hi["United States of America"] = { col: "#6c9ad6", a: 0.2 };
      state.arcs = arcs; state.hiCountries = hi; compose(); growArcs(arcs); fit(pts);
    }

    // ----- detail panel
    var R = $("gt-r");
    function kv(dl, k, v) { dl.appendChild(h("dt", null, k)); var d = h("dd"); if (v && v.nodeType) d.appendChild(v); else d.textContent = v; dl.appendChild(d); }
    function selectEl(e) {
      state.sel = e; drawList(); R.textContent = "";
      R.appendChild(h("p", "k", (D.families[e.family] || "Other") + " · atomic number " + e.z));
      R.appendChild(h("h2", null, e.name)); if (e.uses) R.appendChild(h("p", null, e.uses));
      R.appendChild(h("h3", null, "US import reliance, 2025"));
      var big = h("div", "gt-big", e.nir == null ? "n/a" : (e.nir_q || "") + e.nir); if (e.nir != null) big.appendChild(h("small", null, "% of consumption imported")); R.appendChild(big);
      if (e.nir != null) { var m = h("div", "gt-meter"), i = h("i"); i.style.width = e.nir + "%"; m.appendChild(i); R.appendChild(m); }
      if (e.nir_note) R.appendChild(h("p", null, "Applies to: " + e.nir_note + "."));
      R.appendChild(h("h3", null, "Largest import sources, ranked"));
      (e.sources || []).forEach(function (s, i) { var r = h("div", "gt-rk"); r.appendChild(h("b", null, String(i + 1))); r.appendChild(h("div", null, s)); r.appendChild(h("span", null, i === 0 ? "largest" : "")); R.appendChild(r); });
      if (!(e.sources || []).length) R.appendChild(h("p", null, "USGS does not name sources for this element."));
      R.appendChild(h("h3", null, "Where it sits on the lists"));
      var pills = h("div"); pills.appendChild(h("span", "gt-pill b", "US critical list 2025" + (e.usgs_new ? " (added)" : "")));
      if (e.doe_short === "critical") pills.appendChild(h("span", "gt-pill r", "DOE 2023: critical")); else if (e.doe_short === "near") pills.appendChild(h("span", "gt-pill a", "DOE 2023: near-critical"));
      if (e.china === "licensed") pills.appendChild(h("span", "gt-pill r", "China export licence")); else if (e.china === "added") pills.appendChild(h("span", "gt-pill a", "China licence, newly added"));
      R.appendChild(pills);
      R.appendChild(h("div", "gt-src", "Source: USGS Mineral Commodity Summaries 2026 (Figure 2: reliance 2025, leading sources 2021–24); USGS 2025 list; DOE 2023; Chinese export-control notices as recorded in Contango's atlas (data/cm-atlas.json, built " + D.built + "). Arcs are schematic."));
      var srcs = (e.sources || []).slice(0, 6).map(function (s, i) { return { name: s, w: Math.max(1, 3.2 - i * 0.45) }; });
      setRoutes(srcs, FAMC[e.family] || "#d9a04a");
      setLeg("Arc width follows rank among USGS leading sources, not trade volume.");
    }
    function selectTrade(c) {
      state.sel = c; drawList(); R.textContent = ""; var u = c.us_imports;
      R.appendChild(h("p", "k", "HS " + c.hs + " · US imports " + u.latest_year)); R.appendChild(h("h2", null, c.name)); if (c.caution) R.appendChild(h("p", null, c.caution));
      R.appendChild(h("h3", null, "Total US imports"));
      R.appendChild(h("div", "gt-big", "$" + fmtN(u.total_usd)));
      R.appendChild(h("h3", null, "Origins, share of value"));
      var mx = Math.max.apply(null, u.top_origins.map(function (o) { return o.share_pct_computed; })) || 1;
      u.top_origins.forEach(function (o, i) { var r = h("div", "gt-rk"); r.appendChild(h("b", null, String(i + 1))); r.appendChild(h("div", null, o.partner)); r.appendChild(h("span", null, o.share_pct_computed.toFixed(1) + "% · $" + fmtN(o.usd))); var b = h("div", "bar"); b.style.setProperty("--bc", o.partner.indexOf("China") === 0 ? "#e0561f" : "#d9a04a"); r.appendChild(b); R.appendChild(r); requestAnimationFrame(function () { b.style.width = (o.share_pct_computed / mx * 100) + "%"; }); });
      var ser = (u.series || []).filter(function (s) { return s.china_share_pct_computed != null; });
      if (ser.length > 1) {
        R.appendChild(h("h3", null, "China's share of US imports, by year"));
        var W = 330, H = 120, g = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "gt-svg", role: "img", "aria-label": "China share by year" });
        var xs = function (i) { return 14 + i * (W - 28) / (ser.length - 1); }, ys = function (v) { return H - 22 - v / 100 * (H - 40); };
        [0, 50, 100].forEach(function (v) { g.appendChild(svg("line", { x1: 8, x2: W - 8, y1: ys(v), y2: ys(v), stroke: "rgba(236,230,216,.14)" })); var t = svg("text", { x: W - 8, y: ys(v) - 3, "text-anchor": "end", fill: "#8a8678", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t.textContent = v + "%"; g.appendChild(t); });
        g.appendChild(svg("polyline", { points: ser.map(function (s, i) { return xs(i) + "," + ys(s.china_share_pct_computed); }).join(" "), fill: "none", stroke: "#e0561f", "stroke-width": "2.4", "stroke-linejoin": "round" }));
        ser.forEach(function (s, i) { g.appendChild(svg("circle", { cx: xs(i), cy: ys(s.china_share_pct_computed), r: 3.4, fill: "#e0561f" })); var t = svg("text", { x: xs(i), y: H - 6, "text-anchor": "middle", fill: "#8a8678", "font-size": "9.5", "font-family": "IBM Plex Mono,monospace" }); t.textContent = String(s.year); g.appendChild(t); var v = svg("text", { x: xs(i), y: ys(s.china_share_pct_computed) - 8, "text-anchor": "middle", fill: "#ece6d8", "font-size": "10", "font-family": "IBM Plex Mono,monospace" }); v.textContent = Math.round(s.china_share_pct_computed); g.appendChild(v); });
        R.appendChild(g);
      }
      R.appendChild(h("div", "gt-src", "Source: UN Comtrade, US imports by partner, HS " + c.hs + ", generated " + (T.generated_utc || "").slice(0, 10) + ". Shares computed by Contango. Hong Kong is drawn at China; Taiwan appears as “Other Asia, nes”. Arcs are schematic."));
      setRoutes(u.top_origins.map(function (o) { return { name: o.partner, w: 0.8 + o.share_pct_computed / 100 * 5.2, label: o.partner + " " + Math.round(o.share_pct_computed) + "%" }; }), "#d9a04a");
      setLeg("Arc width follows each origin's share of US import value.");
    }
    function selectCh(c) {
      state.sel = c; state.arcs = null; state.hiCountries = null; drawList(); R.textContent = ""; compose();
      var d = K && K.chokepoints && K.chokepoints[c[0]];
      R.appendChild(h("p", "k", "Chokepoint · IMF PortWatch")); R.appendChild(h("h2", null, c[1]));
      var q = FlowMap.project(c[2][0], c[2][1]); map.go({ cx: q[0], cy: q[1], k: narrow() ? 1.8 : 2.0, sx: narrow() ? 0 : -0.02, sy: 0 });
      if (!d || !d.latest) { R.appendChild(h("p", null, "No data loaded for this chokepoint.")); return; }
      R.appendChild(h("h3", null, "Vessels per day, latest (" + d.latest.date + ")"));
      var big = h("div", "gt-big", String(d.latest.n_total)); big.appendChild(h("small", null, "transits")); R.appendChild(big);
      var dl = h("dl", "gt-kv"); kv(dl, "Tankers", String(d.latest.n_tanker)); kv(dl, "Cargo", String(d.latest.n_cargo)); kv(dl, "Container", String(d.latest.n_container)); kv(dl, "Dry bulk", String(d.latest.n_dry_bulk));
      if (d.avg7_computed) kv(dl, "7-day average", d.avg7_computed.value + " (" + d.avg7_computed.from + " to " + d.avg7_computed.to + ")");
      if (d.avg7_year_earlier_computed) kv(dl, "A year earlier", String(d.avg7_year_earlier_computed.value));
      if (d.change_vs_year_earlier_pct_computed != null) kv(dl, "Change", (d.change_vs_year_earlier_pct_computed > 0 ? "+" : "") + d.change_vs_year_earlier_pct_computed + "% (computed)");
      R.appendChild(dl);
      R.appendChild(h("h3", null, "Daily transits, last " + (d.series || []).length + " days"));
      var ser = d.series || [], W = 340, H = 140, mx = Math.max.apply(null, ser.map(function (s) { return s.n_total; }).concat([1, d.avg7_year_earlier_computed ? d.avg7_year_earlier_computed.value : 0])), g = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "gt-svg", role: "img", "aria-label": "Daily transit counts" });
      var bw = (W - 16) / Math.max(1, ser.length);
      ser.forEach(function (s, i) { var bh = s.n_total / mx * (H - 26), r = svg("rect", { x: 8 + i * bw + 0.6, y: H - 16 - bh, width: Math.max(1.2, bw - 1.2), height: bh, rx: 1.2, fill: c[3], opacity: i === ser.length - 1 ? 1 : 0.7 }); var t = svg("title", {}); t.textContent = s.date + ": " + s.n_total + " transits"; r.appendChild(t); g.appendChild(r); });
      if (d.avg7_year_earlier_computed) { var yy = H - 16 - d.avg7_year_earlier_computed.value / mx * (H - 26); g.appendChild(svg("line", { x1: 8, x2: W - 8, y1: yy, y2: yy, stroke: "#ece6d8", "stroke-dasharray": "4 3", "stroke-width": "1" })); var tx = svg("text", { x: W - 8, y: yy - 4, "text-anchor": "end", fill: "#ece6d8", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); tx.textContent = "7-day average a year earlier"; g.appendChild(tx); }
      var t0 = svg("text", { x: 8, y: H - 3, fill: "#8a8678", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t0.textContent = ser[0] ? ser[0].date : ""; g.appendChild(t0);
      var t1 = svg("text", { x: W - 8, y: H - 3, "text-anchor": "end", fill: "#8a8678", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t1.textContent = ser.length ? ser[ser.length - 1].date : ""; g.appendChild(t1);
      R.appendChild(g);
      R.appendChild(h("div", "gt-src", "Source: IMF PortWatch (portwatch.imf.org), AIS-derived daily vessel transit counts, published with a lag of several days. Data written to data/chokepoints-live.json" + (K._updated ? " at " + K._updated : "") + ". Counts are vessels, not cargo."));
      setLeg("Marker position is the strait, not a vessel.");
    }
    function setLeg(t) { $("gt-leg").textContent = t; }
    function pickFirst() {
      if (state.tab === "el") selectEl(E.filter(function (e) { return e.sym === "Ga"; })[0] || E[0]);
      else if (state.tab === "tr") { if (trade.length) selectTrade(trade[0]); else R.textContent = "No trade lines loaded."; }
      else selectCh(CH[0]);
    }
    // click a chokepoint marker on the map
    cv.addEventListener("click", function (ev) {
      if (!state.layers.choke) return; var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, best = -1, bd = 26;
      chP.forEach(function (p, i) { var s = map.sp(p.x, p.y), d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { state.tab = "ch"; [].forEach.call(tabs.children, function (b, i) { b.classList.toggle("on", i === 2); }); drawFilters(); drawList(); selectCh(CH[best]); }
    });
    drawFilters(); drawList(); pickFirst();
    var rs; window.addEventListener("resize", function () { clearTimeout(rs); rs = setTimeout(function () { if (state.tab === "el" && state.sel) selectEl(state.sel); }, 250); });
  }
})();
