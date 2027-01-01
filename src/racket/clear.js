/* THE RACKET STAYS CLEAR OF HIM (Dec 31): between strokes the racket's path is a blend of two poses, and the straight way from one to the other can lead through his face, his thigh or his shin
   (measured with tools/body3d/racket-check.js: 5 to 12 cm deep for a few frames). Here the racket turns a little in his hand, round the grip, away from the part it would touch.
     RacketClear.fit(st, J, rk, H, t, k, hand)    st: an object kept for each player   J: his joints   rk: { g, u, n }, turned in place   t: seconds
                                                  k: 1 = between strokes, 0 = at the ball (the swing itself is never touched)   hand: "R" | "L", the racket's
   The turn follows softly (0.045 s, at most 8 rad/s) and is never more than 0.6 rad, so it eases in and out: where a swing really crosses a leg it only makes the crossing smaller.
   Body parts are round bars (radius in H, ESTIMATED from the drawn meshes). Nothing is allocated for a frame but a few small numbers. */
(function (root) {
  const LEN = 0.685, HL = 0.335, HW = 0.25, TC = LEN - HL / 2, A = HL / 2 + 0.006, B = HW / 2 + 0.006, NEAR = 0.010, FAR = 0.030, MAX = 0.6;
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const turn = (p, w) => { const a = Math.hypot(w.x, w.y, w.z); if (a < 1e-6) return p; const c = Math.cos(a), s = Math.sin(a) / a, d = dot(p, w) * (1 - c) / (a * a), q = cross(w, p); return { x: p.x * c + q.x * s + w.x * d, y: p.y * c + q.y * s + w.y * d, z: p.z * c + q.z * s + w.z * d }; };
  const A0 = A, B0 = B;
  /* [from, to, start, end (share of the way), radius at the start, at the end] */
  const PARTS = [["chest", "headTop", 0.55, 0.84, 0.066, 0.066], ["pelvis", "chest", 0, 0.95, 0.078, 0.080], ["hipR", "kneeR", 0.1, 1, 0.052, 0.036], ["hipL", "kneeL", 0.1, 1, 0.052, 0.036], ["kneeR", "ankleR", 0, 1, 0.035, 0.024], ["kneeL", "ankleL", 0, 1, 0.035, 0.024],
    ["shoulderR", "elbowR", 0.1, 0.9, 0.032, 0.026], ["shoulderL", "elbowL", 0.1, 0.9, 0.032, 0.026],
    ["shoulderR", "shoulderL", 0.05, 0.95, 0.034, 0.034], ["_face", "_brim", 0, 1, 0.050, 0.030]], N = 5;      // over the shoulders; the face with the peak of a cap
  const WIDE = k => (k < 2 || k > 7 ? FAR : NEAR);      // his head and trunk are given more room: the turn starts sooner, so it is there in time
  /* the turn (a vector: axis x angle) that clears the parts for the racket turned by w already */
  function want(st, J, rk, H, w, first) {
    const g = rk.g, u = turn(rk.u, w), n0 = turn(rk.n, w), v0 = cross(n0, u), l = Math.hypot(v0.x, v0.y, v0.z) || 1, v = { x: v0.x / l, y: v0.y / l, z: v0.z / l }, n = cross(u, v), out = { x: 0, y: 0, z: 0 }, over = st.over && dot(u, st._f) < -0.15;      // over: the racket points back over his shoulder after a stroke: it comes up over the shoulder and the arm, never down through them
    PARTS.forEach(([p, q, s0, s1, r0, r1], k) => { const P = J[p] || st[p], Q = J[q] || st[q], GAP = over && k === 8 ? 0.055 : WIDE(k); if (!P || !Q) return; let best = 0, by = null, near = 9, side = 0;
      for (let i = 0; i < N; i++) { const f = i / (N - 1), s = s0 + (s1 - s0) * f, r = (r0 + (r1 - r0) * f) * H, x = { x: P.x + (Q.x - P.x) * s - g.x, y: P.y + (Q.y - P.y) * s - g.y, z: P.z + (Q.z - P.z) * s - g.z }, a = dot(x, u), b = dot(x, v), h = dot(x, n);
        if (Math.abs(h) < near && a > 0.15 && a < LEN + r && Math.abs(b) < B + r) { near = Math.abs(h); side = h; }
        const e = (a - TC) / (A + r), hoop = Math.abs(e) < 1 ? (B + r) * Math.sqrt(1 - e * e) : -1, arms = a > 0.2 && a < 0.4 ? 0.0165 + (a - 0.2) * 0.37 + r : -1, wide = Math.max(hoop, arms), up = over && k > 5 && k < 9; let beside = wide - Math.abs(b); if (beside <= 0) continue;      // how far sideways to go
        if (up) beside = wide + b * Math.sign(v.z || 1);
        const sg = up ? -Math.sign(n.z || 1) : st.side[k] || (h < 0 ? -1 : 1), off = r + GAP - sg * h; if (off <= 0) continue;                                                                                                                          // and how far off the strings
        const d = Math.min(off, beside); if (d > best) { best = d; const flat = off <= beside, m = flat ? n : v, m1 = flat ? -sg : up ? Math.sign(v.z || 1) : b < 0 ? 1 : -1, L = { x: u.x * a + v.x * b, y: u.y * a + v.y * b, z: u.z * a + v.z * b }, c = cross(L, { x: m.x * m1, y: m.y * m1, z: m.z * m1 }), z = d / Math.max(0.04, dot(L, L)); by = { x: c.x * z, y: c.y * z, z: c.z * z }; } }
      if (first) st.side[k] = near === 9 ? 0 : near > (r0 + GAP) * H ? Math.sign(side) : st.side[k] || Math.sign(side);      // he keeps to the side of the strings he was on
      if (by) { out.x += by.x; out.y += by.y; out.z += by.z; } });
    return out;
  }
  /* the middle of his face and the peak of his cap, from the trunk's own axes */
  function face(st, J, H) {
    const C = J.chest, P = J.pelvis, T = J.headTop, ax = J.shoulderR.x - J.shoulderL.x, ay = J.shoulderR.y - J.shoulderL.y, az = J.shoulderR.z - J.shoulderL.z, f = cross({ x: C.x - P.x, y: C.y - P.y, z: C.z - P.z }, { x: ax, y: ay, z: az }), l = Math.hypot(f.x, f.y, f.z) || 1, F = st._f || (st._f = {}), a = st._face || (st._face = {}), b = st._brim || (st._brim = {});
    F.x = f.x / l; F.y = f.y / l; F.z = f.z / l; a.x = C.x + (T.x - C.x) * 0.72 + f.x / l * 0.02 * H; a.y = C.y + (T.y - C.y) * 0.72 + f.y / l * 0.02 * H; a.z = C.z + (T.z - C.z) * 0.72 + f.z / l * 0.02 * H; b.x = a.x + f.x / l * 0.07 * H; b.y = a.y + f.y / l * 0.07 * H; b.z = a.z + f.z / l * 0.07 * H;
  }
  function fit(st, J, rk, H, t, k = 1, over = false) {
    st.over = over;
    if (!st.w) { st.w = { x: 0, y: 0, z: 0 }; st.side = []; st.t = -9; } const dt = t - st.t, fresh = !(dt >= 0 && dt < 0.25); st.t = t; if (fresh) st.side.length = 0;
    face(st, J, H); let w = { x: 0, y: 0, z: 0 }; if (k > 0) for (let i = 0; i < 4; i++) { const d = want(st, J, rk, H, w, !i); w = { x: w.x + d.x, y: w.y + d.y, z: w.z + d.z }; const a = Math.hypot(w.x, w.y, w.z), c = a > MAX ? MAX / a : 1; w.x *= c; w.y *= c; w.z *= c; }
    const q = over && dot(rk.u, st._f) < -0.15 ? 14 : 8, e = fresh ? 1 : 1 - Math.exp(-dt / (q > 8 ? 0.03 : 0.045)), d = { x: (w.x * k - st.w.x) * e, y: (w.y * k - st.w.y) * e, z: (w.z * k - st.w.z) * e }, a = Math.hypot(d.x, d.y, d.z), c = !fresh && a > q * dt ? q * dt / a : 1; st.w.x += d.x * c; st.w.y += d.y * c; st.w.z += d.z * c;
    rk.u = turn(rk.u, st.w); rk.n = turn(rk.n, st.w); return st.w;
  }
  /* THE RACKET ROLLS IN HIS HAND, IT NEVER SNAPS (Jan 1, 2027: at the hand-over between two poses the strings, and the hand on them, turned up to 88 deg in one frame): round its own shaft it turns
     no faster than `rate` (rad/s). The shaft itself goes where the pose puts it. st: an object kept for each player, t: seconds */
  function roll(st, rk, t, rate) {
    const o = st.roll || (st.roll = { u: null, n: null, t: -9 }), dt = t - o.t, u = rk.u; let n = rk.n;
    if (o.u && dt >= 0 && dt < 0.25) { const ax = cross(o.u, u), co = dot(o.u, u); let c = o.n; if (co > -0.99) { const v = cross(ax, c), g = dot(ax, c) / (1 + co); c = { x: c.x * co + v.x + ax.x * g, y: c.y * co + v.y + ax.y * g, z: c.z * co + v.z + ax.z * g }; }      // the strings carried along with the shaft
      const q = cross(u, c), a = Math.atan2(dot(q, n), dot(c, n)), m = rate * dt; if (Math.abs(a) > m) { const k = a < 0 ? -m : m, cs = Math.cos(k), sn = Math.sin(k); n = { x: c.x * cs + q.x * sn, y: c.y * cs + q.y * sn, z: c.z * cs + q.z * sn }; const d = dot(n, u), l = Math.hypot(n.x - u.x * d, n.y - u.y * d, n.z - u.z * d) || 1; n = { x: (n.x - u.x * d) / l, y: (n.y - u.y * d) / l, z: (n.z - u.z * d) / l }; } }
    o.u = { x: u.x, y: u.y, z: u.z }; o.n = { x: n.x, y: n.y, z: n.z }; o.t = t; rk.n = n; return n;
  }
  /* the wrist, the hand (and the racket in it) moved by v, the elbow after them on its own bones */
  function reach(J, q, v, rk) {
    const S = J["shoulder" + q], E = J["elbow" + q], W = J["wrist" + q], h = J["hand" + q], d = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), at = (p, a, m) => ({ x: p.x + a.x * m, y: p.y + a.y * m, z: p.z + a.z * m }), len = a => Math.hypot(a.x, a.y, a.z), a = d(E, S), L1 = len(a), L2 = len(d(W, E)), w = d(at(W, v, 1), S), l = len(w) || 1e-6, n = { x: w.x / l, y: w.y / l, z: w.z / l };
    const D = Math.max(Math.abs(L1 - L2) * 1.002 + 1e-4, Math.min((L1 + L2) * 0.998, l)), c = (L1 * L1 - L2 * L2 + D * D) / (2 * D), s = Math.sqrt(Math.max(0, L1 * L1 - c * c)), k = dot(a, n), p = at(a, n, -k), m = len(p); if (m < 1e-5) return;
    const W1 = at(S, n, D), go = d(W1, W); J["elbow" + q] = at(at(S, n, c), p, s / m); J["wrist" + q] = W1; J["hand" + q] = at(h, go, 1); if (rk) rk.g = at(rk.g, go, 1);
  }
  /* THE FREE ARM GIVES WAY: when his other hand does not hold the racket, its forearm, wrist, palm and fingers keep off the strings. They leave to the side they are on, or, from the shaft, to the side of their own shoulder. q: "R" | "L", the free arm; held: it holds the racket (then the way back to it eases out) */
  const ARM = [[0.25, 0.028], [0.55, 0.026], [1, 0.019], [1.5, 0.024], [2, 0.016]];      // points from the elbow on: 1 = the wrist, 2 = the finger tips; radius in H (ESTIMATED from the drawn meshes)
  function free(st, J, rk, q, H, t, held) {
    const f = st.free || (st.free = { v: { x: 0, y: 0, z: 0 }, side: 0, t: -9 }), dt = t - f.t, fresh = !(dt >= 0 && dt < 0.25), S = J["shoulder" + q], E = J["elbow" + q], W = J["wrist" + q], h = J["hand" + q], g = rk.g, u = rk.u, v = cross(rk.n, u), l = Math.hypot(v.x, v.y, v.z) || 1; v.x /= l; v.y /= l; v.z /= l; const n = cross(u, v), out = { x: 0, y: 0, z: 0 }; f.t = t;
    if (fresh || held) f.side = 0; if (!held) for (let it = 0; it < 3; it++) { let best = 0, by = 0, along = n, near = false;
      for (const [s, r0] of ARM) { const r = r0 * H, k = Math.min(1, s), A = s <= 1 ? E : W, B = s <= 1 ? W : h, m = s <= 1 ? s : (s - 1) * 1.9, x = { x: A.x + (B.x - A.x) * m + out.x * k - g.x, y: A.y + (B.y - A.y) * m + out.y * k - g.y, z: A.z + (B.z - A.z) * m + out.z * k - g.z }, a = dot(x, u), b = dot(x, v), c = dot(x, n);
        const e = (a - TC) / (A0 + r), hoop = Math.abs(e) < 1 ? (B0 + r) * Math.sqrt(1 - e * e) : -1, arms = a > 0.05 && a < 0.4 ? 0.0165 + Math.max(0, a - 0.2) * 0.37 + r : -1, beside = Math.max(hoop, arms) - Math.abs(b); if (Math.abs(c) < r + 0.05 && beside > 0) near = true; if (beside <= 0) continue;
        if (!f.side) { const sh = (S.x - g.x) * n.x + (S.y - g.y) * n.y + (S.z - g.z) * n.z; f.side = Math.abs(c) > r ? Math.sign(c) : Math.sign(sh) || 1; }
        const off = r + 0.014 - f.side * c; if (off <= 0) continue; const d = Math.min(off, beside) / Math.max(0.4, k); if (d > best) { best = d; along = off <= beside ? n : v; by = off <= beside ? f.side : b < 0 ? -1 : 1; } }
      if (!it && !near) f.side = 0; if (!best) break; out.x += along.x * by * best; out.y += along.y * by * best; out.z += along.z * by * best; }
    const a0 = Math.hypot(out.x, out.y, out.z), cap = a0 > 0.16 ? 0.16 / a0 : 1, e = fresh ? 1 : 1 - Math.exp(-dt / 0.022), d = { x: (out.x * cap - f.v.x) * e, y: (out.y * cap - f.v.y) * e, z: (out.z * cap - f.v.z) * e }, a = Math.hypot(d.x, d.y, d.z), c = !fresh && a > 7 * dt ? 7 * dt / a : 1; f.v.x += d.x * c; f.v.y += d.y * c; f.v.z += d.z * c;
    /* only as far as a shoulder and an elbow go (human-limits.js: upper arm 60 behind the chest, elbow 145) */
    if (Math.hypot(f.v.x, f.v.y, f.v.z) > 5e-4) for (let m = 1; m > 0.1; m *= 0.6) { reach(J, q, { x: f.v.x * m, y: f.v.y * m, z: f.v.z * m }); const e1 = J["elbow" + q], w1 = J["wrist" + q], a1 = { x: e1.x - S.x, y: e1.y - S.y, z: e1.z - S.z }, b1 = { x: w1.x - e1.x, y: w1.y - e1.y, z: w1.z - e1.z }, l1 = Math.hypot(a1.x, a1.y, a1.z), l2 = Math.hypot(b1.x, b1.y, b1.z); if (-dot(a1, st._f) < 0.84 * l1 && dot(a1, b1) > -0.8 * l1 * l2) break; J["elbow" + q] = E; J["wrist" + q] = W; J["hand" + q] = h; }
  }
  root.RacketClear = { roll, fit, turn, reach, free };
})(typeof window !== "undefined" ? window : globalThis);
