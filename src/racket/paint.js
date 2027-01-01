/* RACKET PAINT (Ryan, Dec 19: "the rackets are horrible … every single one of them has their own signatures").
   Draws one racket as the object it is: a hoop in the shape of its mould, two throat arms, a wrapped grip with a butt cap, and a string bed,
   all placed in court metres and projected point by point, so it foreshortens and turns edge-on like a real one. Its colours come from the pro's
   own entry in src/players/rackets.js (RACKET_LOOK):
     frame            the main colour               paint  [[from, to, colour] …]  zones round the hoop, degrees from the tip; + = one side, − = the other
     throat [+, −]    the two arms                  collar the ring over the grip   grip  the overgrip     butt  the cap
     strings [mains, crosses]                       mould  "round" | "iso" (squarer)  pattern [mains, crosses]   damp  the dampener, or null
   No logos and no brand names are drawn.
     RacketPaint.draw(ctx, pj, eye, grip, u, n, look, px)    pj(x, y, z) -> { x, y, s }; eye = the camera; px = the smallest pixel
     RacketPaint.solid(eye, F, grip, u, n, look, px)         the same racket as triangles in court metres, as wide as it is drawn: Body3D uses them to know which part of a body is in front of it */
(function (root) {
  const LEN = 0.685, HL = 0.335, HW = 0.262, SHAFT = 0.2, N = 48, D = Math.PI / 180, M = 7;
  const hoop = {}, tone = new Map();
  const shade = (hex, k) => { const key = hex + k; let c = tone.get(key); if (c) return c; const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? 255 - v : v) * k)));
    c = "#" + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, "0")).join(""); tone.set(key, c); return c; };
  /* the hoop in its own plane: [along the shaft, across], N points from the tip round the + side */
  function shape(mould) {
    if (hoop[mould]) return hoop[mould];
    const iso = mould === "iso", p = new Float32Array(2 * N), tc = LEN - HL / 2, pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      p[2 * i] = tc + HL / 2 * pw(c, iso ? 0.86 : 0.98); p[2 * i + 1] = HW / 2 * pw(s, iso ? 0.80 : 0.94) * (1 + 0.045 * c); }
    return hoop[mould] = p;
  }
  function plan(look) {                                                        // the colour of every piece of the hoop, worked out once per racket
    if (look._plan) return look._plan; const col = []; for (let i = 0; i < N; i++) { let a = (i + 0.5) / N * 360; if (a > 180) a -= 360; let c = look.frame; for (const [f, t, q] of look.paint || []) if (a >= f && a < t) c = q; col.push(c); }
    const runs = []; let s0 = 0; while (s0 < N && col[s0] === col[(s0 + N - 1) % N]) s0++; if (s0 === N) runs.push([0, N, col[0]]);
    else for (let k = 0; k < N;) { const a = (s0 + k) % N; let n = 1; while (k + n < N && col[(a + n) % N] === col[a]) n++; runs.push([a, n, col[a]]); k += n; }
    Object.defineProperty(look, "_plan", { value: runs, enumerable: false }); return runs;
  }
  const X = new Float32Array(N), Y = new Float32Array(N), A = [0, 0];
  function draw(g, pj, eye, grip, u, n, look, px) {
    let vx = u.y * n.z - u.z * n.y, vy = u.z * n.x - u.x * n.z, vz = u.x * n.y - u.y * n.x; const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    const nx = vy * u.z - vz * u.y, ny = vz * u.x - vx * u.z, nz = vx * u.y - vy * u.x;                       // the face's true normal
    const at = (t, w) => pj(grip.x + u.x * t + vx * w, grip.y + u.y * t + vy * w, grip.z + u.z * t + vz * w);
    const tc = LEN - HL / 2, cx = grip.x + u.x * tc, cy = grip.y + u.y * tc, cz = grip.z + u.z * tc, ex = cx - eye.x, ey = cy - eye.y, ez = cz - eye.z, el = Math.hypot(ex, ey, ez) || 1;
    const open = Math.min(1, Math.abs(nx * ex + ny * ey + nz * ez) / el), P = shape(look.mould || "round"), runs = plan(look), s = at(tc, 0).s;
    for (let i = 0; i < N; i++) { const q = at(P[2 * i], P[2 * i + 1]); X[i] = q.x; Y[i] = q.y; }
    const beam = Math.max(px * 1.35, s * (0.0125 * open + 0.022 * (1 - open))), rim = beam >= px * 2.2, line = (w, c) => { g.lineWidth = w; g.strokeStyle = c; };
    g.save(); g.lineJoin = "round"; g.lineCap = "butt";
    /* the grip: overgrip with its wrap, the butt cap, the collar */
    const g0 = at(-0.032, 0), g1 = at(SHAFT, 0), gw = Math.max(px * 1.5, 0.033 * g0.s), hx = g1.x - g0.x, hy = g1.y - g0.y, hl = Math.hypot(hx, hy) || 1, kx = -hy / hl, ky = hx / hl, grc = look.grip || "#2b2b31";
    const seg = (a, b, w, c, o = 0) => { line(w, c); g.beginPath(); g.moveTo(g0.x + hx * a + kx * o, g0.y + hy * a + ky * o); g.lineTo(g0.x + hx * b + kx * o, g0.y + hy * b + ky * o); g.stroke(); };
    if (hl > px) { seg(0, 1, gw + (gw > px * 3 ? px : 0), shade(grc, -0.5)); seg(0, 1, gw, grc); if (gw > px * 3) { seg(0, 1, gw * 0.3, shade(grc, -0.2), gw * 0.35); seg(0, 1, gw * 0.18, shade(grc, 0.3), -gw * 0.2);
        line(Math.max(px * 0.7, gw * 0.09), shade(grc, -0.3)); g.beginPath(); for (let k = 1; k < 8; k++) { const f = 0.08 + k * 0.112, fx = g0.x + hx * f, fy = g0.y + hy * f, d = 0.035; g.moveTo(fx + kx * gw / 2, fy + ky * gw / 2); g.lineTo(fx + hx * d - kx * gw / 2, fy + hy * d - ky * gw / 2); } g.stroke(); }
      seg(0, 0.075, gw * 1.22, look.butt || look.accent || "#e8e8e6"); seg(0.95, 1.03, gw * 1.06, look.collar || "#17171a"); }
    /* the throat: two arms from the collar into the hoop */
    const j = Math.round(N * 0.385), T = look.throat || [look.frame, look.frame];
    for (let k = 0; k < 2; k++) { const i = k ? N - j : j, sd = k ? -1 : 1, a = at(SHAFT + 0.005, sd * 0.007), c = at(SHAFT + 0.062, sd * 0.016), e = k ? X[i] : X[i], f = Y[i], path = () => { g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(c.x, c.y, e, f); g.stroke(); };
      if (rim) { line(beam * 1.15 + px, shade(T[k], -0.6)); path(); } line(beam * 1.15, T[k]); path();
      if (look.fleck && k === (look.fleck[1] ? 1 : 0)) { const m0 = at(SHAFT + 0.055, sd * 0.019), m1 = at(SHAFT + 0.095, sd * 0.034); line(beam * 0.8, look.fleck[0]); g.setLineDash([beam * 0.9, beam * 0.7]); g.beginPath(); g.moveTo(m0.x, m0.y); g.lineTo(m1.x, m1.y); g.stroke(); g.setLineDash([]); } }
    /* the string bed: as many strings as the size on screen can show */
    const across = HW * s * open, long = Math.hypot(X[0] - X[N / 2], Y[0] - Y[N / 2]), face = Math.abs((X[0] - X[N / 2]) * (Y[N / 4] - Y[3 * N / 4]) - (Y[0] - Y[N / 2]) * (X[N / 4] - X[3 * N / 4])) / (long || 1);
    if (Math.min(face, across) > px * 2.5 && long > px * 3) {
      const st = look.strings || ["#eeeede", "#eeeede"], pt = look.pattern || [16, 19], nm = Math.min(pt[0], Math.floor(face / (px * 2.1))), nc = Math.min(pt[1], Math.floor(long / (px * 2.1)));
      g.beginPath(); for (let i = 0; i < N; i++) i ? g.lineTo(X[i], Y[i]) : g.moveTo(X[i], Y[i]); g.closePath(); g.save(); g.clip();
      g.fillStyle = "rgba(228,232,236,0.10)"; g.fill(); const wd = Math.max(px * 0.62, 0.0016 * s); g.globalAlpha = nm < 8 ? 0.55 : 0.8;
      line(wd, st[1]); g.beginPath(); for (let k = 1; k <= nc; k++) { const t = LEN - HL + HL * k / (nc + 1), a = at(t, -HW * 0.56), b = at(t, HW * 0.56); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke();
      line(wd, st[0]); g.beginPath(); for (let k = 1; k <= nm; k++) { const w = HW * (k / (nm + 1) - 0.5) * 0.97, a = at(LEN - HL - 0.01, w), b = at(LEN, w); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke();
      if (look.damp && beam > px * 1.6) { const d = at(LEN - HL + 0.018, 0), r = Math.max(px, 0.011 * s); g.globalAlpha = 1; g.fillStyle = look.damp; g.beginPath(); g.ellipse(d.x, d.y, r, r, 0, 0, 7); g.fill(); }
      g.restore(); }
    /* the hoop: a dark edge, the paint, a line of light along the beam */
    const ring = (a, k) => { g.beginPath(); g.moveTo(X[a], Y[a]); for (let i = 1; i <= k; i++) g.lineTo(X[(a + i) % N], Y[(a + i) % N]); };
    if (rim) { line(beam + px * 1.1, shade(look.frame, -0.6)); ring(0, N); g.closePath(); g.stroke(); }
    for (const [a, k, c] of runs) { line(beam, c); ring(a, k); if (k === N) g.closePath(); g.stroke(); }
    if (rim) { g.globalAlpha = 0.55; line(Math.max(px * 0.7, beam * 0.26), "#ffffff"); ring(N - M - 5, M); g.stroke(); g.globalAlpha = 0.28; ring(N - 2, 6); g.stroke(); ring(N / 2 + 5, 5); g.stroke(); }   // light on the beam
    g.restore();
  }
  /* SOLID (Dec 30, Ryan: "the player's hand 3D model is penetrating through the racquet, correct the overlay"): where every drawn pixel of the racket really is. Bands that face the
     camera along the handle, the throat arms and the hoop, and the flat string bed inside the hoop. Returns { v: x, y, z ... , n: how many points }; the array is reused. */
  const TRI = new Float32Array(3 * 1000), out = { v: TRI, n: 0 }, Q = new Float32Array(3 * (N + 1));
  function solid(eye, F, grip, u, n, look, px) {
    let vx = u.y * n.z - u.z * n.y, vy = u.z * n.x - u.x * n.z, vz = u.x * n.y - u.y * n.x; const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    const nx = vy * u.z - vz * u.y, ny = vz * u.x - vx * u.z, nz = vx * u.y - vy * u.x, P = shape(look.mould || "round"), tc = LEN - HL / 2; let k = 0;
    const put = (x, y, z) => { TRI[k++] = x; TRI[k++] = y; TRI[k++] = z; }, per = y => Math.max(0.4, y - eye.y) / F;                     // metres in one picture unit, there
    const ex = grip.x + u.x * tc - eye.x, ey = grip.y + u.y * tc - eye.y, ez = grip.z + u.z * tc - eye.z, open = Math.min(1, Math.abs(nx * ex + ny * ey + nz * ez) / (Math.hypot(ex, ey, ez) || 1)), s = 1 / per(grip.y + u.y * tc);
    const beam = Math.max(px * 1.35, s * (0.0125 * open + 0.022 * (1 - open))) + px * 2.2;
    /* one band from a to b, w picture units wide, its ends half a pixel longer */
    const band = (ax, ay, az, bx, by, bz, w) => {
      const mx = (ax + bx) / 2 - eye.x, my = (ay + by) / 2 - eye.y, mz = (az + bz) / 2 - eye.z, ml = Math.hypot(mx, my, mz) || 1, wx = mx / ml, wy = my / ml, wz = mz / ml; let tx = bx - ax, ty = by - ay, tz = bz - az; const c = tx * wx + ty * wy + tz * wz; tx -= c * wx; ty -= c * wy; tz -= c * wz;
      let tl = Math.hypot(tx, ty, tz); if (tl < 1e-5) { tx = -wz * wx; ty = -wz * wy; tz = 1 - wz * wz; tl = Math.hypot(tx, ty, tz) || 1; } tx /= tl; ty /= tl; tz /= tl;
      const sx = ty * wz - tz * wy, sy = tz * wx - tx * wz, sz = tx * wy - ty * wx, ha = w / 2 * per(ay), hb = w / 2 * per(by), ea = Math.min(ha, 0.004), eb = Math.min(hb, 0.004);
      const q = (o, d, h, e) => put((o ? bx : ax) + sx * h * d + tx * e, (o ? by : ay) + sy * h * d + ty * e, (o ? bz : az) + sz * h * d + tz * e); q(0, -1, ha, -ea); q(0, 1, ha, -ea); q(1, -1, hb, eb); q(1, -1, hb, eb); q(0, 1, ha, -ea); q(1, 1, hb, eb); };
    const line = (t0, w0, t1, w1, w) => band(grip.x + u.x * t0 + vx * w0, grip.y + u.y * t0 + vy * w0, grip.z + u.z * t0 + vz * w0, grip.x + u.x * t1 + vx * w1, grip.y + u.y * t1 + vy * w1, grip.z + u.z * t1 + vz * w1, w);
    const gw = Math.max(px * 1.5, 0.033 / per(grip.y - u.y * 0.032)); line(-0.032, 0, -0.0146, 0, gw * 1.22 + px); line(-0.0146, 0, SHAFT + 0.007, 0, gw * 1.06 + px * 2);
    const j = Math.round(N * 0.385); for (const sd of [1, -1]) { const i = sd > 0 ? j : N - j, e0 = P[2 * i], e1 = P[2 * i + 1]; let a = SHAFT + 0.005, b = sd * 0.007; for (const t of [1 / 3, 2 / 3, 1]) { const r = 1 - t, c = r * r * (SHAFT + 0.005) + 2 * r * t * (SHAFT + 0.062) + t * t * e0, d = r * r * sd * 0.007 + 2 * r * t * sd * 0.016 + t * t * e1; line(a, b, c, d, beam * 1.15); a = c; b = d; } }
    for (let i = 0; i < N; i++) { const a = P[2 * i], w = P[2 * i + 1]; Q[3 * i] = grip.x + u.x * a + vx * w; Q[3 * i + 1] = grip.y + u.y * a + vy * w; Q[3 * i + 2] = grip.z + u.z * a + vz * w; } Q[3 * N] = Q[0]; Q[3 * N + 1] = Q[1]; Q[3 * N + 2] = Q[2];
    const cx = ex + eye.x, cy = ey + eye.y, cz = ez + eye.z;
    for (let i = 0; i < N; i++) { const o = 3 * i; put(cx, cy, cz); put(Q[o], Q[o + 1], Q[o + 2]); put(Q[o + 3], Q[o + 4], Q[o + 5]); band(Q[o], Q[o + 1], Q[o + 2], Q[o + 3], Q[o + 4], Q[o + 5], beam); }
    out.n = k / 3; return out;
  }
  root.RacketPaint = { draw, solid, LEN, HL, HW, shade };
})(window);
