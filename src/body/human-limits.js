/* HUMAN LIMITS (Ryan, Dec 27: "identify all the hips and biological limitations of a human"): no joint of a drawn body goes where a person's
   cannot. Every figure passes HumanLimits.fit last, after all poses and cross-fades (index.html).
   What gives way, in this order: the back arches, the pelvis turns (and tips a little) under the trunk, then a thigh stops at the hip's limit and the knee bends
   to keep the foot near its place, then the foot follows its shin (a planted heel comes up, it never sinks into the court). Chest, shoulders and
   hands are not touched, so a contact point never moves; only an elbow folded past its limit opens, and one too far behind the back swings forward (a free arm with its hand).
   Every limit is a soft stop: it starts EASE degrees early and closes in, so nothing switches on in one frame.
   LIM in degrees. From datasets/anatomy/joints.json (CDC / Soucie, AAOS, 38 CFR 4.71a): hip 130.4 forward, 17.4 back, 40 out, 20 across, 45 turned;
   knee 137.7; elbow 145; trunk 30 to a side, 45 twist, 30 back. ESTIMATED: ankle 45 up under body weight and 72 down, toes 40 beside the knee, a straight knee
   stops the hip at 85 (hamstrings), thighs 115 apart, `hip` = the share of the whole hip used by bend, spread and turn together.
   Angles: flex + forward, abd + away from the other leg, rot + knee turned out, knee 0 = straight, ank + toes up. */
(() => {
  "use strict";
  const D = 180 / Math.PI, HAM = 85, EASE = 7;
  const LIM = { ham: [-999, 0], split: [0, 115], hip: [0, 1.25], flex: [-17.4, 130.4], abd: [-20, 40], rot: [-45, 45], knee: [0, 137.7], side: [-30, 30], twist: [-45, 45], back: [-180, 60], elbow: [0, 145], ank: [-72, 45], toe: [-40, 40], arch: [0, 20] };
  const V = (x, y, z) => ({ x, y, z }), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), mul = (a, k) => V(a.x * k, a.y * k, a.z * k);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.sqrt(dot(a, a)), N = a => mul(a, 1 / (len(a) || 1)), X = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x), as = v => Math.asin(cl(v, -1, 1)) * D, ac = v => Math.acos(cl(v, -1, 1)) * D, perp = (a, n) => add(a, n, -dot(a, n)), ss = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const swing = (v, a, b) => { const k = X(a, b), c = dot(a, b); return c < -0.9999 ? v : add(add(mul(v, c), X(k, v)), k, dot(k, v) / (1 + c)); };   // v turned by the shortest turn from a onto b
  const about = (v, n, a) => { const c = Math.cos(a / D), s = Math.sin(a / D); return add(add(mul(v, c), X(n, v), s), n, dot(n, v) * (1 - c)); };
  const stop = (v, lo, hi, m = EASE) => (v > hi - m ? hi - m * Math.exp(-(v - hi + m) / m) : v < lo + m ? lo + m * Math.exp((v - lo - m) / m) : v);   // a soft stop: never past lo or hi
  /* THE BACK ARCHES TOO: a thigh far behind him is part hip, part spine (a serve's trophy pose). back = the farther-back thigh against the trunk line; the pelvis tips forward under
     the trunk by this much. The spine bends back 30 (joints.json, SOURCED); against the straight line from pelvis to chest that reads as about 20 (ESTIMATED) */
  const archOf = back => cl((-back - 5) * 0.62, 0, LIM.arch[1]), tip = (u, f, e) => { const c = Math.cos(e / D), s = Math.sin(e / D); return { u: add(mul(u, c), f, s), f: add(mul(f, c), u, -s) }; };
  const flexMax = knee => HAM + (LIM.flex[1] - HAM) * cl(knee / 90, 0, 1);
  const angOf = (a, b, n) => Math.atan2(dot(X(a, b), n), dot(a, b)) * D;

  const fore = (th, kf, k) => add(mul(kf, Math.cos(k / D)), th, Math.sin(k / D));  // square to the shin, to the front: the kneecap's direction carried round the bent knee
  /* every angle of one drawn pose. J.arch: how far fit let the back arch; a pose it has not seen yet gets what the thighs suggest */
  function of(J, H) {
    const r = N(sub(J.hipR, J.hipL)), tr = N(sub(J.chest, J.pelvis)), u0 = N(perp(tr, r)), f0 = X(u0, r), o = {};
    o.arch = J.arch != null ? J.arch : archOf(Math.min(...["R", "L"].map(s => { const th = sub(J["knee" + s], J["hip" + s]); return Math.atan2(dot(th, f0), -dot(th, u0)) * D; }))); const { u, f } = tip(u0, f0, o.arch);
    o.side = as(dot(tr, r)); const sr = N(perp(sub(J.shoulderR, J.shoulderL), tr)), hr = N(perp(r, tr)); o.twist = angOf(hr, sr, tr); const cf = X(tr, sr); o.pelvisZ = J.pelvis.z / H;
    for (const s of ["R", "L"]) { const out = s === "R" ? 1 : -1, th = N(sub(J["knee" + s], J["hip" + s])), sh = N(sub(J["ankle" + s], J["knee" + s])), ft = N(sub(J["toe" + s], J["ankle" + s]));
      o["flex" + s] = Math.atan2(dot(th, f), -dot(th, u)) * D; o["abd" + s] = as(out * dot(th, r)); const kn = o["knee" + s] = ac(dot(th, sh)), fw = N(perp(swing(f, mul(u, -1), th), th));
      if (kn > 18) { const kf = N(mul(perp(sh, th), -1)); o["rot" + s] = out * angOf(fw, kf, th); if (Math.abs(dot(ft, sh)) < 0.9) o["toe" + s] = out * angOf(fore(th, kf, kn), N(perp(ft, sh)), sh); }   // a foot pointed along the shin has no heading
      o["ank" + s] = ac(dot(ft, sh)) - 90; o["ham" + s] = o["flex" + s] - flexMax(kn); o["hip" + s] = share(o["flex" + s], o["abd" + s], o["rot" + s] || 0);
      const ua = N(sub(J["elbow" + s], J["shoulder" + s])); o["back" + s] = -as(dot(ua, cf)); o["elbow" + s] = ac(dot(ua, N(sub(J["wrist" + s], J["elbow" + s])))); }
    o.split = ac(dot(N(sub(J.kneeR, J.hipR)), N(sub(J.kneeL, J.hipL)))); return o; }
  const sq = (v, lo, hi) => (v < 0 ? v / lo : v / hi) ** 2, share = (fl, ab, ro) => Math.sqrt(sq(fl, LIM.flex[0], LIM.flex[1]) + sq(ab, LIM.abd[0], LIM.abd[1]) + sq(ro, LIM.rot[0], LIM.rot[1]));

  /* one leg from hip to an ankle target inside its limits. c: { r, u, f } the pelvis; pole = where the kneecap would like to face. free = no stops; th0 = the thigh is already
     decided; kMin = bend the knee at least this far */
  function leg(hip, T, pole, c, out, L1, L2, free, th0, kMin) {
    const d0 = sub(T, hip), dl = len(d0) || 1e-6, dn = mul(d0, 1 / dl), q = cl(dl, Math.abs(L1 - L2) + 0.02 * L1, (L1 + L2) * 0.9995), ca = cl((L1 * L1 + q * q - L2 * L2) / (2 * L1 * q), -1, 1);
    let p = perp(pole, dn); p = len(p) > 1e-4 ? N(p) : N(perp(c.f, dn)); let th = th0 || add(mul(dn, ca), p, Math.sqrt(1 - ca * ca));
    let flex = Math.atan2(dot(th, c.f), -dot(th, c.u)) * D, abd = as(out * dot(th, c.r));
    if (!free) { const f1 = stop(flex, LIM.flex[0], LIM.flex[1]), am = Math.sqrt(cl(1.47 - sq(f1, LIM.flex[0], LIM.flex[1]), 0.1, 1)), a1 = stop(abd, LIM.abd[0] * am, LIM.abd[1] * am); if (f1 !== flex || a1 !== abd) { flex = f1; abd = a1; const ab = abd / D, fl = flex / D; th = add(add(mul(c.r, out * Math.sin(ab)), c.f, Math.cos(ab) * Math.sin(fl)), c.u, -Math.cos(ab) * Math.cos(fl)); } }
    const knee = add(hip, th, L1), a = sub(T, knee), back = perp(a, th), bl = len(back), w = ss((bl / (len(a) || 1) - 0.06) / 0.22), fw = N(perp(swing(c.f, mul(c.u, -1), th), th));
    let kf = N(add(mul(N(perp(pole, th)), 1 - w), bl > 1e-6 ? mul(back, -1 / bl) : fw, w)), rot = out * angOf(fw, kf, th);
    if (!free) { let r1 = stop(rot, LIM.rot[0], LIM.rot[1]); const room = 1.5 - sq(flex, LIM.flex[0], LIM.flex[1]) - sq(abd, LIM.abd[0], LIM.abd[1]), m = 45 * Math.sqrt(Math.max(0.03, room)); if (m < 45) r1 = stop(r1, -m, m, Math.min(EASE, m * 0.5)); if (r1 !== rot) { rot = r1; kf = about(fw, th, out * rot); } }
    let k = Math.atan2(-dot(a, kf), dot(a, th)) * D; if (k < -90) k = 180; k = free ? Math.max(0, k) : cl(k, 0, LIM.knee[1] - 1.5);
    if (!free && flex > HAM - EASE) k = Math.max(k, (flex + 2 - HAM) / (LIM.flex[1] - HAM) * 90);                                       // tight hamstrings: a hip bent this far bends the knee
    if (kMin > k) k = kMin;
    const sh = add(mul(th, Math.cos(k / D)), kf, -Math.sin(k / D));
    return { knee, ankle: add(knee, sh, L2), th, sh, kf, flex, abd, rot, k };
  }
  /* the foot on its shin: ankle and toes inside their limits */
  function foot(L, ft, out) {
    const up = stop(-as(dot(ft, L.sh)), LIM.ank[0], LIM.ank[1] - 4), kf = fore(L.th, L.kf, L.k), pf = perp(ft, L.sh), t0 = len(pf) > 0.05 ? out * angOf(kf, N(pf), L.sh) : 0, t1 = stop(t0, LIM.toe[0], LIM.toe[1]) * ss((len(pf) - 0.05) / 0.25) ;
    return add(mul(about(kf, L.sh, out * t1), Math.cos(up / D)), L.sh, -Math.sin(up / D)); }

  const ex = (v, lo, hi) => { const m = 5, e = v > hi - m ? v - hi + m : v < lo + m ? v - lo - m : 0; return (e / 10) ** 2; };
  const soft = e => e / (1 + e / 1.5);      // a knee turned hopelessly far (a recorded serve's kicking leg, 100 deg) is put right at the knee: the hips do not swing round after it
  /* J in place (new points, never the caller's own). st: his memory { a, b, at }, t: a clock, rk: the racket { g } that rides in hand `hit` */
  function fit(J, H, st, t, rk, hit) {
    const hv = sub(J.hipR, J.hipL), hw = len(hv) / 2, hc = add(J.hipL, hv, 0.5), r0 = N(hv), tr = N(sub(J.chest, J.pelvis)), sr = N(perp(sub(J.shoulderR, J.shoulderL), tr)), legs = [["R", 1], ["L", -1]].map(([s, out]) => {
      const hip = J["hip" + s], kn = J["knee" + s], an = J["ankle" + s], L1 = len(sub(kn, hip)), L2 = len(sub(an, kn)), dn = N(sub(an, hip)), po = perp(sub(kn, hip), dn), ft = sub(J["toe" + s], an);
      return { s, out, an, L1, L2, po: N(po), pw: ss(len(po) / (0.03 * H)), lf: len(ft), ft: N(ft) }; });      // a nearly straight leg says little about its kneecap: then it faces where the pelvis does
    let arch = 0; const at = (a, b) => { let r = V(r0.x * Math.cos(a / D) - r0.y * Math.sin(a / D), r0.x * Math.sin(a / D) + r0.y * Math.cos(a / D), r0.z); r = N(add(r, V(0, 0, 1), Math.tan(b / D))); const u = N(perp(tr, r)), f = X(u, r); return { r, ...(arch ? tip(u, f, arch) : { u, f }) }; };
    const solve = (c, l, T, free, th0, kMin) => leg(add(hc, c.r, l.out * hw), T, add(mul(l.po, l.pw), c.f, 1 - l.pw), c, l.out, l.L1, l.L2, free, th0, kMin);
    arch = J.arch = (c => archOf(Math.min(...legs.map(l => solve(c, l, l.an, true).flex))))(at(0, 0));      // from the pose as it came, so it is as smooth as the pose
    const cost = (a, b) => { const c = at(a, b), G = legs.map(l => solve(c, l, l.an, true)); let e = (a / 60) ** 2 * 0.25 + (b / 12) ** 2 * 0.25 + ex(as(dot(tr, c.r)), LIM.side[0], LIM.side[1]) + ex(angOf(N(perp(c.r, tr)), sr, tr), LIM.twist[0], LIM.twist[1]) + ex(ac(dot(G[0].th, G[1].th)), -99, LIM.split[1]);
      for (const g of G) e += ex(g.flex, LIM.flex[0], flexMax(g.k)) + ex(g.abd, LIM.abd[0], LIM.abd[1]) + soft(ex(g.rot, LIM.rot[0], LIM.rot[1])) * ss((g.k - 8) / 14); return e; };
    let a = 0, b = 0; const dt = st && st.at != null ? t - st.at : 9, warm = dt >= 0 && dt < 0.12; if (warm) { a = st.a; b = st.b; }
    if (cost(0, 0) > 0.0004 || Math.abs(a) + Math.abs(b) > 0.05) for (let it = warm ? 3 : 8; it--;) {     // downhill in turn and tip, from where he was
      const h = 1.5, e0 = cost(a, b), ap = cost(a + h, b), am = cost(a - h, b), g = (ap - am) / (2 * h), k = Math.max((ap + am - 2 * e0) / (h * h), 0.004); a = cl(a - cl(g / k, -14, 14), -65, 65);
      const e1 = cost(a, b), bp = cost(a, b + h), bm = cost(a, b - h), g2 = (bp - bm) / (2 * h), k2 = Math.max((bp + bm - 2 * e1) / (h * h), 0.004); b = cl(b - cl(g2 / k2, -5, 5), -16, 16); }
    else a = b = 0;
    if (warm && dt > 0) { const m = 200 * dt, n = 160 * dt; a = cl(a, st.a - m, st.a + m); b = cl(b, st.b - n, st.b + n); } if (st) { st.a = a; st.b = b; st.at = t; }
    for (let n = 0; n < 2; n++) {                                                                           // whatever the legs would like, the waist never bends or twists further
      const w = as(dot(tr, at(a, b).r)), m = LIM.side[1] - 1; if (Math.abs(w) > m) b = cl(b - Math.sign(w) * (Math.abs(w) - m) * 1.05, -20, 20);
      const v = angOf(N(perp(at(a, b).r, tr)), sr, tr), q = LIM.twist[1] - 1; if (Math.abs(v) > q) a += Math.sign(v) * (Math.abs(v) - q) * 1.05; }
    const c = at(a, b), TT = legs.map(l => l.an), G = legs.map((l, i) => solve(c, l, TT[i])); let wide = false;
    for (let it = 0; it < 4; it++) { const sp = ac(dot(G[0].th, G[1].th)) - (LIM.split[1] - 3); if (sp <= 0) break; wide = true; const ax = N(X(G[0].th, G[1].th)), z = G.map((g, i) => about(g.th, ax, (i ? -1 : 1) * sp * 0.55));      // the thighs close toward each other
      legs.forEach((l, i) => { const g = solve(c, l, TT[i], false, z[i]); G[i] = g; TT[i] = g.ankle; }); }
    legs.forEach((l, i) => { let g = G[i], T = TT[i];
      let ft = foot(g, l.ft, l.out); const az = J.ankleZ || 0.039 * H;
      const under = () => { const fr = N(X(ft, Math.abs(ft.z) > 0.95 ? g.kf : V(0, 0, 1))), fu = X(fr, ft); return az * fu.z - Math.max(0, -ft.z) * 0.72 * l.lf - g.ankle.z; };
      for (let it = 0; it < 4 && !wide; it++) {                                                                     // sole: heel and ball stay on or above the court
        const low = under(); if (low < 0.002 * H) break;
        T = add(T, V(0, 0, low * (1 + 0.6 * it))); g = solve(c, l, T); ft = foot(g, l.ft, l.out); }
      for (let k = g.k + 8; under() > (wide ? 0.01 : 0.03) * H && k < 134; k += 8) { g = solve(c, l, g.ankle, false, g.th, k); ft = foot(g, l.ft, l.out); }      // last resort: the knee bends until the foot is out of the ground
      const s = l.s; J["hip" + s] = add(hc, c.r, l.out * hw); J["knee" + s] = g.knee; J["ankle" + s] = g.ankle; J["toe" + s] = add(g.ankle, ft, l.lf); if (J["heel" + s]) J["heel" + s] = add(g.ankle, ft, -0.4 * l.lf); });
    for (const s of ["R", "L"]) { const S = J["shoulder" + s], E = J["elbow" + s], W = J["wrist" + s], ua = N(sub(E, S)), fa = sub(W, E), l = len(fa), k = ac(dot(ua, fa) / l), k1 = stop(k, -99, LIM.elbow[1], 4); if (k1 === k) continue;
      const e = perp(fa, ua); if (len(e) < 1e-5) continue; const n = N(e), W1 = add(E, add(mul(ua, Math.cos(k1 / D)), n, Math.sin(k1 / D)), l), m = sub(W1, W); J["wrist" + s] = W1; J["hand" + s] = add(J["hand" + s], m); if (rk && s === hit) rk.g = add(rk.g, m); }
    /* an upper arm more than 60 deg behind the chest: the elbow swings forward round the line from shoulder to wrist, the hand stays */
    const cr = N(perp(sub(J.shoulderR, J.shoulderL), tr)), cf = X(tr, cr);
    for (const s of ["R", "L"]) { const S = J["shoulder" + s], v = sub(J["elbow" + s], S), l = len(v), back = -as(dot(v, cf) / l), to = stop(back, -999, LIM.back[1]); if (to === back) continue;
      const n = N(sub(J["wrist" + s], S)), al = dot(v, n), h0 = add(v, n, -al), h = len(h0); if (h < 0.01 * H) continue; const e1 = mul(h0, 1 / h), e2 = X(n, e1), p = dot(e1, cf), q = dot(e2, cf), R = h * Math.hypot(p, q); if (R < 1e-5) continue;
      const ph = Math.atan2(q, p), x = cl((-Math.sin(to / D) * l - al * dot(n, cf)) / R, -1, 1), g = Math.acos(x), t = ph >= 0 ? ph - g : ph + g; if ((ph >= 0) !== (t >= 0)) continue; J["elbow" + s] = add(add(S, n, al), add(mul(e1, Math.cos(t)), e2, Math.sin(t)), h); }
    /* still too far behind (the whole arm is): a free arm comes forward from the shoulder, hand and all; a hand on the racket never moves */
    for (const s of ["R", "L"]) { if (s === hit || J["grip" + s]) continue; const S = J["shoulder" + s], v = sub(J["elbow" + s], S), l = len(v), back = -as(dot(v, cf) / l), to = stop(back, -999, LIM.back[1]); if (back - to < 0.01) continue;
      const a = mul(v, 1 / l), u = N(add(add(a, cf, -dot(a, cf)), tr, -0.15)), b0 = N(add(u, cf, -dot(u, cf))), b = add(mul(b0, Math.cos(to / D)), cf, -Math.sin(to / D)), ax = X(a, b), sn = len(ax), cs = dot(a, b); if (sn < 1e-6) continue; const k = mul(ax, 1 / sn);
      for (const n of ["elbow", "wrist", "hand"]) { const P = J[n + s]; if (!P) continue; const q = sub(P, S); J[n + s] = add(add(add(S, q, cs), X(k, q), sn), k, dot(k, q) * (1 - cs)); } }
    return J; }
  window.HumanLimits = { LIM, HAM, of, fit, leg };
})();
