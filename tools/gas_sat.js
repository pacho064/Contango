(function () {
  "use strict";
  var TOKEN = "pk.eyJ1IjoicGFydGg3MyIsImEiOiJjbXhuZnJjcGQwMXpzMzBvazhlcnUzM2t5In0.A9xmxi3d1BucxJ1IlONhrQ"; // public token (pk.), URL-restrict it in the Mapbox account
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fail(m) { var b = $("gm-msg"); b.textContent = m + " "; var a = h("a", null, "Open the Gas page"); a.href = "natural-gas.html"; b.appendChild(a); b.style.display = "block"; }
  var ISO = { "United States": "US", "Qatar": "QA", "Australia": "AU", "Russia": "RU", "Malaysia": "MY", "Indonesia": "ID", "Nigeria": "NG", "Oman": "OM", "Algeria": "DZ", "Papua New Guinea": "PG", "Trinidad and Tobago": "TT", "UAE": "AE", "Norway": "NO", "Canada": "CA" };
  if (!window.mapboxgl) { fail("The satellite map library did not load."); return; }
  fetch("data/gas-world.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(start).catch(function (e) { fail("Data did not load (" + e.message + ")."); });
  function start(W) {
    var ROWS = W.lng_exports.rows.filter(function (r) { return ISO[r.c] && r.pct != null; }), T = W.terminals, byC = {};
    ROWS.forEach(function (r) { byC[ISO[r.c]] = r; });
    var map; try { mapboxgl.accessToken = TOKEN; map = new mapboxgl.Map({ container: "gm", style: "mapbox://styles/mapbox/satellite-v9", projection: "globe", center: [45, 20], zoom: innerWidth < 900 ? 0.9 : 1.5, attributionControl: true }); } catch (e) { fail("The satellite map could not start."); return; }
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right"); map.addControl(new mapboxgl.FullscreenControl(), "bottom-right");
    map.on("error", function (ev) { if (ev && ev.error && /401|403|token|access/i.test(ev.error.message || "")) fail("Mapbox refused the token. Check its URL restrictions in the Mapbox account."); });
    map.on("style.load", function () { try { map.setFog({ color: "rgb(10,13,18)", "high-color": "rgb(30,50,90)", "horizon-blend": 0.04, "space-color": "rgb(6,8,12)", "star-intensity": 0.5 }); } catch (e) {} });
    map.on("load", function () {
      var col = ["match", ["get", "iso_3166_1"]], op = ["match", ["get", "iso_3166_1"]];
      ROWS.forEach(function (r) { col.push(ISO[r.c], r.hormuz ? "#e4513f" : "#5b8def"); op.push(ISO[r.c], r.pct >= 15 ? 0.6 : r.pct >= 5 ? 0.45 : r.pct >= 2 ? 0.34 : 0.24); });
      col.push("rgba(0,0,0,0)"); op.push(0);
      var codes = ROWS.map(function (r) { return ISO[r.c]; });
      map.addSource("cb", { type: "vector", url: "mapbox://mapbox.country-boundaries-v1" });
      map.addLayer({ id: "exp-fill", type: "fill", source: "cb", "source-layer": "country_boundaries", filter: ["in", ["get", "iso_3166_1"], ["literal", codes]], paint: { "fill-color": col, "fill-opacity": op } });
      map.addLayer({ id: "exp-line", type: "line", source: "cb", "source-layer": "country_boundaries", filter: ["in", ["get", "iso_3166_1"], ["literal", codes]], paint: { "line-color": "#e8eef6", "line-opacity": 0.5, "line-width": 0.8 } });
      var lane = [[51.5, 25.9], [56.3, 26.5], [59, 23], [55, 14], [45, 12.2], [43.4, 12.6], [41, 15], [37, 21], [34, 27], [32.5, 30.2], [30, 33], [20, 34.6], [8, 37.5]];
      map.addSource("lane", { type: "geojson", data: { type: "Feature", properties: { name: "Qatar to the Mediterranean (schematic)" }, geometry: { type: "LineString", coordinates: lane } } });
      map.addLayer({ id: "lane", type: "line", source: "lane", paint: { "line-color": "#6fa8e6", "line-width": 2, "line-dasharray": [2, 2] } });
      var CP = [["Strait of Hormuz", 56.3, 26.5], ["Bab el-Mandeb", 43.4, 12.6], ["Suez Canal", 32.5, 30.2], ["Strait of Malacca", 101.2, 2.6], ["Panama Canal", -79.7, 9.1]];
      map.addSource("choke", { type: "geojson", data: { type: "FeatureCollection", features: CP.map(function (p) { return { type: "Feature", properties: { name: p[0] + " (chokepoint, approximate)" }, geometry: { type: "Point", coordinates: [p[1], p[2]] } }; }) } });
      map.addLayer({ id: "choke", type: "circle", source: "choke", paint: { "circle-radius": 7, "circle-color": "rgba(228,81,63,.25)", "circle-stroke-color": "#e4513f", "circle-stroke-width": 2 } });
      map.addSource("term", { type: "geojson", data: { type: "FeatureCollection", features: T.map(function (t, i) { return { type: "Feature", properties: { i: i, name: t.n + ", " + t.c + " (LNG export terminal, approximate)", hz: !!t.hormuz }, geometry: { type: "Point", coordinates: [t.lon, t.lat] } }; }) } });
      map.addLayer({ id: "term", type: "circle", source: "term", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3, 8, 7], "circle-color": ["case", ["get", "hz"], "#e4513f", "#e8eef6"], "circle-stroke-color": "#0a0d12", "circle-stroke-width": 1.2 } });
      var pop = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
      ["term", "choke", "lane"].forEach(function (id) { map.on("mousemove", id, function (e) { map.getCanvas().style.cursor = "pointer"; pop.setLngLat(e.lngLat).setText(e.features[0].properties.name).addTo(map); }); map.on("mouseleave", id, function () { map.getCanvas().style.cursor = ""; pop.remove(); }); });
      var box = $("gg-d");
      function card(title, lines) { box.textContent = ""; box.style.display = "block"; var x = h("button", "gg-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = function () { box.style.display = "none"; }; box.appendChild(x); box.appendChild(h("h4", null, title)); lines.forEach(function (l) { box.appendChild(h("p", null, l)); }); }
      function fly(i) { var t = T[i]; spin = false; map.flyTo({ center: [t.lon, t.lat], zoom: 11.5, pitch: 55, bearing: 20, duration: 3200, essential: true }); var r = byC[ISO[t.c]]; card(t.n, [t.c + (r ? ": " + r.pct + "% of global LNG exports in 2025 (" + W.lng_exports.source + ")." : "."), t.hormuz ? "ACER marks this country's cargoes as transiting the Strait of Hormuz." : "Position approximate, placed by hand."]); }
      map.on("click", "term", function (e) { fly(e.features[0].properties.i); });
      map.on("click", "exp-fill", function (e) { var r = byC[e.features[0].properties.iso_3166_1]; if (r) card(r.c, [r.pct + "% of global LNG exports, 2025.", W.lng_exports.source + ", updated " + W.lng_exports.source_updated + "."]); });
      var L = $("gg-list"), order = T.map(function (t, i) { return i; }).sort(function (a, b) { var ra = byC[ISO[T[a].c]], rb = byC[ISO[T[b].c]]; return (rb ? rb.pct : 0) - (ra ? ra.pct : 0); });
      order.forEach(function (i) { var t = T[i], b = h("button", "gg-it"); b.type = "button"; var d = h("i"); d.style.background = t.hormuz ? "#e4513f" : "#e8eef6"; b.appendChild(d); b.appendChild(h("span", null, t.n)); b.appendChild(h("em", null, t.c)); b.onclick = function () { fly(i); }; L.appendChild(b); });
      var spin = true;
      function rot() { if (!spin || map.getZoom() > 3) return; var c = map.getCenter(); c.lng -= 0.12; map.easeTo({ center: c, duration: 1000, easing: function (t) { return t; } }); }
      map.on("moveend", function () { if (spin) rot(); }); ["mousedown", "touchstart", "wheel"].forEach(function (ev) { map.getCanvas().addEventListener(ev, function () { spin = false; }, { passive: true }); }); rot();
      var bar = $("gg-bar");
      [["exp-fill", "Exporter shading"], ["lane", "Sea lane"], ["term", "Terminals"], ["choke", "Chokepoints"]].forEach(function (l) { var b = h("button", "on", l[1]); b.type = "button"; b.onclick = function () { var on = !b.classList.contains("on"); b.classList.toggle("on", on); (l[0] === "exp-fill" ? ["exp-fill", "exp-line"] : [l[0]]).forEach(function (id) { map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); }); }; bar.appendChild(b); });
    });
  }
})();
