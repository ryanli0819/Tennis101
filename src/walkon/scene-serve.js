/* FIRST BALL (shot F, 16.4 to 21.0 s): the server comes to his line, the ball kid feeds him a ball with one bounce, the camera rises into the match.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only.

   Everything hangs on ONE moment, T.catch: the walk is played through once in numbers when the shot starts, so he begins exactly as far back as his own
   pace needs to meet the ball there (Kyrgios strolls, Nadal runs: both catch it at 18.35 s). He turns round on a small half circle of real steps.
   HAND-OVER: the kid IS the match's own ball kid (src/court/ball-kids.js) and goes home to his wall; both players ease into the pose the match itself
   would draw (matchPose, index.html), the ball lies in the hand the match keeps it in (heldBall), the shadows are the match's. So nothing changes at 21.0 s.
   Places and times: GAME-DESIGN. The arm snapped up with the ball: SOURCED (s14), one bounce to the player: s13 (walkon-data.js). Bounce heights: 9.81 m/s2. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-serve: src/walkon/walkon-scene.js must load first");
  const T = { cut: 16.4, up: 16.6, wind: 17.30, go: 17.47, release: 17.65, catch: 18.35, home: 18.05, settle: 19.95, set: 20.85 }, G = 9.81, BR = 0.033;
  const V = (x, y, z = 0) => ({ x, y, z }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    len = a => Math.hypot(a.x, a.y, a.z), norm = a => { const l = len(a) || 1; return V(a.x / l, a.y / l, a.z / l); }, mix = (a, b, k) => add(a, sub(b, a), k), perp = (a, u) => add(a, u, -dot(a, u)),
    clamp01 = u => (u < 0 ? 0 : u > 1 ? 1 : u), ss = u => { u = clamp01(u); return u * u * (3 - 2 * u); }, step = (t, a, b) => ss((t - a) / (b - a)), UP = V(0, 0, 1);

  /* ---------- where they walk ---------- */
  const route = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return { pts, L, i: 0, all: L[L.length - 1] }; };
  /* the server, seen from his own end (he plays toward +y): down to his line, half a circle of radius r behind it, up to his spot facing the net */
  function hook(P, r) {
    const A = [], y0 = P.y - 0.3; for (let y = P.y + 8.6; y > y0; y -= 0.05) A.push(V(P.x - 2 * r, y));
    for (let a = 0; a < Math.PI; a += 0.05 / r) A.push(V(P.x - r - r * Math.cos(a), y0 - r * Math.sin(a))); const line = A.length; for (let y = y0; y < P.y; y += 0.05) A.push(V(P.x, y)); A.push(V(P.x, P.y));
    return Object.assign(route(A), { bend: Math.round(8.9 / 0.05), line }); }
  /* the receiver: from the towel in the corner, in a gentle bend, up to his spot */
  function corner(P) {
    const sd = Math.sign(P.x) || 1, A = [], B = V(P.x + sd * 1.5, P.y - 2.3), M = V(P.x, P.y - 1.1); for (let k = 90; k > 0; k--) A.push(add(B, norm(sub(B, M)), k * 0.05));
    for (let u = 0; u < 1; u += 0.02) A.push(mix(mix(B, M, u), mix(M, P, u), u)); A.push(V(P.x, P.y)); return route(A); }
  /* where to put the next step: a point a little ahead on the route, as far away as the way still is (WalkGait slows down over the last half metre) */
  function ahead(R, p) { const n = R.pts.length - 1; while (R.i < n && Math.hypot(R.pts[R.i].x - p.x, R.pts[R.i].y - p.y) < 0.26) R.i++; const q = R.pts[R.i]; if (R.i === n) return q;
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, rem = d + R.all - R.L[R.i]; return V(p.x + (q.x - p.x) / d * rem, p.y + (q.y - p.y) / d * rem); }
  /* walk it once in numbers: the start that brings him to R.pts[at] at `sec` seconds, and how he stands there */
  function rehearse(R, P, mode, at, sec) {
    const st = WalkGait.make(), H = P.heightM, w = root.WalkStyle ? WalkStyle.of(P.id) : null, log = []; if (w) { st.sk = w.sk; st.ck = w.ck; } const a = R.pts[0], q = R.pts[1];
    WalkGait.seed(st, a.x, a.y, q.x - a.x, q.y - a.y, H, mode); R.i = 0; for (let k = 0; k < 2400 && R.i < at; k++) { const g = ahead(R, st); WalkGait.advance(st, 1 / 60, H, g.x, g.y, mode); log.push(R.i); }
    const n = Math.max(0, log.length - Math.round(sec * 60)); R.from = Math.max(0, (log[n] || 0) - 5); R.i = R.from; return { x: st.x, y: st.y, hx: st.hx, hy: st.hy }; }
  const path = (K, name, R) => u => { if (!R.on && u < 1e8) { R.on = true; R.i = R.from; return R.p = R.pts[R.from]; } const p = R.p || K.body(name); R.p = null; return u < 1e8 ? p : ahead(R, p); };

  /* ---------- bodies ---------- */
  const frameOf = J => { const r0 = sub(J.hipR, J.hipL), r = norm(V(r0.x, r0.y)); return { r, f: V(-r.y, r.x) }; };                     // his right and his front, level
  /* one arm, with its own bones, w of the way to a point; the elbow leans to `pole` */
  function reach(J, q, to, w, pole) {
    if (!(w > 0)) return; const s = J["shoulder" + q], e = J["elbow" + q], h = J["hand" + q], a = len(sub(e, s)), b = len(sub(h, e)), k = len(sub(J["wrist" + q], e)) / b, d = sub(mix(h, to, w), s), u = norm(d), L = Math.max(Math.abs(a - b) + 0.3 * a, Math.min((a + b) * 0.996, len(d)));
    const n = norm(mix(norm(perp(sub(e, s), u)), norm(perp(pole, u)), w)), c = Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L))), m = add(add(s, u, a * c), n, a * Math.sqrt(1 - c * c)), z = add(s, u, L);
    J["elbow" + q] = m; J["hand" + q] = z; J["wrist" + q] = mix(m, z, k); }
  /* loose knees: the whole of him above the feet goes down by d metres */
  function sink(J, d) { if (!(d > 1e-4)) return; const l = q => [len(sub(J["knee" + q], J["hip" + q])), len(sub(J["ankle" + q], J["knee" + q]))], a = { R: l("R"), L: l("L") };
    for (const n in J) if (J[n] && J[n].x != null && !/^(ankle|toe|aim|palm|knee)/.test(n)) J[n] = V(J[n].x, J[n].y, J[n].z - d); for (const q of ["R", "L"]) J["knee" + q] = bend(J["hip" + q], J["ankle" + q], J["knee" + q], ...a[q]); }
  const bend = (h, a, k, l1, l2, to) => { const d = sub(a, h), L = Math.max(0.05, Math.min((l1 + l2) * 0.9995, len(d))), u = norm(d), n = norm(to || perp(sub(k, h), u)), c = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); return add(add(h, u, l1 * c), n, l1 * Math.sqrt(1 - c * c)); };
  const TREE = [["chest", "pelvis"], ["headTop", "chest"]].concat(...["R", "L"].map(q => [["shoulder" + q, "chest"], ["elbow" + q, "shoulder" + q], ["wrist" + q, "elbow" + q], ["hand" + q, "wrist" + q], ["hip" + q, "pelvis"]]));
  /* J turns into the pose M, w = 0..1: every bone turns and keeps its length, the feet go one after the other on a small step */
  function become(J, M, w) {
    if (!(w > 0)) return; const N = { pelvis: mix(J.pelvis, M.pelvis, w) }, F = frameOf(J), knee = {};
    for (const [a, c] of TREE) { const x = sub(J[a], J[c]), y = sub(M[a], M[c]); N[a] = add(N[c], norm(mix(norm(x), norm(y), w)), len(x) + (len(y) - len(x)) * w); }
    for (const [q, k] of [["R", clamp01(w * 2)], ["L", clamp01(w * 2 - 1)]]) { const e = ss(k), A = J["ankle" + q], B = M["ankle" + q], x = sub(J["toe" + q], A), y = sub(M["toe" + q], B), g = Math.hypot(A.x - B.x, A.y - B.y);
      const an = add(mix(A, B, e), UP, Math.sin(Math.PI * k) * Math.min(0.035, g * 0.4)); N["ankle" + q] = an; N["toe" + q] = add(an, norm(mix(norm(x), norm(y), e)), len(x) + (len(y) - len(x)) * e);
      const l = (P, a, c) => len(sub(P[a + q], P[c + q])), u = norm(sub(an, N["hip" + q])), po = P => perp(sub(P["knee" + q], P["hip" + q]), norm(sub(P["ankle" + q], P["hip" + q]))); knee[q] = w >= 1 ? M["knee" + q] : bend(N["hip" + q], an, null, l(J, "knee", "hip") * (1 - w) + l(M, "knee", "hip") * w, l(J, "ankle", "knee") * (1 - w) + l(M, "ankle", "knee") * w, perp(mix(norm(po(J)), norm(po(M)), w), u)); }
    for (const q of ["R", "L"]) { N["knee" + q] = knee[q]; const a = J["aim" + q], fo = norm(sub(N["hand" + q], N["elbow" + q])); if (w >= 1) { delete J["aim" + q]; delete J["palm" + q]; } else { if (a) N["aim" + q] = norm(mix(a, norm(add(add(fo, F.f, 0.16), UP, -0.22)), w)); if (J["palm" + q]) N["palm" + q] = { ...J["palm" + q], w: J["palm" + q].w * (1 - w) }; }
      if (J["curl" + q] != null || M["curl" + q] != null) { const c0 = J["curl" + q] ?? 0.3, c1 = M["curl" + q] ?? 0.3; N["curl" + q] = c0 + (c1 - c0) * w; } J["grip" + q] = w < 0.5 ? J["grip" + q] : M["grip" + q]; }
    N.ankleZ = J.ankleZ + (M.ankleZ - J.ankleZ) * w; Object.assign(J, N); }
  /* the player (seat i) becomes what the match draws for him: body, racket, look */
  function settle(i, J, rk, view, w) {
    if (!(w > 0)) return; const M = matchPose(i); if (!M) return; const q = J.gripR && M.J.gripR ? "R" : M.J.gripR ? "R" : "L", s0 = dot(sub(rk.g, J["hand" + q]), rk.u), s1 = dot(sub(M.rk.g, M.J["hand" + q]), M.rk.u);
    become(J, M.J, w); rk.u = norm(mix(rk.u, M.rk.u, w)); const n = mix(rk.n, M.rk.n, w); rk.n = norm(perp(n, rk.u)); rk.g = w >= 1 ? M.rk.g : add(J["hand" + q], rk.u, s0 + (s1 - s0) * w);
    view.at += (HOLD.hit - view.at) * w; view.calm = w; if (view.look && M.look) view.look = mix(norm(view.look), norm(M.look), w); if (w >= 1 && M.look) view.look = M.look; }

  /* ---------- the kid ---------- */
  const KID_H = 1.78 * 0.84;                                               // the match's ball kid (src/court/venue.js)
  function kidStep(F, t, dt) {
    const k = F.kid, st = F.kidGait, H = KID_H, goal = t < T.home ? F.kidAt : F.kidHome; WalkGait.advance(st, dt, H, goal.x, goal.y, "fast"); k.x = st.x; k.y = st.y;
    const home = t > T.home && Math.hypot(st.x - F.kidHome.x, st.y - F.kidHome.y) < 0.3, wp = WalkStyle.pose("walkon-feed", "official", H, st, { face: home ? F.homeDir : F.kidDir, hand: "R", racket: false, walks: false }), J = wp.J, X = frameOf(J);
    /* the feeding arm: snapped straight up, back a little, over and down through the release, then loose */
    const sh = J.shoulderR, at = (r, f, u) => add(add(add(sh, X.r, r * H), X.f, f * H), UP, u * H), UPA = at(0.03, 0.03, 0.352), BACK = at(0.045, -0.075, 0.315), OUT = at(-0.02, 0.27, 0.205), LOW = at(-0.05, 0.24, -0.14);
    const u1 = clamp01((t - T.go) / (T.release - T.go)), u2 = clamp01((t - T.release) / 0.26), to = t < T.go ? mix(UPA, BACK, step(t, T.wind, T.go)) : t < T.release ? mix(BACK, OUT, u1 * u1 * (2 - u1)) : mix(OUT, LOW, u2 * (2 - u2));
    const wr = t < T.release ? step(t, T.up, T.up + 0.24) : 1 - step(t, T.release + 0.16, T.release + 0.62); reach(J, "R", to, wr, add(add(X.r, X.f, 0.25), UP, -0.2));
    const back = F.other === "front" ? add(add(add(J.pelvis, X.r, -0.05 * H), X.f, 0.125 * H), UP, 0.02 * H) : add(add(add(J.pelvis, X.r, -0.02 * H), X.f, -0.115 * H), UP, 0.015 * H), wl = 1 - step(t, T.home - 0.1, T.home + 0.3); reach(J, "L", back, wl, add(X.r, X.f, -1.2));       // the other hand behind him or in front (s13)
    if (t < T.release + 0.3) { const fo = norm(sub(J.handR, J.elbowR)), h = clamp01(wr); J.aimR = fo; J.palmR = { ...norm(add(X.f, UP, 0.7)), w: h }; J.curlR = t < T.release ? 0.42 : 0.42 - 0.3 * step(t, T.release, T.release + 0.06); }
    let gaze = sub(F.eye, V(k.x, k.y, 1.35)); if (home) { const w = step(t, T.set - 0.5, T.set); if (w > 0) become(J, Body3D.joints(k.x, k.y, { H, dir: F.homeDir, back: true, t: 0 }), w); gaze = V(ball.x - k.x, ball.y - k.y, 0); }
    k.J = J; k.gaze = gaze; return J; }

  /* ---------- the ball ---------- */
  /* from p at the release to c at the catch with one bounce (9.81 m/s2): thrown down so that it comes up to his hand; it keeps 0.8 of its pace along the court (GAME-DESIGN, a felt ball on a slow bounce) */
  function feed(p, c, sec, surface) {
    const e = { hard: 0.76, clay: 0.78, grass: 0.72 }[surface] || 0.75, h = p.z - BR; let a = 0.05, z = sec - 0.05; const miss = t1 => { const t2 = sec - t1, v0 = (h - 0.5 * G * t1 * t1) / t1, vi = v0 + G * t1, up = vi * e; return BR + up * t2 - 0.5 * G * t2 * t2 - c.z; };       // the bounce that brings it to the hand's height
    for (let k = 0; k < 40; k++) { const m = (a + z) / 2; if (miss(m) > 0) a = m; else z = m; } const t1 = (a + z) / 2, t2 = sec - t1, v0 = (h - 0.5 * G * t1 * t1) / t1, up = (v0 + G * t1) * e, k1 = t1 / (t1 + 0.8 * t2);
    const B = V(p.x + (c.x - p.x) * k1, p.y + (c.y - p.y) * k1, BR); return t => (t < t1 ? V(p.x + (B.x - p.x) * t / t1, p.y + (B.y - p.y) * t / t1, p.z - v0 * t - 0.5 * G * t * t) : V(B.x + (c.x - B.x) * (t - t1) / t2, B.y + (c.y - B.y) * (t - t1) / t2, BR + up * (t - t1) - 0.5 * G * (t - t1) ** 2)); }

  /* ---------- the scene ---------- */
  function begin(K) {
    const C = K.C, s = C.server, R = s === 0 ? 1 : -1, W = p => V(R * p.x, R * p.y, p.z || 0), spot = i => (i === 0 ? V(C.P0.x, C.P0.y) : V(-C.P1.x, -C.P1.y)), turned = (r, k) => { if (k < 0) r.pts = r.pts.map(p => V(-p.x, -p.y)); return r; };      // routes are drawn for the near end; the far end is the same, turned round
    const mode = P => { const e = K.D.CARRY[P.id] ? K.D.entrance(P.id) : K.D.COMMON; return e.paceShot && e.paceShot.indexOf("F") >= 0 ? "fast" : "normal"; }, P = PLAYERS[s], Q = PLAYERS[1 - s], Sp = spot(s), F = { s, R, i: s };
    const r = mode(P) === "fast" ? 0.62 : 0.48; F.srv = turned(hook(Sp, r), R); const hit = F.srv.bend + Math.round((mode(P) === "fast" ? 0.5 : 0.85) * r / 0.05), H = visHeight(P);
    const at = rehearse(F.srv, P, mode(P), hit, T.catch - T.cut); F.recv = turned(corner(spot(1 - s)), -R); rehearse(F.recv, Q, mode(Q), F.recv.pts.length - 1, (s === 0 ? 18.5 : 19.7) - T.cut);
    F.free = handSign(P) > 0 ? "L" : "R"; const f = V(at.hx, at.hy), sd = F.free === "R" ? 1 : -1; F.meet = add(add(V(at.x, at.y, 0.53 * H), f, 0.215 * H), V(f.y, -f.x), sd * 0.07 * H);                 // where his hand will be: in front of him, a little to the free side
    /* the kid stands on the side he turns to */
    const kids = ballKids().kids, side = (k, h) => Math.sign(k.hy) === (R > 0 ? -1 : 1) && Math.sign(k.hx) === R * h && k.job === "back"; F.kid = kids.find(k => side(k, 1)); F.kidAt = W(V(Sp.x + 2.25, Sp.y - 3.1)); F.kidHome = V(F.kid.hx, F.kid.hy);
    const look = Math.atan2(-(at.x - F.kidAt.x), at.y - F.kidAt.y), straight = R > 0 ? 0 : Math.PI, off = Math.atan2(Math.sin(look - straight), Math.cos(look - straight)); F.kidDir = straight + off * 0.7; F.homeDir = Math.atan2(0.65 * F.kid.hx, -F.kid.hy);      // home: as Officials.figure turns him
    F.other = C.v.feed.other; const st = F.kidGait = WalkGait.make(); st.sk = 1.12; st.ck = 1.28; WalkGait.seed(st, F.kidAt.x, F.kidAt.y, F.kidHome.x - F.kidAt.x, F.kidHome.y - F.kidAt.y, KID_H, "fast");      // a kid on duty hurries
    C.end = () => { Object.assign(F.kid, { J: null, gaze: null, x: F.kid.hx, y: F.kid.hy }); }; return F; }

  function shotF(items, t, dt, K) {
    const { C, cam, place, pro, actor, lerp, broadcast, startActors, T_END } = K, F = C.serve || (C.serve = begin(K)), s = F.s, R = F.R, SP = s === 0 ? C.P0 : C.P1, B = broadcast();
    /* ONE CAMERA MOVE. You serve: low behind the kid's shoulder, round and up. He serves: a long lens over the net on him and his kid, opening and climbing back until you are in the picture. */
    const u = clamp01((t - T.cut) / (T_END - T.cut)), v = Math.pow(u, 1.5), e = v * v * v * (10 - 15 * v + 6 * v * v) + 0.1 * u * (1 - u) ** 2, A = s === 0 ? { x: F.kidAt.x - 0.75, y: F.kidAt.y - 2.25, h: 1.5, zoom: 1.2, hz: BH * 0.43 } : { x: (F.kidAt.x + SP.x) / 2 + 0.3, y: -14.6, h: 2.5, zoom: BW < BH ? 8 : 5.6, hz: BH * 0.36 };
    const bow = Math.sin(Math.PI * e) * (s === 0 ? 0.35 : 0); cam(lerp(A.x, B.x, e) + bow, lerp(A.y, B.y, e), lerp(A.h, B.h, e), Math.exp(lerp(Math.log(A.zoom), Math.log(B.zoom), e)), lerp(A.hz, B.hz, e));
    const you = place("you", path(K, "you", s === 0 ? F.srv : F.recv), t, dt, null), opp = place("opp", path(K, "opp", s === 0 ? F.recv : F.srv), t, dt, null), srv = s === 0 ? you : opp, rcv = s === 0 ? opp : you, w = step(t, T.settle, T.set); you.cast = opp.cast = true; if (!F.shown) F.shown = you.moving = opp.moving = true;      // the first picture is already in the middle of a stride
    F.eye = V(srv.x, srv.y, 1.55); const kidJ = kidStep(F, t, dt), bb = C.ball || (C.ball = V(0, 0, 0)), H = visHeight(PLAYERS[s]), fs = F.free;
    /* the ball: in the kid's hand, in the air, in the server's hand */
    if (t < T.release) Object.assign(bb, ballInHand(kidJ, "R", kidJ.palmR)); else if (t < T.catch) { if (!F.fly) F.fly = feed(ballInHand(kidJ, "R", kidJ.palmR), F.meet, T.catch - T.release, cfg.surface); Object.assign(bb, F.fly(t - T.release)); }
    srv.act = (J, rk, view) => {
      const X = frameOf(J), sd = fs === "R" ? 1 : -1, up = step(t, T.release - 0.12, T.catch - 0.1), got = clamp01((t - T.catch) / 0.75), palm = norm(add(add(X.f, UP, 0.85), X.r, -sd * 0.25)), w1 = up * (1 - ss(got));
      if (t < T.catch) F.hold = null; else if (!F.hold) { const d = sub(F.meet, V(srv.x, srv.y)); F.hold = { r: dot(d, X.r), f: dot(d, X.f), z: d.z }; }                          // from the catch on the hand goes with him
      const give = 0.07 * Math.sin(Math.PI * clamp01((t - T.catch) / 0.35)), ball0 = F.hold ? add(add(V(srv.x, srv.y, F.hold.z - give), X.r, F.hold.r), X.f, F.hold.f) : F.meet, hang = add(add(add(J.pelvis, X.r, sd * 0.138 * H), X.f, 0.03 * H), UP, -0.07 * H);
      const held = J["grip" + fs] === 1 && up > 0; if (held && up > 0.05) delete J["grip" + fs];                                                                                              // a free hand on the racket's throat lets go
      reach(J, fs, held && t > T.catch ? mix(add(ball0, palm, -0.045), hang, ss(got)) : add(ball0, palm, -0.045), held && t > T.catch ? 1 : w1, add(add(V(0, 0, -1), X.r, sd * 0.45), X.f, -0.35));
      if (up > 0) { const fo = norm(sub(J["hand" + fs], J["elbow" + fs])); J["aim" + fs] = norm(mix(J["aim" + fs] || fo, norm(add(fo, UP, 0.25)), w1)); J["palm" + fs] = { ...palm, w: w1 }; J["curl" + fs] = t < T.catch ? lerp(J["curl" + fs] ?? 0.3, 0.16, up) : lerp(0.16, HELD_CURL, clamp01((t - T.catch) / 0.07)); }
      const eye = V(J.headTop.x, J.headTop.y, J.headTop.z - 0.09 * H), see = t < T.catch ? step(t, 16.5, 16.85) : 1 - step(t, T.catch + 0.05, T.catch + 0.5), nod = 0.10 * Math.sin(Math.PI * clamp01((t - 16.95) / 0.4));       // he looks for the kid and nods: ready. Then his eyes stay on the ball into his hand
      if (see > 0) { const to = t < T.release ? add(kidJ.headTop, UP, -0.12) : bb, d = norm(sub(to, eye)); view.look = add(mix(norm(view.look), d, see), UP, -nod); }
      settle(F.i, J, rk, view, w);
      if (t >= T.catch) { const h = ballInHand(J, fs, J["palm" + fs]); if (!F.off) F.off = sub(F.meet, h); Object.assign(bb, add(h, F.off, 1 - step(t, T.catch, T.catch + 0.14))); Object.assign(ball, bb); F.under = bb.y > J.pelvis.y + 0.12; if (F.under) drawBall(ball); } };      // held on the far side of him: his body covers it
    rcv.act = (J, rk, view) => { const a = t - (s === 0 ? 18.75 : 99), hop = a > 0 && a < 1.1 ? Math.abs(Math.sin(a * Math.PI / 0.55 * 1.5)) * 0.032 * Math.sin(Math.PI * a / 1.1) : 0; sink(J, hop); if (hop > 0) rk.g = V(rk.g.x, rk.g.y, rk.g.z - hop);                                // he loosens his knees while he waits
      const see = step(t, 17.2, 17.8) * 0.8, d = norm(sub(V(srv.x, srv.y, 1.3), J.headTop)); if (!rcv.moving && see > 0) view.look = mix(norm(view.look), d, see * (1 - w)); settle(1 - F.i, J, rk, view, w); };
    ball.x = bb.x; ball.y = bb.y; ball.z = bb.z;                                 // everybody on the court looks at this ball, and its shadow is the match's
    drawCourt(); startActors(); b.globalCompositeOperation = "source-atop"; drawStandShade(LINE_SHADE_BOX); b.globalCompositeOperation = "source-over";
    { const keep = [pos[0], pos[1]]; pos[0] = you; pos[1] = opp; try { drawShadows(); } finally { pos[0] = keep[0]; pos[1] = keep[1]; } }
    items.push(...officialsItems(), actor(0, drawNet)); const flat = p => !body3dOn(PLAYERS[0]) && p.moving ? p.vy < 0 : null, fy = flat(you), fo = flat(opp);                     // without WebGL a flat figure has only a front and a back
    pro(items, "you", fy == null ? "back" : fy ? "front" : "back", you); pro(items, "opp", fo == null ? "front" : fo ? "front" : "back", opp);
    const by = t < T.release ? F.kid.y + (bb.y > F.kid.y ? 0.008 : 0) : t < T.catch ? bb.y : srv.y; items.push(actor(by - 0.004, () => { if (bb.y + CAM_BACK > 0.9 && !(t >= T.catch && F.under)) drawBall(ball); })); }
  S.shots.F = shotF;
})(typeof window !== "undefined" ? window : globalThis);
