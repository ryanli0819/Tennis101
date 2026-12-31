/* THE TUNNEL (shot A, and behind the close-up P).
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only. */
(function (root) {
  const S = root.WalkOnScene; if (!S) throw new Error("scene-tunnel: src/walkon/walkon-scene.js must load first");
  /* the corridor */
  function shotA(items, t, dt, K, shot) {
    const { C, cam, place, stand, pro, ext, ground } = K;
    const tn = C.v.tunnel, W = 1.5, Hc = 2.7, you = place("you", u => ({ x: 0.15, y: 8 - 1.35 * u }), t, dt, { bag: C.bag.bag, waveHand: C.bag.wave, wave: 0 });
    const cy = you.y - 3.3; cam(0.2, cy, 1.55, 1.15, BH * 0.4);
    const y0 = cy + 0.5, yE = cy + 40, P = (x, y, z) => proj(x, y, z);
    b.fillStyle = tn.wallDark; b.fillRect(0, 0, BW, BH);                                   // the corridor goes on into the building
    poly([P(-W, y0, 0), P(W, y0, 0), P(W, yE, 0), P(-W, yE, 0)], tn.floor);
    if (C.floorKey !== tn.floor) {                                              // once per venue, not per frame
    C.floorKey = tn.floor;
    C.runner = shade(tn.floor, 0.16); C.edge = shade(tn.floor, 0.38); C.seam = shade(tn.floor, 0.55);
    }
    const yFar = cy + 26;
    ground(-0.58, y0, 0.58, yFar, C.runner);                                    // runner carpet, world-locked
    ground(-0.66, y0, -0.58, yFar, C.edge); ground(0.58, y0, 0.66, yFar, C.edge);
    for (let y = Math.floor(y0 / 0.32) * 0.32; y < yFar; y += 0.32) ground(-0.66, y, 0.66, y + 0.028, C.seam);
    poly([P(-W, y0, Hc), P(W, y0, Hc), P(W, yE, Hc), P(-W, yE, Hc)], tn.ceil);
    for (const X of [-W, W]) poly([P(X, y0, 0), P(X, yE, 0), P(X, yE, Hc), P(X, y0, Hc)], X < 0 ? tn.wall : shade(tn.wall, -0.12));
    const from = Math.floor(y0), sx = X => X < 0 ? 1 : -1;
    for (let y = from; y < cy + 26; y += 1) {                                             // deco per venue (WalkOnData tunnel.deco)
    if (y < y0) continue;
    for (const X of [-W + 0.01, W - 0.01]) {
      const wall = (ya, yb, za, zb, col) => poly([P(X, ya, za), P(X, yb, za), P(X, yb, zb), P(X, ya, zb)], col);
      if (tn.deco === "frames" && y % 3 === 0) { wall(y, y + 1.0, 1.2, 1.9, tn.decoA); wall(y + 0.08, y + 0.92, 1.28, 1.82, tn.decoB); }
      if (tn.deco === "photos" && y % 2 === 0) { wall(y, y + 1.2, 1.05, 2.0, tn.decoA); wall(y + 0.1, y + 1.1, 1.13, 1.92, tn.decoB); wall(y + 0.45, y + 0.75, 1.3, 1.75, shade(tn.decoA, -0.35)); }
      if (tn.deco === "streaks") { wall(y, y + 1, 2.05, 2.12, tn.decoA); wall(y, y + 1, 0.3, 0.34, tn.decoB); if (y % 4 === 0) wall(y, y + 0.12, 0.34, 2.05, tn.decoA); }
      if (tn.deco === "led") { const on = ((y + Math.floor(t * 3)) % 3 + 3) % 3 === 0; wall(y, y + 0.96, 0.25, 2.5, on ? tn.decoA : shade(tn.wall, 0.15)); if (on) wall(y + 0.2, y + 0.76, 1.1, 1.5, tn.decoB); }
    }
    if (y % 2 === 0) poly([P(-0.25, y, Hc - 0.01), P(0.25, y, Hc - 0.01), P(0.25, y + 1.0, Hc - 0.01), P(-0.25, y + 1.0, Hc - 0.01)], tn.light);   // strip lights
    }
    actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, abuf.width, abuf.height); actx.setTransform(AS, 0, 0, AS, 0, 0); b = actx;
    pro(items, "you", "front", you);
    const esc = C.v.escort.who;                                                            // who walks with you (WalkOnData escort)
    if (esc === "security") ext(items, "security", "front", place("security", u => ({ x: -0.85, y: 8 - 1.35 * u - 0.7 }), t, dt, {}));
    if (esc === "ballkid-ahead") ext(items, "kid", "front", place("kid", u => ({ x: -0.8, y: 8 - 1.35 * u - 0.9 }), t, dt, {}));
    if (tn.guards > 0) ext(items, "guard0", "front", stand("guard0", W - 0.35, 0.6, dt, { other: "front" }));
    if (tn.guards > 1) ext(items, "guard1", "front", stand("guard1", -W + 0.35, -1.0, dt, { other: "front" }));
  }
  S.shots.A = shotA;
  S.shots.P = shotA;
})(typeof window !== "undefined" ? window : globalThis);
