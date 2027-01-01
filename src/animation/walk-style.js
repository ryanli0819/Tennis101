/* WALK STYLE: whose walk it is. src/animation/walk-gait.js makes the feet, the pace and the hips; this file puts one pro's own body on them for the 3D figures
   (src/body/body3d.js): how he carries his shoulders, arms, head and racket, walking, turning, starting, stopping and standing. The walk-in, the towel break
   and everybody who stands about use it.

   Ryan, Dec 19: "they bounce every single time they take a step ... walk in their own style with their rackets". Ryan, Dec 30: "the walking movements isn't
   fluid ... simulate how the players actually walk". Rebuilt then:
     hips      over the standing leg, solved from the legs (WalkGait.hipsAt), a few centimetres to the side of the foot that carries him
     pelvis    turns with the leg that swings, drops a little on its side; the shoulders turn the other way, a moment later; the head is the calmest part
     arms      from the shoulder, a little behind the opposite leg; the elbow opens on the way back and closes on the way forward, later than the shoulder;
               the hand trails the arm. After the last step the arms swing out once more and hang
     a turn    the eyes go first, then the chest, then the hips, the feet step round under them
     standing  the weight is on one leg, that hip is higher, that shoulder lower, the other knee soft; now and then he changes over; he breathes
   SOURCED: pelvis 5 deg to each side and a drop of 4 (Perry J, Burnfield JM, Gait Analysis, 2nd ed. 2010); the arm swings further back than forward, the elbow
   is straighter behind and more bent in front (same book, chapter on the arms). ESTIMATED: the delays between hips, chest, shoulder, elbow and hand.

   STYLE: one pro in plain numbers, SEEN in his walk-on films (datasets/walkon/gait.json has the clip, the second and how sure it is). What the film did not show is
   GAME-DESIGN, kept inside what the others show (Tien: only a glimpse).
     cadence        steps a minute                              step            length of one step, share of his height (0 = the normal one for his height)
     racketArmDeg   how far the racket arm swings, all the way from back to front, degrees; freeArmDeg the other arm. With his bag on: without it they swing further
     elbowDeg       how bent the elbow is as the arm hangs      armsOutDeg      the arms away from the body
     strap          1 = with his bag on, the free hand holds its strap at the chest
     shoulderRollDeg  shoulders turning to each side, degrees (still 2, some 5, strong 9)
     sway           side to side, 1 = everybody's 2 cm          bounce          up and down, 1 = everybody's 3 to 4 cm
     leanDeg        trunk forward (- = back)                    neckDeg         head pushed forward       chinDeg   where he looks: up +, down -
     toeOutDeg      toes turned out                             width           feet apart, 1 = everybody's (0.5 = nearly on one line)
     scan           how far he looks round at the crowd, rad    carry           how he holds the racket: hang | trail | throat | shoulder | front | tuck
     spin           he spins the racket in his hand now and then                                                                                     */
(function (root) {
  const G = root.WalkGait; if (!G) throw new Error("WalkStyle: src/animation/walk-gait.js must load first");
  const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180, V = (x, y, z) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    len = a => Math.hypot(a.x, a.y, a.z), norm = a => { const l = len(a) || 1; return V(a.x / l, a.y / l, a.z / l); }, mix = (a, b, k) => add(a, sub(b, a), k), cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const BASE = { cadence: 0, step: 0, racketArmDeg: 22, freeArmDeg: 28, elbowDeg: 20, armsOutDeg: 6, strap: 0, shoulderRollDeg: 5, sway: 1, bounce: 1, leanDeg: 2, neckDeg: 0, chinDeg: 0, toeOutDeg: 7, width: 1, scan: 0.25, carry: "hang", spin: 0 };
  const STYLE = {
    /* SEEN in film */
    sinner: { cadence: 106, step: 0.42, racketArmDeg: 10, freeArmDeg: 12, elbowDeg: 34, armsOutDeg: 5, strap: 1, shoulderRollDeg: 2.5, sway: 0.75, leanDeg: 3, chinDeg: -4, toeOutDeg: 8, scan: 0.10, carry: "throat" },      // long quiet steps, hands busy at the chest, cap low (s1 1:58, s1 1:01)
    alcaraz: { cadence: 113, step: 0.40, racketArmDeg: 12, freeArmDeg: 20, elbowDeg: 14, armsOutDeg: 8, shoulderRollDeg: 6, leanDeg: 3, chinDeg: 3, toeOutDeg: 8, bounce: 1.1, scan: 0.45, spin: 1 },                         // chest open, the free arm hangs straight, looks at the stands (s1 2:33, s2 2:09)
    djokovic: { cadence: 113, step: 0.39, racketArmDeg: 20, freeArmDeg: 8, elbowDeg: 20, armsOutDeg: 8, strap: 1, shoulderRollDeg: 5, sway: 0.75, leanDeg: 1, chinDeg: 1, toeOutDeg: 10, scan: 0.20, carry: "throat" },      // upright, a fist on the strap (s2 2:40, s3 0:00)
    nadal: { cadence: 121, step: 0.43, racketArmDeg: 14, freeArmDeg: 16, elbowDeg: 25, armsOutDeg: 12, shoulderRollDeg: 8, bounce: 1.15, leanDeg: 7, neckDeg: 5, chinDeg: -8, toeOutDeg: 8, scan: 0.08, carry: "hang" },       // quick and busy, chest ahead of the hips, eyes on the ground, two bags hold his arms out (s6 0:01, s6 0:46). His step in film is .47; .43 keeps his knees straight enough
    zverev: { cadence: 107, step: 0.40, racketArmDeg: 15, freeArmDeg: 14, elbowDeg: 24, armsOutDeg: 15, shoulderRollDeg: 5, bounce: 0.9, leanDeg: -1, chinDeg: 3, toeOutDeg: 12, scan: 0.15, carry: "hang" },                 // chest out, arms carried wide (s9 1:14)
    shelton: { cadence: 112, step: 0.39, racketArmDeg: 15, freeArmDeg: 16, elbowDeg: 32, armsOutDeg: 10, shoulderRollDeg: 9, sway: 1.2, leanDeg: 4, neckDeg: 5, chinDeg: -3, toeOutDeg: 6, width: 0.55, scan: 0.35, carry: "shoulder" },      // big shoulders, feet almost on one line (g3 0:14, g2 0:32)
    "de-minaur": { cadence: 110, step: 0.41, racketArmDeg: 14, freeArmDeg: 18, elbowDeg: 25, armsOutDeg: 11, shoulderRollDeg: 5, sway: 0.75, bounce: 0.95, leanDeg: 3, chinDeg: -7, toeOutDeg: 8, scan: 0.08, carry: "throat" },              // light, both arms clear of the body, watches the ground (g5 1:59, g6 0:42)
    "auger-aliassime": { cadence: 111, step: 0.40, racketArmDeg: 14, freeArmDeg: 16, elbowDeg: 20, armsOutDeg: 7, shoulderRollDeg: 3, sway: 0.75, bounce: 0.9, leanDeg: 0, chinDeg: 5, toeOutDeg: 7, scan: 0.35, carry: "hang" },            // very upright, long neck, looks at the stands (g5 1:50, g9 0:17)
    fritz: { cadence: 111, step: 0.40, racketArmDeg: 12, freeArmDeg: 24, elbowDeg: 15, armsOutDeg: 9, shoulderRollDeg: 5, leanDeg: 0, chinDeg: 4, toeOutDeg: 12, scan: 0.18, carry: "hang" },                                    // chest out, chin up, a long free arm (g7 0:05)
    kyrgios: { cadence: 117, step: 0.38, racketArmDeg: 15, freeArmDeg: 12, elbowDeg: 34, armsOutDeg: 9, strap: 1, shoulderRollDeg: 9, sway: 1.5, leanDeg: 6, neckDeg: 7, chinDeg: -8, toeOutDeg: 9, scan: 0.30, carry: "shoulder", spin: 1 },  // slouched, shoulders forward, chin down, looks about (g8 0:05; 117 steps a minute there, but pacing up and down at 69: in between)
    medvedev: { cadence: 110, step: 0.42, racketArmDeg: 10, freeArmDeg: 30, elbowDeg: 34, armsOutDeg: 6, shoulderRollDeg: 5, bounce: 0.9, leanDeg: 4, neckDeg: 7, chinDeg: -5, toeOutDeg: 10, scan: 0.10, carry: "trail" },      // lazy and lanky, the free hand floats out in front (g9 0:39, g9 0:02)
    cobolli: { cadence: 103, step: 0.39, racketArmDeg: 14, freeArmDeg: 18, elbowDeg: 30, armsOutDeg: 6, shoulderRollDeg: 6, bounce: 0.9, leanDeg: 2, chinDeg: -3, toeOutDeg: 12, width: 0.55, scan: 0.25 },                // unhurried, long arms hang close, feet almost on one line (g15 1:34, g17 0:05)
    fils: { cadence: 107, step: 0.39, racketArmDeg: 13, freeArmDeg: 18, elbowDeg: 25, armsOutDeg: 13, shoulderRollDeg: 8, sway: 1.3, leanDeg: 2, toeOutDeg: 10, scan: 0.2, carry: "hang" },                   // heavy shoulders, arms wide, the racket hangs straight down (g17 0:42)
    tiafoe: { cadence: 111, step: 0.39, racketArmDeg: 22, freeArmDeg: 36, elbowDeg: 20, armsOutDeg: 9, shoulderRollDeg: 9, sway: 1.2, bounce: 1.1, leanDeg: 4, chinDeg: 3, toeOutDeg: 10, scan: 0.7, carry: "shoulder" },   // chest forward, a long free arm that swings far, enjoys the crowd (g2 0:27, g12 0:00)
    jodar: { cadence: 108, step: 0.42, racketArmDeg: 15, freeArmDeg: 25, elbowDeg: 38, armsOutDeg: 7, shoulderRollDeg: 5, leanDeg: 2, neckDeg: 3, chinDeg: -6, toeOutDeg: 10, scan: 0.12, carry: "front" },                   // long and relaxed, head bowed, looks at his strings (g18 2:14, g18 3:47)
    paul: { cadence: 115, step: 0.42, racketArmDeg: 15, freeArmDeg: 30, elbowDeg: 36, armsOutDeg: 8, shoulderRollDeg: 6, leanDeg: 3, chinDeg: -6, toeOutDeg: 8, scan: 0.15, carry: "hang" },                               // loose, the free arm swings up to the belly, cap low (g15 2:17)
    lehecka: { cadence: 101, step: 0.40, racketArmDeg: 6, freeArmDeg: 6, elbowDeg: 40, armsOutDeg: 7, shoulderRollDeg: 2.5, sway: 0.75, bounce: 0.9, leanDeg: 4, chinDeg: -7, toeOutDeg: 10, scan: 0.06, carry: "front" },                 // slow, racket level in front of the waist, fingers on the strings, head bowed (g16 0:10, g16 3:06)
    mensik: { cadence: 108, step: 0.41, racketArmDeg: 24, freeArmDeg: 30, elbowDeg: 32, armsOutDeg: 6, shoulderRollDeg: 5, leanDeg: 3, chinDeg: -3, scan: 0.15, carry: "throat" },                                           // both arms swing freely (g11 4:33)
    "davidovich-fokina": { cadence: 115, step: 0.39, racketArmDeg: 16, freeArmDeg: 22, elbowDeg: 36, armsOutDeg: 11, shoulderRollDeg: 8, sway: 1.2, bounce: 1.15, leanDeg: 3, chinDeg: 1, toeOutDeg: 12, scan: 0.5, spin: 1 },           // restless, arms wide, looks about (g18 4:45, g18 5:19)
    nakashima: { cadence: 109, step: 0.385, racketArmDeg: 24, freeArmDeg: 28, elbowDeg: 25, armsOutDeg: 8, shoulderRollDeg: 4, sway: 0.75, bounce: 0.9, leanDeg: 2, scan: 0.06, carry: "throat" },                         // calm, both arms swing freely, looks straight ahead (g11 1:18)
    tien: { cadence: 112, step: 0.385, racketArmDeg: 14, freeArmDeg: 15, elbowDeg: 30, armsOutDeg: 5, shoulderRollDeg: 4, sway: 0.8, bounce: 0.9, leanDeg: 2, neckDeg: 3, chinDeg: -5, scan: 0.12, carry: "front" },      // only a glimpse: small arms, eyes down (g11 1:37); his pace is GAME-DESIGN
    federer: { cadence: 118, step: 0.40, racketArmDeg: 9, freeArmDeg: 10, elbowDeg: 24, armsOutDeg: 5, strap: 1, shoulderRollDeg: 2.5, sway: 0.75, bounce: 0.85, leanDeg: 2, toeOutDeg: 10, scan: 0.2 },            // quick, upright and very still, a hand on the strap, eyes ahead (g14 1:42, g13 0:07)
  };
  const cache = new Map(), of = (id, carry) => { const k = carry ? id + "|" + carry : id; let s = cache.get(k); if (!s) cache.set(k, s = Object.freeze({ ...BASE, ...(STYLE[id] || {}), ...(carry ? { carry } : {}) })); return s; };      // carry: hold the racket another way than he usually does (a scene's choice)
  /* the foot pushes off without pointing further than an ankle can (joints.json): from 58 deg it gets stiffer, never past 68 */
  const point = (d, shin) => { const c = dot(d, shin), p = Math.asin(clamp(c, -1, 1)) / DEG; if (p <= 58) return d; const q = (58 + 10 * (1 - Math.exp((58 - p) / 10))) * DEG; return add(V(shin.x * Math.sin(q), shin.y * Math.sin(q), shin.z * Math.sin(q)), norm(add(d, shin, -c)), Math.cos(q)); };
  const L1 = 0.2455, L2 = 0.246, A1 = 0.172, A2 = 0.185;                                  // shares of his height, as in body3d.js
  const ik = (a, t, l1, l2, pole) => { const d = sub(t, a), L = clamp(len(d), Math.sqrt(l1 * l1 + l2 * l2 - 1.597 * l1 * l2), (l1 + l2) * 0.998)      /* never folded past 143 deg: joints.json, elbow 144.6 */, u = norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = norm(add(pole, u, -dot(pole, u))); return { mid: add(add(a, u, l1 * c), p, l1 * Math.sqrt(1 - c * c)), end: add(a, u, L) }; };
  /* M[n] follows `to` like a hand on a spring with no swing-back: it starts and stops softly, whatever `to` does. w: how quick */
  function chase(M, n, to, w, dt, ang) { const v = n + "V"; if (M[n] == null) { M[n] = to; M[v] = 0; return to; } const x = ang ? wrap(M[n] - to) : M[n] - to, q = (M[v] + w * x) * dt, e = Math.exp(-w * dt); M[v] = (M[v] - w * q) * e; return (M[n] = to + (x + q) * e); }
  const mem = new Map(), BAGLESS = 16;                                                        // GAME-DESIGN: with no bag on, an arm swings half as far as with it plus this, degrees

  /* pose(slot, id, H, st, o) -> { J, rk: { g, u, n }, look, k }
     st: his WalkGait state   o: { face (heading he turns to when he stops, rad, 0 = +y), hand: "R" | "L" (racket), racket, wave 0..1, waveHand, low 0..1 (the racket comes down off the shoulder), free 0..1 (the second
     hand lets go of the racket, which comes down to his side: he is about to wave), hands: { R, L } fixed points: { x, y, z } and, for a hand on its way, w 0..1 (how much of it), aim (where the fingers point), palm (where
     the palm faces), curl; bend 0..1: he leans over something low in front of him; rest -1..1: his weight on his left (-) or right (+) leg (none: he changes over by himself); look { x, y, z, w }: a point in the world his
     eyes follow; carry: the way he holds the racket here; bag "R" | "L": the shoulder his bag hangs on;
     steps: st is only a place and a time (the towel break): he stands there and steps round when o.face changes } */
  function pose(slot, id, H, st, o) {
    const S = of(id, o.carry), bd = clamp(o.bend || 0, 0, 1); let M = mem.get(slot); if (!M) mem.set(slot, M = { t: 1e9 });
    const cut = st.t < M.t || M.st !== st, dt = cut ? 0 : Math.min(0.1, st.t - M.t); if (cut) { M.st = st; for (const n of ["sw", "cy", "ly", "ac", "sp", "rs"]) M[n] = null; } M.t = st.t;
    let g0 = st; if (o.steps) { g0 = M.g || (M.g = G.make()); if (cut) { g0.style = S; g0.id = id.length * 1.7; G.stand(g0, st.x, st.y, H, o.face); } g0.face = o.face; if (dt > 0) G.advance(g0, dt, H, st.x, st.y); }
    else { if (st.face == null && !(st.p.D > 0)) G.stand(st, st.x, st.y, H, o.face); st.face = o.face; }                     // just put here: he already faces the right way
    st = g0;
    const f = st.f, t = st.t, seed = (st.id || id.length) * 1.7, br = Math.sin(t * 1.6 + seed), e = clamp(st.e, 0, 1), k = Math.min(1, st.k), sw = chase(M, "sw", k, 5.5, dt), idle = 1 - e;      // e: how much he is stepping; sw: how much the arms swing (they go on once after the last step)
    const yaw = st.yaw, cy = chase(M, "cy", G.yawAt(st, t + 0.10), 14, dt, 1), ly = chase(M, "ly", G.yawAt(st, t + 0.26), 9, dt, 1), ac = chase(M, "ac", clamp(st.acc, -1.6, 1.6), 8, dt);                                    // eyes, chest, hips: in that order into a turn
    const frame = a => { const c = Math.cos(a), s = Math.sin(a); return { r: V(c, s, 0), f: V(-s, c, 0) }; }, B = frame(yaw), Bc = frame(cy), UP = V(0, 0, 1), at = (o0, F, r, fw, z) => add(add(add(o0, F.r, r * H), F.f, fw * H), UP, z * H);
    const J = { ankleZ: G.BODY.AZ * H }, c1 = Math.cos(TAU * f), s1 = Math.sin(TAU * (f - 0.05));
    /* THE PELVIS: over the foot that carries him (side: + = to his left), as high as his legs let it be */
    const rst = chase(M, "rs", (o.rest != null ? o.rest * 0.85 - 0.15 * st.w1 : -0.8 * st.w1), 3, dt) * idle, side = 0.0115 * S.sway * e * s1 - 0.024 * rst, drop = 0.0036 * e * s1 - 0.0065 * rst, rot = 5 * DEG * k * c1, Pf = frame(yaw - rot);
    const flat = at(V(st.x, st.y, 0), B, -side, st.fw - 0.075 * bd, 0), hl = at(flat, Pf, -0.052, 0, 0), hr = at(flat, Pf, 0.052, 0, 0), z = G.hipsAt(st, hl.x, hl.y, hr.x, hr.y, drop, -drop, S.bounce, 0.045 * bd - 0.0006 * br).z, pel = J.pelvis = add(flat, UP, z * H);      // bent over: the hips go back and down, so his weight stays over his feet
    /* THE LEGS: hip and ankle are known, the knee points where the foot and the hips point */
    for (const [n, sd] of [["R", 1], ["L", -1]]) {
      const F = sd < 0 ? st.L : st.R, hip = J["hip" + n] = at(pel, Pf, sd * 0.052, 0, sd < 0 ? drop : -drop), D = frame(F.yaw), dir = V(D.f.x * Math.cos(F.pitch), D.f.y * Math.cos(F.pitch), Math.sin(F.pitch)), an = V(F.x, F.y, F.z);
      const K = ik(hip, an, L1 * H, L2 * H, add(mix(D.f, Pf.f, 0.5), UP, 0.0001)); J["knee" + n] = K.mid; J["ankle" + n] = K.end; J["toe" + n] = add(K.end, point(dir, norm(sub(K.end, K.mid))), 0.1 * H); M["gap" + n] = len(sub(K.end, an)); }
    /* THE TRUNK: leaning a little into a start and back into a stop, forward a touch at each heel strike; over the hips, less to the side than they are; the shoulders turn against the hips a moment later. The head is quieter still */
    const ro = S.shoulderRollDeg * DEG * sw * Math.cos(TAU * (f - 0.045)), Cf = frame(cy + ro), l = S.leanDeg * DEG * (0.6 + 0.4 * k) + 0.030 * ac + 0.012 * k * Math.cos(2 * TAU * (f - 0.03)) + 0.005 * idle * Math.sin(t * 0.83 + seed) + 0.80 * bd, upv = norm(add(add(UP, Bc.f, Math.sin(l)), Bc.r, 0.012 * S.sway * e * s1 - 0.052 * rst)), ch = J.chest = add(pel, upv, 0.29 * H);
    J.headTop = add(ch, norm(add(add(UP, Bc.f, l * 0.9 + 0.02 + S.neckDeg * DEG), Bc.r, 0.030 * S.sway * e * s1 + 0.022 * rst)), 0.18 * H);
    const dip = S.shoulderRollDeg * 0.0006 * e * s1 - 0.0045 * rst, breath = 0.0012 * br;                                      // the shoulder over the standing leg is the lower one
    /* THE ARMS */
    const free = o.hand === "R" ? "L" : "R", g = {}, spinT = S.spin ? ease(((t + seed) % 3.4) / 0.55) * TAU : 0, hold = chase(M, "sp", S.strap && o.bag ? 1 : 0, 6, dt); let rk = null;
    for (const [n, sd] of [["R", 1], ["L", -1]]) { const hx = o.hands && o.hands[n], hw = hx ? (hx.w == null ? 1 : clamp(hx.w, 0, 1)) : 0;
      const wave1 = u => { const a = Math.cos(TAU * (f - u)); return sd * a; }, mine = o.racket && n === o.hand; let sh = J["shoulder" + n] = add(at(ch, Cf, sd * 0.112, 0, 0), UP, (sd * dip + breath) * H);
      /* c: the shoulder, 0.04 of a stride behind the leg; ce: the elbow, 0.10 behind that; both + = in front */
      const deg = mine ? S.racketArmDeg : S.freeArmDeg, A = (o.bag ? deg : Math.max(deg, deg / 2 + BAGLESS)) / 2 * DEG * sw, c = wave1(0.04), ce = wave1(0.13), th = -0.035 - 0.10 * A + A * (c + 0.10 * (2 * c * c - 1)) + 0.012 * Math.sin(t * 0.7 + seed + sd) * idle, bend = S.elbowDeg * DEG * (0.8 + 0.2 * sw) + A * (0.30 + 0.62 * ce), fa = th + bend, out = Math.tan(S.armsOutDeg * DEG) + 0.008 * br;
      let el0 = add(sh, norm(add(add(V(0, 0, -Math.cos(th)), Bc.f, Math.sin(th)), Cf.r, sd * out)), A1 * H), hd0 = add(el0, norm(add(add(V(0, 0, -Math.cos(fa)), Bc.f, Math.sin(fa)), Cf.r, sd * (out * 0.35 - 0.03 - 0.10 * Math.max(0, bend - 0.4)))), A2 * H);      // a bent forearm also turns in, across the belly
      if (!mine && hold > 0.001) { const near = o.bag === n, q = ik(sh, near ? at(ch, Cf, sd * 0.072, 0.084, -0.078 + 0.003 * c * sw) : at(ch, Cf, sd * 0.022, 0.083, -0.155 + 0.003 * c * sw), A1 * H, A2 * H, add(add(V(0, 0, -1), Cf.f, -0.45), Cf.r, sd * 0.5)),      // his fist on the strap: high on that shoulder, or where it crosses his chest
        E = ik(sh, mix(hd0, q.end, hold), A1 * H, A2 * H, add(add(V(0, 0, -1), Cf.f, -0.45), Cf.r, sd * 0.5)); el0 = mix(el0, E.mid, clamp(hold / 0.3, 0, 1)); hd0 = E.end; }
      let hand = hd0, pole = add(add(V(0, 0, -0.4), B.f, -1), Cf.r, sd * 0.35), el = el0, fixed = false;
      if (mine) {
        const n0 = V(Cf.r.x, Cf.r.y, 0); let u = null, nn = n0;
        if (S.carry === "shoulder") { const lo = ease(o.low || 0); hand = at(ch, Cf, sd * 0.128, 0.128 + 0.008 * c * sw + 0.05 * lo, -0.118 - 0.06 * lo); u = norm(add(add(UP, Cf.f, -0.92 + 1.75 * lo), Cf.r, sd * 0.16 * (1 - lo))); fixed = true; pole = add(add(V(0, 0, -1), Cf.f, -0.25), Cf.r, sd * 0.45); nn = norm(cross(u, Cf.r)); }
        else if (S.carry === "front") { const fr = ease(o.free || 0); hand = add(at(ch, Cf, sd * 0.085, 0.135, -0.262), UP, 0); u = norm(add(add(V(0, 0, 0.42), Cf.r, -sd), Cf.f, 0.30)); fixed = fr < 1; nn = norm(add(V(Cf.f.x, Cf.f.y, 0), UP, 0.5)); g.hold = add(hand, u, 0.27);
          if (fr > 0) { const a = 0.62 - 0.7 * A * c, u1 = norm(add(add(V(0, 0, -Math.sin(a)), Bc.f, Math.cos(a)), Cf.r, sd * 0.10)); hand = fr < 1 ? add(mix(hand, add(hd0, Cf.r, sd * 0.012 * H), fr), Cf.f, 0.10 * Math.sin(PI * fr)) : hand; if (fr === 1) hand = hd0; u = norm(add(mix(u, u1, fr), Cf.f, 0.5 * Math.sin(PI * fr))); nn = norm(mix(nn, n0, fr)); } }
        else if (S.carry === "tuck") { hand = at(ch, Cf, sd * 0.152, 0.150 + 0.010 * c * sw, -0.205); u = norm(add(add(V(0, 0, 0.10), Cf.f, -1), Cf.r, sd * 0.04)); fixed = true; pole = add(add(V(0, 0, -0.6), Cf.f, -1), Cf.r, sd * 0.2); }
        else if (S.carry === "throat") { const a = 0.10 - 0.35 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a) - 0.06), Bc.f, Math.cos(a)), Cf.r, sd * 0.05)); }
        else if (S.carry === "trail") { const a = 0.72 + 0.4 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a)), Bc.f, -Math.cos(a)), Cf.r, sd * 0.16)); }
        else { const a = 0.62 - 0.7 * A * c; u = norm(add(add(V(0, 0, -Math.sin(a)), Bc.f, Math.cos(a)), Cf.r, sd * 0.10)); }
        if (spinT && !fixed) { const v = norm(cross(u, nn)), w = cross(v, u); nn = add(V(w.x * Math.cos(spinT), w.y * Math.cos(spinT), w.z * Math.cos(spinT)), v, Math.sin(spinT)); }
        if (!fixed) hand = add(hand, Cf.r, sd * 0.012 * H);
        rk = { u, n: nn, throat: S.carry === "throat" };
      }
      /* STRAIGHTENING THE STRINGS (Ryan, Dec 27: "emphasize their hands"): the racket comes up across the chest, the other hand picks at the strings. The face turns a little
         toward the free hand (Dec 30), so that hand reaches the front of the strings with a comfortable wrist; the head of the racket stays 25 cm in front of the chest */
      const sg = o.strings ? ease(o.strings) : 0; if (mine && sg > 0) { hand = mix(hand, at(ch, Cf, sd * 0.085, 0.162, -0.256), sg); rk.u = norm(mix(rk.u, norm(add(add(V(0, 0, 0.70), Cf.r, -sd * 0.71), Cf.f, -0.10)), sg)); const n1 = mix(rk.n, add(V(Cf.r.x * -sd * 0.45, Cf.r.y * -sd * 0.45, 0), Cf.f, 0.87), sg); rk.n = norm(add(n1, rk.u, -dot(n1, rk.u))); rk.throat = false; fixed = true; g.str = sg; }
      if (hw > 0) { hand = hw < 1 ? mix(hand, hx, hw) : V(hx.x, hx.y, hx.z); fixed = true; pole = hx.w == null ? add(add(V(0, 0, -0.5), B.f, -0.6), Cf.r, sd) : add(add(V(0, 0, -1), B.f, -0.5), Cf.r, sd * 0.4); }
      /* THE WAVE: each bone turns at its own joint. The elbow leads out and up to the height of the shoulder, the forearm swings up in FRONT of him on the way (never past the hip),
         then waves from the elbow, about 85 degrees bent, clear of his head (angles ESTIMATED from the walk-on films in walkon-data.js) */
      const wv = n === (o.waveHand || free) ? clamp(o.wave || 0, 0, 1) : 0; if (wv > 0) { const w1 = Math.sin(t * 8.4), w2 = Math.sin(t * 8.4 - 0.75), wu = ease(wv / 0.9), wf = ease((wv - 0.06) / 0.94), arc = (a, m, c, w) => norm(add(add(V(a.x * (1 - w) * (1 - w), a.y * (1 - w) * (1 - w), a.z * (1 - w) * (1 - w)), m, 1.3 * w * (1 - w)), c, w * w)), dir = (r, f, z) => norm(add(add(V(0, 0, z), Cf.r, sd * r), Cf.f, f));
        sh = J["shoulder" + n] = add(sh, UP, 0.010 * H * wu); const up = arc(norm(sub(el0, J["shoulder" + n])), dir(0.75, 0.45, -0.55), dir(0.86, 0.34, 0.04 + 0.03 * w1), wu), fo = arc(norm(sub(hd0, el0)), dir(0.25, 1, 0.05), dir(0.06 + 0.27 * w1, 0.10, 1), wf);
        el = add(sh, up, A1 * H); hand = add(el, fo, A2 * H);
        g.wave = { n, w: wf, aim: norm(add(add(UP, Cf.r, sd * (0.04 + 0.40 * w2)), Cf.f, 0.12)), palm: norm(add(V(Cf.f.x, Cf.f.y, 0), UP, 0.05)) }; }                              // open palm to the crowd, the hand a little behind the arm
      if (!mine && !(hx && hx.w == null)) (g.loose = g.loose || {})[n] = { v: -sd * Math.sin(TAU * (f - 0.10)) * A, c: ce, sd };
      if (fixed) { const E = ik(sh, hand, A1 * H, A2 * H, pole), q = clamp(hw / 0.3, 0, 1); el = !mine && !wv && q < 1 ? mix(el0, E.mid, q) : E.mid; hand = E.end; }
      J["elbow" + n] = el; J["hand" + n] = hand; J["wrist" + n] = mix(el, hand, 0.82);
      if (g.loose && g.loose[n]) { const L = g.loose[n], fo = norm(sub(hand, el)), ww = g.wave && g.wave.n === n ? g.wave.w : 0;       // a loose wrist: the hand trails the arm, the fingers open on the way back and close a little coming forward
        let a0 = norm(add(add(add(fo, Bc.f, -0.85 * L.v + 0.06), Cf.r, -L.sd * 0.05), UP, -0.10)), c0 = 0.30 + 0.13 * L.c * sw + 0.02 * br, pm = null; if (hold > 0.001) { a0 = norm(mix(a0, norm(add(add(fo, Cf.r, -sd * 0.25), UP, 0.35)), hold)); c0 += (0.86 - c0) * hold; pm = V(-Cf.f.x * 0.8 - Cf.r.x * sd * 0.6, -Cf.f.y * 0.8 - Cf.r.y * sd * 0.6, 0); }
        J["aim" + n] = ww ? norm(mix(a0, g.wave.aim, ww)) : a0; J["curl" + n] = c0 * (1 - ww) + 0.15 * ww; if (pm) { const p2 = ww ? mix(pm, g.wave.palm, ww) : pm; J["palm" + n] = { ...norm(p2), w: Math.max(hold * (1 - ww), ww) }; } else if (ww) J["palm" + n] = { ...g.wave.palm, w: ww };
        if (hw > 0) { J["aim" + n] = norm(mix(J["aim" + n], hx.aim || fo, hw)); if (hx.curl != null) J["curl" + n] += (hx.curl - J["curl" + n]) * hw; if (hx.palm) J["palm" + n] = { x: hx.palm.x, y: hx.palm.y, z: hx.palm.z, w: hw }; } }
      if (mine) { rk.g = rk.throat ? add(hand, rk.u, -0.25) : hand; J["grip" + n] = 1; } }
    const fx = o.hands && o.hands[free], hk = g.hold && !g.str ? (1 - ease((o.free || 0) / 0.45)) * (fx ? fx.w == null ? 0 : 1 - ease(fx.w) : 1) : 0;                  // the second hand on the throat; it lets go before he waves or takes something else
    if (hk > 0) { if (hk > 0.6) { rk.hand2 = free; rk.at2 = 0.27; } const sd = free === "R" ? 1 : -1, d = sub(rk.g, J["hand" + o.hand]), E = ik(J["shoulder" + free], mix(J["hand" + free], add(g.hold, d), hk), A1 * H, A2 * H, add(add(V(0, 0, -1), Cf.f, -0.2), Cf.r, sd * 0.6)); J["elbow" + free] = E.mid; J["hand" + free] = E.end; J["wrist" + free] = mix(E.mid, E.end, 0.82); if (hk > 0.6) J["grip" + free] = 1; }
    /* one string at a time: thumb and forefinger hold it, push it straight, let go and take the next one, 0.46 s each (ESTIMATED from pros between points). The palm stays 5 cm in front of the strings:
       body3d.js builds the hand from the point where the two tips meet (rk.pin) */
    if (g.str) { const sd = free === "R" ? 1 : -1, e = g.str, q = t / 0.46, i = Math.floor(q), r = q - i, go = ease((r - 0.60) / 0.40), spot = j => { const m = ((j % 8) + 8) % 8; return [(m < 5 ? m : 8 - m) * 0.017 - 0.030, 0.014 * Math.sin(j * 2.1) + 0.012]; }, a = spot(i), c = spot(i + 1), side = norm(cross(rk.u, rk.n)), sv = side.x * Cf.r.x * sd + side.y * Cf.r.y * sd > 0 ? 1 : -1;
      const p = add(add(add(rk.g, rk.u, 0.5175 + a[0] + (c[0] - a[0]) * go), side, sv * (a[1] + (c[1] - a[1]) * go + 0.004 * Math.sin(PI * clamp(r / 0.6, 0, 1)))), rk.n, 0.0105 * H + 0.014 * Math.sin(PI * go)), inw = norm(add(V(-sd * Cf.r.x, -sd * Cf.r.y, 0), rk.n, sd * (Cf.r.x * rk.n.x + Cf.r.y * rk.n.y))), dn = norm(add(V(inw.x * 0.84, inw.y * 0.84, inw.z * 0.84), UP, 0.46)), pm = norm(add(V(-rk.n.x, -rk.n.y, -rk.n.z), UP, 0.50));
      const W = add(add(p, dn, -0.066 * H), pm, -0.036 * H), E = ik(J["shoulder" + free], mix(J["wrist" + free], W, e), A1 * H, A2 * 0.82 * H, add(add(V(0, 0, -1), Cf.f, -0.25), Cf.r, sd * 0.75)); J["elbow" + free] = E.mid; J["wrist" + free] = E.end; J["hand" + free] = add(E.end, dn, 0.036 * H); delete J["aim" + free]; J["curl" + free] = 0.5; rk.pin = { hand: free, p, dn, pm }; const ey = norm(sub(p, add(ch, UP, 0.11 * H))); g.eyes = norm(add(V(ey.x, ey.y, ey.z * 0.62), B.f, 0.35)); }
    const gz = (1 - 0.8 * (g.str || 0)) * S.scan * Math.sin(t * 0.55 + seed) * (0.6 + 0.4 * k) + (o.wave || 0) * 0.35 * (o.waveHand === "R" ? -1 : 1), E = frame(ly + gz); let look = V(E.f.x, E.f.y, Math.tan(S.chinDeg * DEG) + 0.18 * (o.wave || 0) + 0.02 * Math.sin(t * 0.8 + seed) - 0.75 * bd);
    if (g.eyes) look = norm(mix(norm(look), g.eyes, g.str)); if (o.look && o.look.w > 0) look = norm(mix(norm(look), norm(sub(o.look, at(ch, B, 0, 0.02, 0.13))), clamp(o.look.w, 0, 1)));      // his eyes: out of the head, 13 % of his height over the shoulders
    return { J, rk, k, look, yaw, gap: Math.max(M.gapR, M.gapL), turnBy: wrap(cy - yaw) };
  }
  root.WalkStyle = { pose, of, STYLE, BASE };
  if (typeof module === "object" && module.exports) module.exports = root.WalkStyle;
})(typeof window !== "undefined" ? window : globalThis);
