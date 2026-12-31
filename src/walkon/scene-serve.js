/* FIRST BALL (shot F): to the baseline, the ball kid feeds the ball, the camera cranes into the match.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-serve: src/walkon/walkon-scene.js must load first");
  /* F: FIRST BALL (with the match's officials and courtside: no pop at the hand-off), the real world, ends on the match */
  function shotF(items, t, dt, K, shot) {
    const { C, cam, place, pro, ext, actor, walk, clamp01, ease, lerp, broadcast, startActors, T_END } = K, v = C.v;
    items.push(...officialsItems());
    const P0 = C.P0, P1 = C.P1, s = C.server, srv = s === 0 ? P0 : P1;
    const yp = u => walk([[16.4, P0.x * 0.4 + 0.3, -6.6], [19.2, P0.x, P0.y]], u), op = u => walk([[16.4, -0.5, 6.4], [19.6, P1.x, P1.y]], u);
    const crane = ease((t - 19.85) / (T_END - 19.85)), B = broadcast();
    // you serve: low behind your ball kid (over his shoulder). He serves: a long lens from your end on his ball kid and him.
    const start = s === 0 ? { x: P0.x * 0.5 + 0.5, y: -18.4, h: 1.3, zoom: 1, hz: BH * 0.45 } : { x: P1.x * 0.5 - Math.sign(P0.x || 1) * 1.5, y: -13.6, h: 1.6, zoom: 3.6, hz: BH * 0.5 };   // off your path (you walk to the other side)
    cam(lerp(start.x, B.x, crane), lerp(start.y, B.y, crane), lerp(start.h, B.h, crane), lerp(start.zoom, 1, crane), lerp(start.hz, B.hz, crane));
    drawCourt(); startActors();
    items.push(actor(0, drawNet));
    const you = place("you", yp, t, dt, null, 2.8), opp = place("opp", op, t, dt, null, 3.2); you.walkIn = opp.walkIn = 1 - ease((t - 20.2) / 0.6); you.low = opp.low = clamp01((t - 19.3) / 0.9);   // the walk hands over to the match's own ready pose
    pro(items, "you", t < 19.25 ? "front" : "back", you);      // racket in hand
    pro(items, "opp", t < 19.65 ? "back" : "front", opp);
    // THE BALL KID behind the server's baseline (s14: arm snapped up, ball in the open palm; s13: the other hand, WalkOnData feed)
    const kidAt = s === 0 ? { x: 1.9, y: -15.6 } : { x: -1.9, y: 15.6 }, kidOut = s === 0 ? { x: 3.8, y: -17.6 } : { x: -3.8, y: 17.6 };
    const raise = t < 16.9 ? 0 : t < 17.2 ? (t - 16.9) / 0.3 : t < 19.0 ? 1 : clamp01(1 - (t - 19.0) / 0.25);
    const kid = place("kid", u => u < 20.2 ? kidAt : walk([[20.2, kidAt.x, kidAt.y], [21.0, kidOut.x, kidOut.y]], u), t, dt,
                      { raise, raiseHand: "right", other: v.feed.other });
    ext(items, "kid", s === 0 ? "back" : "front", kid);
    const Hk = 1.45, hand = { x: kidAt.x + (s === 0 ? 1 : -1) * 0.12 * Hk, y: kidAt.y, z: 1.27 * Hk + 0.05 };   // the palm (carryPose lift)
    const rel = { x: kidAt.x + (s === 0 ? 0.25 : -0.25), y: kidAt.y, z: 0.85 }, end = { x: srv.x + 0.35, y: srv.y, z: 1.0 };   // end = resetPositions' ball
    const mid = { x: lerp(rel.x, end.x, 0.55), y: lerp(rel.y, end.y, 0.55) };
    let bp = null;
    if (t < 19.0) bp = { x: hand.x, y: hand.y, z: lerp(0.95, hand.z, raise) };
    else if (t < 19.3) { const u = (t - 19.0) / 0.3; bp = { x: lerp(hand.x, rel.x, u), y: hand.y, z: lerp(hand.z, rel.z, u) }; }
    else if (t < 19.75) { const u = (t - 19.3) / 0.45, T = 0.45, vz = (0 - rel.z + 4.905 * T * T) / T; bp = { x: lerp(rel.x, mid.x, u), y: lerp(rel.y, mid.y, u), z: Math.max(0, rel.z + vz * u * T - 4.905 * (u * T) ** 2) }; }   // one bounce (g = 9.81)
    else if (t < 20.15) { const u = (t - 19.75) / 0.4, T = 0.4, vz = (end.z + 4.905 * T * T) / T; bp = { x: lerp(mid.x, end.x, u), y: lerp(mid.y, end.y, u), z: vz * u * T - 4.905 * (u * T) ** 2 }; }
    else bp = end;
    const bb = C.ball || (C.ball = { x: 0, y: 0, z: 0 }); Object.assign(bb, bp);
    items.push(actor(bb.y - 0.01, () => { if (bb.y + CAM_BACK > 0.9) drawBall(bb); }));
  }
  S.shots.F = shotF;
})(typeof window !== "undefined" ? window : globalThis);
