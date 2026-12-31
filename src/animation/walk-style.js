/* WALK STYLE (Ryan, Dec 19: "they bounce every single time they take a step … imitate what a normal person's walk looks like", "walk in their own
   style with their rackets"). Turns the foot-locked clock of walk-gait.js into a whole walking body for the 3D figures (src/body/body3d.js).

   WHY IT BOUNCED: the old walk kept every foot flat and the hips at standing height, so at each heel strike the leg could not reach the ground and
   the whole body dropped to it. Here the foot rolls (heel strike, flat, heel up, toe-off) and the hips ride a little lower on soft knees, so they
   stay almost level: 1.2 to 2.6 cm up and down by pro (an ordinary walk is about 4 cm: smoother on purpose, GAME-DESIGN).
   Timing: stance 60 % of the stride, pelvis and shoulders turning against each other, pelvic drop 4 degrees (Perry & Burnfield 2010, as in
   walk-gait.js). The foot's angles (18 degrees toe-up at heel strike, 58 degrees heel-up at toe-off) are ESTIMATED.

   STYLE: how each pro carries himself. GAME-DESIGN from what is known of him on court (datasets/players/<id>/appearance.json, style.json), not
   measured from a walk-on film. Exception, SOURCED: Nadal walks on with the racket in his hand and greets with the other (walkon-data.js).
     ck, sk   cadence and stride (1 = his height's normal)     arm   swing of the arms, rad      out   arms away from the body, rad
     roll     shoulders turning, degrees                        sway  side to side, share of height    bob   up and down, share of height
     lean     trunk forward, rad (− = leaning back)             toe   toes turned out, degrees   chin  where he looks: up +, down −
     scan     how far he looks round at the crowd, rad          carry how he holds the racket: hang | trail | throat | shoulder | front | tuck
     spin     he spins the racket in his hand now and then                                                                                     */
(function (root) {
  const PI = Math.PI, TAU = 2 * PI, V = (x, y, z) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    len = a => Math.hypot(a.x, a.y, a.z), norm = a => { const l = len(a) || 1; return V(a.x / l, a.y / l, a.z / l); }, mix = (a, b, k) => add(a, sub(b, a), k), cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const BASE = { ck: 1, sk: 1, arm: 0.34, out: 0.10, roll: 5, sway: 0.010, bob: 0.0045, lean: 0.03, toe: 7, chin: 0, scan: 0.25, carry: "hang", spin: 0 };
  const STYLE = {
    sinner: { ck: 1.02, arm: 0.30, roll: 4, bob: 0.0036, chin: -0.05, scan: 0.12, carry: "throat" },                                  // quiet, economical, eyes ahead
    alcaraz: { ck: 1.06, sk: 1.02, arm: 0.44, out: 0.13, roll: 8, sway: 0.012, bob: 0.0068, chin: 0.08, scan: 0.5, spin: 1 },          // springy, open chest, smiling at the stands
    zverev: { ck: 0.95, sk: 1.06, arm: 0.30, out: 0.12, roll: 5, lean: -0.01, chin: 0.06, scan: 0.15, carry: "hang" },                 // tall and upright, long steps
    shelton: { ck: 0.97, sk: 1.04, arm: 0.42, out: 0.20, roll: 9, sway: 0.017, lean: -0.02, toe: 10, chin: 0.08, scan: 0.45, carry: "shoulder" },   // big chest, swagger
    medvedev: { ck: 0.96, sk: 1.05, arm: 0.40, out: 0.07, roll: 3, sway: 0.013, lean: 0.07, toe: 12, chin: -0.10, scan: 0.1, carry: "trail" },      // loose, gangly arms, round back
    cobolli: { ck: 1.05, arm: 0.40, out: 0.13, roll: 7, chin: 0.03, scan: 0.35, carry: "hang" },
    fils: { ck: 0.98, sk: 1.03, arm: 0.36, out: 0.21, roll: 8, sway: 0.015, chin: 0.02, scan: 0.2, carry: "trail" },                   // heavy shoulders, arms wide
    tiafoe: { ck: 0.94, sk: 1.02, arm: 0.46, out: 0.18, roll: 11, sway: 0.020, bob: 0.0070, lean: -0.03, toe: 12, chin: 0.10, scan: 0.7, carry: "shoulder" },   // a strut, enjoying the crowd
    "de-minaur": { ck: 1.12, sk: 0.98, arm: 0.38, roll: 5, bob: 0.0040, lean: 0.05, scan: 0.1, carry: "throat" },                      // quick light steps
    jodar: { ck: 1.0, sk: 1.02, arm: 0.28, out: 0.07, roll: 4, lean: 0.05, chin: -0.06, scan: 0.12, carry: "front" },                 // the new boy, a little shy
    djokovic: { ck: 1.0, arm: 0.30, roll: 4, bob: 0.0032, lean: 0.0, chin: 0.03, scan: 0.15, carry: "throat" },                        // very upright, smooth
    fritz: { ck: 0.96, sk: 1.03, arm: 0.36, out: 0.15, roll: 6, toe: 9, scan: 0.2, carry: "hang" },                                    // relaxed
    "auger-aliassime": { ck: 1.02, sk: 1.02, arm: 0.34, out: 0.11, roll: 5, lean: 0.0, chin: 0.04, scan: 0.2, carry: "hang" },
    paul: { ck: 0.97, arm: 0.38, out: 0.16, roll: 7, sway: 0.014, toe: 10, scan: 0.25, carry: "trail" },                               // easy, loose
    lehecka: { ck: 1.03, arm: 0.32, out: 0.12, roll: 4, lean: 0.02, chin: -0.02, scan: 0.1, carry: "hang" },                           // straight and serious
    mensik: { ck: 0.98, sk: 1.04, arm: 0.32, out: 0.10, roll: 5, chin: -0.04, scan: 0.15, carry: "throat" },
    "davidovich-fokina": { ck: 1.08, arm: 0.44, out: 0.15, roll: 8, sway: 0.013, bob: 0.0062, scan: 0.4, carry: "hang", spin: 1 },     // restless
    nakashima: { ck: 1.0, arm: 0.26, out: 0.08, roll: 3, bob: 0.0034, chin: -0.03, scan: 0.06, carry: "throat" },                      // calm, nothing wasted
    tien: { ck: 1.04, sk: 0.98, arm: 0.30, out: 0.08, roll: 4, lean: 0.04, chin: -0.07, scan: 0.12, carry: "front" },
    federer: { ck: 0.98, sk: 1.04, arm: 0.34, out: 0.11, roll: 6, bob: 0.0032, lean: -0.01, chin: 0.05, scan: 0.3, carry: "hang", spin: 1 },        // a glide
    nadal: { ck: 1.10, arm: 0.36, out: 0.20, roll: 7, lean: 0.06, toe: 5, chin: -0.04, scan: 0.1, carry: "hang" },                    // brisk and intense
    kyrgios: { ck: 0.90, sk: 1.02, arm: 0.40, out: 0.14, roll: 9, sway: 0.019, lean: 0.08, toe: 13, chin: -0.12, scan: 0.3, carry: "shoulder", spin: 1 },        // slouch, slow, does not hurry
  };
  const cache = new Map(), of = id => { let s = cache.get(id); if (!s) cache.set(id, s = Object.freeze({ ...BASE, ...(STYLE[id] || {}) })); return s; };
  const L1 = 0.2455, L2 = 0.246, A1 = 0.172, A2 = 0.185, STAND = 0.534, AZ = 0.045, HEEL = 0.028, BALL = 0.074;                                  // shares of his height, as in body3d.js
  const ik = (a, t, l1, l2, pole) => { const d = sub(t, a), L = clamp(len(d), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998), u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u))); return { mid: add(add(a, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(a, u, L) }; };
  /* the foot's pitch through its stride: + = toes up, − = heel up */
  const TOE = 18 * PI / 180, OFF = 58 * PI / 180;
  function pitch(f) { if (f < 0.10) return TOE * (1 - ease(f / 0.10)); if (f < 0.34) return 0; if (f < 0.60) return -OFF * Math.pow((f - 0.34) / 0.26, 1.7); const u = (f - 0.60) / 0.40; return u < 0.62 ? -OFF * (1 - ease(u / 0.62)) : TOE * ease((u - 0.62) / 0.38); }
  const mem = new Map();

  /* pose(slot, id, H, st, o) -> { J, rk: { g, u, n }, look, k }
     st: his WalkGait state   o: { face (heading he turns to when he stops, rad, 0 = +y), hand: "R" | "L" (racket), racket, wave 0..1, waveHand, low 0..1 (the racket comes down off the shoulder), free 0..1 (the second hand lets go of the racket, which comes down to his side: he is about to wave), hands: { R, L } fixed points } */
  function pose(slot, id, H, st, o) {
    const S = of(id), hd = Math.atan2(-st.hx, st.hy); let M = mem.get(slot); if (!M) mem.set(slot, M = { t: 1e9 });
    const going = st.speedUsed > 0.12, cut = st.t < M.t || M.st !== st, dt = cut ? 0 : Math.min(0.1, st.t - M.t), aim = going ? hd : o.face;
    if (cut) { M.k = going || st.t === 0 && st.dist === 0 && o.walks ? 1 : 0; M.yaw = going || o.walks ? hd : o.face; M.st = st; M.s = going || o.walks ? 0 : 1; }
    M.t = st.t; M.k += ((going ? clamp(st.speedUsed / (st.speed * 0.7), 0, 1) : 0) - M.k) * (1 - Math.exp(-dt * 7)); M.s += ((going ? 0 : 1) - M.s) * (1 - Math.exp(-dt * 8));
    { const d = wrap(aim - M.yaw); M.yaw += clamp(d * (1 - Math.exp(-dt * 5)), -3.4 * dt, 3.4 * dt); }
    const k = M.k, f = st.frac, t = st.t, seed = id.length * 1.7, br = Math.sin(t * 1.6 + seed), turnBy = wrap(M.yaw - hd);
    const frame = a => { const c = Math.cos(a), s = Math.sin(a); return { r: V(c, s, 0), f: V(-s, c, 0) }; }, B = frame(M.yaw), UP = V(0, 0, 1), at = (o0, F, r, fw, z) => add(add(add(o0, F.r, r * H), F.f, fw * H), UP, z * H);
    const J = { ankleZ: AZ * H }, c1 = Math.cos(TAU * f), s1 = Math.sin(TAU * f);
    /* pelvis: over the standing foot, lowest with both feet down */
    const shift = (S.sway * s1 * k) - 0.004 * Math.sin(t * 0.5 + seed) * (1 - k), low = 0.0205 * st.stride / (0.685 * H), pz = STAND - 0.004 - low * k - S.bob * k * Math.cos(2 * TAU * (f - 0.05)) + 0.0008 * br;
    const O = V(st.x, st.y, 0), pel = at(O, B, -shift, 0.012 * k, pz), rot = 5 * PI / 180 * k * c1, Pf = frame(M.yaw - rot), drop = 0.0036 * k * s1; J.pelvis = pel;
    /* legs */
    for (const [n, sd] of [["R", 1], ["L", -1]]) {
      const left = sd < 0, ph = left ? f : (f + 0.5) % 1, hip = J["hip" + n] = at(pel, Pf, sd * 0.052, 0, left ? drop : -drop), G = frame(hd - sd * S.toe * PI / 180), q = pitch(ph) * k, a = Math.abs(q), ca = Math.cos(a), sa = Math.sin(a);
      let p = V(left ? st.lx : st.rx, left ? st.ly : st.ry, (left ? st.lz : st.rz) * 0.45), up, fw; if (q < 0) { up = AZ * ca + BALL * sa; fw = BALL - BALL * ca + AZ * sa; } else { up = AZ * ca + HEEL * sa; fw = HEEL * ca - HEEL - AZ * sa; }
      let an = at(p, G, 0, fw, up), dir = norm(add(V(G.f.x * ca, G.f.y * ca, 0), UP, q < 0 ? -sa : sa));
      if (M.s > 0.001) { const F2 = frame(M.yaw - sd * (S.toe + 5) * PI / 180), e = ease(M.s), still = at(O, B, sd * 0.066, sd * 0.012, AZ), step = Math.sin(PI * clamp(M.s * 1.02, 0, 1)) * (going ? 0 : 1) * clamp(Math.hypot(still.x - an.x, still.y - an.y) / (0.1 * H), 0, 1); an = add(mix(an, still, e), UP, 0.02 * H * step); dir = norm(mix(dir, F2.f, e)); }
      if (o.steps) {                                                    // turning on the spot: the feet follow in small steps, one at a time
        const Q = M.ft && !cut ? M.ft : (M.ft = { R: { a: M.yaw, k: 1 }, L: { a: M.yaw, k: 1 } }), q0 = Q[n], left1 = wrap(aim - M.yaw), off = Math.abs(wrap(M.yaw - q0.a));
        if (q0.k >= 1 && Q[left ? "R" : "L"].k >= 1 && dt > 0 && off > (Math.abs(left1) < 0.05 ? 0.10 : 0.32)) { q0.from = q0.a; q0.to = M.yaw + clamp(left1, -0.45, 0.45); q0.k = 0; }
        if (q0.k < 1) { q0.k = Math.min(1, q0.k + dt / 0.19); q0.a = q0.from + wrap(q0.to - q0.from) * ease(q0.k); }
        an = add(at(O, frame(q0.a), sd * 0.066, sd * 0.012, AZ), UP, 0.034 * H * Math.sin(PI * q0.k)); dir = frame(q0.a - sd * (S.toe + 5) * PI / 180).f; }
      /* a knee points where its foot points (Dec 30: it used the way he last WALKED; turned round to face you, that and his hips cancelled out and the knees fell in, an X) */ const K = ik(hip, an, L1 * H, L2 * H, add(mix(V(dir.x, dir.y, 0), Pf.f, 0.5), UP, 0.0001)); J["knee" + n] = K.mid; J["ankle" + n] = K.end; J["toe" + n] = add(K.end, dir, 0.1 * H); M["gap" + n] = len(sub(K.end, an)); M["fl" + n] = len(sub(K.mid, hip)); }
    /* trunk: shoulders against the hips, leaning a touch over the standing leg; the head stays level */
    const ro = S.roll * PI / 180 * k * Math.cos(TAU * (f - 0.04)), Cf = frame(M.yaw + ro), side = shift * 0.35, l = S.lean * (0.5 + 0.5 * k), upv = norm(add(add(UP, B.f, Math.sin(l)), B.r, side * 1.2)), ch = add(pel, upv, 0.29 * H); J.chest = ch;
    J.headTop = add(add(ch, norm(add(UP, B.f, l * 1.4 + 0.02)), 0.18 * H), UP, 0);
    const dip = S.roll * 0.0007 * k * s1;
    /* arms */
    const free = o.hand === "R" ? "L" : "R", g = {}, spinT = S.spin ? ease(((t + seed) % 3.4) / 0.55) * TAU : 0; let rk = null;
    for (const [n, sd] of [["R", 1], ["L", -1]]) {
      const c = sd > 0 ? Math.cos(TAU * (f - 0.03)) : -Math.cos(TAU * (f - 0.03)), mine = o.racket && n === o.hand; let sh = J["shoulder" + n] = add(at(ch, Cf, sd * 0.112, 0, 0), UP, -sd * dip * H);
      const A = S.arm * (mine ? 0.62 : 1) * k, th = -0.03 + A * (c * 0.95 - 0.08), fa = th + 0.16 + 0.10 * k + A * 0.45 * (1 + c), out = S.out + 0.01 * br;
      const el0 = add(sh, norm(add(add(V(0, 0, -Math.cos(th)), B.f, Math.sin(th)), Cf.r, sd * out)), A1 * H), hd0 = add(el0, norm(add(add(V(0, 0, -Math.cos(fa)), B.f, Math.sin(fa)), Cf.r, sd * (out * 0.35 - 0.03))), A2 * H);
      let hand = hd0, pole = add(add(V(0, 0, -0.4), B.f, -1), Cf.r, sd * 0.35), el = el0, fixed = false;
      if (mine) {
        const n0 = V(Cf.r.x, Cf.r.y, 0); let u = null, nn = n0;
        if (S.carry === "shoulder") { const lo = ease(o.low || 0); hand = at(ch, Cf, sd * 0.128, 0.128 + 0.008 * c * k + 0.05 * lo, -0.118 - 0.06 * lo); u = norm(add(add(UP, Cf.f, -0.92 + 1.75 * lo), Cf.r, sd * 0.16 * (1 - lo))); fixed = true; pole = add(add(V(0, 0, -1), Cf.f, -0.25), Cf.r, sd * 0.45); nn = norm(cross(u, Cf.r)); }
        else if (S.carry === "front") { const fr = ease(o.free || 0); hand = add(at(ch, Cf, sd * 0.085, 0.135, -0.262), UP, 0); u = norm(add(add(V(0, 0, 0.42), Cf.r, -sd), Cf.f, 0.30)); fixed = fr < 1; nn = norm(add(V(Cf.f.x, Cf.f.y, 0), UP, 0.5)); g.hold = add(hand, u, 0.27);
          if (fr > 0) { const a = 0.62 - 0.7 * A * c, u1 = norm(add(add(V(0, 0, -Math.sin(a)), B.f, Math.cos(a)), Cf.r, sd * 0.10)); hand = fr < 1 ? add(mix(hand, add(hd0, Cf.r, sd * 0.012 * H), fr), Cf.f, 0.10 * Math.sin(PI * fr)) : hand; if (fr === 1) hand = hd0; u = norm(add(mix(u, u1, fr), Cf.f, 0.5 * Math.sin(PI * fr))); nn = norm(mix(nn, n0, fr)); } }
        else if (S.carry === "tuck") { hand = at(ch, Cf, sd * 0.152, 0.150 + 0.010 * c * k, -0.205); u = norm(add(add(V(0, 0, 0.10), Cf.f, -1), Cf.r, sd * 0.04)); fixed = true; pole = add(add(V(0, 0, -0.6), Cf.f, -1), Cf.r, sd * 0.2); }
        else if (S.carry === "throat") { const a = 0.10 - 0.35 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a) - 0.06), B.f, Math.cos(a)), Cf.r, sd * 0.05)); }
        else if (S.carry === "trail") { const a = 0.72 + 0.4 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a)), B.f, -Math.cos(a)), Cf.r, sd * 0.16)); }
        else { const a = 0.62 - 0.7 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a)), B.f, Math.cos(a)), Cf.r, sd * 0.10)); }
        if (spinT && !fixed) { const v = norm(cross(u, nn)), w = cross(v, u); nn = add(V(w.x * Math.cos(spinT), w.y * Math.cos(spinT), w.z * Math.cos(spinT)), v, Math.sin(spinT)); }
        if (!fixed) hand = add(hand, Cf.r, sd * 0.012 * H);
        rk = { u, n: nn, throat: S.carry === "throat" };
      }
      /* STRAIGHTENING THE STRINGS (Ryan, Dec 27: "emphasize their hands"): the racket comes up across the chest, the other hand picks at the strings. The face turns a little
         toward the free hand (Dec 30), so that hand reaches the front of the strings with a comfortable wrist; the head of the racket stays 25 cm in front of the chest */
      const sg = o.strings ? ease(o.strings) : 0; if (mine && sg > 0) { hand = mix(hand, at(ch, Cf, sd * 0.085, 0.162, -0.256), sg); rk.u = norm(mix(rk.u, norm(add(add(V(0, 0, 0.70), Cf.r, -sd * 0.71), Cf.f, -0.10)), sg)); const n1 = mix(rk.n, add(V(Cf.r.x * -sd * 0.45, Cf.r.y * -sd * 0.45, 0), Cf.f, 0.87), sg); rk.n = norm(add(n1, rk.u, -dot(n1, rk.u))); rk.throat = false; fixed = true; g.str = sg; }
      if (o.hands && o.hands[n]) { hand = o.hands[n]; fixed = true; pole = add(add(V(0, 0, -0.5), B.f, -0.6), Cf.r, sd); }
      /* THE WAVE: each bone turns at its own joint. The elbow leads out and up to the height of the shoulder, the forearm swings up in FRONT of him on the way (never past the hip),
         then waves from the elbow, about 85 degrees bent, clear of his head (angles ESTIMATED from the walk-on films in walkon-data.js) */
      const wv = n === (o.waveHand || free) ? clamp(o.wave || 0, 0, 1) : 0; if (wv > 0) { const w1 = Math.sin(t * 8.4), w2 = Math.sin(t * 8.4 - 0.75), wu = ease(wv / 0.9), wf = ease((wv - 0.06) / 0.94), arc = (a, m, c, w) => norm(add(add(V(a.x * (1 - w) * (1 - w), a.y * (1 - w) * (1 - w), a.z * (1 - w) * (1 - w)), m, 1.3 * w * (1 - w)), c, w * w)), dir = (r, f, z) => norm(add(add(V(0, 0, z), Cf.r, sd * r), Cf.f, f));
        sh = J["shoulder" + n] = add(sh, UP, 0.010 * H * wu); const up = arc(norm(sub(el0, J["shoulder" + n])), dir(0.75, 0.45, -0.55), dir(0.86, 0.34, 0.04 + 0.03 * w1), wu), fo = arc(norm(sub(hd0, el0)), dir(0.25, 1, 0.05), dir(0.06 + 0.27 * w1, 0.10, 1), wf);
        el = add(sh, up, A1 * H); hand = add(el, fo, A2 * H);
        g.wave = { n, w: wf, aim: norm(add(add(UP, Cf.r, sd * (0.04 + 0.40 * w2)), Cf.f, 0.12)), palm: norm(add(V(Cf.f.x, Cf.f.y, 0), UP, 0.05)) }; }                              // open palm to the crowd, the hand a little behind the arm
      if (!mine && !(o.hands && o.hands[n])) { const v = sd > 0 ? -Math.sin(TAU * (f - 0.03)) : Math.sin(TAU * (f - 0.03)); (g.loose = g.loose || {})[n] = { v, c, sd }; }
      if (fixed) { const E = ik(sh, hand, A1 * H, A2 * H, pole); el = E.mid; hand = E.end; }
      J["elbow" + n] = el; J["hand" + n] = hand; J["wrist" + n] = mix(el, hand, 0.82);
      if (g.loose && g.loose[n]) { const L = g.loose[n], fo = norm(sub(hand, el)), ww = g.wave && g.wave.n === n ? g.wave.w : 0;       // a loose wrist: the hand trails the arm, the fingers open on the way back and close a little coming forward
        const a0 = norm(add(add(add(fo, B.f, -0.55 * S.arm * L.v * k + 0.06), Cf.r, -L.sd * 0.05), UP, -0.10)); J["aim" + n] = ww ? norm(mix(a0, g.wave.aim, ww)) : a0; J["curl" + n] = (0.30 + 0.13 * L.c * k + 0.02 * br) * (1 - ww) + 0.15 * ww; if (ww) J["palm" + n] = { ...g.wave.palm, w: ww }; }
      if (mine) { rk.g = rk.throat ? add(hand, rk.u, -0.25) : hand; J["grip" + n] = 1; } }
    const hk = g.hold && !g.str && !(o.hands && o.hands[free]) ? 1 - ease((o.free || 0) / 0.45) : 0;                  // the second hand on the throat; it lets go before he waves
    if (hk > 0) { if (hk > 0.6) { rk.hand2 = free; rk.at2 = 0.27; } const sd = free === "R" ? 1 : -1, d = sub(rk.g, J["hand" + o.hand]), E = ik(J["shoulder" + free], mix(J["hand" + free], add(g.hold, d), hk), A1 * H, A2 * H, add(add(V(0, 0, -1), Cf.f, -0.2), Cf.r, sd * 0.6)); J["elbow" + free] = E.mid; J["hand" + free] = E.end; J["wrist" + free] = mix(E.mid, E.end, 0.82); if (hk > 0.6) J["grip" + free] = 1; }
    /* one string at a time: thumb and forefinger hold it, push it straight, let go and take the next one, 0.46 s each (ESTIMATED from pros between points). The palm stays 5 cm in front of the strings:
       body3d.js builds the hand from the point where the two tips meet (rk.pin) */
    if (g.str) { const sd = free === "R" ? 1 : -1, e = g.str, q = t / 0.46, i = Math.floor(q), r = q - i, go = ease((r - 0.60) / 0.40), spot = j => { const m = ((j % 8) + 8) % 8; return [(m < 5 ? m : 8 - m) * 0.017 - 0.030, 0.014 * Math.sin(j * 2.1) + 0.012]; }, a = spot(i), c = spot(i + 1), side = norm(cross(rk.u, rk.n)), sv = side.x * Cf.r.x * sd + side.y * Cf.r.y * sd > 0 ? 1 : -1;
      const p = add(add(add(rk.g, rk.u, 0.5175 + a[0] + (c[0] - a[0]) * go), side, sv * (a[1] + (c[1] - a[1]) * go + 0.004 * Math.sin(PI * clamp(r / 0.6, 0, 1)))), rk.n, 0.0105 * H + 0.014 * Math.sin(PI * go)), inw = norm(add(V(-sd * Cf.r.x, -sd * Cf.r.y, 0), rk.n, sd * (Cf.r.x * rk.n.x + Cf.r.y * rk.n.y))), dn = norm(add(V(inw.x * 0.84, inw.y * 0.84, inw.z * 0.84), UP, 0.46)), pm = norm(add(V(-rk.n.x, -rk.n.y, -rk.n.z), UP, 0.50));
      const W = add(add(p, dn, -0.066 * H), pm, -0.036 * H), E = ik(J["shoulder" + free], mix(J["wrist" + free], W, e), A1 * H, A2 * 0.82 * H, add(add(V(0, 0, -1), Cf.f, -0.25), Cf.r, sd * 0.75)); J["elbow" + free] = E.mid; J["wrist" + free] = E.end; J["hand" + free] = add(E.end, dn, 0.036 * H); delete J["aim" + free]; J["curl" + free] = 0.5; rk.pin = { hand: free, p, dn, pm }; const ey = norm(sub(p, add(ch, UP, 0.11 * H))); g.eyes = norm(add(V(ey.x, ey.y, ey.z * 0.62), B.f, 0.35)); }
    const gz = S.scan * Math.sin(t * 0.55 + seed) * (0.6 + 0.4 * k) + (o.wave || 0) * 0.35 * (o.waveHand === "R" ? -1 : 1), E = frame(M.yaw + gz);
    return { J, rk, k, look: g.eyes || V(E.f.x, E.f.y, S.chin + 0.18 * (o.wave || 0) + 0.03 * Math.sin(t * 0.8)), yaw: M.yaw, gap: Math.max(M.gapR, M.gapL), turnBy };
  }
  root.WalkStyle = { pose, of, STYLE, pitch };
  if (typeof module === "object" && module.exports) module.exports = root.WalkStyle;
})(typeof window !== "undefined" ? window : globalThis);
