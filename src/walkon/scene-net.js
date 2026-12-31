/* THE NET (shots D, E): the coin toss and the photo.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-net: src/walkon/walkon-scene.js must load first");
  /* COIN TOSS at the net */
  function shotD(items, t, dt, K, shot) {
    const { C, cam, place, stand, pro, ext, actor, walk, startActors } = K, v = C.v;
    const yp = walk([[11.6, -1.8, 2.8], [12.6, -0.55, 0.85]], t), op = walk([[11.6, 2.4, -2.9], [12.6, 0.95, -0.9]], t);
    cam(0.25, -6.6, 1.5, 1.75, BH * 0.5);
    drawCourt(); startActors();
    items.push(actor(0, drawNet));
    pro(items, "you", "front", place("you", () => yp, t, dt, {}));
    pro(items, "opp", "back", place("opp", () => op, t, dt, {}));
    const tosser = C.ex.child ? "child" : "umpire";                                      // the coin-toss child at USO/AO (s1 03:48, s10 03:36)
    ext(items, "umpire", "front", stand("umpire", 0.3, 0.4, dt, {}));
    if (C.ex.guest) ext(items, "guest", "front", stand("guest", -1.75, 0.55, dt, {}));
    if (C.ex.child) ext(items, "child", "front", stand("child", -0.45, 0.4, dt, { raise: t > 12.75 && t < 13.05 ? 1 : 0, raiseHand: "right" }));
    const tb = C.bodies[tosser];
    if (tb && t > 12.9 && t < 13.75) items.push(actor(tb.y - 0.01, () => {                // the coin: up and down, flashing as it spins
      const u = (t - 12.9) / 0.85, z = 1.0 + 4 * 0.75 * u * (1 - u) + (tosser === "child" ? -0.25 : 0);
      const p = proj(tb.x + 0.22, tb.y - 0.05, z), r = Math.max(1 / AS, 0.024 * p.s);
      b.fillStyle = (t * 18 | 0) % 2 ? "#e8d27a" : "#8a7432"; b.fillRect(p.x - r, p.y - r * ((t * 18 | 0) % 2 ? 1 : 0.4), 2 * r, 2 * r * ((t * 18 | 0) % 2 ? 1 : 0.4));
    }));
  }
  S.shots.D = shotD;
  /* PHOTO: the line-up behind the net */
  function shotE(items, t, dt, K, shot) {
    const { C, cam, stand, pro, ext, actor, startActors } = K, v = C.v;
    cam(0, -4.7, 1.35, 1.45, BH * 0.5);
    drawCourt(); startActors();
    items.push(actor(0, drawNet));
    pro(items, "you", "front", stand("you", -0.6, 0.75, dt, {}));
    pro(items, "opp", "front", stand("opp", 0.6, 0.75, dt, {}));
    ext(items, "umpire", "front", stand("umpire", 1.5, 0.85, dt, {}));
    if (C.ex.guest) ext(items, "guest", "front", stand("guest", -1.6, 0.85, dt, {}));
    if (C.ex.child) ext(items, "child", "front", stand("child", 0, 0.5, dt, {}));
  }
  S.shots.E = shotE;
})(typeof window !== "undefined" ? window : globalThis);
