/* SERVE WRIST (Ryan, Dec 21: "learn how a player's hands actually move ... a twist movement in an entire pronation, but model it smoothly").
   One path of the racket through a serve, as a full 3D orientation: u = from the hand to the racket's tip, n = the way the palm side of the strings faces.
   u is TRIANGULATED from two films of the same phase, one from behind (h, z) and one from the side (f, z):
     behind  youtube mfUsemACgsk 1.0-27.1 s, Zverev (1 video second is about 0.020 s of play: ESTIMATED from the falling ball, contact at 17.2)
     side    youtube WsQ0ghZg5FE 17.4-20.8 s, Federer (8x slow: ESTIMATED, contact at 19.42)
   and it agrees with Shelton and Nadal at 60 fps (RZqWsxd9WlY) to about 0.02 s. n: edge-on before contact, open at contact and edge-on again
   0.056 s after are SEEN from behind; in between it follows how a forearm turns: the palm faces his head, then the net, then outward, then back
   (pronation goes ONE way; the old Shelton and Nadal keys turned the strings the other way round). Amounts ESTIMATED.
   Local axes: h toward his hitting side, f toward the net, z up. Seconds from contact. Looks only: the grip point and the ball are untouched.
     ServeWrist.at(t) -> { u, n }       ServeWrist.pose(t, arm, mem, hold) -> { u, n }   arm = unit forearm (elbow to wrist), mem = an object kept for this serve, hold = the racket at rest (toss-arm.js) */
(function (root) {
  const KEYS = [
    [-0.290, [-0.55, 0.35, 0.76], [0.35, 0.93, -0.17]], [-0.250, [-0.72, 0.45, 0.50], [0.50, 0.86, -0.05]], [-0.210, [-0.80, 0.50, 0.15], [0.40, 0.85, -0.10]],
    [-0.175, [-0.78, 0.40, -0.45], [0.05, 0.85, 0.50]], [-0.145, [-0.30, 0.15, -0.94], [-0.45, 0.85, 0.27]], [-0.115, [0.20, -0.05, -0.97], [-0.80, 0.55, -0.20]],
    [-0.094, [0.33, -0.36, -0.87], [-0.90, 0.15, -0.40]], [-0.079, [0.34, -0.55, -0.76], [-0.93, 0.02, -0.42]], [-0.064, [0.25, -0.78, -0.57], [-0.95, -0.08, -0.30]], [-0.050, [0.10, -0.93, -0.35], [-0.99, -0.06, -0.12]],
    [-0.040, [-0.04, -0.98, -0.15], [-1.00, 0.04, 0.00]], [-0.028, [-0.25, -0.93, 0.18], [-0.90, 0.30, 0.30]], [-0.016, [-0.38, -0.66, 0.64], [-0.62, 0.65, 0.40]], [0.000, [-0.30, -0.02, 0.95], [0.00, 1.00, 0.02]],
    [0.010, [-0.20, 0.28, 0.94], [0.25, 0.94, -0.20]], [0.022, [-0.05, 0.56, 0.82], [0.48, 0.74, -0.48]], [0.036, [0.15, 0.78, 0.60], [0.70, 0.40, -0.60]], [0.050, [0.38, 0.85, 0.36], [0.80, 0.02, -0.60]],
    [0.063, [0.58, 0.80, 0.02], [0.66, -0.38, -0.62]], [0.078, [0.70, 0.60, -0.38], [0.42, -0.75, -0.50]], [0.096, [0.55, 0.42, -0.72], [0.32, -0.88, -0.28]], [0.125, [0.22, 0.24, -0.94], [0.34, -0.92, -0.14]],
    [0.170, [-0.25, 0.02, -0.97], [0.45, -0.88, -0.12]], [0.240, [-0.58, -0.14, -0.80], [0.52, -0.80, -0.24]], [0.360, [-0.70, -0.10, -0.70], [0.50, -0.70, -0.45]] ];
  const T0 = KEYS[0][0], T1 = KEYS[KEYS.length - 1][0], IN = 0.20, OUT = 0.28, BEND = 1.92, OUTWARD = 0.45;      // the path eases in before T0 and out after T1 (s); the racket is never folded further than this from the forearm (rad, ESTIMATED: 55 of grip and 55 of wrist)
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; }, along = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], square = (n, u) => unit(along(n, u, -dot(n, u)));
  /* orientation as a quaternion: rows u, n, u x n */
  const quat = (u, n) => { const c = cross(u, n), m = [u[0], n[0], c[0], u[1], n[1], c[1], u[2], n[2], c[2]], tr = m[0] + m[4] + m[8]; let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [(m[7] - m[5]) / s, s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s]; }
    else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[2] - m[6]) / s, (m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s]; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[3] - m[1]) / s, (m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4]; } return q; };
  const axes = q => { const l = Math.hypot(...q), [w, x, y, z] = q.map(v => v / l); return { u: [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], n: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)] }; };
  const near = (q, r) => (q[0] * r[0] + q[1] * r[1] + q[2] * r[2] + q[3] * r[3] < 0 ? q.map(v => -v) : q);
  const T = KEYS.map(k => k[0]), Q = []; KEYS.forEach((k, i) => { const u = unit(k[1]), q = quat(u, square(k[2], u)); Q.push(i ? near(q, Q[i - 1]) : q); });
  const S = Q.map((q, i) => q.map((v, c) => (i && i < Q.length - 1 ? ((Q[i + 1][c] - v) * (T[i] - T[i - 1]) / (T[i + 1] - T[i]) + (v - Q[i - 1][c]) * (T[i + 1] - T[i]) / (T[i] - T[i - 1])) / (T[i + 1] - T[i - 1]) : 0)));      // one speed on both sides of every key: no kinks
  function quatAt(t) { t = Math.max(T0, Math.min(T1, t)); let k = 0; while (k < T.length - 2 && t > T[k + 1]) k++; const h = T[k + 1] - T[k], x = (t - T[k]) / h, y = 1 - x; return Q[k].map((v, c) => v * (1 + 2 * x) * y * y + Q[k + 1][c] * (3 - 2 * x) * x * x + S[k][c] * h * x * y * y - S[k + 1][c] * h * x * x * y); }
  const at = t => axes(quatAt(t));
  /* outside the keys: the racket a little cocked up from the line of the forearm; the strings remember where they faced, so they never spin */
  const turn = (a, b, v) => { const c = dot(a, b), k = cross(a, b); if (c < -0.999) return v; const kv = cross(k, v), g = dot(k, v) / (1 + c); return [v[0] * c + kv[0] + k[0] * g, v[1] * c + kv[1] + k[1] * g, v[2] * c + kv[2] + k[2] * g]; };      // v carried along as a turns into b
  function loose(t, arm, mem, hold) {      // hold = { u, w, low }: the ball rests on the racket, held out like that, strings upright; edge: how low his hand hangs, the strings then look sideways; low: he still bounces the ball, the racket hangs past the outside of his front leg, edge down (Dec 31: it went through the shin)
    const hw = hold ? hold.w : 0, low = hold ? hold.low || 0 : 0, edge = hold && t < 0 ? hold.edge || 0 : 0, a0 = unit([arm[0] + OUTWARD * low, arm[1] + 0.12, arm[2] + 0.30]), aim = hw ? unit(along(a0, along(hold.u, a0, -1), hw)) : a0, side = Math.max(hw, low, edge), face = side ? along([0.35, 1, -0.1], along([-1, 0.15, 0], [0.35, 1, -0.1], -1), side) : [0.35, 1, -0.1], dt = mem.u && t >= mem.t && t - mem.t < 0.3 ? t - mem.t : -1; let u = aim, n;
    if (dt < 0) n = square(face, u); else { u = unit(along(mem.u, along(aim, mem.u, -1), 1 - Math.exp(-dt / 0.045))); n = square(turn(mem.u, u, mem.n), u);      // the wrist gives a little, so the racket follows the arm softly
      const w = along(face, u, -dot(face, u)), b = cross(u, n), a = Math.max(-5 * dt, Math.min(5 * dt, Math.atan2(dot(w, b), dot(w, n)) * Math.hypot(...w) * dt * 5)); n = along(n.map(v => v * Math.cos(a)), b, Math.sin(a)); }
    mem.u = u; mem.n = n; mem.t = t; return { u, n };
  }
  function pose(t, arm, mem, hold) {
    const w = t < 0 ? sm((t - T0 + IN) / IN) : 1 - sm((t - T1) / OUT), L = w < 1 ? loose(t, arm, mem, hold) : null; let o = L;
    if (!(w > 0 && w < 1)) mem.l = null;
    if (w > 0) { const k = quatAt(t); if (w === 1) o = axes(k); else { const l = near(quat(L.u, L.n), mem.l && t >= mem.ot && t - mem.ot < 0.1 ? mem.l : k); mem.l = l; /* one way round for the whole blend: near half a turn it would flip */ o = axes(k.map((v, c) => l[c] + (v - l[c]) * w)); } }
    const c = Math.max(-1, Math.min(1, dot(o.u, arm))), a = Math.acos(c); if (a > BEND - 0.35) { const lim = BEND - 0.35 + 0.35 * Math.tanh((a - BEND + 0.35) / 0.35), d = a - lim, ax = unit(cross(o.u, arm)), rot = v => along(along(v.map(e => e * Math.cos(d)), cross(ax, v), Math.sin(d)), ax, dot(ax, v) * (1 - Math.cos(d))); o = { u: rot(o.u), n: rot(o.n) }; }
    /* outside the hit itself no hand turns a racket faster than 45 rad/s (Auger-Aliassime's clip ends in mid-swing) */
    const dt = mem.ot == null ? -1 : t - mem.ot; if (t > 0.1 && dt > 0 && dt < 0.1) { const a = quat(mem.o.u, mem.o.n), b = near(quat(o.u, o.n), a), g = 2 * Math.acos(Math.min(1, Math.abs(a.reduce((q, v, i) => q + v * b[i], 0)))); if (g > 45 * dt) o = axes(a.map((v, i) => v + (b[i] - v) * 45 * dt / g)); }
    mem.o = o; mem.ot = t; return o;
  }
  root.ServeWrist = { at, pose, KEYS };
})(typeof window !== "undefined" ? window : globalThis);
