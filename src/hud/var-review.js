/* VAR REVIEW: the replay after a challenge (Ryan, Dec 11; rebuilt Dec 18: "make it so that it's in real speed and the trajectory fits ...
   the outline of the ball print is the actual print"). A courtside camera by the line plays the shot itself, from the racket to the bounce, on the
   match's own flight (rec.path, same formulas as stepRally) and at its real speed. Then the camera swings up over the print it left,
   the print is outlined on its own edge, and the verdict shows.
   Same numbers as the rule (src/court/line-calls.js): the ball has radius LINE.touch, its print is LineCalls.mark along the direction it
   really landed in, the lines have their painted widths. So "it touches the paint" is what you see.
     const dur = VarReview.open({ rec, who, result, colors: { court, runoff } }) ; VarReview.draw(t) (s since the start) ; VarReview.close()
     VarReview.flight(path) = { at(t), dir: the landing direction }, t = s since contact. Reduced motion: the final picture at once. */
(function (root) {
  const W = 560, H = 315, F = W / 2 / Math.tan(Math.PI / 6), DEG = Math.PI / 180;                      // 60 deg wide
  const HOLD = 0.35, AFTER = 0.4, SWING = 0.75, READ = 2.0;        // GAME-DESIGN, s: before the hit, after the bounce, the swing to the print, the verdict
  const C = { L: 11.885, DBL: 5.485, SGL: 4.115, SVC: 6.40 }, $ = id => document.getElementById(id);
  const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, mix = (a, c, u) => a + (c - a) * u;
  let R = null;

  function flight(p) {
    const at = t => {
      if (t <= p.t1) { const u = Math.max(0, t) / p.t1;
        return { x: p.from.x + (p.bounce.x - p.from.x) * u + p.curve * Math.sin(Math.PI * u), y: p.from.y + (p.bounce.y - p.from.y) * u, z: p.from.z * (1 - u) + p.arc * u * (1 - u) * (1 + (p.skew || 0) * (2 * u - 1)) }; }
      const u = (t - p.t1) / p.t2;
      return { x: p.bounce.x + (p.end.x - p.bounce.x + p.side) * u, y: p.bounce.y + (p.end.y - p.bounce.y) * u, z: Math.max(0, p.end.z * u + 3.6 * p.up * u * (1 - u)) };
    };
    const dx = p.bounce.x - p.from.x - Math.PI * p.curve, dy = p.bounce.y - p.from.y, n = Math.hypot(dx, dy) || 1;   // the path's own tangent at the bounce
    return { at, dir: { x: dx / n, y: dy / n } };
  }
  /* Where the courtside camera stands: on the line for a sideline or centre line, at the corner side for a baseline or service line. */
  function station(rec, p) {
    const back = Math.sign(p.from.y - p.bounce.y) || 1, b = rec.bounce, along = rec.at.x != null;
    const out = along ? Math.sign(rec.at.x || b.x || 1) : Math.sign(b.x) || 1;
    const pos = along ? { x: rec.at.x + out * 0.5, y: b.y - back * 6 } : { x: b.x + out * 3.2, y: b.y - back * 5 };
    return { pos, h: 2.1, yaw: Math.atan2(b.x - pos.x, b.y - pos.y), pitch: 12 * DEG, top: back > 0 ? 0 : Math.PI, dist: Math.hypot(b.x - pos.x, b.y - pos.y) };
  }
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a)), over = (a, lim) => Math.sign(a) * Math.max(0, Math.abs(a) - lim);

  function open(o) {
    const L = root.LineCalls.LINE, rec = { ...o.rec, at: o.rec.at || {} }, p = rec.path, fl = flight(p), mk = root.LineCalls.mark(fl.dir.x, fl.dir.y, rec.line, rec.fall);
    const tb = HOLD + p.t1, ts = tb + AFTER, tv = ts + SWING, dur = tv + READ;
    R = { ...o, rec, L, p, fl, mk, st: station(rec, p), tb, ts, tv, dur, said: false, still: matchMedia("(prefers-reduced-motion: reduce)").matches };
    $("varWho").textContent = o.who; $("varCall").textContent = "CALLED " + (rec.calledIn ? "IN" : "OUT");
    $("varVerdict").textContent = "REVIEW"; $("varVerdict").className = ""; $("varNote").textContent = "Real speed";
    $("varView").hidden = false;
    return dur;
  }
  /* The camera at time t: { x, y, z, yaw, pitch }. It turns only as far as it must to keep the ball in the picture. */
  function camera(t) {
    const { st, rec, p, fl, ts } = R, b = rec.bounce, z = ease((t - ts) / SWING);
    const eye = { x: st.pos.x, y: st.pos.y, z: st.h }, q = fl.at(Math.min(p.t1, t - HOLD)), dx = q.x - eye.x, dy = q.y - eye.y;
    const yaw0 = st.yaw + over(turn(Math.atan2(dx, dy) - st.yaw), 23 * DEG), el = -Math.atan2(q.z - eye.z, Math.hypot(dx, dy)), pitch0 = st.pitch + over(el - st.pitch, 12 * DEG);
    if (z <= 0) return { ...eye, yaw: yaw0, pitch: pitch0 };
    const gap = { x: (rec.at.x != null ? rec.at.x : b.x) - b.x, y: (rec.at.y != null ? rec.at.y : b.y) - b.y }, width = Math.min(4, Math.max(0.85, Math.hypot(gap.x, gap.y) * 2.6));
    const yaw = yaw0 + turn(st.top - yaw0) * z, pitch = mix(pitch0, 90 * DEG, z), aim = { x: b.x + gap.x * 0.4, y: b.y + gap.y * 0.4 };
    const lead = Math.max(0, st.dist * (1 - z) * Math.cos(pitch) / Math.cos(st.pitch));       // an arc from beside the bounce to straight above it
    const free = { x: aim.x - Math.sin(yaw) * lead, y: aim.y - Math.cos(yaw) * lead };
    return { x: mix(eye.x, free.x, ease(z * 2)), y: mix(eye.y, free.y, ease(z * 2)), z: mix(st.h + Math.sin(Math.PI * z) * 1.2, width * F / W, z), yaw, pitch };
  }
  function draw(t) {
    if (!R) return;
    if (R.still) t = Math.max(t, R.tv);
    const g = $("varCanvas").getContext("2d"), { rec, L, colors, p, fl, mk } = R, b = rec.bounce, cam = camera(t);
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), NEAR = 0.15;
    const view = q => { const dx = q.x - cam.x, dy = q.y - cam.y, dz = (q.z || 0) - cam.z, f = dx * sy + dy * cy; return { r: dx * cy - dy * sy, u: f * sp + dz * cp, d: f * cp - dz * sp }; };
    const scr = v => ({ x: W / 2 + v.r * F / v.d, y: H / 2 - v.u * F / v.d, s: F / v.d });
    const path = pts => {                                          // a flat shape, cut where it passes behind the camera
      const V = pts.map(view), out = [];
      V.forEach((a, k) => { const c = V[(k + 1) % V.length]; if (a.d >= NEAR) out.push(a);
        if ((a.d >= NEAR) !== (c.d >= NEAR)) { const u = (NEAR - a.d) / (c.d - a.d); out.push({ r: mix(a.r, c.r, u), u: mix(a.u, c.u, u), d: NEAR }); } });
      g.beginPath(); out.map(scr).forEach((q, k) => (k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); return out.length > 2; };
    const fill = (pts, c) => { if (path(pts)) { g.fillStyle = c; g.fill(); } }, rect = (x0, y0, x1, y1, c) => fill([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], c);
    g.fillStyle = "#121828"; g.fillRect(0, 0, W, H);
    const wall = (x0, y0, x1, y1) => fill([{ x: x0, y: y0, z: 0 }, { x: x1, y: y1, z: 0 }, { x: x1, y: y1, z: 3 }, { x: x0, y: y0, z: 3 }], "#1d2740");
    wall(-9, 18.5, 9, 18.5); wall(-9, -18.5, 9, -18.5); wall(-9, -18.5, -9, 18.5); wall(9, -18.5, 9, 18.5);
    rect(-9, -18.5, 9, 18.5, colors.runoff); rect(-C.DBL, -C.L, C.DBL, C.L, colors.court);
    const s = L.side / 2, e = L.base / 2, w = "#f4f6f8";
    for (const x of [-C.DBL, -C.SGL, C.SGL, C.DBL]) rect(x - s, -C.L - e, x + s, C.L + e, w);
    for (const y of [-C.L, C.L]) rect(-C.DBL - s, y - e, C.DBL + s, y + e, w);
    for (const y of [-C.SVC, C.SVC]) rect(-C.SGL, y - s, C.SGL, y + s, w);
    rect(-s, -C.SVC, s, C.SVC, w);
    const tau = t - HOLD, landed = tau >= p.t1, fade = 1 - ease((t - R.ts) / (SWING * 0.6));
    const print = () => { const P = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, l = mk.len * Math.cos(a), m = mk.wid * Math.sin(a); P.push({ x: b.x + fl.dir.x * l - fl.dir.y * m, y: b.y + fl.dir.y * l + fl.dir.x * m }); } return path(P); };
    if (landed && print()) { g.fillStyle = "rgba(20,22,30,0.72)"; g.fill(); }
    const net = () => {
      const top = x => 0.914 + 0.156 * Math.min(1, Math.abs(x) / 5.49), n = 8;
      for (let k = -n; k < n; k++) { const x0 = k * 5.9 / n, x1 = (k + 1) * 5.9 / n;
        fill([{ x: x0, y: 0 }, { x: x1, y: 0 }, { x: x1, y: 0, z: top(x1) }, { x: x0, y: 0, z: top(x0) }], "rgba(14,18,30,0.5)");
        fill([{ x: x0, y: 0, z: top(x0) - 0.06 }, { x: x1, y: 0, z: top(x1) - 0.06 }, { x: x1, y: 0, z: top(x1) }, { x: x0, y: 0, z: top(x0) }], "#e6e9ee"); } };
    const q = fl.at(tau), r = L.touch, up = z => Math.max(z, 0) + r, camSide = Math.sign(cam.y) || 1;
    const trail = (from, to) => {                                  // the path it has flown so far
      let a = null; for (let k = 0; k <= 48; k++) { const o = fl.at(mix(from, to, k / 48)), v = view({ x: o.x, y: o.y, z: up(o.z) }), c = v.d > 0.5 ? scr(v) : null;
        if (a && c) { g.strokeStyle = `rgba(226,238,96,${(0.62 * fade).toFixed(3)})`; g.lineWidth = Math.max(2, Math.min(5, r * 0.9 * c.s)); g.lineCap = "butt"; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke(); }
        a = c; } };
    const ball = () => {
      const sh = view({ x: q.x, y: q.y }), v = view({ x: q.x, y: q.y, z: up(q.z) });
      if (sh.d > 0.8) { const c = scr(sh), R0 = Math.max(1.2, r * c.s); g.fillStyle = `rgba(8,12,24,${(0.4 * fade).toFixed(3)})`; g.beginPath(); g.ellipse(c.x, c.y, R0, R0 * Math.max(0.2, sp), 0, 0, Math.PI * 2); g.fill(); }
      if (v.d > 0.8) { const c = scr(v), R0 = Math.hypot(r * c.s, 2.4), gr = g.createRadialGradient(c.x - R0 * 0.35, c.y - R0 * 0.4, 0, c.x, c.y, R0); gr.addColorStop(0, "#eef47a"); gr.addColorStop(0.6, "#d8e244"); gr.addColorStop(1, "#a3b62e");
        g.globalAlpha = fade; g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, R0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; } };
    if (fade > 0) {
      const tn = p.t1 * p.from.y / (p.from.y - p.bounce.y), far = q.y * camSide < 0;   // tn: when it crosses the net
      if (tau > 0) trail(0, Math.min(tau, tn));
      if (far) ball(); net();
      if (tau > tn) trail(tn, tau);
      if (!far) ball();
    }
    if (t >= R.tv) {
      if (print()) { g.save(); g.clip(); g.strokeStyle = rec.truthIn ? "#8ef0a0" : "#ff8a7a"; g.lineWidth = 6; g.stroke(); g.restore(); }   // clipped to the print: the outline IS its edge
      if (!R.said) {
        R.said = true;
        const wide = (rec.line === "baseline" ? L.base : L.side) + 2 * L.touch, cm = Math.max(1, Math.round((rec.truthIn ? rec.m - wide : -rec.m) * 100)), v = $("varVerdict");
        v.textContent = rec.truthIn ? "IN" : "OUT"; v.className = rec.truthIn ? "in" : "out";
        $("varNote").textContent = (rec.truthIn ? (rec.m <= wide ? `On the ${rec.line}` : `${cm} cm inside the ${rec.line}`) : `${cm} cm past the ${rec.line}`) + " · " + R.result;
      }
    }
  }
  function close() { R = null; $("varView").hidden = true; }
  root.VarReview = { open, draw, close, flight, isOpen: () => !!R };
})(typeof window !== "undefined" ? window : globalThis);
