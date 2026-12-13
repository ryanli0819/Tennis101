/* VAR REVIEW: the replay after a challenge (Ryan, Dec 11). A small pixel canvas looks straight down on the bounce: the ball comes in
   in slow motion, leaves its mark, the view closes in on the line and the verdict shows. Same numbers as the rule (src/court/line-calls.js):
   the ball has radius LINE.touch, its mark is an oval along the flight (LineCalls.mark) that reaches LINE.touch toward the line, and
   the lines have their painted widths, so "it touches the paint" is what you see.
     VarReview.open({ rec, who, colors: { court, runoff }, from, handed }) ; VarReview.draw(t) (s since the start) ; VarReview.close()
     VarReview.DUR = length in s. Reduced motion: the final picture at once, no zoom. */
(function () {
  const W = 240, H = 136, T = { hit: 1.3, zoom: 2.2 }, DUR = 4.2, $ = id => document.getElementById(id);
  let R = null;
  const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function open(o) {
    const L = window.LineCalls.LINE, dx = o.rec.bounce.x - o.from.x, dy = o.rec.bounce.y - o.from.y, n = Math.hypot(dx, dy) || 1;
    R = { ...o, L, ux: dx / n, uy: dy / n, said: false, still: matchMedia("(prefers-reduced-motion: reduce)").matches };
    $("varWho").textContent = o.who; $("varCall").textContent = "CALLED " + (o.rec.calledIn ? "IN" : "OUT");
    $("varVerdict").textContent = "REVIEW"; $("varVerdict").className = ""; $("varNote").textContent = "";
    $("varView").hidden = false;
  }
  function draw(t) {
    if (!R) return;
    if (R.still) t = Math.max(t, T.zoom);
    const g = $("varCanvas").getContext("2d"), { rec, L, colors } = R, C = { L: 11.885, DBL: 5.485, SGL: 4.115, SVC: 6.40 };
    const z = ease((t - T.hit) / (T.zoom - T.hit)), width = 3.4 + (1.1 - 3.4) * z, k = W / width;
    const at = rec.at || {}, lx = at.x != null ? at.x : rec.bounce.x, ly = at.y != null ? at.y : rec.bounce.y;
    const cx = rec.bounce.x + (lx - rec.bounce.x) * 0.4, cy = rec.bounce.y + (ly - rec.bounce.y) * 0.4;      // between the mark and the line
    const X = x => W / 2 + (x - cx) * k, Y = y => H / 2 - (y - cy) * k, rect = (x0, y0, x1, y1, c) => { g.fillStyle = c; g.fillRect(Math.round(X(x0)), Math.round(Y(y1)), Math.max(1, Math.round((x1 - x0) * k)), Math.max(1, Math.round((y1 - y0) * k))); };
    g.fillStyle = colors.runoff; g.fillRect(0, 0, W, H);
    rect(-C.DBL, -C.L, C.DBL, C.L, colors.court);
    const s = L.side / 2, e = L.base / 2, w = "#f4f6f8";
    for (const x of [-C.DBL, -C.SGL, C.SGL, C.DBL]) rect(x - s, -C.L - e, x + s, C.L + e, w);
    for (const y of [-C.L, C.L]) rect(-C.DBL - s, y - e, C.DBL + s, y + e, w);
    for (const y of [-C.SVC, C.SVC]) rect(-C.SGL, y - s, C.SGL, y + s, w);
    rect(-s, -C.SVC, s, C.SVC, w);
    const disc = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), Math.max(1, rx * k), Math.max(1, ry * k), 0, 0, Math.PI * 2); g.fill(); };
    const r = L.touch, bx = rec.bounce.x, by = rec.bounce.y;
    const mk = window.LineCalls.mark(R.ux, R.uy, rec.line, rec.fall), oval = pad => { g.beginPath(); g.ellipse(X(bx), Y(by), mk.len * k + pad, mk.wid * k + pad, Math.atan2(-R.uy, R.ux), 0, Math.PI * 2); };
    if (t >= T.hit) { g.fillStyle = "rgba(16,20,30,0.78)"; oval(0); g.fill(); }      // the mark
    const u = (t - T.hit) / 1.0, far = u * (u < 0 ? 1.9 : 2.4), h = u < 0 ? -u * 0.8 : u * 0.7;   // slow motion: metres along the flight, height
    if (!(t > T.zoom) && Math.abs(far) < 4) {
      const x = bx + R.ux * far, y = by + R.uy * far;
      disc(x + h * 0.35, y - h * 0.35, r, r, "rgba(8,12,24,0.35)");                  // its shadow runs away from it as it rises
      disc(x, y, r * (1 + h * 0.5), r * (1 + h * 0.5), "#8fa32a"); disc(x - r * 0.15, y + r * 0.15, r * (0.82 + h * 0.4), r * (0.82 + h * 0.4), "#d8ee4c");
    }
    if (t >= T.zoom) {
      g.strokeStyle = rec.truthIn ? "#8ef0a0" : "#ff8a7a"; g.lineWidth = 2; oval(4); g.stroke();
      if (!R.said) {
        R.said = true;
        const wide = (rec.line === "baseline" ? L.base : L.side) + 2 * L.touch, cm = Math.max(1, Math.round((rec.truthIn ? rec.m - wide : -rec.m) * 100)), v = $("varVerdict");
        v.textContent = rec.truthIn ? "IN" : "OUT"; v.className = rec.truthIn ? "in" : "out";
        $("varNote").textContent = (rec.truthIn ? (rec.m <= wide ? `On the ${rec.line}` : `${cm} cm inside the ${rec.line}`) : `${cm} cm past the ${rec.line}`) + " · " + R.result;
      }
    }
  }
  function close() { R = null; $("varView").hidden = true; }
  window.VarReview = { DUR, open, draw, close, isOpen: () => !!R };
})();
