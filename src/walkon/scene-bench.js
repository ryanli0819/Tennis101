/* THE BENCH (shots C, H): the last steps to his bench, the bag off his shoulder and down, then close on his hands.
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only.
   Both shots stand in the real world, at the match's own bench and umpire's chair. Times and places here are GAME-DESIGN. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-bench: src/walkon/walkon-scene.js must load first");
  const T0 = 8.4, T1 = 10.7, FACE = -2.2, FROM = { x: 8.15, y: -0.6 }, SPOT = { x: 9.10, y: -2.52 };      // he ends in front of his bench, turned to it and half to us
  const add = (a, b, k) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }), unit = v => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
  /* a smooth way through keys [time, point] (Catmull-Rom over uneven times): no stop at a key */
  function through(keys, t) {
    const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++; const [ta, a] = keys[i], [tb, b] = keys[i + 1], h = tb - ta, u = (t - ta) / h, o = {};
    for (const c of ["x", "y", "z"]) { const m0 = i ? (b[c] - keys[i - 1][1][c]) / (tb - keys[i - 1][0]) : 0, m1 = i + 2 < n ? (keys[i + 2][1][c] - a[c]) / (keys[i + 2][0] - ta) : 0, u2 = u * u, u3 = u2 * u;
      o[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * m1; }
    return o;
  }
  /* THE BAG COMES OFF: the free hand takes the strap at the chest (0.55 s), pulls it over, the bag swings from his back round the free side to the front and goes
     down on the bench (1.75 s). Everything from his own middle in shares of his height, so tall and short pros do the same thing. free: 1 = right hand, -1 = left. */
  const GRAB = 0.62, OFF = 0.88, SIDE = 1.12, FRONT = 1.36, DOWN = 1.76;
  function bagMove(u, p, a, H, free, bagSide, K, n) {
    const at = (r, f, z) => K.from(p, a, r * H, f * H, z * H), dir = (r, f, z) => { const o = K.from({ x: 0, y: 0 }, a, r, f, z); return unit(o); }, end = K.bagOnBench(0, -free, n), up = n * 0.08;
    const o = through([[OFF, at(bagSide * -0.01, -0.15, 0.70)], [SIDE, at(free * 0.21, 0.05, 0.505 + up)], [FRONT, at(free * 0.10, 0.27, 0.43 + up)], [DOWN, end.o]], u);
    const l = unit(through([[OFF, dir(bagSide * 0.48, 0, 0.88)], [SIDE, dir(free * -0.25, -0.75, 0.42)], [FRONT, dir(free, -0.25, 0.10)], [DOWN, end.l]], u)), v = unit(through([[OFF, dir(0, 1, 0)], [SIDE, dir(-free * 0.15, 0.35, 0.93)], [FRONT, dir(0, -0.05, 1)], [DOWN, end.u]], u));
    return { o, l, u: v, w: K.ramp(u, OFF - 0.06, 0.20), strap: 1 - 0.9 * K.ramp(u, DOWN + 0.02, 0.26) };
  }
  /* THE LAST STEPS AND THE BAG */
  function shotC(items, t, dt, K, shot) {
    const { C, cam, place, pro, ease, lerp, umpChair, playerChair, restingBag, courtside, startActors, from, ramp, mixP } = K, k = C.bag, P = PLAYERS[0], H = visHeight(P), u = t - T0, two = K.D.entrance(P.id).bags === 2;
    const tall = BW < BH, free = HANDEDNESS.lefty(P.id) ? 1 : -1, F1 = free > 0 ? "R" : "L", bs = k.bag === "right" ? 1 : -1, s = ease(u / 2.1);
    cam(lerp(8.34, 8.72, s) + (tall ? 0.12 : 0), -5.75 + 0.12 * s, lerp(1.46, 1.38, s), (tall ? 1.60 : 1.66) * lerp(1, 1.05, s), BH * (tall ? 0.46 : 0.41));
    drawCourt(); startActors(); items.push(K.actor(0, drawNet));
    const c = { bag: k.bag, waveHand: k.wave, wave: 0, face: FACE, hold: /hang|throat/.test(WalkStyle.of(P.id).carry) ? "trail" : null, bend: 0.78 * ramp(u, 1.22, 0.5) * (1 - ramp(u, 1.92, 0.5)) };
    const you = K.body("you"), a = you.faceYaw, off = u >= OFF - 0.10;
    if (u > GRAB - 0.3) {                                                  // the free hand: to the strap, with the strap, off it again
      const strap = from(you, a, bs * 0.030 * H, 0.098 * H, 0.705 * H), T = off ? bagMove(u, you, a, H, free, bs, K, 0) : null, top = T && add(T.o, T.u, (0.036 + Body3D.STRAP * Math.max(0.55, T.strap)) * H);
      const h = T ? mixP(strap, top, ramp(u, OFF - 0.06, 0.2)) : strap; c.hands = { [F1]: { ...h, w: ramp(u, GRAB - 0.3, 0.3) * (1 - ramp(u, DOWN + 0.06, 0.42)), curl: 0.9 } };
      if (T) { c.bagAt = [T]; if (two) c.bagAt.push(bagMove(u, you, a, H, free, bs, K, 1)); }
    }
    const down = u > DOWN + 0.3; if (down) c.bag = null;
    c.look = { ...mixP({ x: 9.6, y: -2.9, z: 0.7 }, { x: 8.2, y: -5.2, z: 1.5 }, ramp(u, 1.95, 0.4)), w: 0.75 * ramp(u, 0.2, 0.5) };      // his eyes: the bench, then up again
    place("you", v => (v > 1e8 ? SPOT : FROM), t, dt, c, 1.12);
    pro(items, "you", "front", you);
    playerChair(items, 0); if (down) restingBag(items, 0, -free, two ? 2 : 1);
    umpChair(items, you); courtside(items);
    /* the other pro got there first: he is at his own bench beyond the chair, bag down, busy with his strings */
    playerChair(items, 1); restingBag(items, 1, 1, K.D.entrance(PLAYERS[1].id).bags); pro(items, "opp", "front", K.stand("opp", 8.02, 3.2, dt, { face: -2.5, strings: 1, rest: 0.6 }));
  }
  S.shots.C = shotC;
  /* HANDS: he straightens his strings; the bag lies on the bench behind him */
  function shotH(items, t, dt, K, shot) {
    const { C, cam, stand, pro, ease, lerp, playerChair, restingBag, courtside, startActors } = K, P = PLAYERS[0], k = visHeight(P) / 1.92, tall = BW < BH, free = HANDEDNESS.lefty(P.id) ? 1 : -1;
    const at = { x: 9.02, y: -2.35 }, push = ease((t - T1) / 1.2);
    cam(at.x - free * 0.05, at.y - 2.0, 1.50 * k, (tall ? 1.75 : 1.86) / k * lerp(1, 1.08, push), BH * (tall ? 0.51 : 0.455));      // one slow push; hat, hands and handle stay inside it
    drawCourt(); startActors(); items.push(K.actor(0, drawNet));
    playerChair(items, 0); restingBag(items, 0, -free, K.D.entrance(P.id).bags); { const far = []; courtside(far); items.push(...far.filter(o => o.y > 5.5)); }      // a clean picture: nothing close behind his elbow
    pro(items, "you", "front", stand("you", at.x, at.y, dt, { waveHand: C.bag.wave, wave: 0, strings: 1, face: Math.PI + 0.10 * free, rest: -0.5 * free, look: { x: at.x - free * 0.12, y: at.y - 1, z: 1.36 * k, w: 0.8 } }));
  }
  S.shots.H = shotH;
})(typeof window !== "undefined" ? window : globalThis);
