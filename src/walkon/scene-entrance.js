/* THE ENTRANCE (shots B, W, M, V): out of the mouth, the wave, waist-up, the wide bowl.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-entrance: src/walkon/walkon-scene.js must load first");
  /* EMERGE, WAVE, MID, WIDE (mirrored: your door at -x, +y) */
  function shotB(items, t, dt, K, shot) {
    const { C, cam, place, pro, ext, walk, clamp01, mouth, startActors } = K, v = C.v, k = C.bag, pw = { bag: k.bag, waveHand: k.wave };
    const path = u => walk([[4.6, -3.55, 19.2], [8.4, -4.4, 14.4]], u);
    const here = path(t);
    const wave = clamp01((t - 6.32) / 0.5) * clamp01((8.42 - t) / 0.5);
    const you = place("you", path, t, dt, { ...pw, wave, free: clamp01((t - 5.55) / 0.75) });
    // B and W hold the player about 10.6 m off the lens at zoom 2.35, which is ~40% of
    // the frame for a ~1.9 m pro (screen height = stature × 0.95 × zoom / distance).
    // M is head to mid-thigh, the player on the left third. V is the wide bowl.
    let cx = here.x + 1.25, cy = here.y - 10.6, ch = 1.5, zoom = 2.35, hz = BH * 0.55;
    if (shot === "M") { cx = you.x + 0.22; cy = you.y - 4.1; ch = 1.35; zoom = 2.8; hz = BH * 0.50; }
    if (shot === "V") { cx = -1.2; cy = 3.4; ch = 2.4; zoom = 1.15; hz = BH * 0.5; }
    cam(cx, cy, ch, zoom, hz);
    drawCourt(); mouth(-4.4, -2.75); startActors();
    pro(items, "you", "front", you);
    if (v.ballKids.walkOn === "behind") { ext(items, "kid", "front", place("kid", u => { const p = path(u - 1.4); return { x: p.x + 0.5, y: p.y + 0.6 }; }, t, dt, {}));   // behind him: never in front of the hands
                                          ext(items, "kid2", "front", place("kid2", u => { const p = path(u - 1.9); return { x: p.x - 0.2, y: p.y + 0.9 }; }, t, dt, {})); }
    const off = k.wave === "right" ? 1 : -1;                                           // screen side away from the waving hand: the kid covered it (Ryan, Dec 27)
    if (v.ballKids.walkOn === "ahead") ext(items, "kid", "front", place("kid", u => { const p = path(u + 0.5); return { x: p.x + off * 1.25, y: p.y }; }, t, dt, {}));
  }
  S.shots.B = shotB;
  S.shots.W = shotB;
  S.shots.M = shotB;
  S.shots.V = shotB;
})(typeof window !== "undefined" ? window : globalThis);
