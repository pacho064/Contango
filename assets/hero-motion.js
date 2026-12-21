/* Decorative animated header for the analysis pages: a dotted world map with schematic flow arcs.
   The arcs are illustrative lanes, not vessel positions or volumes. Uses assets/world-map.js and assets/flowmap.js.
   Pauses off-screen, draws one still frame for reduced-motion, hidden from assistive tech. */
(function () {
  "use strict";
  var ph = document.querySelector(".ph"); if (!ph || ph.querySelector(".hm-cv")) return;
  var page = (location.pathname.split("/").pop() || "").replace(".html", "");
  var GAS = { commodities: 1, "natural-gas": 1 };
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function start() {
    var cv = document.createElement("canvas"); cv.className = "hm-cv"; cv.setAttribute("aria-hidden", "true");
    ph.insertBefore(cv, ph.firstChild);
    var map = new FlowMap(cv, { drift: 4, theme: { bg: "#0a0d12", dot: "#25364f", dotHi: "#3d5a85", ink: "#e8eef6", teal: "#3fb8af", red: "#e4513f", amber: "#6fa8e6", navy: "#5b8def" } });
    var gas = !!GAS[page], origin = FlowMap.project(gas ? 51.5 : 56.3, gas ? 25.9 : 26.5);
    var dest = gas ? ["Japan", "South Korea", "India", "China", "Germany", "United Kingdom"] : ["Japan", "South Korea", "India", "China", "Germany", "Italy"];
    var col = gas ? "#3fb8af" : "#e4513f", arcs = [], pulses = [{ x: origin[0], y: origin[1], col: col, r: 9, a: 1 }];
    dest.forEach(function (d, i) {
      var c = FlowMap.centre(d); if (!c) return;
      arcs.push({ a: origin, b: c, col: i % 3 === 2 ? "#6fa8e6" : col, w: 1.1, lift: 0.18 + (i % 3) * 0.08, np: 2, ph: i * 0.17, speed: 0.1 + (i % 4) * 0.03, p: 1, a2: 0.9 });
      pulses.push({ x: c[0], y: c[1], col: "#8aa3c4", r: 4, a: 0.9 });
    });
    if (!gas) { var yb = FlowMap.project(38.06, 24.09), sz = FlowMap.centre("Germany"); arcs.push({ a: yb, b: sz, col: "#3fb8af", w: 1, lift: 0.1, np: 2, ph: 0.4, speed: 0.12, p: 1, a2: 0.8 }); pulses.push({ x: yb[0], y: yb[1], col: "#3fb8af", r: 5, a: 1 }); }
    else { var us = [236, 136]; arcs.push({ a: us, b: FlowMap.centre("Germany"), col: "#6fa8e6", w: 1, lift: 0.3, np: 2, ph: 0.2, speed: 0.1, p: 1, a2: 0.8 }); pulses.push({ x: us[0], y: us[1], col: "#6fa8e6", r: 5, a: 1 }); }
    map.arcs = arcs; map.pulses = pulses;
    map.go({ cx: 640, cy: 175, k: 1.25, sx: 0.2, sy: 0.02 }, true);
    if (FlowMap.reduce) { map.draw(performance.now()); return; }
    map.start();
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { e[0].isIntersecting ? map.start() : map.stop(); }).observe(ph);
  }
  load("assets/world-map.js").then(function () { return load("assets/flowmap.js"); }).then(start).catch(function () {});
})();
