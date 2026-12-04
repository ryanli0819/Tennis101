/* WALK-ON (Ryan, Nov 29 order KYL-17, continued Dec 3: "continue the tasks of making the POV walk in").
   A first-person walk from the tunnel to the net before the first point, in the game's own engine and stadium, then the
   match starts with no warm-up. Six beats (Ryan's list):
     1 look down at your kit and bag   2 tunnel and lights   3 wave to the crowd   4 the ball kid's hand
     5 your bench and the umpire's greeting   6 the photo at the net with your opponent and a guest
   Skippable at any time (any key, click or tap). Venue: the game's own stadium (STADIUM in index.html), so every place
   below (tunnel mouth, benches, umpire chair, photo spot) is GAME-DESIGN, not measured from a real venue; Kyle's
   film-measured version (branch kyle/walkon-int) can replace these numbers when it lands.
   Pure timeline + drawing; index.html passes in proj / pixel helpers and applies the camera and the opponent's position.
   Left-handers (Shelton, Tien, Nadal: handedness.js) carry the bag on the other shoulder and use the other free hand. */
(function (root) {
  const T_END = 19.2;
  // You (the camera): [t, x, y, look]  look: 0 = level, + = eyes down (shifts the horizon up), − = eyes up
  const ME = [[0, 3.2, -19.6, 0.75], [2.4, 3.2, -19.6, 0.75], [3.2, 3.2, -19.6, 0], [5.8, 3.6, -14.6, 0], [7.8, 5.0, -13.2, -0.08],
              [8.6, 5.6, -12.6, 0.12], [10.4, 5.6, -12.6, 0.12], [14.2, 6.6, -2.6, 0.05], [15.0, 6.6, -2.6, 0.05],
              [16.8, 0.6, -2.6, 0.04], [T_END, 0.6, -2.6, 0.04]];
  // Your opponent: [t, x, y] (far side, walks in from his own tunnel, to his bench, then to the net for the photo)
  const OPP = [[0, -3.5, 19.4], [3.0, -3.5, 19.4], [12.4, -7.0, 2.8], [14.4, -7.0, 2.8], [16.6, 0.3, 1.2], [T_END, 0.3, 1.2]];
  const BEATS = [[0, "kit"], [3.2, "tunnel"], [5.8, "wave"], [8.6, "ballkid"], [10.4, "bench"], [15.0, "photo"]];
  const FLASH_T = 17.8, PLACES = { umpire: [7.4, 0.0], myBench: [7.4, -2.7], oppBench: [-7.4, 2.7], guest: [-0.75, 1.2], ballkid: [6.5, -11.4] };
  const ease = u => u * u * (3 - 2 * u);
  function track(keys, t) {
    if (t <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const a = keys[i - 1], c = keys[i], u = ease((t - a[0]) / ((c[0] - a[0]) || 1));
      return a.slice(1).map((v, k) => v + (c[k + 1] - v) * u);
    }
    return keys[keys.length - 1].slice(1);
  }
  const beatAt = t => { let b = BEATS[0][1]; for (const [s, n] of BEATS) if (t >= s) b = n; return b; };

  function create() {
    let t = 0, on = false, onEnd = null, last = null;
    const w = {
      T_END, BEATS, PLACES, FLASH_T,
      active: () => on,
      time: () => t,
      beat: () => beatAt(t),
      start(done) { t = 0; on = true; onEnd = done; last = null; },
      skip() { if (!on) return; on = false; const f = onEnd; onEnd = null; f && f(); },
      /* One step: returns the camera (x, y, look, bob) and the opponent's place and velocity. */
      step(dt) {
        if (!on) return null;
        t += dt;
        if (t >= T_END) { w.skip(); return null; }
        const [x, y, look] = track(ME, t), [ox, oy] = track(OPP, t);
        const v = last ? Math.hypot(x - last.x, y - last.y) / Math.max(dt, 1e-3) : 0;
        const o = last ? { vx: (ox - last.ox) / Math.max(dt, 1e-3), vy: (oy - last.oy) / Math.max(dt, 1e-3) } : { vx: 0, vy: 0 };
        last = { x, y, ox, oy };
        return { x, y, look, walking: v > 0.3, speed: v, opp: { x: ox, y: oy, ...o } };
      },
    };
    return w;
  }

  /* WORLD props on the actor layer (court metres, projected): umpire chair with the umpire, both benches, the ball kid,
     the guest for the photo. g = { b, proj, PX } with b the actor context (buf units). */
  function blockFigure(g, x, y, H, c, wave) {
    const { proj } = g, b = g.b, base = proj(x, y, 0), s = base.s, R = (dx, z0, wd, hh, col) => {
      const p = proj(x + dx, y, z0 + hh); b.fillStyle = col; b.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, Math.round(wd * s)), Math.max(1, Math.round(hh * s)));
    };
    R(-0.13, 0, 0.1, H * 0.47, c.legs); R(0.03, 0, 0.1, H * 0.47, c.legs);
    R(-0.2, H * 0.47, 0.4, H * 0.36, c.top);
    R(-0.11, H * 0.83, 0.22, H * 0.15, c.skin); R(-0.12, H * 0.94, 0.24, H * 0.05, c.hair);
    if (wave) R(0.2, H * 0.78 + 0.05 * Math.sin(wave * 9), 0.07, H * 0.24, c.skin);
  }
  function drawWorld(g, t, items) {
    const { proj, PX } = g;
    const box = (x, y, z, wx, wy, hz, col) => {                    // a simple upright box (bench, chair); g.b is read at draw time
      const p0 = proj(x - wx / 2, y, z), p1 = proj(x + wx / 2, y, z + hz), b = g.b;
      b.fillStyle = col; b.fillRect(Math.round(p0.x), Math.round(p1.y), Math.max(PX, Math.round(p1.x - p0.x)), Math.max(PX, Math.round(p0.y - p1.y)));
    };
    const [ux, uy] = PLACES.umpire, [bx, by] = PLACES.myBench, [cx, cy] = PLACES.oppBench, [gx, gy] = PLACES.guest, [kx, ky] = PLACES.ballkid;
    items.push({ y: uy + 0.02, draw: () => {                       // umpire chair: legs, platform, the umpire (waves in beat 5)
      box(ux - 0.3, uy, 0, 0.08, 0, 1.8, "#c9ced8"); box(ux + 0.3, uy, 0, 0.08, 0, 1.8, "#c9ced8");
      box(ux, uy, 1.8, 0.8, 0, 0.12, "#2d3a55"); box(ux, uy, 1.92, 0.7, 0, 0.5, "#16213a");
      blockFigure(g, ux, uy - 0.05, 0.95, { legs: "#16213a", top: "#1e2d52", skin: "#e8c09a", hair: "#3a2a20" }, t > 13.8 && t < 15.4 ? t : 0);
    } });
    items.push({ y: by, draw: () => { box(bx, by, 0, 1.6, 0, 0.45, "#3b4f78"); box(bx, by, 0.45, 1.6, 0, 0.5, "#24324f"); } });
    items.push({ y: cy, draw: () => { box(cx, cy, 0, 1.6, 0, 0.45, "#3b4f78"); box(cx, cy, 0.45, 1.6, 0, 0.5, "#24324f"); } });
    if (t < 11.2) items.push({ y: ky, draw: () => blockFigure(g, kx, ky, 1.35, { legs: "#1d2a4a", top: "#7a3c98", skin: "#d9ac85", hair: "#2a1c14" }, 0) });
    if (t > 14.6) items.push({ y: gy, draw: () => blockFigure(g, gx, gy, 1.76, { legs: "#1b1b1f", top: "#22262e", skin: "#efc6a0", hair: "#b8b8b8" }, 0) });
  }

  /* FIRST-PERSON overlay, in CSS px on the main canvas: your kit and bag, the tunnel, your hands, the ball kid's hand,
     the photo flash, the fade out and the skip hint. o = { ctx, W, H, kit, skin, racket, lefty, still, phone } */
  function drawOverlay(o, t) {
    const { ctx, W, H } = o, P = Math.max(3, Math.round(Math.min(W, H) / 120));
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.max(P, Math.round(w / P) * P), Math.max(P, Math.round(h / P) * P)); };
    const side = o.lefty ? -1 : 1;                                   // racket side: +1 = right of the screen
    const shirt = o.kit.shirt || "#3a5a9a", shorts = o.kit.shorts || "#f1f1ec", skin = o.skin || "#e1b48b";
    // 2 TUNNEL: dark walls close the view, ceiling lights slide past, then it opens into the floodlit bowl
    if (t < 6.4) {
      const k = t < 4.4 ? 1 : Math.max(0, 1 - (t - 4.4) / 2.0), m = W * 0.34 * k, ceil = H * 0.3 * k;
      ctx.fillStyle = "rgba(6,9,16,0.96)";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(m, ceil); ctx.lineTo(m, H - ceil * 0.4); ctx.lineTo(0, H); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - m, ceil); ctx.lineTo(W - m, H - ceil * 0.4); ctx.lineTo(W, H); ctx.fill();
      ctx.fillRect(0, 0, W, ceil);
      for (let i = 0; i < 4; i++) {                                 // lights pass overhead as you walk
        const u = ((t * 0.55 + i / 4) % 1), y = ceil * (0.15 + 0.85 * u), wl = (W - 2 * m) * (0.2 + 0.5 * u);
        if (k > 0.05) R(W / 2 - wl / 2, y, wl, P * (1 + Math.round(2 * u)), `rgba(236,246,255,${(0.35 + 0.6 * u) * k})`);
      }
    }
    // 1 KIT AND BAG: looking down, the shirt fills the bottom of the view, the bag strap crosses it, racket handles over the shoulder
    if (t < 3.4) {
      const lift = t < 2.4 ? 1 : 1 - (t - 2.4) / 1.0, top = H * (1.02 - 0.42 * lift);
      R(W * 0.18, top, W * 0.64, H, shirt); R(W * 0.2, top + H * 0.3, W * 0.6, H, shorts);
      R(W * 0.18, top, W * 0.64, P, "rgba(255,255,255,0.18)");
      for (let k = 0; k < 9; k++) R(W * (0.5 - side * (0.3 - k * 0.07)), top + k * H * 0.045, W * 0.08, H * 0.05, "#1b1b22");   // strap
      R(W * (0.5 + side * 0.3) - W * 0.03, top - H * 0.16 * lift, W * 0.06, H * 0.2, o.racket.frame);                          // handles
      R(W * (0.5 + side * 0.3) + W * 0.035, top - H * 0.13 * lift, W * 0.05, H * 0.17, o.racket.accent || "#eee");
      R(W * 0.06, top + H * 0.08, W * 0.1, H * 0.22, skin); R(W * 0.84, top + H * 0.08, W * 0.1, H * 0.22, skin);              // hands at your sides
    }
    // 3 WAVE: your free hand comes up and waves to the crowd
    if (t > 5.6 && t < 8.6) {
      const u = Math.min(1, (t - 5.6) / 0.5, (8.6 - t) / 0.5), wv = o.still ? 0 : Math.sin(t * 10) * W * 0.03;
      const hx = W * (0.5 - side * 0.3) + wv, hy = H * (1.05 - 0.55 * u);
      R(hx - W * 0.035, hy + H * 0.12, W * 0.07, H, shirt);            // sleeve and arm
      R(hx - W * 0.03, hy + H * 0.05, W * 0.06, H * 0.12, skin);
      R(hx - W * 0.045, hy - H * 0.07, W * 0.09, H * 0.12, skin);      // open palm
      for (let f = 0; f < 4; f++) R(hx - W * 0.045 + f * W * 0.024, hy - H * 0.12, W * 0.016, H * 0.06, skin);
    }
    // 4 BALL KID: a small hand reaches in from the side with a ball; yours takes it
    if (t > 8.6 && t < 10.6) {
      const u = Math.min(1, (t - 8.6) / 0.6), give = Math.max(0, Math.min(1, (t - 9.5) / 0.4)), back = Math.max(0, (t - 10.0) / 0.6);
      const kx = W * (1.05 - 0.4 * u + 0.5 * back) * (side > 0 ? 1 : 1), ky = H * 0.62;
      const ox = side > 0 ? kx : W - kx;                             // the kid comes from your free-hand side's far edge
      R(ox, ky, W * 0.5, H * 0.07, "#7a3c98"); R(ox - W * 0.03, ky - H * 0.01, W * 0.06, H * 0.09, "#d9ac85");
      const myX = W * (0.5 - side * 0.22) + (ox - W * (0.5 - side * 0.22)) * give * 0.6, myY = H * (1.0 - 0.32 * Math.min(1, (t - 8.9) / 0.5));
      R(myX - W * 0.04, myY, W * 0.08, H * 0.4, skin); R(myX - W * 0.045, myY + H * 0.12, W * 0.09, H, shirt);
      const bx = give < 1 ? ox - W * 0.02 : myX - W * 0.012, by = give < 1 ? ky - H * 0.03 : myY - H * 0.03;
      R(bx, by, W * 0.03, W * 0.03, "#d8ee4c");
    }
    // 6 PHOTO: corner brackets frame the shot, then the flash
    if (t > 16.8) {
      const c = "rgba(238,243,251,0.85)", L = Math.min(W, H) * 0.08, m = Math.min(W, H) * 0.06;
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        R(sx > 0 ? x : x - L, y, L, P, c); R(x, sy > 0 ? y : y - L, P, L, c);
      });
      const f = t - FLASH_T;
      if (f > 0 && f < 0.6) { ctx.fillStyle = `rgba(255,255,255,${o.still ? 0.35 * (1 - f / 0.6) : 0.95 * (1 - f / 0.6)})`; ctx.fillRect(0, 0, W, H); }
    }
    if (t > T_END - 0.5) { ctx.fillStyle = `rgba(5,10,22,${Math.min(1, (t - (T_END - 0.5)) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
    if (t < 0.6) { ctx.fillStyle = `rgba(5,10,22,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
    // SKIP hint (not play time, so a hint is allowed; small, bottom centre)
    ctx.font = `${Math.max(9, Math.round(P * 3))}px Silkscreen, "Courier New", monospace`; ctx.textAlign = "center";
    const fs = Math.max(9, Math.round(P * 3)), tw = ctx.measureText(o.phone ? "TAP TO SKIP" : "PRESS ANY KEY TO SKIP").width;
    ctx.fillStyle = "rgba(5,10,22,0.55)"; ctx.fillRect(W / 2 - tw / 2 - fs * 0.6, H - Math.max(14, H * 0.035) - fs * 1.05, tw + fs * 1.2, fs * 1.5);
    ctx.fillStyle = "rgba(238,243,251,0.8)";
    ctx.fillText(o.phone ? "TAP TO SKIP" : "PRESS ANY KEY TO SKIP", W / 2, H - Math.max(14, H * 0.035));
    ctx.textAlign = "start";
  }

  const api = { create, drawWorld, drawOverlay, track, ME, OPP, T_END, BEATS, PLACES };
  root.WalkOn = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
