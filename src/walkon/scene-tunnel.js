/* THE TUNNEL (shots T and A; also the close-up P while his photograph is not there yet).
     T  0.00  from behind, low: a dark figure walking at the bright way out, the arena moving behind it
     A  1.15  from the front, low: he walks out of the dark up to the lens, through one pool of light after the other
   One scene of the walk-in (src/walkon/walkon-scene.js has the kit K, the cuts and the order). A shot is called once a frame with items (what to draw,
   sorted by depth), t (seconds since the walk-in began), dt, K (the kit) and its letter. Uses index.html's globals at call time only.
   The corridor is four painted sides (src/walkon/tunnel-art.js), laid out one column of a wall and one row of the floor at a time: in a straight corridor seen
   along its length a column (a row) has one distance, so plain drawImage gives true perspective. Camera moves and light: GAME-DESIGN. */
(function (root) {
  const S = root.WalkOnScene, ART = root.TunnelArt; if (!S || !ART) throw new Error("scene-tunnel: src/walkon/walkon-scene.js and tunnel-art.js must load first");
  const { mod, lampAt, ARENA } = ART, FAR = 24;
  let T = null;                                                                // this venue's paper
  S.bakes.push(C => { T = ART.of(C.conf.venue + C.conf.session, C.v, C.conf.session === "night"); const n = parseInt(C.v.tunnel.light.slice(1), 16), at = a => `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; C.shine = [at(0.62), at(0.22), at(0)]; });

  /* the empty corridor as far as `end` metres from the camera. In whole design pixels (PX buffer pixels): the same grain and the same work on every screen */
  function corridor(end) {
    const g = b, W = T.W, H = T.HC, cy = -CAM_BACK, st = PX, s = F / end, L = -W - CAM_X, R = W - CAM_X, cx = BW / 2, PL = T.PPM * T.LEN, near = T.PPM * 0.8 / F, wallH = H + T.MIRROR;
    const x0 = Math.round((cx + L * s) / st) * st, x1 = Math.round((cx + R * s) / st) * st, y0 = Math.round((HZ + (CAM_H - H) * s) / st) * st, y1 = Math.round((HZ + CAM_H * s) / st) * st;
    const level = d => { const q = near * d; return q < 1.5 ? 0 : q < 3 ? 1 : q < 6 ? 2 : 3; };
    const row = (t, d, y) => { const m = level(d), z = F / d; g.drawImage(t[m], 0, mod((cy + d) * T.PPM, PL) >> m, t[m].width, 1, cx + L * z, y, 2 * W * z, st); };
    for (let y = Math.max(0, y1); y < BH; y += st) row(T.floor, CAM_H * F / Math.max(0.5, y + st / 2 - HZ), y);
    for (let y = Math.min(BH, y0) - st; y > -st; y -= st) row(T.ceil, (H - CAM_H) * F / Math.max(0.5, HZ - y - st / 2), y);
    const col = (t, d, x) => { const m = level(d), z = F / d, a = Math.round((HZ + (CAM_H - H) * z) / st) * st, h = Math.round((HZ + CAM_H * z) / st) * st - a; g.drawImage(t[m], mod((cy + d) * T.PPM, PL) >> m, 0, 1, t[m].height, x, a, st, h * wallH / H); };
    for (let x = 0; x < x0; x += st) col(T.left, L * F / (x + st / 2 - cx), x);
    for (let x = Math.max(0, x1); x < BW; x += st) col(T.right, R * F / (x + st / 2 - cx), x);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const glow = (x, y, r, a) => { b.globalCompositeOperation = "lighter"; b.globalAlpha = a; b.imageSmoothingEnabled = true; b.drawImage(T.halo, x - r, y - r, 2 * r, 2 * r); b.imageSmoothingEnabled = false; b.globalAlpha = 1; b.globalCompositeOperation = "source-over"; };
  /* what is far away sinks into colour `c`: the corridor's own outline at a few distances, laid over each other */
  function haze(c, from, to, n, a) { b.fillStyle = c; b.globalAlpha = a; for (let k = 0; k < n; k++) { const s = F / (from + (to - from) * k / (n - 1)); b.fillRect(Math.round(BW / 2 + (-T.W - CAM_X) * s), Math.round(HZ + (CAM_H - T.HC) * s), Math.round(2 * T.W * s), Math.round(T.HC * s)); } b.globalAlpha = 1; }
  /* the air under each lamp, and the lamp again in the polished floor */
  function lampLight(tn, end) {
    const cy = -CAM_BACK, W2 = T.deco === "frames" ? 0.22 : 0.15; b.globalCompositeOperation = "lighter"; b.fillStyle = tn.light;
    for (let k = Math.ceil((cy + 1.2) / T.LAMP - 0.5); k < Math.floor((cy + Math.min(end, 11)) / T.LAMP - 0.5) + 1; k++) { const y = (k + 0.5) * T.LAMP, p = (x, z, d = 0) => proj(x, y + d, z);
      if (T.deco !== "led") { b.globalAlpha = 0.04; poly([p(-W2, T.HC), p(W2, T.HC), p(0.95, 0), p(-0.95, 0)], tn.light); }
      if (T.deco !== "frames") { b.globalAlpha = 0.12; poly([p(-W2, -T.HC, -0.6), p(W2, -T.HC, -0.6), p(W2, -T.HC, 0.6), p(-W2, -T.HC, 0.6)], tn.light); } }
    b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
  }
  /* led screens: a wave of light runs along both walls to the court */
  function ledWave(tn, t, dir, end) {
    if (T.deco !== "led") return; const cy = -CAM_BACK; b.globalCompositeOperation = "lighter"; b.globalAlpha = 0.16;
    for (let k = 0; k < 3; k++) { const y = cy + (dir > 0 ? mod(t * 7 + k * 5, 15) : 15 - mod(t * 7 + k * 5, 15)) + 0.7, e = Math.min(y + 0.9, cy + end); if (e > y) for (const X of [-T.W, T.W]) poly([proj(X, y, 0.17), proj(X, e, 0.17), proj(X, e, T.HC - 0.1), proj(X, y, T.HC - 0.1)], tn.decoA); }
    b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
  }
  /* a figure in the corridor is as bright as the lamp over him */
  const lamp = y => 0.50 + 0.56 * lampAt(y) * T.lamp / 0.86 + 0.24 * (T.amb - 0.34);
  function inLight(items, level) {                                              // the last figure on the list is drawn in this light: level() = 1 as the match lights him
    const it = items[items.length - 1], draw = it && it.draw; if (!draw) return;
    it.draw = () => { const d0 = Body3D.draw, k = level(); Body3D.draw = (g, c, P, J, o) => d0(g, c, P, J, { ...o, light: { x: o.light.x, lo: o.light.lo * k * 0.86, hi: o.light.hi * Math.min(1.12, k * 1.08) } }); try { draw(); } finally { Body3D.draw = d0; } };
  }
  /* his mirror picture in the floor: the actors' layer upside down under his feet, faint. Drawn when everybody is there (y = in front of all) */
  function mirrored(items, p, a) {
    items.push({ y: -1e9, draw: () => { const f = proj(p.x, p.y), h = Math.min(f.y, BH - f.y); if (h < 2) return; const wd = 0.9 * f.s, x = Math.max(0, f.x - wd), w = Math.min(BW, f.x + wd) - x; if (w < 2) return;
      bMain.save(); bMain.globalAlpha = a; bMain.setTransform(1, 0, 0, -1, 0, 2 * f.y); bMain.drawImage(abuf, x * AS, (f.y - h) * AS, w * AS, h * AS, x, f.y - h, w, h); bMain.restore(); } });
  }
  const upright = K => K.clamp01((BH / BW - 0.9) / 0.6);                        // 0 on a wide screen, 1 on a phone held upright
  /* F so that a man H metres tall is `part` of the picture's height at d metres, his head `head` of it from the top */
  function frameOn(K, x, y, d, h, part, dNow, head) { const H = visHeight(PLAYERS[0]); F = part * BH * d / H; CAM_X = x; CAM_BACK = -(y - dNow); CAM_H = h; HZ = head * BH - (h - H) * F / dNow; }

  const T1 = S.SHOTS.find(s => s.id === "A").t0, T2 = S.SHOTS.find(s => s.id === "P").t0;
  const carry = (C, K) => { const c = { bag: C.bag.bag, waveHand: C.bag.wave, wave: 0 }; if (K.D.entrance(PLAYERS[0].id).shoesShots.indexOf("A") >= 0) c.shoes = 1; return c; };
  function actors() { actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, abuf.width, abuf.height); actx.setTransform(AS, 0, 0, AS, 0, 0); actx.imageSmoothingEnabled = false; b = actx; }

  /* FROM BEHIND: the way out is DOOR metres from where he starts */
  const DOOR = 6.2;
  function shotT(items, t, dt, K) {
    const { C, place, stand, pro, ext, clamp01, ease, lerp } = K, tn = C.v.tunnel, night = C.conf.session === "night", u = clamp01(t / T1), up = upright(K);
    const you = place("you", q => ({ x: 0.12, y: 1.35 * q }), t, dt, carry(C, K));
    const d = lerp(4.7, 3.7, u); frameOn(K, lerp(lerp(-0.62, -0.18, ease(u)), you.x - 0.12, 0.75 * up), you.y, 4.7, lerp(0.62, 0.95, u), lerp(0.46, 0.36, up), d, lerp(0.30, 0.33, up));
    const end = DOOR + CAM_BACK, r = corridor(end), cx = BW / 2, s = F / end;
    // the way out: the wall round the door, and the arena far behind it, so it slides and opens as the camera moves in
    const hw = 1.2, hd = 2.45, dx = cx + (-hw - CAM_X) * s, dw = 2 * hw * s, dy = HZ + (CAM_H - hd) * s, dh = hd * s, far = end + 17, s2 = F / far;
    b.fillStyle = shade(tn.doorCol, -0.25); b.fillRect(r.x, r.y, r.w, r.h); b.fillStyle = shade(tn.doorCol, 0.35); b.fillRect(dx - 0.1 * s, dy - 0.1 * s, dw + 0.2 * s, dh + 0.1 * s);
    b.save(); b.beginPath(); b.rect(dx, dy, dw, dh); b.clip(); b.fillStyle = C.v.bowl.court; b.fillRect(dx, HZ, dw, BH - HZ);
    b.drawImage(T.arena[Math.floor(t * 5) % 2], cx + (-ARENA.w / 2 - CAM_X) * s2, HZ + (CAM_H - ARENA.h) * s2, ARENA.w * s2, ARENA.h * s2);
    b.fillStyle = "#f4f6f8"; b.fillRect(dx, HZ + CAM_H * F / (end + 6), dw, Math.max(1, 0.06 * s));
    K.flashes(t, night ? 5 : 2, (i, h) => ({ x: dx + dw * h(1), y: dy + dh * 0.55 * h(2), r: 1.5 * PX + 0.05 * s }));
    b.globalAlpha = night ? 0.06 : 0.16; b.fillStyle = tn.light; b.fillRect(dx, dy, dw, dh); b.restore(); b.globalAlpha = 1;
    // its light comes in over the floor, the walls and the air
    haze(tn.light, end * 0.97, end * 0.34, 9, 0.022); b.globalCompositeOperation = "lighter";
    const a = proj(0, DOOR), z = proj(0, DOOR - end * 0.82), g = b.createLinearGradient(0, a.y, 0, z.y); g.addColorStop(0, C.shine[0]); g.addColorStop(0.35, C.shine[1]); g.addColorStop(1, C.shine[2]);
    b.globalAlpha = 0.5; for (const e of [0, 0.28]) poly([proj(-hw - e * 0.3, DOOR), proj(hw + e * 0.3, DOOR), proj(0.72 + e, DOOR - end * 0.82), proj(-0.72 - e, DOOR - end * 0.82)], g); b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
    lampLight(tn, end); ledWave(tn, t, 1, end); glow(dx + dw / 2, dy + dh * 0.5, dw * 1.6, 0.30);
    actors(); pro(items, "you", "back", you);
    if (tn.guards > 0) ext(items, "guard0", "front", stand("guard0", T.W - 0.32, DOOR - 0.5, dt, { other: "front" }));
    if (tn.guards > 1) ext(items, "guard1", "front", stand("guard1", -T.W + 0.32, DOOR - 0.5, dt, { other: "front" }));
    if (C.v.escort.who === "ballkid-ahead") ext(items, "kid", "back", place("kid", q => ({ x: -0.6, y: 1.35 * q + 1.5 }), t, dt, {}));
    if (C.v.escort.who === "security") ext(items, "security", "back", place("security", q => ({ x: -0.72, y: 1.35 * q + 1.3 }), t, dt, {}));
    items.push({ y: -1e8, draw: () => {                                       // the light is behind them: dark figures, and the glare eats a little of their outline
      actx.globalCompositeOperation = "source-atop"; actx.fillStyle = shade(tn.wallDark, -0.86); actx.globalAlpha = 0.80; actx.fillRect(0, 0, BW, BH);
      const gx = dx + dw / 2, gy = dy + dh * 0.45, gr = dw * 0.95; actx.globalAlpha = 0.42; actx.imageSmoothingEnabled = true; actx.drawImage(T.halo, gx - gr, gy - gr, 2 * gr, 2 * gr); actx.imageSmoothingEnabled = false; actx.globalAlpha = 1; actx.globalCompositeOperation = "source-over"; } });
    mirrored(items, you, 0.4);
  }

  /* FROM THE FRONT */
  function shotA(items, t, dt, K, shot) {
    const { C, place, stand, pro, ext, clamp01, ease, lerp } = K, tn = C.v.tunnel, close = shot === "P", up = upright(K), t0 = close ? T2 : T1, u = clamp01((t - t0) / ((close ? 4.6 : T2) - t0));
    const y0 = 3.1, you = place("you", q => ({ x: 0.06, y: y0 - 1.35 * (q - t0) }), t, dt, carry(C, K));
    if (close) { const d = lerp(1.75, 1.45, ease(u)); frameOn(K, lerp(-0.10, 0.02, u), you.y, 1.45, 1.5, lerp(1.9, 1.5, up), d, lerp(0.10, 0.2, up)); }
    else { const d = lerp(4.9, 2.55, u * (1.25 - 0.25 * u)); frameOn(K, lerp(lerp(-0.7, -0.08, ease(u)), you.x, 0.8 * up), you.y, 2.55, lerp(0.55, 1.3, ease(u)), lerp(0.98, 0.66, up), d, lerp(lerp(0.24, 0.07, u), lerp(0.30, 0.20, u), up)); }
    const r = corridor(FAR); b.fillStyle = shade(tn.wallDark, -0.8); b.fillRect(r.x, r.y, r.w, r.h);
    haze(shade(tn.wallDark, -0.85), FAR, 5.5, 7, 0.17); lampLight(tn, FAR); ledWave(tn, t, -1, FAR);
    actors(); pro(items, "you", "front", you); inLight(items, () => lamp(you.y));
    if (!close) mirrored(items, you, T.deco === "frames" ? 0.14 : 0.26);
    const esc = C.v.escort.who, walks = (key, x, y) => { const p = place(key, q => ({ x, y: y0 + y - 1.35 * (q - t0) }), t, dt, {}); ext(items, key, "front", p); inLight(items, () => lamp(p.y)); };      // who walks with him (WalkOnData escort)
    if (close) return;
    if (esc === "security") walks("security", -0.95, 1.1); if (esc === "ballkid-ahead") walks("kid", -0.85, 0.75);
    if (tn.guards > 0) { ext(items, "guard0", "front", stand("guard0", T.W - 0.3, 4.9, dt, { other: "front" })); inLight(items, () => lamp(4.9)); }
    if (tn.guards > 1) { ext(items, "guard1", "front", stand("guard1", -T.W + 0.3, 6.4, dt, { other: "front" })); inLight(items, () => lamp(6.4)); }
  }
  Object.assign(S, { frameOn, upright, inLight });
  S.shots.T = shotT;
  S.shots.A = shotA;
  S.shots.P = shotA;
})(typeof window !== "undefined" ? window : globalThis);
