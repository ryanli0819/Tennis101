/* THE RACKET STAYS CLEAR OF HIM (Dec 31): between strokes the racket's path is a blend of two poses, and the straight way from one to the other can lead through his face, his thigh or his shin
   (measured with tools/body3d/racket-check.js: 5 to 12 cm deep for a few frames). Here the racket turns a little in his hand, round the grip, away from the part it would touch.
     RacketClear.fit(st, J, rk, H, t, k, hand)    st: an object kept for each player   J: his joints   rk: { g, u, n }, turned in place   t: seconds
                                                  k: 1 = between strokes, 0 = at the ball (the swing itself is never touched)   hand: "R" | "L", the racket's
   The turn follows softly (0.06 s, at most 6 rad/s) and is never more than 0.6 rad, so it eases in and out: where a swing really crosses a leg it only makes the crossing smaller.
   Body parts are round bars (radius in H, ESTIMATED from the drawn meshes). Nothing is allocated for a frame but a few small numbers. */
(function (root) {
  const LEN = 0.685, HL = 0.335, HW = 0.25, TC = LEN - HL / 2, A = HL / 2 + 0.006, B = HW / 2 + 0.006, NEAR = 0.010, FAR = 0.030, MAX = 0.6;
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const turn = (p, w) => { const a = Math.hypot(w.x, w.y, w.z); if (a < 1e-6) return p; const c = Math.cos(a), s = Math.sin(a) / a, d = dot(p, w) * (1 - c) / (a * a), q = cross(w, p); return { x: p.x * c + q.x * s + w.x * d, y: p.y * c + q.y * s + w.y * d, z: p.z * c + q.z * s + w.z * d }; };
  /* [from, to, start, end (share of the way), radius at the start, at the end] */
  const PARTS = [["chest", "headTop", 0.55, 0.84, 0.066, 0.066], ["pelvis", "chest", 0, 0.95, 0.078, 0.080], ["hipR", "kneeR", 0.1, 1, 0.052, 0.036], ["hipL", "kneeL", 0.1, 1, 0.052, 0.036], ["kneeR", "ankleR", 0, 1, 0.035, 0.024], ["kneeL", "ankleL", 0, 1, 0.035, 0.024],
    ["shoulderR", "elbowR", 0.1, 0.9, 0.032, 0.026], ["shoulderL", "elbowL", 0.1, 0.9, 0.032, 0.026],
    ["shoulderR", "shoulderL", 0.05, 0.95, 0.034, 0.034], ["_face", "_brim", 0, 1, 0.050, 0.030]], N = 5;      // over the shoulders; the face with the peak of a cap
  const WIDE = k => (k < 2 || k > 7 ? FAR : NEAR);      // his head and trunk are given more room: the turn starts sooner, so it is there in time
  /* the turn (a vector: axis x angle) that clears the parts for the racket turned by w already */
  function want(st, J, rk, H, w, first) {
    const g = rk.g, u = turn(rk.u, w), n0 = turn(rk.n, w), v0 = cross(n0, u), l = Math.hypot(v0.x, v0.y, v0.z) || 1, v = { x: v0.x / l, y: v0.y / l, z: v0.z / l }, n = cross(u, v), out = { x: 0, y: 0, z: 0 };
    PARTS.forEach(([p, q, s0, s1, r0, r1], k) => { const P = J[p] || st[p], Q = J[q] || st[q], GAP = WIDE(k); if (!P || !Q) return; let best = 0, by = null, near = 9, side = 0;
      for (let i = 0; i < N; i++) { const f = i / (N - 1), s = s0 + (s1 - s0) * f, r = (r0 + (r1 - r0) * f) * H, x = { x: P.x + (Q.x - P.x) * s - g.x, y: P.y + (Q.y - P.y) * s - g.y, z: P.z + (Q.z - P.z) * s - g.z }, a = dot(x, u), b = dot(x, v), h = dot(x, n);
        if (Math.abs(h) < near && a > 0.15 && a < LEN + r && Math.abs(b) < B + r) { near = Math.abs(h); side = h; }
        const e = (a - TC) / (A + r), hoop = Math.abs(e) < 1 ? (B + r) * Math.sqrt(1 - e * e) : -1, arms = a > 0.2 && a < 0.4 ? 0.0165 + (a - 0.2) * 0.37 + r : -1, beside = Math.max(hoop, arms) - Math.abs(b); if (beside <= 0) continue;      // how far sideways to go
        const sg = st.side[k] || (h < 0 ? -1 : 1), off = r + GAP - sg * h; if (off <= 0) continue;                                                                                                                          // and how far off the strings
        const d = Math.min(off, beside); if (d > best) { best = d; const flat = off <= beside, m = flat ? n : v, m1 = flat ? -sg : b < 0 ? 1 : -1, L = { x: u.x * a + v.x * b, y: u.y * a + v.y * b, z: u.z * a + v.z * b }, c = cross(L, { x: m.x * m1, y: m.y * m1, z: m.z * m1 }), z = d / Math.max(0.04, dot(L, L)); by = { x: c.x * z, y: c.y * z, z: c.z * z }; } }
      if (first) st.side[k] = near === 9 ? 0 : near > (r0 + GAP) * H ? Math.sign(side) : st.side[k] || Math.sign(side);      // he keeps to the side of the strings he was on
      if (by) { out.x += by.x; out.y += by.y; out.z += by.z; } });
    return out;
  }
  /* the middle of his face and the peak of his cap, from the trunk's own axes */
  function face(st, J, H) {
    const C = J.chest, P = J.pelvis, T = J.headTop, ax = J.shoulderR.x - J.shoulderL.x, ay = J.shoulderR.y - J.shoulderL.y, az = J.shoulderR.z - J.shoulderL.z, f = cross({ x: C.x - P.x, y: C.y - P.y, z: C.z - P.z }, { x: ax, y: ay, z: az }), l = Math.hypot(f.x, f.y, f.z) || 1, a = st._face || (st._face = {}), b = st._brim || (st._brim = {});
    a.x = C.x + (T.x - C.x) * 0.72 + f.x / l * 0.02 * H; a.y = C.y + (T.y - C.y) * 0.72 + f.y / l * 0.02 * H; a.z = C.z + (T.z - C.z) * 0.72 + f.z / l * 0.02 * H; b.x = a.x + f.x / l * 0.07 * H; b.y = a.y + f.y / l * 0.07 * H; b.z = a.z + f.z / l * 0.07 * H;
  }
  function fit(st, J, rk, H, t, k = 1) {
    if (!st.w) { st.w = { x: 0, y: 0, z: 0 }; st.side = []; st.t = -9; } const dt = t - st.t, fresh = !(dt >= 0 && dt < 0.25); st.t = t; if (fresh) st.side.length = 0;
    face(st, J, H); let w = { x: 0, y: 0, z: 0 }; if (k > 0) for (let i = 0; i < 4; i++) { const d = want(st, J, rk, H, w, !i); w = { x: w.x + d.x, y: w.y + d.y, z: w.z + d.z }; const a = Math.hypot(w.x, w.y, w.z), c = a > MAX ? MAX / a : 1; w.x *= c; w.y *= c; w.z *= c; }
    const e = fresh ? 1 : 1 - Math.exp(-dt / 0.06), d = { x: (w.x * k - st.w.x) * e, y: (w.y * k - st.w.y) * e, z: (w.z * k - st.w.z) * e }, a = Math.hypot(d.x, d.y, d.z), c = !fresh && a > 6 * dt ? 6 * dt / a : 1; st.w.x += d.x * c; st.w.y += d.y * c; st.w.z += d.z * c;
    rk.u = turn(rk.u, st.w); rk.n = turn(rk.n, st.w); return st.w;
  }
  /* the wrist, the hand (and the racket in it) moved by v, the elbow after them on its own bones */
  function reach(J, q, v, rk) {
    const S = J["shoulder" + q], E = J["elbow" + q], W = J["wrist" + q], h = J["hand" + q], d = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), at = (p, a, m) => ({ x: p.x + a.x * m, y: p.y + a.y * m, z: p.z + a.z * m }), len = a => Math.hypot(a.x, a.y, a.z), a = d(E, S), L1 = len(a), L2 = len(d(W, E)), w = d(at(W, v, 1), S), l = len(w) || 1e-6, n = { x: w.x / l, y: w.y / l, z: w.z / l };
    const D = Math.max(Math.abs(L1 - L2) * 1.002 + 1e-4, Math.min((L1 + L2) * 0.998, l)), c = (L1 * L1 - L2 * L2 + D * D) / (2 * D), s = Math.sqrt(Math.max(0, L1 * L1 - c * c)), k = dot(a, n), p = at(a, n, -k), m = len(p); if (m < 1e-5) return;
    const W1 = at(S, n, D), go = d(W1, W); J["elbow" + q] = at(at(S, n, c), p, s / m); J["wrist" + q] = W1; J["hand" + q] = at(h, go, 1); if (rk) rk.g = at(rk.g, go, 1);
  }
  root.RacketClear = { fit, turn, reach };
})(typeof window !== "undefined" ? window : globalThis);
