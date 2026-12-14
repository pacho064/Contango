/* Critical minerals opening: a pinned, scroll-driven film. One canvas map, seven scenes.
   Data: data/cm-atlas.json (USGS MCS 2026 Figure 2, USGS 2025 list, China export licences) and
   data/chokepoints-live.json (IMF PortWatch). Every figure is computed from those files. */
(function () {
  "use strict";
  var root = document.getElementById("top"), cv = document.getElementById("cine-cv");
  if (!root || !cv || !window.FlowMap) return;
  var reduce = FlowMap.reduce;
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function get(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }); }
  function svg(t, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  Promise.all([get("data/cm-atlas.json"), get("data/chokepoints-live.json").catch(function () { return null; })]).then(function (r) { build(r[0], r[1]); })
    .catch(function (e) { var s = root.querySelector(".cs-sub"); if (s) s.textContent = "The atlas data did not load (" + e.message + ")."; });

  function build(D, K) {
    var E = D.elements, usg = E.filter(function (e) { return e.usgs; }), nUsgs = usg.length + D.usgs_other.length;
    var withNir = usg.filter(function (e) { return e.nir != null; });
    var imp50 = withNir.filter(function (e) { return e.nir >= 50; }).length;
    var full100 = withNir.filter(function (e) { return e.nir >= 100; });
    var withSrc = usg.filter(function (e) { return e.sources && e.sources.length; });
    var chFirst = withSrc.filter(function (e) { return /^China/.test(e.sources[0]); });
    var lic = E.filter(function (e) { return e.china === "licensed"; }), added = E.filter(function (e) { return e.china === "added"; });
    // first-named source country counts
    var fc = {}, fex = {};
    withSrc.forEach(function (e) { var c = e.sources[0].replace(/^China.*/, "China"); fc[c] = (fc[c] || 0) + 1; (fex[c] = fex[c] || []).push(e.sym); });
    var top = Object.keys(fc).map(function (k) { return [k, fc[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var US = [236, 136];

    var map = new FlowMap(cv); map.start();
    var ov = $("cine-ov"), N = 7, scenes = [];
    var COL = { China: "#e0561f" }, PAL = ["#d9a04a", "#5fb3a0", "#6c9ad6", "#b9a27a", "#e6c76a", "#8fd0c0", "#e89a6a", "#8fb0d8"];
    top.forEach(function (t, i) { if (!COL[t[0]]) COL[t[0]] = PAL[i % PAL.length]; });

    // arc sets
    var chinaArcs = [], cC = FlowMap.centre("China");
    for (var i = 0; i < chFirst.length; i++) chinaArcs.push({ a: cC, b: US, col: "#e0561f", w: 1.1, lift: 0.14 + rnd(i) * 0.3, np: 2, ph: rnd(i + 9), speed: 0.1 + rnd(i + 3) * 0.1, p: 0, a2: 1 });
    var srcArcs = [];
    top.forEach(function (t, i) {
      if (t[0] === "China") return; var a = FlowMap.centre(t[0]); if (!a) return;
      srcArcs.push({ a: a, b: US, col: COL[t[0]], w: 0.9 + t[1] * 0.28, lift: 0.18 + rnd(i) * 0.15, np: 2 + (t[1] > 4 ? 1 : 0), ph: rnd(i + 2), speed: 0.12 + rnd(i + 5) * 0.08, p: 0, a2: 1, n: t[1] });
    });
    var chinaMain = { a: cC, b: US, col: "#e0561f", w: 0.9 + (fc.China || 0) * 0.28, lift: 0.22, np: 4, ph: 0.1, speed: 0.12, p: 0, a2: 1 };
    map.arcs = chinaArcs.concat(srcArcs, [chinaMain]);
    function setArcs(list, p, a2) { list.forEach(function (x) { x.p = p; x.a2 = a2; }); }

    // pulses and labels
    var srcPulses = top.map(function (t) { var c = FlowMap.centre(t[0]); return c ? { x: c[0], y: c[1], col: COL[t[0]], r: 4 + Math.min(10, t[1] * 0.7), a: 0 } : null; }).filter(Boolean);
    var usP = { x: US[0], y: US[1], col: "#6c9ad6", r: 8, a: 0 };
    var CH = [["hormuz", "Strait of Hormuz", [56.3, 26.5], "#e0561f"], ["bab_el_mandeb", "Bab el-Mandeb", [43.4, 12.6], "#d9a04a"], ["suez", "Suez", [32.5, 30.2], "#5fb3a0"], ["cape", "Cape of Good Hope", [18.5, -34.4], "#6c9ad6"]];
    var chP = CH.map(function (c) { var q = FlowMap.project(c[2][0], c[2][1]); return { x: q[0], y: q[1], col: c[3], r: 9, a: 0 }; });
    var chL = CH.map(function (c, i) { return { x: chP[i].x, y: chP[i].y, t: c[1], a: 0, dx: 12, col: "#ece6d8" }; });
    var usL = { x: US[0], y: US[1], t: "United States", a: 0, dx: 12, col: "#9fbce0" };
    var cnL = top.slice(0, 7).map(function (t) { var c = FlowMap.centre(t[0]); return c ? { x: c[0], y: c[1], t: t[0] + " " + t[1], a: 0, dx: 10, dy: -12, col: COL[t[0]] } : null; }).filter(Boolean);
    map.pulses = srcPulses.concat([usP], chP); map.labels = [usL].concat(chL, cnL);
    function setP(list, a) { list.forEach(function (x) { x.a = a; }); }

    function scene(cls) { var el = h("div", "cs " + cls); ov.appendChild(el); return el; }

    // ---- S0: title
    var s0 = scene("s0");
    s0.appendChild(h("p", "cs-kick", "Critical minerals · atlas"));
    var t0 = h("h1", "cs-big"); t0.appendChild(document.createTextNode("Sixty minerals.")); t0.appendChild(h("br")); t0.appendChild(document.createTextNode("A handful of suppliers.")); s0.appendChild(t0);
    s0.appendChild(h("p", "cs-sub", "The elements the US calls critical, where it buys them, and where Beijing holds the licence. Scroll: every figure carries its source and date."));
    scenes.push({ el: s0, cam: { cx: 500, cy: 235, k: 1, sx: 0, sy: -0.04 }, cvo: 1, upd: function (u, v) { setP(srcPulses, v); setP([usP], v * 0.9); setArcs(map.arcs, 0, 0); setP(chP, 0); setP(chL, 0); usL.a = 0; setP(cnL, 0); map.hi = {}; } });

    // ---- S1: China number
    var s1 = scene("s1"), n1 = h("div", "cs-num"), n1b = h("b", null, "0"); n1.appendChild(n1b); n1.appendChild(h("small", null, "of " + withSrc.length));
    s1.appendChild(n1); s1.appendChild(h("p", "cs-cap", "listed elements where China is the largest source of US imports."));
    s1.appendChild(h("p", "cs-src", "Computed from USGS Mineral Commodity Summaries 2026, Figure 2: leading import sources 2021–24. Net import reliance 2025."));
    scenes.push({ el: s1, cam: { cx: 510, cy: 150, k: 1.2, sx: 0.03, sy: -0.06 }, cvo: 1, upd: function (u, v) {
      var q = sm(0.08, 0.7, u); n1b.textContent = String(Math.round(chFirst.length * q));
      setArcs(chinaArcs, q, v); setArcs([chinaMain], q, v * 0.0); setArcs(srcArcs, 0, 0); setP(srcPulses, 0); setP([usP], v); usL.a = v * 0.9; setP(cnL, 0); setP(chP, 0); setP(chL, 0);
      map.hi = { China: { col: "#e0561f", a: 0.38 * v } };
      var cl = FlowMap.centre("China"); srcPulses.forEach(function (p) { if (Math.abs(p.x - cl[0]) < 0.1 && Math.abs(p.y - cl[1]) < 0.1) p.a = v; });
    } });

    // ---- S2: reliance
    var s2 = scene("s2"), sp2 = h("div", "cs-split"), left2 = h("div"), side2 = h("div", "cs-side");
    var n2 = h("div", "cs-num"), n2b = h("b", null, "0"); n2.appendChild(n2b); n2.appendChild(h("small", null, "of " + withNir.length));
    left2.appendChild(n2); left2.appendChild(h("p", "cs-cap", "listed elements are at least half imported by the United States."));
    left2.appendChild(h("p", "cs-src", "Computed from USGS MCS 2026, Figure 2 (net import reliance as a share of apparent consumption, 2025)."));
    side2.appendChild(h("p", "cs-h", "Elements by import reliance"));
    var bands = [["Under 25%", 0, 25, "#3f8f7e"], ["25–50%", 25, 50, "#7fae8a"], ["50–75%", 50, 75, "#d9a04a"], ["75–99%", 75, 100, "#e0803a"], ["100%", 100, 101, "#e0561f"]], bEls = [];
    bands.forEach(function (b) { var n = withNir.filter(function (e) { return e.nir >= b[1] && e.nir < b[2]; }).length; var row = h("div", "hb"); row.style.setProperty("--hbc", b[3]); var bar = h("i"); row.appendChild(h("span", null, b[0])); row.appendChild(bar); var em = h("em", null, String(n)); row.appendChild(em); side2.appendChild(row); bEls.push([bar, n]); });
    var maxB = Math.max.apply(null, bEls.map(function (b) { return b[1]; })) || 1;
    side2.appendChild(h("p", "cs-h", "Imported in full"));
    var tl2 = h("div", "tiles"), tiles2 = full100.map(function (e) { var t = h("div", "tl", e.sym); t.style.setProperty("--tc", "#e0561f"); tl2.appendChild(t); return t; }); side2.appendChild(tl2);
    sp2.appendChild(left2); sp2.appendChild(side2); s2.appendChild(sp2);
    scenes.push({ el: s2, cam: { cx: 500, cy: 235, k: 1, sx: -0.1, sy: -0.04 }, cvo: 0.28, upd: function (u, v) {
      n2b.textContent = String(Math.round(imp50 * sm(0.06, 0.55, u)));
      bEls.forEach(function (b, i) { b[0].style.width = (b[1] / maxB * 100 * sm(0.1 + i * 0.07, 0.4 + i * 0.07, u)) + "%"; });
      tiles2.forEach(function (t, i) { t.classList.toggle("in", u > 0.35 + i * 0.012); });
      setArcs(map.arcs, 0, 0); setP(srcPulses, 0); setP([usP], 0); usL.a = 0; setP(cnL, 0); setP(chP, 0); setP(chL, 0); map.hi = {};
    } });

    // ---- S3: who sells
    var s3 = scene("s3"), sp3 = h("div", "cs-split"), left3 = h("div"), side3 = h("div", "cs-side");
    left3.appendChild(h("p", "cs-kick", "Where the list comes from"));
    left3.appendChild(h("h2", "cs-big sm", "One name tops most of the list."));
    left3.appendChild(h("p", "cs-src", "Count of listed elements whose largest import source (2021–24) is that country. Computed from USGS MCS 2026, Figure 2. Taiwan and Hong Kong are folded into China or omitted where USGS does so."));
    side3.appendChild(h("p", "cs-h", "Largest source, by elements"));
    var tb = h("table", "tab"), tbody = h("tbody"), trs = [], rowsN = top.slice(0, 8), mx3 = rowsN[0] ? rowsN[0][1] : 1;
    rowsN.forEach(function (t, i) { var tr = h("tr"), n = h("td", "n", String(t[1])), c = h("td", "c", t[0]), bar = h("span", "bar"); bar.style.setProperty("--bc", COL[t[0]]); c.appendChild(bar); var m = h("td", "m", (fex[t[0]] || []).slice(0, 7).join(" ")); tr.appendChild(n); tr.appendChild(c); tr.appendChild(m); tbody.appendChild(tr); trs.push([tr, bar, t[1] / mx3]); });
    tb.appendChild(tbody); side3.appendChild(tb); sp3.appendChild(left3); sp3.appendChild(side3); s3.appendChild(sp3);
    scenes.push({ el: s3, cam: { cx: 500, cy: 200, k: 1, sx: 0, sy: -0.1 }, cvo: 1, upd: function (u, v) {
      var q = sm(0.06, 0.6, u);
      trs.forEach(function (r, i) { r[0].classList.toggle("in", u > 0.1 + i * 0.05); r[1].style.width = (r[2] * 100 * sm(0.12 + i * 0.05, 0.4 + i * 0.05, u)) + "%"; });
      setArcs(srcArcs, q, v); setArcs(chinaArcs, 0, 0); setArcs([chinaMain], q, v);
      setP(srcPulses, v); setP([usP], v); usL.a = v * 0.9; cnL.forEach(function (l) { l.a = v * sm(0.3, 0.6, u); }); setP(chP, 0); setP(chL, 0);
      var hi = { China: { col: "#e0561f", a: 0.3 * v } }; top.forEach(function (t) { if (t[0] !== "China") hi[t[0]] = hi[t[0]] || { col: COL[t[0]], a: 0.18 * v }; }); hi["United States of America"] = { col: "#6c9ad6", a: 0.2 * v }; map.hi = hi;
    } });

    // ---- S4: China controls
    var s4 = scene("s4"), sp4 = h("div", "cs-split"), left4 = h("div"), side4 = h("div", "cs-side");
    var n4 = h("div", "cs-num"), n4b = h("b", null, "0"); n4.appendChild(n4b); n4.appendChild(h("small", null, "elements"));
    left4.appendChild(n4); left4.appendChild(h("p", "cs-cap", "now need a Chinese export licence."));
    left4.appendChild(h("p", "cs-src", "Elements with an export licence in force or newly added, as recorded in Contango's atlas (data/cm-atlas.json). See the Controls section for the dated measures and sources."));
    side4.appendChild(h("p", "cs-h", "Licensed"));
    var tl4a = h("div", "tiles"), tl4b = h("div", "tiles"), t4 = [];
    lic.forEach(function (e) { var t = h("div", "tl", e.sym); t.style.setProperty("--tc", "#e0561f"); tl4a.appendChild(t); t4.push(t); });
    side4.appendChild(tl4a);
    if (added.length) { side4.appendChild(h("p", "cs-h", "Added")); added.forEach(function (e) { var t = h("div", "tl", e.sym); t.style.setProperty("--tc", "#d9a04a"); tl4b.appendChild(t); t4.push(t); }); side4.appendChild(tl4b); }
    sp4.appendChild(left4); sp4.appendChild(side4); s4.appendChild(sp4);
    var licN = lic.length + added.length;
    scenes.push({ el: s4, cam: { cx: 770, cy: 150, k: 2.3, sx: 0.12, sy: -0.02 }, cvo: 0.9, upd: function (u, v) {
      n4b.textContent = String(Math.round(licN * sm(0.06, 0.5, u)));
      t4.forEach(function (t, i) { t.classList.toggle("in", u > 0.12 + i * 0.022); });
      setArcs(map.arcs, 0, 0); setP(srcPulses, 0); setP([usP], 0); usL.a = 0; setP(cnL, 0); setP(chP, 0); setP(chL, 0);
      map.hi = { China: { col: "#e0561f", a: 0.5 * v } }; var cl = FlowMap.centre("China"); srcPulses.forEach(function (p) { if (Math.abs(p.x - cl[0]) < 0.1 && Math.abs(p.y - cl[1]) < 0.1) p.a = v; });
    } });

    // ---- S5: chokepoints
    var s5 = scene("s5"), sp5 = h("div", "cs-split"), left5 = h("div"), side5 = h("div", "cs-side");
    left5.appendChild(h("p", "cs-kick", "The sea lanes"));
    left5.appendChild(h("h2", "cs-big sm", "Ore, concentrate and metal ride the same corridors."));
    left5.appendChild(h("p", "cs-src", K ? "Daily vessel transits, IMF PortWatch (AIS-derived, published with a lag of several days). Latest day and year-earlier comparison as computed in data/chokepoints-live.json." : "Chokepoint data did not load."));
    side5.appendChild(h("p", "cs-h", "Daily transits, latest"));
    var cks = [];
    if (K) CH.forEach(function (c, i) {
      var d = K.chokepoints && K.chokepoints[c[0]]; if (!d || !d.latest) return;
      var row = h("div", "ck"), b = h("b", null, c[1]), vv = h("div", "v", String(d.latest.n_total));
      var sv = svg("svg", { viewBox: "0 0 86 28", preserveAspectRatio: "none" }), ser = (d.series || []).slice(-45), mxs = Math.max.apply(null, ser.map(function (s) { return s.n_total; }).concat([1]));
      var pts = ser.map(function (s, k) { return (k / Math.max(1, ser.length - 1) * 86).toFixed(1) + "," + (26 - s.n_total / mxs * 24).toFixed(1); }).join(" ");
      sv.appendChild(svg("polyline", { points: pts, fill: "none", stroke: c[3], "stroke-width": "1.8", "stroke-linejoin": "round" }));
      var chg = d.change_vs_year_earlier_pct_computed, dd = h("div", "d"); dd.appendChild(document.createTextNode(d.latest.date + "  ·  7-day avg vs a year earlier "));
      if (chg != null) { var u2 = h("u", null, (chg > 0 ? "+" : "") + Math.round(chg) + "%"); if (chg > 0) u2.style.color = "#5fb3a0"; dd.appendChild(u2); }
      row.appendChild(b); row.appendChild(vv); row.appendChild(sv); row.appendChild(dd); side5.appendChild(row); cks.push(row);
    });
    left5.style.alignSelf = "flex-start"; sp5.appendChild(left5); sp5.appendChild(side5); s5.appendChild(sp5);
    scenes.push({ el: s5, cam: { cx: 585, cy: 235, k: 1.4, sx: -0.1, sy: -0.06 }, cvo: 1, upd: function (u, v) {
      cks.forEach(function (r, i) { r.classList.toggle("in", u > 0.1 + i * 0.1); });
      setArcs(map.arcs, 0, 0); setP(srcPulses, 0); setP([usP], 0); usL.a = 0; setP(cnL, 0); setP(chP, v); setP(chL, v * sm(0.15, 0.4, u)); map.hi = {};
    } });

    // ---- S6: summary
    var s6 = scene("s6");
    s6.appendChild(h("p", "cs-kick", "The picture"));
    var g = h("div", "st3"), cnt = [];
    [[60, "minerals on the US critical minerals list, 2025", "USGS final list, 7 Nov 2025 (Federal Register)"], [imp50, "of " + withNir.length + " listed elements are at least half imported", "computed, USGS MCS 2026"], [chFirst.length, "listed elements where China is the largest source", "computed, USGS MCS 2026"]].forEach(function (x) {
      var d = h("div"), b = h("b", null, "0"); d.appendChild(b); var sp = h("span", null, x[1]); sp.appendChild(h("br")); sp.appendChild(h("small", null, x[2])); d.appendChild(sp); g.appendChild(d); cnt.push([b, x[0]]);
    });
    s6.appendChild(g);
    var go = h("a", "cs-src", "Continue to the periodic table ↓"); go.href = "#atlas"; go.style.cssText = "font-size:12px;color:var(--ink-2);text-decoration:none;letter-spacing:.08em"; s6.appendChild(go);
    scenes.push({ el: s6, cam: { cx: 500, cy: 235, k: 1, sx: 0, sy: -0.1 }, cvo: 0.8, last: true, upd: function (u, v) {
      cnt.forEach(function (c) { c[0].textContent = String(Math.round(c[1] * sm(0.05, 0.5, u))); });
      setArcs(srcArcs, 1, v * 0.5); setArcs(chinaArcs, 1, v * 0.35); setArcs([chinaMain], 1, v * 0.6); setP(srcPulses, v * 0.6); setP([usP], v); usL.a = v * 0.8; setP(cnL, 0); setP(chP, 0); setP(chL, 0); map.hi = {};
    } });

    // progress ticks
    var prog = $("cine-prog"), ticks = scenes.map(function () { var i = h("i"); prog.appendChild(i); return i; });

    var cur = -1, tick = false;
    function camFor(c) { if (innerWidth >= 700) return c; return { cx: c.cx, cy: c.cy, k: c.k > 1.5 ? c.k * 0.82 : Math.min(c.k, 1), sx: 0, sy: -0.3 }; }
    function onScroll() {
      tick = false;
      var rc = root.getBoundingClientRect(), total = Math.max(1, root.offsetHeight - (innerHeight - 50));
      var P = clamp(-rc.top / total, 0, 0.99999), pos = P * N, idx = Math.min(N - 1, Math.floor(pos));
      if (reduce) idx = 0;
      if (idx !== cur) { cur = idx; map.go(camFor(scenes[idx].cam)); cv.style.opacity = String(scenes[idx].cvo); ticks.forEach(function (t, i) { t.classList.toggle("on", i === idx); }); }
      scenes.forEach(function (s, i) {
        var u = clamp(pos - i, 0, 1), v = sm(0, 0.14, u) * (1 - sm(0.86, 1, u));
        if (i === 0) v = 1 - sm(0.86, 1, u); if (s.last) v = sm(0, 0.14, u);
        if (reduce) v = 1;
        var on = v > 0.01; s.el.style.visibility = on ? "visible" : "hidden"; s.el.style.opacity = String(v);
        s.el.style.transform = reduce ? "" : "translateY(" + ((1 - v) * (u < 0.5 ? 26 : -26)) + "px)";
      });
      scenes.map(function (s, i) { return [Math.abs(pos - i - 0.5), i]; }).sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { if (q[0] < 1.0) { var i = q[1], u = clamp(pos - i, 0, 1), v = sm(0, 0.14, u) * (1 - sm(0.86, 1, u)); if (i === 0) v = 1 - sm(0.86, 1, u); if (scenes[i].last) v = sm(0, 0.14, u); if (reduce) v = 1; scenes[i].upd(u, v); } });
      map.dirty = true;
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    map.go(camFor(scenes[0].cam), true); onScroll();
    root.classList.add("ready");
  }
})();
