(function () {
  "use strict";
  var TOKEN = "pk.eyJ1IjoicGFydGg3MyIsImEiOiJjbXhuZnJjcGQwMXpzMzBvazhlcnUzM2t5In0.A9xmxi3d1BucxJ1IlONhrQ"; // public token (pk.), URL-restrict it in the Mapbox account
  function $(i) { return document.getElementById(i); }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fail(m) { var b = $("gm-msg"); b.textContent = m + " "; var a = h("a", null, "Open the standard tracker"); a.href = "tracker.html"; b.appendChild(a); b.style.display = "block"; }
  var ISO = { "China": "CN", "Canada": "CA", "South Africa": "ZA", "Chile": "CL", "Brazil": "BR", "Japan": "JP", "Belgium": "BE", "Gabon": "GA", "Israel": "IL", "Mexico": "MX", "Norway": "NO", "Peru": "PE", "Republic of Korea": "KR", "Korea, Republic of": "KR", "Russia": "RU", "Australia": "AU", "Germany": "DE", "Kazakhstan": "KZ", "Indonesia": "ID", "Congo (Kinshasa)": "CD", "Türkiye": "TR", "Turkey": "TR", "India": "IN", "Argentina": "AR", "Bolivia": "BO", "Finland": "FI", "France": "FR", "Netherlands": "NL", "Ukraine": "UA", "Vietnam": "VN", "Zimbabwe": "ZW", "Madagascar": "MG", "Mozambique": "MZ", "Rwanda": "RW", "Uganda": "UG", "Morocco": "MA", "United Kingdom": "GB", "Italy": "IT", "Spain": "ES", "Taiwan": "TW", "Thailand": "TH", "Malaysia": "MY", "Philippines": "PH", "Peru ": "PE" };
  var BINS = [[1, 1, "1 element", "#2f8fd0"], [2, 3, "2–3", "#3fd0e0"], [4, 7, "4–7", "#8de08a"], [8, 99, "8 or more", "#e4513f"]];
  function binOf(n) { for (var i = 0; i < BINS.length; i++) if (n >= BINS[i][0] && n <= BINS[i][1]) return i; return 0; }
  if (!window.mapboxgl) { fail("The satellite map library did not load."); return; }
  fetch("data/cm-atlas.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(start).catch(function (e) { fail("Data did not load (" + e.message + ")."); });

  function smooth(pts, n) { var o = []; for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (var t = 0; t < n; t++) { var u = t / n, u2 = u * u, u3 = u2 * u; o.push([0, 1].map(function (k) { return 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3); })); } } o.push(pts[pts.length - 1]); return o; }
  function start(D) {
    var SC = {}; D.elements.forEach(function (e) { var n = e.sources && e.sources[0]; if (!n || !e.usgs) return; n = /^China/.test(n) ? "China" : n; (SC[n] = SC[n] || []).push(e); });
    var names = Object.keys(SC).filter(function (n) { return ISO[n]; }).sort(function (a, b) { return SC[b].length - SC[a].length || a.localeCompare(b); }), bin = null, sel = null;
    var map; try { mapboxgl.accessToken = TOKEN; map = new mapboxgl.Map({ container: "gm", style: "mapbox://styles/mapbox/satellite-v9", projection: "globe", center: [35, 22], zoom: narrow() ? 0.9 : 1.7, attributionControl: true }); } catch (e) { fail("The map could not start."); return; }
    function narrow() { return innerWidth < 900; }
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right"); map.addControl(new mapboxgl.FullscreenControl(), "bottom-right");
    map.on("error", function (ev) { if (ev && ev.error && /401|403|token|access/i.test(ev.error.message || "")) fail("Mapbox refused the token. Check its URL restrictions in the Mapbox account."); });
    map.on("style.load", function () { try { map.setFog({ color: "rgb(10,13,18)", "high-color": "rgb(30,50,90)", "horizon-blend": 0.04, "space-color": "rgb(6,8,12)", "star-intensity": 0.5 }); } catch (e) {} });
    map.on("load", function () {
      var colorExpr = ["match", ["get", "iso_3166_1"]]; names.forEach(function (n) { colorExpr.push(ISO[n], BINS[binOf(SC[n].length)][3]); }); colorExpr.push("rgba(0,0,0,0)");
      map.addSource("cb", { type: "vector", url: "mapbox://mapbox.country-boundaries-v1" });
      function codesFor(b) { return names.filter(function (n) { return b == null || binOf(SC[n].length) === b; }).map(function (n) { return ISO[n]; }); }
      map.addLayer({ id: "src-fill", type: "fill", source: "cb", "source-layer": "country_boundaries", filter: ["in", ["get", "iso_3166_1"], ["literal", codesFor(null)]], paint: { "fill-color": colorExpr, "fill-opacity": 0.55 } });
      map.addLayer({ id: "src-line", type: "line", source: "cb", "source-layer": "country_boundaries", filter: ["in", ["get", "iso_3166_1"], ["literal", codesFor(null)]], paint: { "line-color": "#e8eef6", "line-width": 0.8, "line-opacity": 0.7 } });
      var LN = [["Hormuz to Suez and the Mediterranean", "#6fa8e6", [[56.3, 26.5], [59, 23], [55, 14], [45, 12.2], [43.4, 12.6], [41, 15], [37, 21], [34, 27], [32.5, 30.2], [30, 33], [20, 34.6], [8, 37.4], [-5.6, 36]]], ["Hormuz to Malacca and East Asia", "#3fb8af", [[56.3, 26.5], [60, 22], [68, 14], [78, 7], [90, 5], [100, 3], [104, 1.3], [110, 6], [118, 15], [124, 24], [130, 31]]], ["Around the Cape of Good Hope", "#b9a8ff", [[45, 12.2], [50, 0], [43, -16], [32, -30], [18.5, -34.4], [8, -26], [-2, -8], [-14, 14], [-15, 30], [-8, 40]]]];
      map.addSource("lanes", { type: "geojson", data: { type: "FeatureCollection", features: LN.map(function (l) { return { type: "Feature", properties: { name: l[0] + " (schematic)", col: l[1] }, geometry: { type: "LineString", coordinates: smooth(l[2], 8) } }; }) } });
      map.addLayer({ id: "lanes", type: "line", source: "lanes", paint: { "line-color": ["get", "col"], "line-width": 2, "line-dasharray": [2, 2] } });
      var PT = [["Kharg Island, Iran", 50.33, 29.23], ["Jask, Iran", 57.77, 25.64], ["Jubail, Saudi Arabia", 49.66, 27.0], ["Abqaiq, Saudi Arabia", 49.68, 25.93], ["Kirkuk, Iraq", 44.39, 35.47], ["Ceyhan, Türkiye", 35.91, 36.88], ["Baniyas, Syria", 35.95, 35.18], ["Mina al-Ahmadi, Kuwait", 48.15, 29.07], ["Sitra, Bahrain", 50.62, 26.15], ["Ras Laffan, Qatar", 51.55, 25.92], ["Sohar, Oman", 56.73, 24.47], ["Duqm, Oman", 57.7, 19.67]];
      map.addSource("ports", { type: "geojson", data: { type: "FeatureCollection", features: PT.map(function (p) { return { type: "Feature", properties: { name: p[0] + " (oil and gas terminal, approximate)" }, geometry: { type: "Point", coordinates: [p[1], p[2]] } }; }) } });
      map.addLayer({ id: "ports", type: "circle", source: "ports", minzoom: 3, paint: { "circle-radius": 4, "circle-color": "#e8eef6", "circle-stroke-color": "#0a0d12", "circle-stroke-width": 1 } });
      var CP = [["Strait of Hormuz", 56.3, 26.5], ["Bab el-Mandeb", 43.4, 12.6], ["Suez Canal", 32.5, 30.2], ["Cape of Good Hope", 18.5, -34.4]];
      map.addSource("choke", { type: "geojson", data: { type: "FeatureCollection", features: CP.map(function (p) { return { type: "Feature", properties: { name: p[0] + " (chokepoint, IMF PortWatch counts on the tracker page)" }, geometry: { type: "Point", coordinates: [p[1], p[2]] } }; }) } });
      map.addLayer({ id: "choke", type: "circle", source: "choke", paint: { "circle-radius": 7, "circle-color": "rgba(228,81,63,.25)", "circle-stroke-color": "#e4513f", "circle-stroke-width": 2 } });
      var pop = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
      ["lanes", "ports", "choke"].forEach(function (id) { map.on("mousemove", id, function (e) { map.getCanvas().style.cursor = "pointer"; pop.setLngLat(e.lngLat).setText(e.features[0].properties.name).addTo(map); }); map.on("mouseleave", id, function () { map.getCanvas().style.cursor = ""; pop.remove(); }); });
      function select(n) {
        sel = n; draw(); var box = $("gm-d"); box.textContent = ""; if (!n) { box.style.display = "none"; return; } box.style.display = "block";
        var x = h("button", "gt-x", "×"); x.type = "button"; x.onclick = function () { select(null); }; box.appendChild(x);
        box.appendChild(h("h4", null, n)); box.appendChild(h("p", null, "Largest source of " + SC[n].length + (SC[n].length === 1 ? " element" : " elements") + " for the United States"));
        var pl = h("div", "gt-pl"); SC[n].forEach(function (e) { var b = h("b", null, e.sym); b.title = e.name + (e.nir != null ? ", " + (e.nir_q || "") + e.nir + "% imported" : ""); b.style.background = BINS[binOf(SC[n].length)][3]; pl.appendChild(b); }); box.appendChild(pl); box.appendChild(h("small", null, "USGS MCS 2026, Figure 2, 2021–24. Hover a symbol for US import reliance."));
      }
      function nameOf(code) { return names.filter(function (n) { return ISO[n] === code; })[0]; }
      map.on("mousemove", "src-fill", function () { map.getCanvas().style.cursor = "pointer"; }); map.on("mouseleave", "src-fill", function () { map.getCanvas().style.cursor = ""; });
      map.on("click", "src-fill", function (e) { var n = nameOf(e.features[0].properties.iso_3166_1); if (n) { select(n); } });
      function draw() {
        var bx = $("gm-bins"), L = $("gm-list"); bx.textContent = ""; L.textContent = "";
        bx.appendChild(h("p", "gt-lg-t", names.length + " countries are the largest source of at least one element. Click a band to filter."));
        BINS.forEach(function (b, i) { var c = names.filter(function (n) { return binOf(SC[n].length) === i; }).length, btn = h("button", "gt-bin" + (bin === i ? " on" : "")); btn.type = "button"; var sw = h("i"); sw.style.background = b[3]; btn.appendChild(sw); btn.appendChild(document.createTextNode(b[2] + " · " + c)); btn.onclick = function () { bin = bin === i ? null : i; var f = ["in", ["get", "iso_3166_1"], ["literal", codesFor(bin)]]; map.setFilter("src-fill", f); map.setFilter("src-line", f); draw(); }; bx.appendChild(btn); });
        names.filter(function (n) { return bin == null || binOf(SC[n].length) === bin; }).forEach(function (n) { var b = h("button", "gt-it" + (sel === n ? " on" : "")); b.type = "button"; var c = h("b", null, String(SC[n].length)); c.style.setProperty("--tc", BINS[binOf(SC[n].length)][3]); var nm = h("span", null, n); nm.appendChild(h("small", null, SC[n].map(function (e) { return e.sym; }).join(" "))); b.appendChild(c); b.appendChild(nm); b.appendChild(h("em", null, "")); b.onclick = function () { select(n); var cc = { CN: [104, 35], CA: [-100, 58], ZA: [24, -29], CL: [-71, -33], BR: [-52, -10], JP: [138, 37], BE: [4.5, 50.6], GA: [11.7, -0.6], IL: [35, 31.5], MX: [-102, 23], NO: [9, 61], PE: [-75, -10], KR: [128, 36.5] }[ISO[n]]; if (cc) map.flyTo({ center: cc, zoom: narrow() ? 2 : 3.2, speed: 0.8 }); }; L.appendChild(b); });
      }
      select(null);
      // slow idle rotation until the user touches the map
      var spin = true; function rot() { if (!spin || map.getZoom() > 3) return; var c = map.getCenter(); c.lng -= 0.12; map.easeTo({ center: c, duration: 1000, easing: function (t) { return t; } }); } map.on("moveend", function () { if (spin) rot(); }); ["mousedown", "touchstart", "wheel"].forEach(function (ev) { map.getCanvas().addEventListener(ev, function () { spin = false; }, { passive: true }); }); rot();
      [["lanes", "Sea lanes"], ["ports", "Terminals (zoom in)"], ["choke", "Chokepoints"], ["src-fill", "Source countries"]].forEach(function (l) { var b = h("button", "on", l[1]); b.type = "button"; b.onclick = function () { var on = !b.classList.contains("on"); b.classList.toggle("on", on); (l[0] === "src-fill" ? ["src-fill", "src-line"] : [l[0]]).forEach(function (id) { map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); }); }; $("gm-bar").appendChild(b); });
    });
  }
})();
