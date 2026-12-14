/* FlowMap: a dotted world map on canvas with flowing arcs, pulses and a smooth camera.
   Uses window.WORLD_MAP (Natural Earth 110m, public domain; Natural Earth projection, 1000x520).
   No external libraries. Used by the critical minerals opening and the global tracker. */
(function () {
  "use strict";
  var WM = window.WORLD_MAP;
  // Natural Earth projection, fitted to the 1000x520 map file (scale 183, centre 500,260)
  function project(lon, lat) {
    var l = lon * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2;
    var x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    var y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
    return [500 + 183 * x, 260.3 - 183 * y];
  }
  // Centre of each country's largest landmass, in map units
  var C = {"China":[768.8,142.8],"Japan":[849.1,137.6],"Canada":[199.9,94.4],"Malaysia":[763.3,237.6],"Estonia":[559.3,73.1],"Germany":[524.1,100.1],"South Africa":[565.5,330.6],"Mexico":[177.8,176.7],"Brazil":[324.8,285.5],"Australia":[820.8,327.8],"South Korea":[820.4,147.5],"Chile":[272.3,338.7],"Belgium":[512.6,98.8],"Russia":[684.4,66.9],"Peru":[257.7,277.3],"Turkey":[588.4,138.3],"Kazakhstan":[651.6,108.7],"Austria":[534.2,108.6],"Finland":[564.7,65.8],"Norway":[528.1,66.3],"Bolivia":[290.7,296.2],"Indonesia":[779.8,262],"Argentina":[289.5,339.1],"Mozambique":[593.6,309.4],"Israel":[592.2,159.5],"United States of America":[246.2,133.2],"Dem. Rep. Congo":[561.1,272.5],"India":[691.3,181.9],"Saudi Arabia":[614.6,181.5],"Iran":[644.1,155.3],"Iraq":[617.7,152.1],"Kuwait":[628.4,166.3],"Qatar":[637.5,177.6],"United Arab Emirates":[648.1,182.1],"Oman":[654.5,190.6],"Egypt":[583.6,172],"France":[502.4,107.8],"Netherlands":[513.5,95.8],"United Kingdom":[492.8,90.5],"Italy":[530.1,120.6],"Spain":[490.8,125.8],"Ireland":[480.4,91.4],"Vietnam":[760.2,197.9],"Thailand":[748.7,201.3],"Philippines":[799.9,213.5],"Zambia":[573.4,296.4],"Guinea":[470.9,222.4],"Madagascar":[622.5,314.5],"Rwanda":[577.9,263.4],"Gabon":[534.8,260.5],"Ukraine":[580.5,102.5],"Poland":[544.8,96.7],"Taiwan":[802.8,168.3],"Myanmar":[742.4,184.3],"Singapore":[763.5,251.5]};
  var ALIAS = {"Republic of Korea": "South Korea", "China (incl. Hong Kong)": "China", "Bahrain": "Qatar", "Türkiye": "Turkey", "United States": "United States of America", "USA": "United States of America", "DRC": "Dem. Rep. Congo", "Congo (Kinshasa)": "Dem. Rep. Congo", "Rep. of Korea": "South Korea", "Russian Federation": "Russia", "Bolivia (Plurinational State of)": "Bolivia", "Viet Nam": "Vietnam", "China, Hong Kong SAR": "China", "Other Asia, nes": "Taiwan"};
  function centre(name) { var n = ALIAS[name] || name; return C[n] || null; }

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function FlowMap(canvas, opts) {
    opts = opts || {};
    this.cv = canvas; this.ctx = canvas.getContext("2d");
    this.theme = opts.theme || { bg: "#0a0d12", dot: "#243146", dotHi: "#34465f", ink: "#e8eef6", teal: "#3fb8af", red: "#e4513f", amber: "#6fa8e6", navy: "#5b8def" };
    this.view = { cx: 500, cy: 260, k: 1, sx: 0, sy: 0 };
    this.tgt = { cx: 500, cy: 260, k: 1, sx: 0, sy: 0 };
    this.ease = opts.ease == null ? 0.07 : opts.ease;
    this.arcs = []; this.pulses = []; this.hi = {}; this.labels = []; this.lines = []; this.markers = []; this.drift = opts.drift || 0;
    this.t0 = performance.now(); this.running = false; this.dirty = true;
    this.paths = WM.countries.map(function (c) { return { n: c.n, p: new Path2D(c.d) }; });
    this._dots();
    this.resize = this.resize.bind(this); this._frame = this._frame.bind(this);
    window.addEventListener("resize", this.resize);
    this.resize();
  }
  var P = FlowMap.prototype;
  P._dots = function () {
    var W = WM.W, H = WM.H, oc = document.createElement("canvas"); oc.width = W; oc.height = H;
    var x = oc.getContext("2d"); x.fillStyle = "#000";
    this.paths.forEach(function (c) { if (c.n !== "Antarctica") x.fill(c.p); });
    var d = x.getImageData(0, 0, W, H).data, step = 5, out = [];
    for (var j = 4; j < H; j += step) for (var i = 2; i < W; i += step) if (d[(j * W + i) * 4 + 3] > 120) out.push(i, j);
    this.dots = new Float32Array(out);
  };
  P.resize = function () {
    var r = this.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height); this.dpr = dpr;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    this.base = this.W < 700 ? this.W / 1000 * 1.7 : Math.max(this.W / 1000, this.H / 520 * 0.55);
    this.dirty = true;
  };
  P.go = function (v, instant) {
    for (var k in v) this.tgt[k] = v[k];
    if (instant || reduce) for (var k2 in v) this.view[k2] = v[k2];
    this.dirty = true;
  };
  // map units -> screen px
  P.sp = function (x, y) {
    var s = this.base * this.view.k, v = this.view;
    return [this.W / 2 + this.W * v.sx + (x - v.cx) * s, this.H / 2 + this.H * v.sy + (y - v.cy) * s];
  };
  P.start = function () { if (!this.running) { this.running = true; requestAnimationFrame(this._frame); } };
  P.stop = function () { this.running = false; };
  P._frame = function (now) {
    if (!this.running) return;
    var v = this.view, t = this.tgt, moving = false;
    for (var k in t) { var dlt = t[k] - v[k]; if (Math.abs(dlt) > 0.0004 * (k === "k" ? 1 : (k === "sx" || k === "sy" ? 0.01 : 100))) { v[k] += dlt * this.ease; moving = true; } else v[k] = t[k]; }
    if (moving || this.dirty || this.arcs.length || this.pulses.length) { this.draw(now); this.dirty = false; }
    requestAnimationFrame(this._frame);
  };
  P.wx = function (x) { return x + 1000 * Math.round((this.view.cx - x) / 1000); };
  P.draw = function (now) {
    var c = this.ctx, th = this.theme, tt = (now - this.t0) / 1000, dpr = this.dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = th.bg; c.fillRect(0, 0, this.W, this.H);
    var s = this.base * this.view.k, v = this.view, dr = (this.drift && !reduce) ? this.drift : 0;
    var ox = this.W / 2 + this.W * v.sx - v.cx * s + Math.sin(tt * 0.21) * dr * s, oy = this.H / 2 + this.H * v.sy - v.cy * s + Math.cos(tt * 0.17) * dr * 0.5 * s;
    // dotted land
    var d = this.dots, sz = Math.max(1.2, s * 3.2), W = this.W, H = this.H;
    c.fillStyle = th.dot;
    for (var off = -1; off <= 1; off++) {
      var oxx = ox + off * 1000 * s; if (oxx > W || oxx + 1000 * s < 0) continue;
      for (var i = 0; i < d.length; i += 2) {
        var x = oxx + d[i] * s, y = oy + d[i + 1] * s;
        if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
        c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      }
    }
    // highlighted countries
    for (var off2 = -1; off2 <= 1; off2++) {
      var o2 = ox + off2 * 1000 * s; if (o2 > W || o2 + 1000 * s < 0) continue;
      c.setTransform(dpr * s, 0, 0, dpr * s, dpr * o2, dpr * oy);
      for (var j = 0; j < this.paths.length; j++) {
        var h = this.hi[this.paths[j].n]; if (!h || h.a <= 0.01) continue;
        c.globalAlpha = h.a; c.fillStyle = h.col; c.fill(this.paths[j].p);
      }
    }
    c.globalAlpha = 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // schematic lanes
    for (var ln = 0; ln < this.lines.length; ln++) {
      var L = this.lines[ln]; if (L.a <= 0.01) continue;
      c.globalAlpha = L.a; c.strokeStyle = L.col; c.lineWidth = (L.w || 1.4) * Math.min(1.5, Math.max(0.8, s * 0.8)); c.setLineDash(L.dash || []); c.lineDashOffset = -tt * (L.flow || 0);
      c.beginPath(); for (var q0 = 0; q0 < L.pts.length; q0++) { var px0 = ox + this.wx(L.pts[q0][0]) * s, py0 = oy + L.pts[q0][1] * s; q0 ? c.lineTo(px0, py0) : c.moveTo(px0, py0); } c.stroke();
    }
    c.setLineDash([]); c.globalAlpha = 1;
    // markers
    for (var mk = 0; mk < this.markers.length; mk++) {
      var M = this.markers[mk]; if (M.a <= 0.01) continue; var mx = ox + this.wx(M.x) * s, my = oy + M.y * s, r = (M.r || 4) * Math.min(1.5, Math.max(0.8, s * 0.8));
      c.globalAlpha = M.a; c.fillStyle = M.col; c.strokeStyle = M.col; c.lineWidth = 1.5;
      if (M.shape === "dia") { c.beginPath(); c.moveTo(mx, my - r * 1.3); c.lineTo(mx + r * 1.3, my); c.lineTo(mx, my + r * 1.3); c.lineTo(mx - r * 1.3, my); c.closePath(); c.stroke(); }
      else if (M.shape === "sq") c.fillRect(mx - r, my - r, r * 2, r * 2);
      else { c.beginPath(); c.arc(mx, my, r, 0, 6.283); c.fill(); }
    }
    c.globalAlpha = 1;
    // arcs
    for (var a = 0; a < this.arcs.length; a++) this._arc(this.arcs[a], ox, oy, s, tt);
    // pulses
    for (var q = 0; q < this.pulses.length; q++) {
      var p = this.pulses[q]; if (p.a <= 0.01) continue;
      var px = ox + this.wx(p.x) * s, py = oy + p.y * s, ph = ((tt * 0.55 + q * 0.37) % 1);
      c.globalAlpha = p.a * (1 - ph) * 0.9; c.strokeStyle = p.col; c.lineWidth = 1.5;
      c.beginPath(); c.arc(px, py, (p.r || 8) * (0.6 + ph * 2.4), 0, 6.283); c.stroke();
      c.globalAlpha = p.a; c.fillStyle = p.col; c.beginPath(); c.arc(px, py, (p.r || 8) * 0.42, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
    // labels
    c.font = "500 12px 'IBM Plex Mono',monospace"; c.textBaseline = "middle";
    for (var l = 0; l < this.labels.length; l++) {
      var lb = this.labels[l]; if (lb.a <= 0.01) continue;
      var lx = ox + this.wx(lb.x) * s + (lb.dx || 8), ly = oy + lb.y * s + (lb.dy || 0);
      c.globalAlpha = lb.a; c.fillStyle = lb.col || th.ink; c.textAlign = lb.align || "left";
      c.fillText(lb.t, lx, ly);
    }
    c.globalAlpha = 1;
  };
  P._arc = function (A, ox, oy, s, tt) {
    if (A.p <= 0.005) return;
    var c = this.ctx, a = A.a, b = A.b;
    if (Math.abs(b[0] - a[0]) > 500) b = [b[0] + (a[0] > b[0] ? 1000 : -1000), b[1]];
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), lift = L * (A.lift == null ? 0.28 : A.lift);
    var cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 - lift;
    var n = 48, last = Math.max(2, Math.round(n * Math.min(1, A.p))), al = (A.a2 == null ? 1 : A.a2);
    var self = this;
    function pt(u) { var m = 1 - u, x = m * m * a[0] + 2 * m * u * cx + u * u * b[0], y = m * m * a[1] + 2 * m * u * cy + u * u * b[1]; x = self.wx(x); return [ox + x * s, oy + y * s]; }
    var w = (A.w || 1.5) * Math.min(1.6, Math.max(0.8, s * 0.9));
    c.lineCap = "round"; c.strokeStyle = A.col;
    var pts = []; for (var i = 0; i <= last; i++) pts.push(pt(i / n));
    function stroke() {
      c.beginPath();
      for (var i = 0; i < pts.length; i++) { var p = pts[i]; if (i === 0 || Math.abs(p[0] - pts[i - 1][0]) > 400 * s) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }
      c.stroke();
    }
    c.globalAlpha = al * 0.16; c.lineWidth = w * 3.4; stroke();
    c.globalAlpha = al * 0.85; c.lineWidth = w; stroke();
    var np = A.np || 3, reachU = Math.min(1, A.p);
    c.fillStyle = "#fff";
    for (var k = 0; k < np; k++) {
      var u = ((tt * (A.speed || 0.22) + k / np + (A.ph || 0)) % 1) * reachU, pp = pt(u);
      c.globalAlpha = al * 0.95; c.beginPath(); c.arc(pp[0], pp[1], w * 0.9 + 0.8, 0, 6.283); c.fill();
    }
    if (A.p >= 0.98) { var a0 = pt(0); c.fillStyle = A.col; c.globalAlpha = al; c.beginPath(); c.arc(a0[0], a0[1], w * 1.4 + 1.5, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
  };
  // which country is under a screen point (px relative to the canvas)? returns its name or null
  P.hit = function (x, y) {
    if (!this._hc) this._hc = document.createElement("canvas").getContext("2d");
    var c = this._hc, s = this.base * this.view.k, v = this.view;
    var ox = this.W / 2 + this.W * v.sx - v.cx * s, oy = this.H / 2 + this.H * v.sy - v.cy * s;
    for (var off = -1; off <= 1; off++) {
      c.setTransform(s, 0, 0, s, ox + off * 1000 * s, oy);
      for (var j = this.paths.length - 1; j >= 0; j--) { if (this.paths[j].n === "Antarctica") continue; if (c.isPointInPath(this.paths[j].p, x, y)) return this.paths[j].n; }
    }
    return null;
  };
  P.destroy = function () { this.stop(); window.removeEventListener("resize", this.resize); };

  window.FlowMap = FlowMap; FlowMap.norm = function (n) { return ALIAS[n] || n; }; FlowMap.project = project; FlowMap.centre = centre; FlowMap.reduce = reduce;
})();
