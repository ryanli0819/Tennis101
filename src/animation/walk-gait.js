/* WALK GAIT: the steps of the walk-in, the towel break and everybody who stands about (src/walkon, src/court/towel.js). It makes the feet, the pace
   and the hips; src/animation/walk-style.js puts his own body on them. The match runs on src/animation/run-cycle.js, not on this.

   Rebuilt on Dec 30 (Ryan: "the walking movements isn't fluid ... simulate how the players actually walk"). Before, the hips were lowered until both feet
   could be reached, so both knees stayed bent through the whole step and he sneaked. Now it goes the way a leg works:
     1  THE PLAN. Where his body will be at any later moment is known (soft start, steady walk, soft stop, a turn), so every step is put down where the
        hip will pass over it. Starting, the short last step, the foot that closes up beside it and stepping round on the spot all follow from that rule.
     2  THE FOOT. Down on the heel, flat, heel up, off the toes, rolling round the heel and then round the ball. Where it stands never moves.
     3  THE HIPS ride over the standing leg: high in the middle of the step, low with both feet down, and never higher than a nearly straight leg reaches.

   SOURCED step and pace: Oberg T, Karsznia A, Oberg K. J Rehabil Res Dev 1993;30(2):210-223, men 20-29: normal 61.6 cm at 1.98 steps/s, fast 71.2 cm at
     2.34 steps/s. A pro's own step and pace (walk-style.js) replace the normal one. Hof AL, Gait Posture 1996;4:222-223: a step scales with height, the pace
     with 1 / sqrt(height). GAME-DESIGN: 1.80 m is the height those numbers are read at.
   SOURCED angles: Winter DA, Biomechanics and Motor Control of Human Movement (4th ed. 2009) and Perry J, Burnfield JM, Gait Analysis (2nd ed. 2010): on the
     ground 60 % of the stride; knee near straight at the heel strike, 15-20 deg just after, near straight again before the other foot lands, 35-40 as the
     toes leave, about 60 in the air; hip about 20-30 forward to 10-15 back; ankle about 10 up, 20 down; pelvis turns 5 and drops 4 deg to each side.
   ESTIMATED: the numbers of FOOT, SWING and hipsAt() below. They were fitted so that legs of our bodies' lengths, bent by these feet and hips, give those
     curves (tests/walk.jsc.js measures it).

   st = make(); then seed() = he is already walking, or stand() = he stands; then advance() once a frame. Seconds, metres, radians; a heading is 0 = +y,
   counted to the left. After advance(): st.x, st.y his place, st.hx, st.hy the way he walks, st.yaw where his hips face, st.L and st.R the two ankles
   { x, y, z, pitch (+ = toes up), yaw }, st.f the stride (0 = the left heel lands, 0.5 = the right), st.k how fast against his own pace 0..1, st.e how
   much he is stepping at all 0..1. No new objects in the frame loop. */
(function (root) {
  const H_REF = 1.80;                                    // GAME-DESIGN ruler for Hof 1996
  const STEP_N = 0.616, FREQ_N = 1.98, STEP_F = 0.712, FREQ_F = 2.34;      // SOURCED Oberg 1993: metres, steps per second
  const STANCE = 0.60, DEG = Math.PI / 180, TAU = Math.PI * 2;             // SOURCED Perry: on the ground 60 % of the stride
  const ROT = 5 * DEG, OBL = 4 * DEG, SAG = 2 * DEG;                       // SOURCED Perry ch. 7: the pelvis turns, drops, tips
  const SPRITE_W = 0.30;                                 // same width as SpriteRig / drawPlayer (w = h x 0.30 x build)
  /* the body's own lengths, shares of his height, as in body3d.js: thigh, shank, ankle above the sole, heel and ball behind and in front of the ankle, half the hips */
  const BODY = { L1: 0.2455, L2: 0.246, AZ: 0.045, HEEL: 0.028, BALL: 0.074, HIP: 0.052 };
  const { L1, L2, AZ, HEEL, BALL, HIP } = BODY;
  const LAT = 0.040, LAT_STILL = 0.060;                  // ESTIMATED half the distance between the feet, share of height: walking 14-15 cm apart, standing hip-wide
  const TOE_STILL = 5 * DEG;                             // standing, the toes turn out a little more
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const mid5 = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));                                                       // starts and stops without a jerk

  /* a curve through points [u, value], no overshoot (Fritsch-Carlson); the slope at the start is 0, at the end `end` */
  function curve(pts, end = 0) {
    const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), h = [], d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], c = h[i] + 2 * h[i - 1]; m[i] = (a + c) / (a / d[i - 1] + c / d[i]); }
    m[n - 1] = end;
    return u => { if (u <= x[0]) return y[0]; if (u >= x[n - 1]) return y[n - 1]; let i = 0; while (u > x[i + 1]) i++; const t = (u - x[i]) / h[i], q = t * t, c = q * t;
      return (2 * c - 3 * q + 1) * y[i] + (c - 2 * q + t) * h[i] * m[i] + (3 * q - 2 * c) * y[i + 1] + (c - q) * h[i] * m[i + 1]; };
  }
  /* THE FOOT on the ground. RISE: the heel coming up, 0..1 of its last angle, over the last 27 % of the stride. ROLL: from the heel strike to flat, 9 % of the stride */
  const RISE_T = 0.27, ROLL_T = 0.09, rise = s => { const u = clamp(s, 0, 1); return u * u * u * (1.58 - 1.26 * u + 0.68 * u * u); }, RISE_END = 3.1;      // fastest as the toes leave; RISE_END is its slope there
  const TIP_T = 0.08, TIP_F = 0.014, TIP_Z = 0.004;                        // the last 8 % of the stride before it leaves: from the ball onto the tips of the toes, which takes the ankle on and up (shares of his height)
  /* THE FOOT in the air, u = 0..1. GO: how much of the way it has gone (it leaves slowly and is fastest late). LIFT: its height. PITCH: from heel-up over level to toes-up */
  const GO = curve([[0, 0], [0.125, 0.072], [0.25, 0.180], [0.375, 0.302], [0.5, 0.440], [0.625, 0.598], [0.75, 0.763], [0.875, 0.909], [1, 1]], 0.32);
  const LIFT = curve([[0, 0], [0.24, 0.043], [0.5, 0.030], [0.76, 0.003], [0.92, 0.0022], [1, 0]]);
  const PITCH = curve([[0, -1], [0.12, -0.98], [0.36, -0.80], [0.5, -0.55], [0.625, -0.28], [0.75, 0], [1, 0]]), UP = curve([[0, 0], [0.70, 0], [0.92, 1], [1, 1]]);

  const foot = () => ({ X: 0, Y: 0, a: 0, t0: -9, q0: 0, T: 1,          // where it stands (the point under the ankle), its heading, when and how steeply the heel landed, the stride it belongs to
    out: 0, lift: Infinity, from: 0, off: 0,                              // out: in the air; lift: when it leaves; from: when its heel starts to rise; off: its angle as it leaves
    X0: 0, Y0: 0, a0: 0, z0: 0, X1: 0, Y1: 0, a1: 0, q1: 0, vx: 0, vy: 0, vz: 0, vq: 0, tl: 0, td: 0, m: 1,      // this step: from, to, its speed as it leaves, when, how big (1 = a whole step)
    x: 0, y: 0, z: 0, pitch: 0, yaw: 0, tip: 0 });
  function make() {
    return { x: 0, y: 0, hx: 0, hy: 1, dist: 0, phase: 0, frac: 0, f: 0, k: 0, e: 0, ve: 0, t: 0, h: 0, mode: "", style: null, sk: 1, ck: 1, stride: 0, cadence: 0, speed: 0, speedUsed: 0, cadenceUsed: 0, acc: 0, fw: 0,
      L: foot(), R: foot(), yaw: 0, face: null, live: 0, on: 0, next: "L", tn: 0, Ts: 0.5, f0: 0.25, tf: 0, fT: 1, slip: 0, id: 0, w1: 0, toe: 7 * DEG,
      p: { x: 0, y: 0, dx: 0, dy: 1, D: 0, v0: 0, v: 0, t0: 0, Ta: 0, Tc: 0, Td: 0, gx: 0, gy: 0, R: null }, w: { a: 0, b: 0, t0: -9, T: 1, v: 0, own: 1 },      // the plan of his path and of his turn
      lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, lHold: 0, rHold: 0, alongL: 0, alongR: 0, armL: 0, armR: 0, rot: 0, obl: 0, sag: 0, bob: 0, hop: 0, hopAmp: 0 };
  }
  function bind(st, H, mode) {
    if (!(H > 0)) throw new Error("WalkGait: height must be a positive number of metres");
    const m = mode === "fast" ? "fast" : "normal", s = st.style; if (st.h === H && st.mode === m && st.stride > 0 && st._s === s) return;
    const g = H / H_REF, own = s && s.step > 0 ? s.step * H : STEP_N * g * st.sk, pace = s && s.cadence > 0 ? s.cadence / 60 : FREQ_N * st.ck / Math.sqrt(g);
    st.h = H; st.mode = m; st._s = s; st.stride = 2 * (m === "fast" ? STEP_F * g * st.sk : own); st.cadence = (m === "fast" ? FREQ_F * st.ck / Math.sqrt(g) : pace) / 2; st.speed = st.stride * st.cadence; st.toe = (s && s.toeOutDeg != null ? s.toeOutDeg : 7) * DEG;
  }

  /* ---------- the plan: where he is, how fast, and where his hips face, at any time t ---------- */
  const area = u => { u = clamp(u, 0, 1); return u * u * u - u * u * u * u / 2; };        // the way gone while the speed eases from 0 to 1
  function along(p, t) {                                                                    // metres from the start of the plan
    const u = t - p.t0; if (p.R) return p.R.s(u); if (u <= 0) return p.v0 * u;                                          // before it began he walked as fast as he does at its start
    let s = p.v0 * Math.min(u, p.Ta) + (p.v - p.v0) * p.Ta * area(u / (p.Ta || 1)); if (u <= p.Ta) return s; s += p.v * Math.min(u - p.Ta, p.Tc);
    return u <= p.Ta + p.Tc ? s : s + p.v * (Math.min(u - p.Ta - p.Tc, p.Td) - p.Td * area((u - p.Ta - p.Tc) / (p.Td || 1)));
  }
  function pace(p, t) { const u = t - p.t0; if (p.R) return p.R.v(u); if (u < p.Ta) return p.v0 + (p.v - p.v0) * ease(u / p.Ta); return u <= p.Ta + p.Tc ? p.v : p.v * (1 - ease((u - p.Ta - p.Tc) / (p.Td || 1))); }
  const here = { x: 0, y: 0 };                                                              // on(p, s): the point s metres along the plan
  function on(p, s) { if (p.R) return p.R.at(s, here); here.x = p.x + p.dx * s; here.y = p.y + p.dy * s; return here; }
  function plan(st, gx, gy) {
    const p = st.p, x = st.x, y = st.y, D = Math.hypot(gx - x, gy - y), s0 = along(p, st.t), v0 = st.live ? pace(p, st.t) : 0, ex = D > 0.05 ? (gx - x) / D : p.dx, ey = D > 0.05 ? (gy - y) / D : p.dy, more = D - (p.D - s0);
    /* the goal moved a little while he is on his way: the same walk, bent to it, a moment longer or shorter */
    if (!p.R && v0 > 0.3 * st.speed && ex * p.dx + ey * p.dy > 0.8 && p.v > 0 && (Math.abs(more) < 0.01 || st.t < p.t0 + p.Ta + p.Tc && more > -p.Tc * p.v)) { if (Math.abs(more) >= 0.01) p.Tc += more / p.v; p.gx = gx; p.gy = gy; p.dx = st.hx = ex; p.dy = st.hy = ey; p.x = x - ex * s0; p.y = y - ey * s0; p.D = s0 + D; return; }
    p.R = null; p.gx = gx; p.gy = gy; p.x = x; p.y = y; p.t0 = st.t; p.D = D;
    if (D < 0.004) { p.D = 0; p.v0 = p.v = p.Ta = p.Tc = p.Td = 0; return; }
    p.dx = (gx - x) / D; p.dy = (gy - y) / D; const same = p.dx * st.hx + p.dy * st.hy; p.v0 = v0 * clamp(same, 0, 1); st.hx = p.dx; st.hy = p.dy;
    const Ts = 0.5 / st.cadence; let v = st.speed; p.Ta = 1.9 * Ts * Math.abs(1 - p.v0 / v); p.Td = 2 * Ts;                                      // he is at his pace after two steps, and needs two to stop
    if (p.Ta * (p.v0 + v) / 2 + v * p.Td / 2 > D) { v = (2 * D - p.Ta * p.v0) / (p.Ta + p.Td); if (v < p.v0) { v = p.v0; p.Ta = 0; p.Td = 2 * D / v; } }     // a short way: he never gets to his full pace
    if (v0 < 0.1) p.t0 += 0.42 * Math.max(0, Math.abs(wrap(Math.atan2(-p.dx, p.dy) - st.yaw)) - 0.7);      // from standing, the other way: he turns first, then he goes
    p.v = v; p.Tc = Math.max(0, (D - p.Ta * (p.v0 + v) / 2 - v * p.Td / 2) / v);
  }
  const yawAt = (st, t) => { const w = st.w; if (st.p.R && !w.own) return st.p.R.a(along(st.p, t)); const u = clamp((t - w.t0) / w.T, 0, 1); return w.a + w.b * round(u) + w.v * w.T * u * (1 - u) * (1 - u) * (1 - u); };
  const round = u => (u < 0.3 ? 0.3 * area(u / 0.3) : u < 0.7 ? u - 0.15 : 0.7 - 0.3 * area((1 - u) / 0.3)) / 0.7;                          // a turn: soft start, even, soft end
  function turnTo(st, a) {                                                                  // a new heading for the hips, from where they are and as fast as they turn now
    const w = st.w, t = st.t, now = yawAt(st, t), v = (yawAt(st, t + 0.01) - yawAt(st, t - 0.01)) / 0.02, d = wrap(a - now); w.own = 1; w.to = a; w.a = now; w.b = d; w.t0 = t; w.v = v; w.T = 0.40 + 0.48 * Math.abs(d);      // ESTIMATED: half a turn in 1.9 s, four steps
  }

  /* A WAY WITH BENDS. route(R, H, mode, style): R.pts = points { x, y } a few centimetres apart. It works out once how far, which way and how fast he is at every point: his own pace, slower
     where it bends (ESTIMATED: no more than 1.1 m/s2 to the side), a soft stop at the end. R.time(i): seconds from the start to point i, so a scene can let him pass a point at the moment it needs */
  const ruler = make();
  function route(R, H, mode, style) {
    ruler.style = style || null; ruler.h = 0; bind(ruler, H, mode); if (R.T && R.pace === ruler.speed) return R; const P = R.pts, n = P.length, S = R.S = new Float64Array(n), A = R.A = new Float64Array(n), V = R.V = new Float64Array(n), T = R.T = new Float64Array(n), v = R.pace = ruler.speed, Td = 1 / ruler.cadence;
    for (let i = 1; i < n; i++) { S[i] = S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); const a = Math.atan2(P[i - 1].x - P[i].x, P[i].y - P[i - 1].y); A[i] = i > 1 ? A[i - 1] + (S[i] - S[i - 1] > 1e-4 ? wrap(a - A[i - 1]) : 0) : a; } A[0] = A[1]; const all = R.all = S[n - 1];
    for (let k = 0; k < 3; k++) { const B = A.slice(); for (let i = 0; i < n; i++) { let q = 0, m = 0; for (let j = i; j >= 0 && S[i] - S[j] < 0.16; j--) { q += B[j]; m++; } for (let j = i + 1; j < n && S[j] - S[i] < 0.16; j++) { q += B[j]; m++; } A[i] = q / m; } }      // his hips turn softly into a bend
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), c = Math.abs(A[b] - A[a]) / Math.max(0.01, S[b] - S[a]), rest = (all - S[i]) / (v * Td); let q = v; if (rest < 0.5) { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (0.5 - m + area(m) > rest) lo = m; else hi = m; } q = v * (1 - ease(lo)); } V[i] = Math.min(q, Math.sqrt(1.1 / Math.max(0.01, c))); }
    for (let i = 1; i < n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2.4 * (S[i] - S[i - 1]))); for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2.4 * (S[i + 1] - S[i]))); V[n - 1] = 0;
    for (let i = 1; i < n; i++) T[i] = T[i - 1] + 2 * (S[i] - S[i - 1]) / Math.max(0.02, V[i] + V[i - 1]);
    const find = (X, x) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= x) a = m; else b = m; } return a; };
    R.s = u => { if (u <= 0) return V[0] * u; if (u >= T[n - 1]) return all; const i = find(T, u), h = T[i + 1] - T[i], q = u - T[i]; return S[i] + V[i] * q + (V[i + 1] - V[i]) * q * q / (2 * h || 1); };
    R.v = u => { if (u <= 0) return V[0]; if (u >= T[n - 1]) return 0; const i = find(T, u); return V[i] + (V[i + 1] - V[i]) * (u - T[i]) / (T[i + 1] - T[i] || 1); };
    R.a = s => { if (s <= 0) return A[0]; if (s >= all) return A[n - 1]; const i = find(S, s); return A[i] + (A[i + 1] - A[i]) * (s - S[i]) / (S[i + 1] - S[i] || 1); };
    R.at = (s, o) => { const i = s <= 0 ? 0 : s >= all ? n - 2 : find(S, s), h = S[i + 1] - S[i] || 1, k = Math.min(s - S[i], s >= all ? h : 1e9) / h; o.x = P[i].x + (P[i + 1].x - P[i].x) * k; o.y = P[i].y + (P[i + 1].y - P[i].y) * k; return o; };
    R.time = i => T[i]; return R;
  }

  /* where a foot goes that lands at tl: under the hip as it passes over */
  const spot = { x: 0, y: 0, a: 0, home: 0 };
  function aim(st, left, tl) {
    const p = st.p, T = 2 * st.Ts, S = st.stride / st.h, tm = tl + (0.246 + 0.03 * (clamp(S, 0.45, 0.9) - 0.7)) * T, sd = left ? -1 : 1, rest = p.D - along(p, tm), home = p.v === 0 || rest < 0.10 * st.stride, s = home ? p.D : along(p, tm);
    const k = home ? 0 : clamp(pace(p, tm) / st.speed * 1.4, 0, 1), a = yawAt(st, tm), c = Math.cos(a), q = Math.sin(a), r = sd * (LAT_STILL + (LAT * (st.style && st.style.width || 1) - LAT_STILL) * k) * st.h, f = home ? (left ? -1 : 1) * st.w1 * 0.012 * st.h : 0;
    const o = on(p, s); spot.x = o.x + c * r - q * f; spot.y = o.y + q * r + c * f; spot.a = a - sd * (st.toe + TOE_STILL * (1 - k)); spot.home = home; return spot;
  }
  function wants(st, left, tl) { const F = left ? st.L : st.R, g = aim(st, left, tl), d = Math.hypot(g.x - F.X, g.y - F.Y); return d > (g.home ? 0.115 : 0.02) * st.stride || Math.abs(wrap(g.a - F.a)) > 0.16; }     // standing with one foot a little behind the other is standing
  /* standing, his weight is on one leg, and now and then he changes over: +1 = on the left, -1 = on the right (GAME-DESIGN, every 5 to 9 s, his own times) */
  const dice = (id, n) => { const v = Math.sin(id * 12.99 + n * 78.23) * 43758.55; return v - Math.floor(v); }, leans = (id, n) => (((n % 2) + 2) % 2 ? 1 : -1) * (0.6 + 0.4 * dice(id, n));
  function weight(id, t) { const s = t / 6.8 + dice(id, 0) * 2, n = Math.floor(s); return leans(id, n - 1) + (leans(id, n) - leans(id, n - 1)) * mid5(((s - n) * 6.8 - 2.4 * dice(id, n + 0.5)) / 1.5); }
  /* the clock of the stride: f0 at the time tf, one stride every T. A new start or another pace never makes it jump: the difference (slip) melts away */
  const clock = (st, t) => st.f0 + (t - st.tf) / st.fT + st.slip;
  function setClock(st, f0, tf) { const was = clock(st, st.t); st.f0 = f0; st.tf = tf; st.fT = 2 * st.Ts; st.slip = 0; if (st.e > 0.05) st.slip = wrap((was - clock(st, st.t)) * TAU) / TAU; }
  /* this foot will leave at tl: its heel starts to rise now */
  function commit(st, F, tl) {
    const p = st.p, T = 2 * st.Ts, o = on(p, along(p, tl)), ahead = ((o.x - F.X) * -Math.sin(F.a) + (o.y - F.Y) * Math.cos(F.a)) / st.h;     // how far the hip is past it by then
    F.lift = tl; F.from = Math.max(st.t, tl - RISE_T * T); F.off = clamp(57 + 215 * (ahead - 0.257), 14, 72) * DEG; F.T = T;
  }
  function leave(st, F, left) {
    const T = F.T, q = F.off, vq = RISE_END * q / Math.max(0.05, F.lift - F.from), c = Math.cos(q), s = Math.sin(q), tip = q / (64 * DEG), tv = 2 * tip / (TIP_T * T), v = ((BALL * s + AZ * c) * vq + TIP_F * tv) * st.h, x = (BALL - BALL * c + AZ * s + TIP_F * tip) * st.h;      // rolling round the ball: where the ankle is and how fast it goes
    F.X0 = F.X - Math.sin(F.a) * x; F.Y0 = F.Y + Math.cos(F.a) * x; F.z0 = (AZ * c + BALL * s + TIP_Z * tip) * st.h; F.a0 = F.a; F.tl = F.lift; F.td = F.lift + (1 - STANCE) * T; const D = F.td - F.tl;
    F.vx = -Math.sin(F.a) * v * D; F.vy = Math.cos(F.a) * v * D; F.vz = ((BALL * c - AZ * s) * vq + TIP_Z * tv) * st.h * D; F.vq = vq * D; F.out = 1; F.lift = Infinity; F.m = q / (64 * DEG); const g = aim(st, left, F.td); F.X1 = g.x; F.Y1 = g.y; F.a1 = g.a;
    F.q1 = heel(st, F);
  }
  const heel = (st, F) => { const o = on(st.p, along(st.p, F.td)), b = ((F.X1 - o.x) * -Math.sin(F.a1) + (F.Y1 - o.y) * Math.cos(F.a1)) / st.h; return clamp(9 + 230 * (b - 0.161), 0, 24) * DEG; };     // the further ahead it lands, the steeper on the heel
  function settle(F) { F.X = F.X1; F.Y = F.Y1; F.a = F.a1; F.t0 = F.td; F.q0 = F.q1; F.out = 0; F.lift = Infinity; }

  /* the ankle of one foot now */
  function place(st, F, left, dt) {
    const H = st.h, t = st.t; let q;
    if (!F.out) {
      q = F.lift < Infinity && t > F.from ? -F.off * rise((t - F.from) / Math.max(0.05, F.lift - F.from)) : 0; if (q === 0 && F.q0 > 0) q = F.q0 * (1 - ease(Math.pow(clamp((t - F.t0) / (ROLL_T * F.T), 0, 1), 0.8)));
      const a = Math.abs(q), c = Math.cos(a), s = Math.sin(a), w = q < 0 ? clamp(1 - (F.lift - t) / (TIP_T * F.T), 0, 1) : 0, tip = w * w * F.off / (64 * DEG), fw = (q < 0 ? BALL - BALL * c + AZ * s + TIP_F * tip : HEEL * c - HEEL - AZ * s) * H; F.x = F.X - Math.sin(F.a) * fw; F.y = F.Y + Math.cos(F.a) * fw; F.z = (AZ * c + (q < 0 ? BALL : HEEL) * s + TIP_Z * tip) * H; F.yaw = F.a; F.tip = tip;
    } else {
      const u = clamp((t - F.tl) / (F.td - F.tl), 0, 1), g = aim(st, left, F.td), z = dt > 0 ? 1 - Math.exp(-dt * 14) : 0;                       // the plan can change while the foot is in the air: it steers there softly
      if (u < 0.8) { F.X1 += (g.x - F.X1) * z; F.Y1 += (g.y - F.Y1) * z; F.a1 += wrap(g.a - F.a1) * z; F.q1 += (heel(st, F) - F.q1) * z; }
      const c1 = Math.cos(F.q1), s1 = Math.sin(F.q1), fw = (HEEL * c1 - HEEL - AZ * s1) * H, X = F.X1 - Math.sin(F.a1) * fw, Y = F.Y1 + Math.cos(F.a1) * fw, Z = (AZ * c1 + HEEL * s1) * H, go = GO(u), w = u * Math.pow(1 - u, 6);      // w: the speed it left with, fading out
      F.x = F.X0 + (X - F.X0) * go + F.vx * w; F.y = F.Y0 + (Y - F.Y0) * go + F.vy * w; const m = clamp(F.m, 0.25, 1.1);
      F.z = F.z0 + (Z - F.z0) * ease(u) + LIFT(u) * m * H + F.vz * w + 0.012 * H * (1 - m) * Math.sin(Math.PI * Math.min(1, u * 1.06) ** 1.5);
      q = F.off * PITCH(u) - F.vq * u * Math.pow(1 - u, 10) + F.q1 * UP(u); F.yaw = F.a0 + wrap(F.a1 - F.a0) * mid5(clamp((u - 0.05) / 0.85, 0, 1));
    }
    F.pitch = q;
  }

  /* the steps that begin or end before now */
  function steps(st) {
    const t = st.t;
    for (let guard = 0; guard < 24; guard++) {
      if (st.L.out && st.L.td <= t) { settle(st.L); continue; } if (st.R.out && st.R.td <= t) { settle(st.R); continue; }
      if (!st.on) {                                                                               // he stands: does a foot have to go?
        st.Ts = stepTime(st, t); const tl = t + 0.16 + 0.8 * st.Ts, l = wants(st, true, tl), r = wants(st, false, tl); if (!l && !r) return; const d = wrap(yawAt(st, t + 1) - yawAt(st, t));
        const left = l && r ? (Math.abs(d) > 0.3 && st.p.v === 0 ? d > 0 : st.f % 1 >= 0.5 ? true : st.e > 0.3 ? false : st.w1 < 0) : l;                     // turning left starts with the left foot; else the foot that carries less
        st.on = 1; st.next = left ? "L" : "R"; st.tn = t + 0.16; setClock(st, left ? 0.6 : 0.1, st.tn); commit(st, left ? st.L : st.R, st.tn); continue; }
      const left = st.next === "L", F = left ? st.L : st.R;
      if (F.lift === Infinity) { if (t < st.tn - RISE_T * 2 * st.Ts) return;                         // in time for its heel to rise: does this foot step again?
        const tl = st.tn + 0.8 * st.Ts; if (wants(st, left, tl)) { commit(st, F, st.tn); continue; } const o = !left; if (wants(st, o, tl)) { const G = o ? st.L : st.R; if (!G.out) { st.next = o ? "L" : "R"; st.tn = Math.max(st.tn, t + 0.14); commit(st, G, st.tn); continue; } if (t < G.td) return; }
        if ((left ? st.R : st.L).out) return; st.on = 0; return; }
      if (F.lift > t) return;
      leave(st, F, left); st.Ts = stepTime(st, F.tl); setClock(st, left ? 0.6 : 0.1, F.tl); st.next = left ? "R" : "L"; st.tn = F.tl + st.Ts;
    }
  }
  function stepTime(st, t) { const own = 0.5 / st.cadence, w = st.w, slow = 1 - clamp(pace(st.p, t) / st.speed * 2, 0, 1); return Math.abs(w.b) > 0.6 && t < w.t0 + w.T ? own + (Math.min(own, 0.44 * Math.sqrt(st.h / H_REF)) - own) * slow : own; }     // stepping round on the spot is quicker than walking (ESTIMATED)

  function frame(st, dt) {
    const p = st.p, t = st.t; st.w1 = weight(st.id, t); const o = on(p, Math.min(p.D, along(p, t))); st.x = o.x; st.y = o.y; const v = p.v || p.v0 ? pace(p, t) : 0; st.acc = dt > 0 ? (v - st.speedUsed) / dt : 0; st.speedUsed = v; st.cadenceUsed = v / st.stride; st.k = clamp(v / st.speed, 0, 1.2); st.yaw = yawAt(st, t);
    steps(st); place(st, st.L, true, dt); place(st, st.R, false, dt);
    /* how much he steps: eases in and out */
    if (dt > 0) st.slip *= Math.exp(-dt * 6); const f = clock(st, t); st.f = st.frac = f - Math.floor(f);
    const want = st.on || st.L.out || st.R.out ? Math.max(clamp(st.k * 1.15, 0, 1), 0.5) : 0; for (let n = Math.ceil(dt / 0.01), h = dt / (n || 1); n > 0; n--) { st.ve += (81 * (want - st.e) - 18 * st.ve) * h; st.e += st.ve * h; }
    st.fw = -0.0055 * st.stride / st.h * Math.min(1, st.k) * Math.sin(2 * TAU * st.f);      // the hips run a little ahead of and behind his even pace
    /* read by the flat figures (sprite-walk.js, SpriteRig): the same feet, on the ground plane */
    const L = st.L, R = st.R; st.lx = L.x; st.ly = L.y; st.lz = Math.max(0, L.z - AZ * st.h) * (L.out ? 1 : 0); st.rx = R.x; st.ry = R.y; st.rz = Math.max(0, R.z - AZ * st.h) * (R.out ? 1 : 0); if (!L.out) { st.lx = L.X; st.ly = L.Y; } if (!R.out) { st.rx = R.X; st.ry = R.Y; } st.lHold = L.out ? 0 : 1; st.rHold = R.out ? 0 : 1;
    const c1 = Math.cos(TAU * st.f), s1 = Math.sin(TAU * (st.f - 0.05)); st.rot = st.k * ROT * c1; st.obl = st.e * OBL * s1; st.sag = st.k * SAG * Math.sin(2 * TAU * st.f); st.bob = st.k * 0.0074 * st.h * (1 - Math.cos(2 * TAU * (st.f - 0.024)));
    st.hop = st.hopAmp > 0 ? Math.abs(Math.sin(t * Math.PI * 2.2)) * st.hopAmp : 0; st.alongL = (st.lx - st.x) * st.hx + (st.ly - st.y) * st.hy; st.alongR = (st.rx - st.x) * st.hx + (st.ry - st.y) * st.hy; const m = clamp(st.k * 2, 0, 1); st.armL = -st.alongL * m; st.armR = -st.alongR * m;
  }

  /* he stands here, facing a */
  function stand(st, x, y, H, a) {
    bind(st, H, st.mode || "normal"); const p = st.p; p.R = null; st.w.own = 1; st.x = x; st.y = y; st.t = 0; st.dist = 0; p.x = p.gx = x; p.y = p.gy = y; p.D = p.v = p.v0 = p.Ta = p.Tc = p.Td = 0; p.t0 = 0; const w = st.w; w.a = w.to = a; w.b = w.v = 0; w.t0 = -9; w.T = 1; st.hx = p.dx = -Math.sin(a); st.hy = p.dy = Math.cos(a);
    st.Ts = 0.5 / st.cadence; st.w1 = weight(st.id, 0); for (const F of [st.L, st.R]) { const left = F === st.L, g = aim(st, left, 0); F.X = g.x; F.Y = g.y; F.a = g.a; F.out = 0; F.lift = Infinity; F.q0 = 0; F.t0 = -9; }
    st.on = 0; st.f0 = st.f = 0.25; st.tf = 0; st.fT = 2 * st.Ts; st.slip = 0; st.e = st.ve = 0; st.speedUsed = 0; st.live = 1; frame(st, 0);
  }
  /* he is already walking, the way (hx, hy); phase: where in his stride */
  function seed(st, x, y, hx, hy, H, mode, phase = 0, R = null, from = 0) {      // R, from: on a way with bends, at its point `from`
    bind(st, H, mode); const d = Math.hypot(hx, hy) || 1, v = st.speed; hx /= d; hy /= d; stand(st, x, y, H, Math.atan2(-hx, hy)); st.hx = hx; st.hy = hy; const p = st.p, T = 1 / st.cadence, back = 2.6 * T;
    p.dx = hx; p.dy = hy; p.D = 1e7; p.v0 = p.v = v; p.t0 = 0; p.Tc = 1e7; p.gx = x + hx * 1e7; p.gy = y + hy * 1e7; st.speedUsed = v; if (R) { p.R = R; p.D = R.all; p.t0 = -R.T[from]; p.gx = p.gy = 1e9; st.w.own = 0; st.w.to = null; }
    st.t = -back; for (const F of [st.L, st.R]) { const g = aim(st, F === st.L, st.t); F.X = g.x; F.Y = g.y; F.a = g.a; } st.on = 1; st.next = "L"; st.Ts = T / 2; const lift = (0.6 - phase) * T; st.tn = lift - Math.floor((lift + back - 0.3 * T) / T) * T; st.f0 = 0.6; st.tf = st.tn; st.fT = T; st.slip = 0; st.e = 1; st.ve = 0;      // some steps nobody sees, so both feet are where a walk puts them
    for (let n = 60, h = back / n, i = 1; i <= n; i++) { st.t = i === n ? 0 : -back + i * h; frame(st, h); } st.e = 1; st.ve = 0; st.slip = 0; st.t = 0; frame(st, 0);
  }
  function advance(st, dt, H, gx, gy, mode, R) {                                             // R: the same way with bends he was seeded on, instead of a goal
    if (!st.live) seed(st, gx, gy, 0, 1, H, mode); bind(st, H, mode); if (dt > 0) st.t += dt; const p = st.p;
    if (R && p.R === R) { const a = R.a(along(p, st.t)); st.hx = -Math.sin(a); st.hy = Math.cos(a); }
    else if (Math.abs(gx - p.gx) + Math.abs(gy - p.gy) > 0.003) { const o = on(p, Math.min(along(p, st.t), p.D)); st.x = o.x; st.y = o.y; plan(st, gx, gy); }
    /* where his hips face: the way he walks; from the last step on, where he wants to look */
    const left = p.D - along(p, st.t), going = p.v > 0 && (st.face == null || p.D > 0.5 && left > 0.40 * st.stride), a = going ? (p.R && !st.w.own ? null : Math.atan2(-st.hx, st.hy)) : st.face; if (a != null && Math.abs(wrap(a - (st.w.to == null ? 1e3 : st.w.to))) > 0.01) turnTo(st, a);
    const x = st.x, y = st.y; frame(st, dt > 0 ? dt : 0); if (dt > 0) st.dist += Math.hypot(st.x - x, st.y - y); st.phase = st.dist / st.stride;
  }

  /* THE HIPS over the feet: how high they are, as a share of his height. bounce: 1 = everybody's. off: how much each hip joint is above the middle.
     soft: he may not stand on a dead straight leg (degrees of knee). Written to hips.z */
  const hips = { z: 0 }, reach2 = deg => L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(deg * DEG);
  const under = (z, lim, r) => { const d = z - lim; return d <= -r ? z : d >= r ? lim : z - (d + r) * (d + r) / (4 * r); };                   // the smaller of the two, with a round corner
  function hipsAt(st, lx, ly, rx, ry, offL, offR, bounce, still) {
    const H = st.h, S = st.stride / H * Math.min(1, st.k), A = 0.0074 * (S / 0.7) * (S / 0.7), c = Math.cos(2 * TAU * (st.f - 0.024));
    let z = 0.5347 - 0.0218 * S * S + A - A * bounce * (1 + c) - 0.0015 * (1 - st.k) - still - 0.004 * st.e * (1 - Math.min(1, st.k)); const m2 = reach2(3 + 3 * (1 - clamp(st.k * 2, 0, 1)));
    for (let i = 0; i < 2; i++) { const F = i ? st.R : st.L, d2 = ((F.x - (i ? rx : lx)) ** 2 + (F.y - (i ? ry : ly)) ** 2) / (H * H); z = under(z, F.z / H + Math.sqrt(Math.max(0.01, m2 - d2)) - (i ? offR : offL), 0.004); }
    hips.z = z; return hips;
  }

  /* Inverse of SpriteRig.yawAngle: a pelvis angle in radians -> the -1..1 yaw drawPlayer / the rig expect */
  function toYaw(rad) { const a = Math.abs(rad); return a < 1e-12 ? 0 : Math.sign(rad) * (1 - Math.cos(a)) / 0.36; }
  /* Write the feet into an existing run-cycle frame, for the flat figures. Screen index k follows SpriteRig: anatomical right when ((k ? 1 : -1) * R) > 0. */
  function apply(A, st, H, build, R) {
    const Wd = SPRITE_W * build * H; if (!(Wd > 0)) throw new Error("WalkGait.apply: build and height must be positive");
    for (let k = 0; k < 2; k++) { const right = ((k ? 1 : -1) * R) > 0, f = A.feet[k]; f.dx = ((right ? st.rx : st.lx) - st.x) / Wd; f.dy = ((right ? st.ry : st.ly) - st.y) / H; f.lift = (right ? st.rz : st.lz) / H; f.sole = 0; const kn = A.knees[k]; kn.dx = 0; kn.dy = 0; A.arms[k] = ((right ? st.armR : st.armL) / st.stride) || 0; }
    A.turn = 0; A.lean = 0; A.headTurn = 0; A.bob = st.bob; A.obliquity = st.obl;
  }

  root.WalkGait = { make, seed, stand, advance, route, apply, toYaw, bind, yawAt, hipsAt, curve, BODY, H_REF, STANCE, ROT, OBL, SAG, SPRITE_W, STEP_N, FREQ_N, STEP_F, FREQ_F };
  if (typeof module === "object" && module.exports) module.exports = root.WalkGait;
})(typeof window !== "undefined" ? window : globalThis);
