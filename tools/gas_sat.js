(function () {
  "use strict";
  var TOKEN = "pk.eyJ1IjoicGFydGg3MyIsImEiOiJjbXhuZnJjcGQwMXpzMzBvazhlcnUzM2t5In0.A9xmxi3d1BucxJ1IlONhrQ"; // public token (pk.), URL-restrict it in the Mapbox account
  if (/[?&]embed=1/.test(location.search)) document.body.classList.add("embed");
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fail(m) { var b = $("gm-msg"); b.textContent = m + " "; var a = h("a", null, "Open the Gas page"); a.href = "natural-gas.html"; b.appendChild(a); b.style.display = "block"; }
  var RED = "#e4513f", BLUE = "#5b8def", TEAL = "#3fb8af", AMBER = "#d4a24a", PURPLE = "#9b8cf0", INK = "#e8eef6";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Comtrade country code -> [ISO2, lon, lat, display name]; centres are hand-placed near the main gas coast or population centre
  var C = { 8: ["AL", 20, 41.1, "Albania"], 12: ["DZ", 4, 34, "Algeria"], 24: ["AO", 13.2, -8.8, "Angola"], 32: ["AR", -64, -34, "Argentina"], 36: ["AU", 133, -25, "Australia"], 31: ["AZ", 47.5, 40.3, "Azerbaijan"], 56: ["BE", 4.5, 50.6, "Belgium"], 68: ["BO", -64.7, -16.7, "Bolivia"], 96: ["BN", 114.7, 4.5, "Brunei"], 120: ["CM", 12.4, 5.7, "Cameroon"], 124: ["CA", -105, 56, "Canada"], 152: ["CL", -71, -33, "Chile"], 156: ["CN", 104, 35, "China"], 170: ["CO", -73, 4, "Colombia"], 178: ["CG", 15.2, -0.7, "Congo"], 191: ["HR", 15.5, 45.1, "Croatia"], 203: ["CZ", 15.5, 49.8, "Czechia"], 208: ["DK", 10, 56, "Denmark"], 818: ["EG", 30, 27, "Egypt"], 226: ["GQ", 10.3, 1.7, "Equatorial Guinea"], 251: ["FR", 2.5, 46.6, "France"], 276: ["DE", 10.4, 51.1, "Germany"], 300: ["GR", 22, 39, "Greece"], 360: ["ID", 113, -2, "Indonesia"], 372: ["IE", -8, 53, "Ireland"], 380: ["IT", 12.5, 42.5, "Italy"], 388: ["JM", -77.3, 18.1, "Jamaica"], 392: ["JP", 138, 36, "Japan"], 398: ["KZ", 67, 48, "Kazakhstan"], 414: ["KW", 47.6, 29.3, "Kuwait"], 434: ["LY", 17, 27, "Libya"], 440: ["LT", 24, 55.3, "Lithuania"], 442: ["LU", 6.1, 49.8, "Luxembourg"], 458: ["MY", 102, 4, "Malaysia"], 478: ["MR", -10.9, 20.3, "Mauritania"], 484: ["MX", -102, 23.6, "Mexico"], 508: ["MZ", 35, -18, "Mozambique"], 104: ["MM", 96, 21, "Myanmar"], 528: ["NL", 5.3, 52.2, "Netherlands"], 566: ["NG", 8, 9.6, "Nigeria"], 579: ["NO", 9, 61, "Norway"], 512: ["OM", 56, 21, "Oman"], 598: ["PG", 144, -6.3, "Papua New Guinea"], 604: ["PE", -75, -9.2, "Peru"], 616: ["PL", 19.4, 52, "Poland"], 620: ["PT", -8, 39.6, "Portugal"], 634: ["QA", 51.2, 25.3, "Qatar"], 410: ["KR", 127.8, 36.4, "South Korea"], 643: ["RU", 70, 64, "Russia"], 682: ["SA", 45, 24, "Saudi Arabia"], 686: ["SN", -14.5, 14.5, "Senegal"], 710: ["ZA", 25, -29, "South Africa"], 724: ["ES", -3.7, 40.2, "Spain"], 752: ["SE", 15, 62, "Sweden"], 757: ["CH", 8.2, 46.8, "Switzerland"], 764: ["TH", 101, 15, "Thailand"], 626: ["TL", 125.7, -8.8, "Timor-Leste"], 780: ["TT", -61.2, 10.5, "Trinidad and Tobago"], 795: ["TM", 59.5, 39, "Turkmenistan"], 842: ["US", -92, 31, "United States"], 784: ["AE", 54.3, 24.2, "UAE"], 826: ["GB", -2, 54, "United Kingdom"], 858: ["UY", -56, -33, "Uruguay"], 860: ["UZ", 64.5, 41.4, "Uzbekistan"], 704: ["VN", 106, 16, "Vietnam"], 490: ["TW", 121, 23.7, "Taiwan"], 356: ["IN", 78, 22, "India"], 50: ["BD", 90.3, 23.7, "Bangladesh"], 586: ["PK", 69.3, 30, "Pakistan"], 792: ["TR", 35, 39, "Türkiye"], 702: ["SG", 103.8, 1.35, "Singapore"], 76: ["BR", -52, -10, "Brazil"] };
  var BYISO = {}, NAME2C = { "Qatar": 634, "Australia": 36, "United States": 842, "Russia": 643, "Malaysia": 458, "Indonesia": 360, "Nigeria": 566, "Oman": 512, "Algeria": 12, "Papua New Guinea": 598, "Trinidad and Tobago": 780, "UAE": 784, "Norway": 579, "Canada": 124 };
  Object.keys(C).forEach(function (k) { BYISO[C[k][0]] = +k; });
  var PCOL = [BLUE, TEAL, AMBER, PURPLE];
  var STYLES = [["dark", "Dark", "mapbox://styles/mapbox/dark-v11"], ["sat", "Satellite", "mapbox://styles/mapbox/satellite-streets-v12"], ["ter", "Terrain", "mapbox://styles/mapbox/outdoors-v12"]];
  if (!window.mapboxgl) { fail("The satellite map library did not load."); return; }
  Promise.all([fetch("data/gas-world.json", { cache: "no-cache" }).then(function (r) { return r.json(); }), fetch("data/gas-trade.json", { cache: "no-cache" }).then(function (r) { return r.json(); })]).then(function (a) { start(a[0], a[1]); }).catch(function (e) { fail("Data did not load (" + e.message + ")."); });

  function arcPts(a, b) {
    var r = Math.PI / 180, la1 = a[1] * r, lo1 = a[0] * r, la2 = b[1] * r, lo2 = b[0] * r;
    var d = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin((la2 - la1) / 2), 2) + Math.cos(la1) * Math.cos(la2) * Math.pow(Math.sin((lo2 - lo1) / 2), 2)));
    var n = Math.max(24, Math.min(90, Math.round(d * 40))), out = [], prev = null;
    if (d < 1e-6) return [a, b];
    for (var i = 0; i <= n; i++) {
      var f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
      var x = A * Math.cos(la1) * Math.cos(lo1) + B * Math.cos(la2) * Math.cos(lo2), y = A * Math.cos(la1) * Math.sin(lo1) + B * Math.cos(la2) * Math.sin(lo2), z = A * Math.sin(la1) + B * Math.sin(la2);
      var lon = Math.atan2(y, x) / r, lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / r;
      if (prev !== null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
      prev = lon; out.push([lon, lat]);
    }
    return out;
  }
  function usd(v) { return v >= 1e9 ? "US$" + (v / 1e9).toFixed(v >= 1e10 ? 0 : 1) + " billion" : "US$" + Math.round(v / 1e6) + " million"; }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  function start(W, T) {
    var TERM = W.terminals, EX = W.lng_exports, EXROWS = EX.rows.filter(function (r) { return NAME2C[r.c]; });
    var exByC = {}; EXROWS.forEach(function (r) { exByC[NAME2C[r.c]] = r; });
    var maxUsd = 1, st = { prod: 0, style: "dark", vis: { fill: true, col: true, arc: true, term: true, choke: true }, sel: null, hov: null }, map, arcs = [], hoverId = null;
    try { mapboxgl.accessToken = TOKEN; map = new mapboxgl.Map({ container: "gm", style: STYLES[0][2], projection: "globe", center: [58, 22], zoom: innerWidth < 900 ? 0.9 : 1.7, pitch: 18, attributionControl: true }); } catch (e) { fail("The satellite map could not start."); return; }
    map.addControl(new mapboxgl.NavigationControl({ showCompass: true, visualizePitch: true }), "bottom-right"); map.addControl(new mapboxgl.FullscreenControl(), "bottom-right");
    map.on("error", function (ev) { if (ev && ev.error && /401|403|token|access/i.test(ev.error.message || "")) fail("Mapbox refused the token. Check its URL restrictions in the Mapbox account."); });

    function prodData() { return T.products[st.prod]; }
    function cname(code, fb) { return C[code] ? C[code][3] : (fb || "Code " + code); }
    function importerSet() { var s = {}; prodData().importers.forEach(function (r) { s[r.importer_code] = r; }); return s; }

    function buildArcs() {
      arcs = []; var P = prodData(), id = 0;
      P.importers.forEach(function (r) {
        var to = C[r.importer_code]; if (!to) return;
        r.top_origins.forEach(function (o) {
          var fr = C[o.origin_code]; if (!fr || o.origin_code === r.importer_code) return;
          var gulf = [634, 784, 512, 414, 682, 364, 48, 368].indexOf(o.origin_code) >= 0;
          arcs.push({ id: 0, from: o.origin_code, to: r.importer_code, usd: o.usd, tonnes: o.tonnes, share: o.share_pct_computed, year: r.year, gulf: gulf, pts: arcPts([fr[1], fr[2]], [to[1], to[2]]) });
        });
      });
      arcs.sort(function (a, b) { return b.usd - a.usd; }); arcs = arcs.slice(0, 48); arcs.forEach(function (a, i) { a.id = i; });
      maxUsd = arcs.length ? arcs[0].usd : 1;
    }
    function arcW(a) { return 0.7 + 10.5 * Math.pow(a.usd / maxUsd, 0.62); }
    function arcFC() { return { type: "FeatureCollection", features: arcs.map(function (a) { return { type: "Feature", id: a.id, properties: { id: a.id, w: arcW(a), gulf: a.gulf ? 1 : 0 }, geometry: { type: "LineString", coordinates: a.pts } }; }) }; }

    function addAll() {
      if (map.getSource("cb")) return;
      var sat = st.style !== "dark";
      try { map.setFog({ color: "rgb(14,20,32)", "high-color": "rgb(36,64,112)", "horizon-blend": 0.06, "space-color": "rgb(5,7,11)", "star-intensity": 0.35 }); } catch (e) {}
      if (sat) { try { map.addSource("dem", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 }); map.setTerrain({ source: "dem", exaggeration: 1.6 }); } catch (e) {} }
      buildArcs(); addCoast();
      map.addSource("cb", { type: "vector", url: "mapbox://mapbox.country-boundaries-v1", promoteId: { country_boundaries: "iso_3166_1" } });
      fillLayers();
      var sq = EXROWS.map(function (r) { var i = C[NAME2C[r.c]], d = 0.5 + Math.sqrt(r.pct) * 0.2; return { type: "Feature", properties: { h: Math.pow(r.pct, 1.15) * 70000, c: ramp(r.pct, r.hormuz), name: r.c, lab: f1(r.pct) + "%" }, geometry: { type: "Polygon", coordinates: [[[i[1] - d, i[2] - d], [i[1] + d, i[2] - d], [i[1] + d, i[2] + d], [i[1] - d, i[2] + d], [i[1] - d, i[2] - d]]] } }; });
      map.addSource("cols", { type: "geojson", data: { type: "FeatureCollection", features: sq } });
      map.addLayer({ id: "ga-col", type: "fill-extrusion", source: "cols", maxzoom: 5.5, paint: { "fill-extrusion-height": ["get", "h"], "fill-extrusion-color": ["get", "c"], "fill-extrusion-opacity": 0.92, "fill-extrusion-vertical-gradient": true } });
      map.addSource("collab", { type: "geojson", data: { type: "FeatureCollection", features: EXROWS.filter(function (r) { return r.pct >= 3; }).map(function (r) { var i = C[NAME2C[r.c]]; return { type: "Feature", properties: { t: r.c + "  " + f1(r.pct) + "%" }, geometry: { type: "Point", coordinates: [i[1], i[2]] } }; }) } });
      map.addLayer({ id: "ga-col-l", type: "symbol", source: "collab", maxzoom: 4.5, layout: { "text-field": ["get", "t"], "text-size": 11, "text-offset": [0, -1.6], "text-anchor": "bottom", "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"], "text-allow-overlap": false }, paint: { "text-color": "#e8eef6", "text-halo-color": "rgba(8,11,17,.9)", "text-halo-width": 1.6 } });
      var lane = [[51.5, 25.9], [56.3, 26.5], [59, 23], [55, 14], [45, 12.2], [43.4, 12.6], [41, 15], [37, 21], [34, 27], [32.5, 30.2], [30, 33], [20, 34.6], [8, 37.5]];
      map.addSource("lane", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: lane } } });
      map.addLayer({ id: "ga-lane", type: "line", source: "lane", paint: { "line-color": "#6fa8e6", "line-width": 1.6, "line-dasharray": [2, 2], "line-opacity": 0.8 } });
      map.addSource("arcs", { type: "geojson", lineMetrics: true, data: arcFC() });
      function grad(c0, c1) { return ["interpolate", ["linear"], ["line-progress"], 0, c0, 0.55, c1, 1, c1]; }
      map.addLayer({ id: "ga-arc-o", type: "line", source: "arcs", filter: ["==", ["get", "gulf"], 0], layout: { "line-cap": "round" }, paint: { "line-gradient": grad("rgba(111,168,230,0.04)", st.prod === 1 ? "rgba(63,184,175,0.85)" : st.prod === 2 ? "rgba(212,162,74,0.85)" : st.prod === 3 ? "rgba(155,140,240,0.85)" : "rgba(111,168,230,0.85)"), "line-width": ["get", "w"] } });
      map.addLayer({ id: "ga-arc-g", type: "line", source: "arcs", filter: ["==", ["get", "gulf"], 1], layout: { "line-cap": "round" }, paint: { "line-gradient": grad("rgba(228,81,63,0.04)", "rgba(244,128,106,0.92)"), "line-width": ["get", "w"] } });
      map.addLayer({ id: "ga-arc-hi", type: "line", source: "arcs", filter: ["==", ["get", "id"], -1], layout: { "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": ["+", ["get", "w"], 1.5], "line-opacity": 0.9 } });
      map.addLayer({ id: "ga-arc-hit", type: "line", source: "arcs", paint: { "line-color": "#000", "line-width": 16, "line-opacity": 0.004 } });
      map.addSource("term", { type: "geojson", data: { type: "FeatureCollection", features: TERM.map(function (t, i) { return { type: "Feature", properties: { i: i, name: t.n, c: t.c, hz: !!t.hormuz }, geometry: { type: "Point", coordinates: [t.lon, t.lat] } }; }) } });
      map.addLayer({ id: "ga-term", type: "circle", source: "term", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3.2, 8, 8], "circle-color": ["case", ["get", "hz"], RED, INK], "circle-stroke-color": "#0a0d12", "circle-stroke-width": 1.4 } });
      map.addLayer({ id: "ga-term-l", type: "symbol", source: "term", minzoom: 4, layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"] }, paint: { "text-color": INK, "text-halo-color": "#0a0d12", "text-halo-width": 1.4 } });
      var CP = [["Strait of Hormuz", 56.3, 26.5], ["Bab el-Mandeb", 43.4, 12.6], ["Suez Canal", 32.5, 30.2], ["Strait of Malacca", 101.2, 2.6], ["Panama Canal", -79.7, 9.1]];
      map.addSource("choke", { type: "geojson", data: { type: "FeatureCollection", features: CP.map(function (p) { return { type: "Feature", properties: { name: p[0] }, geometry: { type: "Point", coordinates: [p[1], p[2]] } }; }) } });
      map.addLayer({ id: "ga-choke", type: "circle", source: "choke", paint: { "circle-radius": 8, "circle-color": "rgba(228,81,63,.22)", "circle-stroke-color": RED, "circle-stroke-width": 2 } });
      map.addLayer({ id: "ga-choke-l", type: "symbol", source: "choke", minzoom: 3, layout: { "text-field": ["get", "name"], "text-size": 11, "text-offset": [0, 1.4], "text-anchor": "top", "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"] }, paint: { "text-color": "#ffb4a8", "text-halo-color": "#0a0d12", "text-halo-width": 1.4 } });
      applyVis();
    }
    var GROUPS = { fill: ["ga-fill", "ga-line"], col: ["ga-col", "ga-col-l"], arc: ["ga-arc-o", "ga-arc-g", "ga-arc-hi", "ga-arc-hit"], term: ["ga-term", "ga-term-l"], choke: ["ga-choke", "ga-choke-l", "ga-lane"] };
    function applyVis() { Object.keys(GROUPS).forEach(function (k) { GROUPS[k].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", st.vis[k] ? "visible" : "none"); }); }); }
    function rebuildTrade() { if (!map.getSource("arcs")) return; buildArcs(); map.getSource("arcs").setData(arcFC()); var c = st.prod === 1 ? "rgba(63,184,175,0.85)" : st.prod === 2 ? "rgba(212,162,74,0.85)" : st.prod === 3 ? "rgba(155,140,240,0.85)" : "rgba(111,168,230,0.85)"; map.setPaintProperty("ga-arc-o", "line-gradient", ["interpolate", ["linear"], ["line-progress"], 0, c.replace("0.85", "0.04"), 0.55, c, 1, c]); ["ga-fill", "ga-line"].forEach(function (id) { if (map.getLayer(id)) map.removeLayer(id); }); fillLayers("ga-col"); }
    function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
    function ramp(p, hz) { var t = Math.pow(Math.min(1, p / 26), 0.55), A = hz ? [122, 47, 39] : [45, 74, 122], B = hz ? [244, 128, 106] : [143, 180, 242]; return "rgb(" + lerp(A[0], B[0], t) + "," + lerp(A[1], B[1], t) + "," + lerp(A[2], B[2], t) + ")"; }
    function addCoast() {
      map.addSource("streets", { type: "vector", url: "mapbox://mapbox.mapbox-streets-v8" });
      map.addLayer({ id: "ga-coast-glow", type: "line", source: "streets", "source-layer": "water", paint: { "line-color": "#7fc4ff", "line-width": ["interpolate", ["linear"], ["zoom"], 1, 2.5, 8, 6], "line-blur": 3, "line-opacity": 0.22 } });
      map.addLayer({ id: "ga-coast", type: "line", source: "streets", "source-layer": "water", paint: { "line-color": "#cdeaff", "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.6, 8, 1.3], "line-opacity": 0.75 } });
    }
    function fillLayers(before) {
      var I = importerSet(), ccol = ["match", ["get", "iso_3166_1"]], cop = ["match", ["get", "iso_3166_1"]], iso = [];
      Object.keys(I).forEach(function (k) { var i = C[k]; if (i) { ccol.push(i[0], TEAL); cop.push(i[0], 0.16); iso.push(i[0]); } });
      EXROWS.forEach(function (r) { var i = C[NAME2C[r.c]]; ccol.push(i[0], ramp(r.pct, r.hormuz)); cop.push(i[0], 0.5); iso.push(i[0]); });
      ccol.push("rgba(0,0,0,0)"); cop.push(0);
      var flt = ["in", ["get", "iso_3166_1"], ["literal", iso]], op2 = ["case", ["boolean", ["feature-state", "hover"], false], 0.82, cop];
      map.addLayer({ id: "ga-fill", type: "fill", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "fill-color": ccol, "fill-opacity": op2 } }, before);
      map.addLayer({ id: "ga-line", type: "line", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "line-color": INK, "line-opacity": 0.35, "line-width": 0.6 } }, before);
      applyVis();
    }
    map.on("style.load", addAll);

    // tooltip + hover
    var tip = $("ga-tip"), box = $("ga-d");
    function showTip(e, color, title, lines, small) {
      tip.textContent = ""; tip.style.borderLeftColor = color; tip.appendChild(h("b", null, title)); lines.forEach(function (l) { tip.appendChild(h("span", null, l)); }); if (small) tip.appendChild(h("small", null, small));
      tip.style.display = "block"; var w = tip.offsetWidth, hh = tip.offsetHeight, x = e.point.x + 16, y = e.point.y + 16, cw = map.getContainer().clientWidth, ch = map.getContainer().clientHeight; if (x + w > cw - 8) x = e.point.x - w - 16; if (y + hh > ch - 8) y = e.point.y - hh - 16; tip.style.left = x + "px"; tip.style.top = y + "px";
    }
    function hideTip() { tip.style.display = "none"; }
    function setHover(id) { if (hoverId === id) return; if (hoverId) try { map.setFeatureState({ source: "cb", sourceLayer: "country_boundaries", id: hoverId }, { hover: false }); } catch (e) {} hoverId = id; if (id) try { map.setFeatureState({ source: "cb", sourceLayer: "country_boundaries", id: id }, { hover: true }); } catch (e) {} }
    function setArcHi(id) { if (map.getLayer("ga-arc-hi")) map.setFilter("ga-arc-hi", ["==", ["get", "id"], id]); }
    function importTip(code) { var r = importerSet()[code]; return r; }
    map.on("mousemove", function (e) {
      var want = ["ga-term", "ga-choke", "ga-arc-hit", "ga-fill"].filter(function (id) { return map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"; });
      var fs = want.length ? map.queryRenderedFeatures(e.point, { layers: want }) : [], f = null, order = ["ga-term", "ga-choke", "ga-arc-hit", "ga-fill"];
      for (var k = 0; k < order.length && !f; k++) f = fs.filter(function (x) { return x.layer.id === order[k]; })[0];
      map.getCanvas().style.cursor = f ? "pointer" : ""; setArcHi(-1);
      if (!f) { setHover(null); hideTip(); return; }
      var id = f.layer.id, p = f.properties;
      if (id !== "ga-fill") setHover(null);
      if (id === "ga-term") { var t = TERM[p.i], r = exByC[NAME2C[t.c]]; showTip(e, t.hormuz ? RED : INK, t.n, [t.c + (r ? ": " + r.pct + "% of 2025 global LNG exports" : ""), t.hormuz ? "Cargoes pass the Strait of Hormuz" : "Outside the Gulf"], "LNG export terminal · position approximate · click to fly in"); }
      else if (id === "ga-choke") showTip(e, RED, p.name, ["Chokepoint"], "position approximate · click for exposure");
      else if (id === "ga-arc-hit") { var a = arcs[+p.id]; setArcHi(a.id); showTip(e, a.gulf ? RED : PCOL[st.prod], cname(a.from) + " to " + cname(a.to), [usd(a.usd) + " of " + prodData().short + " in " + a.year, f1(a.share) + "% of " + cname(a.to) + "'s imports (computed)" + (a.tonnes ? "; " + (a.tonnes / 1e9).toFixed(2) + " million tonnes" : "")], "UN Comtrade, reported by " + cname(a.to) + " · click for detail"); }
      else {
        var code = BYISO[p.iso_3166_1]; setHover(p.iso_3166_1); if (!code) { hideTip(); return; } var ex = exByC[code], im = importTip(code), ls = [];
        if (ex) ls.push(ex.pct + "% of global LNG exports, 2025" + (ex.hormuz ? " (via Hormuz)" : ""));
        if (im) ls.push("Imports " + usd(im.total_usd) + " of " + prodData().short + " (" + im.year + "); top origin " + cname(im.top_origins[0].origin_code, im.top_origins[0].origin) + " " + f1(im.top_origins[0].share_pct_computed) + "%");
        showTip(e, ex && ex.hormuz ? RED : ex ? BLUE : TEAL, cname(code), ls, "Click for the full breakdown");
      }
    });
    map.getCanvas().addEventListener("mouseleave", function () { setHover(null); hideTip(); setArcHi(-1); });

    // detail panel
    function bars(parent, rows, color) { var mx = rows.length ? rows[0][1] : 1; rows.forEach(function (r) { var b = h("div", "ga-b" + (r[4] ? " go" : "")); b.appendChild(h("span", null, r[0])); var tr = h("div"), i = h("i"); i.style.background = r[3] || color; i.style.width = "0%"; tr.appendChild(i); b.appendChild(tr); b.appendChild(h("em", null, r[2])); if (r[4]) { b.tabIndex = 0; b.setAttribute("role", "button"); b.onclick = r[4]; b.onkeydown = function (e) { if (e.key === "Enter") r[4](); }; } parent.appendChild(b); setTimeout(function () { i.style.width = (r[1] / mx * 100) + "%"; }, 30); }); }
    var trail = [];
    function panel(title, kicker, keep) { if (!keep) trail = []; box.textContent = ""; box.style.display = "block"; var x = h("button", "ga-x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = function () { box.style.display = "none"; st.sel = null; trail = []; }; box.appendChild(x); if (trail.length) { var bk = h("button", "ga-back", "\u2190 " + trail[trail.length - 1].t); bk.type = "button"; bk.onclick = function () { var l = trail.pop(); l.f(true); }; box.appendChild(bk); } box.appendChild(h("h3", null, title)); box.appendChild(h("p", "k", kicker)); }
    function push(t, f) { trail.push({ t: t, f: f }); }
    function sec(t) { box.appendChild(h("h5", null, t)); }
    function note(t) { box.appendChild(h("p", "ga-n", t)); }
    function src(t) { box.appendChild(h("small", null, t)); }
    function chip(parent, t, f, col) { var b = h("button", "ga-chip", t); b.type = "button"; if (col) b.style.borderColor = col; b.onclick = f; parent.appendChild(b); return b; }
    function nm(r, code) { return NAME2C[r.c] === code || r.c === cname(code) || r.map === cname(code); }
    function gulfCode(c) { return [634, 784, 512, 414, 682, 364, 48, 368].indexOf(c) >= 0; }
    function me(f) { return function (k) { f(k === true); }; }
    // ---- country dossier -------------------------------------------------
    var tabProd = 0;
    function selectCountry(code, keep, fly) {
      st.sel = code; var ex = exByC[code], c = cname(code);
      var roles = []; if (ex) roles.push("LNG exporter"); T.products.forEach(function (P) { if (P.importers.some(function (r) { return r.importer_code === code; })) roles.push(P.short + " importer"); });
      panel(c, roles.length ? roles.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" \u00b7 ") : "No reported trade in this dataset", keep);
      if (fly && C[code]) map.flyTo({ center: [C[code][1], C[code][2]], zoom: 3.4, pitch: 38, bearing: 0, duration: reduce ? 0 : 2200, essential: true });
      var self = function (k) { selectCountry(code, true, false); };
      // headline numbers
      var hd = h("div", "ga-hd");
      function stat(v, l) { var d = h("div"); d.appendChild(h("b", null, v)); d.appendChild(h("span", null, l)); hd.appendChild(d); }
      if (ex) stat(ex.pct + "%", "of 2025 LNG exports" + (ex.hormuz ? ", via Hormuz" : ""));
      var lp = W.lpg.rows.filter(function (r) { return nm(r, code); })[0]; if (lp) stat(lp.mt + " Mt", "LPG loadings, first half of 2025");
      var pr = W.producers.y2025.rows.filter(function (r) { return nm(r, code); })[0]; if (pr) stat(Math.round(pr.v) + " bcm", "gas production, 2025" + (pr.yoy != null ? " (" + (pr.yoy > 0 ? "+" : "") + pr.yoy + "%)" : ""));
      var cs = (W.producers.y2025.consumption || []).filter(function (r) { return nm(r, code); })[0]; if (cs) stat(Math.round(cs.v) + " bcm", "gas consumption, 2025");
      if (hd.children.length) box.appendChild(hd);
      // terminals here
      var ts = []; TERM.forEach(function (t, i) { if (NAME2C[t.c] === code) ts.push(i); });
      if (ts.length) { sec("LNG export terminals (" + ts.length + ")"); var cw = h("div", "ga-chips"); ts.forEach(function (i) { chip(cw, TERM[i].n, function () { push(c, self); flyTerm(i, true); }, TERM[i].hormuz ? RED : null); }); box.appendChild(cw); }
      // per-product tabs
      sec("Trade by product (UN Comtrade)"); var tb = h("div", "ga-tabs"), body = h("div", "ga-tb");
      T.products.forEach(function (P, i) { var b = h("button", i === tabProd ? "on" : "", P.short); b.type = "button"; b.onclick = function () { tabProd = i; [].forEach.call(tb.children, function (x, j) { x.classList.toggle("on", j === i); }); fill(); }; tb.appendChild(b); });
      box.appendChild(tb); box.appendChild(body);
      function fill() {
        body.textContent = ""; var P = T.products[tabProd], im = P.importers.filter(function (r) { return r.importer_code === code; })[0], buyers = [];
        P.importers.forEach(function (r) { r.top_origins.forEach(function (o) { if (o.origin_code === code && r.importer_code !== code) buyers.push({ code: r.importer_code, name: r.importer, usd: o.usd, sh: o.share_pct_computed }); }); });
        buyers.sort(function (a, b) { return b.usd - a.usd; });
        var inner = h("div"); body.appendChild(inner);
        inner.appendChild(h("h6", null, "Incoming: where " + c + "'s " + P.short + " comes from" + (im ? ", " + im.year : "")));
        if (im && im.basis_note) inner.appendChild(h("p", "ga-n", "Built from exporters\u2019 own reports. " + im.basis_note));
        if (im) { inner.appendChild(h("p", null, usd(im.total_usd) + " imported" + (im.total_tonnes ? ", " + (im.total_tonnes / 1e9).toFixed(1) + " Mt" : "") + "."));
          var rows = im.top_origins.filter(function (o) { return !/nes$/.test(o.origin) && C[o.origin_code]; }).map(function (o) { return [cname(o.origin_code, o.origin), o.usd, f1(o.share_pct_computed) + "%", gulfCode(o.origin_code) ? RED : null, function () { push(c, self); selectCountry(o.origin_code, true, true); }]; });
          bars(inner, rows, PCOL[tabProd]);
          var gs = im.top_origins.reduce(function (s, o) { return s + (gulfCode(o.origin_code) ? o.share_pct_computed : 0); }, 0);
          if (gs > 0) inner.appendChild(h("p", "ga-n", "Gulf origins supply " + f1(gs) + "% of its " + P.short + " imports (computed, top 8 origins only)."));
        } else inner.appendChild(h("p", "ga-n", P.not_reporting.indexOf(cname(code)) >= 0 || P.not_reporting.some(function (n) { return cname(code).indexOf(n) === 0; }) ? c + " does not report this product to Comtrade, so its inbound flows are unknown here." : c + " is not among the 20 reporting buyers for " + P.short + "."));
        if (buyers.length || (code === 842 || exByC[code])) inner.appendChild(h("h6", null, "Outgoing: who buys " + c + "'s " + P.short));
        if (buyers.length) bars(inner, buyers.slice(0, 8).map(function (r) { return [cname(r.code, r.name), r.usd, f1(r.sh) + "%", gulfCode(code) ? RED : null, function () { push(c, self); relation(code, r.code, true); }]; }), PCOL[tabProd]);
        else if (exByC[code] || im === undefined && false) inner.appendChild(h("p", "ga-n", "No reporting buyer lists it among its top 8 origins (mirror data)."));
      }
      fill();
      var CX = W.context || {}, rf = CX.refining && CX.refining.rows.filter(function (r) { return nm(r, code); })[0];
      sec("Refining and gas processing");
      if (rf) note(f1(rf.pct) + "% of world crude refining capacity (" + CX.refining.source + "). " + CX.refining.note + " Gas-processing plant capacity is not in the atlas: no verified open dataset has been added."); else note("No verified refining or gas-processing capacity is in the atlas for this country. Only the six largest crude refiners are covered, and nothing is estimated.");
      var sil = CX.silent_importers && CX.silent_importers[c];
      if (sil) { sec("Press-reported LNG origins, 2025"); var sd = h("div", "ga-hd"); [[sil.lng.qatar_pct + "%", "from Qatar"], [sil.lng.west_asia_pct + "%", "from West Asia (Qatar, UAE, Oman)"]].forEach(function (z) { var dd = h("div"); dd.appendChild(h("b", null, z[0])); dd.appendChild(h("span", null, z[1])); sd.appendChild(dd); }); box.appendChild(sd); note("About " + sil.lng.total_mt + " Mt from " + sil.lng.countries + " countries. " + sil.lng.basis + ". A second report puts the West Asia share at " + sil.cross_check.west_asia_pct + "% (" + sil.cross_check.west_asia_mt + " Mt). " + sil.terminals + "."); src("Press: " + sil.lng.source + "; " + sil.cross_check.source + ". Not customs data."); }
      src("Trade: UN Comtrade importer reports, mirror data; non-reporting countries absent. LNG share: " + EX.source + ". LPG: " + W.lpg.balance_src + ". Production: " + W.producers.y2025.source + ".");
    }
    // ---- relation (country pair) ----------------------------------------
    function relation(from, to, keep) {
      st.sel = null; panel(cname(from) + " \u2192 " + cname(to), "Trade relation, all products", keep);
      var self = function () { relation(from, to, true); }, any = false;
      T.products.forEach(function (P, i) { var r = P.importers.filter(function (x) { return x.importer_code === to; })[0]; if (!r) return; var o = r.top_origins.filter(function (x) { return x.origin_code === from; })[0]; if (!o) return; any = true; sec(P.short + ", " + r.year); box.appendChild(h("div", "ga-big", usd(o.usd))); box.appendChild(h("p", null, f1(o.share_pct_computed) + "% of " + cname(to) + "'s " + P.short + " imports (computed)" + (o.tonnes ? "; " + (o.tonnes / 1e9).toFixed(2) + " Mt" : "") + ".")); });
      if (!any) note("No flow between these two appears in the reporting buyer's top 8 origins.");
      if (gulfCode(from)) note("Cargoes from " + cname(from) + " load inside the Gulf and pass the Strait of Hormuz.");
      var cw = h("div", "ga-chips"); chip(cw, "Open " + cname(from), function () { push(cname(from) + " \u2192 " + cname(to), self); selectCountry(from, true, true); }); chip(cw, "Open " + cname(to), function () { push(cname(from) + " \u2192 " + cname(to), self); selectCountry(to, true, true); }); box.appendChild(cw);
      src("UN Comtrade, reported by " + cname(to) + " (importer-side mirror data).");
    }
    // ---- terminal --------------------------------------------------------
    function flyTerm(i, keep) {
      var t = TERM[i], code = NAME2C[t.c], r = exByC[code]; st.sel = null; map.flyTo({ center: [t.lon, t.lat], zoom: 11.2, pitch: 58, bearing: 25, duration: reduce ? 0 : 3400, essential: true });
      panel(t.n, "LNG export terminal \u00b7 " + t.c, keep); var self = function () { flyTerm(i, true); };
      if (r) { box.appendChild(h("div", "ga-big", r.pct + "%")); box.appendChild(h("p", null, t.c + "'s share of global LNG exports, 2025 (all its terminals together; per-terminal capacity is not in the atlas).")); }
      var sib = []; TERM.forEach(function (x, j) { if (j !== i && x.c === t.c) sib.push(j); });
      if (sib.length) { sec("Other terminals in " + t.c); var cw = h("div", "ga-chips"); sib.forEach(function (j) { chip(cw, TERM[j].n, function () { push(t.n, self); flyTerm(j, true); }, TERM[j].hormuz ? RED : null); }); box.appendChild(cw); }
      sec("Route"); if (t.hormuz) { note("Cargoes load inside the Gulf and pass the Strait of Hormuz."); var c2 = h("div", "ga-chips"); chip(c2, "Strait of Hormuz", function () { push(t.n, self); chokepoint("Strait of Hormuz", true); }, RED); box.appendChild(c2); } else note("Outside the Gulf; no Hormuz transit.");
      var c3 = h("div", "ga-chips"); chip(c3, "Open " + t.c, function () { push(t.n, self); selectCountry(code, true, true); }); box.appendChild(c3);
      src("Terminal position approximate. " + EX.source + ".");
    }
    // ---- chokepoint ------------------------------------------------------
    function chokepoint(name, keep) {
      st.sel = null; var P = prodData(), hz = name === "Strait of Hormuz"; panel(name, "Chokepoint", keep); var self = function () { chokepoint(name, true); };
      if (!hz) { note("Route-level flows through this chokepoint are not in the dataset yet. Only the Strait of Hormuz is modelled, because ACER flags which exporters' cargoes pass it."); src("Position approximate."); return; }
      var tot = 0, rows = []; EXROWS.forEach(function (r) { if (r.hormuz) { tot += r.pct; rows.push([r.c, r.pct, r.pct + "%", RED, function () { push(name, self); selectCountry(NAME2C[r.c], true, true); }]); } });
      rows.sort(function (a, b) { return b[1] - a[1]; }); box.appendChild(h("div", "ga-big", f1(tot) + "%")); box.appendChild(h("p", null, "of 2025 global LNG exports load inside the Gulf (computed from the ACER shares)."));
      sec("Exporters behind it"); bars(box, rows, RED);
      sec("Buyers most exposed, " + P.short); var ex = P.importers.filter(function (r) { return !r.basis; }).map(function (r) { var g = r.top_origins.reduce(function (s, o) { return s + (gulfCode(o.origin_code) ? o.share_pct_computed : 0); }, 0); return [cname(r.importer_code, r.importer), g, f1(g) + "%", RED, function () { push(name, self); selectCountry(r.importer_code, true, true); }]; }).filter(function (r) { return r[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
      if (ex.length) bars(box, ex, RED); else note("No reporting buyer lists a Gulf origin among its top 8 for " + P.short + ".");
      sec("Terminals"); var cw = h("div", "ga-chips"); TERM.forEach(function (t, i) { if (t.hormuz) chip(cw, t.n, function () { push(name, self); flyTerm(i, true); }, RED); }); box.appendChild(cw);
      src("Share of buyer's imports from Gulf origins is computed from UN Comtrade top 8 origins. Exporter shares: " + EX.source + ".");
    }
    function flyCountry(code) { selectCountry(code, false, true); }
    map.on("click", function (e) {
      var want = ["ga-term", "ga-choke", "ga-arc-hit", "ga-fill"].filter(function (id) { return map.getLayer(id); }), fs = map.queryRenderedFeatures(e.point, { layers: want }), f = null, order = ["ga-term", "ga-choke", "ga-arc-hit", "ga-fill"];
      for (var k = 0; k < order.length && !f; k++) f = fs.filter(function (x) { return x.layer.id === order[k]; })[0];
      if (!f) return; var p = f.properties;
      if (f.layer.id === "ga-term") flyTerm(+p.i); else if (f.layer.id === "ga-choke") chokepoint(p.name); else if (f.layer.id === "ga-arc-hit") { var a = arcs[+p.id]; relation(a.from, a.to); } else { var code = BYISO[p.iso_3166_1]; if (code) flyCountry(code); }
    });

    // left panel
    var prodBox = $("ga-prod");
    function drawProd() { prodBox.textContent = ""; T.products.forEach(function (P, i) { var b = h("button", i === st.prod ? "on" : ""); b.type = "button"; var s = h("i"); s.style.background = PCOL[i]; b.appendChild(s); b.appendChild(document.createTextNode(P.short)); b.onclick = function () { st.prod = i; drawProd(); rebuildTrade(); if (typeof drawList === "function") drawList(); if (st.sel) selectCountry(st.sel); hideTip(); }; prodBox.appendChild(b); });
      $("ga-psub").textContent = "HS " + prodData().hs + ", " + prodData().importers.length + " reporting buyers, " + (arcs.length || "") + " flows drawn. Line width is customs value; red lines start in the Gulf."; }
    var LAY = [["fill", "Countries", BLUE], ["col", "3D columns", RED], ["arc", "Trade arcs", TEAL], ["term", "Terminals", INK], ["choke", "Chokepoints", RED]];
    var layBox = $("ga-lay"); LAY.forEach(function (l) { var b = h("button", "on"); b.type = "button"; var s = h("i"); s.style.background = l[2]; b.appendChild(s); b.appendChild(document.createTextNode(l[1])); b.onclick = function () { st.vis[l[0]] = !st.vis[l[0]]; b.classList.toggle("on", st.vis[l[0]]); applyVis(); }; layBox.appendChild(b); });
    var list = $("ga-list"), lt = $("ga-lt"), lmode = 0;
    function drawList() {
      list.textContent = ""; [].forEach.call(lt.children, function (x, i) { x.classList.toggle("on", i === lmode); });
      function row(col, name, sub, f) { var b = h("button"); b.type = "button"; var d = h("i"); d.style.background = col; b.appendChild(d); b.appendChild(h("span", null, name)); b.appendChild(h("em", null, sub)); b.onclick = f; list.appendChild(b); }
      if (lmode === 0) { TERM.map(function (t, i) { return i; }).sort(function (a, b) { var ra = exByC[NAME2C[TERM[a].c]], rb = exByC[NAME2C[TERM[b].c]]; return (rb ? rb.pct : 0) - (ra ? ra.pct : 0); }).forEach(function (i) { var t = TERM[i]; row(t.hormuz ? RED : INK, t.n, t.c, function () { flyTerm(i, false); }); }); }
      else if (lmode === 1) {
        var seen = {}, rows = []; EXROWS.forEach(function (r) { var c = NAME2C[r.c]; seen[c] = 1; rows.push([c, r.pct, "exporter \u00b7 " + r.pct + "% of LNG", r.hormuz ? RED : BLUE]); });
        var imp = {}; T.products.forEach(function (P) { P.importers.forEach(function (r) { imp[r.importer_code] = (imp[r.importer_code] || 0) + r.total_usd; }); });
        Object.keys(imp).map(Number).filter(function (c) { return !seen[c]; }).sort(function (a, b) { return imp[b] - imp[a]; }).forEach(function (c) { rows.push([c, 0, "importer \u00b7 " + usd(imp[c]), TEAL]); });
        rows.forEach(function (r) { row(r[3], cname(r[0]), r[2], function () { flyCountry(r[0]); }); });
      } else {
        arcs.forEach(function (a) { row(a.gulf ? RED : PCOL[st.prod], cname(a.from) + " \u2192 " + cname(a.to), usd(a.usd), function () { map.flyTo({ center: a.pts[Math.floor(a.pts.length / 2)], zoom: 2.6, pitch: 30, duration: reduce ? 0 : 1800, essential: true }); relation(a.from, a.to); setArcHi(a.id); }); });
      }
    }
    ["Terminals", "Countries", "Routes"].forEach(function (n, i) { var b = h("button", i === 0 ? "on" : "", n); b.type = "button"; b.onclick = function () { lmode = i; drawList(); }; lt.appendChild(b); });
    drawList();
    var sb = $("ga-style"); STYLES.forEach(function (s) { var b = h("button", s[0] === st.style ? "on" : "", s[1]); b.type = "button"; b.onclick = function () { if (st.style === s[0]) return; st.style = s[0]; [].forEach.call(sb.children, function (c) { c.classList.toggle("on", c === b); }); map.setStyle(s[2]); }; sb.appendChild(b); });
    var key = $("ga-key"); [[ramp(20, true), "Gulf origin, via Hormuz"], [ramp(20, false), "Other exporter"], [TEAL, "Reporting buyer"]].forEach(function (k) { var s = h("span"); var i = h("i"); i.style.background = k[0]; s.appendChild(i); s.appendChild(document.createTextNode(k[1])); key.appendChild(s); }); key.appendChild(h("span", "ga-keyn", "Column height and line width scale with volume"));
    // search
    var q = $("ga-q"), res = $("ga-res"), idx = []; TERM.forEach(function (t, i) { idx.push({ l: t.n + ", " + t.c, go: function () { flyTerm(i); } }); }); Object.keys(C).forEach(function (k) { idx.push({ l: C[k][3], go: function () { flyCountry(+k); } }); });
    q.addEventListener("input", function () { var v = q.value.trim().toLowerCase(); res.textContent = ""; if (v.length < 2) { res.style.display = "none"; return; } var m = idx.filter(function (x) { return x.l.toLowerCase().indexOf(v) >= 0; }).slice(0, 8); res.style.display = m.length ? "block" : "none"; m.forEach(function (x) { var b = h("button", null, x.l); b.type = "button"; b.onclick = function () { x.go(); res.style.display = "none"; q.value = ""; }; res.appendChild(b); }); });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter" && res.firstChild) res.firstChild.click(); });
    map.on("load", function () { buildArcs(); drawProd(); if (!reduce) { var spin = true; function rot() { if (!spin || map.getZoom() > 3) return; var c = map.getCenter(); c.lng -= 0.1; map.easeTo({ center: c, duration: 1000, easing: function (t) { return t; } }); } map.on("moveend", function () { if (spin) rot(); }); ["mousedown", "touchstart", "wheel"].forEach(function (ev) { map.getCanvas().addEventListener(ev, function () { spin = false; }, { passive: true }); }); rot(); } });
  }
})();
