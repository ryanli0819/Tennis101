/* THE BENCH (shots C, H): to his chair, then close on his hands.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-bench: src/walkon/walkon-scene.js must load first");
  /* HANDS: he straightens his strings (the bag is on the chair behind him) */
  function shotH(items, t, dt, K, shot) {
    const { C, cam, stand, pro, clamp01, ease, lerp, playerChair, startActors } = K, v = C.v, k = C.bag;
    const hx = -6.2, hy = 1.9, sg = clamp01((t - 10.15) / 0.12), rightRacket = !HANDEDNESS.lefty(PLAYERS[0].id);
    const push = ease((t - 10.2) / 1.2), k1 = PLAYERS[0].heightM / 1.88; cam(hx + (rightRacket ? 1 : -1) * lerp(0.08, 0.13, push), hy - 1.62, lerp(1.36, 1.29, push) * k1, lerp(1.7, 2.9, push), BH * 0.5);   // it pushes in on the hands
    drawCourt(); startActors(); playerChair(items, -6.75, 2.45, true);
    pro(items, "you", "front", stand("you", hx, hy, dt, { bag: null, waveHand: k.wave, wave: 0, strings: 0.75 + 0.25 * sg }));
  }
  S.shots.H = shotH;
  /* BENCH: to your chair beside the umpire's */
  function shotC(items, t, dt, K, shot) {
    const { C, cam, place, pro, walk, clamp01, umpChair, playerChair, startActors } = K, v = C.v, k = C.bag;
    const chair = { x: -6.75, y: 1.45 }, path = u => walk([[8.4, -5.35, 5.6], [9.65, chair.x + 0.55, chair.y + 0.45]], u);
    const bagDown = clamp01((t - 9.65) / 0.4);
    cam(-5.75, -5.6, 1.75, 1.6, BH * 0.62);
    drawCourt(); startActors();
    umpChair(items, -7.2, 0, t, dt);
    playerChair(items, chair.x, chair.y, bagDown >= 1);
    pro(items, "you", "front", place("you", path, t, dt, { bag: bagDown < 1 ? k.bag : null, waveHand: k.wave, wave: 0 }));
  }
  S.shots.C = shotC;
})(typeof window !== "undefined" ? window : globalThis);
