/* Viz: small SVG chart forms that are not horizontal bars. No libraries.
   treemap (area = value), ring (progress gauge), donut (shares), radar (many axes, animatable), strip (one tile per item). */
(function () {
  "use strict";
  function svg(t, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var MONO = "IBM Plex Mono,monospace", SERIF = "Cormorant Garamond,serif";

  // ---- squarified treemap. items: [{label, value, color, sub}] -> {el, cells, reveal(p)}
  function treemap(items, w, hgt, opt) {
    opt = opt || {}; items = items.filter(function (i) { return i.value > 0; }).sort(function (a, b) { return b.value - a.value; });
    var tot = items.reduce(function (s, i) { return s + i.value; }, 0), rects = [];
    var area = items.map(function (i) { return i.value / tot * w * hgt; });
    function worst(row, side) { var s = row.reduce(function (a, b) { return a + b; }, 0), mx = Math.max.apply(null, row), mn = Math.min.apply(null, row); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
    function lay(idx, x, y, W, H) {
      if (idx >= items.length) return;
      var side = Math.min(W, H), row = [], i = idx;
      while (i < items.length && (row.length === 0 || worst(row.concat(area[i]), side) <= worst(row, side))) { row.push(area[i]); i++; }
      var s = row.reduce(function (a, b) { return a + b; }, 0), t = s / side, off = 0;
      row.forEach(function (a, k) {
        var len = a / t;
        rects.push(W >= H ? { i: idx + k, x: x, y: y + off, w: t, h: len } : { i: idx + k, x: x + off, y: y, w: len, h: t });
        off += len;
      });
      if (W >= H) lay(i, x + t, y, W - t, H); else lay(i, x, y + t, W, H - t);
    }
    lay(0, 0, 0, w, hgt);
    var g = svg("svg", { viewBox: "0 0 " + w + " " + hgt, class: "viz-svg", role: "img", "aria-label": opt.label || "Treemap" }), cells = [];
    rects.forEach(function (r, k) {
      var it = items[r.i], gg = svg("g", { class: "viz-cell" }), pad = 2;
      var rc = svg("rect", { x: r.x + pad / 2, y: r.y + pad / 2, width: Math.max(0, r.w - pad), height: Math.max(0, r.h - pad), rx: 5, fill: it.color, opacity: 0.88 }); gg.appendChild(rc);
      var tt = svg("title", {}); tt.textContent = it.label + ": " + it.value + (it.sub ? " (" + it.sub + ")" : ""); gg.appendChild(tt);
      if (r.w > 54 && r.h > 34) {
        var t1 = svg("text", { x: r.x + 10, y: r.y + 22, fill: "#0a0d12", "font-size": r.w > 110 ? 17 : 13, "font-family": SERIF, "font-weight": "600" }); t1.textContent = it.label; gg.appendChild(t1);
        var t2 = svg("text", { x: r.x + 10, y: r.y + (r.w > 110 ? 46 : 38), fill: "#0a0d12", "font-size": r.w > 110 ? 28 : 18, "font-family": SERIF, "font-weight": "500" }); t2.textContent = String(it.value); gg.appendChild(t2);
      }
      g.appendChild(gg); cells.push(gg);
    });
    return { el: g, cells: cells, reveal: function (p) { cells.forEach(function (c, i) { var q = Math.max(0, Math.min(1, p * (cells.length + 4) / 3 - i / 3)); c.style.opacity = String(q); c.style.transform = "scale(" + (0.92 + 0.08 * q) + ")"; c.style.transformBox = "fill-box"; c.style.transformOrigin = "center"; }); } };
  }

  // ---- ring gauge: value of max. returns {el, set(v)}
  function ring(max, opt) {
    opt = opt || {}; var S = opt.size || 180, sw = opt.stroke || 14, r = (S - sw) / 2, C = 2 * Math.PI * r;
    var g = svg("svg", { viewBox: "0 0 " + S + " " + S, class: "viz-svg", role: "img", "aria-label": opt.label || "Gauge" });
    g.appendChild(svg("circle", { cx: S / 2, cy: S / 2, r: r, fill: "none", stroke: "rgba(232,238,246,.12)", "stroke-width": sw }));
    var arc = svg("circle", { cx: S / 2, cy: S / 2, r: r, fill: "none", stroke: opt.color || "#5b8def", "stroke-width": sw, "stroke-linecap": "round", "stroke-dasharray": C, "stroke-dashoffset": C, transform: "rotate(-90 " + S / 2 + " " + S / 2 + ")" });
    g.appendChild(arc); var t = svg("text", { x: S / 2, y: S / 2 + 10, "text-anchor": "middle", fill: "#e8eef6", "font-size": S * 0.3, "font-family": SERIF, "font-weight": "500" }); g.appendChild(t);
    return { el: g, set: function (v) { arc.setAttribute("stroke-dashoffset", String(C * (1 - Math.max(0, Math.min(1, v / max))))); t.textContent = opt.fmt ? opt.fmt(v) : String(Math.round(v)); } };
  }

  // ---- donut. items: [{value,color,label}] -> {el, reveal(p)}
  function donut(items, opt) {
    opt = opt || {}; var S = opt.size || 200, sw = opt.stroke || 34, r = (S - sw) / 2, C = 2 * Math.PI * r, tot = items.reduce(function (s, i) { return s + i.value; }, 0) || 1;
    var g = svg("svg", { viewBox: "0 0 " + S + " " + S, class: "viz-svg", role: "img", "aria-label": opt.label || "Donut chart" }), acc = 0, segs = [];
    g.appendChild(svg("circle", { cx: S / 2, cy: S / 2, r: r, fill: "none", stroke: "rgba(232,238,246,.08)", "stroke-width": sw }));
    items.forEach(function (it) {
      var len = it.value / tot * C, c = svg("circle", { cx: S / 2, cy: S / 2, r: r, fill: "none", stroke: it.color, "stroke-width": sw, "stroke-dasharray": "0 " + C, "stroke-dashoffset": String(-acc), transform: "rotate(-90 " + S / 2 + " " + S / 2 + ")" });
      var tt = svg("title", {}); tt.textContent = it.label + ": " + (it.value / tot * 100).toFixed(1) + "%"; c.appendChild(tt); g.appendChild(c); segs.push([c, len, acc]); acc += len;
    });
    if (opt.center) { var t = svg("text", { x: S / 2, y: S / 2 + 8, "text-anchor": "middle", fill: "#e8eef6", "font-size": S * 0.2, "font-family": SERIF, "font-weight": "500" }); t.textContent = opt.center; g.appendChild(t); if (opt.centerSub) { var t2 = svg("text", { x: S / 2, y: S / 2 + 26, "text-anchor": "middle", fill: "#7f8da3", "font-size": 9.5, "font-family": MONO }); t2.textContent = opt.centerSub; g.appendChild(t2); } }
    return { el: g, reveal: function (p) { segs.forEach(function (s, i) { var a = Math.max(0, Math.min(1, p * 1.2 - i * 0.04)); s[0].setAttribute("stroke-dasharray", (s[1] * a) + " " + C); }); } };
  }

  // ---- radar: axes labels, 0..max. returns {el, set(values), setPrev(values)}
  function radar(labels, max, opt) {
    opt = opt || {}; var S = opt.size || 420, c = S / 2, R = S / 2 - (opt.pad || 70), n = labels.length;
    var g = svg("svg", { viewBox: "0 0 " + S + " " + S, class: "viz-svg", role: "img", "aria-label": opt.label || "Radar chart" });
    function pt(i, v) { var a = -Math.PI / 2 + i / n * 2 * Math.PI, r = R * v / max; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; }
    [0.25, 0.5, 0.75, 1].forEach(function (f) { g.appendChild(svg("polygon", { points: labels.map(function (_, i) { return pt(i, max * f).join(","); }).join(" "), fill: "none", stroke: "rgba(232,238,246,.13)" })); var t = svg("text", { x: c + 3, y: c - R * f - 2, fill: "#566277", "font-size": 9, "font-family": MONO }); t.textContent = Math.round(max * f) + (opt.unit || ""); g.appendChild(t); });
    labels.forEach(function (l, i) {
      var p = pt(i, max), q = pt(i, max * 1.12); g.appendChild(svg("line", { x1: c, y1: c, x2: p[0], y2: p[1], stroke: "rgba(232,238,246,.1)" }));
      var t = svg("text", { x: q[0], y: q[1] + 3, "text-anchor": q[0] < c - 6 ? "end" : q[0] > c + 6 ? "start" : "middle", fill: "#b6c2d4", "font-size": 10.5, "font-family": MONO }); t.textContent = l; g.appendChild(t);
    });
    var ghost = svg("polygon", { fill: "none", stroke: "#7f8da3", "stroke-dasharray": "3 3", "stroke-width": 1.2 }), poly = svg("polygon", { fill: opt.fill || "rgba(228,81,63,.26)", stroke: opt.color || "#e4513f", "stroke-width": 2.4, "stroke-linejoin": "round" });
    g.appendChild(ghost); g.appendChild(poly); var dots = labels.map(function () { var d = svg("circle", { r: 4, fill: opt.color || "#e4513f" }); g.appendChild(d); return d; });
    return { el: g, set: function (vals) { var pts = vals.map(function (v, i) { return pt(i, v == null ? 0 : v); }); poly.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" ")); dots.forEach(function (d, i) { d.setAttribute("cx", pts[i][0]); d.setAttribute("cy", pts[i][1]); d.style.opacity = vals[i] == null ? 0 : 1; }); }, setGhost: function (vals) { ghost.setAttribute("points", vals.map(function (v, i) { return pt(i, v == null ? 0 : v).join(","); }).join(" ")); } };
  }

  // ---- strip: one tile per item, coloured by value. items [{sym,val,color,title}] -> {el, tiles}
  function strip(items, opt) {
    var wrap = h("div", "viz-strip"); var tiles = items.map(function (it) { var t = h("div", "viz-tile"); t.style.background = it.color; t.title = it.title || it.sym; t.appendChild(h("b", null, it.sym)); if (it.val != null) t.appendChild(h("i", null, String(it.val))); wrap.appendChild(t); return t; });
    return { el: wrap, tiles: tiles, reveal: function (p) { tiles.forEach(function (t, i) { t.classList.toggle("in", p * (tiles.length + 6) > i + 3); }); } };
  }

  // ---- sparkline card helper
  function spark(vals, color, w, hgt) { var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), g = svg("svg", { viewBox: "0 0 " + w + " " + hgt, class: "viz-svg", preserveAspectRatio: "none" }); var pts = vals.map(function (v, i) { return (i / Math.max(1, vals.length - 1) * w).toFixed(1) + "," + (hgt - 3 - (v - mn) / (mx - mn || 1) * (hgt - 6)).toFixed(1); }).join(" "); g.appendChild(svg("polygon", { points: "0," + hgt + " " + pts + " " + w + "," + hgt, fill: color, opacity: ".16" })); g.appendChild(svg("polyline", { points: pts, fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round" })); var lp = pts.split(" ").pop().split(","); g.appendChild(svg("circle", { cx: lp[0], cy: lp[1], r: 3.2, fill: color })); return g; }

  window.Viz = { treemap: treemap, ring: ring, donut: donut, radar: radar, strip: strip, spark: spark };
})();
