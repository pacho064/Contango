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
    var CH = [["hormuz", "Strait of Hormuz", [56.3, 26.5], "#e4513f"], ["bab_el_mandeb", "Bab el-Mandeb", [43.4, 12.6], "#6fa8e6"], ["suez", "Suez Canal", [32.5, 30.2], "#3fb8af"], ["cape", "Cape of Good Hope", [18.5, -34.4], "#5b8def"]];
    var chP = CH.map(function (c) { var q = FlowMap.project(c[2][0], c[2][1]); return { x: q[0], y: q[1], col: c[3], r: 9, a: 1 }; });
    var chL = CH.map(function (c, i) { return { x: chP[i].x, y: chP[i].y, t: c[1], a: 1, dx: 12, col: "#e8eef6" }; });
    var usP = { x: US[0], y: US[1], col: "#5b8def", r: 8, a: 1 }, usL = { x: US[0], y: US[1], t: "United States", a: 1, dx: 12, col: "#9fbce0" };
    var srcP = [], srcL = [];
    var state = { tab: "el", filter: "all", q: "", sel: null, layers: { flows: true, choke: true, hi: true, lanes: true, ports: true }, bin: null };
    var tween = null;

    // ----- layers bar
    var bar = $("gt-bar");
    [["flows", "Supply routes"], ["hi", "Source countries"], ["choke", "Chokepoints"], ["lanes", "Sea lanes"], ["ports", "Terminals"]].forEach(function (l) {
      var b = h("button", state.layers[l[0]] ? "on" : "", l[1]); b.type = "button"; b.setAttribute("aria-pressed", "true");
      b.onclick = function () { state.layers[l[0]] = !state.layers[l[0]]; b.classList.toggle("on", state.layers[l[0]]); b.setAttribute("aria-pressed", String(state.layers[l[0]])); compose(); };
      bar.appendChild(b);
    });

    // ----- tabs
    var tabs = $("gt-tabs");
    [["el", "Elements"], ["tr", "Trade"], ["ch", "Chokes"], ["src", "Sources"], ["tm", "Timeline"]].forEach(function (t) {
      var b = h("button", t[0] === "el" ? "on" : "", t[1]); b.type = "button"; b.setAttribute("role", "tab");
      b.onclick = function () { state.tab = t[0]; state.filter = "all"; state.q = ""; $("gt-q").value = ""; stopPlay(); hideCall(); state.bin = null; [].forEach.call(tabs.children, function (x) { x.classList.toggle("on", x === b); }); drawFilters(); drawList(); pickFirst(); };
      tabs.appendChild(b);
    });
    $("gt-q").addEventListener("input", function (e) { state.q = e.target.value.toLowerCase(); drawList(); });

    function drawFilters() {
      var f = $("gt-f"); f.textContent = "";
      if (state.tab === "src") { drawBins(f); f.style.display = ""; $("gt-q").parentNode.style.display = "none"; return; }
      var opts = state.tab === "el" ? [["all", "All"], ["china", "China largest source"], ["full", "100% imported"], ["lic", "China licensed"]] : [];
      opts.forEach(function (o) { var b = h("button", state.filter === o[0] ? "on" : "", o[1]); b.type = "button"; b.onclick = function () { state.filter = o[0]; drawFilters(); drawList(); }; f.appendChild(b); });
      f.style.display = opts.length ? "" : "none"; $("gt-q").parentNode.style.display = (state.tab === "ch" || state.tab === "tm") ? "none" : "";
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
      if (state.tab === "src") { drawSrcList(L); return; }
      if (state.tab === "tm") { drawTmList(L); return; }
      if (state.tab === "el") E.filter(elMatch).forEach(function (e) {
        var b = h("button", "gt-it" + (state.sel === e ? " on" : "")); b.type = "button"; var s = h("b", null, e.sym); s.style.setProperty("--tc", FAMC[e.family] || "#6d7480"); b.style.setProperty("--tc", FAMC[e.family] || "#6d7480");
        var n = h("span", null, e.name); n.appendChild(h("small", null, e.sources && e.sources[0] ? "Largest source: " + e.sources[0] : "Source not listed"));
        var v = h("em", null, e.nir == null ? "n/a" : (e.nir_q || "") + e.nir + "%"); if (e.nir != null) { var i = h("i"); i.style.transform = "scaleX(" + e.nir / 100 + ")"; v.appendChild(i); }
        b.appendChild(s); b.appendChild(n); b.appendChild(v); b.onclick = function () { selectEl(e); }; L.appendChild(b);
      });
      else if (state.tab === "tr") trade.filter(function (c) { return !state.q || c.name.toLowerCase().indexOf(state.q) >= 0; }).forEach(function (c) {
        var b = h("button", "gt-it" + (state.sel === c ? " on" : "")); b.type = "button"; b.style.setProperty("--tc", "#6fa8e6"); b.appendChild(h("b", null, c.hs.slice(0, 4)));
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
      map.lines = state.layers.lanes ? lanes : []; map.markers = state.layers.ports ? portM : [];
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
        arcs.push({ a: c, b: US, col: it.name.indexOf("China") === 0 ? "#e4513f" : col, w: it.w, lift: 0.16 + (i % 4) * 0.06, np: 2 + (i === 0 ? 2 : 0), ph: i * 0.23, speed: 0.12 + i * 0.01, p: 0, a2: 1 });
        srcP.push({ x: c[0], y: c[1], col: it.name.indexOf("China") === 0 ? "#e4513f" : col, r: 5 + it.w * 1.6, a: 1 });
        srcL.push({ x: c[0], y: c[1], t: it.label || it.name, a: 1, dx: 10, dy: -12, col: "#e8eef6" });
        var key = (FlowMap.centre(it.name) && (function (n) { var A = { "Republic of Korea": "South Korea", "Rep. of Korea": "South Korea", "China (incl. Hong Kong)": "China", "China, Hong Kong SAR": "China", "Türkiye": "Turkey", "Viet Nam": "Vietnam", "Bolivia (Plurinational State of)": "Bolivia", "Bahrain": "Qatar", "Other Asia, nes": "Taiwan" }; return A[n] || n; })(it.name));
        hi[key] = { col: key === "China" ? "#e4513f" : col, a: key === "China" ? 0.34 : 0.22 };
      });
      hi["United States of America"] = { col: "#5b8def", a: 0.2 };
      state.arcs = arcs; state.hiCountries = hi; compose(); growArcs(arcs); fit(pts);
    }


    // ----- sea lanes and terminals (schematic; positions approximate)
    function smooth(pts, n) { var o = []; for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (var t = 0; t < n; t++) { var u = t / n, u2 = u * u, u3 = u2 * u; o.push([0, 1].map(function (k) { return 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3); })); } } o.push(pts[pts.length - 1]); return o; }
    function ll(a) { return a.map(function (q) { return FlowMap.project(q[0], q[1]); }); }
    var lanes = [
      { pts: smooth(ll([[56.3, 26.5], [59, 23], [55, 14], [45, 12.2], [43.4, 12.6], [41, 15], [37, 21], [34, 27], [32.5, 30.2], [30, 33], [20, 34.6], [8, 37.4], [-5.6, 36]]), 8), col: "#6fa8e6", w: 1.8, dash: [7, 7], flow: 14, a: 0.8 },
      { pts: smooth(ll([[56.3, 26.5], [60, 22], [68, 14], [78, 7], [90, 5], [100, 3], [104, 1.3], [110, 6], [118, 15], [124, 24], [130, 31]]), 8), col: "#3fb8af", w: 1.8, dash: [7, 7], flow: 14, a: 0.8 },
      { pts: smooth(ll([[45, 12.2], [50, 0], [43, -16], [32, -30], [18.5, -34.4], [8, -26], [-2, -8], [-14, 14], [-15, 30], [-8, 40]]), 8), col: "#9b8cf0", w: 1.6, dash: [4, 8], flow: 10, a: 0.7 }
    ];
    var PORTS = [["kharg", "Kharg Island, Iran"], ["jask", "Jask, Iran"], ["jubail", "Jubail, Saudi Arabia"], ["abq", "Abqaiq, Saudi Arabia"], ["kirkuk", "Kirkuk, Iraq"], ["ceyhan", "Ceyhan, Türkiye"], ["baniyas", "Baniyas, Syria"], ["minaf", "Mina al-Ahmadi, Kuwait"], ["sitra", "Sitra, Bahrain"], ["rasl", "Ras Laffan, Qatar"], ["sohar", "Sohar, Oman"], ["duqm", "Duqm, Oman"]];
    var XY = (window.WORLD_MAP && window.WORLD_MAP.xy) || {};
    var portM = PORTS.filter(function (q) { return XY[q[0]]; }).map(function (q) { return { x: XY[q[0]][0], y: XY[q[0]][1], col: "#e8eef6", shape: "sq", r: 2.6, a: 0.95, name: q[1] }; });

    // ----- sources: choropleth by number of elements a country is the largest source of
    var SC = {}; E.forEach(function (e) { var n = e.sources && e.sources[0]; if (!n) return; n = /^China/.test(n) ? "China" : n; (SC[n] = SC[n] || []).push(e); });
    var SN = Object.keys(SC).sort(function (a, b) { return SC[b].length - SC[a].length || a.localeCompare(b); });
    var BINS = [[1, 1, "1 element", "#2f6aa8"], [2, 3, "2–3", "#3f9fd0"], [4, 7, "4–7", "#6fd0e0"], [8, 99, "8 or more", "#e4513f"]];
    function binOf(n) { for (var i = 0; i < BINS.length; i++) if (n >= BINS[i][0] && n <= BINS[i][1]) return i; return 0; }
    function srcHi() { var hi = {}; SN.forEach(function (n) { var b = binOf(SC[n].length); if (state.bin != null && state.bin !== b) return; hi[FlowMap.norm(n)] = { col: BINS[b][3], a: state.sel === n ? 0.85 : 0.55 }; }); return hi; }
    function drawBins(f) {
      f.appendChild(h("p", "gt-lg-t", SN.length + " countries are the largest source of at least one element. Click a band to filter."));
      BINS.forEach(function (b, i) { var n = SN.filter(function (c) { return binOf(SC[c].length) === i; }).length; var btn = h("button", "gt-bin" + (state.bin === i ? " on" : "")); btn.type = "button"; var sw = h("i"); sw.style.background = b[3]; btn.appendChild(sw); btn.appendChild(document.createTextNode(b[2] + " · " + n)); btn.onclick = function () { state.bin = state.bin === i ? null : i; drawFilters(); drawList(); state.hiCountries = srcHi(); compose(); }; f.appendChild(btn); });
    }
    function drawSrcList(L) {
      SN.filter(function (n) { return state.bin == null || binOf(SC[n].length) === state.bin; }).forEach(function (n) {
        var b = h("button", "gt-it" + (state.sel === n ? " on" : "")); b.type = "button"; var c = h("b", null, String(SC[n].length)); c.style.setProperty("--tc", BINS[binOf(SC[n].length)][3]); b.style.setProperty("--tc", BINS[binOf(SC[n].length)][3]);
        var nm = h("span", null, n); nm.appendChild(h("small", null, SC[n].map(function (e) { return e.sym; }).join(" "))); b.appendChild(c); b.appendChild(nm); b.appendChild(h("em", null, "")); b.onclick = function () { selectSrc(n); }; L.appendChild(b);
      });
    }
    var tip = h("div", "gt-tip"); tip.style.display = "none"; $("gt").appendChild(tip);
    var call = h("div", "gt-call"); call.style.display = "none"; $("gt").appendChild(call);
    var lead = svg("svg", { class: "gt-lead" }); lead.style.display = "none"; $("gt").appendChild(lead); var callT = null, callFor = null;
    function hideCall() { call.style.display = "none"; lead.style.display = "none"; callFor = null; clearTimeout(callT); }
    function placeCall() {
      if (!callFor || state.tab !== "src") return; var c = FlowMap.centre(callFor); if (!c) return; var p = map.sp(c[0], c[1]), W = $("gt").clientWidth;
      var cw = 250, left = p[0] + 70, top = Math.max(70, p[1] - 150); if (left + cw > W - (narrow() ? 8 : 410)) left = Math.max(8, p[0] - 70 - cw); if (narrow()) { left = Math.max(8, Math.min(W - cw - 8, p[0] - cw / 2)); top = Math.max(60, p[1] - 170); }
      call.style.left = left + "px"; call.style.top = top + "px"; call.style.display = "block";
      var cx = left < p[0] ? left + cw : left, cy = top + 40; lead.textContent = ""; lead.style.display = "block";
      lead.appendChild(svg("line", { x1: p[0], y1: p[1], x2: cx, y2: cy, stroke: "#e8eef6", "stroke-width": 1.2 })); lead.appendChild(svg("circle", { cx: p[0], cy: p[1], r: 4, fill: "none", stroke: "#e8eef6", "stroke-width": 1.4 }));
    }
    function showCall(n) {
      hideCall(); callFor = n; call.textContent = ""; var x = h("button", "gt-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = hideCall; call.appendChild(x);
      call.appendChild(h("h4", null, n)); call.appendChild(h("p", null, "Largest source of " + SC[n].length + (SC[n].length === 1 ? " element" : " elements") + " for the United States"));
      var pl = h("div", "gt-pl"); SC[n].forEach(function (e) { var b = h("b", null, e.sym); b.title = e.name; b.style.background = FAMC[e.family] || "#6d7480"; pl.appendChild(b); }); call.appendChild(pl);
      call.appendChild(h("small", null, "USGS MCS 2026, Fig. 2, 2021–24")); callT = setTimeout(placeCall, 1100);
    }
    function selectSrc(n) {
      state.sel = n; state.arcs = null; state.hiCountries = srcHi(); drawList(); R.textContent = ""; compose(); hideCall();
      if (!n) {
        R.appendChild(h("p", "k", "Who supplies the United States")); R.appendChild(h("h2", null, "Largest sources"));
        R.appendChild(h("p", null, "Each country is shaded by how many of the " + E.length + " listed elements it supplies more than anyone else. Hover for a name, click a country or a band to filter."));
        var tmv = Viz.treemap(SN.map(function (c) { return { label: c, value: SC[c].length, color: BINS[binOf(SC[c].length)][3] }; }), 340, 240, { label: "Largest source by number of elements" }); R.appendChild(tmv.el); tmv.reveal(0); var q0 = performance.now(); (function f(t) { var u = clamp((t - q0) / 900, 0, 1); tmv.reveal(u); if (u < 1) requestAnimationFrame(f); })(q0);
        R.appendChild(h("p", "gt-src", "Computed from USGS Mineral Commodity Summaries 2026, Figure 2: first-named import source for 2021–24. Country shapes: Natural Earth.")); map.go({ cx: 500, cy: 250, k: narrow() ? 1.1 : 0.82, sx: 0, sy: 0 }); return;
      }
      var els = SC[n]; R.appendChild(h("p", "k", "Largest import source")); R.appendChild(h("h2", null, n));
      var big = h("div", "gt-big", String(els.length)); big.appendChild(h("small", null, els.length === 1 ? "element" : "elements")); R.appendChild(big);
      var st = Viz.strip(els.map(function (e) { return { sym: e.sym, val: e.nir == null ? null : (e.nir_q || "") + e.nir, color: FAMC[e.family] || "#6d7480", title: e.name }; })); R.appendChild(st.el); st.reveal(0); var q1 = performance.now(); (function f(t) { var u = clamp((t - q1) / 800, 0, 1); st.reveal(u); if (u < 1) requestAnimationFrame(f); })(q1);
      R.appendChild(h("h3", null, "Elements and US import reliance"));
      els.slice().sort(function (a, b) { return (b.nir || 0) - (a.nir || 0); }).forEach(function (e) { var r = h("div", "gt-rk"); r.appendChild(h("b", null, e.sym)); r.appendChild(h("div", null, e.name)); r.appendChild(h("span", null, e.nir == null ? "n/a" : (e.nir_q || "") + e.nir + "% imported")); R.appendChild(r); });
      R.appendChild(h("p", "gt-src", "Source: USGS Mineral Commodity Summaries 2026, Figure 2 (first-named source, 2021–24; reliance is 2025)."));
      var c = FlowMap.centre(n); if (c) { map.go({ cx: c[0], cy: c[1], k: narrow() ? 1.8 : 2.2, sx: narrow() ? 0 : -0.04, sy: 0 }); showCall(n); }
    }
    cv.addEventListener("mousemove", function (ev) {
      var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, txt = null;
      if (state.layers.ports) portM.forEach(function (m) { var q = map.sp(m.x, m.y); if (Math.hypot(q[0] - x, q[1] - y) < 9) txt = m.name + " (terminal, approximate)"; });
      if (!txt && state.tab === "src") { var nm = map.hit(x, y); if (nm) { var k = SN.filter(function (c) { return FlowMap.norm(c) === nm || c === nm; })[0]; txt = k ? nm + ": largest source of " + SC[k].length : nm; } }
      if (txt) { tip.textContent = txt; tip.style.left = Math.min(x + 14, r.width - 230) + "px"; tip.style.top = (y + 14) + "px"; tip.style.display = "block"; cv.style.cursor = "pointer"; } else { tip.style.display = "none"; cv.style.cursor = "grab"; }
    });
    cv.addEventListener("mouseleave", function () { tip.style.display = "none"; });
    cv.addEventListener("click", function (ev) {
      if (state.tab !== "src") return; var r = cv.getBoundingClientRect(), nm = map.hit(ev.clientX - r.left, ev.clientY - r.top); if (!nm) return;
      var k = SN.filter(function (c) { return FlowMap.norm(c) === nm || c === nm; })[0]; if (k) selectSrc(k);
    });
    window.addEventListener("resize", function () { placeCall(); });

    // ----- timeline: China's share of US imports across the Comtrade lines, 2021-2025, as a radar that morphs
    var TL = trade.filter(function (c) { return c.us_imports && c.us_imports.series && c.us_imports.series.length > 1; });
    var SHORT = { "Rare-earth metals, scandium, yttrium": "RE metals", "Rare-earth compounds incl. oxides": "RE oxides", "Permanent magnets, metal": "Magnets", "Natural graphite, powder or flakes": "Graphite", "Lithium carbonates": "Li carbonate", "Cobalt unwrought, mattes, powders": "Co metal", "Cobalt oxides and hydroxides": "Co oxides", "Gallium, germanium and others, unwrought": "Ga, Ge", "Antimony, unwrought and powders": "Sb metal", "Antimony ores and concentrates": "Sb ore", "Tungsten ores and concentrates": "W ore", "Tungsten, unwrought": "W metal" };
    var YRS = TL.length ? TL[0].us_imports.series.map(function (x) { return x.year; }) : [];
    function tlVal(c, yr) { var q = c.us_imports.series.filter(function (x) { return x.year === yr; })[0]; return q && q.china_share_pct_computed != null ? q.china_share_pct_computed : null; }
    var playRaf = null, tmState = { pos: 0, playing: false };
    function stopPlay() { if (playRaf) cancelAnimationFrame(playRaf); playRaf = null; tmState.playing = false; var b = $("gt-play"); if (b) b.textContent = "Play"; }
    function drawTmList(L) { TL.forEach(function (c) { var b = h("div", "gt-it"); b.style.cursor = "default"; var s = h("b", null, c.hs.slice(0, 4)); s.style.setProperty("--tc", "#6fa8e6"); b.appendChild(s); var n = h("span", null, SHORT[c.name] || c.name); n.appendChild(h("small", null, "HS " + c.hs)); b.appendChild(n); var v = tlVal(c, YRS[YRS.length - 1]); b.appendChild(h("em", null, v == null ? "n/a" : Math.round(v) + "%")); L.appendChild(b); }); }
    function selectTm() {
      state.sel = null; state.arcs = null; state.hiCountries = { China: { col: "#e4513f", a: 0.4 } }; drawList(); R.textContent = ""; compose(); map.go({ cx: 740, cy: 230, k: 1.25, sx: 0, sy: 0 });
      if (!TL.length) { R.textContent = "No trade series loaded."; return; }
      R.appendChild(h("p", "k", "Timeline · UN Comtrade, computed")); R.appendChild(h("h2", null, "China's share of US imports"));
      R.appendChild(h("p", null, "Each spoke is one traded line. The further out, the more of its US import value declared as coming from China. Press play to watch " + YRS[0] + " to " + YRS[YRS.length - 1] + "."));
      var rd = Viz.radar(TL.map(function (c) { return SHORT[c.name] || c.name.slice(0, 12); }), 100, { size: 380, pad: 72, unit: "%", label: "China share of US imports by commodity line" }); R.appendChild(rd.el);
      var yr = h("div", "gt-yr", String(YRS[0])); R.appendChild(yr);
      var ctl = h("div", "gt-ctl"), pb = h("button", "gt-play", "Play"); pb.id = "gt-play"; pb.type = "button"; var rg = h("input"); rg.type = "range"; rg.min = "0"; rg.max = String(YRS.length - 1); rg.step = "0.01"; rg.value = "0"; rg.setAttribute("aria-label", "Year"); ctl.appendChild(pb); ctl.appendChild(rg); R.appendChild(ctl);
      var tk = h("div", "gt-ticks"); YRS.forEach(function (y) { tk.appendChild(h("span", null, String(y))); }); R.appendChild(tk);
      R.appendChild(h("p", "gt-src", "Source: UN Comtrade, US imports by partner and HS line; share is computed from declared import value. Where the value is missing the spoke drops to the centre."));
      function render(pos) {
        var i = Math.min(YRS.length - 2, Math.floor(pos)), f = pos - i; tmState.pos = pos;
        var vals = TL.map(function (c) { var a = tlVal(c, YRS[i]), b = tlVal(c, YRS[i + 1]); return a == null || b == null ? (f < 0.5 ? a : b) : a + (b - a) * f; });
        rd.set(vals); rd.setGhost(TL.map(function (c) { return tlVal(c, YRS[Math.round(pos) > 0 ? Math.round(pos) - 1 : 0]); })); yr.textContent = String(YRS[Math.round(pos)]); rg.value = String(pos);
      }
      render(YRS.length - 1);
      rg.oninput = function () { stopPlay(); render(parseFloat(rg.value)); };
      pb.onclick = function () {
        if (tmState.playing) { stopPlay(); return; } tmState.playing = true; pb.textContent = "Pause"; var t0 = performance.now(), p0 = tmState.pos >= YRS.length - 1.001 ? 0 : tmState.pos;
        (function f(t) { var pos = p0 + (t - t0) / 1000 * 0.7; if (pos >= YRS.length - 1) { render(YRS.length - 1); stopPlay(); return; } render(pos); playRaf = requestAnimationFrame(f); })(t0);
      };
      var q0 = performance.now(), first = true; (function f(t) { if (state.tab !== "tm") return; }) (q0);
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
      setRoutes(srcs, FAMC[e.family] || "#6fa8e6");
      setLeg("Arc width follows rank among USGS leading sources, not trade volume.");
    }
    function selectTrade(c) {
      state.sel = c; drawList(); R.textContent = ""; var u = c.us_imports;
      R.appendChild(h("p", "k", "HS " + c.hs + " · US imports " + u.latest_year)); R.appendChild(h("h2", null, c.name)); if (c.caution) R.appendChild(h("p", null, c.caution));
      R.appendChild(h("h3", null, "Total US imports"));
      R.appendChild(h("div", "gt-big", "$" + fmtN(u.total_usd)));
      R.appendChild(h("h3", null, "Origins, share of value"));
      var mx = Math.max.apply(null, u.top_origins.map(function (o) { return o.share_pct_computed; })) || 1;
      u.top_origins.forEach(function (o, i) { var r = h("div", "gt-rk"); r.appendChild(h("b", null, String(i + 1))); r.appendChild(h("div", null, o.partner)); r.appendChild(h("span", null, o.share_pct_computed.toFixed(1) + "% · $" + fmtN(o.usd))); var b = h("div", "bar"); b.style.setProperty("--bc", o.partner.indexOf("China") === 0 ? "#e4513f" : "#6fa8e6"); r.appendChild(b); R.appendChild(r); requestAnimationFrame(function () { b.style.width = (o.share_pct_computed / mx * 100) + "%"; }); });
      var ser = (u.series || []).filter(function (s) { return s.china_share_pct_computed != null; });
      if (ser.length > 1) {
        R.appendChild(h("h3", null, "China's share of US imports, by year"));
        var W = 330, H = 120, g = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "gt-svg", role: "img", "aria-label": "China share by year" });
        var xs = function (i) { return 14 + i * (W - 28) / (ser.length - 1); }, ys = function (v) { return H - 22 - v / 100 * (H - 40); };
        [0, 50, 100].forEach(function (v) { g.appendChild(svg("line", { x1: 8, x2: W - 8, y1: ys(v), y2: ys(v), stroke: "rgba(232,238,246,.14)" })); var t = svg("text", { x: W - 8, y: ys(v) - 3, "text-anchor": "end", fill: "#7f8da3", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t.textContent = v + "%"; g.appendChild(t); });
        g.appendChild(svg("polyline", { points: ser.map(function (s, i) { return xs(i) + "," + ys(s.china_share_pct_computed); }).join(" "), fill: "none", stroke: "#e4513f", "stroke-width": "2.4", "stroke-linejoin": "round" }));
        ser.forEach(function (s, i) { g.appendChild(svg("circle", { cx: xs(i), cy: ys(s.china_share_pct_computed), r: 3.4, fill: "#e4513f" })); var t = svg("text", { x: xs(i), y: H - 6, "text-anchor": "middle", fill: "#7f8da3", "font-size": "9.5", "font-family": "IBM Plex Mono,monospace" }); t.textContent = String(s.year); g.appendChild(t); var v = svg("text", { x: xs(i), y: ys(s.china_share_pct_computed) - 8, "text-anchor": "middle", fill: "#e8eef6", "font-size": "10", "font-family": "IBM Plex Mono,monospace" }); v.textContent = Math.round(s.china_share_pct_computed); g.appendChild(v); });
        R.appendChild(g);
      }
      R.appendChild(h("div", "gt-src", "Source: UN Comtrade, US imports by partner, HS " + c.hs + ", generated " + (T.generated_utc || "").slice(0, 10) + ". Shares computed by Contango. Hong Kong is drawn at China; Taiwan appears as “Other Asia, nes”. Arcs are schematic."));
      setRoutes(u.top_origins.map(function (o) { return { name: o.partner, w: 0.8 + o.share_pct_computed / 100 * 5.2, label: o.partner + " " + Math.round(o.share_pct_computed) + "%" }; }), "#6fa8e6");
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
      if (d.avg7_year_earlier_computed) { var yy = H - 16 - d.avg7_year_earlier_computed.value / mx * (H - 26); g.appendChild(svg("line", { x1: 8, x2: W - 8, y1: yy, y2: yy, stroke: "#e8eef6", "stroke-dasharray": "4 3", "stroke-width": "1" })); var tx = svg("text", { x: W - 8, y: yy - 4, "text-anchor": "end", fill: "#e8eef6", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); tx.textContent = "7-day average a year earlier"; g.appendChild(tx); }
      var t0 = svg("text", { x: 8, y: H - 3, fill: "#7f8da3", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t0.textContent = ser[0] ? ser[0].date : ""; g.appendChild(t0);
      var t1 = svg("text", { x: W - 8, y: H - 3, "text-anchor": "end", fill: "#7f8da3", "font-size": "9", "font-family": "IBM Plex Mono,monospace" }); t1.textContent = ser.length ? ser[ser.length - 1].date : ""; g.appendChild(t1);
      R.appendChild(g);
      R.appendChild(h("div", "gt-src", "Source: IMF PortWatch (portwatch.imf.org), AIS-derived daily vessel transit counts, published with a lag of several days. Data written to data/chokepoints-live.json" + (K._updated ? " at " + K._updated : "") + ". Counts are vessels, not cargo."));
      setLeg("Marker position is the strait, not a vessel.");
    }
    function setLeg(t) { $("gt-leg").textContent = t; }
    function pickFirst() {
      if (state.tab === "el") selectEl(E.filter(function (e) { return e.sym === "Ga"; })[0] || E[0]);
      else if (state.tab === "tr") { if (trade.length) selectTrade(trade[0]); else R.textContent = "No trade lines loaded."; }
      else if (state.tab === "src") selectSrc(null);
      else if (state.tab === "tm") selectTm();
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
