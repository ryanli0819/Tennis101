/* THE NET (shots D, E): the coin toss and the photo.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only.
   Who stands where, the times and the coin's size (twice a real one, so you can follow it) are GAME-DESIGN; that the umpire holds the toss at the net is SOURCED
   (walkon-data.js s12), the guest and the child beside him SEEN (s1 03:48, s10 03:36). */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-net: src/walkon/walkon-scene.js must load first");
  const TD = 11.9, TE = 14.6, G = 9.81;
  const UP = 0.78, FLY = 0.98, CATCH = UP + FLY, POINT = CATCH + 0.30;      // the coin leaves his hand, is in the air (it rises G/8 x FLY^2 = 1.18 m), is caught; then he points
  const dir = (a, r, f, z) => ({ x: r * Math.cos(a) - f * Math.sin(a), y: r * Math.sin(a) + f * Math.cos(a), z });
  /* two hands folded in front of the belt, as people wait at a ceremony; w 0..1 of the way to clapping softly in front of the chest */
  function waiting(K, p, a, H, t, w) {
    const o = 0.016 + 0.045 * Math.abs(Math.sin(t * 9.5)), one = s => ({ ...K.mixP(K.from(p, a, s * 0.022 * H, (0.105 + (s > 0 ? 0.018 : 0)) * H, 0.475 * H), K.from(p, a, s * o * H, 0.16 * H, 0.655 * H), w), w: 1,
      aim: dir(a, -s * lerp(0.7, 0.12, w), lerp(0.2, 0.6, w), lerp(-0.7, 0.7, w)), palm: dir(a, -s * w, w - 1, 0), curl: lerp(0.35, 0.14, w) });
    return { R: one(1), L: one(-1) };
  }
  const lerp = (a, b, u) => a + (b - a) * u;
  /* COIN TOSS (turned round: you stand beyond the net, facing us; the other pro on this side, side-on; the umpire between you) */
  function shotD(items, t, dt, K, shot) {
    const { C, cam, place, stand, pro, ext, actor, ease, startActors, ramp, from, mixP } = K, u = t - TD, tall = BW < BH;
    const U = { x: 0.10, y: 0.62 }, Y = { x: -1.16, y: 0.78 }, O = { x: 1.14, y: -0.62 }, srv = C.server, you1 = srv === 0;
    const push = ease(u / 2.7); cam(0.02, -5.35 + 0.35 * push, 1.66, (tall ? 2.2 : 2.62) * lerp(1, 1.05, push), BH * lerp(0.46, 0.45, push));
    drawCourt(); startActors(); items.push(actor(0, drawNet));
    /* the umpire's hands: the coin lies in the palm of the hand away from the server, he shows it, throws it up, catches it, then the other arm goes out to the server */
    const Hu = visHeight(C.ex.umpire), fu = Math.PI, coinS = you1 ? -1 : 1, cn = coinS > 0 ? "R" : "L", pn = coinS > 0 ? "L" : "R";
    const flick = -0.07 * ramp(u, UP - 0.26, 0.16) * (1 - ramp(u, UP - 0.10, 0.10)) + 0.13 * ramp(u, UP - 0.10, 0.12) * (1 - ramp(u, UP + 0.05, 0.35)) - 0.05 * ramp(u, CATCH - 0.02, 0.10) * (1 - ramp(u, CATCH + 0.10, 0.25));
    const show = Math.sin(Math.PI * ramp(u, 0.05, 0.50)) * 0.03, palm = from(U, fu, coinS * 0.115 * Hu, (0.215 + show) * Hu, 0.655 * Hu + flick);
    const to = you1 ? Y : O, sh = from(U, fu, -coinS * 0.112 * Hu, 0, 0.80 * Hu), dx = to.x - sh.x, dy = to.y - sh.y, dl = Math.hypot(dx, dy), out = { x: dx / dl, y: dy / dl, z: -0.10 }, pt = ramp(u, POINT, 0.34);
    const uh = { [cn]: { ...palm, w: ramp(u, -0.35, 0.30), aim: dir(fu, -coinS * 0.15, 1, 0.12), palm: { x: 0, y: 0, z: 1 }, curl: 0.12 + 0.6 * ramp(u, CATCH - 0.03, 0.08) },
                 [pn]: { x: sh.x + out.x * 0.30 * Hu, y: sh.y + out.y * 0.30 * Hu, z: sh.z + out.z * 0.30 * Hu, w: pt, aim: out, palm: { x: 0, y: 0, z: 1 }, curl: 0.06 } };
    /* the coin */
    const rel = { x: palm.x, y: palm.y - 0.03, z: 0.655 * Hu + 0.13 + 0.035 }, f = Math.max(0, Math.min(1, (u - UP) / FLY)), air = u > UP && u < CATCH;
    const fly = f => ({ x: rel.x + 0.06 * coinS * Math.sin(Math.PI * f), y: rel.y, z: rel.z + G / 2 * FLY * FLY * f * (1 - f) - 0.13 * f }), coin = air ? fly(f) : { x: palm.x, y: palm.y - 0.03, z: palm.z + 0.035 };
    /* everybody's eyes: the umpire, the coin in the air, the coin in his hand, then the man who serves */
    const headOf = (p, P) => ({ x: p.x, y: p.y, z: 0.93 * visHeight(P) }), hu = headOf(U, C.ex.umpire), hs = headOf(to, PLAYERS[srv]), after = ramp(u, POINT + 0.05, 0.30);
    const eyes = (delay, w) => { const e = mixP(mixP(hu, coin, ramp(u, 0.12 + delay, 0.28)), hs, ramp(u, POINT + 0.05 + delay, 0.32)); return { ...e, w: w == null ? 1 : w }; };
    const nod = s => 0.30 * Math.sin(Math.PI * 2 * Math.min(1, Math.max(0, (u - s) / 0.42))) * (u > s && u < s + 0.42 ? 1 : 0);
    const mine = k => (k === srv ? { ...mixP(eyes(0.04 * k), hu, ramp(u, POINT + 0.10, 0.22)) } : eyes(0.05)), look = k => { const e = mine(k); return { ...e, y: k ? Math.min(e.y, O.y + 0.25) : e.y, z: e.z - Math.max(0, nod(k === srv ? POINT + 0.30 : POINT + 0.42)), w: 1 }; };      // the near man: his head stays side-on to us, or we would see the back of it
    ext(items, "umpire", "front", stand("umpire", U.x, U.y, dt, { face: fu - 0.22 * coinS * pt * -1, hands: uh, look: { ...mixP(mixP({ x: 0.3 * coinS, y: -2, z: 1.5 }, coin, ramp(u, 0.35, 0.25)), hs, after), w: 1 }, rest: 0.4 }));
    /* the players walk the last step in, one after the other */
    pro(items, "you", "front", place("you", v => (v > 1e8 ? Y : { x: -1.75, y: 2.1 }), t, dt, { face: -2.42, look: look(0), rest: -0.7 }, 0.6));
    pro(items, "opp", "front", place("opp", v => (v > 1e8 ? O : { x: 2.6, y: -1.0 }), t, dt, { face: 1.85, look: look(1), rest: 0.6 }, 0.85));
    if (C.ex.guest) { const g = { x: -1.98, y: 1.25 }, a = -2.55; ext(items, "guest", "front", stand("guest", g.x, g.y, dt, { face: a, look: eyes(0.10), rest: 0.6, hands: waiting(K, g, a, visHeight(C.ex.guest), t, after) })); }
    if (C.ex.child) { const c = { x: 0.60, y: 0.60 }, a = 2.70; ext(items, "child", "front", stand("child", c.x, c.y, dt, { face: a, look: eyes(0.02), rest: -0.5, hands: waiting(K, c, a, visHeight(C.ex.child), t + 0.13, after) })); }
    if (u > -0.02 && u < CATCH + 0.10) items.push(actor(coin.y - 0.02, () => { if (air) for (let k = 3; k > 0; k--) { const f1 = f - k * 0.028; if (f1 <= 0) continue; const p = proj(...Object.values(fly(f1))), r = (0.034 - 0.006 * k) * p.s; b.fillStyle = `rgba(250,222,120,${0.34 - 0.09 * k})`; b.beginPath(); b.arc(p.x, p.y, r, 0, Math.PI * 2); b.fill(); }      // where it has just been: the eye follows it
      drawCoin(coin, air ? (u - UP) * 23 : 0.5, air); }));
  }
  /* a gold disc turning about a level axis: its face is a full circle, its edge a line; it flashes when the light catches the face */
  function drawCoin(c, a, air) {
    const p = proj(c.x, c.y, c.z), r = Math.max(6 / AS, 0.042 * p.s), k = Math.abs(Math.cos(a)), face = Math.cos(a) > 0;
    b.fillStyle = "#6b5518"; b.beginPath(); b.ellipse(p.x, p.y, r, r * Math.max(0.24, k), 0, 0, Math.PI * 2); b.fill();
    b.fillStyle = face ? "#f7dd74" : "#d9b244"; b.beginPath(); b.ellipse(p.x, p.y - 0.4 / AS, r * 0.86, r * Math.max(0.12, k * 0.86), 0, 0, Math.PI * 2); b.fill();
    const g = air ? Math.pow(k, 14) : 0; if (g < 0.05) return;                      // the glint: a small star
    b.fillStyle = `rgba(255,252,228,${(0.95 * g).toFixed(3)})`; for (const [w, h] of [[2.5, 0.16], [0.16, 2.5]]) b.fillRect(p.x - r * w * g, p.y - r * h, 2 * r * w * g, 2 * r * h);
  }
  S.shots.D = shotD;
  /* a racket for the camera: across the front in both hands, unless his own way shows it well too (over the shoulder; the other pro also with it hanging) */
  const holdFor = (P, k) => { const own = WalkStyle.of(P.id).carry; return own === "shoulder" || (k && own === "hang") ? own : k && HANDEDNESS.lefty(P.id) && !HANDEDNESS.lefty(PLAYERS[0].id) ? "hang" : "front"; };      // (two rackets that would cross between them: his hangs)
  /* THE PHOTO: side by side in front of the net (the real world, seen from your side), then each to his end */
  function shotE(items, t, dt, K, shot) {
    const { C, cam, stand, place, pro, ext, actor, ease, startActors, ramp, courtside } = K, u = t - TE, tall = BW < BH, LENS = { x: 0.25, y: -6.4, z: 1.5 }, GO = 1.22;
    const five = !!C.ex.guest;                                                 // with a guest and a child the group is wider, and its middle is further left
    cam(five ? -0.2 : 0.34, -6.45 + 0.35 * ease(u / 1.8), 1.42, (five ? (tall ? 2.26 : 2.12) : tall ? 2.75 : 2.2) * lerp(1, 1.04, ease(u / 1.8)), BH * (tall ? 0.42 : 0.385));
    drawCourt(); startActors(); items.push(actor(0, drawNet)); courtside(items); K.playerChair(items, 0);
    const line = [["you", { x: -0.40, y: -0.98 }], ["opp", { x: 0.40, y: -0.98 }]], go = ramp(u, GO, 0.5);
    line.forEach(([who, at], k) => {                                           // they look into the lens, half turned to each other; then the pose falls apart and each walks to his end (you straight to your own baseline: a goal off to the side made the first foot cross the other)
      const s = k ? -1 : 1, end = k ? { x: 7.4, y: -0.95 } : { x: 0.3, y: -11.9 }, far = u < GO + 0.05 * k ? 0 : 0.5 * 2.2 * (u - GO - 0.05 * k) ** 2, d = Math.hypot(end.x - at.x, end.y - at.y), goal = { x: at.x + (end.x - at.x) * far / d, y: at.y + (end.y - at.y) * far / d };
      pro(items, who, "front", place(who, v => (v > 1e8 ? goal : at), t, dt, { hold: holdFor(who === "you" ? PLAYERS[0] : PLAYERS[1], k), face: Math.PI + 0.16 * s, rest: 0.75 * s, look: { ...LENS, z: LENS.z + 0.1, w: 1 - ramp(u, GO - 0.1, 0.35) } }));
    });
    const um = { x: 1.20, y: -0.86 }; ext(items, "umpire", "front", stand("umpire", um.x, um.y, dt, { face: Math.PI - 0.20, rest: -0.7, look: { ...LENS, w: 1 - go }, hands: waiting(K, um, Math.PI - 0.20, visHeight(C.ex.umpire), t, 0) }));
    if (C.ex.guest) { const g = { x: -1.62, y: -0.90 }, a = Math.PI + 0.24; ext(items, "guest", "front", stand("guest", g.x, g.y, dt, { face: a, rest: 0.7, look: { ...LENS, w: 1 - 0.6 * go }, hands: waiting(K, g, a, visHeight(C.ex.guest), t, go) })); }
    if (C.ex.child) { const c = { x: -1.12, y: -1.08 }, a = Math.PI + 0.16; ext(items, "child", "front", stand("child", c.x, c.y, dt, { face: a, rest: -0.5, look: { ...LENS, w: 1 - 0.6 * go }, hands: waiting(K, c, a, visHeight(C.ex.child), t + 0.1, go) })); }
    /* the photographers' flashes: two, soft (no strobe), from this side */
    if (!REDUCED()) { let w = 0; for (const [at, k] of [[0.42, 0.42], [0.92, 0.30]]) if (u >= at) w = Math.max(w, k * Math.exp(-(u - at) / 0.07)); if (w > 0.01) items.push(actor(-99, () => { b.fillStyle = `rgba(240,246,255,${w.toFixed(3)})`; b.fillRect(0, 0, BW, BH); })); }
  }
  S.shots.E = shotE;
})(typeof window !== "undefined" ? window : globalThis);
