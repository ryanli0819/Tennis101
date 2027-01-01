/* THE ENTRANCE (shots B and V): out of the light into the bowl, and the bowl answers.
     B  4.60  one camera low on the court: he comes out of the players' mouth, up to the lens until he is waist-up, and the free hand goes up to the stands
     V  7.00  on the same wave the camera pulls back and rises: the whole stadium round him (at night the house lights come up now)
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only.
   Mirrored world: his door at -x, +y. The crowd is the match's own (Venue.react: on their feet, arms up, clapping); flashes, hands over the rail and the
   spotlight are laid over it here. Light, places and camera moves: GAME-DESIGN; hands over the rail: SEEN (walkon.grok.json s3 00:09). */
(function (root) {
  const S = root.WalkOnScene, ART = root.TunnelArt; if (!S || !ART) throw new Error("scene-entrance: src/walkon/walkon-scene.js and tunnel-art.js must load first");
  const TB = S.SHOTS.find(s => s.id === "B").t0, TV = S.SHOTS.find(s => s.id === "V").t0, TC = S.SHOTS.find(s => s.id === "C").t0;
  const X0 = -3.1, X1 = -1.1, DOORX = -2.05, wallY = x => STADIUM.b0 * Math.sqrt(Math.max(0, 1 - (x / STADIUM.a0) ** 2)) - 0.05;
  let halo = null, warm = null, beam = null;
  S.bakes.push(C => { halo = ART.halo(C.v.tunnel.light); warm = warm || ART.halo("#fff6dc"); beam = ART.halo(ART.mix(C.v.bowl.wall, "#cfe0ff", 0.55)); });
  const add = (g, im, x, y, rx, ry, a) => { g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(im, x - rx, y - ry, 2 * rx, 2 * ry); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };

  /* camera flashes in the stands: a seat of the bowl's far half, wherever it is on the screen */
  const seat = (i, h) => { const k = Math.floor(h(1) * 13), a = Math.PI * (0.12 + 0.76 * h(2)), p = proj((STADIUM.a0 + 1 + k) * Math.cos(a), (STADIUM.b0 + 1 + k) * Math.sin(a), STADIUM.wallH + k * STADIUM.rise + 0.7); return p.x < 0 || p.x > BW || p.y < 0 || p.y > BH ? null : { x: p.x, y: p.y, r: Math.min(4 * PX, PX + 0.11 * p.s) }; };
  /* fans on their feet at the rail on both sides of the mouth, reaching for him: people of the same few squares as the rest of the crowd (Venue.people), one now and then with a lit phone */
  function overTheRail(t, sc) {
    const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    for (let k = 0; k < 22; k++) { const side = k % 2 ? 1 : -1, x = (side < 0 ? X0 - 0.95 : X1 + 0.95) + side * ((k >> 1) * 0.56 + 0.1 * Math.sin(k * 7.3)), p = proj(x, wallY(x) + 0.45, STADIUM.wallH - 0.15), s = p.s; if (p.x < -s || p.x > BW + s) continue;
      const w = Math.sin(t * (5 + k % 3) + k * 2.1), y = p.y - (0.03 + 0.03 * w) * s, shirt = shade(sc.crowd[(k * 5) % sc.crowd.length], -0.12), skin = shade(sc.skin[k % sc.skin.length], -0.12), hair = ["#1b1b1f", "#5a4232", "#2a1c14", "#8a6a42"][k % 4];
      R(p.x - 0.23 * s, y - 0.95 * s, 0.46 * s, 0.95 * s, shirt); R(p.x + 0.08 * s, y - 0.95 * s, 0.15 * s, 0.95 * s, shade(shirt, -0.25)); R(p.x - 0.125 * s, y - 1.22 * s, 0.25 * s, 0.27 * s, skin); R(p.x - 0.14 * s, y - 1.29 * s, 0.28 * s, 0.13 * s, hair); if (s > 26 * PX) for (const q of [-0.06, 0.05]) R(p.x + q * s, y - 1.11 * s, 0.035 * s, 0.045 * s, "#20160f");
      for (const q of k % 3 ? [-side] : [-1, 1]) { const ax = p.x + q * 0.25 * s, up = (0.5 + 0.10 * (k % 3) + 0.05 * w * q) * s; R(ax - 0.05 * s, y - 0.9 * s - up * 0.45, 0.11 * s, up * 0.5, shirt); R(ax + (q * 0.03 + 0.03 * w) * s - 0.045 * s, y - 0.9 * s - up, 0.10 * s, up * 0.6, skin); if (k % 5 === 1) R(ax - 0.05 * s, y - 0.9 * s - up - 0.17 * s, 0.13 * s, 0.17 * s, "#dff0ff"); } }
  }
  /* searchlights over the stands on a night of a big match: pools of the venue's colour that wander over the people */
  function sweepLights(t, col, k) { for (let j = 0; j < 4; j++) { const a = Math.PI * (0.5 + 0.34 * Math.sin(t * (0.9 + 0.17 * j) + j * 1.9)), n = 4 + 3 * Math.sin(t * 1.3 + j * 2.3), p = proj((STADIUM.a0 + n) * Math.cos(a), (STADIUM.b0 + n) * Math.sin(a), STADIUM.wallH + n * STADIUM.rise), r = 3.4 * p.s; if (p.x > -r && p.x < BW + r) add(bMain, col, p.x, p.y, r, r * 0.75, k); } }
  /* everything but the people is dimmed by `k` (both layers): the house lights are down, the spotlight is on him */
  function dim(k) { if (k <= 0) return; bMain.globalAlpha = k; bMain.fillStyle = "#04060f"; bMain.fillRect(0, 0, BW, BH); bMain.globalAlpha = 1; actx.globalCompositeOperation = "source-atop"; actx.globalAlpha = k; actx.fillStyle = "#04060f"; actx.fillRect(0, 0, BW, BH); actx.globalAlpha = 1; actx.globalCompositeOperation = "source-over"; }
  function spot(p, k) {
    if (k <= 0) return; const f = proj(p.x, p.y), top = { x: f.x + BW * 0.34, y: -BH * 0.12 }, r = 1.05 * f.s, g = bMain; add(g, warm, f.x, f.y, r * 1.5, r * 0.5, 0.75 * k); add(g, warm, f.x, f.y, r * 3, r * 1.1, 0.3 * k);
    g.globalCompositeOperation = "lighter"; g.fillStyle = "#fff6dc"; for (const [w, a] of [[1, 0.045], [0.72, 0.05]]) { g.globalAlpha = a * k; g.beginPath(); g.moveTo(top.x - 3 * PX, top.y); g.lineTo(top.x + 3 * PX, top.y); g.lineTo(f.x + r * w, f.y); g.lineTo(f.x - r * w, f.y); g.closePath(); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }

  function shotB(items, t, dt, K, shot) {
    const { C, place, pro, ext, walk, clamp01, ease, lerp, mouth, startActors } = K, v = C.v, k = C.bag, night = C.conf.session === "night", up = S.upright(K);
    const path = u => walk([[TB, DOORX, 20.5], [TB + 7.3, -5.2, 12.5]], u), here = path(t), wave = ease((t - 5.45) / 0.8);         // up once, and it stays up until the picture changes to the chair
    const carry = { bag: k.bag, waveHand: k.wave, wave, free: clamp01((t - 4.75) / 0.75) }; if (K.D.entrance(PLAYERS[0].id).shoesShots.indexOf("B") >= 0) carry.shoes = 1;
    const you = place("you", path, t, dt, carry);
    if (shot === "V") { const u = ease((t - TV) / (TC - TV)), d = lerp(4.6, 9.2, u); S.frameOn(K, you.x + lerp(1.0, 2.2, u) * (1 - 0.84 * up), you.y, d, lerp(1.25, 3.4, u), lerp(lerp(0.60, 0.40, up), lerp(0.235, 0.27, up), u), d, lerp(lerp(0.32, 0.40, up), lerp(0.72, 0.64, up), u)); }
    else { const u = clamp01((t - TB) / (TV - TB)), d0 = 7.6, d1 = lerp(3.0, 3.5, up), d = lerp(d0, d1, u * (1.3 - 0.3 * u)); S.frameOn(K, you.x + lerp(0.5, 0.35, ease(u)) * (1 - 0.8 * up), you.y, d0, lerp(0.95, 1.4, ease(u)), lerp(0.53, 0.31, up), d, lerp(lerp(0.30, 0.25, u), lerp(0.40, 0.27, u), up)); }
    Venue.react("roar", gameT);                                                // the match's own crowd: on their feet as long as he is in the picture, and a little after
    drawCourt(); mouth(X0, X1);
    const house = night ? (shot === "V" ? 0.5 * (1 - ease((t - TV - 0.15) / 0.55)) : 0.5) : 0;
    startActors(); actx.globalCompositeOperation = "destination-out"; actx.fillStyle = "#000"; poly(C.gap, "#000"); actx.globalCompositeOperation = "source-over"; b = bMain; overTheRail(t, SCENE());
    dim(house); if (night) sweepLights(t, beam, house * 0.5 + 0.12); K.flashes(t, night ? 16 : 6, seat); spot(you, night ? Math.min(1, house * 2) : 0);
    const m = proj((X0 + X1) / 2, wallY(DOORX), 1.3), glow = m.s * 2.6; add(bMain, halo, m.x, m.y, glow, glow, night ? 0.5 : 0.28);     // the light he comes out of
    if (night && shot === "V") { const on = ease((t - TV - 0.15) / 0.3), flare = 1 + 1.6 * Math.exp(-Math.max(0, t - TV - 0.3) * 4); if (on > 0) for (let j = 0; j < STADIUM.segs; j += 6) { const q = ringPoint(STADIUM.tiers, j); if (q.y + CAM_BACK < 4) continue; const p = proj(q.x, q.y, q.z), r = 12 * PX * flare; add(bMain, warm, p.x, p.y, r, r, 0.7 * on); } }
    b = actx; pro(items, "you", "front", you); S.inLight(items, () => night ? 1.0 : lerp(0.62, 1.04, ease((wallY(you.x) + 0.3 - you.y) / 0.9)));
    if (v.ballKids.walkOn === "behind") { ext(items, "kid", "front", place("kid", u => { const p = path(u - 1.5); return { x: p.x + 0.62, y: p.y + 0.5 }; }, t, dt, {}));   // behind him: never in front of the hands
                                          ext(items, "kid2", "front", place("kid2", u => { const p = path(u - 1.9); return { x: p.x - 0.5, y: p.y + 0.9 }; }, t, dt, {})); }
    const off = k.wave === "right" ? 1 : -1;                                           // screen side away from the waving hand: the kid covered it (Ryan, Dec 27)
    if (v.ballKids.walkOn === "ahead") ext(items, "kid", "front", place("kid", u => { const p = path(u + 0.3); return { x: p.x + off * 1.05, y: p.y }; }, t, dt, {}));
  }
  S.shots.B = shotB;
  S.shots.V = shotB;
})(typeof window !== "undefined" ? window : globalThis);
