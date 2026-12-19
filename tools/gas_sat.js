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
    var st = { prod: 0, style: "dark", vis: { fill: true, col: true, arc: true, term: true, choke: true }, sel: null, hov: null }, map, arcs = [], parts = [], hoverId = null, frame = 0;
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
          arcs.push({ id: id++, from: o.origin_code, to: r.importer_code, usd: o.usd, tonnes: o.tonnes, share: o.share_pct_computed, year: r.year, gulf: gulf, pts: arcPts([fr[1], fr[2]], [to[1], to[2]]) });
        });
      });
    }
    function arcFC() { return { type: "FeatureCollection", features: arcs.map(function (a) { return { type: "Feature", id: a.id, properties: { id: a.id, w: Math.max(1, Math.min(7, 0.8 + Math.sqrt(a.usd / 1e9) * 1.15)), c: a.gulf ? RED : PCOL[st.prod] }, geometry: { type: "LineString", coordinates: a.pts } }; }) }; }

    function addAll() {
      if (map.getSource("cb")) return;
      var sat = st.style !== "dark";
      try { map.setFog({ color: "rgb(10,13,18)", "high-color": "rgb(30,50,90)", "horizon-blend": 0.04, "space-color": "rgb(6,8,12)", "star-intensity": 0.55 }); } catch (e) {}
      if (sat) { try { map.addSource("dem", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 }); map.setTerrain({ source: "dem", exaggeration: 1.6 }); } catch (e) {} }
      buildArcs(); var I = importerSet(), ccol = ["match", ["get", "iso_3166_1"]], cop = ["match", ["get", "iso_3166_1"]], iso = [];
      Object.keys(I).forEach(function (k) { var i = C[k]; if (i) { ccol.push(i[0], TEAL); cop.push(i[0], 0.2); iso.push(i[0]); } });
      EXROWS.forEach(function (r) { var i = C[NAME2C[r.c]]; ccol.push(i[0], r.hormuz ? RED : BLUE); cop.push(i[0], r.pct >= 15 ? 0.55 : r.pct >= 5 ? 0.42 : r.pct >= 2 ? 0.32 : 0.24); iso.push(i[0]); });
      ccol.push("rgba(0,0,0,0)"); cop.push(0);
      var op2 = ["case", ["boolean", ["feature-state", "hover"], false], 0.78, cop];
      map.addSource("cb", { type: "vector", url: "mapbox://mapbox.country-boundaries-v1", promoteId: { country_boundaries: "iso_3166_1" } });
      var flt = ["in", ["get", "iso_3166_1"], ["literal", iso]];
      map.addLayer({ id: "ga-fill", type: "fill", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "fill-color": ccol, "fill-opacity": op2 } });
      map.addLayer({ id: "ga-line", type: "line", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "line-color": INK, "line-opacity": 0.4, "line-width": 0.7 } });
      var sq = EXROWS.map(function (r) { var i = C[NAME2C[r.c]], d = 0.8; return { type: "Feature", properties: { h: r.pct * 32000, c: r.hormuz ? RED : BLUE, name: r.c }, geometry: { type: "Polygon", coordinates: [[[i[1] - d, i[2] - d], [i[1] + d, i[2] - d], [i[1] + d, i[2] + d], [i[1] - d, i[2] + d], [i[1] - d, i[2] - d]]] } }; });
      map.addSource("cols", { type: "geojson", data: { type: "FeatureCollection", features: sq } });
      map.addLayer({ id: "ga-col", type: "fill-extrusion", source: "cols", maxzoom: 5.5, paint: { "fill-extrusion-height": ["get", "h"], "fill-extrusion-color": ["get", "c"], "fill-extrusion-opacity": 0.9, "fill-extrusion-vertical-gradient": true } });
      var lane = [[51.5, 25.9], [56.3, 26.5], [59, 23], [55, 14], [45, 12.2], [43.4, 12.6], [41, 15], [37, 21], [34, 27], [32.5, 30.2], [30, 33], [20, 34.6], [8, 37.5]];
      map.addSource("lane", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: lane } } });
      map.addLayer({ id: "ga-lane", type: "line", source: "lane", paint: { "line-color": "#6fa8e6", "line-width": 1.6, "line-dasharray": [2, 2], "line-opacity": 0.8 } });
      map.addSource("arcs", { type: "geojson", data: arcFC() });
      map.addLayer({ id: "ga-arc", type: "line", source: "arcs", layout: { "line-cap": "round" }, paint: { "line-color": ["get", "c"], "line-width": ["get", "w"], "line-opacity": 0.5 } });
      map.addLayer({ id: "ga-arc-hi", type: "line", source: "arcs", filter: ["==", ["get", "id"], -1], layout: { "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": ["+", ["get", "w"], 2], "line-opacity": 0.95 } });
      map.addLayer({ id: "ga-arc-hit", type: "line", source: "arcs", paint: { "line-color": "#000", "line-width": 14, "line-opacity": 0.004 } });
      map.addSource("pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "ga-pts", type: "circle", source: "pts", paint: { "circle-radius": 2.6, "circle-color": "#ffffff", "circle-opacity": 0.9, "circle-blur": 0.3 } });
      map.addSource("term", { type: "geojson", data: { type: "FeatureCollection", features: TERM.map(function (t, i) { return { type: "Feature", properties: { i: i, name: t.n, c: t.c, hz: !!t.hormuz }, geometry: { type: "Point", coordinates: [t.lon, t.lat] } }; }) } });
      map.addLayer({ id: "ga-term", type: "circle", source: "term", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3.2, 8, 8], "circle-color": ["case", ["get", "hz"], RED, INK], "circle-stroke-color": "#0a0d12", "circle-stroke-width": 1.4 } });
      map.addLayer({ id: "ga-term-l", type: "symbol", source: "term", minzoom: 4, layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"] }, paint: { "text-color": INK, "text-halo-color": "#0a0d12", "text-halo-width": 1.4 } });
      var CP = [["Strait of Hormuz", 56.3, 26.5], ["Bab el-Mandeb", 43.4, 12.6], ["Suez Canal", 32.5, 30.2], ["Strait of Malacca", 101.2, 2.6], ["Panama Canal", -79.7, 9.1]];
      map.addSource("choke", { type: "geojson", data: { type: "FeatureCollection", features: CP.map(function (p) { return { type: "Feature", properties: { name: p[0] }, geometry: { type: "Point", coordinates: [p[1], p[2]] } }; }) } });
      map.addLayer({ id: "ga-choke", type: "circle", source: "choke", paint: { "circle-radius": 8, "circle-color": "rgba(228,81,63,.22)", "circle-stroke-color": RED, "circle-stroke-width": 2 } });
      map.addLayer({ id: "ga-choke-l", type: "symbol", source: "choke", minzoom: 3, layout: { "text-field": ["get", "name"], "text-size": 11, "text-offset": [0, 1.4], "text-anchor": "top", "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"] }, paint: { "text-color": "#ffb4a8", "text-halo-color": "#0a0d12", "text-halo-width": 1.4 } });
      applyVis();
    }
    var GROUPS = { fill: ["ga-fill", "ga-line"], col: ["ga-col"], arc: ["ga-arc", "ga-arc-hi", "ga-arc-hit", "ga-pts"], term: ["ga-term", "ga-term-l"], choke: ["ga-choke", "ga-choke-l", "ga-lane"] };
    function applyVis() { Object.keys(GROUPS).forEach(function (k) { GROUPS[k].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", st.vis[k] ? "visible" : "none"); }); }); }
    function rebuildTrade() { if (!map.getSource("arcs")) return; buildArcs(); map.getSource("arcs").setData(arcFC()); var P = ["ga-fill", "ga-line"]; P.forEach(function (id) { if (map.getLayer(id)) map.removeLayer(id); }); fillLayers(); }
    function fillLayers() {
      var I = importerSet(), ccol = ["match", ["get", "iso_3166_1"]], cop = ["match", ["get", "iso_3166_1"]], iso = [];
      Object.keys(I).forEach(function (k) { var i = C[k]; if (i) { ccol.push(i[0], TEAL); cop.push(i[0], 0.2); iso.push(i[0]); } });
      EXROWS.forEach(function (r) { var i = C[NAME2C[r.c]]; ccol.push(i[0], r.hormuz ? RED : BLUE); cop.push(i[0], r.pct >= 15 ? 0.55 : r.pct >= 5 ? 0.42 : r.pct >= 2 ? 0.32 : 0.24); iso.push(i[0]); });
      ccol.push("rgba(0,0,0,0)"); cop.push(0);
      var flt = ["in", ["get", "iso_3166_1"], ["literal", iso]], op2 = ["case", ["boolean", ["feature-state", "hover"], false], 0.78, cop], before = map.getLayer("ga-col") ? "ga-col" : undefined;
      map.addLayer({ id: "ga-fill", type: "fill", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "fill-color": ccol, "fill-opacity": op2 } }, "ga-lane");
      map.addLayer({ id: "ga-line", type: "line", source: "cb", "source-layer": "country_boundaries", filter: flt, paint: { "line-color": INK, "line-opacity": 0.4, "line-width": 0.7 } }, "ga-lane");
      applyVis();
    }
    map.on("style.load", addAll);

    // particles along arcs
    function tick(ts) {
      if (map.getSource("pts") && st.vis.arc && arcs.length && !reduce) {
        var f = []; arcs.forEach(function (a) { var t = ((ts / (5200 + (a.id % 5) * 600)) + a.id * 0.173) % 1, p = a.pts[Math.min(a.pts.length - 1, Math.floor(t * (a.pts.length - 1)))]; f.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: p } }); });
        map.getSource("pts").setData({ type: "FeatureCollection", features: f });
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);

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
      else if (id === "ga-choke") showTip(e, RED, p.name, ["Chokepoint"], "position approximate");
      else if (id === "ga-arc-hit") { var a = arcs[+p.id]; setArcHi(a.id); showTip(e, a.gulf ? RED : PCOL[st.prod], cname(a.from) + " to " + cname(a.to), [usd(a.usd) + " of " + prodData().short + " in " + a.year, f1(a.share) + "% of " + cname(a.to) + "'s imports (computed)" + (a.tonnes ? "; " + (a.tonnes / 1e6).toFixed(2) + " million tonnes" : "")], "UN Comtrade, reported by " + cname(a.to) + " · click for detail"); }
      else {
        var code = BYISO[p.iso_3166_1]; setHover(p.iso_3166_1); if (!code) { hideTip(); return; } var ex = exByC[code], im = importTip(code), ls = [];
        if (ex) ls.push(ex.pct + "% of global LNG exports, 2025" + (ex.hormuz ? " (via Hormuz)" : ""));
        if (im) ls.push("Imports " + usd(im.total_usd) + " of " + prodData().short + " (" + im.year + "); top origin " + cname(im.top_origins[0].origin_code, im.top_origins[0].origin) + " " + f1(im.top_origins[0].share_pct_computed) + "%");
        showTip(e, ex && ex.hormuz ? RED : ex ? BLUE : TEAL, cname(code), ls, "Click for the full breakdown");
      }
    });
    map.getCanvas().addEventListener("mouseleave", function () { setHover(null); hideTip(); setArcHi(-1); });

    // detail panel
    function bars(parent, rows, color) { var mx = rows.length ? rows[0][1] : 1; rows.forEach(function (r) { var b = h("div", "ga-b"); b.appendChild(h("span", null, r[0])); var tr = h("div"), i = h("i"); i.style.background = r[3] || color; i.style.width = "0%"; tr.appendChild(i); b.appendChild(tr); b.appendChild(h("em", null, r[2])); parent.appendChild(b); setTimeout(function () { i.style.width = (r[1] / mx * 100) + "%"; }, 30); }); }
    function panel(title, kicker) { box.textContent = ""; box.style.display = "block"; var x = h("button", "ga-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = function () { box.style.display = "none"; st.sel = null; }; box.appendChild(x); box.appendChild(h("h3", null, title)); box.appendChild(h("p", "k", kicker)); }
    function selectCountry(code) {
      st.sel = code; var P = prodData(), ex = exByC[code], im = importTip(code); panel(cname(code), (ex ? "LNG exporter" : "") + (ex && im ? " and " : "") + (im ? "importer" : "") || "Trading country");
      if (ex) { box.appendChild(h("div", "ga-big", ex.pct + "%")); box.appendChild(h("p", null, "of global LNG exports in 2025." + (ex.hormuz ? " ACER marks these cargoes as transiting the Strait of Hormuz." : ""))); }
      var buyers = []; P.importers.forEach(function (r) { r.top_origins.forEach(function (o) { if (o.origin_code === code) buyers.push([cname(r.importer_code, r.importer), o.usd, f1(o.share_pct_computed) + "%"]); }); });
      buyers.sort(function (a, b) { return b[1] - a[1]; });
      if (buyers.length) { box.appendChild(h("h5", null, "Buyers of its " + P.short + " (share of each buyer's imports)")); bars(box, buyers.slice(0, 8), ex && ex.hormuz ? RED : PCOL[st.prod]); }
      if (im) { box.appendChild(h("h5", null, "Where its " + P.short + " comes from, " + im.year)); box.appendChild(h("p", null, usd(im.total_usd) + " imported" + (im.total_tonnes ? ", " + (im.total_tonnes / 1e6).toFixed(1) + " million tonnes" : "") + ".")); bars(box, im.top_origins.filter(function (o) { return !/nes$/.test(o.origin); }).map(function (o) { return [cname(o.origin_code, o.origin), o.usd, f1(o.share_pct_computed) + "%", [634, 784, 512, 414, 682, 364].indexOf(o.origin_code) >= 0 ? RED : PCOL[st.prod]]; }), PCOL[st.prod]); }
      if (!buyers.length && !im && !ex) box.appendChild(h("p", null, "Not among the origins or reporting buyers in this product."));
      box.appendChild(h("small", null, "Trade: UN Comtrade importer reports (mirror data; non-reporting countries absent). Export share: " + EX.source + "."));
    }
    function flyTerm(i) { var t = TERM[i]; st.sel = null; map.flyTo({ center: [t.lon, t.lat], zoom: 11.2, pitch: 58, bearing: 25, duration: reduce ? 0 : 3400, essential: true }); var r = exByC[NAME2C[t.c]]; panel(t.n, "LNG export terminal · " + t.c); if (r) { box.appendChild(h("div", "ga-big", r.pct + "%")); box.appendChild(h("p", null, t.c + "'s share of global LNG exports, 2025." + (t.hormuz ? " Cargoes pass the Strait of Hormuz." : ""))); } box.appendChild(h("small", null, "Terminal position approximate. " + EX.source + ".")); }
    function flyCountry(code) { var c = C[code]; map.flyTo({ center: [c[1], c[2]], zoom: 3.4, pitch: 38, bearing: 0, duration: reduce ? 0 : 2200, essential: true }); selectCountry(code); }
    map.on("click", function (e) {
      var want = ["ga-term", "ga-arc-hit", "ga-fill"].filter(function (id) { return map.getLayer(id); }), fs = map.queryRenderedFeatures(e.point, { layers: want }), f = null, order = ["ga-term", "ga-arc-hit", "ga-fill"];
      for (var k = 0; k < order.length && !f; k++) f = fs.filter(function (x) { return x.layer.id === order[k]; })[0];
      if (!f) return; var p = f.properties;
      if (f.layer.id === "ga-term") flyTerm(+p.i); else if (f.layer.id === "ga-arc-hit") { var a = arcs[+p.id]; flyCountry(a.from); } else { var code = BYISO[p.iso_3166_1]; if (code) flyCountry(code); }
    });

    // left panel
    var prodBox = $("ga-prod");
    function drawProd() { prodBox.textContent = ""; T.products.forEach(function (P, i) { var b = h("button", i === st.prod ? "on" : ""); b.type = "button"; var s = h("i"); s.style.background = PCOL[i]; b.appendChild(s); b.appendChild(document.createTextNode(P.short)); b.onclick = function () { st.prod = i; drawProd(); rebuildTrade(); if (st.sel) selectCountry(st.sel); hideTip(); }; prodBox.appendChild(b); });
      $("ga-psub").textContent = "HS " + prodData().hs + ", " + prodData().importers.length + " reporting buyers, " + (arcs.length || "") + " flows drawn. Line width is customs value; red lines start in the Gulf."; }
    var LAY = [["fill", "Countries", BLUE], ["col", "3D columns", RED], ["arc", "Trade arcs", TEAL], ["term", "Terminals", INK], ["choke", "Chokepoints", RED]];
    var layBox = $("ga-lay"); LAY.forEach(function (l) { var b = h("button", "on"); b.type = "button"; var s = h("i"); s.style.background = l[2]; b.appendChild(s); b.appendChild(document.createTextNode(l[1])); b.onclick = function () { st.vis[l[0]] = !st.vis[l[0]]; b.classList.toggle("on", st.vis[l[0]]); applyVis(); }; layBox.appendChild(b); });
    var list = $("ga-list"), order = TERM.map(function (t, i) { return i; }).sort(function (a, b) { var ra = exByC[NAME2C[TERM[a].c]], rb = exByC[NAME2C[TERM[b].c]]; return (rb ? rb.pct : 0) - (ra ? ra.pct : 0); });
    order.forEach(function (i) { var t = TERM[i], b = h("button"); b.type = "button"; var d = h("i"); d.style.background = t.hormuz ? RED : INK; b.appendChild(d); b.appendChild(h("span", null, t.n)); b.appendChild(h("em", null, t.c)); b.onclick = function () { flyTerm(i); }; list.appendChild(b); });
    var sb = $("ga-style"); STYLES.forEach(function (s) { var b = h("button", s[0] === st.style ? "on" : "", s[1]); b.type = "button"; b.onclick = function () { if (st.style === s[0]) return; st.style = s[0]; [].forEach.call(sb.children, function (c) { c.classList.toggle("on", c === b); }); map.setStyle(s[2]); }; sb.appendChild(b); });
    var key = $("ga-key"); [[RED, "Gulf origin, cargoes through Hormuz"], [BLUE, "Other exporter"], [TEAL, "Reporting buyer"], ["#ffffff", "Moving dots: flow direction"]].forEach(function (k) { var s = h("span"); var i = h("i"); i.style.background = k[0]; s.appendChild(i); s.appendChild(document.createTextNode(k[1])); key.appendChild(s); });
    // search
    var q = $("ga-q"), res = $("ga-res"), idx = []; TERM.forEach(function (t, i) { idx.push({ l: t.n + ", " + t.c, go: function () { flyTerm(i); } }); }); Object.keys(C).forEach(function (k) { idx.push({ l: C[k][3], go: function () { flyCountry(+k); } }); });
    q.addEventListener("input", function () { var v = q.value.trim().toLowerCase(); res.textContent = ""; if (v.length < 2) { res.style.display = "none"; return; } var m = idx.filter(function (x) { return x.l.toLowerCase().indexOf(v) >= 0; }).slice(0, 8); res.style.display = m.length ? "block" : "none"; m.forEach(function (x) { var b = h("button", null, x.l); b.type = "button"; b.onclick = function () { x.go(); res.style.display = "none"; q.value = ""; }; res.appendChild(b); }); });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter" && res.firstChild) res.firstChild.click(); });
    map.on("load", function () { buildArcs(); drawProd(); if (!reduce) { var spin = true; function rot() { if (!spin || map.getZoom() > 3) return; var c = map.getCenter(); c.lng -= 0.1; map.easeTo({ center: c, duration: 1000, easing: function (t) { return t; } }); } map.on("moveend", function () { if (spin) rot(); }); ["mousedown", "touchstart", "wheel"].forEach(function (ev) { map.getCanvas().addEventListener(ev, function () { spin = false; }, { passive: true }); }); rot(); } });
  }
})();
